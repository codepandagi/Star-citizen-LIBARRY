import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const root=path.dirname(fileURLToPath(import.meta.url));
const spec=JSON.parse(fs.readFileSync(path.join(root,'sources/live-4103-content.json'),'utf8'));
const sourceDirectory=path.join(root,'sources/live-4103-content');
const db=new DatabaseSync(process.argv[2]||path.join(root,'storage/library.sqlite'),{timeout:5000});
const parse=x=>JSON.parse(x.payload);
const stringify=JSON.stringify;
const readRecord=db.prepare("SELECT id,payload FROM records WHERE kind='ships' AND CAST(json_extract(payload,'$.official_id') AS TEXT)=?");
const readDetail=db.prepare("SELECT payload FROM details WHERE kind='ships' AND id=?");
const updateRecord=db.prepare("UPDATE records SET status=?,version=?,search=?,payload=? WHERE kind='ships' AND id=?");
const updateDetail=db.prepare("UPDATE details SET payload=? WHERE kind='ships' AND id=?");
const catalog=JSON.parse(db.prepare("SELECT value FROM ccu WHERE key='catalog'").get().value);
const patches=new Map();
function saleHistory(row) {
 const current=row.sale_snapshot;
 if(current?.verified&&current.date>=spec.checked_at)return {};
 return {sale_snapshot:{purchasable:null,source:'RSI 商店状态待核实',current_status:'当前购买状态待核实',
   source_url:current?.source_url||'https://robertsspaceindustries.com/en/pledge/ships',verified:false},
  historical_sale_snapshot:row.historical_sale_snapshot||(current?.verified?current:null)};
}
db.exec('BEGIN IMMEDIATE');
try {
 for(const ship of spec.ships){
  const record=readRecord.get(ship.id), choice=catalog.ships.find(x=>String(x.id)===ship.id);
  if(!record||parse(record).name!==ship.name||choice?.name!==ship.name) throw Error('Unexpected official ship identity: '+ship.name);
  const before=parse(record), detail=parse(readDetail.get(record.id));
  if(detail.raw?.uuid&&detail.raw.uuid!==ship.uuid) throw Error('Conflicting technical UUID: '+ship.name);
  if((Number(detail.game_version?.split('.').at(-1))||0)>Number(spec.build.split('.').at(-1)))continue;
  const {length,beam,height,cargo,mass,crew_min,crew_max,scm_speed,shield_hp}=ship;
  const updated={...before,...saleHistory(before),name:ship.name,status:'flight-ready',purchasable:null,
    ...(before.sale_snapshot?.verified&&before.sale_snapshot.date>=spec.checked_at?{purchasable:before.purchasable}:{}),
    official_matrix:{...before.official_matrix,
    production_status:'flight-ready',production_status_source:spec.patch_notes,production_status_checked_at:spec.checked_at},
    game_version:spec.build,game_content_status:'LIVE',game_content_checked_at:spec.checked_at,
    source:'RSI 正式补丁 / Star Citizen Wiki 游戏数据',source_url:ship.url,production_status_source:spec.patch_notes,
    has_wiki:true,desc:ship.desc,length,beam,height,cargo,mass,crew_min:crew_min??null,crew_max,scm_speed,shield_hp};
  const raw={...detail.raw,uuid:ship.uuid,class_name:ship.class_name,version:spec.build,dimension:{length,width:beam,height},link:ship.url};
  updateRecord.run(updated.status,updated.game_version,[updated.name,updated.zh,updated.manufacturer,updated.type,updated.role,ship.desc,'可飞行',spec.build].filter(Boolean).join(' ').toLowerCase(),stringify(updated),record.id);
  updateDetail.run(stringify({...detail,...updated,raw}),record.id);
  choice.status='flight-ready';
  patches.set(ship.id,ship.name);
 }
 for(const entry of spec.shop_announced){
  const record=readRecord.get(entry.id);
  if(!record||parse(record).name!==entry.name)throw Error('Unknown shop announcement identity: '+entry.name);
  const row=parse(record), detail=parse(readDetail.get(record.id));
  const history=saleHistory(row);
  const patch={...history,shop_announcement:{status:entry.state,date:spec.checked_at,source_url:entry.source_url}};
  db.prepare("UPDATE records SET payload=? WHERE kind='ships' AND id=?").run(stringify({...row,...patch}),record.id);
  updateDetail.run(stringify({...detail,...patch}),record.id);
 }
 db.prepare("UPDATE ccu SET value=? WHERE key='catalog'").run(stringify(catalog));
 let added=0;
 for(const item of spec.items){
  const raw=JSON.parse(fs.readFileSync(path.join(sourceDirectory,item.snapshot),'utf8')).data;
  if(raw.uuid!==item.uuid||raw.class_name!==item.class_name||raw.name!==item.name||raw.version!==spec.build)throw Error('Mismatched build or item identity: '+item.name);
  const match=db.prepare("SELECT id,slug,payload FROM details WHERE kind='items' AND lower(json_extract(payload,'$.raw.uuid'))=?").get(item.uuid);
  if(match&&Number(parse(match).game_version?.split('.').at(-1))>Number(spec.build.split('.').at(-1)))continue;
  const existing=match?parse(match):null;
  const id=match?.id||'live-'+raw.uuid,slug=match?.slug||item.slug;
  const zh=existing?.zh||item.zh;
  const row={n:raw.name,cat:item.category,sub:raw.classification,mfr:raw.manufacturer?.name??null,size:raw.size,
    mass:raw.mass,desc:item.desc,slug:raw.slug,zh,source_url:raw.web_url,source_updated:raw.updated_at,
    game_version:raw.version,game_content_status:'LIVE',game_content_checked_at:spec.checked_at,description_language:'zh-CN',
    record_id:id,dataset_date:spec.checked_at,source:'Star Citizen Wiki API / RSI 正式补丁',permalink:slug,
    thumbnail:existing?.thumbnail??null,image_source:existing?.image_source??null,craftable:raw.is_craftable??null};
  const stats={...raw.personal_weapon};
  if(stats.effective_range===stats.range)delete stats.effective_range;
  const readEquipment=db.prepare('SELECT payload FROM equipment_items WHERE uuid=?').get(raw.uuid);
  const oldEquipment=readEquipment?parse(readEquipment):{};
  const displayDesc={...raw.description,zh_CN:item.desc};
  const technical={...raw,description:displayDesc,personal_weapon:stats};
  db.prepare("INSERT INTO records (kind,id,name,zh,category,manufacturer,status,version,price,search,payload) VALUES ('items',?,?,?,?,?,'',?,NULL,?,?) ON CONFLICT(kind,id) DO UPDATE SET name=excluded.name,zh=excluded.zh,category=excluded.category,manufacturer=excluded.manufacturer,version=excluded.version,search=excluded.search,payload=excluded.payload")
    .run(id,raw.name,zh,row.cat,row.mfr,raw.version,[raw.name,zh,row.mfr,row.cat,item.desc,raw.class_name].join(' ').toLowerCase(),stringify({...existing,...row,raw:undefined}));
  db.prepare("INSERT INTO details (kind,id,slug,payload) VALUES ('items',?,?,?) ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload")
    .run(id,slug,stringify({...existing,...row,raw:technical}));
  db.prepare("INSERT INTO equipment_items (uuid,slug,type,size,payload) VALUES (?,?,?,?,?) ON CONFLICT(uuid) DO UPDATE SET type=excluded.type,size=excluded.size,payload=excluded.payload")
    .run(raw.uuid,slug,raw.type,raw.size,stringify({...oldEquipment,uuid:raw.uuid,slug,name:raw.name,zh,type:raw.type,sub_type:raw.sub_type,size:raw.size,
      manufacturer:row.mfr,craftable:row.craftable,lootable:raw.is_lootable??null,recipes:oldEquipment.recipes||[],
      tags:raw.tags||[],required_tags:raw.required_tags||[],game_version:raw.version,source_url:raw.web_url,
      thumbnail:row.thumbnail,purchases:oldEquipment.purchases||[]}));
  if(!match)added++;
 }
 for(const evidence of spec.blueprints||[]){
  const bp=JSON.parse(fs.readFileSync(path.join(sourceDirectory,evidence.snapshot),'utf8')).data;
  const unlock=bp.unlocking_missions?.find(x=>x.web_url?.split('?')[0].endsWith('/'+evidence.mission_uuid));
  if(bp.uuid!==evidence.uuid||bp.output_item_uuid!==evidence.item_uuid||bp.game_version!==spec.build||!unlock||unlock.chance!==1)
   throw Error('Blueprint identity, release or mission mismatch: '+evidence.uuid);
  const item=db.prepare('SELECT payload FROM equipment_items WHERE uuid=?').get(bp.output_item_uuid);
  if(!item)throw Error('Missing blueprint output');
  const equipment=parse(item),id='recipe-'+bp.uuid;
  const existing=db.prepare('SELECT payload FROM industry_nodes WHERE id=?').get(id);
  if(existing&&Number(parse(existing).game_version?.split('.').at(-1))>Number(spec.build.split('.').at(-1)))continue;
  const output={uuid:equipment.uuid,slug:equipment.slug,name:equipment.name,zh:equipment.zh,is_craftable:true,
    blueprint:[{uuid:bp.uuid,name:equipment.name,link:bp.link}],class:bp.output_class,category:'个人武器'};
  db.prepare("INSERT INTO industry_nodes (id,kind,name,payload) VALUES (?,'recipe',?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload")
    .run(id,equipment.name,stringify({...existing&&parse(existing),id,kind:'recipe',name:equipment.name,zh:equipment.zh,raw:bp,
      game_version:spec.build,output,source:'Star Citizen Wiki API',source_url:bp.web_url,detail_loaded:true,snapshot_date:spec.checked_at}));
  db.prepare("INSERT INTO reward_blueprints VALUES (?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload")
    .run(bp.uuid,stringify({id:bp.uuid,recipe_id:id,name:equipment.name,zh:equipment.zh,output_uuid:equipment.uuid,
      source_url:bp.web_url,version:spec.build,available_by_default:bp.is_available_by_default}));
  db.prepare("INSERT OR IGNORE INTO reward_tasks VALUES (?,?)").run(evidence.mission_uuid,stringify({
    id:evidence.mission_uuid,title:unlock.title,zh:evidence.mission_zh,debug_name:unlock.debug_name,type:unlock.reward_scope,
    source_url:unlock.web_url,version:spec.build,summary_only:true}));
  db.prepare("INSERT OR IGNORE INTO blueprint_task VALUES (?,?,'guaranteed',?)").run(bp.uuid,evidence.mission_uuid,stringify({
    chance:unlock.chance,reward_scope:unlock.reward_scope,source_url:bp.web_url,mission_source_url:unlock.web_url,
    evidence_field:'unlocking_missions',warning:'仅表示该任务的蓝图奖励；完整合同条件待核。'}));
  if(!equipment.recipes.some(r=>r.id===id)){
   equipment.recipes.push({id,name:equipment.name});
   db.prepare('UPDATE equipment_items SET payload=? WHERE uuid=?').run(stringify(equipment),equipment.uuid);
  }
 }
 const reportRow=db.prepare("SELECT value FROM meta WHERE key='report'").get();
 const report=JSON.parse(reportRow.value);
 if(added){report.counts.items+=added;if(report.coverage.items){report.coverage.items.total+=added;report.coverage.items.translated+=added;}}
 db.prepare("UPDATE meta SET value=? WHERE key='report'").run(stringify(report));
 db.exec('COMMIT');
 console.log(JSON.stringify({build:spec.build,updatedShips:[...patches.values()],verifiedItems:spec.items.length,newItems:added}));
} catch(error){
 db.exec('ROLLBACK');
 throw error;
} finally {db.close();}

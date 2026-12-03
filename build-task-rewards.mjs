import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {canonicalItemSlug} from './item-catalog-identity.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,''));
const uuidFrom=url=>String(url||'').match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)?.[0];
const titleTranslations=read('sources/task-title-translations.json').titles;
const missionSummaries={
 '4c391efe-5591-404b-8da9-45a32c6e483a': ['Target Shattered Blade: [TargetName]','在尼克斯星系突袭 QV 物流站的碎刃帮据点，击杀任务指定的关键目标。'],
 '4deb9d7d-908e-47f6-a031-7c7045f981f7': ['Clear Outlaw Data Center','前往边远哨站，清除亡命徒服务器中保存的资料。'],
 '179813aa-4e7b-47a4-b499-a2817846eeb9': ['Eliminate Fuel Stores','前往目标区域，摧毁亡命徒的燃料储备。任务简报建议使用能发射导弹的飞船。'],
 '89376110-728c-40f1-b489-8ef4ff95e4f9': ['Jorrit Dossier: Updated Seismic Data','前往缟玛瑙设施（Onyx）的研究区，取回最新地震传感器数据并交付至任务指定地点。现场可能有敌对人员，简报建议搭乘可停入大型机库的飞船。'],
 '9a92d449-f8d1-4766-bae1-462e1a2cab71': ['Orison Relief: Large Fabrication Order','为奥里森的平台维修筹集推进器，可自行制造或从其他途径获得。将推进器送至奥古斯特·邓洛太空港。']
};
const prerequisiteTranslations={
 'Jorrit Dossier: Onyx Personnel Files':'Jorrit 档案 · 缟玛瑙设施人员档案',
 'Jorrit Dossier: Access Engineering Files':'Jorrit 档案 · 读取工程档案',
 'Jorrit Dossier: Access Research Files':'Jorrit 档案 · 读取研究档案',
 'Jorrit Dossier: Retrieve Energy Anomaly Data':'Jorrit 档案 · 取回能量异常数据',
 'Jorrit Dossier: Retrieve Security Data':'Jorrit 档案 · 取回安保数据',
 'Jorrit Dossier: Retrieve Seismic Data':'Jorrit 档案 · 取回地震数据',
 'Jorrit Dossier: Power Usage Data':'Jorrit 档案 · 功率使用数据'
};
const missionRewardNames={'60a09784-0e4c-40f3-945e-daba453f81c8':'ASD 安全数据盘'};

function mergeWikiMissions(directory, db, {tasks, blueprints, links, items}, version) {
 const base=path.join(directory,'sources/wiki-missions');
 const changes={tasks:new Map(),links:new Map(),items:new Map()};
 if(!fs.existsSync(base))return changes;
 const getItem=db?.prepare("SELECT slug, payload FROM details WHERE kind='items' AND json_extract(payload,'$.raw.uuid')=? ORDER BY slug");
 for(const file of fs.readdirSync(base).filter(name=>/^\d+\.\d+\.\d+-LIVE\.\d+\.json$/.test(name))){
  if(version&&file!==version+'.json')continue;
  const snapshot=JSON.parse(fs.readFileSync(path.join(base,file),'utf8'));
  if(snapshot.schema!==1||file!==snapshot.version+'.json')throw Error('Invalid mission snapshot '+file);
  for(const [id,mission] of Object.entries(snapshot.records)){
   const previous=tasks.get(id);
   if(!previous||mission.id!==id||mission.version!==previous.version||mission.version!==snapshot.version)continue;
   if(!previous.summary_only&&!previous.wiki_details)continue;
   const summary=missionSummaries[id];
   const wiki={
    type:mission.type, giver:mission.mission_giver, systems:mission.systems, once_only:mission.once_only,
    extracted_status:mission.extracted_status, standing:mission.standing, reputation:mission.reputation,
    currency_reward:mission.currency_reward, checked_at:mission.checked_at, source_url:mission.source_url,
    summary_zh:summary?.[0]===mission.title?summary[1]:null,
    prerequisites:mission.prerequisites.map(group=>({...group,missions:group.missions.map(row=>{
     const local=tasks.get(row.id);
     return {...row, local:!!local, title_zh:local?.zh||titleTranslations[local?.title||row.title]||
      prerequisiteTranslations[row.title]||null};
    })}))
   };
   const task={...previous,summary_only:false,wiki_details:wiki};
   tasks.set(id,task);
   if(JSON.stringify(previous)!==JSON.stringify(task))changes.tasks.set(id,task);
   for(const pool of mission.blueprint_pools)for(const blueprint of pool.ids){
    if(!blueprints.has(blueprint))continue;
    const pair=blueprint+'|'+id+'|';
    const keys=['guaranteed','chance'].map(drop=>pair+drop).filter(key=>links.has(key));
    if(!keys.length&&mission.extracted_status==='released')keys.push(pair+(pool.chance===1?'guaranteed':'chance'));
    for(const key of keys){
     const old=links.get(key);
     const note=old?JSON.parse(old.note):{warning:'Wiki 游戏提取的蓝图奖励池关系。'};
     const updated={blueprint_id:blueprint,task_id:id,drop_type:key.slice(pair.length),note:JSON.stringify({
      ...note,wiki_mission_source_url:mission.source_url,wiki_mission_evidence_field:'blueprints[].items[].blueprint_link',
      wiki_mission_pool_chance:pool.chance
     })};
     links.set(key,updated);
     if(old?.note!==updated.note)changes.links.set(key,updated);
    }
   }
   if(mission.extracted_status!=='released')continue;
   for(const group of mission.reward_groups)for(const item of group.items){
    const key=item.uuid+'|'+id+'|'+group.group_index;
    const prior=items.get(key);
    if(prior&&prior.wiki_detail!==true&&
        (prior.note!=='任务详情的实物奖励组。'||prior.source_url!==mission.source_url))continue;
    const candidates=getItem?.all(item.uuid)||[];
    const slugs=[...new Set(candidates.map(row=>canonicalItemSlug(db,row.slug)))];
    const local=slugs.length===1?candidates.find(row=>row.slug===slugs[0]):null;
    const itemData=local?JSON.parse(local.payload):null;
    const reward={item_uuid:item.uuid,task_id:id,drop_type:'mission_reward',group_index:group.group_index,
     group_weight:group.weight,amount:item.amount,owner_only:group.owner_only,send_to_home:item.send_to_home,
     name:item.name,zh:missionRewardNames[item.uuid]||itemData?.zh,slug:local?.slug,
     thumbnail:itemData?.thumbnail,source_url:mission.source_url,wiki_detail:true,
     item_source_url:item.source_url,note:'任务详情的实物奖励组。'};
    items.set(key,reward);
    if(JSON.stringify(prior)!==JSON.stringify(reward))changes.items.set(key,reward);
   }
  }
 }
 return changes;
}

export function buildTaskRewardEvidence(db){
 const tasks=new Map(),blueprints=new Map(),links=new Map(),items=new Map();
 const details=fs.readdirSync(path.join(root,'sources/blueprint-details')).filter(f=>f.endsWith('.json')).map(f=>read('sources/blueprint-details/'+f).data);
 for(const b of details){
  blueprints.set(b.uuid,{id:b.uuid,recipe_id:'recipe-'+b.uuid,name:b.output_name||b.key,output_uuid:b.output_item_uuid,source_url:b.web_url,version:b.game_version,available_by_default:b.is_available_by_default});
  for(const m of b.unlocking_missions||[]){
   const id=uuidFrom(m.web_url);if(!id)continue;
   if(!tasks.has(id))tasks.set(id,{id,title:m.title,debug_name:m.debug_name,type:m.reward_scope,source_url:m.web_url,version:b.game_version,summary_only:true});
   const drop=m.chance===1?'guaranteed':'chance';
   links.set(b.uuid+'|'+id+'|'+drop,{blueprint_id:b.uuid,task_id:id,drop_type:drop,note:JSON.stringify({chance:m.chance,reward_scope:m.reward_scope,source_url:b.web_url,mission_source_url:m.web_url,evidence_field:'unlocking_missions',warning:'游戏提取快照；概率表示该蓝图奖励字段，不代表整个任务奖励池的独立概率。'})});
  }
 }
 const wikelo=read('sources/wikelo/verified-missions.json');
 const translated=read('public/wikelo-data.json');
 const tr=new Map(translated.data.map(x=>[x.id,x]));
 for(const m of wikelo.data){
  const t=tr.get(m.uuid);
  tasks.set(m.uuid,{id:m.uuid,title:m.title,zh:t?.zh,type:m.mission_type,source_url:m.web_url,version:m.game_version,description:m.description,mission_giver:m.mission_giver,orders:t?.orders||m.hauling_orders||[],prerequisites:t?.prerequisites||m.prerequisite_groups||[],once_only:m.once_only,summary_only:false});
  for(const pool of m.blueprints||[])for(const b of pool.items||[]){
   const id=uuidFrom(b.blueprint_link);if(!id||!blueprints.has(id))continue;
   const drop=pool.drop_chance===1?'guaranteed':'chance',key=id+'|'+m.uuid+'|'+drop;
   const previous=links.get(key);const note=previous?JSON.parse(previous.note):{};
   links.set(key,{blueprint_id:id,task_id:m.uuid,drop_type:drop,note:JSON.stringify({...note,chance:pool.drop_chance,pool_uuid:pool.pool_uuid,mission_source_url:m.web_url,mission_evidence_field:'blueprints[].items[].blueprint_link',warning:'维克洛交换任务奖励；蓝图解锁与实物奖励分别记录，不把制造产物当成任务实物奖励。'})});
  }
  const groups=m.reward_groups?.length?m.reward_groups:[{group_index:0,weight:null,items:m.reward_items||[]}];
  for(const g of groups)for(const i of g.items||[]){
   if(!i.uuid)continue;
   const local=t?.reward_groups?.flatMap(x=>x.items||[]).find(x=>x.uuid===i.uuid);
   items.set(i.uuid+'|'+m.uuid+'|'+g.group_index,{item_uuid:i.uuid,task_id:m.uuid,drop_type:m.mission_giver==='Wikelo'?'exchange':'mission_reward',group_index:g.group_index??0,group_weight:g.weight??null,amount:i.amount??null,owner_only:g.award_only_to_mission_owner??null,name:i.name,zh:local?.zh,slug:local?.slug,thumbnail:local?.thumbnail,source_url:m.web_url,item_source_url:i.web_url,note:'仅依据任务 reward_groups / reward_items 字段；不将提交材料、可制造产物或普通战利品归入任务实物奖励。'});
  }
 }
 mergeWikiMissions(root,db,{tasks,blueprints,links,items});
 const checkedAt=[...tasks.values()].map(task=>task.wiki_details?.checked_at||'').sort().at(-1)||'2026-10-26';
 return {checked_at:checkedAt,version:'4.10.2-LIVE.12881860',source:'本地已采集 Star Citizen Wiki API 游戏数据快照',scope_note:'任务关系按结构化 UUID 关联。部分任务只有蓝图反向索引摘要。任务接取状态以游戏内为准。维克洛实物属于交换任务奖励。',tasks:[...tasks.values()],blueprints:[...blueprints.values()],blueprint_task:[...links.values()],task_item_reward:[...items.values()]};
}

export function applyWikiMissionDetails(directory, version) {
 const db=new DatabaseSync(path.join(directory,'storage/library.sqlite'));
 db.exec('PRAGMA busy_timeout=5000');
 try {
  db.exec('BEGIN IMMEDIATE');
  const payloadMap=table=>new Map(db.prepare('SELECT id, payload FROM '+table).all().map(row=>[row.id,JSON.parse(row.payload)]));
  const tasks=payloadMap('reward_tasks'),blueprints=payloadMap('reward_blueprints');
  const links=new Map(db.prepare('SELECT * FROM blueprint_task').all().map(row=>
   [row.blueprint_id+'|'+row.task_id+'|'+row.drop_type,row]));
  const items=new Map(db.prepare('SELECT * FROM task_item_reward').all().map(row=>
   [row.item_uuid+'|'+row.task_id+'|'+row.group_index,JSON.parse(row.payload)]));
  const changes=mergeWikiMissions(directory,db,{tasks,blueprints,links,items},version);
  const update=db.prepare('UPDATE reward_tasks SET payload=? WHERE id=?');
  const link=db.prepare('INSERT INTO blueprint_task VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET note=excluded.note');
  const reward=db.prepare('INSERT INTO task_item_reward VALUES(?,?,?,?) ON CONFLICT DO UPDATE SET payload=excluded.payload');
  for(const row of changes.tasks.values())update.run(JSON.stringify(row),row.id);
  for(const row of changes.links.values())link.run(row.blueprint_id,row.task_id,row.drop_type,row.note);
  for(const row of changes.items.values())reward.run(row.item_uuid,row.task_id,row.group_index,JSON.stringify(row));
  db.exec('COMMIT');
  return Object.fromEntries(Object.entries(changes).map(([key,rows])=>[key,rows.size]));
 }catch(error){
  if(db.isTransaction)db.exec('ROLLBACK');
  throw error;
 }finally{db.close();}
}

export function installTaskRewardTables(db,evidence){
 db.exec(`CREATE TABLE IF NOT EXISTS reward_tasks(id TEXT PRIMARY KEY,payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS reward_blueprints(id TEXT PRIMARY KEY,payload TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS blueprint_task(blueprint_id TEXT NOT NULL,task_id TEXT NOT NULL,drop_type TEXT NOT NULL,note TEXT NOT NULL,PRIMARY KEY(blueprint_id,task_id,drop_type));
 CREATE INDEX IF NOT EXISTS blueprint_task_task_idx ON blueprint_task(task_id);
 CREATE TABLE IF NOT EXISTS task_item_reward(item_uuid TEXT NOT NULL,task_id TEXT NOT NULL,group_index INTEGER NOT NULL,payload TEXT NOT NULL,PRIMARY KEY(item_uuid,task_id,group_index));
 CREATE INDEX IF NOT EXISTS task_item_reward_task_idx ON task_item_reward(task_id);`);
 db.exec('BEGIN');
 try{
  for(const table of ['reward_tasks','reward_blueprints','blueprint_task','task_item_reward'])db.exec('DELETE FROM '+table);
  const task=db.prepare('INSERT INTO reward_tasks VALUES(?,?)'),bp=db.prepare('INSERT INTO reward_blueprints VALUES(?,?)'),link=db.prepare('INSERT INTO blueprint_task VALUES(?,?,?,?)'),item=db.prepare('INSERT INTO task_item_reward VALUES(?,?,?,?)');
  for(const x of evidence.tasks)task.run(x.id,JSON.stringify(x));
  for(const x of evidence.blueprints)bp.run(x.id,JSON.stringify(x));
  for(const x of evidence.blueprint_task)link.run(x.blueprint_id,x.task_id,x.drop_type,x.note);
  for(const x of evidence.task_item_reward)item.run(x.item_uuid,x.task_id,x.group_index,JSON.stringify(x));
  db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e;}
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const write=process.argv.includes('--write-db');
 const d=new DatabaseSync(path.join(root,'storage/library.sqlite'),{readOnly:!write});
 const e=buildTaskRewardEvidence(d);
 fs.writeFileSync(path.join(root,'sources/task-reward-evidence.json'),JSON.stringify(e));
 if(write)installTaskRewardTables(d,e);
 d.close();
 console.log(JSON.stringify({tasks:e.tasks.length,blueprints:e.blueprints.length,blueprint_task:e.blueprint_task.length,task_item_reward:e.task_item_reward.length,database_written:process.argv.includes('--write-db')}));
}

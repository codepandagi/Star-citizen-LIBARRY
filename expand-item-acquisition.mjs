import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const root=path.dirname(fileURLToPath(import.meta.url));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,''));
const wiki='https://starcitizen.tools/';
const guide=wiki+'Guide:Executive_Hangars',align=wiki+'Align_%26_Mine';
const boardLocations={1:['Checkmate · 保险丝门与红门之后','Checkmate'],2:['Checkmate · 争夺区机库','Checkmate'],3:['Checkmate · 争夺区机库','Checkmate'],4:['Orbituary · 保险丝门、红门、第二道保险丝门之后','Orbituary'],5:['Ruin Station · Ghost Arena · Vault 内 Crypt 门后','Ruin Station'],6:['Ruin Station · Vault 第二房间入口层上方','Ruin Station'],7:['Orbituary · 争夺区机库','Orbituary']};

export function expandAcquisition(evidence,records,taskEvidence){
 const index=new Map(evidence.rows.map(r=>[r.uuid,{...r,methods:[...(r.methods||[])]}]));
 const exact=new Map();for(const r of records){const name=r.n||r.name;if(!exact.has(name))exact.set(name,[]);exact.get(name).push(r);}
 const byUuid=new Map(records.map(r=>[r.raw?.uuid,r]));
 let added=0;const unmatched=[];
 const addRecord=(r,m)=>{const id=r.raw?.uuid;if(!id)return;let row=index.get(id);if(!row){row={name:r.n||r.name,uuid:id,slug:r.slug,local_slug:r.permalink,methods:[]};index.set(id,row);}row.local_slug=r.permalink||row.local_slug;const value={...m,checked_at:'2026-10-26',version:m.version||r.raw?.version||r.game_version};const key=x=>[x.type,x.label,x.source_url,x.task_id,x.group_index].join('|');if(!row.methods.some(x=>key(x)===key(value))){row.methods.push(value);added++;}};
 const add=(name,m)=>{const found=exact.get(name)||[];if(!found.length)unmatched.push(name);for(const r of found)addRecord(r,m);};
 const method=(label,source_url,note,extra={})=>({type:'site_loot',label,source_url,note,...extra});
 for(const [name,rs]of exact)if(/^DCHS-0[1-7] /.test(name)){
  const n=Number(name.slice(5,7)),loc=boardLocations[n];if(!loc)continue;
  add(name,method(loc[0],n===5?wiki+'DCHS-05_Orbital_Positioning_Comp-Board':guide,'争夺区固定场景产出/打印，属于现场取得，不是合约完成后自动发放；不根据 is_lootable 推断。',{site:loc[1],evidence_kind:'wiki_in_game_survey',source_section:n===5?'Acquisition':'Contested Zones',version:'Wiki 场景指南 · 核对2026-10-26'}));
 }
 for(const [name,label,site]of [
  ['PYAM Supervisor Keycard','PYAM-SUPVISR-3-4 / PYAM-SUPVISR-3-5 · 红卡打印机','Pyro asteroid bases'],
  ['PYAM Security Keycard','Checkmate / Orbituary · 蓝卡打印机','Checkmate / Orbituary'],
  ['Crypt Keycard','Ruin Station · The Crypt 打印机','Ruin Station'],
  ['Wasteland Keycard','Ruin Station · Wasteland 打印机','Ruin Station'],
  ['Last Resort Keycard','Ruin Station · Last Resort 打印机','Ruin Station']
 ])add(name,method(label,guide,'来源为争夺区指南的对应门卡打印机，不代表任务奖励；服务器与版本可能影响刷新。',{site,evidence_kind:'wiki_gameplay_guide',version:'Wiki 场景指南 · 核对2026-10-26'}));
 add('Alignment Blade',method('PAF 对准设施 · 通讯盘建筑安全室',align,'对准玩法指南明确要求从通讯盘建筑安全室收集；不把用于解锁某地点误记为产自该地点。',{site:'Platform Alignment Facilities',evidence_kind:'wiki_gameplay_guide'}));
 add('PAF Security Keycard',method('PAF 对准设施 · 红色门卡打印机',align,'对准设施各处的红色打印机提供安全门卡。',{site:'Platform Alignment Facilities',evidence_kind:'wiki_gameplay_guide'}));
 add('Laser Activation Keycard',method('OLP 激光平台 · 激活台旁打印机',align,'激光完成预备条件后打印；在地面激活掩体使用。取得地点与使用地点分别说明。',{site:'Orbital Laser Platform',evidence_kind:'wiki_gameplay_guide'}));
 for(const name of ['Carinite','Carinite (Pure)','Saldynium (Ore)','Jaclium (Ore)','Aphorite','Dolivine','Hadanite','Janalite'])add(name,{type:'mining',label:'Align & Mine · 激光打开的资源洞穴',source_url:align,note:'指南 Mining 阶段明确列出此矿种；不同货箱包装共用矿种说明，不保证某一包装自然生成，也不声明固定刷新概率。',site:'Hathor laser-opened resource caves',evidence_kind:'wiki_gameplay_guide'});
 for(const part of ['Helmet','Core','Arms','Legs']){
  const name='Artimex '+part+' Hurston Dynamics Executive Security';
  add(name,{type:'npc_loot',label:'赫斯顿安保精英守卫 · 装备搜取',source_url:wiki+name.replaceAll(' ','_'),note:'对应物品 Acquisition 文字明确可从 Hurston Security elite guards 取得；未核实名单到具体地面站点，不添加猜测POI。',evidence_kind:'wiki_item_acquisition'});
 }
 const tasks=new Map((taskEvidence.tasks||[]).map(t=>[t.id,t]));
 for(const reward of taskEvidence.task_item_reward||[]){
  const r=byUuid.get(reward.item_uuid),t=tasks.get(reward.task_id);if(!r||!t)continue;
  addRecord(r,{type:reward.drop_type,label:t.zh||t.title,source_url:reward.source_url,task_id:reward.task_id,group_index:reward.group_index,group_weight:reward.group_weight,amount:reward.amount,evidence_field:'reward_groups[].items[].uuid',version:t.version,note:'结构化任务实物奖励，UUID精确匹配；维克洛属于交付交换。不同组不保证同时取得，未知权重不补概率。'});
 }
 const rows=[...index.values()];
 // Earlier hand-curated exchange rows did not record group_index. Prefer the
 // structured group row for the same task, while retaining genuinely different
 // reward groups and every different source task.
 for(const row of rows){row.methods=row.methods.filter(m=>!(m.type==='exchange'&&m.task_id&&m.group_index===undefined&&row.methods.some(other=>other!==m&&other.type==='exchange'&&other.task_id===m.task_id&&other.group_index!==undefined)));}
 const audit={checked_at:'2026-10-26',before_rows:evidence.rows.length,after_rows:rows.length,added_methods:added,total_methods:rows.reduce((n,r)=>n+r.methods.length,0),unmatched_names:unmatched,method_types:Object.fromEntries([...new Set(rows.flatMap(r=>r.methods.map(m=>m.type)))].map(type=>[type,rows.reduce((n,r)=>n+r.methods.filter(m=>m.type===type).length,0)])),gaps:[
  '公开物品API及本地12617件物品原始数据无loot_locations/loot_tables字段；is_lootable不能作为具体场景或容器证据。',
  '争夺区通用的Grade-A/Grade-B奖励说明不能确定某个组件UUID，未批量猜测组件来源。',
  '声望解锁合约与达到声望后自动发放物品是不同机制；本批没有可核实的自动声望物品UUID，不伪造reputation_reward。',
  '大部分地面POI没有逐物品固定掉落清单；未把可拾取装备全部归入地面站点。',
  '蓝图解锁奖励不等于任务直接奖励制造产物，本扩展不作这种转换。'
 ]};
 return {evidence:{...evidence,checked_at:'2026-10-26',rows,coverage:audit},audit};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const db=new DatabaseSync(path.join(root,'storage/library.sqlite'),{readOnly:true});
 const records=db.prepare("SELECT payload FROM details WHERE kind='items'").all().map(r=>JSON.parse(r.payload));db.close();
 const {evidence,audit}=expandAcquisition(read('sources/item-acquisition-evidence.json'),records,read('sources/task-reward-evidence.json'));
 fs.mkdirSync(path.join(root,'sources/acquisition-research'),{recursive:true});
 fs.writeFileSync(path.join(root,'sources/item-acquisition-evidence.json'),JSON.stringify(evidence,null,2));
 fs.writeFileSync(path.join(root,'sources/acquisition-research/coverage-audit.json'),JSON.stringify(audit,null,2));
 console.log(JSON.stringify(audit));
}

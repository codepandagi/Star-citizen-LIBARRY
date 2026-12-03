import fs from 'node:fs';
import path from 'node:path';
const taskTranslations=JSON.parse(fs.readFileSync(new URL('./sources/task-title-translations.json',import.meta.url),'utf8')).titles;
const taskTypeLabels={Assassination:'刺杀',Bounty:'赏金',Delivery:'递送',Mercenary:'佣兵',Mining:'采矿',Salvage:'回收',Hauling:'货运',Investigation:'调查',Search:'搜索',Combat:'战斗',Patrol:'巡逻',Protection:'护送与保护',Refueling:'补给燃料',Wikelo:'维克洛兑换'};
export function localizeTask(task){if(!task)return task;return {...task,title_en:task.title,zh:task.zh||taskTranslations[task.title]||'任务标题待补齐',type_zh:taskTypeLabels[task.type]||task.type,translation_source:'本站辅助译名，非官方汉化'};}
import {rankedSearch} from './public/search-model.js';
import {manualRewardItems} from './acquisition-api.mjs';
const parse=r=>r?JSON.parse(r.payload):null;
function unlinkedBlueprintIds(root,task,linked){
 if(!root||!/^\d+\.\d+\.\d+-LIVE\.\d+$/.test(task.version||''))return [];
 const file=path.join(root,'sources','wiki-missions',task.version+'.json');
 let snapshot;
 try { snapshot=JSON.parse(fs.readFileSync(file,'utf8')); }
 catch(error){ if(error.code==='ENOENT')return []; throw error; }
 const record=snapshot.records?.[String(task.id)];
 if(snapshot.schema!==1||snapshot.version!==task.version||record?.id!==task.id||record.version!==task.version||
  record.extracted_status!=='released'||!Array.isArray(record.blueprint_pools))return [];
 const ids=new Set(linked.map(link=>link.blueprint_id));
 return [...new Set(record.blueprint_pools.flatMap(pool=>Array.isArray(pool?.ids)?pool.ids:[]))]
  .filter(id=>typeof id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)&&!ids.has(id));
}
export function taskRewardsApi(db,u,root){
 if(!u.pathname.startsWith('/api/tasks')&&!u.pathname.startsWith('/api/blueprints')&&u.pathname!=='/api/item-task-rewards')return null;
 if(!db.prepare("SELECT name FROM sqlite_master WHERE name='blueprint_task'").get())return {data:[],unavailable:true};
 const task=id=>localizeTask(parse(db.prepare('SELECT payload FROM reward_tasks WHERE id=?').get(id)));
 const blueprint=id=>parse(db.prepare('SELECT payload FROM reward_blueprints WHERE id=?').get(id));
 const relation=r=>({...r,note:JSON.parse(r.note)});
 if(u.pathname==='/api/blueprints'){const data=db.prepare('SELECT b.payload,count(*) task_count FROM reward_blueprints b JOIN blueprint_task r ON r.blueprint_id=b.id GROUP BY b.id ORDER BY b.id').all().map(x=>({...JSON.parse(x.payload),task_count:x.task_count}));return {data,total:data.length};}
 if(u.pathname.startsWith('/api/blueprints/')){
  const id=decodeURIComponent(u.pathname.slice('/api/blueprints/'.length)).replace(/^recipe-/,'');
  const b=blueprint(id);if(!b)return {error:'蓝图不存在'};
  return {...b,acquisition:db.prepare('SELECT * FROM blueprint_task WHERE blueprint_id=? ORDER BY task_id,drop_type').all(id).map(r=>({...relation(r),task:task(r.task_id)}))};
 }
 if(u.pathname.startsWith('/api/tasks/')){
  const id=decodeURIComponent(u.pathname.slice('/api/tasks/'.length)),t=task(id);if(!t)return {error:'任务不存在'};
  const blueprints=db.prepare('SELECT * FROM blueprint_task WHERE task_id=? ORDER BY blueprint_id,drop_type').all(id).map(r=>({...relation(r),blueprint:blueprint(r.blueprint_id)}));
  const unresolved_blueprint_ids=unlinkedBlueprintIds(root,t,blueprints);
  return {...t,blueprints,unresolved_blueprint_ids,items:db.prepare('SELECT payload FROM task_item_reward WHERE task_id=? ORDER BY item_uuid,group_index').all(id).map(parse)};
 }
 if(u.pathname==='/api/item-task-rewards'){
  const uuid=u.searchParams.get('uuid');
  if(uuid)return {data:db.prepare('SELECT payload FROM task_item_reward WHERE item_uuid=? ORDER BY task_id,group_index').all(uuid).map(parse).map(x=>({...x,task:task(x.task_id)}))};
  const all=db.prepare('SELECT payload FROM task_item_reward ORDER BY item_uuid,task_id,group_index').all().map(parse),grouped=new Map();
  for(const x of all){if(!grouped.has(x.item_uuid))grouped.set(x.item_uuid,{uuid:x.item_uuid,name:x.name,zh:x.zh,slug:x.slug,thumbnail:x.thumbnail,acquisition:[]});grouped.get(x.item_uuid).acquisition.push({...x,task:task(x.task_id)});}
  for(const item of manualRewardItems()){if(!grouped.has(item.uuid))grouped.set(item.uuid,item);else grouped.get(item.uuid).acquisition.push(...item.acquisition);}return {data:[...grouped.values()]};
 }
 if(u.pathname==='/api/tasks'){
  let data=db.prepare('SELECT payload FROM reward_tasks ORDER BY id').all().map(parse).map(localizeTask);
  const q=u.searchParams.get('q')||'';if(q)data=rankedSearch(data,q);
  return {data,total:data.length,scope_note:'游戏数据快照；summary_only 任务仅有蓝图索引摘要，未声明当前可接取。'};
 }
 return null;
}

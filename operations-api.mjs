import {mergeOfficialStatus} from './official-status-source.mjs';
import {readLiveOfficialStatus} from './official-status-runtime.mjs';
import {readLiveHangarClock} from './hangar-clock-runtime.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {hangarPhase} from './operations-core.mjs';
import {newsApi} from './news-api.mjs';
const memory=new Map(),pending=new Map();
export async function operationsApi(root,hangarOnly=false){
 const receivedAt=Date.now(),timing=()=>({server_received_at:new Date(receivedAt).toISOString(),server_time:new Date().toISOString()});
 const sources={status:{url:'https://status.robertsspaceindustries.com/index.json',seed:'rsi-status-data.json',ttl:60000},hangar:{url:'https://exectimer.com/timer-state.json',seed:'hangar-state.json',ttl:60000}};
 async function get(key){if(key==='status'&&process.env.DSA_OFFICIAL_STATUS_LIVE==='1')return readLiveOfficialStatus({root});if(key==='hangar'&&process.env.DSA_HANGAR_LIVE==='1')return readLiveHangarClock({root});const cfg=sources[key],cacheKey=root+key;let cache=memory.get(cacheKey);if(!cache){const f=path.join(root,'sources/community',cfg.seed);try{cache={data:JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'')),fetched_at:fs.statSync(f).mtime.toISOString(),checked:0};memory.set(cacheKey,cache);}catch{}}
 const now=Date.now();
 if(cache&&(now-cache.checked<cfg.ttl))return cache;if(pending.has(cacheKey))return pending.get(cacheKey);
 const job=(async()=>{
  try{
   if(process.env.DSA_OFFLINE==='1'||fs.existsSync(path.join(root,'OFFLINE')))throw Error('offline');
   const options={signal:AbortSignal.timeout(7000)};
   const response=await fetch(cfg.url,options);
   if(!response.ok)throw Error('upstream');
   let data=await response.json();
   if(key==='status'){
    const page=await fetch('https://status.robertsspaceindustries.com/',{signal:AbortSignal.timeout(7000)});
    if(!page.ok)throw Error('official status page');
    data=mergeOfficialStatus(data,await page.text());
   }
   if(key==='status'&&(!Array.isArray(data.systems)||!data.summaryStatus)||key==='hangar'&&!data.adminSettings)throw Error('invalid');
   cache={data,checked:Date.now(),fetched_at:new Date().toISOString(),stale:false};
  }catch{cache={...cache,checked:Date.now(),stale:true};}
  memory.set(cacheKey,cache);
  return cache;
 })().finally(()=>pending.delete(cacheKey));pending.set(cacheKey,job);return job;
 }
 const newsResult=async()=>{
  const {items=[],...metadata}=await newsApi(root,new URLSearchParams('page=1'));
  return {...metadata,data:items.slice(0,5)};
 };
 if(hangarOnly==='status'){const s=await get('status');return {...timing(),status:{...s,data:s.data||null}};}
 if(hangarOnly==='news')return {...timing(),news:await newsResult()};
 if(hangarOnly===true){const h=await get('hangar');return {...timing(),hangar:{...h,data:hangarPhase(h.data),clock:h.data||null,source:'https://exectimer.com/'}};}
 const [status,hangar,news]=await Promise.all([get('status'),get('hangar'),newsResult()]);return {...timing(),status:{...status,data:status.data||null},hangar:{...hangar,data:hangarPhase(hangar.data),clock:hangar.data||null,source:'https://exectimer.com/'},news};
}

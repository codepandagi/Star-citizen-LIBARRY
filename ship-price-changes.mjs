import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const directoryUrl='https://robertsspaceindustries.com/en/pledge/ships';
const directoryEndpoint='https://robertsspaceindustries.com/graphql';
const cache=new Map();
const beijingDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
const nameKey=name=>typeof name==='string'?name.trim().toLowerCase():'';
const matchesName=(left,right)=>Boolean(nameKey(left))&&nameKey(left)===nameKey(right);
const positivePrice=msrp=>Number.isFinite(msrp)&&msrp>0&&Number.isSafeInteger(Math.round(msrp*100));

function timestamp(file){
 const stat=fs.statSync(file,{throwIfNoEntry:false});
 return stat ? `${stat.mtimeMs}:${stat.size}` : '';
}

function effectiveDate(change){
 return /^\d{4}-\d{2}-\d{2}$/.test(change.event_start_date)
  ? Date.parse(change.event_start_date+'T00:00:00+08:00') : NaN;
}

function exactRawPrice(rawHistory,change,checked){
 return rawHistory.some(snapshot=>{
  if(snapshot.source_url!==directoryUrl||snapshot.endpoint!==directoryEndpoint||
   Date.parse(snapshot.checked_at)!==checked||!Array.isArray(snapshot.ships))return false;
  const ships=snapshot.ships.filter(row=>String(row.id)===change.ship_id);
  return ships.length===1&&matchesName(ships[0].name,change.ship_name)&&
   Number.isSafeInteger(ships[0].msrp)&&ships[0].msrp===Math.round(change.announced_msrp*100);
 });
}

function directoryObservations(history,now){
 const observations=new Map();
 if(history.currency&&history.currency!=='USD')return observations;
 const snapshots=history.snapshots.filter(snapshot=>snapshot.source_url===directoryUrl&&Array.isArray(snapshot.ships)&&
  Number.isFinite(Date.parse(snapshot.checked_at))&&Date.parse(snapshot.checked_at)<=now)
  .sort((a,b)=>Date.parse(a.checked_at)-Date.parse(b.checked_at));
 for(const snapshot of snapshots){
  const date=beijingDate.format(new Date(snapshot.checked_at));
  const counts=new Map();
  for(const ship of snapshot.ships){
   const id=String(ship.id);
   counts.set(id,(counts.get(id)||0)+1);
  }
  for(const ship of snapshot.ships){
   const id=String(ship.id);
   if(!/^\d+$/.test(id)||counts.get(id)!==1||!nameKey(ship.name))continue;
   const previous=observations.get(id);
   const record=matchesName(previous?.name,ship.name)?{...previous,name:ship.name}:{name:ship.name,notice:null};
   if(positivePrice(ship.msrp)){
    record.msrp=ship.msrp;
    record.checked_at=snapshot.checked_at;
   }
   if(typeof ship.purchasable==='boolean'){
    if(ship.purchasable)record.last_available_date=date;
    record.sale_snapshot={purchasable:ship.purchasable,date,checked_at:snapshot.checked_at,
     source:'RSI 官网公开飞船目录',current_status:ship.purchasable?'目录可购买':'目录未开放购买',source_url:directoryUrl,verified:true};
   }
   observations.set(id,record);
  }
 }
 return observations;
}

export function resolveShipPriceChanges(changes,history,{rawHistory=[],now=Date.now()}={}){
 const output=directoryObservations(history,now);
 for(const change of changes.records){
  const observations=[...change.observations];
  for(const snapshot of history.currency&&history.currency!=='USD'?[]:history.snapshots){
   if(snapshot.source_url!==directoryUrl||!Array.isArray(snapshot.ships))continue;
   const ships=snapshot.ships.filter(row=>String(row.id)===change.ship_id);
   if(ships.length===1&&matchesName(ships[0].name,change.ship_name))observations.push({checked_at:snapshot.checked_at,msrp:ships[0].msrp,source_url:snapshot.source_url});
  }
  const official=observations.filter(row=>{
   const checked=Date.parse(row.checked_at);
   if(row.source_url!==directoryUrl||!Number.isFinite(checked)||checked>now||!positivePrice(row.msrp))return false;
   if(row.msrp!==change.announced_msrp)return true;
   const eligibleAt=effectiveDate(change);
   return Number.isFinite(eligibleAt)&&checked>=eligibleAt&&exactRawPrice(rawHistory,change,checked);
  }).sort((a,b)=>Date.parse(b.checked_at)-Date.parse(a.checked_at));
  const latest=official[0];
  const directory=output.get(change.ship_id);
  const exact=matchesName(directory?.name,change.ship_name)?directory:{};
  if(!latest){
   if(exact===directory)output.set(change.ship_id,{...exact,msrp:undefined,checked_at:undefined});
   continue;
  }
  const pending=latest.msrp===change.previous_msrp&&!official.some(row=>row.msrp===change.announced_msrp);
  output.set(change.ship_id,{...exact,name:change.ship_name,msrp:latest.msrp,checked_at:latest.checked_at,
   notice:pending?{
    currency:changes.currency,current_msrp:latest.msrp,announced_msrp:change.announced_msrp,
    event:change.event,event_en:change.event_en,event_start_date:change.event_start_date,event_end_date:change.event_end_date,
    source_url:change.announcement_url,schedule_url:change.schedule_url,
   }:null});
 }
 return output;
}

function scheduledRawFiles(root,changes,history){
 const dates=new Set();
 for(const change of changes.records){
  const directoryMatches=history.snapshots.filter(snapshot=>Array.isArray(snapshot.ships)&&snapshot.ships.some(row=>
   String(row.id)===change.ship_id&&matchesName(row.name,change.ship_name)&&row.msrp===change.announced_msrp));
  const announced=change.observations.filter(row=>row.msrp===change.announced_msrp);
  for(const row of [...directoryMatches,...announced]){
   const checked=Date.parse(row.checked_at);
   if(row.source_url!==directoryUrl||!(checked>=effectiveDate(change)))continue;
   const iso=new Date(checked).toISOString();
   dates.add(iso.slice(0,10)+'.json');
   dates.add(iso.replaceAll(':','-')+'.json');
  }
 }
 return [...dates].map(name=>path.join(root,'sources','official-price-history',name));
}

export function readShipPriceChanges(root=fileURLToPath(new URL('.',import.meta.url))){
 const dataFile=path.join(root,'sources/ship-price-changes.json');
 const historyFile=path.join(root,'public/official-price-history.json');
 const dataStamp=timestamp(dataFile);
 const historyStamp=timestamp(historyFile);
 const saved=cache.get(dataFile);
 if(!dataStamp&&!historyStamp){
  if(saved?.dataStamp===''&&saved.historyStamp==='')return saved.prices;
  const prices=new Map();
  cache.set(dataFile,{dataStamp,historyStamp,prices});
  return prices;
 }
 const sameInputs=saved?.dataStamp===dataStamp&&saved.historyStamp===historyStamp;
 const changes=sameInputs?saved.changes:dataStamp?JSON.parse(fs.readFileSync(dataFile,'utf8')):{records:[]};
 const history=sameInputs?saved.history:historyStamp?JSON.parse(fs.readFileSync(historyFile,'utf8')):{snapshots:[]};
 const files=sameInputs?saved.files:scheduledRawFiles(root,changes,history);
 const now=Date.now();
 const stamps=files.map(file=>[file,timestamp(file)]);
 const rawStamp=JSON.stringify(stamps);
 if(sameInputs&&saved.rawStamp===rawStamp&&now<saved.nextTimestamp)return saved.prices;
 const nextTimestamp=Math.min(Infinity,...[...changes.records.flatMap(record=>record.observations),...history.snapshots]
  .map(row=>Date.parse(row.checked_at)).filter(checked=>checked>now));
 const rawHistory=stamps.filter(([,stamp])=>stamp).flatMap(([file])=>{
  try{return [JSON.parse(fs.readFileSync(file,'utf8'))];}catch(error){if(error instanceof SyntaxError||error.code==='ENOENT')return [];throw error;}
 });
 const prices=resolveShipPriceChanges(changes,history,{rawHistory,now});
 cache.set(dataFile,{dataStamp,historyStamp,changes,history,files,rawStamp,nextTimestamp,prices});
 return prices;
}

export function applyCatalogShipPrices(catalog,prices){
 if(!prices.size)return catalog;
 const ships=catalog.ships.map(ship=>{
  const change=prices.get(String(ship.id));
  return matchesName(change?.name,ship.name)&&positivePrice(change.msrp)&&!(Date.parse(change.checked_at)<Date.parse(ship.msrp_checked_at)) ?
   {...ship,msrp:change.msrp,msrp_checked_at:change.checked_at,price_change:change.notice} : ship;
 });
 return {...catalog,ships};
}

export function applyShipRecordPrice(record,prices){
 if(record.rsi_msrp===undefined)return record;
 const change=prices.get(String(record.official_id));
 if(!matchesName(change?.name,record.name))return record;
 const updated={...record};
 const existingPriceCheck=Date.parse(record.msrp_checked_at||record.official_checked_at);
 if(positivePrice(change.msrp)&&!(Date.parse(change.checked_at)<existingPriceCheck)){
  updated.rsi_msrp=Math.round(change.msrp*100);
  updated.msrp_checked_at=change.checked_at;
  updated.price_change=change.notice;
 }
 const next=change.sale_snapshot;
 const existing=record.sale_snapshot;
 if(!next)return updated;
 const existingCheck=Date.parse(existing?.checked_at);
 const isOlder=Number.isFinite(existingCheck)?Date.parse(next.checked_at)<existingCheck:
  Boolean(existing?.date&&next.date<=existing.date);
 if(isOlder)return updated;
 updated.sale_snapshot={...existing,...next};
 if(next.purchasable===false){
  const dates=[record.last_purchasable_record_at,change.last_available_date,existing?.purchasable===true?existing.date:null]
   .filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date<=next.date).sort();
  if(dates.length)updated.last_purchasable_record_at=dates.at(-1);
 }
 return updated;
}

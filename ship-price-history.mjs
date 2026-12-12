// Dated price series per ship, merged from every source the site keeps:
//   catalog   official catalog snapshots (public/official-price-history.json)
//   observed  RSI exact upgrade-quote snapshots (CCU target values = regular price, WB target values)
//   sku       CCU Game upgrade-SKU dump stored in the wiki details payload
//   record    historical upgrade records (community archives + official_observed)
//   concept   starcitizen.tools original pledge / warbond prices at first sale
//   current   the catalog price in use right now (announced changes already applied)
import fs from 'node:fs';
import path from 'node:path';

import {priceDay as day,shipPriceRows} from './public/ship-price-series.js';
export {priceSources,shipPricePoints,shipPriceRows,latestShipWarbonds} from './public/ship-price-series.js';

const observationFiles=['sources/ccu-rsi-observations.json','site-state/ccu/ccu-rsi-observations.json'];
const historicalFiles=['sources/ccu-official-review.json','sources/ccu-rsi-wb-history-2026-11-18.json'];

// Re-read only when a source file changes on disk (the observation snapshot is refreshed daily).
export function readPriceHistorySources(root,cache={files:new Map(),value:null}){
 let changed=false;
 for(const file of ['public/official-price-history.json',...observationFiles,...historicalFiles]){
  let mtime=null;
  try{mtime=fs.statSync(path.join(root,file)).mtimeMs;}catch{}
  if(cache.files.get(file)!==mtime){cache.files.set(file,mtime);changed=true;}
 }
 if(!changed&&cache.value)return cache.value;
 const read=relative=>{try{return JSON.parse(fs.readFileSync(path.join(root,relative),'utf8'));}catch{return null;}};
 const snapshots=Array.isArray(read('public/official-price-history.json')?.snapshots)?read('public/official-price-history.json').snapshots:[];
 const observations=observationFiles.map(read).filter(snapshot=>Array.isArray(snapshot?.offers));
 const historical=historicalFiles.flatMap(file=>read(file)?.historicalOffers||[]).filter(record=>record?.isUpgrade===true&&record.currency==='USD'&&day(record.sale_date));
 return cache.value={snapshots,observations,historical};
}


function historyReader(db,sources){
 const detail=db?.prepare('SELECT payload FROM details WHERE slug=?')||null;
 return ship=>{
  const payload=ship.permalink&&detail?detail.get(ship.permalink):null;
  let record=null;try{record=payload?JSON.parse(payload.payload):null;}catch{}
  return {id:String(ship.id),name:ship.name,zh:ship.zh||null,msrp:ship.msrp||null,msrp_checked_at:ship.msrp_checked_at||null,price_change:ship.price_change||null,
   rows:shipPriceRows({ship,record,...sources,current:{msrp:ship.msrp,checkedAt:ship.msrp_checked_at}})};
 };
}

export function shipHistoryDirectory(db,ships,sources){
 return ships.map(historyReader(db,sources));
}

export function shipPriceHistoryApi({db,ships,sources,ids}){
 const wanted=String(ids||'').split(',').map(id=>id.trim()).filter(Boolean).slice(0,8);
 if(!wanted.length)return null;
 const read=historyReader(db,sources),rows=new Map();
 return {currency:'USD',generated_at:new Date().toISOString(),
  sources:{catalog_snapshots:sources.snapshots.length,observation_dates:sources.observations.map(snapshot=>day(snapshot.checked_at)).filter(Boolean).sort(),historical_records:sources.historical.length},
  ships:wanted.map(id=>{
   const ship=ships.find(row=>String(row.id)===id);
   if(!ship)return {id,error:'unknown_ship'};
   if(!rows.has(id))rows.set(id,read(ship));
   return rows.get(id);
  })};
}

import fs from 'node:fs';
const terminals=new Map(JSON.parse(fs.readFileSync(new URL('./sources/uex-terminals.json',import.meta.url))).data.map(t=>[t.id,t]));
const shipShopObservations=JSON.parse(fs.readFileSync(new URL('./sources/ship-shop-observations.json',import.meta.url)));
export function normalizePurchases(record,legacy=[]){
 const combined=new Map();
 for(const p of legacy)if(Number.isFinite(p.price)&&p.price>0)combined.set(p.terminal_id??p.terminal,{...p,source_version:null});
 for(const p of record.raw?.uex_prices?.purchase||[]){
  if(!Number.isFinite(p.price_buy)||p.price_buy<=0)continue;
  const t=terminals.get(p.terminal_id),l=p.starmap_location||{};
  combined.set(p.terminal_id??p.terminal_name,{terminal_id:p.terminal_id,terminal:p.terminal_name,price:p.price_buy,currency:'aUEC',system:l.star_system_name||t?.star_system_name||null,planet:t?.planet_name||null,moon:t?.moon_name||null,station:t?.space_station_name||null,city:t?.city_name||null,outpost:t?.outpost_name||null,location:l.name||null,location_source_url:l.web_url||null,updated_at:p.date_updated||null,game_version:null,source_version:p.game_version||null,terminal_source_version:t?.game_version||null,source:'Star Citizen Wiki API / UEX',source_url:record.raw?.link||record.source_url||'https://api.star-citizen.wiki/',availability:'历史购买记录，不保证当前库存'});
 }
 return [...combined.values()].sort((a,b)=>a.price-b.price||String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
}
function validLivePurchaseRows(observation){
 if(typeof observation?.game_version!=='string'||!observation.game_version.trim()||
  typeof observation.checked_at!=='string'||!Number.isFinite(Date.parse(observation.checked_at)))return [];
 if(!Array.isArray(observation.rows))return [];
 return observation.rows.filter(row=>row&&Number.isFinite(row.price)&&row.price>0&&
  typeof row.terminal==='string'&&row.terminal.trim()&&typeof row.system==='string'&&row.system.trim()&&
  /^https:\/\//.test(row.source_url||observation.source_url||''));
}

function findLiveObservation(uuid,slug){
 const byUuid=shipShopObservations.live[uuid];
 if(byUuid)return !byUuid.slug||byUuid.slug===slug?[uuid,byUuid]:[];
 if(uuid)return [];
 return Object.entries(shipShopObservations.live).find(([,entry])=>entry.slug===slug)||[];
}

export function liveShipPurchaseSlugs(db){
 const get=db.prepare("SELECT payload FROM details WHERE kind='ships' AND slug=?");
 return Object.values(shipShopObservations.live).flatMap(entry=>{
  if(!entry.slug)return [];
  const stored=get.get(entry.slug);
  if(!stored)return [];
  const rawUuid=JSON.parse(stored.payload).raw?.uuid;
  return validLivePurchaseRows(findLiveObservation(rawUuid,entry.slug)[1]).length?[entry.slug]:[];
 });
}

function sameTerminal(a,b){
 if(a.terminal_id!=null&&b.terminal_id!=null)return String(a.terminal_id)===String(b.terminal_id);
 const normalized=value=>String(value||'').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
 const locations=['city','station','planet','outpost','moon'];
 const shared=locations.filter(field=>a[field]&&b[field]);
 return normalized(a.terminal)===normalized(b.terminal)&&
  Boolean(a.system&&b.system&&normalized(a.system)===normalized(b.system))&&
  shared.length>0&&shared.every(field=>normalized(a[field])===normalized(b[field]));
}

export function mergeLiveShipPurchases(history,observation){
 const rows=[...history];
 for(const row of validLivePurchaseRows(observation)){
  const terminal=terminals.get(Number(row.terminal_id));
  const purchase={
   terminal_id:row.terminal_id??null,terminal:row.terminal,price:row.price,currency:'aUEC',
   system:row.system,planet:row.planet||terminal?.planet_name||null,moon:row.moon||terminal?.moon_name||null,
   station:row.station||terminal?.space_station_name||null,city:row.city||terminal?.city_name||null,
   outpost:row.outpost||terminal?.outpost_name||null,location:row.location||null,location_source_url:row.location_source_url||null,
   channel:'LIVE',game_version:observation.game_version,game_build:observation.game_build||null,
   version_source_url:observation.version_source_url||null,
   checked_at:typeof row.checked_at==='string'&&Number.isFinite(Date.parse(row.checked_at))?row.checked_at:observation.checked_at,
   updated_at:row.updated_at||null,source_version:row.source_version||null,
   terminal_source_version:terminal?.game_version||null,source:row.source||observation.source||'游戏内商店记录',
   source_url:row.source_url||observation.source_url,availability:'正式服购买记录，价格与库存可能变化'
  };
  const at=rows.findIndex(existing=>sameTerminal(existing,purchase));
  if(at<0)rows.push(purchase);
  else rows[at]=purchase;
 }
 return rows.sort((a,b)=>a.price-b.price||String(b.updated_at||'').localeCompare(String(a.updated_at||'')));
}

export function purchasesApi(db,slug,additionalEntry=null){
 const row=db.prepare('SELECT payload FROM details WHERE slug=?').get(slug);
 const entry=row?JSON.parse(row.payload):additionalEntry?.permalink===slug?additionalEntry:null;
 if(!entry)return null;
 const rawUuid=entry.raw?.uuid||null;
 const [liveKey,liveObservation]=findLiveObservation(rawUuid,slug);
 const uuid=rawUuid||(/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(liveKey||'')?liveKey:null);
 const old=db.prepare('SELECT payload FROM equipment_items WHERE slug=?').get(slug);
 const legacyRows=normalizePurchases(entry,old?JSON.parse(old.payload).purchases:[]);
 const rows=mergeLiveShipPurchases(legacyRows,liveObservation);
 const {ships:ptuShips,...ptuEvidence}=shipShopObservations.ptu;
 const ptuRows=(ptuShips[uuid]||[]).map(record=>({...record,...ptuEvidence,channel:'PTU',currency:'aUEC'}));
 const liveRows=rows.filter(row=>row.channel==='LIVE');
 const live=liveObservation?(liveRows.length?{...liveObservation,rows:liveRows}:liveObservation):null;
 return {
  slug,uuid,name:entry.zh||entry.name,rows,total:rows.length,min_price:rows[0]?.price??null,currency:'aUEC',
  systems:[...new Set(rows.map(p=>p.system).filter(Boolean))],
  origins:[...new Map([...terminals.values()].map(t=>{const o={system:t.star_system_name||'',planet:t.planet_name||'',moon:t.moon_name||'',station:t.space_station_name||'',city:t.city_name||'',outpost:t.outpost_name||''};return [JSON.stringify(o),o];})).values()].filter(o=>o.city||o.station||o.outpost),
  snapshot:row?'2026-10-24':null,live_observation:live,ptu_rows:ptuRows
 };
}

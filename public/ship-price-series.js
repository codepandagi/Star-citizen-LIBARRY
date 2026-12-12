export const priceDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)&&Number.isFinite(Date.parse(value))?value.slice(0,10):'';
const positive=value=>Number.isFinite(value)&&value>0;
const round=value=>Math.round(value*100)/100;
export const priceSources=['current','catalog','observed','sku','record','concept'];
const rank=Object.fromEntries(priceSources.map((name,index)=>[name,index]));

// Every dated observation of one ship, keyed by date.
export function shipPricePoints({ship,record,snapshots=[],observations=[],historical=[],current=null,previousRows=[]}){
 const id=String(ship.id),points=new Map();
 const at=date=>{if(!points.has(date))points.set(date,{date,regular:null,warbond:null});return points.get(date);};
 // Lowest=true keeps the cheapest value when several records of the same
 // reliability quote the ship on one day (Warbond target values).
 const putAt=(date,field,price,source,{lowest=false}={})=>{
  if(!positive(price)||!date)return;
  const point=at(date),seen=point[field];
  if(!seen||rank[source]<rank[seen.source])point[field]={price,source};
  else if(rank[source]===rank[seen.source]&&lowest&&price<seen.price)seen.price=price;
 };
 for(const snapshot of snapshots){
  const date=priceDay(snapshot?.checked_at);
  const entry=Object.values(snapshot?.ships||{}).find(row=>String(row?.id)===id);
  if(date&&entry)putAt(date,'regular',entry.msrp,'catalog');
 }
 for(const snapshot of observations){
  const date=priceDay(snapshot.checked_at);
  if(!date)continue;
  const model=(snapshot.models||[]).find(row=>String(row?.id)===id);
  if(model)putAt(date,'regular',model.msrp,'observed');
  for(const offer of snapshot.offers||[]){
   if(offer?.currency&&offer.currency!=='USD')continue;
   if(String(offer?.to)===id){
    const field=offer.type==='WB'?'warbond':'regular';
    const existing=points.get(date)?.[field];
    // Many start points quote the same target; keep the lowest observed value.
    putAt(date,field,offer.type==='WB'?offer.targetValue:(existing?.price??offer.targetValue),'observed');
    if(offer.type==='WB')putAt(date,'warbond',offer.targetValue,'observed',{lowest:true});
   }
   if(String(offer?.from)===id)putAt(date,'regular',offer.fromValue,'observed');
  }
 }
 for(const row of historical){
  if(row?.isUpgrade!==true||(row.currency&&row.currency!=='USD')||!priceDay(row.sale_date))continue;
  const source=row.verification==='official_observed'?'observed':'record';
  if(String(row.to)===id)putAt(row.sale_date,'regular',row.to_msrp_at_sale,source);
  if(String(row.from)===id)putAt(row.sale_date,'regular',row.from_msrp_at_sale,source);
  if(String(row.to)===id&&row.type==='WB')putAt(row.sale_date,'warbond',row.wb_upgrade_value_at_sale,source,{lowest:true});
 }
 for(const sku of record?.raw?.skus||[]){
  const date=priceDay(sku?.imported_at),title=String(sku?.title||'').trim();
  if(sku?.source!=='upgrade_api'||!date||/Subscribers/.test(title))continue;
  if(/^Standard/.test(title)&&!/Warbond/i.test(title))putAt(date,'regular',sku.price,'sku');
  else if(/Warbond/i.test(title))putAt(date,'warbond',sku.price,'sku');
 }
 const curated=record?.raw?.curated_data,firstSold=priceDay(curated?.sale_date)||priceDay(curated?.concept_date);
 if(firstSold){
  putAt(firstSold,'regular',curated.original_pledge_price,'concept');
  putAt(firstSold,'warbond',curated.original_warbond_price,'concept');
 }
 if(current)putAt(priceDay(current.checkedAt),'regular',current.msrp,'current');
 // The compatibility feed does not publish every archived source. Keep older
 // evidence where the fresh observations have no value of equal or better rank.
 for(const row of previousRows)for(const field of ['regular','warbond']){
  const source=row[field+'_source'];
  if(Object.hasOwn(rank,source))putAt(priceDay(row.date),field,row[field],source);
 }
 return points;
}

// Newest first. `changed` marks the oldest row of a run, i.e. the date a new regular price appears.
export function shipPriceRows(args){
 const points=[...shipPricePoints(args).values()].filter(point=>point.regular||point.warbond).sort((a,b)=>b.date.localeCompare(a.date));
 const rows=points.map(point=>({date:point.date,
  regular:point.regular?point.regular.price:null,regular_source:point.regular?.source??null,
  warbond:point.warbond?point.warbond.price:null,warbond_source:point.warbond?.source??null,changed:0}));
 let previous=null;
 for(const row of [...rows].reverse()){
  if(row.regular==null)continue;
  if(previous!=null&&row.regular!==previous)row.changed=round(row.regular-previous);
  previous=row.regular;
 }
 return rows;
}

export function latestShipWarbonds(histories){
 return histories.map(({id,rows})=>{
  const latest=rows.find(row=>Number.isFinite(row.warbond));
  return {id,warbond:latest?.warbond??null,date:latest?.date??null};
 });
}

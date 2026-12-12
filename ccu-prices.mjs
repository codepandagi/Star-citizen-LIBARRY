import fs from 'node:fs';
import {readRuntimeUpgradeObservations,runtimeUpgradeVersion} from './ccu-official-runtime.mjs';
import {applyCatalogShipPrices,applyShipRecordPrice,readShipPriceChanges} from './ship-price-changes.mjs';
import {applyOfficialPlanningCatalog} from './official-ship-observations.mjs';

const upgradeObservationFile=new URL('./sources/ccu-rsi-observations.json',import.meta.url);
const upgradeObservationMaxAge=24*60*60*1000;
// Chinese maker names by English name (盾博尔 for Tumbril); the catalog writes the maker into zh.
const manufacturerFile=new URL('./sources/i18n/manufacturers.json',import.meta.url);
let manufacturerNames=null;
export function manufacturerZh(name){
 if(manufacturerNames===null){try{manufacturerNames=JSON.parse(fs.readFileSync(manufacturerFile,'utf8')).names||{};}catch{manufacturerNames={};}}
 return manufacturerNames[String(name??'').trim()]||'';
}
const emptyUpgradePlanning={checkedAt:null,coverage:null,rows:[]};
const noAdditionalUpgradeModels=[];
let cachedUpgradeObservations;
let cachedWbHistory;

function readUpgradeObservations(now=Date.now()){
 let stamp=null;
 try{stamp=fs.statSync(upgradeObservationFile);}catch(error){if(error.code!=='ENOENT')throw error;}
 const key=`${stamp?`${stamp.mtimeMs}:${stamp.size}`:'missing'}:${runtimeUpgradeVersion()}:${Math.floor(now/60000)}`;
 if(cachedUpgradeObservations?.key!==key){
  let seed=null;
  if(stamp)try{seed=JSON.parse(fs.readFileSync(upgradeObservationFile,'utf8'));}catch(error){if(!(error instanceof SyntaxError)&&error.code!=='ENOENT')throw error;}
  // Initialize the same cache for a missing/corrupt release seed and a runtime-only installation.
  cachedUpgradeObservations={key,data:readRuntimeUpgradeObservations(seed,{now})};
 }
 return cachedUpgradeObservations.data;
}

const freshUpgradeTime=(value,now)=>{const age=now-Date.parse(value);return Number.isFinite(age)&&age>=0&&age<upgradeObservationMaxAge;};
const offerCheckedAt=(snapshot,offer)=>offer.checked_at||snapshot.coverage?.originsCheckedAt?.[String(offer.from)]||snapshot.checked_at;
function freshOriginChecks(snapshot,now){
 const checked={};
 for(const [from,at] of Object.entries(snapshot?.coverage?.originsCheckedAt||{}))if(freshUpgradeTime(at,now))checked[from]=at;
 for(const offer of snapshot?.offers||[]){const at=offerCheckedAt(snapshot,offer);if(freshUpgradeTime(at,now)&&(!checked[String(offer.from)]||Date.parse(at)>Date.parse(checked[String(offer.from)])))checked[String(offer.from)]=at;}
 for(const from of snapshot?.coverage?.originsWithoutQuotes||[]){const at=snapshot.coverage?.originsCheckedAt?.[String(from)]||snapshot.checked_at;if(!checked[String(from)]&&freshUpgradeTime(at,now))checked[String(from)]=at;}
 return checked;
}
function freshUpgradeSnapshot(snapshot,now){
 return Array.isArray(snapshot?.offers)&&(freshUpgradeTime(snapshot.checked_at,now)||Object.keys(freshOriginChecks(snapshot,now)).length>0);
}

function validUpgradeObservation(offer){
 return offer&&String(offer.from)!==String(offer.to)&&['CCU','WB'].includes(offer.type)&&
  typeof offer.sku==='string'&&offer.sku.trim()&&Number.isFinite(offer.price)&&offer.price>=0&&
  Number.isSafeInteger(Math.round(offer.price*100))&&typeof offer.availableNow==='boolean'&&typeof offer.limitedTimeOffer==='boolean';
}

export function upgradePlanningObservations(now=Date.now()){
 const snapshot=readUpgradeObservations(now);
 if(!freshUpgradeSnapshot(snapshot,now)||snapshot.currency!=='USD')return emptyUpgradePlanning;
 const originsCheckedAt=freshOriginChecks(snapshot,now),checked=Object.values(originsCheckedAt).sort((a,b)=>Date.parse(a)-Date.parse(b));
 // Check freshness on every call so an older origin expiring inside one cache minute cannot hide a fresh origin.
 return {checkedAt:checked[0]||snapshot.checked_at,coverage:snapshot.coverage?{...snapshot.coverage,originsCheckedAt}:null,
  rows:snapshot.offers.filter(offer=>offer.availableNow===true&&validUpgradeObservation(offer)&&freshUpgradeTime(offerCheckedAt(snapshot,offer),now)).map(offer=>[
   String(offer.from),String(offer.to),offer.type,offer.price,offer.sku,offer.limitedTimeOffer,offer.stock??null,offerCheckedAt(snapshot,offer)
  ])};
}

export function additionalUpgradeModels(){
 const snapshot=readUpgradeObservations();
 if(snapshot?.currency!=='USD'||!Array.isArray(snapshot.models))return noAdditionalUpgradeModels;
 return cachedUpgradeObservations.models??=snapshot.models.filter(model=>/^\d+$/.test(String(model?.id))&&
  typeof model.name==='string'&&model.name.trim()&&Number.isFinite(model.msrp)&&model.msrp>0&&model.msrp<1000)
  .map(model=>({id:String(model.id),name:model.name.trim(),zh:model.zh||model.name.trim(),msrp:model.msrp,permalink:null,upgradeable:true}));
}

export {recentUpgradeOffers} from './public/ccu-price-draft.js';

export function withDatedUpgradeHistory(original){
 const directory=new URL('./sources/',import.meta.url);
 const files=fs.readdirSync(directory).filter(name=>/^ccu-rsi-wb-history-\d{4}-\d{2}-\d{2}\.json$/.test(name)).sort();
 const modified=files.map(name=>[name,fs.statSync(new URL(name,directory)).mtimeMs]);
 const key=JSON.stringify(modified);
 if(cachedWbHistory?.key!==key){
  const offers=files.flatMap(name=>JSON.parse(fs.readFileSync(new URL(name,directory),'utf8')).historicalOffers||[]);
  cachedWbHistory={key,offers:offers.filter(offer=>offer?.kind==='history'&&offer.type==='WB'&&offer.verification==='official_observed'&&
   offer.isUpgrade===true&&offer.availableNow===false&&offer.currency==='USD'&&offer.taxIncluded===false&&Number.isFinite(offer.price))};
 }
 const marker=offer=>[offer.from,offer.to,offer.sale_date,offer.type,offer.price].join(':');
 const observed=new Set(original.map(marker));
 const additional=cachedWbHistory.offers.filter(offer=>{
  const value=marker(offer);
  if(observed.has(value))return false;
  observed.add(value);return true;
 });
 return [...original,...additional];
}

export function upgradePairObservations(snapshot,from,to,now=Date.now()){
 const observations=[];
 if(!freshUpgradeSnapshot(snapshot,now)){
  return {upgrade_observations:observations,upgrade_observed_at:null};
 }
 const seen=new Set();
 const originChecks=freshOriginChecks(snapshot,now),checkedAt=originChecks[String(from)]||snapshot.coverage?.originsCheckedAt?.[String(from)]||snapshot.checked_at;
 if(!freshUpgradeTime(checkedAt,now))return {upgrade_observations:observations,upgrade_observed_at:null};
 let checkedFrom=snapshot.coverage?.originsWithoutQuotes?.includes(String(from))===true||Object.hasOwn(originChecks,String(from));
 for(const offer of snapshot.offers){
  if(String(offer?.from)!==String(from)||!validUpgradeObservation(offer)||!freshUpgradeTime(offerCheckedAt(snapshot,offer),now))continue;
  checkedFrom=true;
  if(String(offer.to)!==String(to))continue;
  const {type,price,availableNow,limitedTimeOffer}=offer;
  const key=JSON.stringify([type,price,availableNow,limitedTimeOffer]);
  if(seen.has(key))continue;
  seen.add(key);
  observations.push({type,price,availableNow,limitedTimeOffer});
 }
 const verifiedDirection=(snapshot.coverage?.complete===true||Object.hasOwn(snapshot.coverage?.originsCheckedAt||{},String(from)))&&checkedFrom;
 return {upgrade_observations:observations,upgrade_observed_at:observations.length||verifiedDirection?checkedAt:null};
}

// The historical upgrade directory identifies Emerald as SKU 156 at $350.
// Keep it usable by exact owned pledges when absent from the current RSI catalog.
const emeraldPledgeModel={
 id:'156',name:'Constellation Phoenix Emerald',zh:'RSI 星座 Mk IV 凤凰座 翡翠版',
 msrp:350,permalink:null,manufacturer:'Roberts Space Industries',status:'flight-ready',upgradeable:false
};
export function withArchivedInventoryModels(catalog){
 if(catalog.ships.some(ship=>String(ship.id)===emeraldPledgeModel.id))return catalog;
 return {...catalog,ships:[...catalog.ships,{...emeraldPledgeModel}]};
}
export function planningShipCatalog(original,prices,additional,official,notes){
 const catalog=withArchivedInventoryModels(original);
 const known=new Set(catalog.ships.map(ship=>String(ship.id)));
 const ships=[...catalog.ships];
 for(const model of additional)if(!known.has(model.id)){ships.push(model);known.add(model.id);}
 return applyOfficialPlanningCatalog(applyCatalogShipPrices({...catalog,ships},prices),official,notes);
}
export function shipSaleMetadata(x){const curated=x.raw?.curated_data||{},availability=curated.pledge_availability||'',cadence=/^Always available$/i.test(availability)?'permanent':/time.?limited/i.test(availability)?'limited':/quantity.?limited/i.test(availability)?'quantity_limited':/out of production|no longer available|retir/i.test(availability)?'retired':/limited|promotion|exclusive/i.test(availability)?'special':'unknown';const last=x.last_sale_at||x.sale_history?.filter(r=>r.verified&&r.event==='sale_start'&&r.source_url?.startsWith('https://robertsspaceindustries.com/')).sort((a,b)=>b.date.localeCompare(a.date))[0]?.date||null;return {cadence,label:{permanent:'常驻发售',limited:'限时发售',quantity_limited:'限量发售',retired:'已停止发售',special:'特殊获取',unknown:'发售周期待核实'}[cadence],last_sale_at:last,source:curated.page_url||null,checked_at:curated.synced_at||null,purchasable:x.sale_snapshot?.purchasable??null,purchasable_checked_at:x.sale_snapshot?.checked_at||x.sale_snapshot?.date||null,purchasable_source_url:x.sale_snapshot?.source_url||null,last_purchasable_record_at:x.last_purchasable_record_at||null};}
export function enrichShipSales(db,catalog,prices=readShipPriceChanges()){
 const detail=db.prepare('SELECT payload FROM details WHERE slug=?');
 return {...catalog,ships:catalog.ships.map(ship=>{
  const row=ship.permalink?detail.get(ship.permalink):null;
  return {...ship,sale_metadata:shipSaleMetadata(row?applyShipRecordPrice(JSON.parse(row.payload),prices):{})};
 })};
}

export function officialPairPrices(db,catalog,from,to,prices=readShipPriceChanges(),mapRecord=record=>record,allowHistorical=false){
 const a=catalog.ships.find(ship=>ship.id===from),b=catalog.ships.find(ship=>ship.id===to);
 if(!a||!b||a.id===b.id)return null;
 const details=db.prepare('SELECT payload FROM details WHERE slug=?');
 const detail=ship=>{
  const row=ship.permalink?details.get(ship.permalink):null;
  return mapRecord(row?JSON.parse(row.payload):{...ship,official_id:ship.id});
 };
 const ad=detail(a),bd=detail(b);
 const [currentA,currentB]=applyCatalogShipPrices({ships:[a,b]},prices).ships;
 if(!allowHistorical&&currentA.msrp>0&&currentB.msrp>0&&currentB.msrp<=currentA.msrp)return null;
 const standard=record=>record.raw?.skus?.filter(sku=>sku.source==='upgrade_api'&&sku.title?.trim()==='Standard Edition'&&sku.price>0)||[];
 const history=[];
 const difference=currentA.msrp>0&&currentB.msrp>0?Math.round((currentB.msrp-currentA.msrp)*100)/100:null;
 for(const x of standard(ad))for(const y of standard(bd)){
  const date=x.imported_at?.slice(0,10);
  if(!date||date!==y.imported_at?.slice(0,10)||y.price<=x.price)continue;
  const cost=Math.round((y.price-x.price)*100)/100;
  if(history.some(row=>row.date===date&&row.cost===cost))continue;
  history.push({date,from_value:x.price,to_value:y.price,cost,
   saving:difference===null?null:Math.round((difference-cost)*100)/100,
   basis:'同日官网升级 SKU 记录的标准差额推算，非订单成交价',from_sku:x.cig_id,to_sku:y.cig_id});
 }
 const sources=[
  {name:'RSI 起始型号',url:ad.rsi_url||ad.raw?.pledge_url},
  {name:'RSI 目标型号',url:bd.rsi_url||bd.raw?.pledge_url},
  {name:'RSI 升级规则',url:'https://support.robertsspaceindustries.com/hc/en-us/articles/115010056848-Ship-Upgrades-CCUs'},
 ].filter(source=>source.url?.startsWith('https://'));
 const checked=[currentA.msrp_checked_at,currentB.msrp_checked_at].filter(Boolean).sort();
 return {...upgradePairObservations(readUpgradeObservations(),from,to),
  from:{...currentA,manufacturer_zh:manufacturerZh(currentA.manufacturer),sale_metadata:shipSaleMetadata(applyShipRecordPrice(ad,prices))},to:{...currentB,manufacturer_zh:manufacturerZh(currentB.manufacturer),sale_metadata:shipSaleMetadata(applyShipRecordPrice(bd,prices))},
  verified_directory_at:checked[0]||null,currency:'USD',standard_difference:difference,
  checked_at:[ad.official_checked_at,bd.official_checked_at].filter(Boolean).sort()[0]||null,
  basis:'官网船体原价差额；不代表该升级包当前可购买或当期 WB 报价',current_upgrade_sale:'unknown',
  historical:history.sort((x,y)=>x.date.localeCompare(y.date)),sources};
}

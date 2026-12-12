import {latestShipWarbonds} from './ship-price-series.js';

export const imagePath = /^\/offline-assets\/[a-f0-9]{24}\.(?:webp|jpe?g|png|gif|avif)$/;
export const shipKey = /^ship:(\d{1,12})$/;
export const tables = ['directory','evidence','market'];
export const digest = /^[a-f0-9]{64}$/;

export function canonical(value) {
  return JSON.stringify(value,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v);
}

export function shipRecord(ship, thumbnail, makerName) {
  return {id:String(ship.id),name:ship.name,zh:ship.zh,msrp:ship.msrp,manufacturer:ship.manufacturer,
    manufacturer_zh:makerName||'',status:ship.status,upgradeable:ship.upgradeable,
    sale_metadata:ship.sale_metadata,thumbnail,price_change:ship.price_change,
    msrp_checked_at:ship.msrp_checked_at,rsi_url:ship.rsi_url};
}

export function libraryRecords({catalog,history,evidence,market}) {
  const byId=new Map(history.map(row=>[row.id,row]));
  const {ships,...directory}=catalog;
  // The bundled planner catalog already includes the dated records. An active
  // offer can share a product ID with an older quote at a different price.
  const historical=new Set(evidence.historicalOffers.map(canonical));
  directory.officialOffers=directory.officialOffers.filter(offer=>!historical.has(canonical(offer)));
  const records=new Map(Object.entries({directory,evidence,market}));
  for(const ship of ships){
    const key='ship:'+ship.id;
    if(!shipKey.test(key)||records.has(key)||!byId.has(ship.id))throw Error('船型目录与价格历史不匹配');
    records.set(key,{ship,history:byId.get(ship.id)});
  }
  return records;
}

export function libraryFiles(records) {
  const ships=[],history=[];
  for(const [key,row] of records)if(shipKey.test(key)){ships.push(row.ship);history.push(row.history);}
  const directory=records.get('directory'),evidence=records.get('evidence');
  return {catalog:{...directory,ships,officialOffers:[...directory.officialOffers,...evidence.historicalOffers]},
    history,snapshot:latestShipWarbonds(history),evidence,market:records.get('market')};
}

export function validateIndex(index) {
  if(index?.schema!==1 || !digest.test(index.revision) || !index.records || !index.images ||
      typeof index.records!=='object'||typeof index.images!=='object'||Array.isArray(index.records)||Array.isArray(index.images))throw Error('资料清单格式不受支持');
  const keys=Object.keys(index.records);
  if(!keys.some(key=>shipKey.test(key))||!tables.every(key=>Object.hasOwn(index.records,key)) ||
      keys.some(key=>(!shipKey.test(key)&&!tables.includes(key))||!digest.test(index.records[key])) ||
      Object.entries(index.images).some(([path,hash])=>!imagePath.test(path)||!digest.test(hash)))throw Error('资料清单不完整');
}

export function validateRecord(key,record){
  if(key==='directory'){
    if(!Array.isArray(record?.officialOffers)||!record.flightMilestones||typeof record.flightMilestones!=='object'||Array.isArray(record.flightMilestones))throw Error('规划目录不完整');
  }else if(key==='evidence'){
    if(!Array.isArray(record?.historicalOffers)||!Array.isArray(record?.records))throw Error('历史报价不完整');
  }else if(key==='market'){
    if(!Array.isArray(record?.data))throw Error('参考价格不完整');
  }else if(!shipKey.test(key)||key!=='ship:'+record?.ship?.id || typeof record?.ship?.name!=='string' || !record.ship.name.trim() ||
      (record.ship.msrp!=null&&!Number.isFinite(record.ship.msrp)) ||
      record.history?.id!==record.ship.id || !Array.isArray(record.history.rows) ||
      (record.ship.thumbnail!=null&&!imagePath.test(record.ship.thumbnail)))throw Error('船型资料不完整');
}

export function changes(before,after) {
  const added=[],modified=[],removed=[];
  for(const key of Object.keys(after)){
    if(!Object.hasOwn(before,key))added.push(key);
    else if(before[key]!==after[key])modified.push(key);
  }
  for(const key of Object.keys(before))if(!Object.hasOwn(after,key))removed.push(key);
  return {added,modified,removed};
}

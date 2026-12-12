import {canonical,changes,imagePath,libraryFiles,libraryRecords,shipKey,shipRecord,validateIndex,validateRecord} from './ccu-library-format.js';
import {shipPriceRows} from './ship-price-series.js';

const feed='/api/ccu/extension-data';
const origin='https://scdsa.wiki';
const encoder=new TextEncoder();

export async function sha256(bytes) {
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
const hashJSON=value=>sha256(encoder.encode(canonical(value)));
const requestPublic=(path,options={})=>fetch(origin+path,{cache:'no-cache',...options,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
async function json(response){
  if(!response.ok)throw Error('资料服务返回 HTTP '+response.status);
  return response.json();
}
async function photograph(request,path){
  if(!imagePath.test(path))throw Error('图库路径无效');
  const response=await request(path,{cache:'reload'});
  if(!response.ok)throw Error('图库返回 HTTP '+response.status);
  const blob=await response.blob();
  if(!/^image\/(?:png|jpeg|gif|webp|avif)$/i.test(blob.type)||!blob.size)throw Error('船图文件无效');
  return {key:path,hash:await sha256(await blob.arrayBuffer()),blob};
}

export async function readBundle(read){
  const [index,catalog,history,evidence,market]=await Promise.all(['index','catalog','history','evidence','secondary-market'].map(read));
  validateIndex(index);
  return {index,records:libraryRecords({catalog,history,evidence,market}),images:new Map(),meta:null};
}
export async function currentLibrary(bundle,store){
  const saved=await store.read();
  if(!saved.meta)return bundle;
  validateIndex(saved.meta.index);
  for(const key of Object.keys(saved.meta.index.records))if(!saved.records.has(key))throw Error('本地资料缺少记录');
  return {index:saved.meta.index,records:saved.records,images:saved.images,meta:saved.meta};
}

function rendererPath(path,active,bundle,urls){
  if(!path)return null;
  const hash=active.index.images[path];
  if(hash&&bundle.index.images[path]===hash)return path;
  const asset=active.images.get(path);
  if(!hash||!asset||asset.hash!==hash)return null;
  if(!urls.has(path))urls.set(path,URL.createObjectURL(asset.blob));
  return urls.get(path);
}

export function workspaceFiles(active,bundle){
  const files=libraryFiles(active.records),urls=new Map();
  const visibleArt=ship=>({...ship,thumbnail:rendererPath(ship.thumbnail,active,bundle,urls)});
  files.catalog.ships=files.catalog.ships.map(visibleArt);
  files.catalog.archivedShips=(active.meta?.archived||[]).map(ship=>({...ship,archived:true,
    thumbnail:rendererPath(ship.thumbnail,active,bundle,urls)||(bundle.index.images[ship.thumbnail]?ship.thumbnail:null)}));
  return files;
}

async function verifiedManifest(index){
  validateIndex(index);
  const {revision,...body}=index;
  if(await hashJSON(body)!==revision)throw Error('资料清单校验失败');
}

async function fetchChanges(request,index,current,bundle){
  const rows=new Map();
  const needed=Object.keys(index.records).filter(key=>{
    if(index.records[key]===current.index.records[key])rows.set(key,current.records.get(key));
    else if(index.records[key]===bundle.index.records[key])rows.set(key,bundle.records.get(key));
    return !rows.has(key);
  });
  for(let i=0;i<needed.length;i+=40){
    const keys=needed.slice(i,i+40);
    const result=await json(await request(feed+'?'+new URLSearchParams({rev:index.revision,keys:keys.join(',')})));
    if(result.revision!==index.revision)throw Error('资料版本已变化，请重新同步');
    await Promise.all(keys.map(async key=>{
      const row=result.records?.[key];
      validateRecord(key,row);
      if(await hashJSON(row)!==index.records[key])throw Error('资料内容校验失败');
      rows.set(key,row);
    }));
  }
  return rows;
}

async function inBatches(items,size,fn){
  for(let i=0;i<items.length;i+=size)await Promise.all(items.slice(i,i+size).map(fn));
}

// Editions of the website before the versioned feed already expose the complete
// public ship list, dated price observations, fleet evidence and market quotes.
async function compatibleFeed(request,current,bundle){
  const [directory,review,market,prices]=await Promise.all(['/api/ccu/catalog?scope=ships','/api/ccu/fleet-evidence','/api/ccu/secondary-market','/official-price-history.json'].map(async path=>json(await request(path))));
  if(!Array.isArray(directory.ships)||!directory.ships.length||directory.complete===false||directory.truncated||directory.hasMore||
      (directory.total!=null&&directory.total!==directory.ships.length)||!Array.isArray(prices.snapshots)||
      !Array.isArray(review.officialOffers)||!Array.isArray(review.historicalOffers)||!review.flightMilestones?.ships)throw Error('公开目录不完整');
  const {checked_at,scope,records:notes,historicalOffers}=review;
  const evidence={checked_at,scope,records:notes,historicalOffers};
  validateRecord('evidence',evidence);validateRecord('market',market);
  const records=new Map([['directory',{date:directory.date,officialOffers:review.officialOffers,flightMilestones:review.flightMilestones.ships}],['evidence',evidence],['market',market]]);
  const live=await request('/api/ccu/upgrade-observations');
  if(live.ok) {
    const snapshot=await live.json();
    if(!Array.isArray(snapshot.rows))throw Error('公开升级报价不完整');
    records.get('directory').upgradeObservations=snapshot;
  } else if(live.status===404) records.get('directory').upgradeObservations=current.records.get('directory').upgradeObservations;
  else throw Error('资料服务返回 HTTP '+live.status);
  validateRecord('directory',records.get('directory'));
  const paths=new Set();
  for(const model of directory.ships){
    const key='ship:'+model?.id;
    if(!shipKey.test(key)||records.has(key)||typeof model.name!=='string'||!model.name.trim())throw Error('公开目录存在无效或重复型号');
    const prior=current.records.get(key)??bundle.records.get(key);
    const thumb=imagePath.test(model.thumbnail)?model.thumbnail:
      model.thumbnail==='/offline-placeholder.svg'?prior?.ship.thumbnail||null:null;
    if(thumb)paths.add(thumb);
    const maker=model.manufacturer_zh||(prior?.ship.manufacturer===model.manufacturer?prior?.ship.manufacturer_zh:'');
    const ship=shipRecord(model,thumb,maker);
    const history={id:ship.id,name:ship.name,zh:ship.zh||null,msrp:ship.msrp||null,msrp_checked_at:ship.msrp_checked_at||null,price_change:ship.price_change||null,
      rows:shipPriceRows({ship,snapshots:prices.snapshots,historical:historicalOffers,previousRows:prior?.history.rows||[],current:{msrp:ship.msrp,checkedAt:ship.msrp_checked_at}})};
    const row={ship,history};
    validateRecord(key,row);
    records.set(key,row);
  }
  const images={},downloaded=new Map();
  await inBatches([...paths],4,async path=>{
    const existing=current.index.images[path]||bundle.index.images[path];
    if(existing){images[path]=existing;return;}
    const asset=await photograph(request,path);
    downloaded.set(path,asset);images[path]=asset.hash;
  });
  const hashes=await Promise.all([...records].map(async ([key,value])=>[key,await hashJSON(value)]));
  const index={schema:1,records:Object.fromEntries(hashes),images};
  index.revision=await hashJSON(index);
  return {index,records,downloaded};
}

export async function synchronizeLibrary({bundle,store,request=requestPublic,progress=()=>{},referenced=()=>new Set()}){
  const current=await currentLibrary(bundle,store);
  progress('正在比对公共资料…');
  const response=await request(feed,{headers:{'If-None-Match':'"'+current.index.revision+'"'}});
  let index,records,downloaded=new Map(),mode='indexed';
  if(response.status===304){
    ({index,records}=current);
  }else if(response.status===404){
    mode='compat';
    progress('正在比对正式站公开快照…');
    ({index,records,downloaded}=await compatibleFeed(request,current,bundle));
  }else{
    index=await json(response);await verifiedManifest(index);
    records=await fetchChanges(request,index,current,bundle);
  }
  const diff=changes(current.index.records,index.records),pictures=changes(current.index.images,index.images);
  const shipCount=keys=>keys.filter(key=>shipKey.test(key)).length;
  const summary={added:shipCount(diff.added),modified:shipCount(diff.modified),removed:shipCount(diff.removed),
    tables:[...diff.added,...diff.modified].filter(key=>!shipKey.test(key)).length,images:pictures.added.length+pictures.modified.length,removedImages:pictures.removed.length};
  for(const [key,row] of records)if(shipKey.test(key)&&row.ship.thumbnail&&!Object.hasOwn(index.images,row.ship.thumbnail))throw Error('资料清单缺少船图');
  const writeImages=[],removeImages=[...current.images.keys()].filter(path=>!index.images[path]||index.images[path]===bundle.index.images[path]);
  const missing=Object.keys(index.images).filter(path=>index.images[path]!==bundle.index.images[path]&&current.images.get(path)?.hash!==index.images[path]);
  let done=0;
  if(missing.length)progress('正在更新船图 0 / '+missing.length);
  await inBatches(missing,4,async path=>{
    const asset=downloaded.get(path)||await photograph(request,path);
    if(asset.hash!==index.images[path])throw Error('船图内容校验失败');
    writeImages.push(asset);progress('正在更新船图 '+(++done)+' / '+missing.length);
  });
  const archived=new Map((current.meta?.archived||[]).map(row=>[row.id,row]));
  const keep=diff.removed.length||archived.size?referenced():new Set();
  for(const key of diff.removed)if(shipKey.test(key)){
    const ship=current.records.get(key).ship;
    if(keep.has(ship.id))archived.set(ship.id,ship);
  }
  for(const id of archived.keys())if(index.records['ship:'+id]||!keep.has(id))archived.delete(id);
  const meta={token:crypto.randomUUID(),index,checkedAt:new Date().toISOString(),mode,summary,archived:[...archived.values()]};
  // Materialize the small JSON baseline once so browser updates can replace the
  // bundled seed without invalidating a previously synchronized library.
  const writeKeys=current.meta?[...diff.added,...diff.modified]:[...records.keys()];
  await store.commit(current.meta?.token??null,meta,{remove:diff.removed,write:writeKeys.map(key=>({key,value:records.get(key)}))},{remove:removeImages,write:writeImages});
  return meta;
}

// Only keep a removed model's identity when a saved private item refers to it.
// These identifiers are used locally after all public requests are complete.
export function savedShipReferences(storage){
  const ids=new Set();
  const refFields=new Set(['ship','from','to','start','target','branchRoot','shipId']);
  function visit(value){
    if(!value||typeof value!=='object')return;
    for(const [field,v] of Object.entries(value)){
      if(refFields.has(field)&&(typeof v==='number'||typeof v==='string')&&/^\d+$/.test(v))ids.add(String(v));
      if(field==='bases'&&v)Object.keys(v).forEach(id=>ids.add(id));
      if(field==='endChoices'&&Array.isArray(v))v.forEach(id=>ids.add(String(id)));
      if(typeof v==='object')visit(v);
    }
  }
  for(const key of ['dsa-fleet','dsa-inventory','dsa-buybacks','dsa-buyback-fleet','dsa-ccu-chain-v1','dsa-ccu-chains-v2','dsa-ccu-wishlist-v1','dsa-fleet-user-wb-v1','dsa-quotes']){
    try{visit(JSON.parse(storage.getItem(key)));}catch{}
  }
  return ids;
}

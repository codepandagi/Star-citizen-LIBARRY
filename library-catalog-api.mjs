import {itemCatalogIdentity} from './item-catalog-identity.mjs';
import {verifiedRewardUUIDs,acquisitionBySlug} from './acquisition-api.mjs';
import {classifyEquipment,primaryLabels} from './workshop-api.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {rankedSearch,searchScore,compareVersionDesc} from './public/search-model.js';
import {applyShipRecordPrice,readShipPriceChanges} from './ship-price-changes.mjs';
import {liveShipPurchaseSlugs} from './purchases-api.mjs';
const searchCache=new WeakMap(),itemCache=new WeakMap();
function itemTaxonomy(db){if(itemCache.has(db))return itemCache.get(db);const map=new Map(db.prepare('SELECT slug,payload FROM equipment_items').all().map(r=>[r.slug,classifyEquipment(JSON.parse(r.payload))]));itemCache.set(db,map);return map;}

export function searchSuggestions(db,u,extraShips=[]){let rows=searchCache.get(db);if(!rows){rows=db.prepare("SELECT kind,payload FROM records WHERE kind<>'changes'").all().map(r=>{const x=JSON.parse(r.payload);return {...x,kind:r.kind,url:'/entry/'+encodeURIComponent(x.permalink)};});rows.push(...db.prepare('SELECT payload FROM industry_nodes').all().map(r=>{const x=JSON.parse(r.payload);return {...x,zh:x.output?.zh||x.zh,url:'/industry/'+x.kind+'/'+encodeURIComponent(x.id)};}));if(db.prepare("SELECT name FROM sqlite_master WHERE name='reward_tasks'").get())rows.push(...db.prepare('SELECT payload FROM reward_tasks').all().map(r=>{const x=JSON.parse(r.payload);return {...x,name:x.title,url:'/tasks/'+x.id};}));searchCache.set(db,rows);}rows=[...rows,...extraShips.map(x=>({...x,kind:'ships',url:'/entry/'+encodeURIComponent(x.permalink)}))];const kind=u.searchParams.get('kind');if(kind)rows=rows.filter(x=>x.kind===kind);const q=u.searchParams.get('q')||'',suggestions=rankedSearch(rows,q,{fallback:true}).slice(0,5).map(x=>({name:x.name||x.n,zh:x.zh,url:x.url}));return {exact_matches:rows.some(x=>searchScore(x,q)>=300),suggestions};}

export function libraryCatalog(db,u,root,purchasesApi,{mapShip=record=>record,extraShips=[]}={}){const kind=u.pathname.split('/')[2],where=['kind=?'],args=[kind],p=u.searchParams,q=(p.get('q')||'').trim().slice(0,160);for(const key of ['category','manufacturer','status','version'])if(kind!=='ships'&&p.get(key)){where.push(key+'=?');args.push(p.get(key));}if(kind==='items'&&p.get('cosmetics')==='exclude')where.push("NOT EXISTS (SELECT 1 FROM cosmetic_members c WHERE c.slug=json_extract(records.payload,'$.permalink'))");if(['0','1'].includes(p.get('craftable'))){where.push("json_extract(records.payload,'$.craftable')=?");args.push(Number(p.get('craftable')));}if(['ships','items'].includes(kind)&&p.get('auec')==='1'){
 const hasRawPurchase="EXISTS (SELECT 1 FROM details d, json_each(d.payload,'$.raw.uex_prices.purchase') p WHERE d.slug=json_extract(records.payload,'$.permalink') AND json_extract(p.value,'$.price_buy')>0)";
 if(kind==='ships'){
  where.push("("+hasRawPurchase+" OR json_extract(records.payload,'$.permalink') IN (SELECT value FROM json_each(?)))");
  args.push(JSON.stringify(liveShipPurchaseSlugs(db)));
 }else where.push(hasRawPurchase);
}if(kind!=='ships'&&p.get('missing')==='zh')where.push("zh=''");const clause=where.join(' AND '),sorts={name:'name COLLATE NOCASE ASC',price:'price IS NULL,price ASC',price_desc:'price IS NULL,price DESC'},sort=sorts[p.get('sort')]||sorts.name;const indexedRows=db.prepare('SELECT payload,price FROM records WHERE '+clause+' ORDER BY '+sort+',id').all(...args);
 const prices=kind==='ships'?readShipPriceChanges(root):null;
 const records=indexedRows.map(row=>{
  const record=JSON.parse(row.payload);
  const updated=kind==='ships'?mapShip(applyShipRecordPrice(record,prices)):record;
  const price=updated.rsi_msrp!==record.rsi_msrp?updated.rsi_msrp/100:row.price;
  return {record:updated,price};
 });
 if(prices?.size&&(sort===sorts.price||sort===sorts.price_desc)){
  const direction=sort===sorts.price?1:-1;
  records.sort((a,b)=>a.price===null?Number(b.price!==null):b.price===null?-1:direction*(a.price-b.price));
 }
 let rows=records.map(row=>row.record);
 if(kind==='ships'){
  rows=[...rows,...extraShips];
  for(const key of ['category','manufacturer','status','version'])if(p.get(key))rows=rows.filter(row=>row[key]===p.get(key));
  if(p.get('auec')==='1')rows=rows.filter(row=>purchasesApi(db,row.permalink)?.total>0);
  if(p.get('missing')==='zh')rows=rows.filter(row=>!row.zh);
  const direction=p.get('sort')==='price_desc'?-1:1;
  rows.sort((a,b)=>['price','price_desc'].includes(p.get('sort'))
   ? a.rsi_msrp==null?Number(b.rsi_msrp!=null):b.rsi_msrp==null?-1:direction*(a.rsi_msrp-b.rsi_msrp)
   : a.name.localeCompare(b.name));
 }
 let categories=null,subcategories=null;if(kind==='items'){const identity=itemCatalogIdentity(db);rows=rows.filter(x=>!identity.aliases.has(x.permalink)&&(p.get('item_scope')==='player'?!identity.technical.has(x.permalink):p.get('item_scope')==='technical'?identity.technical.has(x.permalink):true));const taxonomy=itemTaxonomy(db),rewardSlugs=new Set(db.prepare('SELECT payload FROM task_item_reward').all().map(r=>JSON.parse(r.payload).slug).filter(Boolean));for(const [slug,methods]of acquisitionBySlug)if(methods.some(m=>m.type==='mission_reward'))rewardSlugs.add(slug);rows=rows.filter(x=>p.get('reward_range')!=='exclude'||!rewardSlugs.has(x.permalink)).map(x=>({...x,taxonomy:taxonomy.get(x.permalink)||{primary:'other',secondary:x.cat,secondary_label:x.cat}}));categories=[...new Set(rows.map(x=>x.taxonomy.primary))].map(id=>({value:id,label:primaryLabels[id]||id,count:rows.filter(x=>x.taxonomy.primary===id).length}));if(p.get('item_type'))rows=rows.filter(x=>x.taxonomy.primary===p.get('item_type'));subcategories=[...new Set(rows.map(x=>x.taxonomy.secondary).filter(Boolean))].map(id=>({value:id,label:rows.find(x=>x.taxonomy.secondary===id).taxonomy.secondary_label,count:rows.filter(x=>x.taxonomy.secondary===id).length}));if(p.get('item_subtype'))rows=rows.filter(x=>x.taxonomy.secondary===p.get('item_subtype'));}
 if(kind==='versions'){
  const releases=JSON.parse(fs.readFileSync(path.join(root,'sources/releases/catalog.json'),'utf8'));
  const patches=releases.entries.filter(x=>x.state==='released'||x.state==='testing');
  const indexed=patches.map(x=>({id:x.id,name:x.version,version:x.version,released:x.state==='released',status:x.state==='released'?'Released':'PTU',channel:x.channel,build:x.build,desc:x.title,source:'RSI 官方补丁',source_url:x.source_url,permalink:x.id,entry_url:'/updates/'+x.id,current:x.state==='released'&&x.version===releases.current}));
  const renames=new Map(patches.filter(x=>x.renamed_from).map(x=>[x.renamed_from,x.version]));
  rows=[...indexed.filter(x=>(!p.get('status')||p.get('status')===x.status)&&(!p.get('version')||p.get('version')===x.version)),...rows.filter(x=>!indexed.some(c=>c.name===x.name)).map(x=>renames.has(x.name)?{...x,renamed_to:renames.get(x.name)}:x)];
  rows.sort(compareVersionDesc);
 }
 if(kind==='items'&&p.get('acquisition_type')){const type=p.get('acquisition_type');rows=rows.filter(x=>type==='purchase'?x.auec_shops>0||db.prepare("SELECT 1 FROM details d,json_each(d.payload,'$.raw.uex_prices.purchase') p WHERE d.slug=? LIMIT 1").get(x.permalink):acquisitionBySlug.get(x.permalink)?.some(m=>m.type===type));}const suggestions=q?rankedSearch(rows,q,{fallback:true}).slice(0,5).map(x=>({name:x.name||x.n,zh:x.zh,url:x.entry_url||'/entry/'+encodeURIComponent(x.permalink)})):[];if(q)rows=rankedSearch(rows,q);const total=rows.length,number=(k,f,max)=>{const n=Number(p.get(k));return Number.isInteger(n)&&n>0?Math.min(n,max):f;},limit=number('limit',24,100),pages=Math.max(1,Math.ceil(total/limit)),page=Math.min(number('page',1,100000),pages);const data=rows.slice((page-1)*limit,page*limit).map(x=>{if(['ships','items'].includes(kind)){const shop=purchasesApi(db,x.permalink);x.auec_min=shop?.min_price??null;x.auec_shops=shop?.total||0;if(kind==='ships'){const live=shop?.rows.find(row=>row.channel==='LIVE');if(live){x.auec_live_version=live.game_version;x.auec_live_build=live.game_build;x.auec_live_checked_at=live.checked_at;x.auec_live_min=live.price;}}}if(kind==='items'){const e=db.prepare("SELECT json_extract(payload,'$.craftable') craftable,json_array_length(payload,'$.recipes') recipe_count FROM equipment_items WHERE slug=?").get(x.permalink);if(e){x.craftable=e.craftable==null?null:!!e.craftable;x.recipe_count=e.recipe_count;}x.acquisition_types=[...new Set((acquisitionBySlug.get(x.permalink)||[]).map(x=>x.type))];}return x;});const facets={};for(const key of ['category','manufacturer','status','version'])facets[key]=db.prepare(`SELECT ${key} value,count(*) count FROM records WHERE kind=? ${kind==='items'&&p.get('cosmetics')==='exclude'?"AND NOT EXISTS (SELECT 1 FROM cosmetic_members c WHERE c.slug=json_extract(records.payload,'$.permalink'))":''} AND ${key}<>'' GROUP BY ${key} ORDER BY ${key}`).all(kind);if(kind==='ships'){
 const all=[...db.prepare("SELECT payload FROM records WHERE kind='ships'").all().map(row=>mapShip(JSON.parse(row.payload))),...extraShips];
 for(const key of ['category','manufacturer','status','version']){
  const counts=new Map();for(const row of all)if(row[key])counts.set(row[key],(counts.get(row[key])||0)+1);
  facets[key]=[...counts].map(([value,count])=>({value,count})).sort((a,b)=>String(a.value).localeCompare(String(b.value)));
 }
 }return {data,total,page,pages,limit,facets,item_types:categories,item_subtypes:subcategories,suggestions:total?[]:suggestions};}

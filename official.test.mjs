import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {parseNews} from './operations-core.mjs';import {operationsApi} from './operations-api.mjs';import {presentStatus,summarizeStatus} from './public/official-status.js';
import {officialPairPrices,manufacturerZh} from './ccu-prices.mjs';
import {applyCatalogShipPrices,applyShipRecordPrice,readShipPriceChanges,resolveShipPriceChanges} from './ship-price-changes.mjs';
import {shipPriceChangeNotice,shipSaleSnapshot} from './public/ships.js';

const priceChanges=JSON.parse(fs.readFileSync(new URL('./sources/ship-price-changes.json',import.meta.url),'utf8'));
const prospector={id:'109',official_id:'109',name:'Prospector',msrp:155,rsi_msrp:15500,permalink:'prospector',warbond:145};
const target={id:'fixture',name:'Target',msrp:185,permalink:'target'};
const priceCatalog={ships:[prospector,target]};
const observation={checked_at:'2026-11-19T16:00:00Z',source_url:'https://robertsspaceindustries.com/en/pledge/ships',
 ships:[{id:'109',name:'Prospector',msrp:175}]};
const rawObservation={...observation,endpoint:'https://robertsspaceindustries.com/graphql',
 ships:[{id:'109',name:'Prospector',msrp:17500}]};
const afterMISC=Date.parse('2026-11-20T00:00:00Z');

test('RSI 的勘探者调价公告保留现行标价，非官网或型号不符的快照不能生效',()=>{
 const prices=resolveShipPriceChanges(priceChanges,{snapshots:[
  {...observation,source_url:'https://example.com/en/pledge/ships'},
  {...observation,ships:[{id:'109',name:'Different variant',msrp:175}]},
 ]},{rawHistory:[rawObservation],now:afterMISC});
 const displayed=applyCatalogShipPrices(priceCatalog,prices).ships[0];
 assert.equal(displayed.msrp,155);
 assert.equal(displayed.price_change.announced_msrp,175);
 assert.match(shipPriceChangeNotice(displayed.price_change,false),/2026-11-19.*155.*175/);
 assert.equal(applyShipRecordPrice(prospector,prices).rsi_msrp,15500);
 assert.equal(readShipPriceChanges(),readShipPriceChanges());
});

test('官网确认勘探者新标价后，详情与规划使用 175 美元并保留历史升级差额',()=>{
 const prices=resolveShipPriceChanges(priceChanges,{snapshots:[observation]},{rawHistory:[rawObservation],now:afterMISC});
 const displayed=applyCatalogShipPrices(priceCatalog,prices).ships[0];
 assert.equal(displayed.msrp,175);
 assert.equal(displayed.warbond,145);
 assert.equal(applyShipRecordPrice(prospector,prices).rsi_msrp,17500);
 assert.equal(shipPriceChangeNotice(displayed.price_change,false),'');
 const db={prepare:()=>({get:slug=>({payload:JSON.stringify({raw:{skus:[{source:'upgrade_api',
  title:'Standard Edition',price:slug==='prospector'?155:185,imported_at:'2026-10-23T10:00:00Z'}]}})})})};
 const pair=officialPairPrices(db,priceCatalog,prospector.id,target.id,prices);
 // the pair ships carry the maker's Chinese name so the page can strip it from zh
 assert.equal(typeof pair.from.manufacturer_zh,'string');
 assert.ok(!pair.from.zh||!pair.from.manufacturer_zh||pair.from.zh.startsWith(pair.from.manufacturer_zh));
 assert.equal(manufacturerZh('Tumbril'),'盾博尔');assert.equal(manufacturerZh(''), '');
 assert.equal(pair.from.msrp,175);
 assert.equal(pair.standard_difference,10);
 assert.match(pair.basis,/官网船体原价差额/);
 assert.equal(pair.historical[0].cost,30);
});

test('勘探者只接受到达北京时间生效日且可与官方原始分币记录逐项匹配的新价',()=>{
 const early={...observation,checked_at:'2026-11-18T15:59:59Z'};
 const earlyRaw={...rawObservation,checked_at:early.checked_at};
 for(const [snapshot,raw,now] of [
  [early,earlyRaw,afterMISC],
  [observation,undefined,afterMISC],
  [observation,{...rawObservation,checked_at:'2026-11-19T16:00:01Z'},afterMISC],
  [observation,{...rawObservation,ships:[{id:'109',name:'Prospector',msrp:175}]},afterMISC],
  [observation,{...rawObservation,ships:[...rawObservation.ships,...rawObservation.ships]},afterMISC],
  [observation,rawObservation,Date.parse('2026-11-19T15:00:00Z')],
 ]){
  const state=resolveShipPriceChanges(priceChanges,{snapshots:[snapshot]},{rawHistory:raw?[raw]:[],now}).get('109');
  assert.equal(state.msrp,155);
  assert.equal(state.notice.announced_msrp,175);
 }
 const actual={...observation,checked_at:'2026-11-18T16:00:00Z'};
 const actualRaw={...rawObservation,checked_at:actual.checked_at};
 const state=resolveShipPriceChanges(priceChanges,{snapshots:[actual]},{rawHistory:[actualRaw],now:afterMISC}).get('109');
 assert.equal(state.msrp,175);
 assert.equal(state.notice,null);
});

test('临近生效公告时会发现后到的原始历史文件，无须重启站点',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-ship-price-evidence-'));
 const checked_at='2026-11-18T16:00:00.000Z';
 const snapshot={...observation,checked_at};
 const originalNow=Date.now;
 try{
  fs.mkdirSync(path.join(root,'sources','official-price-history'),{recursive:true});
  fs.mkdirSync(path.join(root,'public'),{recursive:true});
  fs.writeFileSync(path.join(root,'sources','ship-price-changes.json'),JSON.stringify(priceChanges));
  fs.writeFileSync(path.join(root,'public','official-price-history.json'),JSON.stringify({snapshots:[snapshot]}));
  Date.now=()=>Date.parse(checked_at);
  const initial=readShipPriceChanges(root);
  assert.equal(initial.get('109').msrp,155);
  assert.equal(readShipPriceChanges(root),initial);
  fs.writeFileSync(path.join(root,'sources','official-price-history','2026-11-18T16-00-00.000Z.json'),
   JSON.stringify({...rawObservation,checked_at}));
  const confirmed=readShipPriceChanges(root);
  assert.equal(confirmed.get('109').msrp,175);
  assert.equal(confirmed.get('109').notice,null);
 }finally{
  Date.now=originalNow;
  fs.rmSync(root,{recursive:true,force:true});
 }
});

test('同一 RSI 快照更新精确型号目录价及官网可购状态，保留人工资料、库存和销售历史',()=>{
 const source_url=observation.source_url;
 const row={id:'244',name:' Galaxy ',msrp:400,purchasable:false};
 const prior={checked_at:'2026-11-13T17:00:00Z',source_url,ships:[{...row,msrp:380,purchasable:true}]};
 const latest={checked_at:'2026-11-17T16:00:00Z',source_url,ships:[row,{id:'224',name:'Liberator',msrp:600,purchasable:true}]};
 const bad={...latest,checked_at:'2026-11-18T17:00:00Z',ships:[{...row,msrp:451,purchasable:true},{...row,msrp:999}]};
 const future={...latest,checked_at:'2026-11-21T16:00:00Z',ships:[{...row,msrp:490,purchasable:true}]};
 const thirdParty={...latest,checked_at:'2026-11-19T16:30:00Z',source_url:'https://example.com',ships:[{...row,msrp:1,purchasable:true}]};
 const prices=resolveShipPriceChanges(priceChanges,{currency:'USD',snapshots:[bad,latest,prior,future,thirdParty]},{now:afterMISC});
 const sale_snapshot={purchasable:true,date:'2026-11-14',manually_preserved:'label'};
 const galaxy={id:'244',official_id:'244',name:'GALAXY',permalink:'galaxy',msrp:380,rsi_msrp:38000,status:'flight-ready',
  sale_snapshot,raw:{manual:'A',curated_data:{pledge_availability:'Time-limited',synced_at:'2026-10-25',page_url:'https://starcitizen.tools/Galaxy'}}};
 const liberator={id:'224',official_id:224,name:'Liberator',permalink:'liberator',msrp:575,rsi_msrp:57500};
 const variant={...galaxy,name:'Galaxy reward variant',rsi_msrp:3000};
 const updated=applyShipRecordPrice(galaxy,prices);
 assert.equal(updated.rsi_msrp,40000);
 assert.equal(updated.status,'flight-ready');
 assert.equal(updated.raw.manual,'A');
 assert.equal(updated.sale_snapshot.manually_preserved,'label');
 assert.equal(updated.sale_snapshot.date,'2026-11-18');
 assert.equal(updated.sale_snapshot.purchasable,false);
 assert.equal(updated.last_purchasable_record_at,'2026-11-14');
 assert.equal(applyShipRecordPrice(variant,prices),variant);
 assert.equal(applyShipRecordPrice({...galaxy,official_checked_at:'2026-11-19T00:00:00Z',sale_snapshot:{date:'2026-11-19',purchasable:true}},prices).sale_snapshot.purchasable,true);
 assert.equal(applyShipRecordPrice({...galaxy,official_checked_at:'2026-11-19T00:00:00Z'},prices).rsi_msrp,38000);
 assert.equal(galaxy.rsi_msrp,38000);
 assert.match(shipSaleSnapshot(updated.sale_snapshot,false),/官网目录未开放购买.*2026-11-18/);
 assert.match(shipSaleSnapshot(applyShipRecordPrice(liberator,prices).sale_snapshot,true),/Offered in RSI catalog.*2026-11-18/);
 const offers=[{id:'owned-pack',price:55}];
 const catalog={ships:[galaxy,liberator,variant],offers};
 const displayed=applyCatalogShipPrices(catalog,prices);
 assert.equal(displayed.offers,offers);
 assert.deepEqual(displayed.ships.map(ship=>ship.msrp),[400,600,380]);
 const db={prepare:()=>({get:slug=>({payload:JSON.stringify(slug==='galaxy'?galaxy:liberator)})})};
 const pair=officialPairPrices(db,catalog,'244','224',prices);
 assert.equal(pair.standard_difference,200);
 assert.equal(pair.current_upgrade_sale,'unknown');
 assert.equal(pair.verified_directory_at,latest.checked_at);
 assert.equal(pair.from.sale_metadata.purchasable,false);
 assert.equal(pair.from.sale_metadata.checked_at,'2026-10-25');
 assert.equal(pair.from.sale_metadata.purchasable_checked_at,latest.checked_at);
});
test('维护、降级、中断、未知和缓存不能显示为全部正常',()=>{for(const s of ['degraded','partial_outage','major_outage','maintenance','under_maintenance','new-status'])assert.notEqual(presentStatus(s).tone,'ok');assert.equal(summarizeStatus({summaryStatus:'operational',systems:[{status:'major_outage'}]},false).tone,'error');assert.equal(summarizeStatus({summaryStatus:'operational',systems:[{status:'maintenance'}]},false).tone,'maintenance');assert.equal(summarizeStatus({summaryStatus:'operational'},true).tone,'unknown');assert.equal(summarizeStatus(null,false).tone,'unknown');assert.equal(summarizeStatus({summaryStatus:'operational',systems:[{status:'operational'}]},false).tone,'ok');});
test('官方新闻保留相对发布时间与白名单缩略图，只生成官方文章地址',()=>{const news=parseNews(JSON.parse(fs.readFileSync('sources/community/rsi-news-items.txt')).data);assert.equal(news.length,5);assert.equal(news[0].relative_label,'2 days ago');assert(news.every(x=>x.url.startsWith('https://robertsspaceindustries.com/en/comm-link/')));assert(news.every(x=>!x.image||x.image.startsWith('https://media.robertsspaceindustries.com/')));const bad='<a class="content-block2" href="https://example.com/"><div class="title">Bad</div></a>';assert.equal(parseNews(bad).length,0);});
test('官网状态与新闻独立读取，不查询社区机库，重复读取使用各自缓存',async()=>{const original=globalThis.fetch,urls=[];globalThis.fetch=async url=>{urls.push(url);return {ok:true,text:async()=>'<div class="summary" data-status="operational"></div><div class="component">Platform<span class="component-status" data-status="operational">',json:async()=>url.includes('status.')?{summaryStatus:'operational',systems:[{name:'Platform',status:'operational'}]}:JSON.parse(fs.readFileSync('sources/community/rsi-news-items.txt'))};};const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-official-independent-'));try{const s=await operationsApi(root,'status');assert.equal(s.status.stale,false);assert.equal(urls.length,2);assert(urls[0].includes('status.robertsspaceindustries.com'));const n=await operationsApi(root,'news');assert.equal(n.news.data.length,5);assert.equal(urls.length,3);assert(urls[2].includes('getCommlinkItems'));await operationsApi(root,'status');await operationsApi(root,'news');assert.equal(urls.length,3);assert(!urls.some(x=>x.includes('exectimer')));}finally{globalThis.fetch=original;fs.rmSync(root,{recursive:true,force:true});}});

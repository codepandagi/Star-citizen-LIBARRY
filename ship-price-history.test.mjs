import{test}from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import os from'node:os';import path from'node:path';
import{readPriceHistorySources,shipPriceHistoryApi,shipPricePoints,shipPriceRows}from'./ship-price-history.mjs';
import{shipName,installShipPriceHistory,loadShipPriceHistory,renderHistoryLegend,renderShipPriceHistory}from'./public/ship-price-history.js';

const snapshots=[
 {checked_at:'2026-10-23T18:26:44.285Z',ships:{0:{id:'154',name:'Nova',msrp:120,purchasable:false},1:{id:'222',name:'Railen',msrp:400,purchasable:true}}},
 {checked_at:'2026-11-17T23:19:06.259Z',ships:{0:{id:'154',name:'Nova',msrp:120,purchasable:true},1:{id:'222',name:'Railen',msrp:400,purchasable:true}}},
 {checked_at:'2026-11-20T00:00:00.000Z',ships:{0:{id:'154',name:'Nova',msrp:120,purchasable:true}}},
];
const observations=[
 {checked_at:'2026-11-21T05:24:55.406Z',models:[{id:'154',name:'Nova',msrp:120}],offers:[
  {from:'154',to:'222',type:'CCU',currency:'USD',price:280,targetValue:400,fromValue:120},
  {from:'154',to:'217',type:'WB',currency:'USD',price:680,targetValue:700,fromValue:120},
  {from:'40',to:'217',type:'WB',currency:'USD',price:600,targetValue:720,fromValue:100},
  {from:'1',to:'154',type:'WB',currency:'USD',price:100,targetValue:95,fromValue:20},
  {from:'1',to:'154',type:'WB',currency:'EUR',price:90,targetValue:80,fromValue:20},
 ]},
 {checked_at:'2026-11-17T16:02:41.824Z',models:[],offers:[{from:'154',to:'222',type:'CCU',currency:'USD',price:280,targetValue:400,fromValue:120}]},
];
const historical=[
 {isUpgrade:true,type:'WB',currency:'USD',from:'154',to:'222',price:280,sale_date:'2025-12-02',from_msrp_at_sale:120,to_msrp_at_sale:225,wb_upgrade_value_at_sale:null,source:'IAE 2955 TEST Squadron 存档',verification:'community_documented'},
 {isUpgrade:true,type:'WB',currency:'USD',from:'22',to:'154',price:10,sale_date:'2025-12-02',from_msrp_at_sale:45,to_msrp_at_sale:120,wb_upgrade_value_at_sale:110,source:'TEST Squadron / FZD & Brictoria · IAE 2955',verification:'community_documented'},
 {isUpgrade:true,type:'WB',currency:'USD',from:'40',to:'154',price:20,sale_date:'2025-12-02',from_msrp_at_sale:100,to_msrp_at_sale:120,wb_upgrade_value_at_sale:105,source:'IAE 2955 同日买家记录',verification:'community_documented'},
 {isUpgrade:true,type:'WB',currency:'USD',from:'162',to:'217',price:10,sale_date:'2026-11-17',from_msrp_at_sale:400,to_msrp_at_sale:800,wb_upgrade_value_at_sale:720,verification:'official_observed'},
 {isUpgrade:true,type:'CCU',currency:'USD',from:'154',to:'222',price:150,sale_date:'2026-05-22',from_msrp_at_sale:120,to_msrp_at_sale:400},
 {isUpgrade:true,type:'WB',currency:'EUR',from:'1',to:'154',price:5,sale_date:'2026-05-22',from_msrp_at_sale:20,to_msrp_at_sale:120,wb_upgrade_value_at_sale:110},
 {isUpgrade:false,type:'WB',currency:'USD',from:'1',to:'154',price:5,sale_date:'2026-05-22',from_msrp_at_sale:20,to_msrp_at_sale:120,wb_upgrade_value_at_sale:110},
];
// CCU Game upgrade-SKU dump as stored in details.raw.skus: one row per listing wave (new cig_id per wave).
const skuRecord={raw:{skus:[
 {source:'pledge_store',cig_id:1,title:'Nova',price:120,imported_at:'2024-01-10T00:00:00Z'},
 {source:'upgrade_api',cig_id:14443,title:'Standard Edition',price:120,imported_at:'2024-01-10T13:54:03.000000Z'},
 {source:'upgrade_api',cig_id:17151,title:'Warbond Edition',price:110,imported_at:'2024-07-03T00:00:00Z'},
 {source:'upgrade_api',cig_id:18774,title:'Warbond Edition',price:110,imported_at:'2025-12-03T00:00:00Z'},
 {source:'upgrade_api',cig_id:18831,title:'Imperator Subscribers Edition',price:120,imported_at:'2025-12-03T00:00:00Z'},
 {source:'upgrade_api',cig_id:18830,title:'Imperator Subscribers Warbond Edition',price:115,imported_at:'2025-12-03T00:00:00Z'},
 {source:'upgrade_api',cig_id:99999,title:'Warbond Edition',price:0,imported_at:'2025-12-04T00:00:00Z'},
 ],curated_data:{original_pledge_price:105,original_warbond_price:95,concept_date:'2017-12-19',sale_date:'2017-12-22'}}};
const sources=()=>({snapshots,observations,historical});

test('SKU dump rows become dated regular / Warbond points (one per listing wave)',()=>{
 const points=shipPricePoints({ship:{id:'154'},record:skuRecord,snapshots:[],observations:[],historical:[]});
 assert.deepEqual(points.get('2024-01-10').regular,{price:120,source:'sku'});
 assert.deepEqual(points.get('2024-07-03').warbond,{price:110,source:'sku'});
 assert.deepEqual(points.get('2025-12-03'),{date:'2025-12-03',regular:null,warbond:{price:110,source:'sku'}});
 assert.equal(points.has('2025-12-04'),false,'zero-priced SKU is ignored');
 const withSubscribers=shipPricePoints({ship:{id:'154'},record:{raw:{skus:[{source:'upgrade_api',cig_id:2,title:'Imperator Subscribers Warbond Edition',price:115,imported_at:'2025-12-03T00:00:00Z'}]}},snapshots:[],observations:[],historical:[]});
 assert.equal(withSubscribers.size,0,'subscriber editions are not used as the ship price');
});

test('every dated observation of a ship is merged with the most reliable source per field',()=>{
 const points=shipPricePoints({ship:{id:'154'},record:skuRecord,...sources(),current:{msrp:120,checkedAt:'2026-11-17T23:19:06.259Z'}});
 assert.deepEqual(points.get('2026-11-21'),{date:'2026-11-21',regular:{price:120,source:'observed'},warbond:{price:95,source:'observed'}});
 assert.deepEqual(points.get('2026-11-17'),{date:'2026-11-17',regular:{price:120,source:'current'},warbond:null});
 assert.deepEqual(points.get('2026-10-23'),{date:'2026-10-23',regular:{price:120,source:'catalog'},warbond:null});
 // Community records: lowest Warbond value of the day, regular price from the same-day record.
 assert.deepEqual(points.get('2025-12-02'),{date:'2025-12-02',regular:{price:120,source:'record'},warbond:{price:105,source:'record'}});
 assert.deepEqual(points.get('2025-12-03'),{date:'2025-12-03',regular:null,warbond:{price:110,source:'sku'}});
 assert.deepEqual(points.get('2024-01-10'),{date:'2024-01-10',regular:{price:120,source:'sku'},warbond:null});
 assert.deepEqual(points.get('2017-12-22'),{date:'2017-12-22',regular:{price:105,source:'concept'},warbond:{price:95,source:'concept'}});
 // The USD CCU record still dates Nova's regular price; the EUR record is skipped entirely.
 assert.deepEqual(points.get('2026-05-22'),{date:'2026-05-22',regular:{price:120,source:'record'},warbond:null});
 const perseus=shipPricePoints({ship:{id:'217'},...sources()});
 assert.deepEqual(perseus.get('2026-11-21').warbond,{price:700,source:'observed'});
 assert.deepEqual(perseus.get('2026-11-17'),{date:'2026-11-17',regular:{price:800,source:'observed'},warbond:{price:720,source:'observed'}});
});

test('rows are newest first and only the oldest row of a new regular price is flagged',()=>{
 const rows=shipPriceRows({ship:{id:'222'},...sources(),current:{msrp:400,checkedAt:'2026-11-17T23:19:06.259Z'}});
 assert.deepEqual(rows.map(r=>[r.date,r.regular,r.regular_source,r.warbond,r.changed]),[
  ['2026-11-21',400,'observed',null,0],['2026-11-17',400,'current',null,0],['2026-10-23',400,'catalog',null,0],['2026-05-22',400,'record',null,175],['2025-12-02',225,'record',null,0],
 ]);
 const nova=shipPriceRows({ship:{id:'154'},record:skuRecord,...sources(),current:{msrp:120,checkedAt:'2026-11-17T23:19:06.259Z'}});
 assert.equal(nova.length,10);
 assert.equal(nova[0].date,'2026-11-21');
 assert.deepEqual(nova.filter(r=>r.changed).map(r=>r.date+':'+r.changed),['2024-01-10:15']);
 assert.deepEqual(shipPriceRows({ship:{id:'999'},...sources()}),[]);
});

test('the API answers for known ids, flags unknown ids and rejects empty requests',()=>{
 const db={prepare:()=>({get:slug=>slug==='nova-permalink'?{payload:JSON.stringify(skuRecord)}:undefined})};
 const ships=[{id:'154',name:'Nova',zh:'盾博尔 新星',msrp:120,msrp_checked_at:'2026-11-17T23:19:06.259Z',permalink:'nova-permalink'},{id:'222',name:'Railen',msrp:400,permalink:'railen'}];
 const data=shipPriceHistoryApi({db,ships,sources:sources(),ids:'154, 222 ,999'});
 assert.equal(data.currency,'USD');
 assert.deepEqual(data.sources,{catalog_snapshots:3,observation_dates:['2026-11-17','2026-11-21'],historical_records:7});
 assert.deepEqual(data.ships.map(s=>s.id+':'+(s.error||s.rows.length)),['154:10','222:5','999:unknown_ship']);
 assert.equal(data.ships[0].zh,'盾博尔 新星');assert.equal(data.ships[0].msrp,120);
 assert.equal(shipPriceHistoryApi({db,ships,sources:sources(),ids:''}),null);
 assert.equal(shipPriceHistoryApi({db,ships,sources:sources(),ids:undefined}),null);
});

test('source files are re-read only when they change on disk',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-price-history-'));
 fs.mkdirSync(path.join(root,'public'),{recursive:true});fs.mkdirSync(path.join(root,'sources'),{recursive:true});
 fs.writeFileSync(path.join(root,'public/official-price-history.json'),JSON.stringify({snapshots}));
 fs.writeFileSync(path.join(root,'sources/ccu-rsi-observations.json'),JSON.stringify(observations[1]));
 const cache={files:new Map(),value:null};
 const first=readPriceHistorySources(root,cache);
 assert.equal(first.snapshots.length,3);assert.equal(first.observations.length,1);assert.equal(first.historical.length,0);
 assert.equal(readPriceHistorySources(root,cache),first);
 const later=Date.now()+5000;fs.utimesSync(path.join(root,'sources/ccu-rsi-observations.json'),later/1000,later/1000);
 assert.notEqual(readPriceHistorySources(root,cache),first);
 assert.equal(readPriceHistorySources('/nonexistent',{files:new Map(),value:null}).snapshots.length,0);
 fs.rmSync(root,{recursive:true,force:true});
});

const apiShip=(id,name,rows)=>({id,name,zh:null,msrp:null,msrp_checked_at:null,price_change:null,rows});

test('the ship name beside the heading drops the maker the catalog writes into the Chinese name',()=>{
 assert.equal(shipName({zh:'盾博尔 新星',name:'Nova',manufacturer_zh:'盾博尔'}),'新星');
 assert.equal(shipName({zh:'莱伦',name:'Railen',manufacturer_zh:'盖塔克制造'}),'莱伦');
 assert.equal(shipName({zh:'',name:'Railen',manufacturer_zh:''}),'Railen');
 assert.equal(shipName({zh:'盾博尔 新星',name:'Nova',manufacturer_zh:'盾博尔'},true),'Nova');
 assert.equal(shipName(null),'');
});

test('rendered history shows one bare dated list per ship with the ship name beside both visible price headers',()=>{
 const rows=[{date:'2026-11-21',regular:120,regular_source:'observed',warbond:95,warbond_source:'observed',changed:0},{date:'2024-01-10',regular:120,regular_source:'sku',warbond:null,warbond_source:null,changed:15}];
 const html=renderShipPriceHistory({from:{...apiShip('154','Nova',rows),zh:'盾博尔 新星',manufacturer_zh:'盾博尔'},to:apiShip('222','Railen',[{date:'2026-10-23',regular:400,regular_source:'catalog',warbond:null,warbond_source:null,changed:175}])});
 assert.equal((html.match(/class="sph-col"/g)||[]).length,2);
 for(const name of ['新星','Railen'])assert.ok(html.includes('<thead><tr><th scope="col"><span class="sph-vh">日期 · </span>'+name+'</th><th scope="col">原价</th><th scope="col">WB 价</th></tr></thead>'));
 assert.ok(html.includes('<article class="sph-col" data-sph-role="from" data-sph-ship="154" aria-label="起始船 · 新星">'));
 // Every price is a plain-looking button that applies it to the ship above; empty cells stay dashes.
 assert.ok(html.includes('<tr><td>2026-11-21</td><td class=""><button type="button" class="sph-pick" data-sph-date="2026-11-21" data-sph-field="regular" data-sph-price="120" aria-pressed="false" aria-label="套用 2026-11-21 常规 $120.00" title="套用为上方该船的价格">$120.00</button></td><td class="sph-wb"><button type="button" class="sph-pick" data-sph-date="2026-11-21" data-sph-field="warbond" data-sph-price="95" aria-pressed="false" aria-label="套用 2026-11-21 WB $95.00" title="套用为上方该船的价格">$95.00</button></td></tr>'));
 assert.ok(html.includes('<tr><td>2024-01-10</td><td class="is-up"><button type="button" class="sph-pick" data-sph-date="2024-01-10" data-sph-field="regular" data-sph-price="120" aria-pressed="false"'));
 assert.ok(html.includes('<td class="sph-none">—</td></tr>'));
 assert.ok(html.includes('<tr><td>2026-10-23</td><td class="is-up"><button type="button" class="sph-pick" data-sph-date="2026-10-23" data-sph-field="regular" data-sph-price="400"'));
 assert.ok(!html.includes('降价'));
 assert.ok(!html.includes('data-history-legend'));
 assert.deepEqual([...renderHistoryLegend().matchAll(/<\/i>(.*?)<\/li>/g)].map(match=>match[1]),['常规价','WB 价','涨价']);
 assert.ok(html.includes('<div class="sph-columns"><article class="sph-col" data-sph-role="from"'));
 for(const banned of ['▲','▼','税前','折后价','<strong>'])assert.ok(!html.includes(banned),banned+' must not appear');
 // The cell a ship currently uses is marked as chosen.
 const marked=renderShipPriceHistory({from:apiShip('154','Nova',rows),to:apiShip('222','Railen',[]),marks:{'154':{date:'2024-01-10',field:'regular'}}});
 assert.ok(marked.includes('<button type="button" class="sph-pick is-selected" data-sph-date="2024-01-10" data-sph-field="regular" data-sph-price="120" aria-pressed="true"'));
 assert.equal((marked.split('aria-pressed="true"').length-1),1);
 const english=renderShipPriceHistory({from:{id:'9',error:'unknown_ship'},to:apiShip('222','Railen',[]),english:true});
 assert.ok(english.includes('Date · </span>Railen</th><th scope="col">Regular</th><th scope="col">WB</th>'));
 assert.ok(english.includes('No history for this model.'));assert.ok(english.includes('No dated price record yet.'));
 assert.ok(!english.includes('sph-hint'));
});

test('the history is fetched once per pair and installed into the container',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async url=>{calls.push(url);return {ok:true,json:async()=>({currency:'USD',ships:[apiShip('154','Nova',[{date:'2026-11-21',regular:120,warbond:95,changed:0}]),apiShip('222','Railen',[])]})};});
 const data=await loadShipPriceHistory(['154','222']);
 assert.deepEqual(calls,['/api/ccu/ship-price-history?ids=154,222']);
 assert.deepEqual(data.ships.map(s=>s.rows.length),[1,0]);
 const container={innerHTML:''};
 await installShipPriceHistory(container,{from:{id:'154'},to:{id:'222'},english:false});
 assert.ok(container.innerHTML.includes('<section class="ship-price-history" aria-label="历史价格">'));
 assert.ok(container.innerHTML.includes('<td class="sph-wb"><button type="button" class="sph-pick" data-sph-date="2026-11-21" data-sph-field="warbond" data-sph-price="95"'));
 assert.ok(container.innerHTML.includes('>$95.00</button></td>'));
 assert.ok(container.innerHTML.includes('暂无带日期的价格记录。'));
 await assert.rejects(loadShipPriceHistory(['154'],async()=>({ok:false,status:500,json:async()=>({error:'boom'})})),/boom/);
});

test('picking a price reports it and the chosen mark moves without redrawing the lists',async t=>{
 const rows=[{date:'2026-11-21',regular:120,warbond:95,changed:0},{date:'2024-01-10',regular:120,warbond:110,changed:15}];
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({currency:'USD',ships:[apiShip('154','Nova',rows),apiShip('222','Railen',[])]})}));
 const handlers={};let html='',draws=0,loaded=null;
 const button=(date,field,price)=>{const state={dataset:{sphDate:date,sphField:field,sphPrice:String(price)},pressed:'false',on:false,setAttribute(name,value){if(name==='aria-pressed')this.pressed=value;},classList:{toggle(name,on){if(name==='is-selected')state.on=on;}},closest:selector=>selector==='[data-sph-ship]'?{dataset:{sphShip:'154'}}:null};return state;};
 const cells=[button('2026-11-21','regular',120),button('2026-11-21','warbond',95),button('2024-01-10','regular',120),button('2024-01-10','warbond',110)];
 const container={
  set innerHTML(value){html=value;draws++;},get innerHTML(){return html;},
  addEventListener(type,fn){handlers[type]=fn;},
  querySelectorAll:selector=>selector==='.sph-pick'?cells:[]
 };
 const picks=[];
 await installShipPriceHistory(container,{from:{id:'154'},to:{id:'222'},onPick:pick=>picks.push(pick),onLoad:rows=>{loaded=rows;},getMarks:()=>({'154':{date:'2024-01-10',field:'warbond'}})});
 // drawn twice in total: the loading line, then the lists; marks never trigger another draw
 assert.equal(draws,2);
 assert.deepEqual([...loaded],[['154',rows],['222',[]]]);
 // the first draw carries the mark in its own markup
 assert.ok(html.includes('<button type="button" class="sph-pick is-selected" data-sph-date="2024-01-10" data-sph-field="warbond" data-sph-price="110" aria-pressed="true"'));
 assert.equal((html.split('aria-pressed="true"').length-1),1);
 container.__sphMark({'154':{date:'2024-01-10',field:'warbond'}});
 assert.deepEqual(cells.map(cell=>cell.on),[false,false,false,true]);
 assert.deepEqual(cells.map(cell=>cell.pressed),['false','false','false','true']);
 container.__sphMark({'154':{date:'2026-11-21',field:'regular'}});
 assert.deepEqual(cells.map(cell=>cell.on),[true,false,false,false]);
 container.__sphMark({});
 assert.deepEqual(cells.filter(cell=>cell.on),[]);
 assert.equal(draws,2);
 handlers.click({target:{closest:selector=>selector==='.sph-pick'?cells[2]:null}});
 handlers.click({target:{closest:()=>null}});
 assert.deepEqual(picks,[{shipId:'154',date:'2024-01-10',field:'regular',price:120}]);
 // nothing to pick when no handler is interested, and the plain-object container from older tests still works
 const plain={innerHTML:''};
 await installShipPriceHistory(plain,{from:{id:'154'},to:{id:'222'}});
 assert.ok(plain.innerHTML.includes('data-sph-ship="154"'));
});

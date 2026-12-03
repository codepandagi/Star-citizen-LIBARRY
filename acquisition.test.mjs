import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
import {mergeLiveShipPurchases,normalizePurchases,purchasesApi} from './purchases-api.mjs';import {placeName,purchaseRoute,selectPurchases} from './public/purchase-model.js';import {quantity,rewardProbability,filterExchanges} from './public/exchange-model.js';import {createServer} from './server.mjs';
import {libraryCatalog} from './library-catalog-api.mjs';
const catalog=JSON.parse(fs.readFileSync('public/wikelo-data.json')),db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
test('购买报价只接受正数买价，同终端优先采用详细源记录，不混用租金与美元',()=>{const rows=normalizePurchases({raw:{uex_prices:{purchase:[{terminal_id:149,price_buy:123,date_updated:'2026-10-17',game_version:'4.10.2',terminal_name:'New Deal'},{terminal_id:148,price_buy:0},{terminal_id:150,price_rent:8}]}}},[{terminal_id:149,terminal:'Old',price:999},{terminal_id:99,price:-1}]);assert.equal(rows.length,1);assert.equal(rows[0].price,123);assert.equal(rows[0].currency,'aUEC');assert.equal(rows[0].game_version,null);assert.equal(rows[0].source_version,'4.10.2');assert.equal(rows[0].updated_at,'2026-10-17');});
test('地区筛选、中英文搜索、地点去重与价格排序保留正确店铺对应关系',()=>{const rows=[{terminal:'New Deal',system:'Stanton',planet:'Hurston',city:'Lorville',location:'Lorville',price:200},{terminal:'Astro Armada',system:'Stanton',planet:'ArcCorp',city:'Area 18',price:100},{terminal:'Shop',system:'Nyx',city:'Levski',price:50}];assert.equal(selectPurchases(rows,{q:'罗威尔'})[0].price,200);assert.equal(selectPurchases(rows,{system:'Stanton',region:'ArcCorp'}).length,1);assert.equal(selectPurchases(rows)[0].price,50);assert.equal(purchaseRoute(rows[0]).filter(s=>s.name==='Lorville').length,1);assert.equal(placeName('Shop New Deal'),'商店 · New Deal');});
test('实船与装备均有独立 aUEC 地点接口，价格与时间不丢失',()=>{const ship=purchasesApi(db,'100i-5de38406b8');assert(ship.total>=2);assert(ship.rows.every(p=>p.currency==='aUEC'&&p.price>0));assert(ship.rows.some(p=>p.city==='Lorville'));const item=purchasesApi(db,'omnisky-iii-cannon-4709520421');assert(item.total>0);assert(item.rows.some(p=>p.updated_at));assert.equal(purchasesApi(db,'nonexistent'),null);});
test('交付计划不混合 SCU 和件，保留区间、缺失数量和仅有目标上限',()=>{assert.equal(quantity({min:24,max:24,unit:'SCU'},3),'72 SCU');assert.equal(quantity({min:null,max:1,unit:'件'},2),'目标 2 件');assert.equal(quantity({min:2,max:5,unit:'件'},2),'4–10 件');assert.equal(quantity({min:null,max:null,unit:'件'}),'数量待确认');});
test('随机奖励按组权重计算，不把奖励池误列为全额保证获得',()=>{assert.equal(rewardProbability([{weight:1},{weight:3}],0),25);assert.equal(rewardProbability([{weight:null},{weight:3}],0),null);assert.equal(rewardProbability([{weight:0},{weight:0}],0),null);const hungry=catalog.data.find(x=>x.name==='Very Hungry');assert(hungry.reward_groups.length>1);assert(hungry.reward_groups.every(g=>g.items.length>0));assert.equal(hungry.category,'supplies');});
test('当前发布合约材料与奖励 UUID、中文标题、版本一致；未发布合约不能混入',()=>{const source=JSON.parse(fs.readFileSync('sources/wikelo/verified-missions.json'));assert.equal(catalog.data.length,71);assert.equal(catalog.data.filter(x=>x.category==='vehicles').length,42);for(const m of catalog.data){assert(/[\u3400-\u9fff]/.test(m.zh));assert.equal(m.version,catalog.version);const original=source.data.find(x=>x.uuid===m.id);assert(original.released&&!original.not_for_release&&!original.work_in_progress);assert.equal(m.orders.length,original.hauling_orders.length);assert.deepEqual(m.orders.map(x=>x.uuid),original.hauling_orders.map(x=>x.uuid));assert.equal(m.reward_groups.length,original.reward_groups.length);}const atls=filterExchanges(catalog.data,{q:'让 ATLS 开火'})[0];assert.equal(atls.orders.find(x=>x.name==='Wikelo Favor').max,2);assert.equal(atls.orders.find(x=>x.name==='NN-13 Cannon').max,2);assert.equal(filterExchanges(catalog.data,{item:atls.orders[0].uuid}).some(x=>x.id===atls.id),true);});
test('新页面和关联 API 可用，摄影展入口移除但授权背景仍可用',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;try{const c=await(await fetch(base+'/api/wikelo')).json();assert.equal(c.data.length,71);const linked=await(await fetch(base+'/api/wikelo?item=3b1cf59f-1e6b-4a91-9edb-f8c5ddf791ae')).json();assert(linked.data.length>0&&linked.data.length<71);assert.equal((await fetch(base+'/api/purchases/100i-5de38406b8')).status,200);assert.equal((await fetch(base+'/wikelo')).status,200);const index=await(await fetch(base+'/')).text();assert(!index.includes('href="/photography"'));assert(index.includes('href="/wikelo"'));const removed=await fetch(base+'/photography?photo=1',{redirect:'manual'});assert.equal(removed.status,302);assert.equal(removed.headers.get('location'),'/');assert.equal((await fetch(base+'/photography/photo-348.webp')).status,200);}finally{s.closeAllConnections();await new Promise(r=>s.close(r));}});
test('正式服购买按精确型号与终端显示，PTU 历史保持独立',()=>{
 const taurus=purchasesApi(db,'constellation-mk-iv-taurus-362ab96f42');
 assert.deepEqual(new Set(taurus.rows.map(row=>row.city)),new Set(['Lorville','Levski']));
 assert.equal(taurus.min_price,7641650);
 assert.equal(taurus.live_observation.comparison_price,7641648);
 assert.deepEqual(taurus.ptu_rows,[]);
 const examples=[
  {slug:'ironclad-ace5e848b1',name:'Ironclad',shops:[[791,41773280]],ptu:11773279},
  {slug:'ironclad-assault-3f47dbbbd2',name:'Ironclad Assault',shops:[[494,42880220],[473,42880220],[528,42880220]],ptu:15137073},
  {slug:'m50-33e1f6a2b5',name:'M50',shops:[[149,1424430],[148,1499400]]},
  {slug:'m80-f5b5d5e83b',name:'M80',shops:[[148,7938000]],ptu:7938000}
 ];
 for(const {slug,name,shops,ptu} of examples){
  const item=purchasesApi(db,slug),live=item.rows.filter(row=>row.channel==='LIVE');
  assert.deepEqual(live.map(row=>[row.terminal_id,row.price]),shops);
  assert(live.every(row=>row.game_version==='4.10.3'&&row.currency==='aUEC'&&Number.isFinite(Date.parse(row.checked_at))&&row.source_url.startsWith('https://')));
  if(name!=='M50')assert(live.every(row=>row.game_build==='4.10.3-LIVE.13165946'));
  if(ptu)assert.deepEqual(item.ptu_rows.map(row=>[row.price,row.channel,row.game_version]),[[ptu,'PTU',null]]);
  else assert.deepEqual(item.ptu_rows,[]);
  const search=new URL('http://local/api/ships?auec=1&q='+encodeURIComponent(name));
  const card=libraryCatalog(db,search,process.cwd(),purchasesApi).data.find(row=>row.permalink===slug);
  assert.equal(card.auec_live_version,'4.10.3');
  assert.equal(card.auec_live_min,shops[0][1]);
 }
});
test('正式服记录覆盖同终端旧价，未知终端与其它历史地点保留',()=>{
 const history=[
  {terminal_id:791,terminal:"Teach's Ship Shop - Levski",system:'Nyx',city:'Levski',price:10},
  {terminal:'Buy and Fly',system:'Pyro',station:'Ruin Station',price:20},
  {terminal:'Buy and Fly',system:'Pyro',price:30},
  {terminal_id:149,terminal:'New Deal',system:'Stanton',city:'Lorville',price:40}
 ];
 const observation={game_version:'4.10.3',checked_at:'2026-11-15',source_url:'https://example.test/shops',rows:[
  {terminal_id:791,terminal:"Teach's Ship Shop",system:'Nyx',city:'Levski',price:500},
  {terminal:'Buy and Fly',system:'Pyro',station:'Ruin Station',price:600},
  {terminal:'Buy and Fly',system:'Pyro',station:'Checkmate',price:700},
  {terminal:'Invalid',system:'Pyro',price:0}
 ]};
 const rows=mergeLiveShipPurchases(history,observation);
 assert.deepEqual(rows.map(row=>row.price),[30,40,500,600,700]);
 assert.deepEqual(rows.filter(row=>row.channel==='LIVE').map(row=>row.price),[500,600,700]);
});


test('已核官方新船没有游戏币报价时返回空记录并保留未知 UUID',()=>{
 const entry={permalink:'marauder-rsi-329',name:'Marauder',zh:'德雷克 劫掠者',official_id:'329',raw:{official_id:'329'}};
 const result=purchasesApi(db,entry.permalink,entry);
 assert.equal(result.uuid,null);assert.equal(result.total,0);assert.equal(result.min_price,null);
 assert.equal(result.snapshot,null);assert.deepEqual(result.rows,[]);assert.deepEqual(result.ptu_rows,[]);
 assert.equal(result.live_observation,null);assert.equal(result.name,'德雷克 劫掠者');
 assert.equal(purchasesApi(db,'not-this-model',entry),null);
});

test('新船购买入口区分无报价的已知型号和不存在的词条',async()=>{
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const response=await fetch(base+'/api/purchases/marauder-rsi-329');assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.slug,'marauder-rsi-329');assert.equal(data.total,0);
  assert.equal(data.uuid,null);assert.equal(data.min_price,null);assert.deepEqual(data.rows,[]);
  assert.equal((await fetch(base+'/api/purchases/not-a-known-ship')).status,404);
  const old=await(await fetch(base+'/api/purchases/100i-5de38406b8')).json();assert(old.total>=2);assert(old.min_price>0);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

test.after(()=>db.close());

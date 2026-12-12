import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createServer} from './server.mjs';import {feedbackSummary,openFeedbackStore,validateFeedback} from './market-feedback.mjs';import {priceTrendSVG} from './public/ccu-market.js';
import {upgradePairObservations} from './ccu-prices.mjs';
import {renderUpgradeObservations} from './public/ccu-market.js';
const catalog={ships:[{id:'a',name:'A',msrp:120},{id:'b',name:'B',msrp:190}]};
test('实查升级报价按精确方向、24 小时核验期和税前美元展示',()=>{
 const checked_at='2026-11-17T15:00:00.000Z',checked=Date.parse(checked_at),day=24*60*60*1000;
 const wb={from:163,to:'164',type:'WB',price:10,sku:'internal-sku',availableNow:true,limitedTimeOffer:true};
 const standard={...wb,type:'CCU',price:50,availableNow:false,limitedTimeOffer:false};
 const snapshot={checked_at,offers:[wb,standard,{...wb,sku:'second-sku'},{...wb,from:'162',price:25},{...wb,price:'5'}]};
 const fresh=upgradePairObservations(snapshot,'163','164',checked+day-1);
 assert.deepEqual(fresh,{upgrade_observed_at:checked_at,upgrade_observations:[
  {type:'WB',price:10,availableNow:true,limitedTimeOffer:true},
  {type:'CCU',price:50,availableNow:false,limitedTimeOffer:false},
 ]});
 const html=renderUpgradeObservations(fresh.upgrade_observations,fresh.upgrade_observed_at,false,checked+day-1);
 assert.match(html,/税前.*北京时间.*WB 升级包.*\$10\.00.*核验时可购.*限时优惠.*需使用新资金.*普通 CCU.*核验时未开放.*结账页.*截止时间待核实/s);
 assert.doesNotMatch(html,/source_url|internal-sku|<a /);
 assert.match(renderUpgradeObservations(fresh.upgrade_observations,checked_at,true,checked),/USD before tax.*Warbond CCU.*New funds required.*cutoff time is unverified/s);
 assert.equal(renderUpgradeObservations(fresh.upgrade_observations,checked_at,false,checked+day),'');
 for(const [from,to,now] of [['163','164',checked-1],['163','164',checked+day],['164','163',checked],['111','164',checked]]){
  assert.deepEqual(upgradePairObservations(snapshot,from,to,now),{upgrade_observations:[],upgrade_observed_at:null});
 }
});
test('反馈校验拒绝无效型号、负价格、非法币种和未来日期，不根据差价猜测 WB',()=>{const x={from:'a',to:'b',type:'UNKNOWN',currency:'CNY',variant:'legacy',price:'222.00',kind:'asking',platform:'xianyu',observed_date:new Date().toISOString().slice(0,10)};assert.equal(validateFeedback(x,catalog).amount,22200);assert.equal(validateFeedback(x,catalog).type,'UNKNOWN');for(const patch of [{to:'a'},{price:-1},{price:'1.123'},{currency:'EUR'},{type:'fake'},{variant:'paint'},{observed_date:'2099-01-01'},{observed_date:'2026-02-31'},{website:'spam'}])assert.throws(()=>validateFeedback({...x,...patch},catalog));});
test('趋势按属性、版别、币种及标价成交分别计算每日中位数，不插造额外日期',()=>{const rows=[{price:200,currency:'CNY',type:'WB',variant:'legacy',kind:'asking',observed_date:'2026-10-23'},{price:220,currency:'CNY',type:'WB',variant:'legacy',kind:'asking',observed_date:'2026-10-23'},{price:230,currency:'CNY',type:'WB',variant:'legacy',kind:'asking',observed_date:'2026-10-24'},{price:5,currency:'USD',type:'WB',variant:'legacy',kind:'asking',observed_date:'2026-10-24'},{price:180,currency:'CNY',type:'WB',variant:'legacy',kind:'trade',observed_date:'2026-10-24'}];const g=feedbackSummary(rows);assert.equal(g.length,3);assert.deepEqual(g[0].series.map(x=>[x.date,x.median,x.count]),[['2026-10-23',210,2],['2026-10-24',230,1]]);assert.equal(g[0].min,200);assert.equal(g[0].max,230);assert(priceTrendSVG(g[0]).includes('polyline'));assert(!priceTrendSVG(g[1]).includes('polyline'));});
test('真实 HTTP 提交持久化、同日覆盖去重、重启保留、跨站与越权拒绝、自己的记录可撤回',async()=>{const directory=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-market-test-'));let server=createServer(undefined,{feedbackDirectory:directory}),base;const start=async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port;};await start();const close=async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));};try{const query='/api/ccu/feedback?from=154&to=226&currency=CNY';const first=await fetch(base+query),cookie=first.headers.get('set-cookie').split(';')[0];const x={from:'154',to:'226',type:'CCU',currency:'CNY',variant:'legacy',price:'222',kind:'asking',platform:'xianyu',observed_date:new Date().toISOString().slice(0,10),note:'<img src=x onerror=alert(1)>'};const post=(body=x,origin=base,c=cookie,suffix='')=>fetch(base+'/api/ccu/feedback'+suffix,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:c},body:JSON.stringify(body)});assert.equal((await post(x,'https://example.org')).status,403);const result=await post();assert.equal(result.status,201);const id=(await result.json()).id;assert.equal((await post({...x,price:230})).status,200);let data=await(await fetch(base+query,{headers:{Cookie:cookie}})).json();assert.equal(data.total,1);assert.equal(data.rows[0].price,230);assert.equal(data.rows[0].mine,true);assert(!JSON.stringify(data).includes('contributor'));assert.equal(data.rows[0].note,x.note);const stranger=(await fetch(base+query)).headers.get('set-cookie').split(';')[0];assert.equal((await post({},base,stranger,'/'+id+'/withdraw')).status,403);assert.equal((await post({},base,stranger,'/'+id+'/flag')).status,200);const paintIds=[];for(const note of ['BIS 红色','BIS 蓝色']){const rr=await post({...x,variant:'paint',note});assert.equal(rr.status,201);paintIds.push((await rr.json()).id);}const paint=await(await fetch(base+query+'&variant=paint',{headers:{Cookie:cookie}})).json();assert.equal(paint.total,2);assert.equal(paint.groups.length,2);for(const pid of paintIds)assert.equal((await post({},base,cookie,'/'+pid+'/withdraw')).status,200);await close();server=createServer(undefined,{feedbackDirectory:directory});await start();data=await(await fetch(base+query,{headers:{Cookie:cookie}})).json();assert.equal(data.total,1);assert.equal(data.rows[0].mine,true);assert.equal((await post({},base,cookie,'/'+id+'/withdraw')).status,200);assert.equal((await(await fetch(base+query)).json()).total,0);}finally{await close();fs.rmSync(directory,{recursive:true,force:true});}});
test('新星到木筏优先展示官网现行差额，历史同日 SKU 推算成本与节省分开标注',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));try{const response=await fetch('http://127.0.0.1:'+server.address().port+'/api/ccu/prices?from=154&to=226'),d=await response.json();assert.equal(response.status,200);assert.equal(d.standard_difference,70);assert(d.historical.some(h=>h.cost===5&&h.saving===65));assert(d.historical.every(h=>h.basis.includes('非订单成交价')));assert.equal(d.current_upgrade_sale,'unknown');}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}});

test('常驻与限时 WB/CCU 分开统计，缺价型号保持未知而不生成零元价格',async()=>{const day=new Date().toISOString().slice(0,10);const groups=feedbackSummary([{price:5,currency:'USD',type:'WB',sale_type:'permanent',variant:'current',kind:'asking',observed_date:day},{price:10,currency:'USD',type:'WB',sale_type:'limited',variant:'current',kind:'asking',observed_date:day}]);assert.equal(groups.length,2);assert.deepEqual(new Set(groups.map(x=>x.sale_type)),new Set(['permanent','limited']));const store=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-cadence-'));const server=createServer(undefined,{feedbackDirectory:store});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;try{const cat=await(await fetch(base+'/api/ccu/catalog')).json();const missing=cat.ships.find(x=>!x.msrp);assert(missing);const priced=cat.ships.find(x=>x.msrp>0);const d=await(await fetch(base+'/api/ccu/prices?from='+priced.id+'&to='+missing.id)).json();assert.equal(d.standard_difference,null);const r=await fetch(base+'/api/ccu/feedback?from=154&to=226');const cookie=r.headers.get('set-cookie').split(';')[0];const post=await fetch(base+'/api/ccu/feedback',{method:'POST',headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify({from:'154',to:'226',type:'WB',sale_type:'limited',currency:'USD',price:'5',variant:'legacy',kind:'asking',platform:'player',observed_date:day})});assert.equal(post.status,201);const data=await(await fetch(base+'/api/ccu/feedback?from=154&to=226&sale_type=limited')).json();assert.equal(data.rows[0].sale_type,'limited');assert.equal((await(await fetch(base+'/api/ccu/feedback?from=154&to=226&sale_type=permanent')).json()).total,0);}finally{server.closeAllConnections();await new Promise(r=>server.close(r));fs.rmSync(store,{recursive:true,force:true});}});

test('重新上架的 CIG ID 分开保存和统计，旧记录与未填 ID 的记录仍可查',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-ccu-listings-'));
 const server=createServer(undefined,{feedbackDirectory:directory});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const origin='http://127.0.0.1:'+server.address().port,endpoint=origin+'/api/ccu/feedback';
  const url=endpoint+'?from=154&to=226&variant=current&currency=USD';
  const initial=await fetch(url),cookie=initial.headers.get('set-cookie').split(';')[0];
  const base={from:'154',to:'226',type:'WB',currency:'USD',variant:'current',price:5,kind:'trade',
   platform:'player',observed_date:new Date().toISOString().slice(0,10)};
  const submit=async patch=>fetch(endpoint,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({...base,...patch})});
  const legacy=await (await submit({})).json(),a=await (await submit({cig_id:'12345'})).json(),b=await (await submit({cig_id:'67890'})).json();
  assert.equal(new Set([legacy.id,a.id,b.id]).size,3);
  const update=await (await submit({cig_id:'12345',price:4})).json();
  assert.equal(update.id,a.id);assert.equal(update.updated,true);
  const data=await (await fetch(url,{headers:{cookie}})).json();
  assert.equal(data.total,3);
  assert.deepEqual(new Set(data.groups.map(group=>group.cig_id)),new Set([null,'12345','67890']));
  assert.equal(data.rows.find(row=>row.cig_id==='12345').price,4);
  assert.equal((await submit({cig_id:'not-a-catalog-id'})).status,400);
  const paint={variant:'paint',note:'蓝色涂装',cig_id:'12345'};
  const oldPaint=await (await submit(paint)).json();
  const historic=await (await submit({...paint,price_basis:'legacy'})).json();
  const custom=await (await submit({...paint,price_basis:'custom'})).json();
  assert.equal(new Set([oldPaint.id,historic.id,custom.id]).size,3);
  const edited=await (await submit({...paint,price_basis:'custom',price:9})).json();
  assert.equal(edited.id,custom.id);
  const records=await (await fetch(endpoint+'?from=154&to=226&variant=paint&days=all',{headers:{cookie}})).json();
  assert.deepEqual(new Set(records.groups.map(g=>g.price_basis)),new Set([null,'legacy','custom']));
  assert.equal(records.rows.find(r=>r.id===custom.id).cig_id,'12345');
  assert.equal((await submit({variant:'custom',price_basis:'custom',price:22.55})).status,201);
  assert.equal((await submit({variant:'current',price_basis:'custom'})).status,400);
  const historicListing=await (await fetch(endpoint+'?from=154&to=226&variant=legacy',{headers:{cookie}})).json();
  assert.ok(historicListing.rows.some(row=>row.id===historic.id));
  assert.ok(!historicListing.rows.some(row=>row.id===custom.id));
  const unclassified=await (await submit({variant:'recorded',price:16})).json();
  const recorded=await (await fetch(endpoint+'?from=154&to=226&variant=recorded',{headers:{cookie}})).json();
  assert.equal(recorded.rows[0].id,unclassified.id);
  assert.equal(recorded.rows[0].price_basis,null);

  // One contributor can submit a backdated record after 100 newer records already exist.
  const past=new Date(Date.now()-14*86400000).toISOString().slice(0,10);
  const backdated=await (await submit({observed_date:past})).json();
  const fixture=openFeedbackStore(directory);
  try{
   const insert=fixture.db.prepare('INSERT INTO quotes SELECT ?,?,from_id,to_id,pricing_type,currency,variant,amount,kind,platform,observed_date,submitted_at,note,status,sale_type FROM quotes WHERE id=?');
   for(let i=0;i<100;i++)insert.run('fixture-'+i,'contributor-'+i,legacy.id);
  }finally{fixture.close();}
  const focusedURL=url+'&focus='+backdated.id;
  const focused=await (await fetch(focusedURL,{headers:{cookie}})).json();
  assert.equal(focused.rows.length,100);
  assert.ok(!focused.rows.some(row=>row.id===backdated.id));
  assert.equal(focused.submitted.id,backdated.id);
  assert.equal((await (await fetch(focusedURL)).json()).submitted,undefined);
  assert.equal((await (await fetch(focusedURL+'&kind=asking',{headers:{cookie}})).json()).submitted,undefined);
 }finally{
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(directory,{recursive:true,force:true});
 }
});

test('价格记录与选船目录一致，归档型号与补充型号均能查询、提交、读回、撤回',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-feedback-models-'));
 const server=createServer(undefined,{feedbackDirectory:directory});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const origin='http://127.0.0.1:'+server.address().port, api=origin+'/api/ccu';
  const catalog=await (await fetch(api+'/catalog?scope=ships')).json();
  const endpoint=api+'/feedback';
  for(const to of ['156','329']){
   assert.ok(catalog.ships.some(s=>s.id===to));
   const pair='?from=154&to='+to;
   assert.equal((await fetch(api+'/prices'+pair+'&history=1')).status,200);
   const initial=await fetch(endpoint+pair);
   assert.equal(initial.status,200);
   const cookie=initial.headers.get('set-cookie').split(';')[0];
   const post=(path,body)=>fetch(endpoint+path,{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify(body)});
   const create=await post('',{from:'154',to,type:'WB',currency:'USD',price:5,variant:'legacy',kind:'trade',platform:'player',observed_date:new Date().toISOString().slice(0,10)});
   assert.equal(create.status,201);
   const {id}=await create.json();
   const read=async()=> (await fetch(endpoint+pair,{headers:{cookie}})).json();
   const record=(await read()).rows[0];
   assert.equal(record.id,id);
   assert.equal(record.mine,true);
   assert.equal(record.price,5);
   assert.equal((await post('/'+id+'/withdraw',{})).status,200);
   assert.equal((await read()).total,0);
  }
  assert.equal((await fetch(endpoint+'?from=154&to=unknown')).status,400);
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
  fs.rmSync(directory,{recursive:true,force:true});
 }
});

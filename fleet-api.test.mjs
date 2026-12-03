import {test}from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import {createServer}from'./server.mjs';

test('规划首屏目录和来源摘要按需读取，保留全量接口与语言隔离',async()=>{
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const read=async(path,language='zh')=>{
  const response=await fetch(base+'/api/ccu/'+path,{headers:{cookie:'dsa_lang='+language}});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('cache-control'),'no-store');
  return response.json();
 };
 try{
  const ships=await read('catalog?scope=ships');
  const offers=await read('catalog?scope=offers');
  const full=await read('catalog');
  assert(ships.ships.length>0);
  assert(offers.offers.length>0);
  assert.deepEqual(ships,{...full,offers:[]});
  assert.deepEqual(offers,{offers:full.offers,date:full.date});
  assert(ships.ships.every(ship=>ship.sale_metadata));
  const translated=ships.ships.find(ship=>ship.zh&&ship.zh!==ship.name);
  assert(translated);
  const english=await read('catalog?scope=ships','en');
  assert.equal(english.ships.find(ship=>ship.id===translated.id).zh,translated.name);
  assert.deepEqual(await read('catalog?scope=ships'),ships);
  const {checked_at,scope,records,historicalOffers}=await read('fleet-evidence');
  assert(historicalOffers.length>0);
  assert.deepEqual(await read('fleet-evidence?summary=1'),{checked_at,scope,records});
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
 }
});

test('联合规划 API 与 Excel 采用相同输入重算，工作簿含七个中文工作表与联动公式',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{const catalog=await(await fetch(base+'/api/ccu/catalog')).json(),ships=catalog.ships.filter(s=>s.msrp>0).sort((a,b)=>a.msrp-b.msrp),a=ships[0],b=ships.find(s=>s.msrp>a.msrp);
 const input={starts:[{id:'start',ship:String(a.id),quantity:1,unitCost:20}],targets:[{id:'target',ship:String(b.id),quantity:1}],inventory:[{id:'ccu',from:String(a.id),to:String(b.id),quantity:1,price:5}]};
 const post=path=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
 const r=await post('/api/ccu/fleet-plan');assert.equal(r.status,200);const p=await r.json();assert.equal(p.scenarios[0].solutions[0].total.cents,2500);assert.equal(p.scenarios[0].solutions[0].additional.cents,0);assert.equal(p.historyRange.start,'2025-01-01');assert.equal(p.input.constraints.historyStart,p.historyRange.start);assert.equal(p.input.constraints.historyEnd,p.historyRange.end);
 const x=await post('/api/ccu/fleet-export');assert.equal(x.status,200);const bytes=Buffer.from(await x.arrayBuffer());assert.equal(bytes.readUInt32LE(0),0x04034b50);const text=bytes.toString('utf8');for(const s of ['方案汇总','完整路线','补齐与回购','库存分配与余量','双成本比较','官方销售详情','输入和来源'])assert(text.includes(s));assert(text.includes('2025-01-01'));assert(text.includes('SUMIF'));assert(text.includes('ISNUMBER'));
 fs.mkdirSync('work/fleet-validation',{recursive:true});fs.writeFileSync('work/fleet-validation/known-cost.xlsx',bytes);
 input.inventory[0].price=null;const unknown=await post('/api/ccu/fleet-export');const unknownBytes=Buffer.from(await unknown.arrayBuffer());assert(unknownBytes.toString('utf8').includes('t="str"'));fs.writeFileSync('work/fleet-validation/unknown-cost.xlsx',unknownBytes);
 assert.equal((await fetch(base+'/fleet-planner-ui.js')).status,200);assert.equal((await fetch(base+'/fleet-cost.js')).status,200);assert.equal((await fetch(base+'/api/ccu/fleet-evidence')).status,200);
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});


test('实际舰船目录联合规划 ATLS 与云雀到长刀与 M80，保留历史和库存叠船分析',async()=>{
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/api/ccu/fleet-plan';
 const input={
  starts:[{id:'atls',ship:'277',unitCost:0},{id:'skylark',ship:'326',estimateBase:true}],
  targets:[{id:'glaive',ship:'93',priority:1},{id:'m80',ship:'315',priority:2}],
  constraints:{inventoryMode:'all',historyStart:'2025-01-01',historyEnd:'2026-11-14'}
 };
 const calculate=async inventory=>{
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...input,inventory})});
  const result=await response.json();
  assert.equal(response.status,200,result.error);
  return result.scenarios;
 };
 const full=scenario=>scenario?.solutions.filter(plan=>plan.completedTargets===2)||[];
 try{
  const noStock=await calculate([]);
  const history=full(noStock.find(entry=>entry.scenario==='estimate')).find(plan=>
   plan.total.cents<61000&&plan.routes.every(route=>route.edges.length>1)&&
   plan.routes.some(route=>route.edges.some(edge=>edge.kind==='history'&&edge.type==='WB'))
  );
  assert(history,'两艘目标应存在使用历史 WB 折扣的完整叠船估算');
  assert.deepEqual(history.routes.map(route=>route.targetShip).sort(),['315','93']);
  assert.deepEqual(Object.values(history.usedStarts).sort(),[1,1]);

  const stock={id:'test-razor-shiv',from:'126',to:'304',price:5,quantity:1,type:'CCU'};
  const withStock=await calculate([stock]);
  const plan=full(withStock.find(entry=>entry.scenario==='supplement')).find(s=>s.usedEdges[stock.id]===1);
  assert(plan,'一件库存应分配给一艘目标，普通差额和历史报价仍可补齐两艘');
  assert.equal(plan.routes.filter(route=>route.edges.some(edge=>edge.id===stock.id)).length,1);
  assert(plan.routes.some(route=>route.edges.some(edge=>edge.kind==='history'&&edge.type==='WB')));
  assert(plan.routes.every(route=>route.edges.length>1));
  assert.equal(plan.owned.cents,500);
  assert.equal(plan.retainedAssets.ccus.find(edge=>edge.id===stock.id).quantity,0);
  assert.equal(full(withStock.find(entry=>entry.scenario==='current')).length,0);
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
 }
});

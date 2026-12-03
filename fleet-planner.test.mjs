import {test} from 'node:test';import assert from 'node:assert/strict';
import {normalizeFleetInput,planFleet} from './fleet-planner.mjs';
const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100},{id:'c',name:'C',msrp:150},{id:'d',name:'D',msrp:200}],offers:[]};
const base=()=>({starts:[{id:'S',ship:'a',quantity:1,unitCost:35}],targets:[{id:'T',ship:'c',quantity:1}],inventory:[],offers:[]});
const scenario=(r,k='current')=>r.scenarios.find(s=>s.scenario===k);
test('无授权普通补差时直接列出缺口，不虚构普通直升',()=>{assert.equal(scenario(planFleet(catalog,base())).found,false);});
test('已拥有计累计成本不计新增，未知成本保留变量',()=>{
 const x=base();x.inventory=[{id:'AC',from:'a',to:'c',quantity:1,price:null}];const r=scenario(planFleet(catalog,x));assert(r.found);assert.equal(r.solutions[0].total.cents,3500);assert.equal(r.solutions[0].total.variables['费用:AC'],1);assert.equal(r.solutions[0].additional.cents,0);assert.equal(r.comparison.dualMinimum,null);
});
test('双成本冲突保留非支配方案，不擅自加权',()=>{
 const x=base();x.inventory=[{id:'owned',from:'a',to:'c',quantity:1,price:90}];x.buybacks=[{id:'bb',from:'a',to:'c',quantity:1,price:50,availableNow:true,eligibilityConfirmed:true}];const r=scenario(planFleet(catalog,x));assert.equal(r.solutions.length,2);assert.equal(r.comparison.conflict,true);assert.equal(r.comparison.dualMinimum,null);assert.notEqual(r.comparison.totalMinimum,r.comparison.cashMinimum);
});
test('舰队联合分配不重复起点船或库存，保留资产成本不混入',()=>{
 const x=base();x.starts[0].quantity=3;x.starts[0].retained=1;x.targets[0].quantity=2;x.inventory=[{id:'cheap',from:'a',to:'c',quantity:1,price:5},{id:'normal',from:'a',to:'c',quantity:1,price:20},{id:'keep',from:'b',to:'d',quantity:1,price:100}];const r=scenario(planFleet(catalog,x)),s=r.solutions[0];assert.equal(s.total.cents,9500);assert.equal(s.usedEdges.cheap,1);assert.equal(s.usedEdges.normal,1);assert.equal(s.retainedAssets.starts[0].quantity,1);assert.equal(s.retainedAssets.ccus.find(e=>e.id==='keep').quantity,1);
 x.inventory[1].consumed=1;assert.equal(scenario(planFleet(catalog,x)).found,false);
});
test('数量不足、库存保留以及回购未确认时不能当作已持有',()=>{
 const x=base();x.starts[0].quantity=2;x.targets[0].quantity=2;x.inventory=[{id:'only',from:'a',to:'c',quantity:1,price:5}];assert.equal(scenario(planFleet(catalog,x)).found,false);
 x.targets[0].quantity=1;x.inventory[0].retained=1;assert.equal(scenario(planFleet(catalog,x)).found,false);
 x.inventory=[];x.buybacks=[{from:'a',to:'c',quantity:1,price:5}];assert.equal(scenario(planFleet(catalog,x)).found,false);
});
test('普通补差仅逐步授权可用；整船 WB 价不能变成升级报价',()=>{
 const x=base();x.allowedStandard=[{id:'bridge',from:'a',to:'c',quantity:1,availableNow:true,userConfirmed:true,eligibilityConfirmed:true}];const r=scenario(planFleet(catalog,x));assert(r.found);assert.equal(r.solutions[0].total.cents,13500);assert.equal(r.solutions[0].additional.cents,10000);
 delete x.allowedStandard;x.offers=[{from:'a',to:'c',kind:'official',type:'WB',price:50,quantity:1,verification:'verified',source_url:'https://robertsspaceindustries.com/pledge',checked_at:new Date().toISOString(),isUpgrade:false,eligibilityConfirmed:true}];assert.equal(scenario(planFleet(catalog,x)).found,false);
});
test('已知活动与历史报价隔离，未来时间与价格不补造',()=>{
 const x=base();x.offers=[{id:'history',from:'a',to:'c',kind:'history',type:'WB',price:50,quantity:1,sale_date:'2025-11-01'}];const r=planFleet(catalog,x);assert.equal(scenario(r).found,false);assert.equal(scenario(r,'waiting').found,false);assert.equal(scenario(r,'historical').found,true);assert(scenario(r,'historical').solutions[0].conditional);
});
test('前置链承接累计成本且已消耗卡不可再次使用',()=>{
 const x=base();x.starts=[{id:'S',ship:'b',quantity:1,prefix:{from:'a',baseCost:30,steps:[{id:'AB',from:'a',to:'b',price:5}]}}];x.inventory=[{id:'AB',from:'a',to:'b',price:5,quantity:1},{id:'BC',from:'b',to:'c',price:10,quantity:1}];const r=scenario(planFleet(catalog,x));assert.equal(r.solutions[0].total.cents,4500);assert.equal(r.solutions[0].additional.cents,0);assert.throws(()=>planFleet(catalog,{...x,starts:[{...x.starts[0],unitCost:35}]}));
});
test('搜索截断时不称双最低或完成最优性验证',()=>{
 const x=base();x.inventory=[{id:'AC',from:'a',to:'c',price:5,quantity:1}];const r=scenario(planFleet(catalog,x,{limits:{search:1}}));assert.equal(r.searchComplete,false);assert.equal(r.comparison.dualMinimum,null);
});
test('未知待购价格产生临界点与预算条件，不按零宣布最优',()=>{
 const x=base();x.inventory=[{id:'owned',from:'a',to:'c',price:80,quantity:1}];x.offers=[{id:'gap',from:'a',to:'c',price:null,quantity:1,kind:'gap'}];const r=scenario(planFleet(catalog,x),'historical');assert.equal(r.solutions.length,2);assert.equal(r.comparison.dualMinimum,null);assert(r.thresholds.some(t=>t.conditions.some(c=>c.usd===80)));
});

test('指定使用的库存升级包必须进入联合路线，数量不足不能悄悄跳过',()=>{
 const x=base();x.inventory=[{id:'direct',from:'a',to:'c',quantity:1,price:1},{id:'AB',from:'a',to:'b',quantity:1,price:5},{id:'BC',from:'b',to:'c',quantity:1,price:5}];x.constraints={requiredEdges:{AB:1}};
 const r=scenario(planFleet(catalog,x));assert(r.found);assert.deepEqual(r.solutions[0].routes[0].edges.map(e=>e.id),['AB','BC']);
 x.constraints.requiredEdges.AB=2;assert.equal(scenario(planFleet(catalog,x)).found,false);
});

test('无库存历史范围只按发售日期筛选，采集日期不能替代发售日期',()=>{
 const x=base();x.constraints={historyStart:'2025-01-01',historyEnd:'2026-11-01'};x.offers=[{id:'in',kind:'history',from:'a',to:'c',price:20,sale_date:'2026-10-01'},{id:'out',kind:'history',from:'a',to:'c',price:1,sale_date:'2024-12-31'},{id:'unknown',kind:'history',from:'a',to:'c',price:1,checked_at:'2026-10-01'}];
 const r=scenario(planFleet(catalog,x),'historical');assert(r.found);assert.deepEqual(r.solutions[0].routes[0].edges.map(e=>e.id),['in']);
 x.constraints.historyStart='2027-01-01';assert.throws(()=>planFleet(catalog,x),/起始日期/);
});

test('未同步库存可生成普通CCU基线，空起点成本按目录估算而不伪称当前可购',()=>{
 const x=base();x.starts[0].unitCost=null;x.targets[0].ship='d';x.constraints={autoStandard:true,allowWaiting:true};const r=planFleet(catalog,x),s=scenario(r,'estimate').solutions[0];assert(s);assert.equal(s.total.cents,20000);assert.equal(s.additional.cents,15000);assert.equal(s.routes[0].baseEstimated,true);assert.equal(s.routes[0].edges.length,1);assert.equal(s.routes[0].edges[0].planningEstimate,true);assert.equal(s.routes[0].edges[0].executable,false);assert.equal(scenario(r,'current').found,false);
 x.starts[0].unitCost=35;assert.equal(scenario(planFleet(catalog,x),'estimate').solutions[0].total.cents,18500);
});
test('无库存时自动衔接有效日期范围内WB，并保留无WB基线',()=>{
 const x=base();x.starts[0].unitCost=50;x.targets[0].ship='d';x.constraints={autoStandard:true,historyStart:'2025-01-01',historyEnd:'2026-11-01',allowWaiting:true};x.offers=[{id:'bc-wb',from:'b',to:'c',price:20,kind:'history',type:'WB',sale_date:'2026-10-01'}];
 let s=scenario(planFleet(catalog,x),'estimate').solutions[0];assert.equal(s.total.cents,17000);assert.equal(s.routes[0].edges.length,3);assert(s.routes[0].edges.some(e=>e.id==='bc-wb'));
 x.offers[0].sale_date='2024-12-31';s=scenario(planFleet(catalog,x),'estimate').solutions[0];assert.equal(s.total.cents,20000);assert(!s.routes[0].edges.some(e=>e.id==='bc-wb'));
});
test('自动连接支持多个目标且不依赖等待开关，数量和预算仍生效',()=>{
 const x=base();x.starts[0].quantity=2;x.starts[0].unitCost=50;x.targets[0].ship='d';x.targets[0].quantity=2;x.constraints={autoStandard:true,allowWaiting:false};const s=scenario(planFleet(catalog,x),'estimate').solutions[0];assert.equal(s.total.cents,40000);assert.equal(s.routes.length,2);x.constraints.budget=200;assert.equal(scenario(planFleet(catalog,x),'estimate').found,false);
});

test('目录原价1000美元及以上不能通过任何升级场景叠船，边界以下可估算',()=>{
 const c={ships:[{id:'a',name:'A',msrp:50},{id:'ok',name:'Below cap',msrp:999.99},{id:'cap',name:'At cap',msrp:1000},{id:'over',name:'Over cap',msrp:1500}]};
 const x={starts:[{id:'S',ship:'a',quantity:1,unitCost:50}],targets:[{id:'T',ship:'cap',quantity:1}],inventory:[{id:'forbidden',from:'a',to:'cap',price:1,quantity:1}],constraints:{autoStandard:true}};
 let r=planFleet(c,x);assert(r.scenarios.every(s=>!s.found));assert(r.scenarios.every(s=>s.gaps.some(g=>g.message.includes('限时抢购'))));x.targets[0].ship='over';assert(planFleet(c,x).scenarios.every(s=>!s.found));
 x.targets[0].ship='ok';r=scenario(planFleet(c,x),'estimate');assert(r.found);assert.equal(r.solutions[0].total.cents,99999);assert(r.solutions[0].routes[0].edges.every(e=>e.to!=='cap'&&e.to!=='over'));
});

test('单目标DAG同时保留总成本和新增现金的冲突方案，预算按新增现金筛选',()=>{
 const x=base();x.hasSyncedInventory=true;x.constraints={autoStandard:true};
 x.inventory=[{id:'owned-ac',from:'a',to:'c',price:90,quantity:1}];
 x.offers=[{id:'historical-ac',from:'a',to:'c',price:50,quantity:1,kind:'history',type:'WB',sale_date:'2025-11-01'}];
 let r=scenario(planFleet(catalog,x),'estimate');assert(r.searchComplete);assert.equal(r.solutions.length,2);
 assert(r.solutions.some(s=>s.total.cents===12500&&s.additional.cents===0));
 assert(r.solutions.some(s=>s.total.cents===8500&&s.additional.cents===5000));
 assert(r.comparison.conflict);
 x.constraints.budget=0;r=scenario(planFleet(catalog,x),'estimate');assert.equal(r.solutions.length,1);assert.equal(r.solutions[0].total.cents,12500);
});

test('单目标等价成本保留不同库存占用，指定数量和未知费用仍遵守原语义',()=>{
 const x=base();x.constraints={autoStandard:true};
 x.inventory=[{id:'direct-ac',from:'a',to:'c',price:10,quantity:1},{id:'ab',from:'a',to:'b',price:5,quantity:1},{id:'bc',from:'b',to:'c',price:5,quantity:1}];
 let r=scenario(planFleet(catalog,x),'estimate');assert(r.searchComplete);assert.equal(r.solutions.length,2);
 assert(r.solutions.some(s=>s.usedEdges['direct-ac']===1));assert(r.solutions.some(s=>s.usedEdges.ab===1&&s.usedEdges.bc===1));
 x.constraints.requiredEdges={ab:2};assert(!scenario(planFleet(catalog,x),'estimate').found);
 delete x.constraints.requiredEdges;x.inventory[0].price=null;r=scenario(planFleet(catalog,x),'estimate');
 assert(r.solutions.some(s=>s.routes[0].edges.some(e=>e.id==='direct-ac')&&s.total.variables['费用:direct-ac']===1));
});

test('默认历史范围固定从2025起到北京时间今天，明确旧区间仍可自行计算',()=>{
 const now=Date.parse('2026-11-04T17:30:00Z'),x=base(),offer=(id,price,date)=>({id,from:'a',to:'c',kind:'history',type:'WB',price,sale_date:date});
 const c={...catalog,officialOffers:[offer('old-2024',1,'2024-12-31'),offer('first-day',25,'2025-01-01'),offer('local-today',20,'2026-11-05'),offer('future',2,'2026-11-06'),{...offer('no-date',3),checked_at:'2026-11-04'},offer('invalid',4,'2026-02-30')]};
 const r=planFleet(c,x,{now}),best=scenario(r,'historical').solutions[0];
 assert.deepEqual(r.historyRange,{start:'2025-01-01',end:'2026-11-05'});
 assert.deepEqual(r.historyDates['a>c:WB'],{first:'2025-01-01',last:'2026-11-05'});
 assert.equal(best.total.cents,5500);assert.deepEqual(best.routes[0].edges.map(e=>e.id),['local-today']);
 assert.deepEqual(r.input.constraints,{historyStart:'2025-01-01',historyEnd:'2026-11-05'});assert.equal(x.constraints,undefined);
 x.constraints={historyStart:'2024-12-31',historyEnd:'2025-01-01'};
 const explicit=planFleet(c,x,{now});assert.equal(scenario(explicit,'historical').solutions[0].routes[0].edges[0].id,'old-2024');assert.equal(explicit.historyDates['a>c:WB'].first,'2024-12-31');
 x.constraints={historyEnd:'2025-01-01'};assert.equal(scenario(planFleet(c,x,{now}),'historical').solutions[0].routes[0].edges[0].id,'first-day');
});

test('默认区间不排除已有WB与自定义WB的实际成本，也不为私人记录借用历史发售日期',()=>{
 const x=base();x.constraints={autoStandard:true};x.inventory=[{id:'personal',from:'a',to:'b',kind:'owned',type:'WB',price:5,sale_date:'2023-11-01'}];x.offers=[{id:'manual',from:'b',to:'c',kind:'user',type:'WB',price:5,sale_date:'2020-01-01'},{id:'old-catalog',from:'a',to:'c',kind:'history',type:'WB',price:1,sale_date:'2024-11-01'}];
 const r=planFleet(catalog,x),best=scenario(r,'estimate').solutions[0];assert.deepEqual(best.routes[0].edges.map(e=>e.id),['personal','manual']);assert.equal(best.total.cents,4500);assert.equal(best.additional.cents,500);assert.deepEqual(r.historyDates,{});
});

test('库存的 WB 和普通 CCU 不受历史报价日期或现行差额限制，仍按可用数量及实付成本规划',()=>{
 const input=base();
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.inventory=[
  {id:'owned-wb',from:'a',to:'b',kind:'history',type:'WB',price:65,quantity:3,retained:1,sale_date:'2022-11-01'},
  {id:'owned-ccu',from:'b',to:'c',kind:'history',type:'CCU',price:7,quantity:2,status:'hangar'},
  {id:'spent',from:'a',to:'c',type:'WB',price:1,quantity:1,status:'applied'},
  {id:'buyback',from:'a',to:'c',type:'CCU',price:1,quantity:1,kind:'buyback'}
 ];
 const data={...catalog,officialOffers:[{id:'historic-quote',from:'a',to:'c',kind:'history',type:'WB',price:10,sale_date:'2025-11-01'}]};
 for(const [historyStart,historyEnd,hasHistory] of [['2025-11-01','2025-11-01',true],['2026-02-01','2026-02-28',false]]){
  input.constraints={historyStart,historyEnd};
  const result=planFleet(data,input);
  const current=scenario(result).solutions[0];
  assert.deepEqual(current.usedEdges,{'owned-wb':2,'owned-ccu':2});
  assert.equal(current.total.cents,21400);
  assert.equal(current.additional.cents,0);
  assert.equal(current.retainedAssets.ccus.find(asset=>asset.id==='owned-wb').quantity,1);
  assert(current.routes.every(route=>route.edges.every(edge=>edge.kind==='owned'&&edge.executable)));
  assert.deepEqual(Object.keys(result.historyDates),hasHistory?['a>c:WB']:[]);
 }
});

test('已持有的退役型号升级包仍可使用，目录差额不生成退役型号的待购步骤',()=>{
 const data={ships:[{id:'redeemer',msrp:330},{id:'emerald',msrp:350,upgradeable:false}],officialOffers:[]};
 const input={starts:[{ship:'redeemer',unitCost:210}],targets:[{ship:'emerald'}],
  constraints:{historyStart:'2026-11-01',historyEnd:'2026-11-12',autoStandard:true}};
 assert.equal(scenario(planFleet(data,input),'estimate').found,false);
 input.allowedStandard=[{id:'standard-emerald',from:'redeemer',to:'emerald'}];
 assert.equal(scenario(planFleet(data,input),'historical').found,false);
 input.inventory=[{id:'emerald-pledge',from:'redeemer',to:'emerald',type:'WB',price:10,sale_date:'2026-03-15'}];
 const result=scenario(planFleet(data,input)).solutions[0];
 assert.deepEqual(result.usedEdges,{'emerald-pledge':1});
 assert.equal(result.total.cents,22000);
 assert.equal(result.additional.cents,0);
});

test('准确普通历史CCU可参加条件规划，按类型保留同方向日期且不冒充当前可购',()=>{
 const x=base();x.constraints={autoStandard:true};const offer=(id,type,price,sale_date)=>({id,type,price,sale_date,from:'a',to:'c',kind:'history',availableNow:true,userConfirmed:true,eligibilityConfirmed:true,verification:'verified'});
 const c={...catalog,officialOffers:[offer('outside-ordinary','CCU',1,'2024-12-31'),offer('inside-ordinary','CCU',5,'2025-07-01'),offer('inside-wb','WB',10,'2025-11-01')]};
 const r=planFleet(c,x),best=scenario(r,'estimate').solutions[0];assert.equal(best.total.cents,4000);
 assert.equal(best.purchases[0].id,'inside-ordinary');assert.equal(best.purchases[0].status_label,'历史普通 CCU · 条件参考');assert.equal(best.purchases[0].executable,false);assert(best.conditional);
 assert(!scenario(r,'current').found);assert(!scenario(r,'waiting').found);
 assert.deepEqual(r.historyDates,{'a>c:CCU':{first:'2025-07-01',last:'2025-07-01'},'a>c:WB':{first:'2025-11-01',last:'2025-11-01'}});
});

test('同条件未知回购只展示一条条件线路，39 份回购不会挤掉已知最省方案',()=>{
 const input=base();
 input.constraints={autoStandard:true};
 input.buybacks=Array.from({length:39},(_,index)=>({id:'buyback-'+index,from:'a',to:'c',type:'WB',price:null,quantity:1,source:'RSI My Hangar'}));
 input.offers=[{id:'priced-bc',from:'b',to:'c',type:'WB',kind:'history',price:10,sale_date:'2025-06-01'}];
 const result=scenario(planFleet(catalog,input),'estimate');
 assert.equal(result.frontierCount,2);
 const [priced,conditional]=result.solutions;
 assert.equal(priced.total.cents,9500);
 assert.deepEqual(priced.total.variables,{});
 assert.equal(result.comparison.knownTotalMinimum,priced.id);
 assert.equal(result.comparison.knownCashMinimum,priced.id);
 assert.equal(result.comparison.knownPriceSearchComplete,true);
 assert.equal(result.comparison.dualMinimum,null);
 assert.equal(conditional.conditional,true);
 assert.deepEqual(conditional.total.variables,{'费用:buyback-0':1});
 assert.equal(conditional.purchases[0].id,'buyback-0');
 assert.equal(scenario(planFleet(catalog,input),'current').found,false);

 const bounded=scenario(planFleet(catalog,input,{limits:{paths:1}}),'estimate');
 assert.equal(bounded.searchComplete,false);
 assert.equal(bounded.comparison.knownPriceSearchComplete,true);
 assert.equal(bounded.solutions[0].total.cents,9500);
 assert.equal(bounded.comparison.dualMinimum,null);
});

test('同条件回购归并保留跨目标真实数量、保留余量与点名使用的原件',()=>{
 const input=base();
 input.starts[0].quantity=3;
 input.targets=[{id:'B',ship:'b',quantity:1},{id:'C',ship:'c',quantity:2}];
 input.inventory=[{id:'owned-bc',from:'b',to:'c',price:5,quantity:2}];
 const card=(id,other={})=>({id,from:'a',to:'b',type:'CCU',price:null,quantity:1,...other});
 input.buybacks=[card('reserve',{quantity:2,retained:1}),card('ordinary'),card('required')];
 input.constraints={requiredEdges:{required:1}};
 const result=scenario(planFleet(catalog,input),'historical');
 assert(result.found);
 for(const solution of result.solutions){
  assert.deepEqual(solution.usedEdges,{reserve:1,ordinary:1,required:1,'owned-bc':2});
  assert.deepEqual(solution.total.variables,{'费用:reserve':1,'费用:ordinary':1,'费用:required':1});
  assert.equal(solution.routes.length,3);
 }
 input.buybacks[1].enabled=false;
 assert.equal(scenario(planFleet(catalog,input),'historical').found,false);
 input.starts[0].quantity=1;
 input.starts[0].requiredEdgeIds=['required'];
 input.targets=[{id:'B',ship:'b',quantity:1}];
 delete input.constraints.requiredEdges;
 assert.deepEqual(scenario(planFleet(catalog,input),'historical').solutions[0].usedEdges,{required:1});
});

test('同步其他库存后，仅明确为目录估算的空起点采用 MSRP',()=>{
 const input=base();
 input.hasSyncedInventory=true;
 input.constraints={autoStandard:true};
 input.starts[0].unitCost=null;
 let route=scenario(planFleet(catalog,input),'estimate').solutions[0].routes[0];
 assert.equal(route.baseEstimated,false);
 assert.deepEqual(route.amounts.base.variables,{'起点成本:S':1});
 input.starts[0].estimateBase=true;
 route=scenario(planFleet(catalog,input),'estimate').solutions[0].routes[0];
 assert.equal(route.baseEstimated,true);
 assert.deepEqual(route.amounts.base,{cents:5000,variables:{}});
 input.starts[0].unitCost=0;
 route=scenario(planFleet(catalog,input),'estimate').solutions[0].routes[0];
 assert.equal(route.baseEstimated,false);
 assert.deepEqual(route.amounts.base,{cents:0,variables:{}});
});

test('试用全部库存保留库存路线，历史 WB 补断点且不计入已持有',()=>{
 const input=base();
 input.constraints={inventoryMode:'all',autoStandard:true};
 input.inventory=[{id:'owned',from:'a',to:'b',price:null,quantity:1},{id:'disabled',from:'d',to:'b',price:5,enabled:false}];
 input.offers=[
  {id:'direct',from:'a',to:'c',price:10,kind:'history',type:'WB',sale_date:'2025-11-01'},
  {id:'bridge',from:'b',to:'c',price:20,kind:'history',type:'WB',sale_date:'2025-11-01'}
 ];
 const result=planFleet(catalog,input);
 assert(!scenario(result,'current').found);
 assert.equal(result.scenarios.some(s=>s.scenario==='estimate'),false);
 const best=scenario(result,'historical').solutions[0];
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.id),['owned','bridge']);
 assert.deepEqual(best.purchases.map(edge=>edge.id),['bridge']);
 assert.deepEqual(best.additional,{cents:2000,variables:{}});
 assert.deepEqual(best.total,{cents:5500,variables:{'费用:owned':1}});
 const comparison=scenario(result,'historical');
 const alternate=comparison.solutions.find(solution=>solution.preferredUpgradeCount===0);
 assert.equal(alternate.routes[0].edges[0].id,'direct');
 assert.equal(comparison.comparison.knownCashMinimum,alternate.id);
 assert(comparison.thresholds.some(pair=>pair.a===best.id&&pair.b===alternate.id));
});

test('库存链断点留空，只有逐项授权的普通方向才按目录差额估算',()=>{
 const input=base();
 input.targets[0].ship='d';
 input.constraints={inventoryMode:'all',autoStandard:true};
 input.inventory=[{id:'first',from:'a',to:'b',price:5},{id:'last',from:'c',to:'d',price:5}];
 const gap=scenario(planFleet(catalog,input),'historical');
 assert.equal(gap.found,false);
 assert.deepEqual(gap.gaps[0].missingConnections[0],{from:'b',to:'c',direct:false,referenceUsd:50});
 input.allowedStandard=[{id:'allowed',from:'b',to:'c',quantity:1}];
 const result=planFleet(catalog,input);
 assert.equal(scenario(result,'current').found,false);
 const best=scenario(result,'historical').solutions[0];
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.id),['first','allowed','last']);
 assert.equal(best.purchases[0].directoryEstimate,true);
 assert.equal(best.additional.cents,5000);
});

test('全部库存补齐建议实际占用库存，普通衔接为待确认估算且不挤掉真实缺口',()=>{
 const input=base();
 input.targets[0].ship='d';
 input.constraints={inventoryMode:'all'};
 input.inventory=Array.from({length:20},(_,i)=>({id:'same-'+i,from:'b',to:'c',price:5,quantity:1}));
 const result=planFleet(catalog,input);
 assert.equal(scenario(result,'current').found,false);
 assert.equal(scenario(result,'historical').found,false);
 const supplement=scenario(result,'supplement');
 assert.equal(supplement.searchComplete,true);
 assert.equal(supplement.solutions.length,1);
 const best=supplement.solutions[0];
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.kind),['standard','owned','standard']);
 assert.equal(best.preferredUpgradeCount,1);
 assert.equal(best.additional.cents,10000);
 assert.equal(best.total.cents,14000);
 assert.deepEqual(best.usedEdges,{'__estimate__a_b':1,'same-0':1,'__estimate__c_d':1});
 assert.equal(best.retainedAssets.ccus.reduce((sum,card)=>sum+card.quantity,0),19);
 assert(best.purchases.every(edge=>edge.planningEstimate&&!edge.executable));
 assert.equal(result.input.constraints.autoStandard,false);
 input.inventory[0].retained=1;
 const alternate=scenario(planFleet(catalog,input),'supplement').solutions[0];
 assert.equal(alternate.usedEdges['same-0'],undefined);
 assert.equal(alternate.usedEdges['same-1'],1);
});

test('空库存与空自定义可用历史报价给出独立参考路线，正式场景继续保留缺口',()=>{
 const data={...catalog,officialOffers:[{id:'recorded-wb',from:'b',to:'c',price:10,kind:'history',type:'WB',sale_date:'2025-11-01'}]};
 const input=base();
 for(const inventoryMode of ['all','custom']){
  input.constraints={inventoryMode,historyEnd:'2026-11-07'};
  const result=planFleet(data,input);
  assert.equal(result.input.constraints.autoStandard,false);
  for(const name of ['current','waiting','historical'])assert.equal(scenario(result,name).found,false);
  const route=scenario(result,'estimate').solutions[0].routes[0];
  assert.deepEqual(route.edges.map(edge=>edge.id),['__estimate__a_b','recorded-wb']);
  assert.equal(route.edges[0].executable,false);
  assert.equal(route.amounts.additional.cents,6000);
 }
 const samePrice={...data,officialOffers:[{...data.officialOffers[0],price:50}]};
 const tied=scenario(planFleet(samePrice,input),'estimate').solutions;
 assert(tied.every(solution=>solution.routes[0].edges.some(edge=>edge.id==='recorded-wb')));
 input.constraints.historyEnd='2025-10-31';
 const ordinary=scenario(planFleet(data,input),'estimate').solutions[0];
 assert.deepEqual(ordinary.routes[0].edges.map(edge=>edge.id),['__estimate__a_c']);
 assert.equal(ordinary.additional.cents,10000);
 input.constraints.historyEnd='2026-11-07';
 input.offers=[{id:'custom',from:'b',to:'c',kind:'user',type:'WB',price:5}];
 const withCustom=planFleet(data,input);
 assert.deepEqual(scenario(withCustom,'estimate').solutions[0].routes[0].edges.map(edge=>edge.id),['__estimate__a_b','recorded-wb']);
 const customPlan=scenario(withCustom,'custom-supplement').solutions[0];
 assert.deepEqual(customPlan.routes[0].edges.map(edge=>edge.id),['__estimate__a_b','custom']);
 assert.equal(customPlan.total.cents,9000);
 assert.equal(customPlan.additional.cents,5500);
 assert(customPlan.routes[0].edges.every(edge=>!edge.executable));
 input.constraints.inventoryMode='all';
 input.inventory=[{id:'stock',from:'b',to:'c',type:'WB',price:5}];
 const withInventory=planFleet(data,input);
 assert.equal(scenario(withInventory,'estimate'),undefined);
 assert.equal(scenario(withInventory,'historical').found,false);
});

test('没有可接入的库存或历史报价时，普通目录差额继续给出参考路线',()=>{
 const input=base();
 input.targets[0].ship='b';
 input.inventory=[{id:'unrelated',from:'c',to:'d',price:5,quantity:1}];
 for(const inventoryMode of ['all','custom']){
  input.constraints={inventoryMode};
  const result=planFleet(catalog,input);
  for(const name of ['current','waiting','historical'])assert.equal(scenario(result,name).found,false);
  const reference=scenario(result,'estimate').solutions[0];
  assert.equal(reference.total.cents,8500);
  assert.equal(reference.additional.cents,5000);
  assert.equal(reference.confirmedAdditional,0);
  assert.deepEqual(reference.retainedAssets.ccus,[]);
  assert(reference.purchases.every(edge=>edge.directoryEstimate&&!edge.executable));
 }
 input.constraints={inventoryMode:'selected',requiredEdges:{unrelated:1}};
 assert.equal(scenario(planFleet(catalog,input),'estimate'),undefined);
 input.constraints={inventoryMode:'all',budget:49};
 assert.equal(scenario(planFleet(catalog,input),'estimate'),undefined);
});

test('不相连的自定义报价保留历史参考，普通授权和用户 CCU 仍可补齐所选资产',()=>{
 const data={...catalog,officialOffers:[{id:'recorded-wb',from:'b',to:'c',price:10,kind:'history',type:'WB',sale_date:'2025-11-01'}]};
 const input=base();
 input.constraints={inventoryMode:'all',historyEnd:'2026-11-07'};
 input.offers=[{id:'unrelated',from:'c',to:'d',kind:'user',type:'CCU',price:5}];
 let result=planFleet(data,input);
 assert.equal(scenario(result,'custom-supplement'),undefined);
 assert.deepEqual(scenario(result,'estimate').solutions[0].routes[0].edges.map(edge=>edge.id),['__estimate__a_b','recorded-wb']);

 input.offers=[];
 input.allowedStandard=[{id:'authorized',from:'b',to:'c',quantity:24}];
 result=planFleet(data,input);
 const authorized=scenario(result,'custom-supplement').solutions[0];
 assert.deepEqual(authorized.routes[0].edges.map(edge=>edge.id),['__estimate__a_b','authorized']);
 assert.equal(authorized.additional.cents,10000);
 assert.equal(scenario(result,'current').found,false);

 input.constraints={...input.constraints,inventoryMode:'selected',requiredEdges:{stock:1}};
 input.inventory=[{id:'stock',from:'a',to:'b',price:5}];
 input.targets[0].ship='d';
 input.allowedStandard=[];
 input.offers=[{id:'entered-ccu',from:'c',to:'d',kind:'user',type:'CCU',price:8}];
 const selected=scenario(planFleet(catalog,input),'custom-supplement').solutions[0];
 assert.deepEqual(selected.routes[0].edges.map(edge=>edge.id),['stock','__estimate__b_c','entered-ccu']);
 assert.equal(selected.retainedAssets.ccus[0].used,1);
 assert.equal(selected.total.cents,9800);
 assert.equal(selected.additional.cents,5800);
});

test('自定义补齐联合分配按真实报价数量使用同一升级包',()=>{
 const input=base();
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.constraints={inventoryMode:'custom'};
 input.offers=[{id:'single-wb',from:'b',to:'c',kind:'user',type:'WB',price:5,quantity:1}];
 const result=scenario(planFleet(catalog,input),'custom-supplement');
 const complete=result.solutions[0];
 assert.equal(complete.completedTargets,2);
 assert.equal(complete.usedEdges['single-wb'],1);
 assert.equal(complete.additional.cents,15500);
 assert.equal(complete.total.cents,22500);
});

test('指定库存只使用点名升级包，自定义模式隔离库存且继续比较补齐费用',()=>{
 const input=base();
 input.inventory=[{id:'chosen',from:'a',to:'b',price:5},{id:'other-stock',from:'b',to:'c',price:5}];
 input.offers=[
  {id:'public',from:'b',to:'c',price:20,kind:'history',type:'WB',sale_date:'2025-11-01'},
  {id:'custom',from:'a',to:'b',price:8,kind:'user',type:'WB'}
 ];
 input.constraints={inventoryMode:'selected',requiredEdges:{chosen:1}};
 let best=scenario(planFleet(catalog,input),'historical').solutions[0];
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.id),['chosen','public']);
 assert.equal(best.additional.cents,2000);
 input.constraints={inventoryMode:'custom'};
 const result=planFleet(catalog,input);
 assert.equal(scenario(result,'current').found,false);
 best=scenario(result,'historical').solutions[0];
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.id),['custom','public']);
 assert.equal(best.additional.cents,2800);
 assert.equal(best.retainedAssets.ccus.length,0);
});

test('指定库存只占用选定数量，单独计入可执行回购补段',()=>{
 const input=base();
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.constraints={inventoryMode:'selected',requiredEdges:{chosen:1}};
 input.inventory=[{id:'chosen',from:'a',to:'b',quantity:2,price:5}];
 input.buybacks=[{id:'next',from:'b',to:'c',quantity:2,price:10,availableNow:true,eligibilityConfirmed:true}];
 const best=scenario(planFleet(catalog,input),'current').solutions[0];
 assert.equal(best.completedTargets,1);
 assert.deepEqual(best.usedEdges,{chosen:1,next:1});
 assert.equal(best.retainedAssets.ccus[0].quantity,1);
 assert.equal(best.additional.cents,1000);
});

test('指定库存的补齐估算必须保留选中的船体 B 升级包，直升另作参考',()=>{
 const data={ships:[{id:'atls',msrp:40},{id:'hull-b',msrp:280},{id:'mkv',msrp:300}]};
 const input={
  starts:[{ship:'atls',unitCost:0}],targets:[{ship:'mkv'}],
  inventory:[{id:'selected',from:'hull-b',to:'mkv',quantity:2,price:20},{id:'unselected',from:'atls',to:'hull-b',price:5}],
  constraints:{inventoryMode:'selected',requiredEdges:{selected:1},historyStart:'2026-01-01',historyEnd:'2026-11-14'},
 };
 const result=planFleet(data,input);
 assert.equal(scenario(result,'current').found,false);
 assert.deepEqual(scenario(result,'current').gaps[0].missingConnections,[
  {from:'atls',to:'hull-b',direct:false,referenceUsd:240},{from:'atls',to:'mkv',direct:true,referenceUsd:260},
 ]);
 const plan=scenario(result,'supplement').solutions[0];
 assert.equal(plan.completedTargets,1);
 assert.deepEqual(plan.usedEdges,{'__estimate__atls_hull-b':1,selected:1});
 assert.equal(plan.retainedAssets.ccus.find(x=>x.id==='selected').quantity,1);
 assert.equal(plan.total.cents,26000);
 assert.equal(plan.additional.cents,24000);
 assert.deepEqual(plan.purchases.map(edge=>[edge.from,edge.to,edge.planningEstimate]),[['atls','hull-b',true]]);
});

test('手动录入的已拥有 WB 优先参与自定义补齐，已付成本不进入新增预算和待购清单',()=>{
 const input=base();
 input.constraints={inventoryMode:'custom',budget:50};
 input.offers=[{id:'paid',from:'b',to:'c',kind:'user',type:'WB',owned:true,price:5}];
 const plan=scenario(planFleet(catalog,input),'custom-supplement').solutions[0];
 assert.equal(plan.total.cents,9000);
 assert.equal(plan.additional.cents,5000);
 assert.equal(plan.routes[0].amounts.owned.cents,500);
 assert.equal(plan.routes[0].edges[1].customOwned,true);
 assert.equal(plan.routes[0].edges[1].executable,true);
 assert.deepEqual(plan.purchases.map(edge=>edge.id),['__estimate__a_b']);
});

test('库存模式可添加自定义 WB 补链，按待支付成本计算并遵守数量',()=>{
 const input=base();
 input.inventory=[{id:'owned-first',from:'a',to:'b',price:5,quantity:1}];
 input.offers=[{id:'custom-next',from:'b',to:'c',price:10,kind:'user',type:'WB',quantity:1}];
 for(const inventoryMode of ['all','selected']){
  input.constraints={inventoryMode,...(inventoryMode==='selected'?{requiredEdges:{'owned-first':1}}:{})};
  const result=planFleet(catalog,input);
  assert.equal(scenario(result,'current').found,false);
  const best=scenario(result,'historical').solutions[0];
  assert.deepEqual(best.routes[0].edges.map(edge=>edge.id),['owned-first','custom-next']);
  assert.equal(best.total.cents,5000);
  assert.equal(best.additional.cents,1000);
  assert.deepEqual(best.purchases.map(edge=>edge.id),['custom-next']);
  assert.equal(best.retainedAssets.ccus[0].used,1);
 }
 input.constraints={inventoryMode:'all'};
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.inventory[0].quantity=2;
 const bounded=scenario(planFleet(catalog,input),'historical').solutions[0];
 assert.equal(bounded.completedTargets,1);
 assert.equal(bounded.usedEdges['custom-next'],1);
 input.targets[0].quantity=1;
 input.targets[0].ship='d';
 const proposed=scenario(planFleet(catalog,input),'supplement').solutions[0];
 assert.deepEqual(proposed.routes[0].edges.map(edge=>edge.kind),['owned','user','standard']);
 assert.equal(proposed.additional.cents,6000);
 delete input.offers;
 assert.equal(scenario(planFleet(catalog,input),'historical').found,false);
});

test('同价位型号分别接入并计算下游库存，保留新增支出不同的分支对照',()=>{
 const data={ships:[['start',50],['raft',190],['vulcan',200],['terrapin',220],['medic',220],['railen',400],['goal',450]].map(([id,msrp])=>({id,name:id,msrp})),officialOffers:[{id:'historical-next',from:'terrapin',to:'railen',price:5,kind:'history',type:'WB',sale_date:'2025-11-30'}]};
 const input={starts:[{id:'S',ship:'start',unitCost:45}],targets:[{id:'T',ship:'goal'}],inventory:[
  {id:'first',from:'start',to:'raft',price:5},
  {id:'ordinary-terrapin',from:'vulcan',to:'terrapin',price:20},
  {id:'medical-next',from:'medic',to:'railen',price:5,quantity:3},
  {id:'last',from:'railen',to:'goal',price:10}
 ],constraints:{inventoryMode:'all',historyStart:'2025-01-01',historyEnd:'2026-11-07'}};
 const result=scenario(planFleet(data,input),'supplement'),best=result.solutions[0];
 assert.equal(best.total.cents,9500);
 assert.equal(best.additional.cents,1500);
 assert.equal(best.usedEdges['ordinary-terrapin'],1);
 assert.equal(best.usedEdges['medical-next'],undefined);
 const alternative=result.samePriceAlternatives.find(item=>item.viaShip==='medic');
 assert.equal(alternative.fromShip,'terrapin');
 assert.equal(alternative.solution.total.cents,9500);
 assert.equal(alternative.solution.additional.cents,3000);
 assert.equal(alternative.totalDifference,0);
 assert.equal(alternative.additionalDifference,1500);
 assert.equal(alternative.solution.usedEdges['medical-next'],1);
 assert.equal(alternative.solution.retainedAssets.ccus.find(item=>item.id==='medical-next').quantity,2);
 assert.deepEqual(result.samePriceAlternativeScope,{candidateCount:1,checkedCount:1,displayedCount:1,searchComplete:true});
 for(const solution of [best,alternative.solution]){
  const route=solution.routes[0];
  let from=route.startShip;
  for(const edge of route.edges){assert.equal(edge.from,from);assert(data.ships.find(ship=>ship.id===edge.to).msrp>data.ships.find(ship=>ship.id===from).msrp);from=edge.to;}
  assert.equal(from,'goal');
 }
 input.inventory.find(item=>item.id==='medical-next').retained=3;
 const reserved=scenario(planFleet(data,input),'supplement');
 assert.deepEqual(reserved.samePriceAlternatives,[]);
 assert.equal(reserved.solutions[0].usedEdges['medical-next'],undefined);
});

test('任意同价位分支的下游报价参与主求解，不按型号名称偏好合并',()=>{
 const data={ships:[['a',50],['b',100],['twin-one',100],['twin-two',100],['c',150],['d',200]].map(([id,msrp])=>({id,name:id,msrp})),officialOffers:[{id:'public-next',from:'b',to:'c',price:20,kind:'history',type:'WB',sale_date:'2025-11-01'}]};
 const input={starts:[{ship:'a',unitCost:35}],targets:[{ship:'d'}],inventory:[{id:'end',from:'c',to:'d',price:5},{id:'twin-best',from:'twin-two',to:'c',price:1}],offers:[{id:'user-twin',kind:'user',type:'WB',from:'twin-one',to:'c',price:10}],constraints:{inventoryMode:'all'}};
 const best=scenario(planFleet(data,input),'supplement').solutions[0];
 assert.equal(best.usedEdges['twin-best'],1);
 assert.deepEqual(best.routes[0].edges.map(edge=>edge.from),['a','twin-two','c']);
 assert.equal(best.total.cents,9100);
 assert.equal(best.additional.cents,5000);
 assert.equal(best.routes[0].edges[0].to,'twin-two');
});

test('同价位对比针对相同目标实例，跨目标原有型号不冒充换型且不漏有效分支',()=>{
 const data={ships:[['s',50],['t',220],['m',220],['p',500],['r',550],['q',600]].map(([id,msrp])=>({id,name:id,msrp}))};
 const input={starts:[{ship:'s',quantity:2,unitCost:20}],targets:[{id:'P',ship:'p'},{id:'Q',ship:'q'}],inventory:[
  {id:'st',from:'s',to:'t',price:10},{id:'sm',from:'s',to:'m',price:10},
  {id:'tp',from:'t',to:'p',price:10},{id:'mq',from:'m',to:'q',price:10},{id:'mr',from:'m',to:'r',price:50}
 ],constraints:{inventoryMode:'all'}};
 let result=scenario(planFleet(data,input),'supplement');
 assert.equal(result.solutions[0].total.cents,8000);
 assert.deepEqual(result.samePriceAlternatives,[]);
 data.ships.find(ship=>ship.id==='r').msrp=450;
 result=scenario(planFleet(data,input),'supplement');
 assert.equal(result.samePriceAlternatives.length,1);
 const branch=result.samePriceAlternatives[0];
 assert.equal(branch.fromShip,'t');
 assert.equal(branch.viaShip,'m');
 const replaced=branch.solution.routes.find(route=>route.targetId==='P');
 assert(replaced.edges.some(edge=>edge.id==='mr'));
 assert.equal(branch.solution.usedEdges.mr,1);
 assert.equal(branch.solution.total.cents,27000);
 assert.equal(branch.solution.additional.cents,15000);
});

test('可选补齐图超限时保留已闭合库存路线并说明检查未完成',()=>{
 const ships=Array.from({length:130},(_,i)=>({id:'ship-'+i,name:'Ship '+i,msrp:20+5*i}));
 const inventory=ships.slice(1).map((ship,i)=>({id:'stock-'+i,from:ships[i].id,to:ship.id,price:5}));
 const result=planFleet({ships},{starts:[{ship:ships[0].id,unitCost:20}],targets:[{ship:ships[1].id}],inventory,constraints:{inventoryMode:'all'}});
 assert.equal(scenario(result,'current').solutions[0].total.cents,2500);
 const supplement=scenario(result,'supplement');
 assert.equal(supplement.found,false);
 assert.equal(supplement.searchComplete,false);
 assert.match(supplement.gaps[0].message,/6000/);
});

test('当前不能完成整舰队时仍显示已闭合路线和剩余数量',()=>{
 const input=base();
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.constraints={inventoryMode:'all'};
 input.inventory=[{id:'stock',from:'a',to:'c',price:5,quantity:1}];
 const best=scenario(planFleet(catalog,input),'current').solutions[0];
 assert.equal(best.completedTargets,1);
 assert.equal(best.totalTargets,2);
 assert.deepEqual(best.usedEdges,{stock:1});
 assert.deepEqual(best.unfulfilledTargets,[{targetId:'T',ship:'c',quantity:1}]);
 input.starts[0].quantity=6;
 input.targets[0].quantity=7;
 input.inventory=Array.from({length:15},(_,i)=>({id:'stock-'+i,from:'a',to:'c',price:5+i/100,quantity:1}));
 const bounded=scenario(planFleet(catalog,input,{limits:{search:200}}),'current');
 assert.equal(bounded.solutions[0].completedTargets,6);
 assert.equal(bounded.searchComplete,false);
});

const firstLiveMilestone={firstLiveDate:'2026-06-17',version:'4.8.2-LIVE.12030094',sourceUrl:'https://robertsspaceindustries.com/patch-notes/first-live'};
const flightReviewTime=Date.parse('2026-11-07T08:00:00Z');
const datedQuote=(id,from,to,price,sale_date,type='WB')=>({id,from,to,price,sale_date,type,kind:'history',quantity:24});

test('可飞前后只用可信历史报价和准确目标型号的首飞证据，同日不推定先后',()=>{
 const data={...catalog,ships:[...catalog.ships,{id:'c-variant',name:'C Variant',msrp:150}],
  flightMilestones:{b:{...firstLiveMilestone,firstLiveDate:'2026-02-30'},c:firstLiveMilestone,d:firstLiveMilestone},
  officialOffers:[
   datedQuote('before','a','c',5,'2026-06-16'),datedQuote('after','b','c',10,'2026-06-18'),
   {...datedQuote('same-day','a','c',7,'2026-06-17','CCU'),flightStage:'post-flight'},
   datedQuote('other-variant','a','c-variant',5,'2026-06-16'),datedQuote('invalid-date','a','b',5,'2026-06-16')
  ]
 };
 const input=base();
 input.inventory=[{id:'held',from:'a',to:'b',price:5,flightStage:'pre-flight',flightMilestone:firstLiveMilestone}];
 input.offers=[{...datedQuote('unverified','b','d',20,'2026-06-18'),flightStage:'post-flight'}];
 const byId=new Map(normalizeFleetInput(data,input,flightReviewTime).edges.map(edge=>[edge.id,edge]));
 assert.equal(byId.get('before').flightStage,'pre-flight');
 assert.equal(byId.get('before').executable,false);
 assert.equal(byId.get('after').flightStage,'post-flight');
 assert.deepEqual(byId.get('after').flightMilestone,firstLiveMilestone);
 assert.equal(byId.get('same-day').flightStage,undefined);
 assert.deepEqual(byId.get('same-day').flightMilestone,firstLiveMilestone);
 for(const id of ['other-variant','invalid-date','held','unverified']){
  assert.equal(byId.get(id).flightStage,undefined);
  assert.equal(byId.get(id).flightMilestone,undefined);
 }
 assert.equal(byId.get('held').executable,true);
});

test('旧报价对照先筛可飞前原始记录，同方向可飞后报价保留在历史方案中',()=>{
 const data={...catalog,flightMilestones:{c:firstLiveMilestone},officialOffers:[
  datedQuote('old-price','a','c',5,'2026-06-16','CCU'),datedQuote('new-price','a','c',20,'2026-06-18','CCU')
 ]};
 const input=base(),result=planFleet(data,input,{now:flightReviewTime});
 const current=scenario(result,'current'),historical=scenario(result,'historical');
 assert.equal(current.found,false);
 assert.equal(current.flightPriceComparison,undefined);
 assert.equal(scenario(result,'waiting').found,false);
 assert.deepEqual(historical.flightPriceComparison,{baselineSolutionId:'historical-1',alternativeSolutionId:'historical-post-flight',searchComplete:true});
 assert.deepEqual(historical.solutions.map(plan=>[plan.id,plan.total.cents,plan.additional.cents,plan.routes[0].edges[0].flightStage]),[
  ['historical-1',4000,500,'pre-flight'],['historical-post-flight',5500,2000,'post-flight']
 ]);
 assert.deepEqual(result.historyDates['a>c:CCU'],{first:'2026-06-16',last:'2026-06-18'});
 assert.deepEqual(scenario(planFleet(data,input,{now:flightReviewTime}),'historical').flightPriceComparison,historical.flightPriceComparison);
 input.constraints={historyStart:'2026-06-17'};
 const postOnly=scenario(planFleet(data,input,{now:flightReviewTime}),'historical');
 assert.equal(postOnly.flightPriceComparison,undefined);
 assert.equal(postOnly.solutions[0].routes[0].edges[0].id,'new-price');
});

test('补齐对照保留真实旧库存、价格和保留数量，普通衔接继续作为估算',()=>{
 const data={...catalog,flightMilestones:{b:firstLiveMilestone,c:firstLiveMilestone},officialOffers:[datedQuote('old-price','b','c',5,'2026-06-16')]};
 const input=base();
 input.inventory=[{id:'held',from:'a',to:'b',price:4,quantity:2,retained:1,sale_date:'2026-06-15'}];
 input.constraints={inventoryMode:'all'};
 const result=scenario(planFleet(data,input,{now:flightReviewTime}),'supplement');
 const baseline=result.solutions.find(plan=>plan.id===result.flightPriceComparison.baselineSolutionId);
 const alternative=result.solutions.find(plan=>plan.id===result.flightPriceComparison.alternativeSolutionId);
 assert.deepEqual([baseline.total.cents,alternative.total.cents],[4400,8900]);
 for(const plan of [baseline,alternative]){
  assert.equal(plan.usedEdges.held,1);
  assert.equal(plan.owned.cents,400);
  assert.equal(plan.retainedAssets.ccus.find(card=>card.id==='held').reserved,1);
  assert.equal(plan.routes[0].edges[0].flightStage,undefined);
 }
 const bridge=alternative.routes[0].edges[1];
 assert.equal(bridge.kind,'standard');
 assert.equal(bridge.directoryEstimate,true);
 assert.equal(bridge.executable,false);
 assert.equal(bridge.flightStage,undefined);
});

test('无库存历史参考可用目录差额提供对照，纯历史没有替换时报告缺口',()=>{
 const data={...catalog,flightMilestones:{c:firstLiveMilestone},officialOffers:[datedQuote('old-price','b','c',5,'2026-06-16')]};
 const input=base();
 input.constraints={inventoryMode:'all'};
 const estimate=scenario(planFleet(data,input,{now:flightReviewTime}),'estimate');
 assert.deepEqual(estimate.flightPriceComparison,{baselineSolutionId:'estimate-1',alternativeSolutionId:'estimate-post-flight',searchComplete:true});
 assert.deepEqual(estimate.solutions.map(plan=>plan.total.cents),[9000,13500]);
 assert(estimate.solutions[1].routes[0].edges.every(edge=>edge.directoryEstimate&&!edge.executable));
 const directData={...data,officialOffers:[datedQuote('old-direct','a','c',5,'2026-06-16')]};
 const historical=scenario(planFleet(directData,input,{now:flightReviewTime}),'historical');
 assert.deepEqual(historical.flightPriceComparison,{baselineSolutionId:'historical-1',alternativeSolutionId:null,searchComplete:true});
 assert.equal(historical.solutions.length,1);
});

test('同场景已有符合条件的对照路线时复用其方案编号',()=>{
 const data={...catalog,flightMilestones:{c:firstLiveMilestone},officialOffers:[
  datedQuote('old-price','b','c',5,'2026-06-16'),datedQuote('new-direct','a','c',35,'2026-06-18')
 ]};
 const input=base();
 input.inventory=[{id:'held',from:'a',to:'b',price:20}];
 input.constraints={inventoryMode:'all'};
 const historical=scenario(planFleet(data,input,{now:flightReviewTime}),'historical');
 assert.equal(historical.solutions.length,2);
 assert.deepEqual(historical.flightPriceComparison,{baselineSolutionId:'historical-1',alternativeSolutionId:'historical-2',searchComplete:true});
});


test('联合补齐比较起点分配与多个同型目标，只分配实际剩余的一份库存升级包',()=>{
 const jointCatalog={
  ships:[...catalog.ships,{id:'e',name:'E',msrp:250}],
  officialOffers:[
   {id:'a-d-wb',from:'a',to:'d',kind:'history',type:'WB',price:8,quantity:24,sale_date:'2025-11-01'},
   {id:'a-c-wb',from:'a',to:'c',kind:'history',type:'WB',price:12,quantity:24,sale_date:'2025-11-01'},
   {id:'c-d-wb',from:'c',to:'d',kind:'history',type:'WB',price:20,quantity:24,sale_date:'2025-11-01'},
   {id:'c-e-wb',from:'c',to:'e',kind:'history',type:'WB',price:10,quantity:24,sale_date:'2025-11-01'}
  ]
 };
 const input={
  starts:[
   {id:'from-b',ship:'b',quantity:3,retained:1,unitCost:100},
   {id:'from-a',ship:'a',unitCost:20}
  ],
  targets:[
   {id:'double-e',ship:'e',quantity:2,priority:1},
   {id:'single-d',ship:'d',quantity:1,priority:2}
  ],
  inventory:[{id:'shared-stock',from:'b',to:'c',price:5,quantity:3,consumed:1,retained:1}],
  constraints:{inventoryMode:'all',historyStart:'2025-01-01',historyEnd:'2026-11-14'}
 };
 const result=planFleet(jointCatalog,input,{now:Date.parse('2026-11-14T12:00:00Z')});
 const supplement=scenario(result,'supplement');
 assert.equal(supplement.searchComplete,true);
 const best=supplement.solutions[0];
 assert.equal(best.completedTargets,3);
 assert.equal(best.total.cents,30300);
 assert.equal(best.additional.cents,7800);
 assert.equal(best.usedStarts['from-b'],2);
 assert.equal(best.usedStarts['from-a'],1);
 assert.equal(best.usedEdges['shared-stock'],1);
 assert.equal(best.usedEdges['c-e-wb'],2);
 assert.equal(best.routes.find(route=>route.targetId==='single-d').startId,'from-a');
 assert.deepEqual(best.retainedAssets.ccus.map(({id,quantity,reserved,used})=>[id,quantity,reserved,used]),[['shared-stock',1,1,1]]);
 assert.equal(best.retainedAssets.starts.find(asset=>asset.id==='from-b').reserved,1);
 assert(best.routes.flatMap(route=>route.edges).some(edge=>edge.planningEstimate&&!edge.executable));
 assert.equal(scenario(result,'current').solutions.filter(plan=>plan.completedTargets===3).length,0);
});

function interactiveSwapRequest(scenario,plan,routeIndex=0,stepIndex=0){
 return {
  scenario,routeIndex,stepIndex,routes:plan.routes.map(route=>({
   startId:route.startId,targetId:route.targetId,targetInstance:route.targetInstance,
   edgeIds:route.edges.map(edge=>edge.id)
  }))
 };
}

test('在具体方案中替换同价位中间船，保持另一目标路线，重新核对全舰队使用量和费用',()=>{
 const data={ships:[...catalog.ships,{id:'twin',name:'Twin',msrp:100},{id:'different',name:'Different',msrp:110}]};
 const input={
  starts:[{id:'the-start',ship:'a',unitCost:35,quantity:2}],
  targets:[{id:'first',ship:'c',priority:1},{id:'second',ship:'d',priority:2}],
  inventory:[
   {id:'ab',from:'a',to:'b',price:5,quantity:1},
   {id:'bc',from:'b',to:'c',price:10,quantity:1},
   {id:'at',from:'a',to:'twin',price:10,quantity:2,retained:1,type:'WB'},
   {id:'tc',from:'twin',to:'c',price:5,quantity:2,consumed:1,type:'UNKNOWN'},
   {id:'td',from:'twin',to:'d',price:20,quantity:1},
   {id:'ad',from:'a',to:'d',price:150,quantity:1},
   {id:'a-different',from:'a',to:'different',price:5,quantity:1},
   {id:'different-c',from:'different',to:'c',price:10,quantity:1}
  ]
 };
 const candidates=scenario(planFleet(data,input)).solutions;
 const original=candidates.find(s=>s.usedEdges.ab&&s.usedEdges.td);
 const occupied=interactiveSwapRequest('current',original);
 assert.deepEqual(planFleet(data,{...input,replacement:occupied}).alternatives,[]);
 assert.throws(()=>planFleet(data,{...input,replacement:{...occupied,toShip:'twin'}}),/可用库存/);

 // Free one additional stock card. Its first copy remains allocated to the other route.
 input.inventory.find(edge=>edge.id==='at').quantity=3;
 const alternatives=planFleet(data,{...input,replacement:occupied}).alternatives;
 assert.deepEqual(alternatives,[{ship:'twin',totalDifference:0,additionalDifference:0,upgradeSteps:[
  {from:'a',to:'twin',type:'WB'}, {from:'twin',to:'c',type:'UNKNOWN'}
 ]}]);
 const {solution}=planFleet(data,{...input,replacement:{...occupied,toShip:'twin'}});
 assert.deepEqual(solution.routes[0].edges.map(edge=>edge.id),['at','tc']);
 assert.deepEqual(solution.routes[1].edges.map(edge=>edge.id),original.routes[1].edges.map(edge=>edge.id));
 assert.deepEqual(solution.routes[1].amounts,original.routes[1].amounts);
 assert.equal(solution.completedTargets,2);
 assert.deepEqual(solution.usedEdges,{at:2,tc:1,td:1});
 assert.equal(solution.retainedAssets.ccus.find(edge=>edge.id==='ab').quantity,1);
 assert.equal(solution.retainedAssets.ccus.find(edge=>edge.id==='at').quantity,1);
 assert.equal(solution.retainedAssets.ccus.find(edge=>edge.id==='at').reserved,1);
 assert.equal(solution.retainedAssets.ccus.find(edge=>edge.id==='tc').quantity,0);

 // Changes to inventory after displaying a valid option must block application.
 const stale={...input,inventory:input.inventory.map(edge=>edge.id==='at'?{...edge,quantity:2}:edge)};
 assert.throws(()=>planFleet(data,{...stale,replacement:{...occupied,toShip:'twin'}}),/可用库存/);
 assert.throws(()=>planFleet(data,{...input,replacement:{...occupied,stepIndex:1,toShip:'twin'}}),/中间型号/);
 assert.throws(()=>planFleet(data,{...input,replacement:{...occupied,toShip:'different'}}),/无法替换/);
});

test('同价位替换继续执行指定数量、估算范围、费用目标与预算规则',()=>{
 const data={
  ships:[...catalog.ships,{id:'twin',name:'Twin',msrp:100}],
  officialOffers:[
   {id:'ab',from:'a',to:'b',kind:'history',type:'WB',price:5,quantity:2,sale_date:'2026-01-01'},
   {id:'bc',from:'b',to:'c',kind:'history',type:'WB',price:5,quantity:2,sale_date:'2026-01-01'},
   {id:'at-hist',from:'a',to:'twin',kind:'history',type:'WB',price:10,quantity:2,sale_date:'2026-01-01'},
   {id:'tc-hist',from:'twin',to:'c',kind:'history',type:'WB',price:6,quantity:2,sale_date:'2026-01-01'}
  ]
 };
 const input={...base(),inventory:[
  {id:'at-stock',from:'a',to:'twin',price:12,quantity:1},
  {id:'tc-stock',from:'twin',to:'c',price:9,quantity:1}
 ],constraints:{inventoryMode:'all',historyStart:'2025-01-01',historyEnd:'2026-11-15'},interactive:true};
 const comparison=planFleet(data,input);
 assert.equal(scenario(comparison,'supplement').samePriceAlternatives,undefined);
 const historical=scenario(comparison,'historical').solutions.find(s=>s.usedEdges.ab&&s.usedEdges.bc);
 const starting=interactiveSwapRequest('historical',historical);
 const {solution:cheap}=planFleet(data,{...input,replacement:{...starting,toShip:'twin'}});
 const {solution:cash}=planFleet(data,{...input,replacement:{...starting,toShip:'twin',objective:'additional'}});
 assert.deepEqual(cheap.usedEdges,{'at-hist':1,'tc-hist':1});
 assert.equal(cheap.additional.cents,1600);
 assert.equal(cheap.total.cents,5100);
 assert.deepEqual(cash.usedEdges,{'at-stock':1,'tc-stock':1});
 assert.equal(cash.additional.cents,0);
 assert.equal(cash.total.cents,5600);

 const selected={...input,constraints:{...input.constraints,inventoryMode:'selected',requiredEdges:{'at-stock':1}}};
 const current=scenario(planFleet(data,selected),'historical').solutions[0];
 assert.deepEqual(planFleet(data,{
  ...selected,replacement:interactiveSwapRequest('historical',current)
 }).alternatives,[]);

 const noStock=scenario(planFleet(data,{...input,inventory:[],constraints:{...input.constraints,inventoryMode:undefined,autoStandard:true}}),'estimate').solutions[0];
 const reference=interactiveSwapRequest('estimate',noStock);
 const {solution:estimate}=planFleet(data,{...input,replacement:{...reference,toShip:'twin',objective:'additional'}});
 assert.deepEqual(estimate.usedEdges,{'at-hist':1,'tc-hist':1});
 assert.equal(estimate.retainedAssets.ccus.length,0);
 assert(estimate.conditional);
 const underBudget={...input,inventory:[],constraints:{...input.constraints,budget:10}};
 assert.deepEqual(planFleet(data,{...underBudget,replacement:reference}).alternatives,[]);
});

const recentQuoteTime=Date.parse('2026-11-18T00:05:00+08:00');
const recentQuote=(from,to,sku,price,type='CCU',stock=null)=>({
 from,to,sku,price,type,stock,availableNow:true,limitedTimeOffer:type==='WB',checked_at:new Date(recentQuoteTime-60000).toISOString()
});

test('即时推荐先用库存、再优先实查普通 CCU，最低累计仍独立比较历史 WB',()=>{
 const data={...catalog,recentUpgradeOffers:[
  recentQuote('a','c','1',100),recentQuote('b','c','2',50),recentQuote('b','c','3',20,'WB')
 ],officialOffers:[{id:'historical-wb',from:'a',to:'c',kind:'history',type:'WB',price:10,sale_date:'2026-11-17'}]};
 const input={...base(),inventory:[{id:'held',from:'a',to:'b',price:25,quantity:1}],constraints:{inventoryMode:'all'}};
 const planned=planFleet(data,input,{now:recentQuoteTime});
 const resolve=name=>{
  const rec=planned.recommendations[name];
  return scenario(planned,rec.scenario).solutions.find(p=>p.id===rec.solutionId);
 };
 const immediate=resolve('immediate');
 assert.deepEqual(immediate.routes[0].edges.map(edge=>edge.id),['held','rsi-recent-b-c-2']);
 assert.equal(immediate.additional.cents,5000);
 assert.equal(immediate.inventoryUsed,1);
 assert.equal(immediate.warbondPurchases,0);
 assert.equal(immediate.conditional,true);
 assert.equal(immediate.routes[0].edges[1].executable,false);
 assert.equal(scenario(planned,'current').found,false);
 assert.equal(resolve('inventoryCash').additional.cents,2000);
 assert.equal(resolve('total').total.cents,4500);
 const past=planFleet(data,input,{now:recentQuoteTime+24*60*60*1000});
 assert.equal(scenario(past,'immediate'),undefined);
 assert.equal(past.recommendations.immediate,null);
});

test('没有实查直升时用已核对的普通 CCU 接力，批量确认同价替换并刷新原路线费用',()=>{
 const data={...catalog,ships:[...catalog.ships,{id:'twin',name:'Twin',msrp:100}],recentUpgradeOffers:[
  recentQuote('a','b','1',50),recentQuote('b','c','2',50),recentQuote('a','twin','3',50),recentQuote('twin','c','2',50)
 ]};
 const input=base();
 const plan=scenario(planFleet(data,input,{now:recentQuoteTime}),'immediate').solutions[0];
 assert.deepEqual(plan.routes[0].edges.map(edge=>edge.to),['b','c']);
 assert.equal(plan.additional.cents,10000);
 const request=interactiveSwapRequest('immediate',plan);
 const alternatives=planFleet(data,{...input,replacement:{...request,nodes:[{routeIndex:0,stepIndex:0}]}},{now:recentQuoteTime}).nodes;
 assert.deepEqual(alternatives,[{routeIndex:0,stepIndex:0,alternatives:[{ship:'twin',totalDifference:0,additionalDifference:0,upgradeSteps:[
  {from:'a',to:'twin',type:'CCU'}, {from:'twin',to:'c',type:'CCU'}
 ]}]}]);
 const result=planFleet(data,{...input,replacement:{...request,toShip:'twin'}},{now:recentQuoteTime});
 assert.deepEqual(result.solution.routes[0].edges.map(edge=>edge.to),['twin','c']);
 assert.equal(result.solution.additional.cents,10000);
 assert.equal(result.solution.total.cents,13500);
});

test('同一限量实查 SKU 从不同起点购买仍共享库存，断货与伪造记录不能支持即时路线',()=>{
 const data={...catalog,recentUpgradeOffers:[recentQuote('a','c','1',100,'CCU',1),recentQuote('b','c','1',50,'CCU',1),
  {...recentQuote('b','c','2',10,'WB'),stock:0},
  {...recentQuote('a','c','3',2,'WB'),sale_end_at:new Date(recentQuoteTime-1).toISOString()}
 ]};
 const input={starts:[{id:'A',ship:'a',unitCost:35},{id:'B',ship:'b',unitCost:85}],targets:[{id:'T',ship:'c',quantity:2}],constraints:{inventoryMode:'all'},
  offers:[{id:'untrusted',kind:'official',from:'a',to:'c',price:1,recentSale:true,type:'WB'}]};
 const planned=planFleet(data,input,{now:recentQuoteTime});
 const plans=scenario(planned,'immediate').solutions;
 assert(plans.length);
 assert(plans.every(plan=>plan.completedTargets===1&&plan.purchases.every(edge=>edge.sku==='1')));
 assert.equal(planned.recommendations.immediate,null);
});

test('同价替换可重新连接后段，保留前段和其他目标并核对共用库存数量',()=>{
 const data={...catalog,ships:[...catalog.ships,{id:'p',name:'P',msrp:75},{id:'twin',name:'Twin',msrp:100},
  {id:'y',name:'Y',msrp:160},{id:'e',name:'E',msrp:225}]};
 const input={starts:[{id:'S',ship:'a',unitCost:35,quantity:2}],targets:[{id:'D',ship:'d'},{id:'E',ship:'e'}],inventory:[
  {id:'ap',from:'a',to:'p',price:5},{id:'pb',from:'p',to:'b',price:5},
  {id:'bc',from:'b',to:'c',price:5},{id:'cd',from:'c',to:'d',price:5},
  {id:'pt',from:'p',to:'twin',price:12,type:'CCU'},{id:'at',from:'a',to:'twin',price:10},
  {id:'ty',from:'twin',to:'y',price:20,quantity:1,pricing_type:'WB'},{id:'yd',from:'y',to:'d',price:40},{id:'ye',from:'y',to:'e',price:15}
 ]};
 const original=scenario(planFleet(data,input)).solutions.find(plan=>plan.usedEdges.pb&&plan.usedEdges.ye);
 const routeIndex=original.routes.findIndex(route=>route.targetId==='D');
 const swap=interactiveSwapRequest('current',original,routeIndex,1);
 assert.deepEqual(planFleet(data,{...input,replacement:swap}).alternatives,[]);
 input.inventory.find(edge=>edge.id==='ty').quantity=2;
 const options=planFleet(data,{...input,replacement:{...swap,nodes:[{routeIndex,stepIndex:1}]}}).nodes;
 assert.deepEqual(options,[{routeIndex,stepIndex:1,alternatives:[{ship:'twin',totalDifference:5700,additionalDifference:0,upgradeSteps:[
  {from:'p',to:'twin',type:'CCU'}, {from:'twin',to:'y',type:'WB'}, {from:'y',to:'d',type:'UNKNOWN'}
 ]}]}]);
 const {solution}=planFleet(data,{...input,replacement:{...swap,toShip:'twin'}});
 assert.deepEqual(solution.routes[routeIndex].edges.map(edge=>edge.id),['ap','pt','ty','yd']);
 assert.deepEqual(solution.routes.find(route=>route.targetId==='E').edges.map(edge=>edge.id),['at','ty','ye']);
 assert.equal(solution.usedEdges.ty,2);
 assert.equal(solution.retainedAssets.ccus.find(edge=>edge.id==='ty').quantity,0);
 assert.equal(solution.total.cents,19200);
 assert.equal(solution.additional.cents,0);
});

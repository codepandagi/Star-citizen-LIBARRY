import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {normalizeFleetInput,planFleet} from './fleet-planner.mjs';

const history=JSON.parse(fs.readFileSync(new URL('./sources/wb-history.json',import.meta.url),'utf8'));
const db=new DatabaseSync(new URL('./storage/library.sqlite',import.meta.url),{readOnly:true});
const catalog=JSON.parse(db.prepare('SELECT value FROM ccu WHERE key=?').get('catalog').value);
db.close();
// Fixed-cost examples use the original WB imports. The same source also
// publishes ordinary CCUs, which the full-ledger tests cover separately.
catalog.officialOffers=history.offers.filter(e=>e.type==='WB'&&e.acquired_at==='2026-11-03'&&new URL(e.source_url).hostname==='testsquadron.com');
const ship=name=>{const value=catalog.ships.find(s=>s.name===name);assert(value,`精确型号缺失：${name}`);return value;};
const input=(target='RAFT')=>({starts:[{id:'S',ship:String(ship('Avenger Titan').id),quantity:1,unitCost:60}],targets:[{id:'T',ship:String(ship(target).id),quantity:1}],inventory:[],constraints:{autoStandard:true,allowWaiting:true,historyStart:history.window.start,historyEnd:history.window.end}});
const scenario=(result,name='estimate')=>result.scenarios.find(s=>s.scenario===name);

test('真实历史库按准确升级方向保留历史费用和证据，排除BIS版本混配',()=>{
 const ids=new Set();
 assert(history.offers.length>=200);
 assert.equal(new Set(history.offers.map(e=>e.sale_date.slice(0,4))).size,4);
 assert(history.offers.some(e=>e.sale_date==='2025-11-28'&&e.to_name==='Eclipse'&&e.history_expired));
 assert(history.offers.some(e=>e.sale_date==='2025-12-01'&&e.to_name==='MOLE'));
 for(const e of catalog.officialOffers){
  assert(!ids.has(e.id));ids.add(e.id);
  assert.equal(e.kind,'history');assert.equal(e.type,'WB');assert.equal(e.isUpgrade,true);
  assert.equal(e.availableNow,false);assert.equal(e.acquired_at,'2026-11-03');
  assert(e.sale_date>=history.window.start&&e.sale_date<=history.window.end);
  assert.equal(e.wb_upgrade_value_at_sale-e.from_msrp_at_sale,e.price);
  assert(e.price>0&&e.price<e.to_msrp_at_sale-e.from_msrp_at_sale);
  assert.equal(String(ship(e.from_name).id),e.from);assert.equal(String(ship(e.to_name).id),e.to);
  assert(ship(e.from_name).msrp<ship(e.to_name).msrp&&ship(e.to_name).msrp<1000);
  assert(!/BIS/.test(e.evidence_row));
  assert(new URL(e.source_url).hostname==='testsquadron.com');
 }
 assert(history.pending.some(e=>e.reason.includes('BIS')));
 assert(history.pending.some(e=>e.reason==='quoted upgrade arithmetic mismatch'));
});

test('补录可追溯且保留普通历史CCU类型，不使旧包成为当前可购买报价',()=>{
 const official=JSON.parse(fs.readFileSync(new URL('./sources/ccu-official-review.json',import.meta.url),'utf8'));
 assert.deepEqual(official.historicalOffers,history.offers);
 const ids=new Set();for(const e of history.offers){assert(!ids.has(e.id));ids.add(e.id);assert.equal(e.availableNow,false);assert(['WB','CCU'].includes(e.type));}
 const ordinary=history.offers.find(e=>e.from_name==='Terrapin Medic'&&e.to_name==='Railen'&&e.sale_date==='2025-11-23');
 assert(ordinary);assert.equal(ordinary.type,'CCU');assert.equal(ordinary.price,5);assert.equal(ordinary.wb_upgrade_value_at_sale,undefined);
 const full={...catalog,officialOffers:history.offers},x=input('Railen');
 x.starts=[{id:'S',ship:ordinary.from,quantity:1,unitCost:220}];
 const normalized=normalizeFleetInput(full,x),edge=normalized.edges.find(e=>e.id===ordinary.id);
 assert(edge);assert.equal(edge.type,'CCU');assert.equal(edge.executable,false);
 const result=planFleet(full,x);
 assert.equal(scenario(result,'current').found,false);
 assert(scenario(result).solutions.some(s=>s.routes.some(r=>r.edges.some(e=>e.id===ordinary.id))));
});

test('全量归档保留当时有效但现在不再升值的历史配对，规划器仅排除归档报价',()=>{
 const full={...catalog,officialOffers:history.offers},x=input('Railen');
 const normalized=normalizeFleetInput(full,x);
 for(const [from,to] of [['Perseus','Nautilus'],['Hull A','Storm AA']]){
  const historic=history.offers.find(e=>e.from_name===from&&e.to_name===to);
  assert(historic);
  assert(historic.to_msrp_at_sale>historic.from_msrp_at_sale);
  assert(normalized.ships.get(historic.to).msrp<=normalized.ships.get(historic.from).msrp);
  assert(!normalized.edges.some(e=>e.id===historic.id));
 }
 assert(scenario(planFleet(full,x)).found);
 const held=history.offers.find(e=>e.from_name==='Perseus'&&e.to_name==='Nautilus');
 assert.throws(()=>normalizeFleetInput(full,{...x,inventory:[{id:'held',from:held.from,to:held.to,price:held.price}]}),/标准价值递增/);
});

test('无库存泰坦到RAFT使用历史WB逐步衔接，总成本110、节省80',()=>{
 const result=planFleet(catalog,input()),estimate=scenario(result),s=estimate.solutions[0];
 assert(estimate.searchComplete);assert(!estimate.truncated);assert.equal(s.total.cents,11000);
 assert.equal(s.additional.cents,5000);assert.equal(ship('RAFT').msrp*100-s.total.cents,8000);
 assert(s.routes[0].edges.some(e=>e.kind==='history'&&e.to_name==='RAFT'));
 assert(s.routes[0].edges.some(e=>e.planningEstimate));assert(s.conditional);
 assert.equal(scenario(result,'current').found,false);
});

test('手动选中2023历史记录时泰坦到Polaris可采用旧包，累计估算350',()=>{
 const estimate=scenario(planFleet(catalog,input('Polaris'))),s=estimate.solutions[0];
 assert(estimate.searchComplete);assert.equal(s.total.cents,35000);
 assert.equal(s.additional.cents,29000);
 assert.equal(ship('Polaris').msrp*100-s.total.cents,62500);
 assert(s.routes[0].edges.some(e=>e.sale_date?.startsWith('2025-')));
 assert(s.routes[0].edges.some(e=>e.from_name==='Perseus'&&e.to_name==='Polaris'&&e.sale_date==='2023-11-27'&&e.price===25));
 assert(s.conditional);
});

test('真实历史库默认泰坦到北极星只采用2025以来的报价，区间日期与求解范围一致',()=>{
 const x=input('Polaris');delete x.constraints.historyStart;delete x.constraints.historyEnd;
 const result=planFleet(catalog,x,{now:Date.parse('2026-11-04T17:30:00Z')}),estimate=scenario(result),s=estimate.solutions[0];
 assert.deepEqual(result.historyRange,{start:'2025-01-01',end:'2026-11-05'});
 assert(estimate.searchComplete);assert.equal(s.total.cents,42000);
 const historical=s.routes[0].edges.filter(e=>e.kind==='history');assert(historical.length>0);
 for(const e of historical){const dates=result.historyDates[e.from+'>'+e.to+':WB'];assert(dates);assert(dates.first>=result.historyRange.start&&dates.last<=result.historyRange.end);assert(e.sale_date>=dates.first&&e.sale_date<=dates.last);}
 assert(historical.some(e=>e.from_name==='Perseus'&&e.to_name==='Polaris'&&e.sale_date==='2026-05-16'&&e.price===75));
});

test('缩窄时间窗口后不能使用范围外WB，空窗口退回普通差额',()=>{
 const x=input();x.constraints.historyStart=x.constraints.historyEnd='2026-05-17';
 let s=scenario(planFleet(catalog,x)).solutions[0];assert.equal(s.total.cents,18500);
 assert(s.routes[0].edges.filter(e=>e.kind==='history').every(e=>e.sale_date==='2026-05-17'));
 x.constraints.historyStart=x.constraints.historyEnd='2026-11-04';
 s=scenario(planFleet(catalog,x)).solutions[0];assert.equal(s.total.cents,19000);
 assert(!s.routes[0].edges.some(e=>e.kind==='history'));
});

test('重复活动报价按窗口内同方向最低费用合并，真实库不会耗尽搜索边界',()=>{
 const repeated={...catalog,officialOffers:catalog.officialOffers.flatMap(e=>Array.from({length:12},(_,i)=>({...e,id:e.id+'-copy-'+i})))};
 const x=input('Polaris'),n=normalizeFleetInput(repeated,x);
 const edges=n.edges.filter(e=>e.kind==='history');
 assert.equal(edges.length,new Set(edges.map(e=>e.from+'>'+e.to)).size);
 const out=scenario(planFleet(repeated,x,{limits:{paths:100,search:100}}));
 assert(out.searchComplete);assert.equal(out.solutions[0].total.cents,35000);
});

test('历史库不会覆盖已拥有起点和库存包的真实累计成本',()=>{
 const x=input();x.hasSyncedInventory=true;x.constraints.autoStandard=false;x.starts[0].unitCost=37.5;
 x.inventory=[{id:'personal-titan-raft',from:String(ship('Avenger Titan').id),to:String(ship('RAFT').id),price:7.25,quantity:1}];
 const current=scenario(planFleet(catalog,x),'current'),s=current.solutions[0];
 assert(current.found);assert.equal(s.total.cents,4475);assert.equal(s.additional.cents,0);
 assert.equal(s.routes[0].baseEstimated,false);assert.deepEqual(s.routes[0].edges.map(e=>e.id),['personal-titan-raft']);
 assert.equal(s.retainedAssets.ccus.find(e=>e.id==='personal-titan-raft').value.cents,725);
});

test('有库存的单目标仍完整比较历史链与零新增现金方案，不因稠密图截断漏掉350路线',()=>{
 const x=input('Polaris');x.hasSyncedInventory=true;
 x.inventory=[{id:'held-a2-polaris',from:String(ship('A2 Hercules').id),to:String(ship('Polaris').id),price:200,quantity:1}];
 const estimate=scenario(planFleet(catalog,x)),cheapest=estimate.solutions.reduce((a,b)=>a.total.cents<b.total.cents?a:b);
 assert(estimate.searchComplete);assert.equal(cheapest.total.cents,35000);
 assert.equal(cheapest.additional.cents,29000);assert(estimate.dpStates>0);
 assert(estimate.solutions.some(s=>s.routes[0].edges.some(e=>e.id==='held-a2-polaris')));
});

test('指定库存包进入单目标精确DAG规划，成本和现金分别计价且数量不能重复使用',()=>{
 const x=input('Polaris');x.hasSyncedInventory=true;
 x.inventory=[{id:'held-nomad-wolf',from:String(ship('Nomad').id),to:String(ship('L-21 Wolf').id),price:15,quantity:1}];
 x.constraints.requiredEdges={'held-nomad-wolf':1};
 let estimate=scenario(planFleet(catalog,x)),s=estimate.solutions[0];
 assert(estimate.searchComplete);assert.equal(s.total.cents,35000);assert.equal(s.additional.cents,27500);
 assert.equal(s.usedEdges['held-nomad-wolf'],1);assert.equal(s.retainedAssets.ccus[0].quantity,0);
 x.constraints.requiredEdges['held-nomad-wolf']=2;
 estimate=scenario(planFleet(catalog,x));assert(estimate.searchComplete);assert(!estimate.found);
});

test('已同步资产但所选起点成本空缺时仍精确规划，缺失成本保持变量',()=>{
 const x=input('Polaris');x.hasSyncedInventory=true;x.starts[0].unitCost=null;
 const estimate=scenario(planFleet(catalog,x)),s=estimate.solutions[0];
 assert(estimate.searchComplete);assert(estimate.dpStates>0);assert.equal(estimate.pathVisits,0);
 assert.deepEqual(s.total,{cents:29000,variables:{'起点成本:S':1}});
 assert.deepEqual(s.additional,{cents:29000,variables:{}});assert.equal(s.routes[0].baseEstimated,false);
 assert(estimate.comparison.unknownPrices);assert.equal(estimate.comparison.dualMinimum,null);
});

test('不同起点分开求解后仍按符号成本比较，已知和未知成本均不被错误替代',()=>{
 const x=input('Polaris');x.hasSyncedInventory=true;x.starts[0].unitCost=null;
 x.starts.push({id:'known-nomad',ship:String(ship('Nomad').id),unitCost:35,quantity:1});
 const estimate=scenario(planFleet(catalog,x));assert(estimate.searchComplete);assert.equal(estimate.solutions.length,2);
 assert(estimate.solutions.some(s=>s.total.cents===29000&&s.total.variables['起点成本:S']===1));
 assert(estimate.solutions.some(s=>s.total.cents===30500&&!Object.keys(s.total.variables).length));
 assert.equal(estimate.comparison.dualMinimum,null);
});

test('已知费用与符号费用分别求解，未知升级费用不能被视为零',()=>{
 const c={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]};
 const x={starts:[{id:'start',ship:'a',quantity:1,unitCost:null}],targets:[{id:'target',ship:'b',quantity:1}],hasSyncedInventory:true,inventory:[{id:'held-unknown',from:'a',to:'b',price:null,quantity:1}],constraints:{autoStandard:true}};
 const estimate=scenario(planFleet(c,x));assert(estimate.searchComplete);assert(estimate.dpStates>0);assert(estimate.pathVisits>0);
 assert.equal(estimate.comparison.knownPriceSearchComplete,true);
 assert(estimate.solutions.some(s=>s.total.variables['起点成本:start']===1&&s.total.variables['费用:held-unknown']===1&&s.additional.cents===0));
 assert(estimate.solutions.some(s=>s.total.variables['起点成本:start']===1&&s.total.cents===5000&&s.additional.cents===5000));
 assert.equal(estimate.comparison.dualMinimum,null);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {USER_WB_KEY,userWB,loadUserWB,reviewUserWB,saveUserWB,userPlannerQuotes,historyDateRanges,historyOfferLabel} from './public/fleet-user-wb.js';
import {planFleet,normalizeFleetInput} from './fleet-planner.mjs';
import {applyStartingInventoryCosts,buildFleetPlannerInput,excludeFleetUpgrades,fleetPlanCostHighlights,installFleetPlanner,plannerDisplayText,plannerEdgeDateMarkup} from './public/fleet-planner-ui.js';
import {installCCUMarket} from './public/ccu-market.js';

const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100},{id:'c',name:'C',msrp:150},{id:'cap',name:'Cap',msrp:1000}]};
const input=offer=>({starts:[{id:'S',ship:'a',unitCost:30,quantity:1}],targets:[{id:'T',ship:'c',quantity:1}],offers:[offer],constraints:{autoStandard:true,allowWaiting:false,historyStart:'2026-11-01',historyEnd:'2026-11-04'}});

test('手动添加的已持有 WB 按填写成本参与规划，日期范围外也可用',()=>{
 const offer={...userWB(catalog,{id:'custom',from:'b',to:'c',price:5}),sale_date:'2020-01-01',verification:'verified',availableNow:true,eligibilityConfirmed:true,userConfirmed:true};
 const x=input(offer),normalized=normalizeFleetInput(catalog,x),record=normalized.edges.find(e=>e.id==='custom');
 assert.equal(record.kind,'owned');assert.equal(record.customOwned,true);
 assert.equal(record.source,'user');assert.equal(record.executable,true);assert.equal(record.scheduled,false);
 const result=planFleet(catalog,x),estimate=result.scenarios.find(s=>s.scenario==='estimate');
 assert(estimate.searchComplete);assert.equal(estimate.solutions[0].total.cents,8500);assert.equal(estimate.solutions[0].additional.cents,5000);
 assert.equal(estimate.solutions[0].owned.cents,500);assert.equal(estimate.solutions[0].historical.cents,0);assert(estimate.solutions[0].conditional);
 assert(!estimate.solutions[0].purchases.some(e=>e.id==='custom'));
 assert(estimate.solutions[0].routes[0].edges.some(e=>e.id==='custom'));
 assert(result.scenarios.filter(s=>s.scenario!=='estimate').every(s=>!s.found));
});

test('自定义WB只在浏览器本地保存必要字段，重载重建安全类型且保留零成本',()=>{
 const memory=new Map([['dsa-inventory','private-inventory'],['dsa-fleet','private-fleet']]);
 const storage={getItem:key=>memory.get(key)||null,setItem:(key,value)=>memory.set(key,value)};
 const offer=userWB(catalog,{id:'saved',from:'b',to:'c',price:0});
 saveUserWB(catalog,[{...offer,note:'private note',account:'private account'},{id:'personal',kind:'owned',from:'a',to:'b',price:20}],storage);
 assert.deepEqual(JSON.parse(memory.get(USER_WB_KEY)),[{id:'saved',from:'b',to:'c',price:0}]);
 assert.equal(memory.get('dsa-inventory'),'private-inventory');assert.equal(memory.get('dsa-fleet'),'private-fleet');
 assert.deepEqual(loadUserWB(catalog,storage),[offer]);
 memory.set(USER_WB_KEY,JSON.stringify([{...offer,kind:'owned',availableNow:true,verification:'verified'}]));
 const restored=loadUserWB(catalog,storage)[0];assert.equal(restored.kind,'user');assert.equal(restored.owned,true);assert.equal(restored.availableNow,false);assert.equal(restored.verification,undefined);
 assert.deepEqual(loadUserWB(catalog,{getItem(){throw Error('blocked storage');}}),[]);
});

test('自定义WB拒绝空白成本、逆向、超过普通差额和1000美元船只',()=>{
 for(const price of [null,undefined,'','   ',-1,Infinity])assert.throws(()=>userWB(catalog,{from:'b',to:'c',price}));
 assert.throws(()=>userWB(catalog,{from:'c',to:'a',price:5}));
 assert.throws(()=>userWB(catalog,{from:'a',to:'b',price:51}));
 assert.throws(()=>userWB(catalog,{from:'a',to:'cap',price:5}));
});

test('775 至 155 和同价自定义方向被 WB 保存与个人 WB/CCU 规划共同拒绝',()=>{
 const ships={ships:[{id:'tiburon',name:'Tiburon',msrp:775},{id:'prospector',name:'Prospector',msrp:155},
  {id:'equal',name:'Same price',msrp:775},{id:'higher',name:'Higher price',msrp:850},{id:'unknown',name:'Unknown',msrp:0}]};
 for(const to of ['prospector','equal','unknown']){
  assert.throws(()=>userWB(ships,{from:'tiburon',to,price:5}),/目标船目录价必须高于/);
  for(const type of ['WB','CCU'])assert.deepEqual(userPlannerQuotes(ships,[{from:'tiburon',to,price:5,type}]),[]);
 }
 const valid=userWB(ships,{from:'tiburon',to:'higher',price:5});
 assert.equal(valid.price,5);assert.equal(valid.from,'tiburon');assert.equal(valid.to,'higher');
 assert.equal(userWB(ships,{from:'prospector',to:'tiburon',price:0}).price,0);
});

test('保存其它 WB 时保留旧无效方向，用户修正时只替换所选记录',()=>{
 const invalid={id:'old',from:'c',to:'a',price:5,note:'原始手工记录'},valid={id:'valid',from:'a',to:'b',price:10};
 let stored=JSON.stringify([invalid,valid]);
 const storage={getItem:()=>stored,setItem:(key,value)=>{assert.equal(key,USER_WB_KEY);stored=value;}};
 const review=reviewUserWB(catalog,storage);
 assert.equal(review.unresolved.length,1);assert.equal(review.unresolved[0].index,0);
 assert.deepEqual(review.valid.map(row=>row.id),['valid']);
 const added=userWB(catalog,{id:'new',from:'b',to:'c',price:5});
 saveUserWB(catalog,[...review.valid,added],storage);
 assert.deepEqual(JSON.parse(stored).find(row=>row.id==='old'),invalid);
 assert.equal(loadUserWB(catalog,storage).length,2);
 const corrected=userWB(catalog,{id:'old',from:'a',to:'c',price:5});
 saveUserWB(catalog,[...loadUserWB(catalog,storage),corrected],storage,{replacedUnresolvedIndex:reviewUserWB(catalog,storage).unresolved[0].index});
 assert.equal(reviewUserWB(catalog,storage).unresolved.length,0);
 assert.deepEqual(JSON.parse(stored).find(row=>row.id==='old'),{id:'old',from:'a',to:'c',price:5});
 assert.equal(loadUserWB(catalog,storage).length,3);
});

test('不可解析的旧自定义保存内容不会被新添加覆盖',()=>{
 let stored='{broken';const original=stored;
 const storage={getItem:()=>stored,setItem:(key,value)=>{stored=value;}};
 assert.throws(()=>saveUserWB(catalog,[userWB(catalog,{from:'a',to:'b',price:5})],storage),/原自定义记录暂时无法读取/);
 assert.equal(stored,original);
});

test('修正期间其它页面改变旧记录位置时，不会误替换另一条记录',()=>{
 const first={id:'first',from:'c',to:'a',price:5},second={id:'second',from:'c',to:'b',price:5};
 let stored=JSON.stringify([first,second]);
 const storage={getItem:()=>stored,setItem:(key,value)=>{stored=value;}};
 const original=reviewUserWB(catalog,storage).unresolved[0];
 stored=JSON.stringify([second,first]);const concurrent=stored;
 const corrected=userWB(catalog,{id:'first',from:'a',to:'c',price:5});
 assert.throws(()=>saveUserWB(catalog,[corrected],storage,{replacedUnresolvedIndex:original.index,replacedUnresolvedRow:original.row}),/原自定义记录已变更/);
 assert.equal(stored,concurrent);
});

test('旧待核记录计入原有一百条上限，新增失败保留全部旧内容',()=>{
 const rows=Array.from({length:99},(_,index)=>({id:'invalid-'+index,from:'c',to:'a',price:5}));
 rows.push({id:'valid',from:'a',to:'b',price:5});
 let stored=JSON.stringify(rows);const original=stored;
 const storage={getItem:()=>stored,setItem:(key,value)=>{stored=value;}};
 const review=reviewUserWB(catalog,storage);
 const added=userWB(catalog,{id:'new',from:'a',to:'c',price:5});
 assert.throws(()=>saveUserWB(catalog,[...review.valid,added],storage),/100 条自定义记录/);
 assert.equal(stored,original);
});

test('区间首录与最近发售只采用所选日期内同方向同类型的准确报价',()=>{
 const row=(from,to,sale_date,type='WB',kind='history')=>({kind,type,from,to,sale_date});
 const wb=row('a','b','2025-06-01'),ccu=row('a','b','2025-02-01','CCU');
 const rows=[wb,ccu,row('a','b','2023-11-18'),row('a','b','2024-12-31'),row('a','b','2026-05-17'),row('a','c','2026-11-01'),row('a','b','2020-01-01','WB','user'),row('a','b','2026-02-30'),row('b','a','2026-11-04')];
 const ranges=Object.fromEntries(historyDateRanges(rows,{historyStart:'2025-01-01',historyEnd:'2026-11-04'}));
 assert.deepEqual(ranges['a>b:WB'],{first:'2025-06-01',last:'2026-05-17'});assert.deepEqual(ranges['a>c:WB'],{first:'2026-11-01',last:'2026-11-01'});assert.deepEqual(ranges['a>b:CCU'],{first:'2025-02-01',last:'2025-02-01'});
 const card=plannerEdgeDateMarkup(wb,ranges);assert.match(card,/区间首录.*2025-06-01.*区间最近发售.*2026-05-17/);assert.doesNotMatch(card,/2023|2024|2025-02-01|2026-11-04/);
 const ordinary=plannerEdgeDateMarkup(ccu,ranges);assert.match(ordinary,/2025-02-01/);assert.doesNotMatch(ordinary,/2025-06-01|2026-05-17/);assert.equal(historyOfferLabel(ccu),'历史普通 CCU');assert.equal(historyOfferLabel(wb),'历史 WB');
 for(const kind of ['owned','buyback','user'])assert.equal(plannerEdgeDateMarkup({...wb,kind},ranges),'');
 const narrowed=Object.fromEntries(historyDateRanges(rows,{historyStart:'2026-05-17',historyEnd:'2026-05-17'}));assert.match(plannerEdgeDateMarkup(wb,narrowed),/2026-05-17/);assert.doesNotMatch(plannerEdgeDateMarkup(wb,narrowed),/2025/);assert.equal(plannerEdgeDateMarkup(ccu,narrowed),'');
});

test('路线卡和条件清单省略出处、内部报价ID以及每条重复付款说明',()=>{
 const ui=fs.readFileSync(new URL('./public/fleet-planner-ui.js',import.meta.url),'utf8');
 assert(ui.includes('fleet-user-from')&&ui.includes('fleet-user-to')&&ui.includes('fleet-user-price'));
 assert(ui.includes('保存并加入规划'));assert(!ui.includes('出处 ↗'));
 const purchases=ui.slice(ui.indexOf("if(s.purchases.length)"),ui.indexOf("return card+'</article>'"));
 assert(!/edge\.(?:id|conditions|payment)\b/.test(purchases));
 assert(purchases.includes('edgeDates(edge)'));assert(!ui.includes('historyDateRanges(evidence.historicalOffers)'));
});

test('页面把方案和未知成本符号转为自然名称，保留导出用原始表达式',()=>{
 const labels={'estimate-1':'方案 1','estimate-10':'方案 10','费用:wb-12ab':'升级成本（泰坦 → 木筏）','起点成本:S1':'起点成本（泰坦）'};
 const original='estimate-10 对比 estimate-1：$5 + 费用:wb-12ab + 起点成本:S1';
 const displayed=plannerDisplayText(original,labels);
 assert.equal(displayed,'方案 10 对比 方案 1：$5 + 升级成本（泰坦 → 木筏） + 起点成本（泰坦）');
 assert(!/estimate-|__estimate__|wb-|:S1/.test(displayed));
 assert.equal(original,'estimate-10 对比 estimate-1：$5 + 费用:wb-12ab + 起点成本:S1');
 assert.equal(plannerDisplayText('库存不可用：__estimate__102_226，wb-abc，user-wb-123，historical-1'),'库存不可用：升级记录，升级记录，升级记录，方案');
 assert.equal(plannerDisplayText('费用:INV-123 + 前置:S1:1'),'未定费用 + 未定费用');
});

test('所有结果模板只展示方向与自然方案名，通用条件说明只出现一次',()=>{
 const ui=fs.readFileSync(new URL('./public/fleet-planner-ui.js',import.meta.url),'utf8');
 const result=ui.slice(ui.indexOf(' function renderResult(){'),ui.indexOf("q('#fleet-results').onclick="));
 assert(!/esc\((?:[abes]\.id|t\.[ab]|s\.claim|sc\.comparison\.(?:totalMinimum|cashMinimum|dualMinimum))\)/.test(result));
 assert(!result.includes('资产编号'));assert(!ui.includes('目标 ${esc(t.id)}'));
 assert.equal((result.match(/未定费用的比较临界点/g)||[]).length,1);
 assert.equal((ui.match(/按所选日期参考历史报价。WB 需新资金/g)||[]).length,1);
 assert(!result.includes(" · 条件预算"));assert(!result.includes(" · 估算"));
 assert(!result.includes('e.conditions'));assert(!result.includes('e.payment'));
 assert(!ui.includes("e.planningEstimate?'目录差额估算'"));
});

test('分别比较相同目标的两项成本，明确并列、同价方案和未定项',()=>{
 const cost=(cents,unknown=false)=>({cents,variables:unknown?{missing:1}:{}});
 const plan=(id,total,additional,opts={})=>({id,signature:id,total,additional,completedTargets:1,totalTargets:opts.partial?2:1,
  routes:[{targetId:opts.target||'requested',targetShip:opts.target||'requested',startId:id,edges:[]}]});
 const lowestTotal=plan('low-total',cost(9500),cost(8000));
 const cheapest=plan('low-additional',cost(11000),cost(5500));
 const samePrice=plan('other-route',cost(11000),cost(5500));
 const duplicate={...cheapest};
 const unknownTotal=plan('owned-cost-unknown',cost(5500,true),cost(5500));
 const unknownSpending=plan('additional-unknown',cost(2000,true),cost(2000,true));
 const unrelated=plan('partial-target',cost(2500),cost(2000),{partial:true,target:'other'});
 const highlights=fleetPlanCostHighlights([lowestTotal,cheapest,samePrice,duplicate,unknownTotal,unknownSpending,unrelated]);
 assert.deepEqual(highlights.get(lowestTotal),[{kind:'total',tied:false,hasUnpricedPeers:true}]);
 for(const item of [cheapest,samePrice,duplicate])assert.deepEqual(highlights.get(item),[
  {kind:'additional',tied:true,hasUnpricedPeers:true},{kind:'alternative'}
 ]);
 assert.deepEqual(highlights.get(unknownTotal),[{kind:'additional',tied:true,hasUnpricedPeers:true}]);
 assert.deepEqual(highlights.get(unknownSpending),[]);
 assert.deepEqual(highlights.get(unrelated),[]);
 const unique=fleetPlanCostHighlights([cheapest,duplicate]);
 assert(unique.get(duplicate).every(label=>!label.tied&&label.kind!=='alternative'));
});

test('规划方式统一切换，无库存参考保留日期并明确标示各步资产状态',async t=>{
 const elements=new Map();
 const events=new Map();
 let markup='',request,evidenceRequests=0,planRequests=0,inventory=[],buybacks=[],customQuotes=[],panelClick;
 const panel={dataset:{},
  set innerHTML(value){
   markup=value;
   for(const [,id] of value.matchAll(/\bid="([^"]+)"/g))elements.set(id,{value:'',querySelectorAll:()=>[]});
   elements.set('fleet-exclusions summary',{});
  },
  querySelector:selector=>elements.get(selector.slice(1))||null,
  addEventListener(type,callback){if(type==='click')panelClick=callback;},
 };
 const host={querySelector:()=>null,prepend(){}};
 const document={documentElement:{lang:'zh-CN'},head:{append(){}},querySelector:()=>host,createElement:tag=>tag==='link'?{}:panel,getElementById:()=>null};
 const window={addEventListener(type,callback){events.set(type,callback);}};
 for(const [key,value] of Object.entries({document,window})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
 }
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  if(url==='/api/ccu/fleet-evidence?summary=1'){
   evidenceRequests++;
   return {ok:true,json:async()=>({scope:'仅已核实来源',records:[]})};
  }
  assert.equal(url,'/api/ccu/fleet-plan');
  planRequests++;
  request=JSON.parse(options.body);
  return {ok:true,json:async()=>planFleet(catalog,request)};
 });
 await installFleetPlanner(catalog,{getFleetInput:()=>({fleet:[],inventory,buybacks})},'?from=a&to=b',{getCustomQuotes:()=>customQuotes});
 const selectMode=mode=>panelClick({target:{closest:()=>({dataset:{inventoryMode:mode}})}});
 assert.equal(evidenceRequests,0);
 assert.equal(elements.get('fleet-custom-wb').hidden,false);
 assert.match(markup,/<summary>添加自定义 WB \/ CCU<\/summary>/);
 assert.doesNotMatch(markup,/id="fleet-standard-panel"/);
 assert.equal((markup.match(/data-inventory-mode=/g)||[]).length,4);
 assert.match(markup,/id="fleet-mode-reference"[^>]*>无库存参考估算/);
 assert.doesNotMatch(markup,/id="fleet-reference"/);
 assert.match(markup,/历年 WBCCU 数据 · 2025 年起/);
 assert.doesNotMatch(markup,/fleet-(?:constraints|budget|max-steps|wait|market)\b/);
 assert.match(elements.get('fleet-starts').innerHTML,/placeholder="50" title="未填写时按目录价估算"/);
 const id='fleet-history-start';
 assert.equal(elements.get(id).value,'2025-01-01');
 elements.get(id).value='2025-04-01';
 elements.get('fleet-history-end').value='2025-04-30';
 panel.onchange({target:{id,dataset:{},closest:()=>null}});
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.constraints,{includeMarket:false,allowWaiting:true,maxSteps:30,budget:null,inventoryMode:'all',autoStandard:false,historyStart:'2025-04-01',historyEnd:'2025-04-30'});
 assert.match(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="estimate"[\s\S]*累计成本最低/);
 assert.equal((elements.get('fleet-results').innerHTML.match(/data-fleet-strategy=/g)||[]).length,4);
 assert.doesNotMatch(elements.get('fleet-results').innerHTML,/data-fleet-canvas-jump|data-fleet-plan-variant|data-scenario=/);
 elements.get('fleet-results').onclick({target:{closest:()=>({dataset:{scenario:'current'}})}});
 assert.match(elements.get('fleet-results').innerHTML,/路线缺口.*A → B.*普通 CCU 直升参考.*\$50\.00/);
 assert.match(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="estimate"/);
 assert.doesNotMatch(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="current"/);
 elements.get('fleet-user-from').value='a';
 elements.get('fleet-user-to').value='b';
 const type=elements.get('fleet-user-type'),price=elements.get('fleet-user-price'),form=elements.get('fleet-user-form');
 const submit=()=>form.onsubmit({preventDefault(){}});
 type.value='WB';
 form.onchange();
 assert.equal(price.required,true);
 submit();
 assert.match(elements.get('fleet-user-status').textContent,/WB 成本/);
 type.value='CCU';
 price.value='4'; // The inactive WB price must not carry over to CCU.
 form.onchange();
 assert.equal(price.required,false);
 assert.equal(price.disabled,true);
 assert.equal(elements.get('fleet-user-price-field').hidden,true);
 assert.match(elements.get('fleet-user-estimate').textContent,/目录差额估算 \$50\.00/);
 submit();
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.allowedStandard,[{id:'authorized-standard-a-b',from:'a',to:'b',authorized:true,quantity:24}]);
 assert.match(elements.get('fleet-results').innerHTML,/累计成本最低.*普通 CCU · 目录差额估算/s);
 assert.match(elements.get('fleet-results').innerHTML,/fleet-canvas-node-name">A<.*is-missing.*fleet-canvas-state">待补齐.*fleet-canvas-node-name">B</s);
 const beforeSync=planRequests;
 inventory=[{id:'owned',from:'a',to:'b',price:null,quantity:1}];
 events.get('dsa-hangar-synced')();
 events.get('dsa-inventory-changed')();
 await new Promise(resolve=>setTimeout(resolve,180));
 assert.equal(planRequests,beforeSync+1);
 assert.match(elements.get('fleet-results').innerHTML,/fleet-board-plan is-active[^>]*data-fleet-plan-scenario="current"[\s\S]*已用 1 步/);
 assert.match(elements.get('fleet-results').innerHTML,/已有可展示的路线/);
 assert.match(elements.get('fleet-results').innerHTML,/is-owned.*fleet-canvas-state">库存可用/s);
 inventory=[{...inventory[0],price:5}];
 await elements.get('fleet-copy-inventory').onclick();
 assert.match(elements.get('fleet-results').innerHTML,/路线不变.*库存占用不变.*累计成本已确定为 \$55\.00.*新增支出不变/);
 inventory=[{...inventory[0],price:10}];
 await elements.get('fleet-copy-inventory').onclick();
 assert.match(elements.get('fleet-results').innerHTML,/累计成本增加 \$5\.00.*新增支出不变/);
 await elements.get('fleet-copy-inventory').onclick();
 assert.equal(planRequests,beforeSync+3);
 selectMode('reference');
 assert.equal(elements.get('fleet-custom-wb').hidden,true);
 assert.equal(elements.get('fleet-edges').hidden,true);
 assert.equal(elements.get('fleet-copy-inventory').hidden,true);
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.constraints,{includeMarket:false,allowWaiting:true,maxSteps:30,budget:null,autoStandard:true,historyStart:'2025-04-01',historyEnd:'2025-04-30'});
 assert.deepEqual(request.allowedStandard,[]);
 assert.deepEqual(request.inventory,[]);
 assert.match(elements.get('fleet-results').innerHTML,/累计成本最低.*无库存参考估算/s);
 inventory=[];
 buybacks=[{id:'buyback',from:'a',to:'b',price:10,quantity:1,availableNow:true,eligibilityConfirmed:true}];
 selectMode('all');
 assert.equal(elements.get('fleet-custom-wb').hidden,false);
 await elements.get('fleet-copy-inventory').onclick();
 await elements.get('fleet-calculate').onclick();
 assert.match(elements.get('fleet-results').innerHTML,/is-buyback.*fleet-canvas-state">需要回购/s);
 inventory=[{id:'costly-owned',from:'a',to:'b',price:40},{id:'unknown-owned',from:'a',to:'b',price:null}];
 await elements.get('fleet-copy-inventory').onclick();
 await elements.get('fleet-calculate').onclick();
 const ranked=elements.get('fleet-results').innerHTML;
 assert.equal((ranked.match(/data-fleet-canvas-viewport/g)||[]).length,1);
 const cards=ranked.match(/<article class="panel fleet-solution[^]*?<\/article>/g)||[];
 assert(cards.some(card=>card.includes('累计成本最低')&&card.includes('$60.00')));
 assert(cards.some(card=>card.includes('额外支出最低')&&card.includes('$90.00')));
 assert(cards.length<=4,'only representative routes are displayed');
 panelClick({target:{closest:()=>({dataset:{removeStandard:'authorized-standard-a-b'}})}});
 panel.onchange({target:{dataset:{field:'ship'},type:'select-one',value:'c',closest:selector=>selector==='[data-target]'?{dataset:{target:'0'}}:null}});
 inventory=[{id:'owned',from:'a',to:'b',price:5,quantity:1}];
 buybacks=[];
 await elements.get('fleet-copy-inventory').onclick();
 await elements.get('fleet-calculate').onclick();
 assert.equal(request.constraints.autoStandard,false);
 assert.deepEqual(request.allowedStandard,[]);
 assert.match(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="supplement"/);
 assert.match(elements.get('fleet-results').innerHTML,/已用 1 步.*待补 1 步.*已拥有.*待补齐.*目录差额估算.*库存补齐建议使用现有升级包/s);
 elements.get('fleet-results').onclick({target:{closest:()=>({dataset:{scenario:'current'}})}});
 assert.match(elements.get('fleet-results').innerHTML,/路线缺口.*B → C.*普通 CCU 衔接参考 · 目录差额 \$50\.00/);
 assert.match(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="supplement"/);
 assert.doesNotMatch(elements.get('fleet-results').innerHTML,/data-fleet-plan-scenario="current"/);
 const evidence=elements.get('fleet-evidence-details');
 evidence.open=true;
 await evidence.ontoggle();
 await evidence.ontoggle();
 assert.equal(evidenceRequests,1);
 assert.match(elements.get('fleet-official-evidence').innerHTML,/仅已核实来源/);
 customQuotes=[
  {type:'CCU',from:'b',to:'c',price:5,note:'本机备注',availableNow:true},
  {type:'WB',from:'missing',to:'c',price:5}
 ];
 events.get('dsa-ccu-quotes-changed')();
 assert.match(elements.get('fleet-mode-note').textContent,/带入「我的 WB \/ CCU 报价」中的 1 条报价/);
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.offers,[{id:'user-quote-0',kind:'user',from:'b',to:'c',price:5,quantity:1,source:'user',type:'CCU',isUpgrade:true,availableNow:false}]);
 assert.match(elements.get('fleet-results').innerHTML,/自定义 普通 CCU/);
 const exclusion=id=>({target:{dataset:{excludeUpgrade:id},checked:true,closest:()=>null}});
 assert.match(elements.get('fleet-exclusion-list').innerHTML,/data-exclude-upgrade="user-quote-0"/);
 panel.onchange(exclusion('user-quote-0'));
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.offers,[]);
 assert.equal(customQuotes.length,2);
 const reinclude=exclusion('user-quote-0');
 reinclude.target.checked=false;
 panel.onchange(reinclude);
 await elements.get('fleet-calculate').onclick();
 assert.equal(request.offers[0].id,'user-quote-0');
 selectMode('reference');
 await elements.get('fleet-calculate').onclick();
 assert.deepEqual(request.offers,[]);
});

test('排除清单按实际库存编号独立过滤，取消排除可恢复，原记录可继续同步',()=>{
 const item=(id,kind)=>Object.freeze({id,kind,from:'a',to:'b',price:5,quantity:2});
 const inventory=[item('keep-owned','owned'),item('skip-owned','owned')];
 const offers=[item('skip-custom','user')];
 const buybacks=[item('skip-buyback','buyback')];
 const allowedStandard=[item('skip-standard','standard')];
 const original=Object.freeze({inventory:Object.freeze(inventory),offers:Object.freeze(offers),
  buybacks:Object.freeze(buybacks),allowedStandard:Object.freeze(allowedStandard),constraints:{inventoryMode:'all'}});
 const excluded=new Set(['skip-owned','skip-custom','skip-buyback','skip-standard']);
 const inferred=buildFleetPlannerInput(excludeFleetUpgrades(original,excluded));
 assert.deepEqual(inferred.inventory,[inventory[0]]);
 assert.deepEqual(inferred.offers,[]);
 assert.deepEqual(inferred.buybacks,[]);
 assert.deepEqual(inferred.allowedStandard,[]);
 const restored=buildFleetPlannerInput(excludeFleetUpgrades(original,new Set()));
 for(const key of ['inventory','offers','buybacks','allowedStandard'])assert.deepEqual(restored[key],original[key]);
});

test('四种规划方式隔离候选，指定数量和同步后缺失库存必须核对',()=>{
 const stock={id:'existing',from:'a',to:'b',price:5,quantity:4,retained:1,consumed:1};
 const custom=userWB(catalog,{id:'local',from:'b',to:'c',price:5});
 const buyback={id:'reclaim',from:'b',to:'c',price:null};
 const input={inventory:[stock,{id:'disabled',enabled:false},{id:'applied',status:'applied'}],buybacks:[buyback],offers:[custom],allowedStandard:[{from:'b',to:'c',authorized:true}],hasSyncedInventory:true,constraints:{inventoryMode:'selected',requiredEdges:{existing:1},historyStart:'2025-01-01'}};
 const selected=buildFleetPlannerInput(input);
 assert.deepEqual(selected.inventory,[{...stock,retained:2}]);
 assert.deepEqual(selected.constraints.requiredEdges,{existing:1});
 assert.deepEqual(selected.buybacks,[buyback]);
 assert.deepEqual(selected.offers,[custom]);
 assert.throws(()=>buildFleetPlannerInput({...input,inventory:[]}),/缺失或可用数量不足/);
 assert.throws(()=>buildFleetPlannerInput({...input,constraints:{...input.constraints,requiredEdges:{existing:3}}}),/缺失或可用数量不足/);
 const all=buildFleetPlannerInput({...input,constraints:{...input.constraints,inventoryMode:'all'}});
 assert.deepEqual(all.inventory,[stock]);
 assert.deepEqual(all.buybacks,[buyback]);
 assert.deepEqual(all.offers,[custom]);
 assert.equal(all.constraints.requiredEdges,undefined);
 const local=buildFleetPlannerInput({...input,constraints:{...input.constraints,inventoryMode:'custom'}});
 assert.deepEqual(local.inventory,[]);
 assert.deepEqual(local.buybacks,[]);
 assert.deepEqual(local.offers,[custom]);
 for(const result of [selected,all,local]){
  assert.equal(result.constraints.autoStandard,false);
  assert.deepEqual(result.allowedStandard,input.allowedStandard);
  assert.equal(result.constraints.historyStart,'2025-01-01');
 }
 assert.equal(stock.retained,1);
 const reference=buildFleetPlannerInput(input,{reference:true});
 assert.deepEqual(buildFleetPlannerInput({...input,constraints:{...input.constraints,inventoryMode:'reference'}}),reference);
 assert.equal(reference.constraints.inventoryMode,undefined);
 assert.equal(reference.constraints.requiredEdges,undefined);
 assert.equal(reference.constraints.autoStandard,true);
 for(const field of ['inventory','buybacks','offers','allowedStandard'])assert.deepEqual(reference[field],[]);
});

test('RSI 回传页保持库存标签，点开市场后独立请求价格与玩家记录',t=>{
 const node=()=>({value:'',dataset:{},classList:{toggle(){}},addEventListener(){},after(){},replaceChildren(){}});
 const nodes=new Map(),requests=[];
 const bySelector=selector=>{
  if(!nodes.has(selector))nodes.set(selector,node());
  return nodes.get(selector);
 };
 const market={...node(),querySelector:bySelector};
 const wb={...node(),hidden:false};
 const tabs=[],allTabs={prepend:button=>tabs.unshift(button),append:button=>tabs.push(button)};
 const fragment='#rsi-sync='+'a'.repeat(32),search='?from=a&to=b';
 let updatedURL;
 const document={
  head:{append(){}},
  querySelector:selector=>selector==='.ccu-tabs'?allTabs:selector==='#planner'?{before(){}}:bySelector(selector),
  querySelectorAll:selector=>selector==='.ccu-tab'?[market,wb]:tabs,
  createElement:tag=>tag==='section'?market:node(),
  getElementById:id=>id.startsWith('market-')?null:bySelector('#'+id),
  addEventListener(){}
 };
 bySelector('#from').value='a';
 bySelector('#to').value='b';
 for(const [key,value] of Object.entries({document,location:{href:'http://127.0.0.1:8080/ccu'+search+fragment,search,hash:fragment},history:{state:null,replaceState:(_,__,value)=>{updatedURL=value;}}})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
 }
 t.mock.method(globalThis,'fetch',url=>{requests.push(url);return new Promise(()=>{});});
 installCCUMarket(catalog);
 assert.equal(wb.hidden,false);
 assert.equal(market.hidden,true);
 assert.equal(requests.length,0);
 tabs[0].onclick();
 assert.equal(market.hidden,false);
 assert.equal(updatedURL,'/ccu'+search+fragment);
 assert.deepEqual(requests.map(url=>url.split('?')[0]).sort(),[
  '/api/ccu/feedback','/api/ccu/prices','/api/ccu/secondary-market','/api/config','/official-price-history.json'
 ]);
 tabs[0].onclick();
 assert.equal(requests.length,5);
});

test('同型号从机库自动带入最低已知累计成本，保留点名的船和手动值',()=>{
 const fleet=[
  {id:'ship-costly',ship:'a',price:35},{id:'ship-gift',ship:'a',price:0},
  {id:'ship-other',ship:'a',price:25},{id:'ship-unknown',ship:'b',price:null}
 ];
 const result=applyStartingInventoryCosts([
  {id:'S1',ship:'a'},{id:'S2',ship:'a',ownedPledgeId:'ship-gift'},{id:'S3',ship:'a'},
  {id:'S4',ship:'b'},{id:'S5',ship:'c'},{id:'S6',ship:'c',manualCost:true,unitCost:7}
 ],fleet);
 assert.deepEqual(result.map(ship=>ship.unitCost),[25,0,35,null,null,7]);
 assert.deepEqual(result.map(ship=>ship.estimateBase),[false,false,false,false,true,false]);
 assert.equal(applyStartingInventoryCosts([{id:'S',ship:'a'}],fleet)[0].unitCost,0);
});

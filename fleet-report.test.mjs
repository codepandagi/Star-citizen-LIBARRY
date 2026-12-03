import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {planFleet} from './fleet-planner.mjs';
import {fleetReportHTML} from './public/fleet-report.js';
import {createServer} from './server.mjs';

const catalog={ships:[
 {id:'model-a',name:'Start',zh:'起点船',msrp:50},
 {id:'model-b',name:'Bridge',zh:'衔接船',msrp:100},
 {id:'model-c',name:'Target',zh:'目标船',msrp:150}
],offers:[]};
const now=Date.parse('2026-11-07T02:30:00Z');
const fixture=()=>({
 account:{handle:'PRIVATE-ACCOUNT',email:'private@example.test'},
 starts:[{id:'PRIVATE-START',ship:'model-a',quantity:1,unitCost:0,insurance:'LTI'}],
 targets:[{id:'PRIVATE-TARGET',ship:'model-c',quantity:1}],
 inventory:[{id:'PRIVATE-OWNED',from:'model-a',to:'model-b',quantity:1,price:0,type:'WB'}],
 buybacks:[{id:'PRIVATE-BUYBACK',from:'model-b',to:'model-c',quantity:1,price:5,type:'CCU',availableNow:true,eligibilityConfirmed:true,source_url:'https://private.example.test/account'}],
 constraints:{historyStart:'2025-01-01',historyEnd:'2026-11-07'}
});

test('HTML 快照保留零成本并区分已拥有和待回购的新增支出',()=>{
 const input=fixture(),result=planFleet(catalog,input,{now});
 const solution=result.scenarios[0].solutions[0];
 assert.equal(solution.total.cents,500);
 assert.equal(solution.additional.cents,500);
 const html=fleetReportHTML(input,result,{selectedScenario:'current'});
 assert.match(html,/<!doctype html><html lang="zh-CN">/);
 assert.match(html,/<meta charset="utf-8">/);
 assert.match(html,/最终累计成本<\/span><strong>\$5\.00/);
 assert.match(html,/新增支出<\/span><strong>\$5\.00/);
 assert.match(html,/相对目标原价节省<\/span><strong>\$145\.00/);
 assert.match(html,/起点船 → 衔接船/);
 assert.match(html,/衔接船 → 目标船/);
 assert.match(html,/已拥有 · 无需新增支付/);
 assert.match(html,/回购 · 待支付/);
 assert.match(html,/当前累计成本 \/ USD/);
 assert.match(html,/<td>\$0\.00<\/td>/);
 assert.doesNotMatch(html,/PRIVATE-|private@example|private\.example|model-[abc]/);
 assert.doesNotMatch(html,/<script\b|<link\b|<img\b|<iframe\b|\b(?:href|src)=/i);
 assert.match(html,/Content-Security-Policy/);
});

test('联合规划快照以目标实例列出共享库存的分配，余量扣除预留',()=>{
 const input=fixture();
 input.starts[0].quantity=3;
 input.starts[0].retained=1;
 input.targets[0].quantity=2;
 input.inventory[0].quantity=4;
 input.inventory[0].retained=1;
 input.inventory[0].consumed=1;
 input.buybacks[0].quantity=2;
 const html=fleetReportHTML(input,planFleet(catalog,input,{now}),{selectedScenario:'current'});
 assert.match(html,/<h4>目标船 · 第 1 艘<\/h4>/);
 assert.match(html,/<h4>目标船 · 第 2 艘<\/h4>/);
 assert.match(html,/<summary>库存分配与余量<\/summary>/);
 assert.match(html,/<tr><td>起点船<\/td><td>目标船 · 第 1 艘、目标船 · 第 2 艘<\/td><td>2<\/td><td>2<\/td><td>0<\/td><td>1<\/td><\/tr>/);
 assert.match(html,/<tr><td>起点船 → 衔接船<\/td><td>目标船 · 第 1 艘、目标船 · 第 2 艘<\/td><td>2<\/td><td>2<\/td><td>0<\/td><td>1<\/td><\/tr>/);
 assert.doesNotMatch(html,/PRIVATE-|model-[abc]/);
});

test('未知起点与回购费用保留未知数量，节省额不按零元生成',()=>{
 const input=fixture();
 input.starts[0].unitCost=null;
 input.buybacks[0].price=null;
 const html=fleetReportHTML(input,planFleet(catalog,input,{now}));
 assert.match(html,/2 项费用未知/);
 assert.match(html,/费用未知，暂不比较/);
 assert.doesNotMatch(html,/\$150\.00/);
 assert.doesNotMatch(html,/PRIVATE-|费用:|起点成本:/);
});

test('历史普通 CCU 与 WB 保留所选日期范围和条件说明',()=>{
 const input=fixture();
 input.inventory=[];input.buybacks=[];
 input.offers=[{id:'PRIVATE-HISTORY',from:'model-a',to:'model-c',kind:'history',type:'CCU',price:25,sale_date:'2025-03-01'}];
 const result=planFleet(catalog,input,{now});
 const html=fleetReportHTML(input,result,{selectedScenario:'historical'});
 assert.match(html,/历史报价范围 2025-01-01 至 2026-11-07/);
 assert.match(html,/历史普通 CCU/);
 assert.match(html,/区间首录 2025-03-01 · 区间最近发售 2025-03-01/);
 assert.match(html,/历史参考 · 采购待核实/);
 assert.match(html,/WB 需新资金/);
 assert.match(html,/目录差额与起点目录价均为估算/);
 assert.match(html,/库存、回购与自定义 WB \/ CCU 不受该日期范围限制/);
 assert(html.indexOf('<h2>历史与未定价条件</h2>')<html.indexOf('<h2>当前可执行</h2>'));
});

test('目录差额参考快照区分单纯普通 CCU 估算与使用历史报价的路线',()=>{
 const input=fixture();
 input.constraints.inventoryMode='all';
 input.inventory=[];input.buybacks=[];
 const html=fleetReportHTML(input,planFleet(catalog,input,{now}),{selectedScenario:'estimate'});
 assert.match(html,/<h2>普通 CCU 直升参考<\/h2>/);
 assert.match(html,/待补齐 · 目录差额估算/);
 assert.doesNotMatch(html,/<h2>历史升级链参考<\/h2>/);
 const withHistory={...catalog,officialOffers:[{id:'recorded',from:'model-b',to:'model-c',kind:'history',type:'WB',price:5,sale_date:'2025-03-01'}]};
 const history=fleetReportHTML(input,planFleet(withHistory,input,{now}),{selectedScenario:'estimate'});
 assert.match(history,/<h2>历史升级链参考<\/h2>/);
});

test('HTML 所有展示值转义且不导出原始输入、库存标识或账户元数据',()=>{
 const input=fixture();
 input.starts[0].insurance='LTI <img src=x onerror=alert(1)>';
 const result=planFleet(catalog,input,{now});
 result.ships[0].zh='<script>alert("name")</script> & 船';
 const html=fleetReportHTML(input,result,{
  money:()=>'<em>金额</em>',
  edgeType:()=>'<iframe src="https://invalid.test">',
  formatUSD:()=>'<strong>节省</strong>'
 });
 assert.match(html,/&lt;script&gt;alert\(&quot;name&quot;\)&lt;\/script&gt; &amp; 船/);
 assert.match(html,/LTI &lt;img src=x onerror=alert\(1\)&gt;/);
 assert.match(html,/&lt;em&gt;金额&lt;\/em&gt;/);
 assert.match(html,/&lt;iframe src=&quot;https:\/\/invalid\.test&quot;&gt;/);
 assert.match(html,/&lt;strong&gt;节省&lt;\/strong&gt;/);
 assert.doesNotMatch(html,/<script\b|<img\b|<iframe\b|<em>|PRIVATE-|private@example/);
});

test('库存补齐场景以建议标示，目录连接保留待补状态',()=>{
 const input=fixture(),result=planFleet(catalog,input,{now});
 const current=result.scenarios[0];
 const supplement=structuredClone(current);
 supplement.scenario='supplement';
 for(const edge of supplement.solutions[0].routes[0].edges){
  if(edge.kind==='buyback')Object.assign(edge,{kind:'standard',executable:false,directoryEstimate:true});
 }
 result.scenarios.push(supplement);
 const html=fleetReportHTML(input,result,{selectedScenario:'supplement'});
 assert.match(html,/<h2>库存补齐建议<\/h2>/);
 assert.match(html,/待补齐 · 目录差额估算/);
 assert(html.indexOf('<h2>库存补齐建议</h2>')<html.indexOf('<h2>当前可执行</h2>'));
});

test('快照折叠展示同价位备选路线、准确型号和相对首选方案的费用变化',()=>{
 const ships=[
  {id:'a',name:'极光 Mk II',msrp:45},{id:'raft',name:'木筏',msrp:190},
  {id:'v',name:'火神',msrp:200},{id:'t',name:'普通水龟',msrp:220},
  {id:'m',name:'医疗水龟 <备用>',msrp:220},{id:'r',name:'锐伦',msrp:400},
  {id:'p',name:'北极星',msrp:975}
 ];
 const history=(id,from,to,price)=>({id,from,to,price,type:'CCU',kind:'history',sale_date:'2025-11-23'});
 const offers=[history('PRIVATE-HISTORY-A','t','r',5),history('PRIVATE-HISTORY-B','r','p',235)];
 const input={
  starts:[{id:'PRIVATE-START',ship:'a',unitCost:45,quantity:1}],
  targets:[{id:'PRIVATE-TARGET',ship:'p',quantity:1}],
  inventory:[
   {id:'PRIVATE-RAFT',from:'a',to:'raft',price:20,quantity:1,type:'CCU'},
   {id:'PRIVATE-TERRAPIN',from:'v',to:'t',price:20,quantity:1,type:'CCU'},
   {id:'PRIVATE-MEDIC',from:'m',to:'r',price:5,quantity:3,type:'CCU'}
  ],constraints:{inventoryMode:'all',historyStart:'2025-01-01',historyEnd:'2026-11-07'}
 };
 const result=planFleet({ships,officialOffers:offers},input,{now});
 const supplement=result.scenarios.find(scenario=>scenario.scenario==='supplement');
 assert.equal(supplement.solutions[0].total.cents,33500);
 assert.equal(supplement.solutions[0].additional.cents,25000);
 assert.equal(supplement.samePriceAlternatives.length,1);
 assert.equal(supplement.samePriceAlternatives[0].additionalDifference,1500);
 supplement.samePriceAlternativeScope={candidateCount:9,checkedCount:8,displayedCount:1,searchComplete:false};
 const html=fleetReportHTML(input,result,{selectedScenario:'supplement'});
 assert.match(html,/同价位分支对比/);
 assert.match(html,/已检查 8 \/ 9 个候选。本次核对受到搜索上限约束/);
 assert.match(html,/<details class="same-price-route">\s*<summary>改经 医疗水龟 &lt;备用&gt; · 累计 \$335\.00 · 新增 \$265\.00/);
 assert.match(html,/原路线经 普通水龟，此路线改经同价位的 医疗水龟 &lt;备用&gt;。使用已拥有升级包 医疗水龟 &lt;备用&gt; → 锐伦/);
 assert.match(html,/累计成本持平 · 新增支出增加 \$15\.00/);
 assert.match(html,/木筏 → 医疗水龟 &lt;备用&gt;/);
 assert.match(html,/本船累计 \$335\.00 · 新增支出 \$265\.00/);
 assert.doesNotMatch(html,/PRIVATE-|<备用>|普通水龟 → 医疗水龟/);
});

test('HTML 快照按累计成本升序编号，未知费用在已定价方案之后',()=>{
 const input=fixture();
 input.starts[0].unitCost=35;
 input.constraints.inventoryMode='all';
 input.inventory=[{id:'known',from:'model-a',to:'model-c',price:90},{id:'unknown',from:'model-a',to:'model-c',price:null}];
 input.buybacks=[{id:'buy',from:'model-a',to:'model-c',price:50,availableNow:true,eligibilityConfirmed:true}];
 const result=planFleet(catalog,input,{now}),current=result.scenarios[0];
 assert.equal(current.solutions[0].total.cents,12500);
 const html=fleetReportHTML(input,{...result,scenarios:[current]});
 const numbered=[...html.matchAll(/<h3>方案 (\d+)<\/h3>[\s\S]*?最终累计成本<\/span><strong>([^<]+)/g)].map(([,number,cost])=>[Number(number),cost]);
 assert.deepEqual(numbered,[[1,'$85.00'],[2,'$125.00'],[3,'$35.00 + 1 项费用未知']]);
 assert.equal(current.solutions[0].total.cents,12500);
});

test('HTML 快照为可飞前后历史报价保留同组编号、所用报价日期与统一提醒',()=>{
 const input=fixture();
 input.inventory=[];input.buybacks=[];
 const history={id:'old',from:'model-a',to:'model-c',kind:'history',type:'CCU',price:5,sale_date:'2025-05-18'};
 const result=planFleet({...catalog,officialOffers:[history,{...history,id:'new',price:30,sale_date:'2025-11-20'}],flightMilestones:{'model-c':{firstLiveDate:'2025-11-19',version:'4.4.0-LIVE',sourceUrl:'https://status.robertsspaceindustries.com/launch'}}},input,{now});
 const historical=result.scenarios.find(s=>s.scenario==='historical');
 const html=fleetReportHTML(input,{...result,scenarios:[historical]});
 assert.match(html,/方案 1<\/h3>[\s\S]*?含可飞前历史报价[\s\S]*?可飞前历史报价 · 2025-05-18/);
 assert.match(html,/方案 2<\/h3>[\s\S]*?含可飞后历史报价 · 避开可飞前旧价[\s\S]*?可飞后历史报价 · 2025-11-20/);
 assert.equal((html.match(/未持有对应升级包时不能按旧价计作可购/g)||[]).length,1);
});

test('多目标部分闭合与每个方案的完整路线均可阅读，缺口不泄露内部原因',()=>{
 const input=fixture();
 input.constraints.inventoryMode='all';
 input.targets.push({id:'PRIVATE-PENDING',ship:'model-c',quantity:1});
 const result=planFleet(catalog,input,{now});
 const sc=result.scenarios[0],solution=sc.solutions[0];
 assert.equal(solution.completedTargets,1);
 assert.equal(solution.totalTargets,2);
 sc.gaps.push({ship:'model-c',message:'PRIVATE-UNSAFE-REASON'});
 const html=fleetReportHTML(input,result);
 assert.match(html,/部分目标已闭合/);
 assert.match(html,/待补目标 目标船 × 1/);
 assert.match(html,/已闭合路线累计成本/);
 assert.match(html,/累计 <b>\$5\.00<\/b><\/span><span>新增 <b>\$5\.00<\/b><\/span><span>节省 <b>\$145\.00/);
 assert.doesNotMatch(html,/PRIVATE-/);
});

test('HTML 报告模块可由固定静态路由加载，规划只保留快照导出入口',async()=>{
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
  const response=await fetch('http://127.0.0.1:'+server.address().port+'/fleet-report.js');
  assert.equal(response.status,200);
  assert.match(response.headers.get('content-type'),/javascript/);
  assert.match(await response.text(),/export function fleetReportHTML/);
  const ui=fs.readFileSync(new URL('./public/fleet-planner-ui.js',import.meta.url),'utf8');
  assert.match(ui,/id="fleet-export-json" disabled>/);
  assert.match(ui,/导出快照.*Export plan/);
  assert.match(ui,/text\/html;charset=utf-8/);
  assert.match(ui,/DSA-舰队升级规划快照\.html/);
  assert.doesNotMatch(ui,/fleet-export-excel|DSA-舰队联合规划\.json|application\/json'\}\)\),'DSA/);
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
 }
});
test('联合规划快照在目标船名旁列出该船费用，选中的替换方案可单独导出',()=>{
 const input=fixture();
 input.starts[0].quantity=2;
 input.targets[0].quantity=2;
 input.inventory[0].quantity=2;
 input.buybacks[0].quantity=2;
 const result=planFleet(catalog,input,{now});
 const plan=result.scenarios[0].solutions[0];
 const html=fleetReportHTML(input,result,{selectedScenario:'current',selectedPlan:plan});
 assert.match(html,/<h3>当前方案<\/h3>/);
 assert.equal((html.match(/class="fleet-route-metrics"/g)||[]).length,2);
 assert.match(html,/<h4>目标船 · 第 1 艘<\/h4><span class="fleet-route-metrics"><span>累计 <b>\$5\.00<\/b><\/span><span>新增 <b>\$5\.00<\/b><\/span><span>节省 <b>\$145\.00<\/b>/);
 assert.doesNotMatch(html,/PRIVATE-|本船累计/);
});

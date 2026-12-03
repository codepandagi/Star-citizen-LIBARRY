import {compareFleetSolutions,hasKnownCost,hasUnknown} from './fleet-cost.js';
import {historyDirectionKey,historyOfferLabel,flightPlanTags,flightPriceNote} from './fleet-user-wb.js';

const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const scenarioNames={immediate:'近期实查报价 · 普通 CCU 优先',current:'当前可执行',waiting:'等待已公布活动',historical:'历史与未定价条件',estimate:'历史升级链参考',supplement:'库存补齐建议','custom-supplement':'自定义补齐建议'};
export const usesHistoricalQuotes=scenario=>scenario?.solutions.some(plan=>plan.routes.some(route=>route.edges.some(edge=>edge.kind==='history')));
export function fleetEstimateTitle(scenario){
 if(usesHistoricalQuotes(scenario))return '历史升级链参考';
 const routes=(scenario?.solutions||[]).flatMap(plan=>plan.routes);
 return routes.some(route=>route.edges.length===1)&&routes.every(route=>route.edges.length<=1)
  ?'普通 CCU 直升参考':'普通 CCU 目录差额参考';
}
const modeNames={selected:'使用指定库存',all:'试用全部库存并补齐',custom:'使用自定义 WB / CCU'};
const preferenceNames={normal:'正常使用',preferred:'优先使用',last:'必要时使用'};
const day=value=>/^\d{4}-\d{2}-\d{2}$/.test(String(value))?String(value):'未记录';
const quantity=value=>Number.isInteger(value)&&value>=0?value:1;
const validCost=value=>value&&Number.isFinite(value.cents)&&value.variables&&typeof value.variables==='object';
const defaultMoney=value=>{
 const unknown=Object.values(value.variables).reduce((sum,count)=>sum+count,0);
 if(!unknown)return usd.format(value.cents/100);
 return (value.cents?usd.format(value.cents/100)+' + ':'')+unknown+' 项费用未知';
};
function edgeName(edge){
 if(edge.recentSale)return edge.type==='WB'?'近期实查 WB':'近期实查普通 CCU';
 if(edge.kind==='history')return historyOfferLabel(edge);
 const type=edge.type==='WB'?'WB':'CCU';
 return {owned:'已拥有 '+type,buyback:'回购 '+type,user:'自定义 '+type,standard:edge.planningEstimate?'普通 CCU · 目录差额估算':edge.directoryEstimate?'已授权普通 CCU · 目录差额估算':'已授权普通 CCU',official:'官网 WB',scheduled:'已公布活动候选',market:'市场候选',gap:'未定价缺口'}[edge.kind]||'升级候选';
}
function purchaseState(edge){
 if(edge.recentSale)return '核验时可购 · 结账资格待核';
 if(edge.kind==='owned')return '已拥有 · 无需新增支付';
 if(edge.kind==='buyback')return '回购 · 待支付';
 if(edge.kind==='history')return '历史参考 · 采购待核实';
 if(edge.kind==='standard'&&(edge.directoryEstimate||edge.planningEstimate))return '待补齐 · 目录差额估算';
 if(edge.kind==='scheduled')return '等待活动 · 待购';
 if(edge.kind==='gap')return '缺口 · 报价待核实';
 return edge.executable?'待购':'待购 · 条件待核实';
}

export function fleetRouteLabels(routes,shipName,english=false){
 const totals=new Map(),ordinals=new Map();
 for(const route of routes){
  const ship=String(route.targetShip);
  totals.set(ship,(totals.get(ship)||0)+1);
 }
 return new Map(routes.map(route=>{
  const ship=String(route.targetShip),number=(ordinals.get(ship)||0)+1;
  ordinals.set(ship,number);
  const label=shipName(ship);
  return [route,totals.get(ship)>1?label+(english?' · #'+number:' · 第 '+number+' 艘'):label];
 }));
}

export function fleetRouteMetricsHTML(route,msrp,{money=defaultMoney,formatUSD=value=>usd.format(value),english=false}={}){
 const {total,additional}=route.amounts||{};
 const saving=Number.isFinite(msrp)&&msrp>0&&hasKnownCost(total)?formatUSD((Math.round(msrp*100)-total.cents)/100):english?'Pending':'待核实';
 const labels=english?['Total','New spending','Savings']:['累计','新增','节省'];
 const display=value=>validCost(value)?money(value):english?'Pending':'待核实';
 const amounts=[display(total),display(additional),saving];
 return '<span class="fleet-route-metrics">'+labels.map((label,index)=>'<span>'+label+' <b>'+escapeHTML(amounts[index])+'</b></span>').join('')+'</span>';
}

export function fleetStockAllocationHTML(solution,shipName,routeLabels=fleetRouteLabels(solution.routes||[],shipName),english=false){
 const {starts=[],ccus=[]}=solution.retainedAssets||{};
 if(!starts.length&&!ccus.length)return '';
 const startAssignments=new Map(),upgradeAssignments=new Map();
 const record=(assignments,id,label)=>{
  if(id===undefined||id===null)return;
  const key=String(id),labels=assignments.get(key)||new Set();
  labels.add(label);
  assignments.set(key,labels);
 };
 for(const [route,label] of routeLabels){
  record(startAssignments,route.startId,label);
  for(const edge of route.edges||[]){
   if(edge.kind==='owned')record(upgradeAssignments,edge.id,label);
  }
 }
 const count=value=>Number.isInteger(value)&&value>=0?value:0;
 const showReserved=[...starts,...ccus].some(asset=>count(asset.reserved)>0);
 const row=(asset,label,assignments)=>{
  const used=count(asset.used),reserved=count(asset.reserved);
  const remaining=Math.max(0,count(asset.quantity)-reserved);
  const targets=[...(assignments.get(String(asset.id))||[])].map(escapeHTML).join('、');
  return `<tr><td>${escapeHTML(label)}</td><td>${used?targets||'—':'—'}</td><td>${used+remaining}</td><td>${used}</td><td>${remaining}</td>${showReserved?'<td>'+reserved+'</td>':''}</tr>`;
 };
 const rows=[
  ...starts.map(asset=>row(asset,shipName(asset.ship),startAssignments)),
  ...ccus.map(asset=>row(asset,shipName(asset.from)+' → '+shipName(asset.to),upgradeAssignments))
 ];
 const headers=english?['Starting ship / upgrade','Assigned to','Available','Used','Remaining',...(showReserved?['Reserved']:[])]:
  ['起点船 / 升级方向','分配给目标','可用','已用','剩余可用',...(showReserved?['预留']:[])];
 const title=english?'Inventory allocation':'库存分配与余量';
 const description=english?'All targets in this plan share the same inventory. Remaining stock is shown after this plan’s allocation.':'本方案内各目标共享同一份库存。可用为计算前可分配数量，剩余可用扣除本方案占用。';
 return '<details class="fleet-stock-allocation"><summary>'+title+'</summary><p>'+description+'</p>'+
  '<div class="table-wrap"><table><thead><tr>'+headers.map(label=>`<th scope="col">${label}</th>`).join('')+
  '</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></details>';
}

// Export only the readable planning fields. Account metadata and raw asset IDs
// stay in the local inventory and are never embedded in this document.
export function fleetReportHTML(input,result,{money=defaultMoney,formatUSD=value=>usd.format(value),shipName,edgeType=edgeName,selectedScenario,selectedPlan}={}){
 const ships=new Map((result.ships||[]).map(ship=>[String(ship.id),ship]));
 const plainName=id=>shipName?shipName(id):ships.get(String(id))?.zh||ships.get(String(id))?.name||'未匹配型号';
 const name=id=>escapeHTML(plainName(id));
 const amount=value=>validCost(value)?escapeHTML(money(value)):'费用未知';
 const dollars=value=>escapeHTML(formatUSD(value));
 const direction=edge=>name(edge.from)+' → '+name(edge.to);
 const table=(head,rows)=>'<div class="table-wrap"><table><thead><tr>'+head.map(label=>'<th>'+label+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 const summary=(label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>';
 const historyRange=result.historyRange||{start:input.constraints?.historyStart,end:input.constraints?.historyEnd};
 const date=new Date(result.checkedAt);
 const created=Number.isFinite(date.getTime())?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',dateStyle:'medium',timeStyle:'short'}).format(date)+'（北京时间）':'未记录';
 const allRoutes=(result.scenarios||[]).flatMap(scenario=>(scenario.solutions||[]).flatMap(solution=>solution.routes));
 const startRows=(input.starts||[]).map(start=>{
  const route=allRoutes.find(route=>route.startId===start.id);
  const cost=route?.amounts?.base??(Number.isFinite(start.unitCost)?{cents:Math.round(start.unitCost*100),variables:{}}:null);
  const available=Math.max(0,quantity(start.quantity)-(start.consumed||0)-(start.retained||0));
  const estimated=route?.baseEstimated?' · 目录估算':'';
  return '<tr><td>'+name(start.ship)+'</td><td>'+available+'</td><td>'+amount(cost)+estimated+'</td><td>'+escapeHTML(start.insurance||'未记录')+'</td><td>'+(preferenceNames[start.preference]||'正常使用')+'</td></tr>';
 });
 const targetRows=(input.targets||[]).map(target=>'<tr><td>'+name(target.ship)+'</td><td>'+quantity(target.quantity)+'</td></tr>');
 const dates=edge=>{
  if(edge.kind!=='history')return '';
  const range=result.historyDates?.[historyDirectionKey(edge)];
  return range?'<small>区间首录 '+day(range.first)+' · 区间最近发售 '+day(range.last)+'</small>':'';
 };
 const saving=solution=>{
  const prices=solution.routes.map(route=>ships.get(String(route.targetShip))?.msrp);
  if(!validCost(solution.total)||hasUnknown(solution.total)||prices.some(price=>!Number.isFinite(price)))return '费用未知，暂不比较';
  return dollars((prices.reduce((sum,price)=>sum+Math.round(price*100),0)-solution.total.cents)/100);
 };
 const routeHTML=(route,label,multiple=false)=>{
  const rows=(route.edges||[]).map((edge,index)=>'<tr><td>'+(index+1)+'</td><td>'+direction(edge)+dates(edge)+'</td><td>'+escapeHTML(edgeType(edge))+'</td><td>'+amount(edge.value)+'</td><td>'+purchaseState(edge)+'</td></tr>');
  const prefix=(route.prefix||[]).map(edge=>'<li>'+direction(edge)+' · '+amount(edge.cost)+'</li>').join('');
  return `<section class="route">
   <div class="route-heading"><h4>${escapeHTML(label)}</h4>${multiple?fleetRouteMetricsHTML(route,ships.get(String(route.targetShip))?.msrp,{money,formatUSD}):''}</div>
   <p>起点 ${name(route.startShip)} · ${route.baseEstimated?'目录原价估算':'累计成本'} ${amount(route.amounts?.base)} · 保险 ${escapeHTML(route.insurance||'未记录')}</p>
   ${prefix?'<details><summary>已应用的前置升级（已计入起点成本）</summary><ul>'+prefix+'</ul></details>':''}
   ${rows.length?table(['步骤','升级方向','类型','成本 / USD','使用或采购状态'],rows):'<p>起点已是目标型号，无需升级。</p>'}
   ${multiple?'':'<p class="route-total">本船累计 '+amount(route.amounts?.total)+' · 新增支出 '+amount(route.amounts?.additional)+'</p>'}
  </section>`;
 };
 const solutionHTML=(solution,heading,comparison)=>{
  const complete=solution.completedTargets===undefined||solution.completedTargets===solution.totalTargets;
  const costs=[['起点累计成本','base'],['已拥有升级包成本','owned'],['回购费用','buyback'],['官网与授权普通 CCU','official'],['市场候选费用','market'],['历史与自定义条件预算','historical']];
  const pending=(solution.unfulfilledTargets||[]).map(target=>name(target.ship)+' × '+quantity(target.quantity)).join('、');
  const purchases=(solution.purchases||[]).map(edge=>'<tr><td>'+direction(edge)+'</td><td>'+escapeHTML(edgeType(edge))+'</td><td>'+amount(edge.value)+'</td><td>'+purchaseState(edge)+'</td></tr>');
  const tags=flightPlanTags(solution,comparison);
  const routeLabels=fleetRouteLabels(solution.routes,plainName);
  return `<article class="plan">
   <h3>${heading}${complete?'':' · 部分目标已闭合'}</h3>
   ${tags.length?'<p class="plan-flight-tags">'+tags.map(escapeHTML).join(' · ')+'</p>':''}
   <div class="totals">
    ${summary(complete?'最终累计成本':'已闭合路线累计成本',amount(solution.total))}
    ${summary('新增支出',amount(solution.additional))}
    ${summary('相对'+(complete?'目标':'已闭合目标')+'原价节省',saving(solution))}
   </div>
   <div class="breakdown">${costs.map(([label,key])=>summary(label,amount(solution[key]))).join('')}</div>
   ${pending?'<p class="notice">待补目标 '+pending+'</p>':''}
   ${solution.routes.map(route=>routeHTML(route,routeLabels.get(route),(solution.totalTargets??solution.routes.length)>1)).join('')}
   ${fleetStockAllocationHTML(solution,plainName,routeLabels)}
   ${purchases.length?'<h4>待购、回购与条件清单</h4>'+table(['升级方向','类型','成本 / USD','采购状态'],purchases):''}
  </article>`;
 };
 const difference=cents=>{
  if(!Number.isSafeInteger(cents))return '待核实';
  if(cents===0)return '持平';
  return (cents>0?'增加 ':'减少 ')+dollars(Math.abs(cents)/100);
 };
 const alternativesHTML=(scenario,planNumbers)=>{
  const branches=[...(scenario.samePriceAlternatives||[])].sort((a,b)=>compareFleetSolutions(a.solution,b.solution)),scope=scenario.samePriceAlternativeScope;
  if(!branches.length&&scope?.searchComplete!==false)return '';
  const checked=Number.isSafeInteger(scope?.checkedCount)&&Number.isSafeInteger(scope?.candidateCount)
   ?`已检查 ${scope.checkedCount} / ${scope.candidateCount} 个候选。`:'';
  const scopeNote=checked+(scope?.searchComplete===false?'本次核对受到搜索上限约束。':'');
  return `<section class="same-price-alternatives">
   <h3>同价位分支对比</h3>
   <p>按准确型号重新接入，费用变化相对方案 ${planNumbers.get(scenario.solutions[0]?.id)||1}。${scopeNote}</p>
   ${branches.map(branch=>{
    const {solution,requiredEdge}=branch;
    const use=requiredEdge.kind==='owned'?'使用已拥有升级包':'使用自定义报价';
    return `<details class="same-price-route">
     <summary>改经 ${name(branch.viaShip)} · 累计 ${amount(solution.total)} · 新增 ${amount(solution.additional)}</summary>
     <p>原路线经 ${name(branch.fromShip)}，此路线改经同价位的 ${name(branch.viaShip)}。${use} ${direction(requiredEdge)}。</p>
     <p>累计成本${difference(branch.totalDifference)} · 新增支出${difference(branch.additionalDifference)}</p>
     ${branch.searchComplete===false?'<p>分支搜索达到上限，以下为本次找到的路线。</p>':''}
     ${solutionHTML(solution,'备选路线')}
    </details>`;
   }).join('')||'<p>本次尚未找到可展示的同价位备选路线。</p>'}
  </section>`;
 };
 const scenarios=[...(result.scenarios||[])].filter(scenario=>!selectedPlan||scenario.scenario===selectedScenario)
  .sort((a,b)=>Number(b.scenario===selectedScenario)-Number(a.scenario===selectedScenario));
 const scenarioHTML=scenarios.map(scenario=>{
  const gaps=(scenario.gaps||[]).map(gap=>'<li>'+(gap.ship?name(gap.ship)+' · ':'')+'路线尚有缺口，请核实候选、可用数量与购买条件。</li>').join('');
  const plans=selectedPlan?[selectedPlan]:[...(scenario.solutions||[])].sort(compareFleetSolutions);
  const planNumbers=new Map(plans.map((plan,index)=>[plan.id,index+1]));
  const flightNote=flightPriceNote(scenario.flightPriceComparison);
  return `<section class="scenario">
   <h2>${scenario.scenario==='estimate'?fleetEstimateTitle(scenario):scenarioNames[scenario.scenario]||'其他条件方案'}</h2>
   ${scenario.truncated?'<p class="notice">已达到搜索上限，以下为当前找到的路线。</p>':''}
   ${gaps?'<ul class="notice">'+gaps+'</ul>':''}
   ${flightNote?'<p class="notice flight-note">'+escapeHTML(flightNote)+'</p>':''}
   ${plans.map((solution,index)=>solutionHTML(solution,selectedPlan?'当前方案':'方案 '+(index+1),selectedPlan?undefined:scenario.flightPriceComparison)).join('')||'<p>本场景尚未形成可展示的路线。</p>'}
   ${selectedPlan?'':alternativesHTML(scenario,planNumbers)}
  </section>`;
 }).join('');
 return `<!doctype html><html lang="zh-CN"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
  <title>DSA 舰队升级规划方案</title><style>${reportCSS}</style>
 </head><body><main>
  <header><p>星际公民百科 · WB / CCU</p><h1>舰队升级规划方案</h1><p>计算时间 ${escapeHTML(created)} · USD · 税前</p></header>
  <section class="overview">
   <h2>本次规划</h2><p>规划方式 ${modeNames[input.constraints?.inventoryMode]||'无库存参考估算'}</p>
   <h3>起点船</h3>${table(['型号','可用数量','当前累计成本 / USD','保险','使用条件'],startRows)}
   <h3>目标舰队</h3>${table(['型号','数量'],targetRows)}
  </section>
  <aside class="notice">
   <p>历史报价范围 ${day(historyRange.start)} 至 ${day(historyRange.end)}。库存、回购与自定义 WB / CCU 不受该日期范围限制。</p>
   <p>历史报价用于参考，返场、售价、可购数量与购买资格需核实。WB 需新资金。目录差额与起点目录价均为估算；费用未知时只列已知金额，节省额暂不比较。</p>
   <p>累计成本包含起点船及已拥有升级包的成本；新增支出列出还需支付的金额。回购计入待支付费用。</p>
  </aside>
  ${scenarioHTML}
 </main></body></html>`;
}

const reportCSS=`
 .route-heading,.fleet-route-metrics{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px}.fleet-route-metrics{font-size:13px;color:#50627a}.fleet-route-metrics b{color:#203047}
.same-price-route{background:#e0e9f2;border:1px solid #d2dce7;border-radius:8px;padding:12px;margin:10px 0}
.same-price-route>summary{font-weight:600}
*{box-sizing:border-box}body{margin:0;background:#eef2f6;color:#203047;font:15px/1.6 "Microsoft YaHei",system-ui,sans-serif}main{max-width:1160px;margin:auto;padding:28px}header{border-bottom:3px solid #637b9b;margin-bottom:24px}h1{font-size:30px;margin:4px 0 10px}h2{font-size:23px;margin:20px 0 12px}h3{font-size:19px;margin:16px 0 10px}h4{font-size:17px;margin:12px 0 8px}p{margin:7px 0}small{display:block;color:#53647b;font-size:12px}.overview,.plan{background:#fff;border:1px solid #d2dce7;border-radius:8px;padding:18px;margin:14px 0}.notice{background:#e0e9f2;border-left:3px solid #637b9b;padding:12px 16px;margin:16px 0}.notice li{margin-left:14px}.totals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:12px 0}.totals div{background:#edf3f9;padding:12px}.totals span,.breakdown span{display:block;color:#50627a}.totals strong{display:block;font-size:23px}.breakdown{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 18px;border-bottom:1px solid #d2dce7;padding:0 0 12px;font-size:13px}.breakdown strong{font-size:15px}.route{padding:8px 0;border-bottom:1px solid #d2dce7}.route-total{font-weight:600}.table-wrap{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:8px 10px;border-bottom:1px solid #dce3eb;overflow-wrap:anywhere}th{background:#edf2f7;font-weight:600}summary{cursor:pointer}ul{padding-left:20px}@media(max-width:640px){main{padding:14px}.overview,.plan{padding:12px}.totals{grid-template-columns:1fr}.breakdown{grid-template-columns:repeat(2,minmax(0,1fr))}.totals strong{font-size:21px}th,td{padding:6px}h1{font-size:25px}}@media print{body{background:#fff}main{max-width:none;padding:0}.plan,.route,.totals{break-inside:avoid}.table-wrap{overflow:visible}details{display:block}h2,h3,h4{break-after:avoid}}
`;

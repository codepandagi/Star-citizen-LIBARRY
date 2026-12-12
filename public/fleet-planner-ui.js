import {compareFleetSolutions,hasKnownCost,hasUnknown} from './fleet-cost.js';
import {fleetEstimateTitle,fleetReportHTML,fleetRouteLabels,fleetRouteMetricsHTML,fleetStockAllocationHTML,usesHistoricalQuotes} from './fleet-report.js';
import {installCCUSearch} from './ccu-search.js';
import {shipPriceChangeNotice} from './ships.js';
import {renderFleetCanvasLanes,renderFleetWorkspace,focusFleetCanvasPlan,installFleetCanvasControls,fleetCanvasView,restoreFleetCanvasView} from './fleet-canvas.js';
import {normalizeSearch} from './search-model.js';
import {userWB,reviewUserWB,saveUserWB,userPlannerQuotes,customUpgradeCandidate,fleetHistoryRange,historicalInRange,historyDirectionKey,historyPricingType,historyOfferLabel,flightPlanTags,flightPriceNote} from './fleet-user-wb.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const scenarioNames={immediate:'近期 WB / CCU 规划',current:'当前可执行',supplement:'库存补齐建议',estimate:'历史升级链参考','custom-supplement':'自定义补齐建议',waiting:'等待已公布活动',historical:'历史与未定价条件'};
const inventoryModes={
 selected:'路线会使用下方指定的库存升级包。缺少的步骤会另外列出补齐建议。',
 all:'为全部目标共用库存，按可用数量分配起点船和升级包。缺少的步骤可用历史 WB、自定义报价或普通 CCU 差额估算衔接。',
 custom:'使用手动添加的 WB、个人报价和已授权的普通 CCU。有缺口时另列按目录差额估算的补齐建议。',
 reference:'不使用升级包库存，按所选日期的历史报价与目录差额估算路线。购买条件仍需核实。'
};
const kindNames={owned:'已拥有 CCU',buyback:'回购记录',scheduled:'已公布活动候选',official:'官网 WB 待核实',market:'市场待购候选',gap:'未定价缺口',standard:'逐步授权普通 CCU',user:'自定义 WB'};
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const historyShipAliases={'129':'巴努护卫者'};
const baseMoney=value=>{
 const unknown=Object.values(value.variables).reduce((count,quantity)=>count+quantity,0);
 if(!unknown)return usd.format(value.cents/100);
 return value.cents?usd.format(value.cents/100)+' + '+unknown+' 项费用':'价格未定';
};
const blank=v=>v===null||v===undefined?'':v;
const readNumber=v=>v===''?null:Number(v);
const exclusionKey='dsa-fleet-excluded-upgrades';
export function excludeFleetUpgrades(input,excluded){
 const allowed=row=>!excluded.has(String(row.id));
 return {...input,inventory:input.inventory.filter(allowed),offers:input.offers.filter(allowed),allowedStandard:(input.allowedStandard||[]).filter(allowed),buybacks:(input.buybacks||[]).filter(allowed)};
}
function readExcludedUpgrades(){
 try{const stored=JSON.parse(localStorage.getItem(exclusionKey)||'[]');return new Set(Array.isArray(stored)?stored.filter(id=>typeof id==='string'):[]);}catch{return new Set();}
}
const remainingStock=row=>row.enabled===false||['applied','consumed'].includes(row.status)?0:
 Math.max(0,(row.quantity??1)-(row.consumed??0)-(row.retained??0));

export function buildFleetPlannerInput(input,{reference=false}={}){
 const mode=input.constraints.inventoryMode;
 const {requiredEdges={},inventoryMode,...otherConstraints}=input.constraints;
 if(reference||mode==='reference')return {...input,hasSyncedInventory:false,inventory:[],buybacks:[],offers:[],allowedStandard:[],constraints:{...otherConstraints,autoStandard:true}};
 const constraints={...otherConstraints,autoStandard:false,inventoryMode};
 const available=input.inventory.filter(row=>remainingStock(row)>0);
 const offers=input.offers.filter(row=>row.kind==='user');
 if(mode==='selected'){
  const selections=Object.entries(requiredEdges);
  if(!selections.length)throw Error('请先添加至少一份要使用的库存升级包。');
  const inventory=selections.map(([id,quantity])=>{
   const row=available.find(asset=>String(asset.id)===id);
   if(!row||!Number.isInteger(quantity)||quantity<1||quantity>remainingStock(row))throw Error('指定库存有条目缺失或可用数量不足，请调整选择。');
   return {...row,retained:(row.retained??0)+remainingStock(row)-quantity};
  });
  const buybacks=(input.buybacks||[]).filter(row=>remainingStock(row)>0);
  return {...input,inventory,buybacks,offers,constraints:{...constraints,requiredEdges}};
 }
 if(mode==='custom')return {...input,inventory:[],buybacks:[],offers,constraints};
 return {...input,inventory:available,buybacks:(input.buybacks||[]).filter(row=>remainingStock(row)>0),offers,constraints:{...constraints,inventoryMode:'all'}};
}
const solutionUse=(solution,mode)=>solution.routes.flatMap(route=>route.edges).filter(edge=>
 mode==='custom'?edge.customOwned||edge.kind==='user'||edge.kind==='standard'&&!edge.planningEstimate:edge.kind==='owned').length;
const completeSolution=solution=>solution.completedTargets===undefined||solution.completedTargets===solution.totalTargets;

export function fleetPlanCostHighlights(solutions){
 const cohorts = new Map();
 const highlights = new Map(solutions.map(plan => [plan, []]));
 const routeKey = plan => plan.signature ?? JSON.stringify(plan.routes.map(route => JSON.stringify([
  route.targetId, route.targetShip, route.startId, route.edges.map(edge => edge.id)
 ])).sort());
 for (const plan of solutions){
  const targets = plan.routes.map(route => JSON.stringify([route.targetId, route.targetShip])).sort();
  const key = JSON.stringify([completeSolution(plan), targets]);
  if (!cohorts.has(key)) cohorts.set(key, []);
  cohorts.get(key).push(plan);
 }
 for (const plans of cohorts.values()){
  if (plans.length === 1 && !completeSolution(plans[0])) continue;
  for (const metric of ['additional', 'total']){
   const priced = plans.filter(plan => hasKnownCost(plan[metric]));
   const minimum = Math.min(...priced.map(plan => plan[metric].cents));
   const leaders = priced.filter(plan => plan[metric].cents === minimum);
   const tied = new Set(leaders.map(routeKey)).size > 1;
   for (const plan of leaders) highlights.get(plan).push({kind:metric, tied, hasUnpricedPeers:priced.length < plans.length});
  }
  const priced = plans.filter(plan => hasKnownCost(plan.total) && hasKnownCost(plan.additional));
  for (const plan of priced){
   const samePrice = priced.some(other => other.total.cents === plan.total.cents && other.additional.cents === plan.additional.cents && routeKey(other) !== routeKey(plan));
   if (samePrice) highlights.get(plan).push({kind:'alternative'});
  }
 }
 return highlights;
}

function renderCostHighlights(highlights, {english, limited}){
 if (!highlights.length) return '';
 const labels = english ? {
  additional: ['Lowest new spending', 'What you still need to pay.'],
  total: ['Lowest total cost', 'Includes the starting ship, inventory used and future payments.'],
  alternative: ['Same-cost alternative', 'This plan matches another plan on both costs.'],
  swap: ['Same-MSRP ship substitution', 'The two ship models have the same catalog price.']
 } : {
  additional: ['新增支出最低', '只计算接下来要付的金额。'],
  total: ['累计总成本最低', '含起点船、已用库存及后续支出。'],
  alternative: ['同价替代方案', '与另一方案的新增支出和累计总成本都相同。'],
  swap: ['同目录价换型', '换用目录原价相同的另一船型。']
 };
 return '<ul class="fleet-plan-highlights">'+highlights.map(({kind,tied,hasUnpricedPeers})=>{
  const [title, description] = labels[kind];
  const scope = kind === 'alternative' || kind === 'swap' ? '' : limited ? (english ? 'Among plans displayed' : '本次展示')
   : hasUnpricedPeers ? (english ? 'Known costs' : '已知金额') : '';
  const tie = tied ? (english ? 'Tied' : '并列') : '';
  const qualifier = [scope, tie].filter(Boolean).join(' · ');
  return `<li class="is-${kind}"><strong>${title}</strong>${qualifier?`<small>${qualifier}</small>`:''}<span>${description}</span></li>`;
 }).join('')+'</ul>';
}

function resultGroups(solutions){
 const ranked=[...solutions].sort(compareFleetSolutions);
 const known=ranked.filter(s=>hasKnownCost(s.total));
 return [
  {plans:known},
  {plans:ranked.filter(s=>!hasKnownCost(s.total)),conditional:true,open:!known.length}
 ];
}


function planCostGroups(solutions, flightComparison){
 const groups=new Map();
 const kindKey=edge=>JSON.stringify([edge.from,edge.to,edge.kind,edge.type,edge.value.cents,hasUnknown(edge.value)]);
 const displayVariantKey=plan=>JSON.stringify(plan.routes.map(route=>[route.targetId,route.targetShip,route.startShip,
  route.edges.map(kindKey)]).sort());
 const flightIds=new Set([flightComparison?.baselineSolutionId,flightComparison?.alternativeSolutionId]);
 for(const plan of [...solutions].sort(compareFleetSolutions)){
  const targets=plan.routes.map(route=>[route.targetId,route.targetShip]).sort();
  const known=hasKnownCost(plan.total)&&hasKnownCost(plan.additional);
  const key=JSON.stringify(known&&!flightIds.has(plan.id)
   ?[targets,completeSolution(plan),plan.total.cents,plan.additional.cents]:[plan.id]);
  const existing=groups.get(key);
  const variant=displayVariantKey(plan);
  if(!existing)groups.set(key,{key,plans:[plan],variants:new Set([variant])});
  else if(!existing.variants.has(variant)){existing.variants.add(variant);existing.plans.push(plan);}
 }
 const ranked=[...groups.values()];
 const full=ranked.filter(group=>completeSolution(group.plans[0]));
 const leader=(metric)=>full.filter(group=>hasKnownCost(group.plans[0][metric])).sort((a,b)=>
  a.plans[0][metric].cents-b.plans[0][metric].cents||compareFleetSolutions(a.plans[0],b.plans[0])
 )[0];
 const primary=[...new Set([leader('additional'),leader('total')].filter(Boolean))];
 if(!primary.length&&ranked[0])primary.push(ranked[0]);
 const more=ranked.filter(group=>!primary.includes(group));
 return {
  primary,
  known:more.filter(group=>hasKnownCost(group.plans[0].total)),
  conditional:more.filter(group=>!hasKnownCost(group.plans[0].total))
 };
}

function boardRecommendations(result){
 const extra=result.scenarios.flatMap(scenario=>scenario.solutions.filter(plan=>completeSolution(plan)&&hasKnownCost(plan.additional))
  .map(plan=>({scenario:scenario.scenario,plan})));
 const min=extra.sort((a,b)=>a.plan.additional.cents-b.plan.additional.cents||compareFleetSolutions(a.plan,b.plan))[0];
 return {...result.recommendations,additional:min?{scenario:min.scenario,solutionId:min.plan.id}:null};
}

export function fleetRepresentativePlans(result){
 const recommendations=boardRecommendations(result);
 const hasComplete=result.scenarios.some(scenario=>scenario.solutions.some(completeSolution));
 return ['total','additional','immediate','inventoryCash'].map(key=>{
  const recommendation=recommendations[key];
  let scenario=result.scenarios.find(row=>row.scenario===recommendation?.scenario);
  let solution=scenario?.solutions.find(row=>row.id===recommendation?.solutionId);
  if(solution&&!completeSolution(solution))solution=null;
  if(!solution&&!hasComplete){
   const partials=result.scenarios.flatMap(row=>key==='immediate'&&!['current','immediate'].includes(row.scenario)?[]:
    row.solutions.filter(plan=>plan.routes.length).map(plan=>({scenario:row,solution:plan})));
   const metric=key==='total'?'total':'additional';
   partials.sort((a,b)=>(b.solution.completedTargets??b.solution.routes.length)-(a.solution.completedTargets??a.solution.routes.length)||
    (key==='inventoryCash'?(b.solution.inventoryUsed||0)-(a.solution.inventoryUsed||0):0)||
    Number(!hasKnownCost(a.solution[metric]))-Number(!hasKnownCost(b.solution[metric]))||
    a.solution[metric].cents-b.solution[metric].cents||compareFleetSolutions(a.solution,b.solution));
   if(partials[0])({scenario,solution}=partials[0]);
  }
  return {key,scenario,solution:solution??null};
 });
}

function fleetSwapCost(cents, english){
 if(!Number.isSafeInteger(cents))return english?'unconfirmed':'待核实';
 if(cents===0)return english?'unchanged':'不变';
 return (cents>0?'+':'−')+usd.format(Math.abs(cents)/100);
}

function fleetSwapImpact(before,after,shipName,english){
 const oldStock=new Map((before.retainedAssets?.ccus||[]).map(card=>[card.id,card]));
 const stockChange=(after.retainedAssets?.ccus||[]).flatMap(card=>{
  const previous=oldStock.get(card.id);
  const used=previous?.used||0,remaining=item=>Math.max(0,(item.quantity||0)-(item.reserved||0));
  if(card.used===used&&remaining(card)===remaining(previous||{}))return [];
  const name=shipName(card.from)+' → '+shipName(card.to);
  return ['<li><b>'+esc(name)+'</b> '+(english?'Used ':'已用 ')+used+' → '+card.used+
   ' · '+(english?'Available after allocation ':'剩余可用 ')+remaining(previous||{})+' → '+remaining(card)+'</li>'];
 });
 const delta=metric=>hasKnownCost(before[metric])&&hasKnownCost(after[metric])?after[metric].cents-before[metric].cents:null;
 const message=english?'Whole-plan stock checked.':'已核对整套方案的库存。';
 const costs=(english?'Total ':'累计 ')+fleetSwapCost(delta('total'),english)+' · '+
  (english?'New spending ':'新增 ')+fleetSwapCost(delta('additional'),english)+' · '+
  (english?'Savings ':'节省 ')+fleetSwapCost(delta('total')===null?null:-delta('total'),english);
 return '<div class="fleet-swap-impact" role="status" tabindex="-1"><p>'+message+' '+esc(costs)+'</p>'+
  (stockChange.length?'<ul class="fleet-swap-stock-change">'+stockChange.join('')+'</ul>':
   '<p>'+(english?'Inventory use is unchanged.':'库存用量不变。')+'</p>')+'</div>';
}

function inventoryResultChange(previous,current){
 const firstPlan=scenario=>resultGroups(scenario?.solutions||[]).find(group=>group.plans.length)?.plans[0];
 const oldPlan=firstPlan(previous),newPlan=firstPlan(current);
 if(!oldPlan)return newPlan?'同步库存后，该场景已有可展示的路线。':'同步库存后，该场景仍有路线缺口。';
 if(!newPlan)return '同步库存后，原首选路线已无法衔接。请查看缺口。';
 const directions=plan=>plan.routes.map(route=>JSON.stringify([route.targetId,route.startShip,...route.edges.map(({from,to,kind})=>[from,to,kind])])).sort().join('\n');
 const usage=plan=>Object.entries(plan.usedEdges).filter(([id])=>plan.retainedAssets.ccus.some(asset=>asset.id===id)).sort();
 const previousUsage=usage(oldPlan),currentUsage=usage(newPlan);
 const quantity=rows=>rows.reduce((total,[,count])=>total+count,0);
 const unchangedUsage=JSON.stringify(previousUsage)===JSON.stringify(currentUsage);
 const delta=(key,label)=>{
  const before=oldPlan[key],after=newPlan[key];
  if(hasUnknown(before)&&hasUnknown(after))return label+'仍待核实';
  if(hasUnknown(before))return label+'已确定为 '+usd.format(after.cents/100);
  if(hasUnknown(after))return label+'待核实';
  const diff=after.cents-before.cents;
  return label+(diff===0?'不变':diff>0?'增加 '+usd.format(diff/100):'减少 '+usd.format(-diff/100));
 };
 return ['同步库存后',directions(oldPlan)===directions(newPlan)?'路线不变':'路线已调整',
  unchangedUsage?`库存占用不变（${quantity(currentUsage)} 件）`:`库存占用已调整（${quantity(previousUsage)} → ${quantity(currentUsage)} 件）`,
  delta('total','累计成本'),delta('additional','新增支出')].join(' · ')+'。';
}

function preferredScenario(scenarios,mode){
 const ordered=['current','supplement','historical','waiting','custom-supplement','estimate'].map(name=>scenarios.find(s=>s.scenario===name)).filter(Boolean);
 if(!mode)return ordered.find(s=>s.scenario==='estimate'&&s.found)||ordered.find(s=>s.found)||ordered[0];
 if(mode==='all'||mode==='selected'){
  const current=ordered.find(s=>s.scenario==='current');
  if(current?.solutions.some(completeSolution))return current;
  const supplement=ordered.find(s=>s.scenario==='supplement');
  if(supplement?.solutions.some(plan=>completeSolution(plan)&&solutionUse(plan,mode)>0))return supplement;
 }
 const custom=ordered.find(s=>s.scenario==='custom-supplement');
 if(custom?.solutions.some(completeSolution))return custom;
 return ordered.find(s=>s.solutions.some(plan=>completeSolution(plan)&&solutionUse(plan,mode)>0))||
  ordered.find(s=>s.solutions.some(completeSolution))||
  ordered.find(s=>s.solutions.some(plan=>solutionUse(plan,mode)>0))||
  ordered.find(s=>s.solutions.length)||ordered[0];
}
export function plannerDisplayText(value,labels={}){
 let text=String(value??'');
 for(const [key,label]of Object.entries(labels).sort((a,b)=>b[0].length-a[0].length))text=text.split(key).join(label);
 return text.replace(/(?:费用|起点成本|前置起点|前置):[^\s+×≤≥;；，。)）]+/g,'未定费用').replace(/(?:__estimate__|user-wb-|user-quote-|wb-)[A-Za-z0-9_-]+/g,'升级记录').replace(/\b(?:estimate|current|waiting|historical|custom-supplement|supplement)-\d+\b/g,'方案');
}

export function applyStartingInventoryCosts(starts,fleet){
 const cost=asset=>Number.isFinite(asset?.price)&&asset.price>=0?asset.price:null;
 const available=fleet.filter(asset=>asset.enabled!==false).sort((a,b)=>(cost(a)??Infinity)-(cost(b)??Infinity));
 const reserved=new Map(),used=new Map();
 for(const start of starts){
  if(start.ownedPledgeId&&!start.prefix)reserved.set(start.ownedPledgeId,(reserved.get(start.ownedPledgeId)||0)+1);
 }
 return starts.map(start=>{
  if(start.prefix)return start;
  const chosen=start.ownedPledgeId;
  if(chosen)reserved.set(chosen,reserved.get(chosen)-1);
  const matching=available.filter(asset=>String(asset.ship)===String(start.ship)&&(!chosen||asset.id===chosen));
  const asset=matching.find(item=>(used.get(item.id??item)||0)+(chosen?0:reserved.get(item.id)||0)<(item.quantity||1));
  if(asset){
   const key=asset.id??asset;
   used.set(key,(used.get(key)||0)+1);
  }
  return {
   ...start,unitCost:start.manualCost?start.unitCost:cost(asset),
   estimateBase:!asset&&!chosen&&!start.manualCost,
   insurance:asset&&!start.manualInsurance?(asset.insurance||'LTI'):start.insurance
  };
 });
}
export function plannerEdgeDateMarkup(edge,historyDates,english=false){
 if(edge.kind!=='history')return '';
 const key=historyDirectionKey(edge),range=key&&historyDates?.[key];
 if(!range)return '';
 const row=(label,date)=>`<span>${label} <time datetime="${esc(date)}">${esc(date)}</time></span>`;
 return row(english?'First recorded':'区间首录',range.first)+row(english?'Last recorded':'区间最近发售',range.last);
}
async function fetchFleetPlan(body){
 const response=await fetch('/api/ccu/fleet-plan',{method:'POST',headers:{'Content-Type':'application/json'},body});
 const data=await response.json();
 if(!response.ok||data.error)throw Error(data.error||'求解失败');
 return data;
}

async function fetchFleetEvidence({summary=true}={}){
 const response=await fetch('/api/ccu/fleet-evidence'+(summary?'?summary=1':''));
 if(!response.ok)throw Error('来源读取失败');
 return response.json();
}

function historicalQuoteSource(value){
 try{
  const url=new URL(value);
  return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';
 }catch{return '';}
}

const historicalQuotesMarkup=t=>`<details class="fleet-history-quotes" id="fleet-history-quotes">
  <summary>${t("历史升级报价","Historical upgrade quotes")}</summary>
  <div class="fleet-history-filters" id="fleet-history-filters" hidden>
   <label>${t("搜索起点或目标","Search starting or target ships")}<input id="fleet-history-query" type="search" placeholder="输入中文或英文型号" autocomplete="off"></label>
   <label>${t("报价类型","Quote type")}<select id="fleet-history-type"><option value="">${t("全部类型","All types")}</option><option value="WB">WB</option><option value="CCU">${t("普通 CCU","Standard CCU")}</option></select></label>
  </div>
  <p class="fleet-history-status" id="fleet-history-status" role="status"></p>
  <button id="fleet-history-retry" type="button" hidden>${t("重试读取报价","Retry loading quotes")}</button>
  <ul class="fleet-history-list" id="fleet-history-list" aria-label="${t("历史升级报价列表","Historical upgrade quote list")}" tabindex="0" hidden></ul>
 </details>`;

function installHistoricalQuotes(q,shipMap,getRange,requestHistory,english){
 const t=(zh,en)=>english?en:zh;
 const details=q('#fleet-history-quotes');
 const filters=q('#fleet-history-filters');
 const search=q('#fleet-history-query');
 const type=q('#fleet-history-type');
 const status=q('#fleet-history-status');
 const retry=q('#fleet-history-retry');
 const list=q('#fleet-history-list');
 let quotes,loading=false;

 function render(){
  if(!details.open||!quotes)return;
  list.hidden=true;
  list.replaceChildren();
  let range;
  try{range=fleetHistoryRange(getRange());}catch(error){status.textContent=t(error.message,'Choose a valid start and end date.');return;}
  const tokens=search.value.split(/[\s→]+/u).map(normalizeSearch).filter(Boolean);
  const matches=quotes.filter(({record,searchNames})=>
   historicalInRange(record,range.historyStart,range.historyEnd)&&
   (!type.value||record.type===type.value)&&tokens.every(token=>searchNames.some(name=>name.includes(token))));
  status.textContent=matches.length?(english?matches.length+' historical quotes · USD':matches.length+' 条历史观察价 · USD'):
   tokens.length||type.value?t("没有符合当前筛选的历史报价。","No quotes match the current filters."):t("所选日期范围内没有历史报价。","No historical quotes in this date range.");
  if(!matches.length)return;
  list.innerHTML=matches.map(({record,primary,english,source})=>{
   const tax=record.taxIncluded===false?'':record.taxIncluded===true?t("含税","Tax included"):t("税费未核实","Tax not verified");
   return `<li class="fleet-history-quote">
    <div class="fleet-history-direction"><b>${esc(primary)}</b>${english!==primary?`<small lang="en">${esc(english)}</small>`:''}</div>
    <div class="fleet-history-amount"><strong>${usd.format(record.price)}</strong>${tax?`<small>${tax}</small>`:''}</div>
    <div class="fleet-history-meta"><span>${record.type==='WB'?'WB':t("普通 CCU","Standard CCU")}</span><time datetime="${esc(record.sale_date)}">${esc(record.sale_date)}</time>
     ${source?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(primary)} · ${t("报价来源","Quote source")}">${t("来源 ↗","Source ↗")}</a>`:''}</div>
   </li>`;
  }).join('');
  list.scrollTop=0;
  list.hidden=false;
 }

 async function load(){
  if(loading)return;
  loading=true;
  retry.hidden=true;
  status.textContent=t("正在读取历史报价…","Loading historical quotes…");
  try{
   const evidence=await requestHistory();
   if(!Array.isArray(evidence?.historicalOffers))throw Error('历史报价格式不正确');
   quotes=evidence.historicalOffers.filter(record=>record?.kind==='history'&&record.isUpgrade===true&&
    ['WB','CCU'].includes(record.type)&&record.currency==='USD'&&Number.isFinite(record.price)&&record.price>0&&
    record.from_name&&record.to_name&&typeof record.sale_date==='string')
    .sort((a,b)=>b.sale_date.localeCompare(a.sale_date))
    .map(record=>{
     const from=shipMap.get(String(record.from)),to=shipMap.get(String(record.to));
     const original=record.from_name+' → '+record.to_name;
     return {record,primary:english?original:`${from?.zh||record.from_name} → ${to?.zh||record.to_name}`,
      english:`${record.from_name} → ${record.to_name}`,source:historicalQuoteSource(record.source_url),
      searchNames:[from?.zh,to?.zh,from?.name,to?.name,record.from_name,record.to_name,
       historyShipAliases[record.from],historyShipAliases[record.to]].map(normalizeSearch)};
    });
   filters.hidden=false;
   render();
  }catch{
   status.textContent=t("历史报价暂不可读取。","Historical quotes could not be loaded.");
   retry.hidden=false;
  }finally{loading=false;}
 }

 details.ontoggle=()=>{if(details.open)return quotes?render():load();};
 search.oninput=render;
 type.onchange=render;
 retry.onclick=load;
 return render;
}

export function installFleetPlanner(catalog,inventoryControl,initialQuery=location.search,{requestPlan=fetchFleetPlan,requestEvidence=fetchFleetEvidence,requestHistory=()=>fetchFleetEvidence({summary:false}),getCustomQuotes=()=>[]}={}){
 const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href='/fleet-planner.css';document.head.append(stylesheet);
 const host=document.querySelector('#planner');if(!host)return;
 const english=document.documentElement.lang==='en';
 const t=(zh,en)=>english?en:zh;
 const observedTime=new Intl.DateTimeFormat(english?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
 const legacy=host.querySelector('.planner-layout');if(legacy)legacy.hidden=true;
 const groupChoices=new Map(),appliedPlans=new Map(),exportChoices=new Map(),visiblePlans=new Map(),swapReviews=new Map();
 let selectedStrategy=null,selectedPlanSlot=null,swapObserver,swapQueue=Promise.resolve();
 const resetResultChoices=()=>{groupChoices.clear();appliedPlans.clear();exportChoices.clear();visiblePlans.clear();swapReviews.clear();swapObserver?.disconnect();selectedStrategy=null;selectedPlanSlot=null;};
 const shipMap=new Map(catalog.ships.map(s=>[String(s.id),s]));const ship=id=>{
  const model=shipMap.get(String(id));
  return (english?model?.name:model?.zh||model?.name)||t('未匹配型号','Unmatched ship');
 };
 const equivalentShips=new Map();
 for(const model of catalog.ships){
  if(!(model.msrp>0&&model.msrp<1000))continue;
  const price=Math.round(model.msrp*100),group=equivalentShips.get(price)||[];
  group.push(model.id);
  equivalentShips.set(price,group);
 }
 const defaultHistory=fleetHistoryRange();
 const params=new URLSearchParams(initialQuery),starter=shipMap.get(params.get('from'))||catalog.ships.find(s=>s.name==='Avenger Titan')||catalog.ships[0],target=shipMap.get(params.get('to'))||catalog.ships.find(s=>s.name===params.get('target'))||catalog.ships.find(s=>s.name==='C1 Spirit')||catalog.ships.at(-1);
 const excluded=readExcludedUpgrades();
 const planningInput=(overrides={})=>excludeFleetUpgrades({...input,offers:[...input.offers,...userPlannerQuotes(catalog,getCustomQuotes())],...overrides},excluded);
 const conditionsNotice=t('按所选日期参考历史报价。WB 需新资金，库存与自定义 WB / CCU 不受日期限制。','The date range applies to past quotes. Warbond purchases require new funds. Inventory and custom entries are available regardless of date.');
 const customUpgradeMarkup=`<details class="fleet-custom-upgrade" id="fleet-custom-wb" hidden>
  <summary>${t("添加自定义 WB / CCU","Add custom WB / CCU")}</summary>
  <form class="fleet-custom-upgrade-fields" id="fleet-user-form">
   <label>${t("起点船","Starting ships")}<select id="fleet-user-from"></select></label>
   <label>${t("目标船","Target ship")}<select id="fleet-user-to"></select></label>
   <label>${t("类型","Type")}<select id="fleet-user-type"><option value="WB">WB</option><option value="CCU">${t("普通 CCU","Standard CCU")}</option></select></label>
   <label id="fleet-user-price-field">${t("已付成本 / USD","Amount paid / USD")}<input id="fleet-user-price" type="number" min="0" step="0.01" placeholder="${t("填写 WB 成本","Enter the WB cost")}" required></label>
   <p id="fleet-user-estimate" class="muted" aria-live="polite" hidden></p>
   <button type="submit" id="fleet-save-user-wb">${t("保存并加入规划","Save and include in plan")}</button>
  </form>
  <p id="fleet-user-status" role="status"></p>
 </details>`;
 let savedCustomReview=reviewUserWB(catalog),editingUnresolvedIndex=null,editingUnresolvedRow=null;
 let input={starts:[{id:'S1',ship:String(starter.id),quantity:1,unitCost:null,retained:0,consumed:0,insurance:'LTI',preference:'normal'}],targets:[{id:'T1',ship:String(target.id),quantity:1,priority:1}],inventory:[],offers:savedCustomReview.valid,allowedStandard:[],constraints:{inventoryMode:'all',includeMarket:false,allowWaiting:true,maxSteps:30,budget:null,autoStandard:false,...defaultHistory}},result=null,resultInput=null,inventoryBaseline=null,inventoryRequest=null,inventoryTimer,selectedScenario='current',sequence=1,calculationVersion=0;
 const panel=document.createElement('div');panel.className='fleet-planner';panel.dataset.noTranslate='';panel.innerHTML=`<div class="fleet-intro"><div><h2>${t("舰队联合升级规划","Fleet Upgrade Planner")}</h2><p>${t("累计成本与新增支出同时比较，按实际数量分配起点船和升级包。","Compare total cost and new spending across the fleet. Ships and upgrades are allocated by available quantity.")}</p></div><span class="badge">${t("USD · 税前原价","USD · Before tax")}</span></div><div class="fleet-input-grid"><div class="fleet-ship-groups"><section class="panel fleet-start-panel"><div class="section-heading"><h3>${t("起点船","Starting ships")}</h3><button type="button" id="fleet-add-start">${t("添加起点","Add starting ship")}</button></div><div id="fleet-starts"></div></section><section class="panel fleet-target-panel"><div class="section-heading"><h3>${t("目标舰队","Target fleet")}</h3><button type="button" id="fleet-add-target">${t("添加目标","Add target")}</button></div><div id="fleet-targets"></div><div id="fleet-price-notices" aria-live="polite"></div></section></div><section class="panel"><div class="section-heading"><h3>${t("规划方式","Planning mode")}</h3><button type="button" id="fleet-copy-inventory">${t("刷新已同步资产","Refresh synced inventory")}</button></div><div class="fleet-inventory-modes" role="group" aria-label="${t("规划方式","Planning mode")}"><button type="button" id="fleet-mode-selected" data-inventory-mode="selected" aria-pressed="false">${t("使用指定库存","Use selected upgrades")}</button><button type="button" id="fleet-mode-all" data-inventory-mode="all" aria-pressed="true">${t("试用全部库存＋另外补齐","Use inventory and fill gaps")}</button><button type="button" id="fleet-mode-custom" data-inventory-mode="custom" aria-pressed="false">${t("使用自定义","Use custom upgrades")}</button><button type="button" id="fleet-mode-reference" data-inventory-mode="reference" aria-pressed="false">${t("无库存参考估算","Estimate without inventory")}</button></div><p id="fleet-mode-note" class="muted" aria-live="polite"></p><div class="fleet-stock-chooser" id="fleet-stock-chooser" hidden><label>${t("从库存选择","Select an upgrade from inventory")}<select id="fleet-stock-picker"></select></label><button id="fleet-add-stock" type="button">${t("添加","Add")}</button></div><div id="fleet-history-window" class="fleet-history-window"><strong>${t("历年 WBCCU 数据 · 2025 年起","Historical WB / CCU quotes · Since 2025")}</strong><div class="field-row"><label>${t("起始日期","Start date")}<input id="fleet-history-start" type="date" value="${defaultHistory.historyStart}"></label><label>${t("结束日期","End date")}<input id="fleet-history-end" type="date" value="${defaultHistory.historyEnd}"></label></div><p id="fleet-history-notice">${conditionsNotice}</p>${historicalQuotesMarkup(t)}</div><div id="fleet-edges"></div><div id="fleet-custom-list"></div><details id="fleet-unresolved-custom" hidden></details><details id="fleet-exclusions"><summary>${t("排除自定义","Exclude upgrades")}</summary><p>${t("选择本次规划要排除的库存、回购或自定义 WB / CCU。可以随时恢复。","Choose inventory upgrades, buybacks, or custom entries to leave out of planning. Clear a checkbox to include the upgrade again.")}</p><div class="fleet-exclusion-list" id="fleet-exclusion-list"></div></details>${customUpgradeMarkup}</section></div><div class="fleet-run"><button class="primary" id="fleet-calculate">${t("联合计算全部目标","Calculate all targets")}</button><button id="fleet-export-json" disabled>${t("导出快照","Export plan")}</button><span id="fleet-error" role="status"></span></div><p id="fleet-restriction" role="status" hidden></p><section id="fleet-results" aria-live="polite"></section><details class="panel" id="fleet-evidence-details"><summary>${t("官方销售详情与核实范围","Official sales evidence")}</summary><div id="fleet-official-evidence">${t("展开后读取来源记录。","Expand to load sources.")}</div></details>`;host.prepend(panel);
 const q=s=>panel.querySelector(s),options=id=>catalog.ships.filter(s=>s.msrp>0).map(s=>`<option value="${esc(s.id)}" ${String(s.id)===String(id)?'selected':''}>${esc(english||!s.zh||s.zh===s.name?s.name:s.zh+" / "+s.name)} · $${s.msrp}</option>`).join('');
 const renderHistoryQuotes=installHistoricalQuotes(q,shipMap,()=>input.constraints,requestHistory,english);
 const standardDifference=({from,to})=>usd.format(shipMap.get(to).msrp-shipMap.get(from).msrp);
 const humanText=value=>{const labels={};for(const start of input.starts){labels['起点成本:'+start.id]='起点成本（'+ship(start.ship)+'）';labels['前置起点:'+start.id]='前置起点成本（'+ship(start.ship)+'）';}const rows=[...input.inventory,...(input.buybacks||[]),...input.offers,...input.allowedStandard,...(result?.scenarios||[]).flatMap(sc=>sc.solutions.flatMap(s=>s.routes.flatMap(r=>r.edges)))];for(const edge of rows)labels['费用:'+edge.id]='升级成本（'+ship(edge.from)+' → '+ship(edge.to)+'）';for(const sc of result?.scenarios||[])sc.solutions.forEach((s,i)=>labels[s.id]='方案 '+(i+1));return plannerDisplayText(value,labels);};
 const money=value=>{
  if(!english)return humanText(baseMoney(value));
  const pending=Object.values(value.variables).reduce((count,quantity)=>count+quantity,0);
  if(!pending)return usd.format(value.cents/100);
  return (value.cents?usd.format(value.cents/100)+' + ':'')+(pending===1?'1 unconfirmed amount':pending+' unconfirmed amounts');
 };
 const customPanel=q('#fleet-custom-wb'),customForm=q('#fleet-user-form');
 const customFrom=q('#fleet-user-from'),customTo=q('#fleet-user-to'),customType=q('#fleet-user-type'),customPrice=q('#fleet-user-price');
 const customEstimate=q('#fleet-user-estimate'),customStatus=q('#fleet-user-status'),customSubmit=q('#fleet-save-user-wb');
 let customReady=false,refreshCustomSearch=()=>{};
 const eligibleCustomShip=model=>customUpgradeCandidate(model,{type:customType.value});
 function customPair(fromId,toId){
  const from=shipMap.get(String(fromId)),to=shipMap.get(String(toId));
  return from&&to&&eligibleCustomShip(from)&&eligibleCustomShip(to)&&to.msrp>from.msrp
   ?{from:String(from.id),to:String(to.id)}:null;
 }
 function initializeCustomFields(){
  if(customReady)return;
  customReady=true;
  customFrom.innerHTML=options(input.starts[0]?.ship);
  customTo.innerHTML=options(input.targets[0]?.ship);
  refreshCustomSearch=installCCUSearch(catalog,['fleet-user-from','fleet-user-to'],{
   filterShip:(model,id)=>customUpgradeCandidate(model,{type:customType.value,
    side:id==='fleet-user-from'?'from':'to',from:shipMap.get(customFrom.value),to:shipMap.get(customTo.value)}),
  });
  updateCustomFields();
 }
 customPanel.ontoggle=()=>{if(customPanel.open)initializeCustomFields();};
 function standardPair(fromId,toId){
  const from=shipMap.get(fromId),to=shipMap.get(toId);
  return from?.msrp>0&&to?.msrp>from.msrp&&to.msrp<1000&&from.upgradeable!==false&&to.upgradeable!==false
   ?{from:fromId,to:toId}:null;
 }
 function updateCustomFields(){
  const ordinary=customType.value==='CCU';
  q('#fleet-user-price-field').hidden=ordinary;
  customPrice.required=!ordinary;
  customPrice.disabled=ordinary;
  customSubmit.textContent=ordinary?t("授权该步骤","Approve this step"):t("保存并加入规划","Save and include in plan");
  customEstimate.hidden=false;
  const pair=customPair(customFrom.value,customTo.value),from=shipMap.get(customFrom.value),to=shipMap.get(customTo.value);
  const amount=readNumber(customPrice.value);
  const difference=pair?Math.round((shipMap.get(pair.to).msrp-from.msrp)*100)/100:null;
  const priceValid=ordinary||Number.isFinite(amount)&&amount>=0&&amount<=difference;
  const customCount=input.offers.filter(row=>row.kind==='user').length;
  const full=!ordinary&&(customCount>=100||editingUnresolvedIndex===null&&customCount+savedCustomReview.unresolved.length>=100);
  customSubmit.disabled=!pair||!priceValid||full;
  if(full){
   customEstimate.textContent=t('本机已有 100 条自定义记录，请先修正待核记录。','This device already has 100 custom entries. Correct an unresolved entry first.');
  }else if(!pair){
   customEstimate.textContent=!from&&to&&eligibleCustomShip(to)
    ?t('请选择目录价低于目标船（'+usd.format(to.msrp)+'）的起点船。','Choose a starting ship with a catalog price below the target ('+usd.format(to.msrp)+').')
    :from&&eligibleCustomShip(from)
    ?t('请选择目录价高于起点船（'+usd.format(from.msrp)+'）的目标船。','Choose a target with a catalog price above the starting ship ('+usd.format(from.msrp)+').')
    :t('请选择价格已确认且支持本类升级的起点船。','Choose an eligible starting ship with a known catalog price.');
  }else if(ordinary){
   customEstimate.textContent=t('目录差额估算 ','Estimated catalog difference ')+standardDifference(pair)+t('，购买前请核实在售状态。','. Check availability before buying.');
  }else if(!priceValid){
   customEstimate.textContent=amount===null?t('请填写 WB 已付成本，普通升级差额为 ','Enter the paid Warbond cost. The standard upgrade difference is ')+usd.format(difference)+t('。','.')
    :t('WB 已付成本须在 $0.00 至 '+usd.format(difference)+' 之间。','The paid Warbond cost must be between $0.00 and '+usd.format(difference)+'.');
  }else{
   customEstimate.textContent=t('普通升级差额为 '+usd.format(difference)+'，WB 已付成本 '+usd.format(amount)+' 计入累计成本。','The standard upgrade difference is '+usd.format(difference)+'. The paid Warbond cost of '+usd.format(amount)+' counts toward total cost.');
  }
 }
 customForm.onchange=event=>{
  customStatus.textContent='';
  if([customFrom,customTo,customType].includes(event?.target)){
   refreshCustomSearch();
  }
  updateCustomFields();
 };
 customPrice.oninput=()=>{customStatus.textContent='';updateCustomFields();};
 function persistUserWB(options={}){
  try{saveUserWB(catalog,input.offers,undefined,options);savedCustomReview=reviewUserWB(catalog);return true;}catch{return false;}
 }
 const pricingLabel=type=>type==='WB'?'WB':type==='CCU'?t('普通 CCU','Standard CCU'):t('类型待核','Type unconfirmed');
 const edgeType=e=>{
  const type=pricingLabel(historyPricingType(e));
  if(e.customOwned||e.kind==='user')return t('自定义 ','Custom ')+type;
  if(e.kind==='owned')return t('已拥有 ','Owned ')+type;
  if(e.kind==='buyback')return t('回购 ','Buyback ')+type;
  if(e.recentSale)return t('近期实查 ','Observed ')+type;
  if(e.kind==='history')return english?'Historical '+type:historyPricingType(e)?historyOfferLabel(e):'历史升级 · 类型待核';
  if(e.directoryEstimate)return (e.planningEstimate?t('普通 CCU','Standard CCU'):t('已授权普通 CCU','Allowed standard CCU'))+t(' · 目录差额估算',' · Catalog price difference');
  if(e.kind==='standard')return t('已授权普通 CCU','Allowed standard CCU');
  return ((english?{scheduled:'Announced offer',official:'RSI quote',market:'Market offer',gap:'Unpriced upgrade'}:kindNames)[e.kind]||t('升级','Upgrade'))+' · '+type;
 };
 const edgeDates=edge=>{
  const observed=new Date(edge.checked_at);
  return edge.recentSale&&Number.isFinite(observed.getTime())
   ?esc(t('核验时间 ','Checked ')+observedTime.format(observed)+t(' 北京时间',' CST'))
   :plannerEdgeDateMarkup(edge,result?.historyDates,english);
 };
 const invalidate=()=>{calculationVersion++;resetResultChoices();result=null;resultInput=null;inventoryBaseline=null;inventoryRequest=null;q('#fleet-error').textContent='';q('#fleet-export-json').disabled=true;q('#fleet-results').innerHTML='';updateRestrictions();};
 function updateRestrictions(){
  const restricted=[...input.starts,...input.targets].filter(x=>shipMap.get(String(x.ship))?.msrp>=1000);
  let message=restricted.length?[...new Set(restricted.map(x=>ship(x.ship)))].join(english?', ':'、')+t('：仅限限时抢购，不支持 CCU 叠船（目录原价达到或超过 $1,000）。',' — Models priced at $1,000 or more do not support CCU upgrades.'):'';
  if(!message&&input.constraints.inventoryMode==='selected'){
   try{buildFleetPlannerInput(planningInput());}catch(error){message=t(error.message,'Select available upgrades to use for this plan.');}
  }
  q('#fleet-restriction').hidden=!message;
  q('#fleet-restriction').textContent=message;
  q('#fleet-calculate').disabled=!!message;
 }
 function drawPriceNotices(){
  const selections=new Set([...input.starts,...input.targets].map(row=>String(row.ship)));
  const english=document.documentElement.lang==='en';
  q('#fleet-price-notices').innerHTML=[...selections].map(id=>{
   const model=shipMap.get(id);
   return shipPriceChangeNotice(model?.price_change,english,english?(model?.name||model?.zh):(model?.zh||model?.name));
  }).join('');
 }
 function draw(){
  input.starts=applyStartingInventoryCosts(input.starts,inventoryControl.getFleetInput().fleet||[]);
  drawPriceNotices();
  q('#fleet-starts').innerHTML=input.starts.map((s,i)=>`<div class="fleet-start-row" data-start="${i}"><label class="start-ship">${t("起点船","Starting ship")} ${i+1}<select data-field="ship" id="fleet-start-${i}">${options(s.ship)}</select></label><label class="start-cost">${t("成本 / USD","Cost / USD")} <input data-field="unitCost" type="number" min="0" step="0.01" value="${blank(s.unitCost)}" placeholder="${s.estimateBase?shipMap.get(s.ship)?.msrp??'':t("选填","Optional")}" title="${s.estimateBase?t("未填写时按目录价估算","Leave blank to use the catalog price"):t("可选填实际累计成本","Enter the amount you have paid")}" ${s.prefix?'disabled':''}></label><label>${t("保险","Insurance")}<input data-field="insurance" value="${esc(s.insurance||'LTI')}"></label><label class="start-preference">${t("使用条件","Usage preference")}<select data-field="preference"><option value="normal">${t("正常使用","Use normally")}</option><option value="preferred" ${s.preference==='preferred'?'selected':''}>${t("优先使用这艘船","Prefer this ship")}</option><option value="last" ${s.preference==='last'?'selected':''}>${t("仅作最后备选","Use as last resort")}</option></select></label><button data-remove-start="${i}" aria-label="${t("移除起点","Remove starting ship")} ${i+1}">${t("移除","Remove")}</button></div>`).join('');
  q('#fleet-targets').innerHTML=input.targets.map((target,i)=>`<div class="fleet-target-row" data-target="${i}"><label>${t("目标","Target")} ${i+1}<select data-field="ship" id="fleet-target-${i}">${options(target.ship)}</select></label><label>${t("数量","Quantity")}<input data-field="quantity" type="number" min="1" max="24" value="${target.quantity}"></label><label>${t("完成顺序","Priority")}<input data-field="priority" type="number" min="0" value="${target.priority??1}"></label><button data-remove-target="${i}" aria-label="${t("移除目标","Remove target")} ${i+1}">${t("移除","Remove")}</button></div>`).join('');
  const rows=[...(input.inventory||[]).map(x=>({...x,kind:'owned'})),...(input.buybacks||[]).map(x=>({...x,kind:'buyback'})),...(input.offers||[]),...(input.allowedStandard||[]).map(x=>({...x,kind:'standard'}))];
  const mode=input.constraints.inventoryMode;
  const required=mode==='selected'?(input.constraints.requiredEdges||{}):{};
  const enabled=planningInput();
  const visible=rows.map((row,index)=>({...row,index})).filter(row=>mode==='selected'&&row.kind==='owned'&&Object.hasOwn(required,row.id));
  const selectable=rows.filter(row=>{
   const from=shipMap.get(String(row.from))?.msrp,to=shipMap.get(String(row.to))?.msrp;
   return row.kind==='owned'&&!excluded.has(String(row.id))&&remainingStock(row)>0&&!Object.hasOwn(required,row.id)&&from>0&&to>from&&to<1000;
  });
  q('#fleet-stock-picker').innerHTML='<option value="">'+t("选择想使用的库存升级包","Choose an owned upgrade")+'</option>'+selectable.map(row=>`<option value="${esc(row.id)}">${esc(ship(row.from))} $${shipMap.get(String(row.from)).msrp} → ${esc(ship(row.to))} $${shipMap.get(String(row.to)).msrp} · ${t('可用','Available')} ${remainingStock(row)}</option>`).join('');
  q('#fleet-add-stock').disabled=!selectable.length;
  const missing=mode==='selected'?Object.keys(required).filter(id=>!rows.some(row=>row.kind==='owned'&&String(row.id)===id)):[];
  const rendered=visible.map(row=>{
   const available=remainingStock(row);
   return `<div class="fleet-edge-row compact-edge" data-edge="${row.index}"><div class="fleet-edge-direction"><strong>${esc(ship(row.from))} <small>$${shipMap.get(String(row.from))?.msrp}</small> <span>→</span> ${esc(ship(row.to))} <small>$${shipMap.get(String(row.to))?.msrp}</small></strong><small>${available?t("库存升级包","Inventory upgrade"):t("库存当前不可用","Upgrade unavailable")}${row.price==null?'':' · '+money({cents:Math.round(row.price*100),variables:{}})}</small></div><label>${t("数量","Quantity")}<input data-field="requiredQuantity" type="number" min="1" max="${available}" value="${blank(required[row.id])}" ${available?'':'disabled'}></label><button type="button" data-remove-edge="${row.index}">${t('移除','Remove')}</button></div>`;
  }).join('');
  const missingRows=missing.map(id=>`<div class="fleet-edge-row compact-edge user-edge"><p>${t('已选条目未在本次同步库存中找到。','A selected upgrade is missing from the synced inventory.')}</p><button type="button" data-remove-missing-stock="${esc(id)}">${t("移除","Remove")}</button></div>`).join('');
  q('#fleet-edges').innerHTML=rendered+missingRows||`<p class="empty">${mode==='selected'?t("尚未指定库存升级包或添加自定义 WB","Choose an upgrade from inventory."):t("尚无自定义 WB","No custom WB entries yet.")}</p>`;
  q('#fleet-stock-chooser').hidden=mode!=='selected';
  q('#fleet-edges').hidden=mode!=='selected';
  q('#fleet-custom-list').hidden=mode==='reference';
  q('#fleet-exclusions').hidden=mode==='reference';
  const customRows=rows.map((row,index)=>({...row,index})).filter(row=>row.kind==='user'||row.kind==='standard');
  const customList=(type,label)=>{
   const group=customRows.filter(row=>(row.kind==='standard'?'CCU':row.type)===type);
   if(!group.length)return '';
   return '<section class="fleet-custom-list-group"><h4>'+label+'</h4>'+group.map(row=>{
    const disabled=excluded.has(String(row.id));
    const note=disabled?t("已排除","Excluded"):row.kind==='standard'?t("目录差额估算","Estimated catalog difference"):t("已拥有","Owned");
    const price=row.kind==='standard'?standardDifference(row):usd.format(row.price);
    const removal=row.kind==='standard'?'data-remove-standard="'+esc(row.id)+'"':'data-remove-edge="'+row.index+'"';
    return '<div class="fleet-edge-row compact-edge user-edge"><div class="fleet-edge-direction"><strong>'+esc(ship(row.from))+' → '+esc(ship(row.to))+'</strong><small>'+note+' · '+esc(price)+'</small></div><button type="button" '+removal+'>'+(row.kind==='standard'?t("取消授权","Remove approval"):t("删除自定义","Delete custom entry"))+'</button></div>';
   }).join('')+'</section>';
  };
  q('#fleet-custom-list').innerHTML=customList('WB',t("自定义 WB","Custom WB"))+customList('CCU',t("普通 CCU","Standard CCU"));
  const unresolved=savedCustomReview.unresolved;
  q('#fleet-unresolved-custom').hidden=!unresolved.length||mode==='reference';
  q('#fleet-unresolved-custom').innerHTML=unresolved.length?'<summary>'+t('旧自定义记录待修正','Saved custom entries need attention')+' ('+unresolved.length+')</summary><p>'+t('这些记录保留在本机，修正前暂不参与规划。','These entries remain saved on this device. Correct them to use them in planning.')+'</p>'+unresolved.map(issue=>{
   const row=issue.row||{},name=id=>shipMap.has(String(id))?ship(id):t('未匹配型号','Unmatched ship')+' '+String(id??'');
   return '<div class="fleet-edge-row compact-edge user-edge"><div class="fleet-edge-direction"><strong>'+esc(name(row.from))+' → '+esc(name(row.to))+'</strong><small>'+esc(t(issue.reason,'The saved models or amount do not match the current catalog.'))+'</small></div><button type="button" data-repair-user-wb="'+issue.index+'">'+t('重新填写','Correct entry')+'</button></div>';
  }).join(''):'';
  const excludedRows=[...rows.filter(row=>row.kind!=='owned'||remainingStock(row)>0),...userPlannerQuotes(catalog,getCustomQuotes())];
  q('#fleet-exclusion-list').innerHTML=excludedRows.length?excludedRows.map(row=>{
   const id=String(row.id),label=row.kind==='owned'?t("库存","Inventory"):row.kind==='buyback'?t("回购","Buyback"):t("自定义","Custom");
   return '<label><input type="checkbox" data-exclude-upgrade="'+esc(id)+'"'+(excluded.has(id)?' checked':'')+(Object.hasOwn(required,id)?' disabled title="请先移除指定库存中的此条目"':'')+'> <span>'+esc(ship(row.from))+' → '+esc(ship(row.to))+' · '+label+' '+(row.type==='WB'?'WB':'CCU')+'</span></label>';
  }).join('') :'<p>'+t('没有可排除的升级包。','No upgrades available to exclude.')+'</p>';
  const excludeCount=excludedRows.filter(row=>excluded.has(String(row.id))).length;
  q('#fleet-exclusions summary').textContent=t('排除自定义','Exclude upgrades')+(excludeCount?' ('+excludeCount+')':'');
  q('#fleet-copy-inventory').hidden=['custom','reference'].includes(mode);
  customPanel.hidden=mode==='reference';
  for(const key of Object.keys(inventoryModes))q('#fleet-mode-'+key).setAttribute?.('aria-pressed',String(key===mode));
  const ownedCount=enabled.inventory.reduce((sum,row)=>sum+remainingStock(row),0);
  const quoteCount=enabled.offers.filter(row=>row.id.startsWith('user-quote-')).length;
  const emptyNote=!enabled.allowedStandard.length&&!enabled.offers.length&&(mode==='all'?ownedCount===0&&!enabled.buybacks.some(row=>remainingStock(row)>0):mode==='custom');
  const englishModes={selected:'Plans must use the selected upgrades. Missing steps can be estimated separately.',all:'Targets share the same inventory. Missing steps can use historical Warbond quotes, custom entries, or catalog price differences.',custom:'Plan with your custom upgrades and approved standard CCUs.',reference:'Estimate using historical quotes and catalog price differences without inventory.'};
  q('#fleet-mode-note').textContent=(english?englishModes[mode]:inventoryModes[mode])+
   (mode==='all'?t(' 当前有 '+ownedCount+' 件可用库存升级包。',' '+ownedCount+' inventory upgrades available.'):'')+
   (mode!=='reference'&&quoteCount?t(' 已带入「我的 WB / CCU 报价」中的 '+quoteCount+' 条报价。',' '+quoteCount+' personal quotes included.'):'')+
   (emptyNote?t("也可按历史报价或目录差额规划参考路线。","You can also estimate a route using historical prices and catalog differences."):'');
  updateRestrictions();
  q('#fleet-history-window').hidden=false;q('#fleet-history-start').value=input.constraints?.historyStart||defaultHistory.historyStart;q('#fleet-history-end').value=input.constraints?.historyEnd||defaultHistory.historyEnd;panel._edgeRows=rows;
  installCCUSearch(catalog,[...input.starts.map((_,i)=>'fleet-start-'+i),...input.targets.map((_,i)=>'fleet-target-'+i)]);
 }
 function captureEdges(rows){input.inventory=rows.filter(r=>r.kind==='owned');input.buybacks=rows.filter(r=>r.kind==='buyback');input.allowedStandard=rows.filter(r=>r.kind==='standard').map(r=>({...r,authorized:true,userConfirmed:r.availableNow===true,type:'CCU'}));input.offers=rows.filter(r=>!['owned','buyback','standard'].includes(r.kind));persistUserWB();}
 panel.onchange=event=>{
  const control=event.target,field=control.dataset.field;
  if(control.dataset.excludeUpgrade!==undefined){
   const id=control.dataset.excludeUpgrade;
   if(control.checked)excluded.add(id);else excluded.delete(id);
   try{localStorage.setItem(exclusionKey,JSON.stringify([...excluded]));}catch{}
   invalidate();
   draw();
   for(const field of q('#fleet-exclusion-list').querySelectorAll('input'))if(field.dataset.excludeUpgrade===id){field.focus({preventScroll:true});break;}
   return;
  }
  if(['fleet-history-start','fleet-history-end'].includes(control.id)){
   input.constraints={...input.constraints,historyStart:q('#fleet-history-start').value||defaultHistory.historyStart,historyEnd:q('#fleet-history-end').value||defaultHistory.historyEnd};
   q('#fleet-history-start').value=input.constraints.historyStart;
   q('#fleet-history-end').value=input.constraints.historyEnd;
   invalidate();
   renderHistoryQuotes();
   return;
  }
  if(!field)return;
  const value=control.type==='checkbox'?control.checked:control.type==='number'?readNumber(control.value):control.value;
  const start=control.closest('[data-start]'),target=control.closest('[data-target]'),edge=control.closest('[data-edge]');
  let refresh=false;
  if(start){
   const item=input.starts[+start.dataset.start];
   item[field]=value;
   if(field==='ship'){
    item.ownedPledgeId=null;
    item.manualCost=false;
    item.manualInsurance=false;
    item.unitCost=null;
    item.insurance='LTI';
    item.quantity=1;
    item.retained=item.consumed=0;
    refresh=true;
   }else if(field==='unitCost'){
    item.manualCost=value!==null;
    item.estimateBase=false;
    refresh=value===null;
   }else if(field==='insurance')item.manualInsurance=true;
  }else if(target){
   input.targets[+target.dataset.target][field]=value;
   if(field==='ship')drawPriceNotices();
  }
  else if(edge){
   const row=panel._edgeRows[+edge.dataset.edge];
   if(field==='requiredQuantity'){
    if(row.kind!=='owned')return;
    input.constraints.requiredEdges={...input.constraints.requiredEdges,[row.id]:value};
   }
   else row[field]=value;
   if(field==='availableNow')row.userConfirmed=value;
   captureEdges(panel._edgeRows);
   refresh=field==='kind';
  }
  invalidate();
  if(refresh)draw();
 };
 panel.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  const {inventoryMode,removeStart,removeTarget,removeEdge,removeMissingStock,removeStandard,repairUserWb}=button.dataset;
  if(repairUserWb!==undefined){
   const issue=savedCustomReview.unresolved.find(row=>row.index===Number(repairUserWb));if(!issue)return;
   initializeCustomFields();customPanel.open=true;editingUnresolvedIndex=issue.index;editingUnresolvedRow=issue.row;
   customType.value='WB';customFrom.value='';customTo.value='';refreshCustomSearch();
   customFrom.value=String(issue.row?.from??'');refreshCustomSearch();
   customTo.value=String(issue.row?.to??'');refreshCustomSearch();
   customPrice.value=Number.isFinite(Number(issue.row?.price))?issue.row.price:'';
   updateCustomFields();
   customStatus.textContent=t('正在修正原记录，保存有效升级后替换该条。','Correct this saved entry. A valid save will replace the original entry.');
   return;
  }
  if(Object.hasOwn(inventoryModes,inventoryMode)&&inventoryMode!==input.constraints.inventoryMode){
   input.constraints.inventoryMode=inventoryMode;
   if(inventoryMode==='custom')customPanel.open=true;
  }else if(removeStart!==undefined)input.starts.splice(+removeStart,1);
  else if(removeTarget!==undefined)input.targets.splice(+removeTarget,1);
  else if(removeMissingStock!==undefined)delete input.constraints.requiredEdges?.[removeMissingStock];
  else if(removeStandard!==undefined)input.allowedStandard=input.allowedStandard.filter(row=>row.id!==removeStandard);
  else if(removeEdge!==undefined){
   const rows=panel._edgeRows,row=rows[+removeEdge];
   if(row.kind==='owned')delete input.constraints.requiredEdges?.[row.id];
   else{rows.splice(+removeEdge,1);captureEdges(rows);}
  }else return;
  invalidate();
  draw();
 });
 q('#fleet-add-start').onclick=()=>{input.starts.push({id:'S'+(++sequence)+'-'+Date.now(),ship:String(starter.id),quantity:1,unitCost:null,retained:0,consumed:0,insurance:'LTI'});invalidate();draw();};
 q('#fleet-add-target').onclick=()=>{input.targets.push({id:'T'+(++sequence),ship:String(target.id),quantity:1,priority:input.targets.length+1});invalidate();draw();};
 q('#fleet-add-stock').onclick=()=>{const id=q('#fleet-stock-picker').value;if(!id||input.constraints.inventoryMode!=='selected')return;input.constraints.requiredEdges={...input.constraints.requiredEdges,[id]:1};invalidate();draw();};
 customForm.onsubmit=event=>{
  event.preventDefault();
  const from=customFrom.value,to=customTo.value;
  try{
   if(customType.value==='CCU'){
    if(!standardPair(from,to))throw Error(t("请选择原价递增、支持升级的准确起点和终点。","Select eligible starting and target ships with increasing MSRP."));
    const id='authorized-standard-'+from+'-'+to;
    if(input.allowedStandard.some(row=>row.id===id))throw Error(t("这个方向已经授权。","This upgrade is already approved."));
    input.allowedStandard.push({id,from,to,authorized:true,quantity:24});
    customStatus.textContent=t("已允许该步骤，金额仍按目录差额估算。","Upgrade approved. The cost uses the catalog price difference.");
   }else{
    const original=editingUnresolvedRow;
    const id=typeof original?.id==='string'&&!input.offers.some(row=>row.id===original.id)?original.id:undefined;
    const entry=userWB(catalog,{id,from,to,price:readNumber(customPrice.value)});
    if(input.offers.filter(row=>row.kind==='user').length>=100)throw Error(t("最多保存 100 条自定义 WB","You can save up to 100 custom Warbond upgrades."));
    if(editingUnresolvedIndex===null&&input.offers.filter(row=>row.kind==='user').length+savedCustomReview.unresolved.length>=100)throw Error(t('本机已有 100 条自定义记录，请先修正待核记录。','This device already has 100 custom entries. Correct an unresolved entry first.'));
    input.offers.push(entry);
    customStatus.textContent=persistUserWB({replacedUnresolvedIndex:editingUnresolvedIndex,replacedUnresolvedRow:editingUnresolvedRow})?t("已保存在本机，规划时会试用该步骤。","Saved on this device and available to the planner."):t("浏览器无法保存，本次页面内仍可试用。","The browser could not save this entry. It is available until you close this page.");
   }
   editingUnresolvedIndex=null;editingUnresolvedRow=null;
   invalidate();
   draw();
  }catch(error){
   customStatus.textContent=t(error.message,'Check the ship models and amount before saving.');
  }
 };
 // unitCost arrives when the market overview's price draft values the start ship differently from the catalog.
 window.addEventListener('dsa-ccu-pair',event=>{const {from,to,unitCost}=event.detail||{};if(!shipMap.has(String(from))||!shipMap.has(String(to)))return;const cost=Number.isFinite(unitCost)&&unitCost>=0?unitCost:null;input.starts=[{id:'S1',ship:String(from),quantity:1,unitCost:cost,...(cost==null?{}:{manualCost:true}),retained:0,consumed:0,insurance:'LTI'}];input.targets=[{id:'T1',ship:String(to),quantity:1,priority:1}];invalidate();draw();});
 window.addEventListener('dsa-select-start',event=>{
  const ship=event.detail;
  if(!ship||!shipMap.has(String(ship.ship)))return;
  input.starts=[{id:'S'+(++sequence),ownedPledgeId:ship.id,ship:String(ship.ship),quantity:1,unitCost:ship.price??null,insurance:ship.insurance||'LTI',retained:0,consumed:0}];
  invalidate();
  draw();
  q('#fleet-error').textContent=t("已采用所选机库船体。","Selected hangar ship added.");
 });
 function syncInventoryInput(){
  const data=inventoryControl.getFleetInput();
  input.hasSyncedInventory=!!(data.inventory?.length||data.fleet?.length||data.buybacks?.length);
  input.buybacks=(data.buybacks||[]).map((row,i)=>({...row,id:row.id||'BB'+(i+1),kind:'buyback'}));
  input.inventory=(data.inventory||[]).map((row,i)=>({...row,id:row.id||'INV'+(i+1),kind:'owned'}));
  input.starts=applyStartingInventoryCosts(input.starts,data.fleet||[]);
 }
 function refreshInventory(){
  const previous=resultInput?.constraints.inventoryMode?result:inventoryBaseline;
  syncInventoryInput();
  if(previous){
   let next;
   try{next=JSON.stringify(buildFleetPlannerInput(withCustomQuotes()));}catch{/* The existing selection warning explains why a new route cannot be calculated. */}
   if(next&&next===(inventoryRequest||JSON.stringify(resultInput)))return;
   if(next)return calculate(false,previous);
  }
  if(resultInput&&!resultInput.constraints.inventoryMode){draw();return;}
  invalidate();
  draw();
  q('#fleet-error').textContent=input.hasSyncedInventory?t("已带入同步库存与可用成本。","Synced inventory and known costs loaded."):t("当前没有已同步库存。","No synced inventory is available.");
 }
 function queueInventoryRefresh(){
  clearTimeout(inventoryTimer);
  inventoryTimer=setTimeout(()=>{inventoryTimer=undefined;refreshInventory();},150);
 }
 window.addEventListener('dsa-hangar-synced',queueInventoryRefresh);
 window.addEventListener('dsa-inventory-changed',queueInventoryRefresh);
 window.addEventListener('dsa-ccu-quotes-changed',()=>{invalidate();draw();});
 q('#fleet-copy-inventory').onclick=()=>{clearTimeout(inventoryTimer);inventoryTimer=undefined;return refreshInventory();};

 function renderResult(){
  const sc=result.scenarios.find(x=>x.scenario===selectedScenario),safeShip=ship;
  const reference=result.scenarios.find(s=>s.scenario==='estimate');
  const historicalReference=usesHistoricalQuotes(reference);
  const recommendations=boardRecommendations(result);
  const strategies=[
   ['total',t('累计成本最低','Lowest total cost'),'total'],
   ['additional',t('额外支出最低','Lowest new spending'),'additional'],
   ['immediate',t('近期 WB / CCU 规划','Recent WB / CCU plan'),'additional'],
   ['inventoryCash',t('库存优先','Inventory first'),'additional'],
  ];
  const scenarioLabel=(id)=>{
   if(!english)return id==='estimate'?fleetEstimateTitle(reference):scenarioNames[id];
   if(id==='estimate')return historicalReference?'Historical upgrade routes':fleetEstimateTitle(reference)==='普通 CCU 直升参考'?'Standard CCU price difference':'Estimated CCU price differences';
   return ({immediate:'Recent WB / CCU',current:'Available now',supplement:'Inventory and estimated upgrades','custom-supplement':'Custom upgrades and estimates',waiting:'Upcoming events',historical:'Historical or conditional quotes'})[id];
  };
  const entries=fleetRepresentativePlans(result).flatMap(({key,scenario,solution})=>{
   if(!solution)return [];
   const groups=planCostGroups(scenario.solutions,scenario.flightPriceComparison);
   const highlights=fleetPlanCostHighlights(scenario.solutions);
   const limited=!(scenario.comparison.knownPriceSearchComplete??scenario.searchComplete)||scenario.flightPriceComparison?.searchComplete===false||scenario.displayTruncated;
   const group=[...groups.primary,...groups.known,...groups.conditional].find(row=>row.plans.includes(solution));
   return [{scenario,group,highlights,limited,features:strategies.filter(([strategy])=>strategy===key),strategy:key}];
  });
  const rank=entry=>entry.features.length?strategies.indexOf(entry.features[0]):strategies.length;
  entries.sort((a,b)=>rank(a)-rank(b));
  visiblePlans.clear();
  entries.forEach((entry,index)=>{
   const slot=String(index+1),scenario=entry.scenario.scenario;
   const groupKey=entry.strategy+':'+scenario+':'+entry.group.key;
   const preferred=entry.features.find(([key])=>key===selectedStrategy)||entry.features[0];
   const preferredIndex=entry.group.plans.findIndex(plan=>plan.id===recommendations[preferred?.[0]]?.solutionId);
   const original=entry.group.plans[groupChoices.get(groupKey)??Math.max(0,preferredIndex)]||entry.group.plans[0];
   const modified=appliedPlans.get(groupKey),solution=modified?.solution||original;
   visiblePlans.set(slot,{...entry,slot,scenario,scenarioData:entry.scenario,groupKey,original,modified,solution});
  });
  if(!visiblePlans.has(selectedPlanSlot)){
   selectedPlanSlot=[...visiblePlans.values()].find(item=>item.features.some(([key])=>key===selectedStrategy))?.slot??
    [...visiblePlans.values()].find(item=>item.scenario===selectedScenario)?.slot??null;
  }
  for(const record of visiblePlans.values()){
   record.metric=record.strategy;
  }
  const active=visiblePlans.get(selectedPlanSlot);
  if(active){selectedStrategy=active.strategy;exportChoices.set(active.scenario,active.solution);}
  const navigation='<div class="fleet-strategy-bar" role="group" aria-label="'+t('方案定位','Jump to a strategy')+'">'+strategies.map(([key,label,metric])=>{
   const entry=[...visiblePlans.values()].find(plan=>plan.features.some(([feature])=>feature===key));
   const amount=entry?(key==='total'?t('累计成本 ','Total cost ')+money(entry.solution.total):
    key==='additional'?t('额外补齐 ','Additional spending ')+money(entry.solution.additional):
    t('额外补齐 ','Additional spending ')+money(entry.solution.additional)+' · '+t('累计成本 ','Total cost ')+money(entry.solution.total)):
    t('暂缺完整路线','No complete route');
   const explanation=key==='total'?t('包含起点、已用库存和额外补齐。','Includes starting ships, inventory used, and additional spending.'):
    key==='additional'?t('只计算接下来需要支付的金额。','Only the amount you still need to pay.'):
    key==='immediate'?t('优先库存与近期核验在售的普通 CCU，再考虑 WB。','Uses inventory and recently verified standard CCUs before Warbond.'):
    t('各目标共享库存，按可用数量分配后最低补齐。','Shares available inventory across every target, then fills gaps at the lowest cost.');
   const partial=entry&&!completeSolution(entry.solution);
   return `<button type="button" class="fleet-strategy-card" data-fleet-strategy="${key}" aria-pressed="${selectedStrategy===key}" title="${esc(explanation)}"${entry?'':' disabled'}><strong>${label}${partial?t(' · 部分目标',' · Partial targets'):''}</strong><span>${esc(amount)}</span><small>${partial?t('仅包含已闭合路线，其余目标仍待补齐。','Only completed routes are included; other targets still have gaps.'):explanation}</small></button>`;
  }).join('')+'</div><p class="fleet-canvas-metric-note">'+t('金额为美元税前估算；未定费用单列，换型后重新核对整套方案库存与费用。','Amounts are before tax in USD. Unpriced costs stay separate. Replacing a ship rechecks costs and inventory across the whole fleet.')+'</p>';

  function renderCard(record){
   const {slot,original,modified,solution:s,group,scenario,scenarioData,highlights,limited,features}=record;
   const mode=scenario==='estimate'?undefined:resultInput.constraints.inventoryMode;
   const tags=modified||english?[]:flightPlanTags(original,scenarioData.flightPriceComparison);
   if(mode)tags.push(t('已用 '+solutionUse(s,mode)+' 步','Used steps: '+solutionUse(s,mode)),t('待补 '+s.purchases.length+' 步','Pending steps: '+s.purchases.length));
   if(mode&&mode!=='custom'&&solutionUse(s,'custom'))tags.push(t('已用自定义 '+solutionUse(s,'custom')+' 步','Custom steps: '+solutionUse(s,'custom')+' 步'));
   if(!completeSolution(s))tags.push(t('完成 '+s.completedTargets+' / '+s.totalTargets+' 艘','Completed '+s.completedTargets+' of '+s.totalTargets));
   const saving=hasUnknown(s.total)?'—':usd.format((s.routes.reduce((sum,route)=>sum+Math.round((shipMap.get(String(route.targetShip))?.msrp||0)*100),0)-s.total.cents)/100);
   const ownHighlights=[];
   const descriptions=plan=>plan.routes.flatMap(route=>{
    const baseline=group.plans[0].routes.find(row=>row.targetId===route.targetId&&row.targetInstance===route.targetInstance);
    if(!baseline||baseline.startShip!==route.startShip)return [safeShip(route.targetShip)+' · '+safeShip(route.startShip)];
    const keys=new Set(baseline.edges.map(edge=>edge.id));
    const changed=route.edges.filter(edge=>!keys.has(edge.id));
    return changed.length?[safeShip(route.targetShip)+' · '+changed.map(edge=>safeShip(edge.from)+' → '+safeShip(edge.to)+' '+edgeType(edge)).join(' / ')]:[];
   }).join(' · ')||t('默认路线','Default route');
   const variant='';
   const routeLabels=fleetRouteLabels(s.routes,safeShip,english);
   const featureTags=limited?`<span>${t('在本次已找到的完整路线中比较','Compared among complete routes found')}</span>`:'';
   const cardActive=selectedPlanSlot===slot;
   let card=`<article class="panel fleet-solution fleet-board-plan${cardActive?' is-active':''}" data-fleet-plan-slot="${slot}" data-fleet-plan-key="${esc(record.groupKey)}" data-fleet-plan-scenario="${scenario}">
    <div class="section-heading"><h3 tabindex="-1">${features[0]?.[1]||t('方案','Plan')+' '+slot}</h3><span class="fleet-plan-scope">${scenarioLabel(scenario)}</span>
    <div class="fleet-plan-feature-tags">${featureTags}${modified?`<span class="fleet-edited-label">${t('已换型','Ship changed')}</span>`:''}</div>
    <button type="button" data-fleet-select-plan aria-pressed="${cardActive}">${t('选中方案','Select plan')}</button></div>
    ${tags.length?`<div class="fleet-best-tags">${tags.map(tag=>'<b>'+tag+'</b>').join('')}</div>`:''}
    ${renderCostHighlights(ownHighlights,{english,limited})}${variant}
    ${modified?fleetSwapImpact(modified.previous,s,safeShip,english)+`<button type="button" data-fleet-swap-restore>${t('还原路线','Restore route')}</button>`:''}
    <div class="fleet-cost-summary"><div><small>${completeSolution(s)?t('最终累计成本','Total cost'):t('已闭合路线累计成本','Total cost for completed routes')}</small><strong>${esc(money(s.total))}</strong></div><div><small>${t('新增支出','New spending')}</small><strong>${esc(money(s.additional))}</strong></div><div><small>${completeSolution(s)?t('相对目标原价节省','Savings vs. target MSRP'):t('相对已闭合目标原价节省','Savings on completed routes')}</small><strong>${esc(saving)}</strong></div></div>`;
   if(s.unfulfilledTargets?.length)card+='<p class="fleet-search-scope">'+t('待补目标 ','Unfulfilled targets: ')+s.unfulfilledTargets.map(row=>`${esc(safeShip(row.ship))} × ${row.quantity}`).join('、')+'</p>';
   card+=renderFleetCanvasLanes(s.routes,{
    english,shipName:safeShip,shipModel:id=>shipMap.get(String(id)),routeLabel:route=>routeLabels.get(route),
    routeMetrics:route=>fleetRouteMetricsHTML(route,shipMap.get(String(route.targetShip))?.msrp,{money,formatUSD:value=>usd.format(value),english}),
    formatCost:money,edgeType,edgeDates,
    swapState:(routeIndex,stepIndex)=>{
     const model=shipMap.get(String(s.routes[routeIndex].edges[stepIndex].to));
     return equivalentShips.get(Math.round((model?.msrp||0)*100))?.length>1?'pending':false;
    }
   });
   card+=`<details><summary>${t('费用明细','Cost breakdown')}</summary><div class="fleet-cost-breakdown">${[[t('起点累计成本','Starting cost'),'base'],[t('已拥有 CCU 成本','Owned upgrade cost'),'owned'],[t('需回购费用','Buyback cost'),'buyback'],[t('新购官网/授权补差','Store and standard upgrade cost'),'official'],[t('市场候选费用','Market estimates'),'market'],[t('历史与自定义条件预算','Historical and custom estimates'),'historical']].map(([label,key])=>`<span>${label}<b>${esc(money(s[key]))}</b></span>`).join('')}</div></details>`;
   card+=fleetStockAllocationHTML(s,safeShip,routeLabels,english);
   if(s.purchases.length)card+='<details><summary>'+t('待购、回购与条件清单','Pending upgrades and buybacks')+'</summary><ul class="fleet-purchase-list">'+s.purchases.map(edge=>`<li><b>${esc(safeShip(edge.from))} → ${esc(safeShip(edge.to))}</b><span>${esc(edgeType(edge))}</span><strong>${esc(money(edge.value))}</strong><small class="fleet-sale-dates">${edgeDates(edge)}</small></li>`).join('')+'</ul></details>';
   return card+'</article>';
  }

  let notes='',warnings='';
  if(selectedScenario==='estimate')notes+=`<p class="fleet-search-scope">${t('无库存参考估算。','Estimates without owned upgrades.')} ${historicalReference?t('按所选日期使用历史报价，普通衔接按目录差额估算。','Uses past quotes within the selected dates and standard catalog differences.') :t('按起点与目标型号的目录价差估算普通 CCU。','Standard upgrades use the catalog price difference between exact models.')}</p>`;
  if(selectedScenario==='immediate')notes+=`<p class="fleet-strategy-note">${t('先用库存，再优先补普通 CCU，必要时使用核验时可购的 WB。实际库存、期限和资格以结账为准。','Uses inventory first, then observed standard CCUs before Warbond. Check stock, deadlines, and eligibility at checkout.')}</p>`;
  if(selectedScenario==='supplement')notes+=`<p class="fleet-search-scope">${t('库存补齐建议使用现有升级包。历史 WB 的再次开售时间待核，普通差额用于估算。','Uses inventory upgrades. Past Warbond offers may return, and standard price differences are estimates.')}</p>`;
  if(selectedScenario==='custom-supplement')notes+=`<p class="fleet-search-scope">${t('自定义补齐建议采用已录入的报价或已授权的普通 CCU，其余步骤按目录差额估算。','Uses entered quotes or approved standard upgrades, with catalog difference estimates for missing steps.')}</p>`;
  if(inventoryBaseline&&!english)notes+=`<p class="fleet-search-scope">${esc(inventoryResultChange(inventoryBaseline.scenarios.find(s=>s.scenario===selectedScenario),sc))}</p>`;
  const flightNote=english?(sc.flightPriceComparison?'Earlier quotes may predate the ship’s LIVE release. Check current prices before buying.':''):flightPriceNote(sc.flightPriceComparison);
  if(flightNote)notes+=`<p class="fleet-search-scope fleet-flight-note">${esc(flightNote)}</p>`;
  if(!sc.found||sc.gaps?.length){
   warnings+='<div class="panel fleet-gap"><h3>'+t('路线缺口','Missing upgrade steps')+'</h3>'+(sc.gaps||[]).map(g=>{
    const direction=edge=>`${esc(safeShip(edge.from))} → ${esc(safeShip(edge.to))}`;
    const blocked=(g.blocked||[]).map(edge=>`<li>${direction(edge)} · ${esc(english?'Availability or eligibility unconfirmed':humanText(edge.reason))}</li>`);
    const missing=(g.missingConnections||[]).map(edge=>`<li>${direction(edge)} · ${english?'Standard CCU estimate':edge.direct?'普通 CCU 直升参考':'普通 CCU 衔接参考'}${Number.isFinite(edge.referenceUsd)?' · '+t('目录差额 ','Catalog difference ')+esc(usd.format(edge.referenceUsd)):''}</li>`);
    const list=[...blocked,...missing];
    return `<p>${g.ship?esc(safeShip(g.ship))+'：':''}${esc(english?'No complete route meets the current requirements.':humanText(g.message))}</p>${list.length?'<ul>'+list.join('')+'</ul>':''}${missing.length?'<p class="fleet-search-scope">'+t('目录差额用于规划估算，实际在售与购买条件需核实。','Catalog price differences are estimates. Verify availability and eligibility.')+'</p>':''}`;
   }).join('')+'</div>';
  }

  const numbers=new Map([...visiblePlans.values()].filter(row=>row.scenario===selectedScenario).flatMap(row=>row.group.plans.map(plan=>[plan.id,row.slot])));
  const priceLimits=new Set();
  if(!english)for(const threshold of sc.thresholds||[]){
   const a=numbers.get(threshold.a),b=numbers.get(threshold.b);
   if(!a||!b||a===b)continue;
   for(const rule of threshold.conditions){
    if(rule.variable&&Number.isFinite(rule.usd)&&rule.usd>=0){
     priceLimits.add(`方案 ${a} 的${rule.metric}不高于方案 ${b}，条件为 ${humanText(rule.variable)} ${rule.operator} ${usd.format(rule.usd)}。`);
    }
   }
  }
  if(priceLimits.size)notes+='<details class="panel"><summary>'+t('未定费用的比较临界点','Cost thresholds for unpriced upgrades')+'</summary><ul>'+[...priceLimits].slice(0,3).map(rule=>'<li>'+esc(rule)+'</li>').join('')+'</ul></details>';
  const results=q('#fleet-results');
  const view=fleetCanvasView(results);
  const cards=[...visiblePlans.values()].map(renderCard).join('');
  results.innerHTML=renderFleetWorkspace(cards||`<p class="fleet-board-empty">${t('暂未找到可展示的路线','No routes found')}</p>`,{english,navigation})+warnings+
   (notes?'<details class="panel fleet-result-notes"><summary>'+t('规划条件与费用说明','Planning conditions and cost notes')+'</summary>'+notes+'</details>':'');
  installFleetCanvasControls(results);
  restoreFleetCanvasView(results,view);
  observeSwapAvailability(results);
 }

 function selectBoardPlan(record,strategy=null){
  selectedPlanSlot=record?.slot??null;
  selectedStrategy=strategy??record?.strategy??null;
  if(record)selectedScenario=record.scenario;
 }
 function focusBoardPlan(slot){
  const results=q('#fleet-results');
  const card=slot&&results.querySelector?.(`[data-fleet-plan-slot="${slot}"]`);
  if(card)focusFleetCanvasPlan(results,card);
 }
 q('#fleet-results').onclick=e=>{
  const target=e.target;
  const strategy=target.closest('[data-fleet-strategy]');
  if(strategy?.dataset.fleetStrategy){
   const key=strategy.dataset.fleetStrategy;
   const plan=[...visiblePlans.values()].find(record=>record.features.some(([feature])=>feature===key));
   if(!plan)return;
   groupChoices.delete(plan.groupKey);
   selectBoardPlan(plan,key);
   renderResult();
   focusBoardPlan(plan.slot);
   q(`[data-fleet-strategy="${key}"]`)?.focus?.({preventScroll:true});
   return;
  }
  const tab=target.closest('[data-scenario]');
  if(tab?.dataset.scenario){
   selectedScenario=tab.dataset.scenario;
   const plan=[...visiblePlans.values()].find(record=>record.scenario===selectedScenario);
   selectBoardPlan(plan);
   renderResult();
   focusBoardPlan(plan?.slot);
   q(`[data-scenario="${selectedScenario}"]`)?.focus?.({preventScroll:true});
   return;
  }
  const card=target.closest('[data-fleet-plan-slot]');
  const record=card&&visiblePlans.get(card.dataset.fleetPlanSlot);
  if(!record)return;
  if(target.closest('[data-fleet-select-plan]')){
   selectBoardPlan(record,selectedPlanSlot===record.slot?selectedStrategy:null);
   renderCardAndFocus(card,'[data-fleet-select-plan]');
   return;
  }
  if(target.closest('[data-fleet-swap-restore]')){
   appliedPlans.delete(record.groupKey);
   selectBoardPlan(record,selectedPlanSlot===record.slot?selectedStrategy:null);
   renderCardAndFocus(card,'[data-fleet-select-plan]');
   return;
  }
  const option=target.closest('[data-fleet-swap-apply]');
  if(option)return requestSwap(option,card,record,option.dataset.fleetSwapApply);
  const opener=target.closest('[data-fleet-swap-open]');
  if(opener){
   const area=opener.nextElementSibling;
   if(!area.hidden){area.hidden=true;opener.setAttribute('aria-expanded','false');return;}
   opener.setAttribute('aria-expanded','true');
   area.hidden=false;
   return requestSwap(opener,card,record);
  }
 };
 q('#fleet-results').onchange=e=>{
  const select=e.target.closest('[data-fleet-plan-variant]');
  if(!select)return;
  const card=select.closest('[data-fleet-plan-slot]');
  const record=card&&visiblePlans.get(card.dataset.fleetPlanSlot);
  const index=Number(select.value),choice=record?.group.plans[index];
  if(!choice)return;
  groupChoices.set(record.groupKey,index);
  selectBoardPlan(record,selectedPlanSlot===record.slot?selectedStrategy:null);
  renderCardAndFocus(card,'[data-fleet-plan-variant]');
 };
 function swapRequest(record){
  const {solution,original,metric}=record;
  return {
   scenario:record.scenario,objective:metric,
   routes:solution.routes.map(({startId,targetId,targetInstance,edges})=>({startId,targetId,targetInstance,edgeIds:edges.map(edge=>edge.id)})),
   ...(record.scenarioData.flightPriceComparison?.alternativeSolutionId===original.id?{excludePreFlight:true}:{})
  };
 }
 const nodePosition=button=>({routeIndex:Number(button.dataset.swapRoute),stepIndex:Number(button.dataset.fleetSwapOpen)});
 const nodeKey=({routeIndex,stepIndex})=>`${routeIndex}:${stepIndex}`;

 function observeSwapAvailability(results){
  swapObserver?.disconnect();
  const review=card=>{
   const record=visiblePlans.get(card.dataset.fleetPlanSlot);
   const buttons=[...card.querySelectorAll('[data-fleet-swap-open]')];
   if(!record||!buttons.length)return;
   const version=calculationVersion,base=swapRequest(record),key=JSON.stringify(base);
   const inputForReview=resultInput,show=rows=>{
    if(!card.isConnected||version!==calculationVersion)return;
    const options=new Map(rows.map(row=>[nodeKey(row),row.alternatives]));
    for(const button of buttons){
     const candidates=options.get(nodeKey(nodePosition(button)));
     button.hidden=!candidates?.length;
    }
   };
   if(!swapReviews.has(key)){
    const positions=buttons.map(nodePosition);
    const pending=swapQueue.then(async()=>{
     if(version!==calculationVersion)return [];
     const rows=[];
     for(let i=0;i<positions.length;i+=120){
      if(version!==calculationVersion)return [];
      const data=await requestPlan(JSON.stringify({...inputForReview,interactive:true,replacement:{...base,nodes:positions.slice(i,i+120)}}));
      if(Array.isArray(data.nodes))rows.push(...data.nodes);
     }
     return rows;
    });
    swapReviews.set(key,pending);
    swapQueue=pending.catch(()=>[]);
   }
   swapReviews.get(key).then(show).catch(()=>{if(version===calculationVersion)swapReviews.delete(key);});
  };
  const cards=[...results.querySelectorAll('[data-fleet-plan-slot]')];
  if(typeof IntersectionObserver==='undefined'){cards.slice(0,2).forEach(review);return;}
  swapObserver=new IntersectionObserver((entries,observer)=>{
   for(const entry of entries)if(entry.isIntersecting){observer.unobserve(entry.target);review(entry.target);}
  },{root:results.querySelector?.('[data-fleet-canvas-viewport]')||null,rootMargin:'160px 0px'});
  cards.forEach(card=>swapObserver.observe(card));
 }

 function renderCardAndFocus(card,selector){
  const slot=card.dataset.fleetPlanSlot;
  const resultElement=q('#fleet-results');
  const details=[...card.querySelectorAll('details')].map(element=>element.open);
  renderResult();
  const refreshed=resultElement.querySelector(`[data-fleet-plan-slot="${slot}"]`);
  refreshed?.querySelectorAll('details').forEach((element,index)=>{if(details[index])element.open=true;});
  refreshed?.querySelector(selector)?.focus({preventScroll:true});
 }
 async function requestSwap(control,card,record,toShip){
  const english=document.documentElement.lang==='en';
  const {solution,original}=record;
  const opener=toShip?control.closest('.fleet-step-content').querySelector('[data-fleet-swap-open]'):control;
  const panel=opener.nextElementSibling;
  const version=calculationVersion,slot=card.dataset.fleetPlanSlot;
  if(panel.getAttribute('aria-busy')==='true')return;
  const base=swapRequest(record),position=nodePosition(opener);
  const request={...base,...position,...(toShip?{toShip}:{})};
  const current=()=>version===calculationVersion&&visiblePlans.get(slot)===record&&card.isConnected;
  const previous=panel.innerHTML;
  if(resultInput.constraints.inventoryMode){
   const live=inventoryControl.getFleetInput();
   const inventory=(live.inventory||[]).map((row,i)=>({...row,id:row.id||'INV'+(i+1),kind:'owned'}));
   const buybacks=(live.buybacks||[]).map((row,i)=>({...row,id:row.id||'BB'+(i+1),kind:'buyback'}));
   const starts=applyStartingInventoryCosts(input.starts,live.fleet||[]);
   const hasSyncedInventory=Boolean(inventory.length||buybacks.length||live.fleet?.length);
   let latestBody;
   try{
    latestBody=JSON.stringify(buildFleetPlannerInput(planningInput({inventory,buybacks,starts,hasSyncedInventory})));
   }catch{
    // Removal of a selected card also invalidates this plan and its picker.
   }
   if(latestBody!==JSON.stringify(resultInput)){
    clearTimeout(inventoryTimer);inventoryTimer=undefined;
    return refreshInventory();
   }
  }
  panel.setAttribute('aria-busy','true');
  panel.innerHTML='<p role="status">'+(english?'Checking route and stock…':'正在核对路线和库存…')+'</p>';
  try{
   const cached=!toShip&&await swapReviews.get(JSON.stringify(base));
   const cachedNode=Array.isArray(cached)&&cached.find(row=>nodeKey(row)===nodeKey(position));
   if(!current())return;
   const data=cachedNode||await requestPlan(JSON.stringify({...resultInput,interactive:true,replacement:request}));
   if(!current()||inventoryTimer!==undefined)return;
   if(!toShip){
    const alternatives=data.alternatives||[];
    panel.innerHTML=alternatives.length?'<ul>'+alternatives.map(item=>{
     const steps=(item.upgradeSteps||[]).map(step=>`<span class="fleet-swap-quote-step"><span>${esc(ship(step.from))} → ${esc(ship(step.to))}</span><span class="fleet-swap-quote-type" data-upgrade-kind="${esc(historyPricingType(step)||'UNKNOWN')}">${pricingLabel(historyPricingType(step))}</span></span>`).join('');
     return `<li><button type="button" data-fleet-swap-apply="${esc(item.ship)}"><b>${esc(ship(item.ship))}</b>${steps?'<span class="fleet-swap-quote-steps">'+steps+'</span>':''}<small>${t('累计变化','Change in total')} ${fleetSwapCost(item.totalDifference,english)} · ${t('新增变化','Change in new spending')} ${fleetSwapCost(item.additionalDifference,english)} · ${t('节省变化','Change in savings')} ${fleetSwapCost(Number.isSafeInteger(item.totalDifference)?-item.totalDifference:null,english)}</small></button></li>`;
    }).join('')+'</ul>'
     :'<p role="status">'+esc(english?'No compatible alternative with the current route and inventory.':data.reason||'当前路线与库存没有可接通的同价位型号。')+'</p>';
    if(!panel.hidden)panel.querySelector('button')?.focus({preventScroll:true});
    return;
   }
   if(!data.solution)throw Error(data.reason||(english?'This replacement is no longer available.':'此次换型无法接通。'));
   const swapped={...data.solution,id:original.id};
   appliedPlans.set(record.groupKey,{previous:solution,solution:swapped});
   selectBoardPlan(record,selectedPlanSlot===record.slot?selectedStrategy:null);
   renderCardAndFocus(card,'.fleet-swap-impact');
  }catch(error){
   if(!current())return;
   const message=english?'This change could not be applied. Recheck the route and stock and try again.':humanText(error.message)||'无法完成换型，请刷新库存后重试。';
   panel.innerHTML=previous+'<p role="alert">'+esc(message)+'</p>';
  }finally{
   panel.removeAttribute('aria-busy');
  }
 }
 function withCustomQuotes(){
  return planningInput();
 }
 async function calculate(reference=input.constraints.inventoryMode==='reference',previous=null){
  invalidate();
  if(previous){inventoryBaseline=previous;draw();}
  const version=calculationVersion;
  q('#fleet-error').textContent=reference?t("正在计算无库存参考…","Calculating a reference plan…"):t("正在联合求解…","Calculating fleet upgrade routes…");
  q('#fleet-calculate').disabled=true;
  try{
   const payload=buildFleetPlannerInput(withCustomQuotes(),{reference});
   const body=JSON.stringify(payload);
   if(previous)inventoryRequest=body;
   const data=await requestPlan(JSON.stringify({...payload,interactive:true}));
   if(version!==calculationVersion)return;
   result=data;
   resultInput=payload;
   const stockMode=['all','selected'].includes(payload.constraints.inventoryMode);
   selectedStrategy=stockMode&&payload.inventory.length&&data.recommendations?.inventoryCash?'inventoryCash':
    stockMode&&data.recommendations?.immediate?.scenario==='immediate'?'immediate':null;
   selectedScenario=data.recommendations?.[selectedStrategy]?.scenario??preferredScenario(data.scenarios,payload.constraints.inventoryMode).scenario;
   q('#fleet-error').textContent=selectedScenario==='estimate'&&!reference?t("已生成参考路线。","Reference routes are ready."):data.scenarios.some(scenario=>scenario.found)?t("计算完成。","Plans are ready."):t("当前有路线缺口。","Some routes have missing steps.");
   q('#fleet-export-json').disabled=false;
   renderResult();
   focusBoardPlan(selectedPlanSlot);
  }catch(error){
   if(version===calculationVersion)q('#fleet-error').textContent=t(humanText(error.message),'The planner could not calculate these routes. Check the selected ships, upgrades, and dates.');
  }finally{
   if(version===calculationVersion){inventoryRequest=null;updateRestrictions();}
  }
 }
 q('#fleet-calculate').onclick=()=>{
  if(inventoryTimer!==undefined){clearTimeout(inventoryTimer);inventoryTimer=undefined;syncInventoryInput();draw();}
  return calculate();
 };
 const download=(blob,name)=>{const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000);};
 q('#fleet-export-json').onclick=()=>{
  if(!resultInput||!result)return;
  const selectedPlan=exportChoices.get(selectedScenario);
  const report=fleetReportHTML(resultInput,result,{money,formatUSD:value=>usd.format(value),shipName:ship,edgeType,selectedScenario,selectedPlan});
  download(new Blob([report],{type:'text/html;charset=utf-8'}),'DSA-舰队升级规划快照.html');
 };
 draw();const synced=inventoryControl.getFleetInput();if(synced.inventory?.length||synced.fleet?.length||synced.buybacks?.length)q('#fleet-copy-inventory').click();
 const evidenceDetails=q('#fleet-evidence-details');
 const evidenceBody=q('#fleet-official-evidence');
 let evidenceLoaded=false,evidenceLoading=false;
 async function loadEvidence(){
  if(evidenceLoaded||evidenceLoading)return;
  evidenceLoading=true;
  evidenceBody.textContent=t("正在读取来源记录…","Loading source records…");
  try{
   const evidence=await requestEvidence();
   evidenceBody.innerHTML=`<p>${t('实际检查：','Last checked: ')}${esc(evidence.checked_at||t("未记录","Unrecorded"))} · ${esc(evidence.scope||'')}</p>`+(evidence.records||[]).map(r=>`<p><a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.name)} ↗</a> · ${esc(r.status)}<small>${esc(r.verification)} · ${esc(r.conditions)}</small></p>`).join('');
   evidenceLoaded=true;
  }catch{
   evidenceBody.innerHTML='<p role="alert">'+t("官方销售详情暂不可读取，未将其作为当前报价使用。","Official sales evidence is unavailable.")+'</p><button type="button">'+t("重试来源记录","Retry loading sources")+'</button>';
   evidenceBody.querySelector('button').onclick=loadEvidence;
  }finally{evidenceLoading=false;}
 }
 evidenceDetails.ontoggle=()=>{if(evidenceDetails.open)return loadEvidence();};
}

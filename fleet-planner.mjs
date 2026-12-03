import {emptyCost,cost,plus,hasUnknown,lessOrEqual,sameCost,dominates,priceThreshold} from './public/fleet-cost.js';
import {fleetHistoryRange,historicalInRange,historyDateRanges,historyDirectionKey,historyOfferLabel,historyPricingType} from './public/fleet-user-wb.js';
export {historicalInRange};

const kinds=new Set(['owned','buyback','official','market','history','scheduled','gap','standard','user']);
const statuses={owned:'已拥有',buyback:'需回购',official:'当前在售 WB',market:'市场待购',scheduled:'已公布限时活动',gap:'未定价缺口',standard:'已授权普通 CCU',user:'用户自定义 WB'};
const count=(v,fallback=1)=>{const n=v??fallback;if(!Number.isInteger(n)||n<0||n>9999)throw Error('数量须为 0–9999 的整数');return n;};
const officialURL=s=>{try{const u=new URL(s);return u.protocol==='https:'&&['robertsspaceindustries.com','support.robertsspaceindustries.com'].includes(u.hostname);}catch{return false;}};
function officialQuote(e,now){
 const checked=Date.parse(e.checked_at||e.status_checked_at),begin=e.sale_start_at?Date.parse(e.sale_start_at):null,end=e.sale_end_at?Date.parse(e.sale_end_at):null;
 return e.verification==='verified'&&e.isUpgrade===true&&officialURL(e.source_url||e.evidence_url)&&Number.isFinite(checked)&&now-checked>=-300000&&now-checked<=86400000&&(!e.sale_start_at||Number.isFinite(begin)&&begin<=now)&&(!e.sale_end_at||Number.isFinite(end)&&end>now)&&e.eligibilityConfirmed===true;
}
const saleFreshness=24*60*60*1000;
const isWarbond=edge=>(edge.type||edge.pricing_type)==='WB';

// Keep exact quotes, and bridge through the public network where a direct quote
// between useful nodes is missing. The anonymous catalogue is much denser than
// the submitted inventory. Searching every equivalent cash-only detour would
// obscure routes that actually differ in stock use or availability.
function recentQuoteGraph(quotes,ships,starts,targets,edges,now,routeEdgeIds){
 if(!Array.isArray(quotes)||!quotes.length)return [];
 const minimum=Math.min(...starts.map(start=>ships.get(start.ship).msrp));
 const maximum=Math.max(...targets.map(target=>ships.get(target.ship).msrp));
 const demand=targets.reduce((sum,target)=>sum+target.quantity,0);
 const standards=new Map(),warbonds=new Map();
 const anchors=new Set([...starts.map(start=>start.ship),...targets.map(target=>target.ship)]);
 const chosen=new Map();
 const remember=edge=>chosen.set(edge.id,edge);
 for(const edge of edges){
  if(!edge.executable||edge.available<=0||edge.ruleRestricted)continue;
  anchors.add(edge.from);
  anchors.add(edge.to);
 }
 for(const quote of quotes){
  if(!quote||typeof quote!=='object')continue;
  const from=String(quote.from),to=String(quote.to),sku=String(quote.sku??'');
  const start=ships.get(from),end=ships.get(to),age=now-Date.parse(quote.checked_at);
  if(!start||!end||start.upgradeable===false||end.upgradeable===false||start.msrp<minimum||end.msrp>maximum||end.msrp>=1000||
     start.msrp>=end.msrp||quote.availableNow!==true||!['CCU','WB'].includes(quote.type)||!/^\d+$/.test(sku)||
     !(age>=0&&age<saleFreshness)||!Number.isFinite(quote.price)||quote.price<=0||quote.stock===0||
     quote.sale_end_at&&!(Date.parse(quote.sale_end_at)>now))continue;
  const standard=Math.round((end.msrp-start.msrp)*100),price=Math.round(quote.price*100);
  if(quote.type==='CCU'?price!==standard:price>=standard)continue;
  const stock=Number.isSafeInteger(quote.stock)&&quote.stock>0?quote.stock:null;
  const edge={id:`rsi-recent-${from}-${to}-${sku}`,from,to,sku,kind:'official',type:quote.type,price:price/100,
   quantity:stock===null?demand:Math.min(demand,stock),stock,limitedTimeOffer:quote.limitedTimeOffer===true,
   availableNow:true,checked_at:quote.checked_at,sale_end_at:quote.sale_end_at||null,isUpgrade:true,recentSale:true};
  if(!edge.quantity)continue;
  const map=isWarbond(edge)?warbonds:standards;
  if(!map.has(from))map.set(from,[]);
  map.get(from).push(edge);
  if(routeEdgeIds.has(edge.id)){anchors.add(from);anchors.add(to);}
  if(isWarbond(edge))anchors.add(to);
  if(stock!==null){anchors.add(from);anchors.add(to);}
 }
 const anchorPrices=new Set([...anchors].map(id=>ships.get(id).msrp));
 const ordered=[...ships].filter(([,ship])=>ship.msrp>=minimum&&ship.msrp<=maximum).sort((a,b)=>a[1].msrp-b[1].msrp);
 for(const [id,ship] of ordered)if(anchorPrices.has(ship.msrp))anchors.add(id);
 function keepPath(paths,id){
  let step=paths.get(id)?.edge;
  while(step){remember(step);step=paths.get(step.from)?.edge;}
 }
 for(const origin of anchors){
  const paths=new Map([[origin,{length:0}]]),bestWb=new Map();
  for(const [ship] of ordered){
   const depth=paths.get(ship)?.length;
   if(depth===undefined)continue;
   for(const edge of standards.get(ship)||[]){
    if((paths.get(edge.to)?.length??Infinity)>depth+1)paths.set(edge.to,{length:depth+1,edge});
    if(ship===origin&&anchors.has(edge.to))remember(edge);
   }
   for(const edge of warbonds.get(ship)||[]){
    if(anchors.has(ship)){remember(edge);continue;}
    const previous=bestWb.get(edge.sku);
    if(!previous||previous.length>depth)bestWb.set(edge.sku,{length:depth,edge});
   }
  }
  for(const id of anchors)keepPath(paths,id);
  for(const {edge} of bestWb.values()){keepPath(paths,edge.from);remember(edge);}
 }
 return [...chosen.values()];
}
function historyFlightInfo(offer,milestone){
 const firstLiveDate=milestone?.firstLiveDate;
 if(typeof firstLiveDate!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(firstLiveDate)||
    !Number.isFinite(Date.parse(firstLiveDate))||new Date(firstLiveDate).toISOString().slice(0,10)!==firstLiveDate)return null;
 let url;
 try{url=new URL(milestone.sourceUrl);}catch{return null;}
 if(url.protocol!=='https:'||url.username||url.password)return null;
 // The caller already validated the sale date. Date-only evidence does not
 // establish the order of a quote and the LIVE launch on the same day.
 const saleDate=String(offer.sale_date||offer.sale_start_at).slice(0,10);
 const flightStage=saleDate<firstLiveDate?'pre-flight':saleDate>firstLiveDate?'post-flight':undefined;
 return {flightStage,flightMilestone:{firstLiveDate,version:typeof milestone.version==='string'?milestone.version:undefined,sourceUrl:url.href}};
}
export function normalizeFleetInput(catalog,input,now=Date.now(),{proposeStandard=false,excludePreFlight=false,includeRecent=false}={}){
 const ships=new Map(catalog.ships.map(s=>[String(s.id),s]));
 const get=id=>{const s=ships.get(String(id));if(!s||!(s.msrp>0))throw Error('飞船型号或标准升级价值无效：'+id);return s;};
 const unique=new Set();const id=(raw,prefix,i)=>{const value=String(raw||prefix+'-'+(i+1));if(value.length>100||unique.has(value))throw Error('资产或库存编号重复：'+value);unique.add(value);return value;};
 const starts=(input.starts||[]).map((s,i)=>{
  const ship=get(s.ship),quantity=count(s.quantity),consumed=count(s.consumed,0),retained=count(s.retained,0);if(consumed+retained>quantity)throw Error('起点船保留与消耗数量超过总量');
  const assetId=id(s.id,'start',i);
  const mayEstimateBase=s.estimateBase===true||!input.hasSyncedInventory&&!(input.inventory||[]).length;
  const baseEstimated=(input.constraints?.autoStandard===true||input.constraints?.inventoryMode&&s.estimateBase===true)&&mayEstimateBase&&!s.prefix&&(s.unitCost==null||s.unitCost==='');
  let base=cost(baseEstimated?ship.msrp:s.unitCost,'起点成本:'+assetId),prefix=[];
  if(s.prefix){
   if(s.unitCost!=null&&s.unitCost!=='')throw Error('前置链成本与累计成本只能选择一种输入，避免重复计价');
   let current=String(s.prefix.from);get(current);base=cost(s.prefix.baseCost,'前置起点:'+assetId);
   prefix=(s.prefix.steps||[]).map((step,j)=>{const a=get(step.from),b=get(step.to);if(String(a.id)!==current||b.msrp<=a.msrp)throw Error('保留前置链不连续或升级无效');current=String(b.id);const v=cost(step.price,'前置:'+assetId+':'+(j+1));base=plus(base,v);return {...step,from:String(a.id),to:String(b.id),cost:v,alreadyApplied:true};});
   if(current!==String(ship.id))throw Error('前置链终点必须等于当前起点船');
  }
  return {...s,id:assetId,ship:String(ship.id),quantity,consumed,retained,available:quantity-consumed-retained,base,prefix,baseEstimated:Boolean(baseEstimated),insurance:s.insurance||null};
 });
 const targets=(input.targets||[]).map((t,i)=>({id:String(t.id||'target-'+(i+1)),ship:String(get(t.ship).id),quantity:count(t.quantity),priority:Number.isFinite(Number(t.priority))?Number(t.priority):i}));
 if(!starts.length||!targets.length||starts.length>100||targets.length>30)throw Error('请录入起点船与目标船；最多 100 种起点和 30 种目标');
 if(new Set(targets.map(t=>t.id)).size!==targets.length)throw Error('目标编号重复');
 if(targets.reduce((s,t)=>s+t.quantity,0)>24)throw Error('单次联合规划最多 24 个目标实例，请按舰队批次规划');
 const historyBounds=fleetHistoryRange(input.constraints??{},now);
 const constraints={includeMarket:false,allowWaiting:true,maxSteps:30,lastResortOnlyWhenNeeded:true,...input.constraints,...historyBounds};
 const mode=constraints.inventoryMode;
 if(mode!==undefined&&!['selected','all','custom'].includes(mode))throw Error('无效的库存规划模式');
 let inventory=(input.inventory||[]).filter(edge=>edge.kind!=='buyback'&&edge.status!=='buyback'&&edge.owned!==false);
 let buybacks=input.buybacks||[];
 let offers=input.offers||[];
 if(mode){
  constraints.autoStandard=false;
  if(mode==='selected'){
   const selected=Object.entries(constraints.requiredEdges||{});
   if(!selected.length)throw Error('请先指定要使用的库存升级包');
   const stockIds=new Set(inventory.map(edge=>String(edge.id)));
   if(selected.some(([id,quantity])=>!stockIds.has(id)||!Number.isInteger(quantity)||quantity<1))throw Error('指定库存不存在或数量无效，请重新选择');
   inventory=inventory.filter(edge=>Object.hasOwn(constraints.requiredEdges,String(edge.id)));
  }else{
   delete constraints.requiredEdges;
  }
  if(mode==='custom'){inventory=[];buybacks=[];}
  offers=offers.filter(edge=>edge.kind!=='owned'&&edge.kind!=='buyback');
  // An obsolete direction or a disabled card cannot block unrelated routes.
  const validCard=edge=>{
    const from=ships.get(String(edge.from)),to=ships.get(String(edge.to));
    return edge.enabled!==false&&!['applied','consumed'].includes(edge.status)&&from?.msrp>0&&to?.msrp>from.msrp;
  };
  if(mode==='all')inventory=inventory.filter(validCard);
  buybacks=buybacks.filter(validCard);
 }
 if(!Number.isInteger(constraints.maxSteps)||constraints.maxSteps<1||constraints.maxSteps>100)throw Error('最多升级次数应为 1–100');
 const budget=constraints.budget==null||constraints.budget===''?null:cost(constraints.budget,'预算').cents;
 const officialRecords=new Set(catalog.officialOffers||[]);
 const flightInfo=new Map();
 // Inventory remains owned even when an older import carried a historical quote label.
 let source=[...inventory.map(x=>({...x,kind:'owned'})),...buybacks.map(x=>({...x,kind:'buyback'})),...offers,...officialRecords,...(input.allowedStandard||[]).map(x=>({...x,kind:'standard',authorized:true,type:'CCU'}))];
 source=source.filter(edge=>{
  if(edge.kind!=='history')return true;
  if(!historicalInRange(edge,constraints.historyStart,constraints.historyEnd))return false;
  const info=officialRecords.has(edge)?historyFlightInfo(edge,catalog.flightMilestones?.[String(edge.to)]):null;
  if(info)flightInfo.set(edge,info);
  return !excludePreFlight||info?.flightStage!=='pre-flight';
 });
 // Summarize all eligible dates before collapsing a direction to its cheapest quote.
 const historyDates=Object.fromEntries(historyDateRanges(source,historyBounds,now));
 const historyBest=new Map();
 source=source.filter(e=>{
  if(e.kind!=='history'||!officialRecords.has(e))return true;
  const from=ships.get(String(e.from)),to=ships.get(String(e.to));
  if(!(from?.msrp>0&&to?.msrp>from.msrp))return false;
  const currentDifference=Math.round((to.msrp-from.msrp)*100);
  if((e.type==='WB'||e.pricing_type==='WB')&&Math.round(Number(e.price)*100)>currentDifference)return false;
  const key=historyDirectionKey(e)||e.from+'>'+e.to+':unknown';
  const old=historyBest.get(key);
  if(!old||Number(e.price)<Number(old.price))historyBest.set(key,e);
  return false;
 });
 source.push(...historyBest.values());
 const targetQuantity=targets.reduce((sum,target)=>sum+target.quantity,0);
 const automatic=new Set();
 if(constraints.autoStandard===true||proposeStandard){
  const sources=new Set(starts.map(s=>s.ship)),destinations=new Set(targets.map(t=>t.ship));for(const e of source){sources.add(String(e.to));destinations.add(String(e.from));}
  const edgeIds=new Set(source.map(e=>String(e.id))),totalQuantity=Math.max(1,targetQuantity);
  for(const from of sources)for(const to of destinations){const a=get(from),b=get(to);if(b.msrp<=a.msrp||a.msrp>=1000||b.msrp>=1000||a.upgradeable===false||b.upgradeable===false)continue;let edgeId='__estimate__'+from+'_'+to;while(edgeIds.has(edgeId))edgeId+='x';edgeIds.add(edgeId);const e={id:edgeId,from,to,kind:'standard',type:'CCU',authorized:true,quantity:totalQuantity,price:Math.round((b.msrp-a.msrp)*100)/100,source:'官网目录 MSRP 差额估算',availableNow:false,eligibilityConfirmed:false,userConfirmed:false};source.push(e);automatic.add(e);}
 }
 if(source.length>6000)throw Error('升级候选超过 6000 条');
 const prefixIds=new Set(starts.flatMap(s=>s.prefix.map(p=>p.id).filter(Boolean)).map(String));
 function buildEdge(e,i){
  const a=get(e.from),b=get(e.to);if(b.msrp<=a.msrp)throw Error('升级方向必须连接准确型号且标准价值递增');
  const edgeId=id(e.id,'edge',i),customOwned=e.kind==='user'&&e.owned===true&&e.type==='WB';
  const kind=customOwned?'owned':kinds.has(e.kind)?e.kind:'gap';
  // Published historical prices without a quantity are repeatable estimates, not inventory.
  const historicalReference=officialRecords.has(e)&&kind==='history';
  let quantity=count(e.quantity,historicalReference?targetQuantity:1),consumed=count(e.consumed,0),retained=count(e.retained,0);
  if(e.enabled===false||e.status==='consumed'||e.status==='applied'||prefixIds.has(edgeId))consumed=quantity;
  if(consumed+retained>quantity)throw Error('CCU 消耗与保留数量超过总量：'+edgeId);
  if(kind==='standard'&&e.authorized!==true)throw Error('普通 CCU 需要逐步明确授权');
  let price=e.price;if(kind==='standard'&&price==null)price=Math.round((b.msrp-a.msrp)*100)/100;
  const value=cost(price,'费用:'+edgeId);
  if(kind!=='owned'&&kind!=='buyback'&&(e.type==='WB'||e.pricing_type==='WB')&&!hasUnknown(value)&&value.cents>Math.round((b.msrp-a.msrp)*100))throw Error('WB 升级售价高于该方向标准差额：'+edgeId);
  const trustedOfficial=officialRecords.has(e),planningEstimate=automatic.has(e);
  const verified=trustedOfficial&&officialQuote(e,now),isWB=isWarbond(e);
  const executable=kind==='owned'||kind==='buyback'&&e.eligibilityConfirmed===true&&e.availableNow===true||kind==='official'&&verified&&(isWB||e.type==='CCU')&&e.availableNow!==false||kind==='standard'&&e.availableNow===true&&e.eligibilityConfirmed===true&&e.userConfirmed===true||kind==='market'&&constraints.includeMarket&&e.availableNow===true&&e.userConfirmed===true;
  const scheduled=trustedOfficial&&kind==='scheduled'&&e.isUpgrade===true&&officialURL(e.source_url)&&e.scheduleConfirmed===true&&Number.isFinite(Date.parse(e.sale_start_at))&&Date.parse(e.sale_start_at)>now&&(!e.sale_end_at||Date.parse(e.sale_end_at)>Date.parse(e.sale_start_at))&&e.eligibilityConfirmed===true;
  const sourceURL=e.source_url||e.evidence_url;let safeSource=null;try{const u=new URL(sourceURL);if(u.protocol==='https:')safeSource=u.href;}catch{}
  const directoryEstimate=planningEstimate||kind==='standard'&&e.price==null&&!executable;
  const available=kind==='owned'&&!customOwned&&mode==='selected'?Math.min(quantity-consumed-retained,constraints.requiredEdges[edgeId]):quantity-consumed-retained;
  // Stage and milestone come only from the vetted catalog, not the input row.
  const {flightStage:inputStage,flightMilestone:inputMilestone,recentSale:untrustedRecent,...record}=e;
  const statusLabel=directoryEstimate?'普通 CCU · 目录差额估算':kind==='official'?verified?(isWB?'当前在售 WB':'当前在售普通 CCU'):(isWB?'官网 WB 报价待核实':'普通 CCU 报价待核实'):
   kind==='history'?historyOfferLabel(e)+' · 条件参考':customOwned?'已拥有 WB · 自定义':kind==='user'&&e.type==='CCU'?'用户自定义 CCU':statuses[kind];
  const ruleRestricted=a.msrp>=1000||b.msrp>=1000||kind==='standard'&&(a.upgradeable===false||b.upgradeable===false);
  return {...record,...flightInfo.get(e),id:edgeId,from:String(a.id),to:String(b.id),kind,customOwned,quantity,consumed,retained,available,value,executable,scheduled,planningEstimate,directoryEstimate,ruleRestricted,official_verified:verified,status_label:statusLabel,source_url:safeSource};
 }
 const edges=source.map(buildEdge);
 if(includeRecent){
  const routeEdgeIds=new Set((Array.isArray(input.replacement?.routes)?input.replacement.routes:[])
   .flatMap(route=>Array.isArray(route?.edgeIds)?route.edgeIds:[]));
  const recent=recentQuoteGraph(catalog.recentUpgradeOffers,ships,starts,targets,edges,now,routeEdgeIds);
  for(const e of recent)if(!unique.has(e.id))edges.push({...buildEdge(e),recentSale:true,
   status_label:isWarbond(e)?'实查 WB · 结账资格待核':'实查普通 CCU · 结账资格待核'});
 }
 return {ships,starts,targets,edges,constraints,budget,input,now,historyBounds,historyDates};
}

const isEnteredUpgrade=edge=>edge.customOwned||edge.kind==='user'||edge.kind==='standard'&&!edge.planningEstimate;
function canUse(edge,scenario,constraints){
 if(edge.ruleRestricted||edge.available<=0||edge.kind==='market'&&!constraints.includeMarket)return false;
 if(scenario==='immediate')return edge.executable||edge.recentSale;
 if(scenario==='custom-supplement'&&isEnteredUpgrade(edge))return true;
 if(edge.kind==='user')return scenario==='estimate'||Boolean(constraints.inventoryMode)&&['historical','supplement'].includes(scenario);
 if(edge.planningEstimate)return ['estimate','supplement','custom-supplement'].includes(scenario);
 if(scenario==='current')return edge.executable;
 if(scenario==='waiting')return edge.executable||constraints.allowWaiting&&edge.scheduled;
 return edge.executable||constraints.allowWaiting&&(edge.scheduled||['history','gap','official','standard','buyback'].includes(edge.kind))||constraints.includeMarket&&edge.kind==='market';
}
const known=v=>!hasUnknown(v);
function pathAmounts(start,edges){
 let owned=emptyCost(),buyback=emptyCost(),official=emptyCost(),market=emptyCost(),historical=emptyCost(),unpriced=emptyCost(),additional=emptyCost(),upgrade=emptyCost(),confirmedAdditional=0;
 for(const e of edges){upgrade=plus(upgrade,e.value);if(e.kind==='owned')owned=plus(owned,e.value);else{additional=plus(additional,e.value);if(e.executable&&known(e.value))confirmedAdditional+=e.value.cents;}
  if(e.kind==='buyback')buyback=plus(buyback,e.value);else if(['official','standard'].includes(e.kind))official=plus(official,e.value);else if(e.kind==='market')market=plus(market,e.value);
  if(!e.executable&&['history','scheduled','user'].includes(e.kind))historical=plus(historical,e.value);if(hasUnknown(e.value))unpriced=plus(unpriced,e.value);
 }
 return {base:start.base,owned,buyback,official,market,historical,unpriced,confirmedAdditional,additional,total:plus(start.base,upgrade)};
}
function combined(routes){
 const keys=['base','owned','buyback','official','market','historical','unpriced','additional','total'];const sums=Object.fromEntries(keys.map(k=>[k,plus(...routes.map(r=>r.amounts[k]))]));
 return {...sums,confirmedAdditional:routes.reduce((s,r)=>s+r.amounts.confirmedAdditional,0)};
}

const allocationSignature=routes=>JSON.stringify(routes.map(route=>JSON.stringify([
 route.targetId,route.startId,route.edges.map(edge=>edge.id)
])).sort());
const limitedSku=edge=>edge.recentSale&&edge.stock!==null?edge.sku:null;

function observedStock(edges){
 const stock=new Map();
 for(const edge of edges){
  const sku=limitedSku(edge);
  if(sku!==null)stock.set(sku,Math.min(edge.stock,stock.get(sku)??Infinity));
 }
 return stock;
}

function allocationPlan({starts,targets,budget},routes,amounts,preferredUpgradeCount){
 const totalTargets=targets.reduce((sum,target)=>sum+target.quantity,0);
 const conditional=routes.some(route=>route.baseEstimated||route.edges.some(edge=>!edge.executable))||
  hasUnknown(amounts.total)||hasUnknown(amounts.additional);
 const edges=routes.flatMap(route=>route.edges);
 return {
  routes,...amounts,preferredUpgradeCount,completedTargets:routes.length,totalTargets,
  inventoryUsed:edges.filter(edge=>edge.kind==='owned').length,
  warbondPurchases:edges.filter(edge=>edge.kind!=='owned'&&isWarbond(edge)).length,
  lastResortCount:routes.filter(route=>route.lastResort).length,
  preferredCount:routes.filter(route=>starts.find(start=>start.id===route.startId)?.preference==='preferred').length,
  conditional,budgetConditional:budget!==null&&hasUnknown(amounts.additional)
 };
}

const compareCash=(a,b)=>Number(!known(a.additional))-Number(!known(b.additional))||a.additional.cents-b.additional.cents;
const compareTotal=(a,b)=>Number(!known(a.total))-Number(!known(b.total))||a.total.cents-b.total.cents;
const compareImmediate=(a,b)=>b.inventoryUsed-a.inventoryUsed||a.warbondPurchases-b.warbondPurchases||compareCash(a,b)||compareTotal(a,b);

function allocationCounts(routes){
 const starts=new Map(),edges=new Map(),targets=new Map();
 const increment=(counts,id)=>counts.set(id,(counts.get(id)||0)+1);
 for(const route of routes){
  increment(starts,route.startId);
  increment(targets,route.targetId);
  for(const edge of route.edges)increment(edges,edge.id);
 }
 return {starts,edges,targets};
}

function finishFleetSolution(n,solution,id,claim){
 const counts=allocationCounts(solution.routes);
 const usedStarts=Object.fromEntries(counts.starts),usedEdges=Object.fromEntries(counts.edges);
 const unfulfilledTargets=n.targets.map(target=>({
  targetId:target.id,ship:target.ship,quantity:target.quantity-(counts.targets.get(target.id)||0)
 })).filter(target=>target.quantity>0);
 const remaining=(asset,used,value)=>({
  id:asset.id,...value,quantity:asset.quantity-asset.consumed-used,reserved:asset.retained,used
 });
 const retainedAssets={
  starts:n.starts.map(start=>remaining(start,counts.starts.get(start.id)||0,{ship:start.ship,base:start.base})),
  ccus:n.edges.filter(edge=>edge.kind==='owned').map(edge=>
   remaining(edge,counts.edges.get(edge.id)||0,{from:edge.from,to:edge.to,value:edge.value})
  )
 };
 const purchases=solution.routes.flatMap(route=>route.edges.filter(edge=>edge.kind!=='owned').map(edge=>({
  ...edge,targetId:route.targetId,targetInstance:route.targetInstance
 })));
 return {...solution,id,usedStarts,usedEdges,retainedAssets,unfulfilledTargets,purchases,claim};
}

function groupInventoryCandidates(edges,starts,constraints){
 const required=new Set(Object.keys(constraints.requiredEdges||{}));
 for(const start of starts){
  if(Array.isArray(start.requiredEdgeIds))for(const id of start.requiredEdgeIds)required.add(String(id));
 }
 const groups=new Map(),poolByEdge=new Map();
 const candidates=edges.filter(edge=>{
  if(required.has(edge.id)||!(edge.kind==='owned'||edge.kind==='buyback'&&!known(edge.value)))return true;
  const key=JSON.stringify([
   edge.kind,edge.from,edge.to,edge.type,edge.pricing_type,known(edge.value)?edge.value.cents:null,edge.executable,edge.availableNow,edge.eligibilityConfirmed,
   edge.userConfirmed,edge.source,edge.source_url,edge.status,edge.verification,edge.insurance,
   edge.reference_value,edge.reference_kind,edge.conditions,edge.note,edge.sale_start_at,edge.sale_end_at
  ]);
  const pool=groups.get(key);
  if(pool){pool.push(edge);return false;}
  const first=[edge];
  groups.set(key,first);
  poolByEdge.set(edge.id,first);
  return true;
 });
 return {candidates,poolByEdge};
}

function missingConnections(orderedShips,starts,target,adj,isPreferred){
 if(target.msrp>=1000)return [];
 const startShips=new Set(starts.map(start=>start.ship)),targetShip=String(target.id);
 const fromStart=new Map([...startShips].map(ship=>[ship,0])),toTarget=new Map([[targetShip,0]]);
 const advance=(map,from,to,edge)=>{
  if(!map.has(from))return;
  const rank=map.get(from)+Number(isPreferred(edge));
  map.set(to,Math.max(map.get(to)??-1,rank));
 };
 const ships=orderedShips.filter(ship=>ship.msrp<=target.msrp&&ship.upgradeable!==false);
 for(const ship of ships)for(const edge of adj.get(String(ship.id))||[])advance(fromStart,edge.from,edge.to,edge);
 for(const ship of [...ships].reverse())for(const edge of adj.get(String(ship.id))||[])advance(toTarget,edge.to,edge.from,edge);
 const upstream=ships.filter(ship=>fromStart.has(String(ship.id)));
 const downstream=ships.filter(ship=>toTarget.has(String(ship.id)));
 const bridges=[];
 for(const a of upstream)for(const b of downstream){
  const from=String(a.id),to=String(b.id);
  if(b.msrp<=a.msrp||adj.get(from)?.some(edge=>edge.to===to))continue;
  bridges.push({from,to,direct:startShips.has(from)&&to===targetShip,referenceUsd:Math.round((b.msrp-a.msrp)*100)/100,rank:fromStart.get(from)+toTarget.get(to)});
 }
 return bridges.sort((a,b)=>b.rank-a.rank||a.referenceUsd-b.referenceUsd).slice(0,3).map(({rank,...connection})=>connection);
}

// Keep candidates from both cost orders when a joint state reaches its limit.
function shortlistFleetLabels(labels,limit,immediate){
 const byTotal=[...labels].sort((a,b)=>a.total.cents-b.total.cents||a.additional.cents-b.additional.cents||a.path.length-b.path.length);
 const byCash=[...labels].sort((a,b)=>a.additional.cents-b.additional.cents||a.total.cents-b.total.cents||a.path.length-b.path.length);
 const byAvailability=immediate?[...labels].sort((a,b)=>a.warbonds-b.warbonds||a.additional.cents-b.additional.cents||a.path.length-b.path.length):null;
 const chosen=new Set();
 for(let i=0;chosen.size<limit;i++){
  if(byAvailability&&chosen.size<limit)chosen.add(byAvailability[i]);
  if(chosen.size===limit)break;
  chosen.add(byTotal[i]);
  if(chosen.size<limit)chosen.add(byCash[i]);
 }
 return [...chosen];
}

function solveScenario(n,scenario,limits,{requireHistory=false,requireOwned=false,acceptAllocation=null,alreadyPreferred=false}={}){
 const {ships,starts,targets,constraints,budget}=n;
 const enabledEdges=n.edges.filter(edge=>canUse(edge,scenario,constraints));
 const {candidates:searchEdges,poolByEdge}=groupInventoryCandidates(enabledEdges,starts,constraints);
 const hasUnpricedEdges=searchEdges.some(edge=>!known(edge.value));
 const mode=constraints.inventoryMode;
 const requireEntered=scenario==='custom-supplement'&&!alreadyPreferred;
 const requirePreferred=requireHistory||requireOwned||requireEntered;
 const immediate=scenario==='immediate';
 const preferredKind=requireHistory?'history':requireEntered||mode==='custom'&&!immediate?'user':requireOwned||mode==='all'||immediate?'owned':null;
 const isPreferred=edge=>preferredKind==='user'?isEnteredUpgrade(edge):edge.kind===preferredKind;
 const demandCount=targets.reduce((sum,target)=>sum+target.quantity,0);
 const singleTarget=targets.length===1&&demandCount===1;
 const jointEstimate=demandCount>1&&enabledEdges.some(edge=>edge.planningEstimate);
 const compressedRoutes=jointEstimate||immediate||(scenario==='historical'&&demandCount>1&&enabledEdges.length>400);
 const sharedEdges=new Set(searchEdges.filter(edge=>edge.kind==='owned'||Object.hasOwn(constraints.requiredEdges||{},edge.id)||
  (poolByEdge.get(edge.id)||[edge]).reduce((sum,card)=>sum+card.available,0)<demandCount).map(edge=>edge.id));
 const orderedShips=[...ships.values()].sort((a,b)=>a.msrp-b.msrp);
 const startsById=new Map(starts.map(start=>[start.id,start]));
 const targetsWithRoutes=new Set(),gapsByTarget=new Map();
 const stats={pathVisits:0,searchVisits:0,dpStates:0};
 let frontier=[],completeCount=0,maxCompleted=0,knownPriceSearchComplete=true,searchComplete=true;

 // The known-price pass gets its own search budget. Missing prices cannot
 // push it out of the search or make an unpriced path look cheaper.
 const passes=hasUnpricedEdges?[searchEdges.filter(edge=>known(edge.value)),searchEdges]:[searchEdges];
 for(const [pass,edges] of passes.entries()){
 const conditionalPass=pass>0;
 const adj=new Map();
 for(const edge of edges){
  if(!adj.has(edge.from))adj.set(edge.from,[]);
  adj.get(edge.from).push(edge);
 }
 const candidates=new Map();
 let truncated=false,pathVisits=0,searchVisits=0,dpStates=0,passHasGap=false;
 for(const t of targets){const routes=[];
  if(!t.quantity){candidates.set(t.id,routes);continue;}
  const reachableToTarget=new Map([[t.ship,0]]);
  if(compressedRoutes||mode&&!singleTarget){
   for(const node of [...orderedShips].reverse()){
    const ship=String(node.id);
    for(const edge of adj.get(ship)||[]){
     if(!reachableToTarget.has(edge.to))continue;
     const rank=reachableToTarget.get(edge.to)+Number(isPreferred(edge));
     reachableToTarget.set(ship,Math.max(reachableToTarget.get(ship)??-1,rank));
    }
   }
  }
  for(const start of starts.filter(s=>s.available>0&&s.upgradeable!==false&&ships.get(s.ship).msrp<1000&&ships.get(t.ship).msrp<1000)){
   const route=[];const required=Array.isArray(start.requiredEdgeIds)?start.requiredEdgeIds.map(String):[];
   const simple=compressedRoutes||singleTarget&&(mode||!conditionalPass&&(scenario==='estimate'||hasUnpricedEdges));
   if(simple){
    // Joint routes may compete for finite cards, so only compare states with
    // the same shared inventory use. The allocator enforces fleet-wide counts.
    const mandatory=[...new Set(singleTarget?[...required,...Object.keys(constraints.requiredEdges||{})]:required)];
    const invalidQuantity=singleTarget&&Object.values(constraints.requiredEdges||{}).some(q=>!Number.isInteger(q)||q!==1);
    if(invalidQuantity||mandatory.some(id=>!edges.some(e=>e.id===id)))continue;
    const bits=new Map(mandatory.map((id,i)=>[id,1n<<BigInt(i)]));
    const preferredBit=1n<<BigInt(mandatory.length),unpricedBit=preferredBit<<1n,lastEstimateBit=unpricedBit<<1n;
    const complete=(preferredBit-1n)|(conditionalPass&&singleTarget?unpricedBit:0n);
    const emptyState={total:emptyCost(),additional:emptyCost(),path:[],assets:'',warbonds:0};
    const states=new Map([[start.ship,new Map([[0,new Map([[0n,[emptyState]]])]])]]);
    const accumulate=(amount,price)=>conditionalPass?plus(amount,price):{cents:amount.cents+price.cents,variables:{}};
    const betterCosts=(a,b)=>conditionalPass?dominates(a,b):a.total.cents<=b.total.cents&&a.additional.cents<=b.additional.cents&&(a.total.cents<b.total.cents||a.additional.cents<b.additional.cents);
    const better=(a,b)=>(!compressedRoutes||a.assets===b.assets)&&(!immediate||a.warbonds<=b.warbonds)&&betterCosts(a,b);
    const equivalent=(a,b)=>a.assets===b.assets&&(!immediate||a.warbonds===b.warbonds)&&(conditionalPass?sameCost(a.total,b.total)&&sameCost(a.additional,b.additional):a.total.cents===b.total.cents&&a.additional.cents===b.additional.cents);
    const noMoreSteps=(a,b)=>!compressedRoutes||a.path.length<=b.path.length;
    let stopped=false,pairStates=0;
    for(const node of orderedShips){
     if(stopped)break;
     if(String(node.id)===t.ship)break;
     for(const [steps,masks] of states.get(String(node.id))||[]){
      if(stopped)break;if(steps>=constraints.maxSteps)continue;
      for(const [mask,front] of masks){
       if(stopped)break;
       for(const state of front){
        if(stopped)break;
        if(state.path.length>=constraints.maxSteps)continue;
        for(const edge of adj.get(String(node.id))||[]){
         if(compressedRoutes?!reachableToTarget.has(edge.to):ships.get(edge.to).msrp>ships.get(t.ship).msrp)continue;
         // Two ordinary MSRP estimates telescope to a single identical bridge.
         if(jointEstimate&&edge.planningEstimate&&(mask&lastEstimateBit))continue;
         const preferred=isPreferred(edge),owned=edge.kind==='owned';
         const trackAsset=compressedRoutes?sharedEdges.has(edge.id)||preferred&&isEnteredUpgrade(edge):owned||preferred&&isEnteredUpgrade(edge);
         const next={
          total:accumulate(state.total,edge.value),additional:owned?state.additional:accumulate(state.additional,edge.value),
          path:[...state.path,edge],assets:trackAsset?state.assets+JSON.stringify(edge.id):state.assets,
          warbonds:state.warbonds+Number(!owned&&isWarbond(edge))
         };
         if(budget!==null&&next.additional.cents>budget)continue;
         const nextMask=(mask&~lastEstimateBit)|(bits.get(edge.id)||0n)|(preferred?preferredBit:0n)|
          (conditionalPass&&!known(edge.value)?unpricedBit:0n)|(jointEstimate&&edge.planningEstimate?lastEstimateBit:0n);
         const nextStep=compressedRoutes?0:steps+1;
         const dest=states.get(edge.to)||new Map(),bucket=dest.get(nextStep)||new Map(),old=bucket.get(nextMask)||[];
         if(old.some(s=>noMoreSteps(s,next)&&(better(s,next)||equivalent(s,next))))continue;
         let nextStates=[...old.filter(s=>!(noMoreSteps(next,s)&&(better(next,s)||equivalent(next,s)))),next];
         if(compressedRoutes&&nextStates.length>48){truncated=true;nextStates=shortlistFleetLabels(nextStates,48,immediate);}
         bucket.set(nextMask,nextStates);dest.set(nextStep,bucket);states.set(edge.to,dest);
         dpStates++;
         if((compressedRoutes?++pairStates:dpStates)>limits.dpStates){truncated=true;stopped=true;break;}
        }
       }
      }
     }
    }
    // The joint allocator enforces use of a preferred upgrade and any unknown-price
    // conditions across the fleet. Individual targets can use ordinary bridges.
    for(const finalMask of requirePreferred&&!jointEstimate?[complete|preferredBit]:preferredKind?[complete|preferredBit,complete]:[complete]){
     const masksToRead=jointEstimate?[finalMask,finalMask|lastEstimateBit]:[finalMask];
     if(conditionalPass&&!singleTarget)masksToRead.push(...masksToRead.map(mask=>mask|unpricedBit));
     const paths=[...(states.get(t.ship)?.values()||[])].flatMap(masks=>masksToRead.flatMap(mask=>masks.get(mask)||[])),front=[];
     for(const state of paths.sort((a,b)=>a.path.length-b.path.length)){
      if(front.some(s=>better(s,state)||equivalent(s,state)))continue;
      for(let i=front.length-1;i>=0;i--)if(better(state,front[i]))front.splice(i,1);
      front.push(state);
     }
     for(const state of front)routes.push({startId:start.id,targetId:t.id,startShip:start.ship,targetShip:t.ship,prefix:start.prefix,baseEstimated:start.baseEstimated,insurance:start.insurance,edges:state.path,amounts:pathAmounts(start,state.path),lastResort:start.preference==='last'});
    }
    continue;
   }
   function walk(at,usesUnpriced=false){
    if(++pathVisits>limits.paths){truncated=true;return;}if(at===t.ship){if((!conditionalPass||!singleTarget||usesUnpriced)&&required.every(id=>route.some(e=>e.id===id)))routes.push({startId:start.id,targetId:t.id,startShip:start.ship,targetShip:t.ship,prefix:start.prefix,baseEstimated:start.baseEstimated,insurance:start.insurance,edges:[...route],amounts:pathAmounts(start,route),lastResort:start.preference==='last'});return;}
    if(route.length>=constraints.maxSteps)return;
    const outgoing=adj.get(at)||[];
    const next=mode?outgoing.filter(edge=>reachableToTarget.has(edge.to)).sort((a,b)=>
     (reachableToTarget.get(b.to)+Number(isPreferred(b)))-(reachableToTarget.get(a.to)+Number(isPreferred(a)))||
     (b.to===t.ship)-(a.to===t.ship)
    ):[...outgoing].sort((a,b)=>(b.to===t.ship)-(a.to===t.ship));
    for(const e of next){if(ships.get(e.to).msrp>ships.get(t.ship).msrp)continue;route.push(e);walk(e.to,usesUnpriced||!known(e.value));route.pop();if(truncated)return;}
   }
   if(ships.get(start.ship).msrp<=ships.get(t.ship).msrp)walk(start.ship);
   if(truncated)break;
  }
  candidates.set(t.id,routes);
  if(routes.length)targetsWithRoutes.add(t.id);
  if(t.quantity&&!routes.length){passHasGap=true;const reachable=new Set(starts.filter(s=>s.available>0).map(s=>s.ship));let again=true;while(again){again=false;for(const e of edges)if(reachable.has(e.from)&&!reachable.has(e.to)){reachable.add(e.to);again=true;}}
   const blocked=n.edges.filter(e=>reachable.has(e.from)&&!canUse(e,scenario,constraints)&&ships.get(e.to).msrp<=ships.get(t.ship).msrp).slice(0,20).map(e=>({id:e.id,from:e.from,to:e.to,kind:e.kind,reason:!e.available?'库存无可用余量':e.kind==='market'&&!constraints.includeMarket?'市场候选未启用':!e.executable?'当前购买或资格未核实':'条件不满足'}));
   const targetShip=ships.get(t.ship);
   const connections=mode?missingConnections(orderedShips,starts.filter(s=>s.available>0&&s.upgradeable!==false),targetShip,adj,preferredKind?isPreferred:edge=>edge.kind==='owned'):[];
   gapsByTarget.set(t.id,{targetId:t.id,ship:t.ship,quantity:t.quantity,reachable:[...reachable],blocked,missingConnections:connections,message:targetShip.msrp>=1000?'仅限限时抢购，不支持 CCU 叠船：目录原价达到或超过 $1,000。':mode?'本场景缺少能衔接所选资产和目标船的完整路线。':scenario==='estimate'?'所选起点、目标或指定升级包无法按升值方向衔接，请检查型号和数量。':'当前没有已核实可购买的完整路线；可查看升级链估算。'});
  }
 }
 const demands=targets.flatMap(t=>Array.from({length:t.quantity},(_,i)=>({...t,instance:i+1}))).sort((a,b)=>a.priority-b.priority||(candidates.get(a.id).length-candidates.get(b.id).length));
 const availableStarts=new Map(starts.map(s=>[s.id,s.available])),availableEdges=new Map(n.edges.map(e=>[e.id,e.available]));
 const recentStock=observedStock(enabledEdges);
 const routes=[];
 function allocate(i,usesUnpriced=false,partial=false){
  if(++searchVisits>limits.search){truncated=true;return;}
  if(partial&&routes.length+demands.length-i<maxCompleted)return;
  if(i===demands.length){if(!routes.length||routes.length<maxCompleted||conditionalPass&&!usesUnpriced)return;for(const [id,qty] of Object.entries(constraints.requiredEdges||{})){if(!Number.isInteger(qty)||qty<1||!n.edges.some(e=>e.id===id))return;const used=routes.reduce((n,r)=>n+r.edges.filter(e=>e.id===id).length,0);if(used<qty)return;}const amounts=combined(routes);if(budget!==null&&amounts.additional.cents>budget)return;
   if(acceptAllocation&&!acceptAllocation(routes))return;
   const preferredUpgradeCount=routes.reduce((count,route)=>count+route.edges.filter(isPreferred).length,0);
   if(requirePreferred&&!preferredUpgradeCount)return;
   if(routes.length===demands.length)completeCount++;
   if(routes.length>maxCompleted){frontier=[];maxCompleted=routes.length;}
   const solution=allocationPlan(n,[...routes],amounts,preferredUpgradeCount);
   if(constraints.lastResortOnlyWhenNeeded&&frontier.length){const min=Math.min(...frontier.map(x=>x.lastResortCount));if(solution.lastResortCount>min)return;if(solution.lastResortCount<min)frontier=[];}
   if(frontier.length&&starts.some(s=>s.preference==='preferred')){const max=Math.max(...frontier.map(x=>x.preferredCount));if(solution.preferredCount<max)return;if(solution.preferredCount>max)frontier=[];}
   const sameGroup=s=>immediate?s.inventoryUsed===solution.inventoryUsed&&s.warbondPurchases===solution.warbondPurchases:
    preferredKind==='owned'?s.preferredUpgradeCount===preferredUpgradeCount:Boolean(s.preferredUpgradeCount)===Boolean(preferredUpgradeCount);
   if(frontier.some(s=>sameGroup(s)&&dominates(s,solution)))return;
   frontier=frontier.filter(s=>!sameGroup(s)||!dominates(solution,s));
   // Equal costs with different retained inventory remain distinct plans.
   const signature=allocationSignature(solution.routes);
   if(!frontier.some(s=>s.signature===signature))frontier.push({...solution,signature});if(frontier.length>5000){truncated=true;searchVisits=limits.search+1;}return;
  }
  const d=demands[i];for(const candidate of candidates.get(d.id)||[]){
   if(!availableStarts.get(candidate.startId))continue;
  // Grouped cards share a route shape, but each allocation uses the true
   // card ID, remaining quantity, and independent unknown price expression.
   const allocated=candidate.edges.map(edge=>{
    const pool=poolByEdge.get(edge.id)||[edge];
    return pool.find(card=>availableEdges.get(card.id)>0);
   });
   if(allocated.some(edge=>!edge||(recentStock.get(limitedSku(edge))??Infinity)<=0))continue;
   const changed=allocated.some((edge,index)=>edge!==candidate.edges[index]);
   const amounts=changed?pathAmounts(startsById.get(candidate.startId),allocated):candidate.amounts;
   availableStarts.set(candidate.startId,availableStarts.get(candidate.startId)-1);
   for(const edge of allocated){
    availableEdges.set(edge.id,availableEdges.get(edge.id)-1);
    const sku=limitedSku(edge);
    if(sku!==null)recentStock.set(sku,recentStock.get(sku)-1);
   }
   routes.push({...candidate,edges:allocated,amounts,targetInstance:d.instance});
   allocate(i+1,usesUnpriced||allocated.some(edge=>!known(edge.value)),partial);
   routes.pop();
   availableStarts.set(candidate.startId,availableStarts.get(candidate.startId)+1);
   for(const edge of allocated){
    availableEdges.set(edge.id,availableEdges.get(edge.id)+1);
    const sku=limitedSku(edge);
    if(sku!==null)recentStock.set(sku,recentStock.get(sku)+1);
   }
   if(searchVisits>limits.search)return;
  }
  if(partial)allocate(i+1,usesUnpriced,true);
 }
 const eligibleStarts=new Set();
 const allowPartial=Boolean(mode)||immediate;
 if(allowPartial)for(const routes of candidates.values())for(const route of routes)eligibleStarts.add(route.startId);
 const startCapacity=starts.reduce((sum,start)=>sum+(eligibleStarts.has(start.id)?start.available:0),0);
 if(!passHasGap&&demands.length&&(!allowPartial||startCapacity>=demands.length))allocate(0);
 if(allowPartial&&!singleTarget&&startCapacity>0&&maxCompleted<demands.length){
  const fullVisits=searchVisits;
  searchVisits=0;
  allocate(0,false,true);
  searchVisits+=fullVisits;
 }
 stats.pathVisits+=pathVisits;
 stats.searchVisits+=searchVisits;
 stats.dpStates+=dpStates;
 if(!conditionalPass)knownPriceSearchComplete=!truncated;
 if(truncated)searchComplete=false;
 }

 const truncated=!searchComplete;
 const gaps=[...gapsByTarget.values()].filter(gap=>!targetsWithRoutes.has(gap.targetId));
 const exact=frontier.filter(s=>known(s.total)&&known(s.additional));
 const pricedUsingPreferred=exact.filter(s=>s.preferredUpgradeCount>0);
 const priced=pricedUsingPreferred.length?pricedUsingPreferred:exact;
 const byTotal=[...priced].sort((a,b)=>a.total.cents-b.total.cents||a.additional.cents-b.additional.cents),byCash=[...priced].sort((a,b)=>a.additional.cents-b.additional.cents||a.total.cents-b.total.cents);
 const allKnown=frontier.every(s=>known(s.total)&&known(s.additional));let dual=null;
 if(allKnown&&byTotal.length){dual=priced.find(s=>sameCost(s.total,byTotal[0].total)&&sameCost(s.additional,byCash[0].additional))||null;}
 const exactSet=new Set(exact);
 frontier.sort((a,b)=>immediate?compareImmediate(a,b):Number(b.preferredUpgradeCount>0)-Number(a.preferredUpgradeCount>0)||Number(exactSet.has(b))-Number(exactSet.has(a))||a.total.cents-b.total.cents||a.additional.cents-b.additional.cents);
 const visible=frontier.slice(0,limits.display),resultIds=new Map(visible.map((s,i)=>[s,scenario+'-'+(i+1)]));
 const alternate=frontier[0]?.preferredUpgradeCount>0?frontier.find(s=>!s.preferredUpgradeCount):null;
 const inventoryThenCash=[...frontier].filter(plan=>known(plan.additional)).sort((a,b)=>b.inventoryUsed-a.inventoryUsed||compareCash(a,b)||compareTotal(a,b))[0];
 const independentTotal=[...exact].sort((a,b)=>compareTotal(a,b)||compareCash(a,b)||b.inventoryUsed-a.inventoryUsed)[0];
 for(const s of [byTotal[0],byCash[0],dual,alternate,inventoryThenCash,independentTotal])if(s&&!resultIds.has(s)){visible.push(s);resultIds.set(s,scenario+'-'+(visible.length));}
 const solutions=visible.map(solution=>finishFleetSolution(n,solution,resultIds.get(solution),truncated?'当前找到的非支配方案':solution.conditional?'已录入候选和假设下的条件非支配方案':'已录入候选、数量及约束下的非支配方案'));
 if(!gaps.length&&!solutions.length)gaps.push({message:'单条路线存在，但联合分配未闭合：起点船或 CCU 数量、保留条件或预算限制不足。'});
 const compared=solutions.slice(0,12);
 const alternateResult=solutions.find(s=>s.id===resultIds.get(alternate));
 if(alternateResult&&!compared.includes(alternateResult))compared[compared.length-1]=alternateResult;
 const thresholds=[];for(let i=0;i<compared.length;i++)for(let j=i+1;j<compared.length;j++){const conditions=priceThreshold(compared[i],compared[j]);if(conditions.length)thresholds.push({a:compared[i].id,b:compared[j].id,conditions});}
 return {scenario,found:!!solutions.length,searchComplete,truncated,...stats,completeAllocations:completeCount,frontierCount:frontier.length,displayTruncated:frontier.length>solutions.length,solutions,gaps,comparison:{dualMinimum:!truncated&&dual?resultIds.get(dual):null,totalMinimum:allKnown&&byTotal[0]?resultIds.get(byTotal[0]):null,cashMinimum:allKnown&&byCash[0]?resultIds.get(byCash[0]):null,knownTotalMinimum:resultIds.get(byTotal[0])||null,knownCashMinimum:resultIds.get(byCash[0])||null,knownPriceSearchComplete,conflict:allKnown&&!!exact.length&&!dual,unknownPrices:!allKnown,verifiedScope:'相同目标数量、保留条件、税前 USD 与本场景候选。未对两项成本设置权重。'},thresholds};
}
function samePriceStockAlternatives(n,scenario,limits){
 const baseline=scenario.solutions[0];
 scenario.samePriceAlternativeScope={candidateCount:0,checkedCount:0,displayedCount:0,searchComplete:true};
 if(!baseline||baseline.completedTargets!==baseline.totalTargets)return [];
 const visited=new Set(baseline.routes.flatMap(route=>[route.startShip,...route.edges.map(edge=>edge.to)]));
 const usedDirections=new Set(baseline.routes.flatMap(route=>route.edges.map(edge=>JSON.stringify([edge.from,edge.to,edge.kind,edge.type,edge.insurance]))));
 const value=id=>Math.round(n.ships.get(String(id)).msrp*100);
 const candidates=new Map();
 for(const edge of n.edges){
  if(!['owned','user'].includes(edge.kind)||!edge.available||edge.ruleRestricted||baseline.usedEdges[edge.id])continue;
  if(usedDirections.has(JSON.stringify([edge.from,edge.to,edge.kind,edge.type,edge.insurance])))continue;
  const fromShip=[...visited].find(id=>id!==edge.from&&value(id)===value(edge.from));
  if(!fromShip)continue;
  const key=JSON.stringify([edge.from,edge.to,edge.kind,edge.type,edge.insurance,known(edge.value)]);
  const previous=candidates.get(key);
  if(!previous||known(edge.value)&&edge.value.cents<previous.edge.value.cents)candidates.set(key,{edge,fromShip});
 }
 const alternatives=[];
 const allocations=new Set();
 const scope=scenario.samePriceAlternativeScope;
 scope.candidateCount=candidates.size;
 scope.searchComplete=candidates.size<=8;
 for(const {edge} of [...candidates.values()].slice(0,8)){
  const constrained={...n,constraints:{...n.constraints,requiredEdges:{...n.constraints.requiredEdges,[edge.id]:1}}};
  const replacement=route=>{
   const original=baseline.routes.find(item=>item.targetId===route.targetId&&item.targetInstance===route.targetInstance);
   const originalShips=original?[original.startShip,...original.edges.map(item=>item.to)]:[];
   return originalShips.includes(edge.from)?null:originalShips.find(id=>id!==edge.from&&value(id)===value(edge.from));
  };
  const isBranch=route=>route.edges.some(item=>item.id===edge.id)&&replacement(route);
  const result=solveScenario(constrained,'supplement',{...limits,paths:Math.min(limits.paths,50000),search:Math.min(limits.search,75000),dpStates:Math.min(limits.dpStates,100000),display:2},{requireOwned:true,acceptAllocation:routes=>routes.some(isBranch)});
  scope.checkedCount++;
  scope.searchComplete&&=result.searchComplete;
  const solution=result.solutions.find(plan=>plan.completedTargets===plan.totalTargets);
  if(!solution)continue;
  const branchRoute=solution.routes.find(isBranch);
  const replacedShip=branchRoute&&replacement(branchRoute);
  if(!replacedShip)continue;
  const allocation=JSON.stringify(solution.routes.map(route=>[route.targetId,route.targetInstance,route.startId,route.edges.map(item=>item.id)]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))));
  if(allocations.has(allocation))continue;
  allocations.add(allocation);
  alternatives.push({
   fromShip:replacedShip,viaShip:edge.from,requiredEdge:{id:edge.id,from:edge.from,to:edge.to,kind:edge.kind},solution,searchComplete:result.searchComplete,
   totalDifference:known(solution.total)&&known(baseline.total)?solution.total.cents-baseline.total.cents:null,
   additionalDifference:known(solution.additional)&&known(baseline.additional)?solution.additional.cents-baseline.additional.cents:null
  });
 }
 scope.displayedCount=alternatives.length;
 return alternatives;
}

function cheapestCompletePlan(solutions){
 const complete=solutions.filter(plan=>plan.completedTargets===plan.totalTargets);
 const priced=complete.filter(plan=>known(plan.total)&&known(plan.additional));
 return priced.sort((a,b)=>a.total.cents-b.total.cents||a.additional.cents-b.additional.cents)[0]||complete[0];
}

function addFlightPriceComparison(scenario,recompute){
 const baseline=cheapestCompletePlan(scenario.solutions);
 if(!baseline||!known(baseline.total)||!known(baseline.additional)||!baseline.routes.some(route=>
  route.edges.some(edge=>edge.kind==='history'&&edge.flightStage==='pre-flight')))return;

 const filtered=recompute();
 const alternative=cheapestCompletePlan(filtered.solutions);
 let alternativeSolutionId=null;
 if(alternative){
  const existing=scenario.solutions.find(plan=>plan.signature===alternative.signature);
  alternativeSolutionId=existing?.id||scenario.scenario+'-post-flight';
  if(!existing)scenario.solutions.push({...alternative,id:alternativeSolutionId});
 }
 scenario.flightPriceComparison={
  baselineSolutionId:baseline.id,alternativeSolutionId,
  searchComplete:scenario.searchComplete&&filtered.searchComplete
 };
}

const replaceableScenarios=new Set(['current','immediate','waiting','historical','estimate','supplement','custom-supplement']);

function replacementRoutes(n,scenario,request){
 const stale=()=>Error('舰队方案或库存已变化，请重新计算后再替换。');
 if(!Array.isArray(request.routes)||!request.routes.length||request.routes.length>24)throw stale();
 const targetInstances=new Set();
 const starts=new Map(n.starts.map(start=>[start.id,start]));
 const targets=new Map(n.targets.map(target=>[target.id,target]));
 const edges=new Map(n.edges.map(edge=>[edge.id,edge]));
 const routes=request.routes.map(item=>{
  const start=starts.get(item?.startId),target=targets.get(item?.targetId),instance=item?.targetInstance;
  if(!start||!target||start.upgradeable===false||n.ships.get(start.ship).msrp>=1000||n.ships.get(target.ship).msrp>=1000||
    !Number.isInteger(instance)||instance<1||instance>target.quantity||
    !Array.isArray(item.edgeIds)||item.edgeIds.length>n.constraints.maxSteps)throw stale();
  const key=JSON.stringify([target.id,instance]);
  if(targetInstances.has(key))throw stale();
  targetInstances.add(key);
  let at=start.ship;
  const path=item.edgeIds.map(id=>{
   const edge=edges.get(id);
   if(!edge||edge.from!==at||!canUse(edge,scenario,n.constraints))throw stale();
   at=edge.to;
   return edge;
  });
  if(at!==target.ship||start.requiredEdgeIds?.some(id=>!path.some(edge=>edge.id===String(id))))throw stale();
  return {
   startId:start.id,targetId:target.id,targetInstance:instance,startShip:start.ship,targetShip:target.ship,
   prefix:start.prefix,baseEstimated:start.baseEstimated,insurance:start.insurance,edges:path,
   amounts:pathAmounts(start,path),lastResort:start.preference==='last'
  };
 });
 const counts=allocationCounts(routes);
 for(const [id,usage] of counts.starts)if(usage>starts.get(id).available)throw stale();
 for(const [id,usage] of counts.edges)if(usage>edges.get(id).available)throw stale();
 const stock=observedStock(n.edges);
 for(const [id,usage] of counts.edges){
  const sku=limitedSku(edges.get(id));
  if(sku===null)continue;
  const left=stock.get(sku)-usage;
  if(left<0)throw stale();
  stock.set(sku,left);
 }
 for(const [id,quantity] of Object.entries(n.constraints.requiredEdges||{})){
  if(!Number.isInteger(quantity)||quantity<1||(counts.edges.get(id)||0)<quantity)throw stale();
 }
 if(n.budget!==null&&combined(routes).additional.cents>n.budget)throw stale();
 return routes;
}

function compareReplacement(left,right,objective){
 const cash=Number(left.cashUnknown)-Number(right.cashUnknown)||left.cash-right.cash;
 const total=Number(left.totalUnknown)-Number(right.totalUnknown)||left.total-right.total;
 if(objective==='immediate')return right.owned-left.owned||left.warbonds-right.warbonds||cash||total;
 if(objective==='inventoryCash')return right.owned-left.owned||cash||total;
 return objective==='additional'?cash||total:total||cash;
}

function priceReplacementPair(incoming,outgoing,fixedAmounts,budget,required,objective){
 let best;
 for(const first of incoming)for(const second of outgoing){
  if(required.some(id=>id!==first.id&&id!==second.id))continue;
  const firstOwned=first.kind==='owned',secondOwned=second.kind==='owned';
  const cash=fixedAmounts.additional.cents+(firstOwned?0:first.value.cents)+(secondOwned?0:second.value.cents);
  if(budget!==null&&cash>budget)continue;
  const firstUnknown=hasUnknown(first.value),secondUnknown=hasUnknown(second.value);
  const candidate={
   edges:[first,second],cash,total:fixedAmounts.total.cents+first.value.cents+second.value.cents,
   owned:Number(firstOwned)+Number(secondOwned),warbonds:Number(!firstOwned&&isWarbond(first))+Number(!secondOwned&&isWarbond(second)),
   cashUnknown:!firstOwned&&firstUnknown||!secondOwned&&secondUnknown,
   totalUnknown:firstUnknown||secondUnknown
  };
  if(!best||compareReplacement(candidate,best,objective)<0)best=candidate;
 }
 return best?.edges;
}

function replanReplacementSuffix(n,routes,routeIndex,stepIndex,incoming,scenario,objective){
 const route=routes[routeIndex],original=n.starts.find(asset=>asset.id===route.startId);
 const target=n.targets.find(item=>item.id===route.targetId);
 const prefix=route.edges.slice(0,stepIndex),remainingSteps=n.constraints.maxSteps-prefix.length-1;
 if(!incoming.length||remainingSteps<1)return null;
 const otherRoutes=routes.filter((_,index)=>index!==routeIndex);
 const edgeMap=new Map(n.edges.map(edge=>[edge.id,edge]));
 let best;
 for(const first of incoming){
  const fixedPath=[...prefix,first];
  const fixed=[...otherRoutes,{...route,edges:fixedPath,amounts:pathAmounts(original,fixedPath)}];
  const counts=allocationCounts(fixed).edges;
  if((counts.get(first.id)||0)>first.available)continue;
  const stock=observedStock(n.edges);
  for(const edge of fixed.flatMap(item=>item.edges)){
   const sku=limitedSku(edge);
   if(sku!==null)stock.set(sku,stock.get(sku)-1);
  }
  if([...stock.values()].some(quantity=>quantity<0))continue;
  const requiredEdges=Object.fromEntries(Object.entries(n.constraints.requiredEdges||{})
   .map(([id,quantity])=>[id,quantity-(counts.get(id)||0)]).filter(([,quantity])=>quantity>0));
  const requiredEdgeIds=(original.requiredEdgeIds||[]).map(String).filter(id=>!fixedPath.some(edge=>edge.id===id));
  const amounts=combined(fixed),budget=n.budget===null?null:n.budget-amounts.additional.cents;
  if(budget!==null&&budget<0)continue;
  const adjusted={...n,budget,starts:[{...original,ship:first.to,quantity:1,available:1,consumed:0,retained:0,
   base:emptyCost(),prefix:[],baseEstimated:false,requiredEdgeIds}],targets:[{...target,quantity:1}],
   edges:n.edges.map(edge=>({...edge,available:Math.min(edge.available-(counts.get(edge.id)||0),stock.get(limitedSku(edge))??Infinity)})),
   constraints:{...n.constraints,maxSteps:remainingSteps,requiredEdges}};
  const result=solveScenario(adjusted,scenario,{paths:8000,search:10000,dpStates:12000,display:8},
   {alreadyPreferred:fixed.some(item=>item.edges.some(isEnteredUpgrade))});
  for(const solution of result.solutions){
   const suffix=solution.routes[0]?.edges;
   if(!suffix?.length)continue;
   // Return the original normalized edge quantities and metadata for rendering
   // and subsequent swaps. Residual quantities are local to the suffix search.
   const path=[...fixedPath,...suffix.map(edge=>edgeMap.get(edge.id))];
   const fleet=combined([...otherRoutes,{...route,edges:path,amounts:pathAmounts(original,path)}]);
   const purchased=path.filter(edge=>edge.kind!=='owned');
   const candidate={path,cash:fleet.additional.cents,total:fleet.total.cents,
    cashUnknown:hasUnknown(fleet.additional),totalUnknown:hasUnknown(fleet.total),
    owned:path.length-purchased.length,warbonds:purchased.filter(isWarbond).length};
   if(!best||compareReplacement(candidate,best,objective)<0)best=candidate;
  }
 }
 return best?.path;
}

function replaceIntermediateShip(catalog,input,now){
 const {scenario,routeIndex,stepIndex,toShip,excludePreFlight,objective,nodes}=input.replacement||{};
 if(!replaceableScenarios.has(scenario))throw Error('请选择方案中的中间型号。');
 const reference=scenario==='estimate'&&Boolean(input.constraints?.inventoryMode);
 const planningInput=reference?{
  ...input,inventory:[],buybacks:[],offers:[],allowedStandard:[],
  constraints:{...input.constraints,inventoryMode:undefined,requiredEdges:undefined,autoStandard:true}
 }:input;
 const n=normalizeFleetInput(catalog,planningInput,now,{
  proposeStandard:['supplement','custom-supplement'].includes(scenario),
  excludePreFlight:excludePreFlight===true,includeRecent:scenario==='immediate'
 });
 const routes=replacementRoutes(n,scenario,input.replacement);
 const replacementObjective=objective??(scenario==='immediate'?'immediate':undefined);
 if(nodes!==undefined){
  if(toShip!=null||!Array.isArray(nodes)||nodes.length>120)throw Error('同价替换查询超过 120 个中间型号。');
  return {nodes:nodes.map(node=>({routeIndex:node.routeIndex,stepIndex:node.stepIndex,
   alternatives:findIntermediateReplacement(n,routes,scenario,node.routeIndex,node.stepIndex,undefined,replacementObjective).alternatives}))};
 }
 return findIntermediateReplacement(n,routes,scenario,routeIndex,stepIndex,toShip,replacementObjective);
}

function findIntermediateReplacement(n,routes,scenario,routeIndex,stepIndex,toShip,objective){
 if(!Number.isInteger(routeIndex)||routeIndex<0||!Number.isInteger(stepIndex)||stepIndex<0)throw Error('请选择方案中的中间型号。');
 const route=routes[routeIndex],incoming=route?.edges[stepIndex],outgoing=route?.edges[stepIndex+1];
 if(!outgoing)throw Error('仅可替换路线中的中间型号。');
 const start=n.starts.find(asset=>asset.id===route.startId),ship=incoming.to;
 const value=Math.round(n.ships.get(ship).msrp*100);
 const replacements=new Map();
 const kept=route.edges.filter((_,index)=>index!==stepIndex&&index!==stepIndex+1);
 const fixedRoutes=routes.map((item,index)=>index===routeIndex?{
  ...item,edges:kept,amounts:pathAmounts(start,kept)
 }:item);
 const fixedCounts=allocationCounts(fixedRoutes);
 const recentStock=observedStock(n.edges);
 for(const edge of fixedRoutes.flatMap(item=>item.edges)){
  const sku=limitedSku(edge);
  if(sku!==null)recentStock.set(sku,recentStock.get(sku)-1);
 }
 const fixedAmounts=combined(fixedRoutes);
 const baseAmounts=combined(routes);
 const required=new Set((start.requiredEdgeIds||[]).map(String).filter(id=>!kept.some(edge=>edge.id===id)));
 for(const [id,quantity] of Object.entries(n.constraints.requiredEdges||{})){
  if(quantity>(fixedCounts.edges.get(id)||0))required.add(id);
 }
 for(const edge of n.edges){
  if(!canUse(edge,scenario,n.constraints))continue;
  const side=edge.from===incoming.from?'incoming':edge.to===outgoing.to?'outgoing':null;
  if(!side)continue;
  const candidate=side==='incoming'?edge.to:edge.from;
  if(candidate===ship||toShip!=null&&String(toShip)!==candidate||
    Math.round(n.ships.get(candidate).msrp*100)!==value)continue;
  const pair=replacements.get(candidate)||{incoming:[],outgoing:[],suffixStarts:[]};
  if(side==='incoming')pair.suffixStarts.push(edge);
  if((fixedCounts.edges.get(edge.id)||0)<edge.available&&(recentStock.get(limitedSku(edge))??Infinity)>0)pair[side].push(edge);
  replacements.set(candidate,pair);
 }
 const delta=(from,to)=>known(from)&&known(to)?to.cents-from.cents:null;
 const alternatives=[];
 for(const [candidate,pair] of replacements){
  const replacement=priceReplacementPair(pair.incoming,pair.outgoing,fixedAmounts,n.budget,[...required],objective);
  const path=replacement?[...route.edges.slice(0,stepIndex),...replacement,...route.edges.slice(stepIndex+2)]:
   replanReplacementSuffix(n,routes,routeIndex,stepIndex,pair.suffixStarts,scenario,objective);
  if(!path)continue;
  const adjusted=routes.map((item,index)=>index===routeIndex?{
   ...item,edges:path,amounts:pathAmounts(start,path)
  }:item);
  const amounts=combined(adjusted);
  if(toShip!=null){
   const isPreferred=scenario==='estimate'?edge=>edge.kind==='history':
    scenario==='custom-supplement'||n.constraints.inventoryMode==='custom'?isEnteredUpgrade:edge=>edge.kind==='owned';
   const preferredCount=adjusted.reduce((sum,item)=>sum+item.edges.filter(isPreferred).length,0);
   const solution=allocationPlan(n,adjusted,amounts,preferredCount);
   solution.signature=allocationSignature(adjusted);
   return {solution:finishFleetSolution(n,solution,scenario+'-replacement','已按本方案的库存重新核对同价位替换')};
  }
  alternatives.push({
   ship:candidate,totalDifference:delta(baseAmounts.total,amounts.total),
   additionalDifference:delta(baseAmounts.additional,amounts.additional),
   upgradeSteps:path.slice(stepIndex,replacement?stepIndex+2:undefined).map(edge=>({
    from:edge.from,to:edge.to,type:historyPricingType(edge)??'UNKNOWN'
   }))
  });
 }
 if(toShip!=null)throw Error('该型号当前无法替换，请核对可用库存、指定升级包和购买条件。');
 return {alternatives:alternatives.sort((a,b)=>a.ship.localeCompare(b.ship,'en',{numeric:true}))};
}

function recommendationsFor(scenarios){
 const complete=scenarios.flatMap(scenario=>scenario.solutions.filter(plan=>plan.completedTargets===plan.totalTargets)
  .map(plan=>({scenario:scenario.scenario,plan})));
 const select=(row)=>row?{scenario:row.scenario,solutionId:row.plan.id}:null;
 const immediate=complete.filter(row=>row.scenario==='immediate'||row.scenario==='current')
  .sort((a,b)=>compareImmediate(a.plan,b.plan)||Number(b.scenario==='current')-Number(a.scenario==='current'))[0];
 const cash=complete.filter(row=>known(row.plan.additional))
  .sort((a,b)=>b.plan.inventoryUsed-a.plan.inventoryUsed||compareCash(a.plan,b.plan)||compareTotal(a.plan,b.plan))[0];
 const total=complete.filter(row=>known(row.plan.total))
  .sort((a,b)=>compareTotal(a.plan,b.plan)||compareCash(a.plan,b.plan)||b.plan.inventoryUsed-a.plan.inventoryUsed)[0];
 return {immediate:select(immediate),inventoryCash:select(cash),total:select(total)};
}

export function planFleet(catalog,input,{now=Date.now(),limits={}}={}){
 if(input.replacement!==undefined)return replaceIntermediateShip(catalog,input,now);
 const n=normalizeFleetInput(catalog,input,now),bounded={paths:200000,search:300000,dpStates:300000,display:40,...limits};
 const solve=(normalized,name,options={})=>{
  const scenario=solveScenario(normalized,name,bounded,options);
  if(['historical','supplement','custom-supplement','estimate'].includes(name))addFlightPriceComparison(scenario,()=>{
   const filtered=normalizeFleetInput(catalog,normalized.input,now,{proposeStandard:['supplement','custom-supplement'].includes(name),excludePreFlight:true});
   // A reference with no remaining historical legs may still use the normal
   // directory estimate. It remains conditional and retains its original costs.
   return solveScenario(filtered,name,bounded,{...options,requireHistory:false});
  });
  return scenario;
 };
 const scenarios=['current','waiting','historical',...(n.constraints.autoStandard?['estimate']:[])].map(name=>solve(n,name));
 if(catalog.recentUpgradeOffers?.length){
  const recent=normalizeFleetInput(catalog,input,now,{includeRecent:true});
  if(recent.edges.some(edge=>edge.recentSale))scenarios.push(solve(recent,'immediate'));
 }
 const inventoryMode=n.constraints.inventoryMode;
 const hasCurrentRoute=scenarios[0].solutions.some(solution=>solution.completedTargets===solution.totalTargets);
 if((inventoryMode==='all'||inventoryMode==='selected'&&!hasCurrentRoute)&&n.edges.some(edge=>edge.kind==='owned'&&edge.available>0&&!edge.ruleRestricted)){
  try{
   const proposed=normalizeFleetInput(catalog,input,now,{proposeStandard:true});
   const supplement=solve(proposed,'supplement',{requireOwned:true});
   if(supplement.found&&inventoryMode==='all'&&input.interactive!==true)supplement.samePriceAlternatives=samePriceStockAlternatives(proposed,supplement,bounded);
   if(supplement.found||supplement.truncated)scenarios.push(supplement);
  }catch(error){
   if(error.message!=='升级候选超过 6000 条')throw error;
   scenarios.push({scenario:'supplement',found:false,searchComplete:false,truncated:true,solutions:[],gaps:[{message:'自动补齐候选超过 6000 条，本次补齐比较未完成；当前、等待及历史库存路线仍保留。'}],comparison:{},thresholds:[]});
  }
 }
 const referenceMode=['all','custom'].includes(n.constraints.inventoryMode);
 const multipleTargets=n.targets.reduce((sum,target)=>sum+target.quantity,0)>1;
 const hasInventoryEdges=n.edges.some(edge=>edge.available>0&&!edge.ruleRestricted&&['owned','buyback','market','gap'].includes(edge.kind));
 const completeRoutes=()=>scenarios
  .filter(scenario=>inventoryMode!=='selected'||scenario.scenario!=='supplement')
  .flatMap(scenario=>scenario.solutions).filter(solution=>solution.completedTargets===solution.totalTargets);
 const hasCompleteRoute=completeRoutes().length>0;
 if(n.constraints.inventoryMode&&n.edges.some(edge=>edge.available>0&&!edge.ruleRestricted&&isEnteredUpgrade(edge))&&
    !completeRoutes().some(solution=>solution.routes.some(route=>route.edges.some(isEnteredUpgrade)))){
  try{
   const supplement=solve(normalizeFleetInput(catalog,input,now,{proposeStandard:true}),'custom-supplement');
   if(supplement.found||supplement.truncated)scenarios.push(supplement);
  }catch(error){
   if(error.message!=='升级候选超过 6000 条')throw error;
   scenarios.push({scenario:'custom-supplement',found:false,searchComplete:false,truncated:true,solutions:[],gaps:[{message:'自动补齐候选超过 6000 条，本次自定义补齐比较未完成。'}],comparison:{},thresholds:[]});
  }
 }
 if(referenceMode&&(multipleTargets||!hasCompleteRoute)&&!n.starts.some(start=>start.requiredEdgeIds?.length)){
  const needsFallback=!completeRoutes().length;
  // Keep the independent historical comparison, then estimate ordinary steps if it cannot close the route.
  const referenceInput={
   ...input,inventory:[],buybacks:[],offers:[],allowedStandard:[],
   constraints:{...n.constraints,inventoryMode:undefined,autoStandard:true}
  };
  let reference;
  if((multipleTargets||needsFallback||!hasInventoryEdges)&&n.edges.some(edge=>edge.kind==='history')){
   try{
    reference=solve(normalizeFleetInput(catalog,referenceInput,now),'estimate',{requireHistory:true});
   }catch(error){
    if(error.message!=='升级候选超过 6000 条')throw error;
   }
  }
  if(needsFallback&&!reference?.solutions.some(solution=>solution.completedTargets===solution.totalTargets)){
   reference=solve(normalizeFleetInput({...catalog,officialOffers:[]},referenceInput,now),'estimate');
  }
  if(reference?.found)scenarios.push(reference);
 }
 const historyRange={start:n.historyBounds.historyStart,end:n.historyBounds.historyEnd};
 const referenceScope=scenarios.some(scenario=>['supplement','custom-supplement'].includes(scenario.scenario))?'补齐建议使用现有库存、自定义 WB / CCU 或已授权普通 CCU，待补连接按目录差额估算，购买条件待核实。':referenceMode&&scenarios.some(scenario=>scenario.scenario==='estimate')?'另附升级路线参考，普通步骤按目录差额估算，购买条件待核实。':'';
 const flightScope=scenarios.some(scenario=>scenario.flightPriceComparison)?'另列排除已确认可飞前历史报价的对照，已拥有升级包按实际成本计算。':'';
 const immediateScope=scenarios.some(scenario=>scenario.scenario==='immediate')?'即时推荐按现有库存、核验时点可购的普通 CCU 和 WB 连接，结账资格与实际库存待核。':'';
 const scope=(n.constraints.autoStandard?'普通连接按官网目录差额估算，未核实当前购买资格和在售状态。':'普通补差只在明确授权的升级方向中采用。')+immediateScope+referenceScope+'历史 WB 与普通 CCU 仅采用 '+historyRange.start+' 至 '+historyRange.end+' 内有明确发售日期的记录。未记录限购数量的历史单价可用于多艘估算，实际可购数量与资格待核实。已拥有库存、回购和自定义 WB / CCU 不受此范围限制。'+flightScope;
 const appliedConstraints=n.constraints.inventoryMode?{...n.constraints}:{...input.constraints,...n.historyBounds};
 const variables=[...new Set([
  ...n.starts.flatMap(s=>Object.keys(s.base.variables)),...n.edges.flatMap(e=>Object.keys(e.value.variables)),
  ...scenarios.flatMap(scenario=>scenario.solutions.flatMap(solution=>Object.keys(solution.total.variables)))
 ])];
 return {schema:2,currency:'USD',taxIncluded:false,checkedAt:new Date(now).toISOString(),method:'有向无环升级网络 + 有限库存整数数量联合组合搜索 + 双成本 Pareto 非支配筛选',scope,historyRange,historyDates:n.historyDates,variables,scenarios,recommendations:recommendationsFor(scenarios),ships:catalog.ships.map(s=>({id:String(s.id),name:s.name,zh:s.zh,msrp:s.msrp})),input:{...input,constraints:appliedConstraints}};
}

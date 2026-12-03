import {normalizeOffer} from './public/sales-meta.js';
export const cents=v=>Math.round(Number(v)*100);
export function plan(catalog,input){
 const map=new Map(catalog.ships.map(x=>[x.id,x]));const from=map.get(input.from),to=map.get(input.to);
 if(!from||!to)throw Error('请选择有效的起始和目标飞船');
 if(from.msrp>=1000||to.msrp>=1000)return {found:false,message:'仅限限时抢购，不支持 CCU 叠船：目录原价达到或超过 $1,000。'};
 if(!(to.msrp>from.msrp))throw Error('目标飞船原价必须高于起始飞船');
 const money=(v,label)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>100000)throw Error(label+'必须是 0–100000 的有效金额');return cents(v);};
 const base=money(input.baseCost,'起始船实际花费'),tax=0;
 const custom=input.custom||[];if(!Array.isArray(custom)||custom.length>100)throw Error('自定义报价最多 100 条');
 const local=custom.map((x,i)=>{
 const a=map.get(x.from),b=map.get(x.to);if(!a||!b||!(b.msrp>a.msrp))throw Error('自定义升级必须连接两艘原价递增的飞船');
 if(!['WB','CCU'].includes(x.type))throw Error('报价类型必须为 CCU 或 WB');
 const p=money(x.price,'自定义报价');if(x.type==='WB'&&p>cents(b.msrp-a.msrp))throw Error('WB 报价不能高于标准升级差额');
 return {...x,price:p/100,id:'custom-'+i,source:'用户录入 · 未核验',verification:'user_reported',availability:'用户规划报价'};
 });
 const inventory=input.inventory||[];if(!Array.isArray(inventory)||inventory.length>5000)throw Error('库存最多 5000 条');
 const activeInventory=inventory.filter(row=>row.enabled!==false&&row.owned!==false&&row.kind!=='buyback'&&!['applied','consumed','buyback'].includes(row.status));
 const owned=activeInventory.flatMap((row,index)=>{
  if(row.price==null)return [];
  const {quantity,consumed=0,retained=0}=row;
  if(!Number.isInteger(quantity)||quantity<1||quantity>9999||
     !Number.isInteger(consumed)||consumed<0||!Number.isInteger(retained)||retained<0||consumed+retained>quantity)throw Error('库存数量无效');
  if(consumed+retained===quantity)return [];
  const a=map.get(row.from),b=map.get(row.to);
  if(!a||!b||b.msrp<=a.msrp)throw Error('库存升级型号无效');
  const price=money(row.price,'库存历史成本')/100;
  return [{...row,id:'owned-'+index,price,owned:true,source:'我的已持有库存',verification:'user_reported'}];
 });
 const excludedUnknownCosts=activeInventory.filter(row=>row.price==null&&(row.consumed??0)+(row.retained??0)<(row.quantity??1)).length;
 const objective=input.objective||'total';if(!['total','cash'].includes(objective))throw Error('无效规划策略');
 const maxSteps=Number(input.maxSteps||30);if(!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>100)throw Error('最多升级次数应为 1–100');
 const edges=[...(input.includeMarket===false?[]:catalog.offers),...local,...owned].map(x=>normalizeOffer(x)).filter(x=>x.owned||!input.currentSaleOnly||x.official_sale_status==='on_sale');
 const nodes=catalog.ships.filter(x=>x.msrp>=from.msrp&&x.msrp<=to.msrp).sort((a,b)=>a.msrp-b.msrp);
 const states=new Map([[from.id,Array.from({length:maxSteps+1})]]);states.get(from.id)[0]={score:0,cost:0,cash:0};
 for(const n of nodes){const paths=states.get(n.id);if(!paths)continue;
 const outgoing=edges.filter(x=>x.from===n.id);
 // Standard price differences are planning estimates, never verified sale offers.
 if(!input.currentSaleOnly&&n.upgradeable!==false)for(const target of nodes)if(target.msrp>n.msrp&&target.upgradeable!==false)outgoing.push(normalizeOffer({id:'standard-'+n.id+'-'+target.id,from:n.id,to:target.id,price:(cents(target.msrp)-cents(n.msrp))/100,type:'CCU',standardEstimate:true,source:'标准升级差额估算',note:'按两船原价之差计算；未确认该升级当前可购买。'}));
 for(let count=0;count<maxSteps;count++){const state=paths[count];if(!state)continue;for(const edge of outgoing){if(!map.has(edge.to))continue;const target=map.get(edge.to);if(target.msrp<=n.msrp||target.msrp>to.msrp||!Number.isFinite(edge.price)||edge.price<0)continue;
 const cost=cents(edge.price),cash=edge.owned?0:cost;const next={cost:state.cost+cost,cash:state.cash+cash,previous:state,edge};next.score=objective==='cash'?next.cash:next.cost+next.cash*tax/10000;const list=states.get(edge.to)||Array.from({length:maxSteps+1});const old=list[count+1];if(!old||next.score<old.score||(next.score===old.score&&(objective==='cash'?next.cost<old.cost:next.cash<old.cash))){list[count+1]=next;states.set(edge.to,list);}
 }}}
 const final=(states.get(to.id)||[]).filter(Boolean).sort((a,b)=>a.score-b.score||(objective==='cash'?a.cost-b.cost:a.cash-b.cash))[0];
 if(!final)return {found:false,message:'启用的库存与报价无法连接目标。请调整最多升级次数、报价来源或补全库存成本。'};
 const steps=[];let state=final;while(state.edge){const edge=state.edge;steps.unshift({...edge,fromShip:map.get(edge.from),toShip:map.get(edge.to),standard:(cents(map.get(edge.to).msrp)-cents(map.get(edge.from).msrp))/100,saving:(cents(map.get(edge.to).msrp)-cents(map.get(edge.from).msrp)-cents(edge.price))/100,additionalCost:edge.owned?0:edge.price});state=state.previous;}
 const upgrade=final.cost,subtotal=base+upgrade,taxAmount=Math.round(final.cash*tax/10000),original=cents(to.msrp),total=subtotal+taxAmount;
 return {found:true,steps,objective,additionalCash:(final.cash+taxAmount)/100,ownedCost:(final.cost-final.cash)/100,ownedSteps:steps.filter(x=>x.owned).length,excludedUnknownCosts,baseCost:base/100,upgradeCost:upgrade/100,taxAmount:taxAmount/100,total:total/100,subtotal:subtotal/100,original:original/100,saving:(original-total)/100,savingPercent:original?Math.round((original-total)/original*10000)/100:0,wbCash:steps.filter(x=>x.type==='WB'&&!x.owned).reduce((a,x)=>a+cents(x.price),0)/100,standardDifference:(original-cents(from.msrp))/100,unknownPricingSteps:steps.filter(x=>x.pricing_type==='UNKNOWN').length,unverifiedSaleSteps:steps.filter(x=>x.current_sale_status==='unknown').length,estimated:true,includesUserQuotes:steps.some(x=>x.id.startsWith('custom-'))};
}

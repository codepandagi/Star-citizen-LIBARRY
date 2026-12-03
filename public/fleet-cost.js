// All known values use integer cents. Missing prices are nonnegative variables.
export const emptyCost=()=>({cents:0,variables:{}});
export function cost(value,key){if(value===null||value===undefined||value==='')return {cents:0,variables:{[key]:1}};if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>10000000)throw Error('费用必须是有效非负金额或留空');return {cents:Math.round(value*100),variables:{}};}
export function plus(...values){const out=emptyCost();for(const v of values){out.cents+=v.cents;for(const [k,n]of Object.entries(v.variables))out.variables[k]=(out.variables[k]||0)+n;}return out;}
export const hasUnknown=v=>Object.keys(v.variables).length>0;
export const hasKnownCost=value=>!!value?.variables&&Number.isSafeInteger(value.cents)&&!hasUnknown(value);
export function compareFleetSolutions(a,b){
 const knownA=hasKnownCost(a.total),knownB=hasKnownCost(b.total);
 if(knownA!==knownB)return knownA?-1:1;
 const completed=(b.completedTargets??b.totalTargets??0)-(a.completedTargets??a.totalTargets??0);
 if(completed)return completed;
 if(!knownA)return 0;
 const total=a.total.cents-b.total.cents;
 if(total)return total;
 const cashA=hasKnownCost(a.additional),cashB=hasKnownCost(b.additional);
 return cashA&&cashB?a.additional.cents-b.additional.cents:Number(cashB)-Number(cashA);
}
export function formatCost(v){return (v.cents/100).toFixed(2)+Object.entries(v.variables).map(([k,n])=>' + '+(n===1?'':n+' × ')+k).join('');}
export function lessOrEqual(a,b){return a.cents<=b.cents&&[...new Set([...Object.keys(a.variables),...Object.keys(b.variables)])].every(k=>(a.variables[k]||0)<=(b.variables[k]||0));}
export const sameCost=(a,b)=>lessOrEqual(a,b)&&lessOrEqual(b,a);
export function dominates(a,b){return lessOrEqual(a.total,b.total)&&lessOrEqual(a.additional,b.additional)&&(!sameCost(a.total,b.total)||!sameCost(a.additional,b.additional));}
export function priceThreshold(a,b){
 const expressions=[];
 for(const [key,label]of [['total','累计成本'],['additional','新增支出']]){
  const x=a[key],y=b[key],variables=[...new Set([...Object.keys(x.variables),...Object.keys(y.variables)])].map(k=>[k,(x.variables[k]||0)-(y.variables[k]||0)]).filter(([,n])=>n);
  if(variables.length===1){const [variable,n]=variables[0];expressions.push({metric:label,variable,operator:n>0?'≤':'≥',usd:(y.cents-x.cents)/100/n,condition:'变量非负；此不等式表示前一个方案在该指标不高于后一个方案'});}
  else if(variables.length>1)expressions.push({metric:label,inequality:variables.map(([k,n])=>n+' × '+k).join(' + ')+' ≤ '+((y.cents-x.cents)/100).toFixed(2)});
 }
 return expressions;
}

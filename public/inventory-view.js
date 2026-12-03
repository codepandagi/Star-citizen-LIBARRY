const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const knownCost=value=>Number.isFinite(value)&&value>=0;
const quantity=row=>Number.isInteger(row.quantity)&&row.quantity>=0?row.quantity:1;

const inventoryReasons={
 "CSV 引号不完整": "CSV contains an unclosed quotation mark.",
 "需要 CSV 表格或 inventory / upgrades / items 数组，最多 5000 行": "Use CSV or an inventory, upgrades, or items array with at most 5,000 rows.",
 "回购或已应用记录，未作为库存导入": "This buyback or applied upgrade was skipped.",
 "船体无法唯一匹配": "No unique ship model matches.",
 "船体成本或数量无效": "Invalid ship cost or quantity.",
 "起点 / 终点无法唯一匹配，或不是递增升级": "Use exact ship names and a target with a higher catalog price.",
 "成本或数量无效": "Invalid cost or quantity.",
 "当前账户已变更，请刷新后重试。": "Your RSI account changed. Refresh and try again.",
 "请选择目录中的准确型号。": "Choose an exact model from the catalog.",
 "升级方向待核对": "Upgrade direction needs review.",
 "船体礼包未读取到船体内容": "No ship model was read from this pack.",
 "礼包中的船体待核对": "The ship in this pack needs review.",
 "用户库存导入": "Imported inventory",
 "用户手动录入": "Manual entry",
 "用户机库导出": "Imported hangar",
 "用户核对的 RSI 机库": "User-verified RSI hangar",
 "库存最多 5000 条": "Inventory is limited to 5,000 entries."
};

export function inventoryReason(value){
 const message=String(value??'');
 if(Object.hasOwn(inventoryReasons,message))return inventoryReasons[message];
 const separator=message.indexOf('：');
 if(separator>0){
  const reason=message.slice(0,separator);
  if(Object.hasOwn(inventoryReasons,reason))return inventoryReasons[reason]+' '+message.slice(separator+1);
 }
 return message;
}

export function inventoryInsuranceLabel(insurance,english=false){
 if(!english)return insurance.label;
 if(insurance.key==='unknown')return 'Insurance unrecorded';
 if(!insurance.key.startsWith('months-'))return insurance.label;
 const months=Number(insurance.key.slice(7));
 return months+(months===1?' month':' months');
}

export function inventoryInsurance(value){
 const text=String(value??'').trim();
 if(!text)return {key:'unknown',label:'保险未记录'};
 if(/^(?:lti|life\s*time(?:\s+insurance)?|终身(?:保险)?)$/i.test(text))return {key:'lti',label:'LTI'};
 const match=text.match(/^(\d+)\s*(months?|mo|个月|月|years?|年)(?:\s+insurance|\s*保险)?$/i);
 const months=typeof value==='number'||/^\d+$/.test(text)?Number(value):match?Number(match[1])*(/^(?:years?|年)$/i.test(match[2])?12:1):null;
 if(Number.isInteger(months)&&months>=0)return {key:'months-'+months,label:months+' 个月'};
 if(/^(?:unknown|n\/?a|未知|未记录|未注明)$/i.test(text))return {key:'unknown',label:'保险未记录'};
 return {key:'text-'+text.toLowerCase(),label:text};
}

export function groupInventoryEntries(entries){
 const groups=new Map();
 for(const {row,index} of entries){
  const insurance=inventoryInsurance(row.insurance);
  const type=String(row.pricing_type||row.type||'UNKNOWN').toUpperCase();
  const key=JSON.stringify([row.ship||'',row.from||'',row.to||'',type,insurance.key]);
  let group=groups.get(key);
  if(!group){
   group={key,ship:row.ship,from:row.from,to:row.to,type,insurance,members:[],quantity:0,enabledQuantity:0,prices:new Map()};
   groups.set(key,group);
  }
  const count=quantity(row),price=knownCost(row.price)?row.price:null;
  group.members.push({row,index});
  group.quantity+=count;
  if(row.enabled!==false)group.enabledQuantity+=count;
  group.prices.set(price,(group.prices.get(price)||0)+count);
 }
 return [...groups.values()].map(({prices,...group})=>({
  ...group,
  enabled:group.members.every(({row})=>row.enabled!==false),
  partial:group.members.some(({row})=>row.enabled!==false)&&group.members.some(({row})=>row.enabled===false),
  costs:[...prices].sort(([a],[b])=>(a??Infinity)-(b??Infinity)).map(([price,count])=>({price,quantity:count}))
 }));
}

export function inventoryCostDistribution(group,english=false){
 return group.costs.map(({price,quantity})=>(price===null?(english?'Unrecorded':'未记录'):usd.format(price))+(group.costs.length>1||group.quantity>1?' × '+quantity:'')).join(' · ');
}

export function inventoryCatalogPrice(row,ships){
 const price=id=>{
  const value=(ships.get(id)??ships.get(String(id)))?.msrp;
  return Number.isFinite(value)&&value>0?value:null;
 };
 if(row.ship)return price(row.ship);
 const from=price(row.from),to=price(row.to);
 return from!==null&&to!==null&&to>from?Math.round((to-from)*100)/100:null;
}

export const hasBuybackQuote=quote=>knownCost(quote?.amount)&&/^[A-Z]{3}$/.test(quote?.currency||'');
export function buybackDisplayPrices(row,ships,english=false){
 const quote=row.buyback_quote;
 if(hasBuybackQuote(quote)){
  const amount=quote.currency==='USD'?usd.format(quote.amount):
   new Intl.NumberFormat('en-US',{style:'currency',currency:quote.currency,currencyDisplay:'code'}).format(quote.amount);
  return {site:amount,estimate:''};
 }
 const reference=knownCost(row.reference_value)?row.reference_value:row.price;
 if(knownCost(reference))return {site:usd.format(reference)+(english?' · Page reference':' · 页面参考'),estimate:''};
 const difference=row.from&&row.to?inventoryCatalogPrice(row,ships):null;
 return {site:'',estimate:difference>0?usd.format(difference):''};
}

export function inventoryOtherTable(records,english=false){
 const rows=records.map(row=>{
  const items=(Array.isArray(row.items)?row.items:[]).map(item=>[item.name,item.kind].filter(Boolean).join(' · ')).join(english?', ':'、');
  return '<tr><td>'+escapeHTML(row.title)+'</td><td>'+escapeHTML(items)+'</td><td>'+escapeHTML(english?inventoryReason(row.reason):row.reason)+'</td></tr>';
 }).join('');
 return '<div class="table-wrap inventory-scroll"><table><thead><tr>'+(english?'<th>RSI item</th><th>Contents</th><th>Review status</th>':'<th>RSI 资产名称</th><th>内容</th><th>核对状态</th>')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
}

export function inventorySnapshotHTML(catalog,state,exportedAt=new Date().toISOString(),english=false){
 const t=(zh,en)=>english?en:zh;
 const ships=new Map(catalog.ships.map(ship=>[String(ship.id),ship]));
 const name=id=>(english?ships.get(String(id))?.name:ships.get(String(id))?.zh||ships.get(String(id))?.name)||id;
 const direction=row=>row.ship?name(row.ship):name(row.from)+' → '+name(row.to);
 const table=rows=>'<table><thead><tr>'+t('<th>型号 / 升级方向</th><th>属性</th><th>保险</th><th>数量</th><th>单价分布 / USD</th><th>已启用</th>','<th>Ship model / Upgrade direction</th><th>Pricing type</th><th>Insurance</th><th>Quantity</th><th>Unit costs / USD</th><th>Enabled</th>')+'</tr></thead><tbody>'+
  groupInventoryEntries(rows.map((row,index)=>({row,index}))).map(group=>'<tr><td>'+escapeHTML(direction(group))+'</td><td>'+escapeHTML(group.type)+'</td><td>'+escapeHTML(inventoryInsuranceLabel(group.insurance,english))+'</td><td>'+group.quantity+'</td><td>'+escapeHTML(inventoryCostDistribution(group,english))+'</td><td>'+group.enabledQuantity+'</td></tr>').join('')+'</tbody></table>';
 const buybacks=[...(state.buybacks||[]),...(state.buybackFleet||[]),...(state.buybackOther||[])];
 const buybackTable=buybacks.map(row=>{
  const {site,estimate}=buybackDisplayPrices(row,ships,english);
  return '<tr><td>'+escapeHTML(row.ship||row.from?direction(row):row.title)+'</td><td>'+quantity(row)+'</td><td>'+escapeHTML(site)+'</td><td>'+escapeHTML(estimate)+'</td></tr>';
 }).join('');
 return '<!doctype html><html lang="'+t('zh-CN','en')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+t('DSA 库存快照','DSA Inventory Snapshot')+'</title><style>body{font:16px/1.6 system-ui,sans-serif;margin:24px;color:#142c43}h1{font-size:26px}h2{margin-top:28px}table{border-collapse:collapse;width:100%;margin:12px 0}th,td{border:1px solid #bac9d5;padding:8px 12px;text-align:left}th{background:#edf3f8}p{color:#52677b}td{overflow-wrap:anywhere}@media print{body{margin:0}tr{break-inside:avoid}}</style><body><h1>'+t('DSA 库存快照','DSA Inventory Snapshot')+'</h1><p>'+t('导出时间','Exported at')+' '+escapeHTML(exportedAt)+'</p><h2>'+t('机库船体','Hangar Ships')+'</h2>'+table(state.fleet||[])+'<h2>'+t('已拥有升级包','Owned Upgrades')+'</h2>'+table(state.inventory||[])+(state.hangarOther?.length?'<h2>'+t('机库其它资产与待核对条目','Other Hangar Items and Review Entries')+'</h2>'+inventoryOtherTable(state.hangarOther,english):'')+'<h2>'+t('回购记录','Buybacks')+'</h2><table><thead><tr>'+t('<th>商品 / 升级方向</th><th>数量</th><th>RSI 页面报价</th><th>目录差额估算 / USD</th>','<th>Item / Upgrade direction</th><th>Quantity</th><th>RSI page price</th><th>Estimated catalog difference / USD</th>')+'</tr></thead><tbody>'+buybackTable+'</tbody></table></body></html>';
}

import {shipArt,upgradeArt} from './ccu-ship-art.js';
import {importInventory,applyConfirmedHangarCosts} from './inventory-model.js';
import {inventoryReason,inventoryInsuranceLabel,groupInventoryEntries,inventoryCostDistribution,inventorySnapshotHTML,inventoryCatalogPrice,buybackDisplayPrices,hasBuybackQuote,inventoryOtherTable} from './inventory-view.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function inventoryReference(row){if(Number.isFinite(row.reference_value)&&row.reference_value>=0)return row.reference_value;const m=String(row.cost_basis||'').match(/RSI 参考融船价值 ([0-9]+(?:\.[0-9]+)?)(?:$|\s)/);return m?Number(m[1]):null;}
const usdFormatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const usd=value=>Number.isFinite(value)?usdFormatter.format(value):'';
const knownCost=value=>Number.isFinite(value)&&value>=0;
const buybackTaxLabel={before_tax:'税前',tax_included:'含税',unknown:'税费口径未标明'};
const inventoryKeys={
 rows:'dsa-inventory',fleet:'dsa-fleet',buybacks:'dsa-buybacks',buybackFleet:'dsa-buyback-fleet',
 buybackOther:'dsa-buyback-other',hangarOther:'dsa-hangar-other'
};
const accountValid=value=>/^[a-f0-9]{64}$/.test(value||'');
const manual=row=>row?.source==='用户库存导入'||row?.source==='用户机库导出';
const usable=row=>row.needs_review!==true;
const pledgeId=id=>String(id||'').replace(/:\d+$/,'');
function readStoredInventory(storage){
 const state={account:null};
 try{
  const connection=JSON.parse(storage.getItem('dsa-rsi-connection')||'null');
  if(connection?.complete===true&&accountValid(connection.account_hash))state.account=connection.account_hash;
 }catch{}
 for(const [field,key] of Object.entries(inventoryKeys)){
  state[field]=[];
  try{
   const list=JSON.parse(storage.getItem(key)||'[]');
   if(Array.isArray(list)&&list.length<=10000)state[field]=state.account?list.filter(row=>row&&typeof row==='object'):
    ['rows','fleet'].includes(field)?list.filter(manual):[];
  }catch{}
 }
 return state;
}
function validBuybackOther(rows){
 return Array.isArray(rows)&&rows.length<=5000&&rows.every(row=>row&&typeof row.id==='string'&&row.id.trim()&&typeof row.title==='string'&&row.title.trim()&&[row.price,row.reference_value].every(value=>value===null||knownCost(value)))&&new Set(rows.map(row=>row.id)).size===rows.length;
}
export function mergeRSIInventoryState(previous,data){
 if(!/^[a-f0-9]{64}$/.test(data?.account_hash||'')||!Number.isFinite(Date.parse(data?.checked_at))||!Array.isArray(data.bays)||data.bays.length!==2||!['hangar','buyback'].every(bay=>data.bays.filter(b=>b?.bay===bay).length===1))throw Error('机库与回购尚未全部读取，原库存未覆盖。');
 for(const bay of data.bays){if(bay.account_hash!==data.account_hash||bay.checked_at!==data.checked_at||!Array.isArray(bay.accepted)||!Array.isArray(bay.fleet)||bay.accepted.length>5000||bay.fleet.length>5000||bay.accepted.some(r=>!r||typeof r.id!=='string'||typeof r.from!=='string'||typeof r.to!=='string')||bay.fleet.some(r=>!r||typeof r.id!=='string'||typeof r.ship!=='string'))throw Error('RSI 资产分类不完整，原库存未覆盖。');}
 const sameAccount=previous.account===data.account_hash;
 const old=sameAccount?previous:{rows:[],fleet:[],buybacks:[],buybackFleet:[]};
 const hangar=data.bays.find(b=>b.bay==='hangar'),buyback=data.bays.find(b=>b.bay==='buyback');
 const other=buyback.unclassifiedBuybackRows===undefined?(old.buybackOther??[]):buyback.unclassifiedBuybackRows;
 if(!validBuybackOther(other))throw Error('RSI 回购商品记录不完整，原库存未覆盖。');
 const buybackOther=other.map(({id,title,price,reference_value,buyback_quote})=>({id,title,price,reference_value,...(hasBuybackQuote(buyback_quote)?{buyback_quote}:{})}));
 const hangarOther=Array.isArray(hangar.hangarOther)?hangar.hangarOther.map(row=>({...row})):old.hangarOther??[];
 const pending=new Map(hangarOther.filter(row=>row.reason).map(row=>[row.id,row]));
 const present=new Set(hangar.observed_pledge_ids??[]);
 const counts=records=>{
  const count=new Map();
  for(const row of records){const id=pledgeId(row.id);count.set(id,(count.get(id)||0)+1);}
  return count;
 };
 const matchedShips=counts(hangar.fleet);
 for(const [id,count] of counts(old.fleet.filter(row=>!manual(row)&&row.manual_rsi!==true))){
  if(present.has(id)&&(matchedShips.get(id)??0)<count){
   if(!pending.has(id)){
    const oldShip=old.fleet.find(row=>pledgeId(row.id)===id);
    const other=hangarOther.find(row=>row.id===id);
    if(other){
     other.reason='礼包中的船体待核对';
     other.review_kind='ship';
    }else hangarOther.push({id,title:oldShip.pledge_title||oldShip.name||id,items:[],reason:'礼包中的船体待核对',review_kind:'ship'});
   }
   pending.set(id,hangarOther.find(row=>row.id===id));
  }
 }
 const keepCost=(incoming,existing,keys)=>{
  const priorById=new Map(existing.filter(row=>row.id&&!manual(row)).map(row=>[row.id,row]));
  return incoming.map(r=>{
   const prior=priorById.get(r.id);
   return prior&&keys.every(k=>prior[k]===r[k])?{...r,
    ...(prior.cost_basis==='用户保存的实际累计成本'?{price:prior.price,cost_basis:prior.cost_basis}:{})}:r;
  });
 };
 const owned=hangar.accepted.map(r=>({...r,source:'RSI My Hangar',verification:'rsi_hangar',status_checked_at:data.checked_at,cost_basis:r.cost_basis||'实际支付成本待核对'}));
 const corrected=new Set();
 const retained=(records,byPledge)=>records.flatMap(row=>{
  if(manual(row))return [row];
  const id=byPledge?pledgeId(row.id):row.id;
  const missing=pending.get(id);
  if(!missing)return [];
  if(row.manual_rsi===true&&row.pledge_title===missing.title){
   corrected.add(id);
   return [{...row,needs_review:false}];
  }
  return [{...row,needs_review:true}];
 });
 const manualBefore=previous.account===null?previous:null;
 const upgradeIds=new Set(owned.map(row=>row.id)),shipIds=new Set(hangar.fleet.map(row=>row.id));
 // No enable flag survives a sync (user, 2026-12-10): a coupon is used when a chain holds it.
 const unflag=({enabled,...row})=>row;
 const rows=[...keepCost(owned,old.rows,['from','to']),...retained(old.rows.filter(row=>!upgradeIds.has(row.id)),false),...(manualBefore?.rows??[]).filter(manual)].map(unflag);
 const fleet=[...keepCost(hangar.fleet.map(r=>({...r,source:'RSI My Hangar',verification:'rsi_hangar',status_checked_at:data.checked_at,owned:true})),old.fleet,['ship']),
  ...retained(old.fleet.filter(row=>!shipIds.has(row.id)),true),...(manualBefore?.fleet??[]).filter(manual)].map(unflag);
 return {
  rows,fleet,
  buybacks:buyback.accepted.map(r=>({...r,source:'RSI My Hangar',verification:'rsi_buyback',status_checked_at:data.checked_at,kind:'buyback',owned:false})),
  buybackFleet:buyback.fleet.map(r=>({...r,source:'RSI My Hangar',verification:'rsi_buyback',status_checked_at:data.checked_at,owned:false})),
  buybackOther,hangarOther:hangarOther.filter(row=>!corrected.has(row.id)),account:data.account_hash
 };
}
// Publish a complete two-bay state once. On a quota/session-storage error restore
// previous keys before exposing new arrays or dispatching any planner event.
export function commitRSIInventoryState(storage,session,state,previous,checkedAt){
 const patch={'dsa-inventory-before-sync':JSON.stringify(previous),
  ...Object.fromEntries(Object.entries(inventoryKeys).map(([field,key])=>[key,JSON.stringify(state[field]??[])])),
  'dsa-rsi-connection':JSON.stringify({account_hash:state.account,checked_at:checkedAt,
   unmatched:state.hangarOther?.filter(row=>row.reason).length??0,complete:true,method:'readonly-rsi'})};
 const before=Object.fromEntries(Object.keys(patch).map(key=>[key,storage.getItem(key)])),active=session.getItem('dsa-inventory-active');
 try{for(const [key,value] of Object.entries(patch))storage.setItem(key,value);session.setItem('dsa-inventory-active','1');}catch(error){for(const [key,value] of Object.entries(before)){try{if(value===null)storage.removeItem(key);else storage.setItem(key,value);}catch{}}try{if(active===null)session.removeItem('dsa-inventory-active');else session.setItem('dsa-inventory-active',active);}catch{}throw Error('无法保存完整同步结果，原库存已保留。'+String(error?.message||''));}
}
export function installInventory(catalog,onChange){
 const english=document.documentElement?.lang==='en';
 const t=(zh,en)=>english?en:zh;
 const labels=english?{before_tax:'Before tax',tax_included:'Tax included',unknown:'Tax basis unspecified'}:buybackTaxLabel;
 const reason=message=>english?inventoryReason(message):message;
 const link=document.createElement('link');link.rel='stylesheet';link.href='/inventory.css';document.head.append(link);
 let rows,fleet,buybacks,buybackFleet,buybackOther,hangarOther,activeAccount,preview=null;
 function loadStored(){
  ({rows,fleet,buybacks,buybackFleet,buybackOther,hangarOther,account:activeAccount}=readStoredInventory(localStorage));
  if(!validBuybackOther(buybackOther))buybackOther=[];
  const migrated=applyConfirmedHangarCosts({inventory:rows,fleet});
  // The old per-row enable switches have been retired. Verified RSI pledges
  // each represent one item; manual imports retain their reported quantities.
  const unflagged=({enabled,...row})=>row;
  fleet=migrated.fleet.map(unflagged);
  rows=migrated.inventory.map(unflagged).map(row=>{
   const pledge=row.source==='RSI My Hangar'&&row.verification==='rsi_hangar'&&row.id&&Number.isFinite(Date.parse(row.status_checked_at));
   return pledge&&row.quantity!==1?{...row,quantity:1}:row;
  });
 }
 loadStored();
 const map=new Map(catalog.ships.map(s=>[s.id,s]));const title=id=>{const ship=map.get(id);return (english?ship?.name:ship?.zh||ship?.name)||id;};
 const reviewModels=catalog.ships.map(ship=>'<option value="'+e(ship.name)+'" label="'+e(english?ship.name:ship.zh||ship.name)+'"></option>').join('');
 const $=s=>document.querySelector(s);let filter={query:'',category:'all',type:'all',sort:'saving'};
 const originalPrice=row=>inventoryCatalogPrice(row,map);
 function saving(row){
  const original=originalPrice(row);
  return original!==null&&knownCost(row.price)?Math.round((original-row.price)*100)/100:null;
 }
 const visible=(r,category)=>{const q=filter.query.trim().toLowerCase();return (filter.category==='all'||filter.category===category)&&(['other','review'].includes(category)||filter.type==='all'||String(r.type||r.pricing_type||'UNKNOWN')===filter.type)&&(!q||[r.ship&&map.get(r.ship)?.zh,r.from&&map.get(r.from)?.zh,r.to&&map.get(r.to)?.zh,map.get(r.ship)?.name,map.get(r.from)?.name,map.get(r.to)?.name,r.pledge_title,r.title,...(Array.isArray(r.items)?r.items.map(item=>item.name):[])].filter(Boolean).join(' ').toLowerCase().includes(q));};
 let upgradeGroups=[];
 const firstKnownCost=group=>group.costs.find(part=>knownCost(part.price))?.price??null;
 const sortedGroups=entries=>groupInventoryEntries(entries).sort((a,b)=>filter.sort==='cost'?(firstKnownCost(a)??Infinity)-(firstKnownCost(b)??Infinity):filter.sort==='name'?String(title(a.ship||a.to)).localeCompare(String(title(b.ship||b.to))):(saving({...b,price:firstKnownCost(b)})??-Infinity)-(saving({...a,price:firstKnownCost(a)})??-Infinity));
 const groupSaving=(group,showQuantity=true)=>group.costs.map(part=>{
  const value=saving({...group,price:part.price});
  return (value===null?'—':usd(value))+(showQuantity&&(group.costs.length>1||group.quantity>1)?' × '+part.quantity:'');

 }).join(' · ');

  // A distribution wraps between its parts, never inside one figure.
  const parts=text=>text.includes(' · ')?text.split(' · ').map(part=>`<span class="inventory-cost-part">${e(part)}</span>`).join(' · '):e(text);
  // What was paid, as one figure: a single cost as it is, several costs as a distribution.
  const unitCost=group=>group.costs.length===1?(knownCost(group.costs[0].price)?usd(group.costs[0].price):t('未记录','Unrecorded')):parts(inventoryCostDistribution(group,english));
  const icon={ship:'<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  // A distribution wraps between its parts, never inside one figure.
    layers:'<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>'};
  const svg=(name,size=18)=>`<svg class="hangar-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon[name]}</svg>`;
  const plusIcon=()=>`<svg class="hangar-plus" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  // The hangar is one page (user's reference, 2026-12-10): its title with the two main buttons, the RSI
  // sync folded into one bar (filled in by rsi-sync.js through the two slots), the filters, the ships
  // and the upgrades as two blocks, then everything else folded: buybacks, other items, entries to
  // review, the file import and the manual entry.
  $('#wb').insertAdjacentHTML('afterbegin',`<section class="hangar" data-no-translate>
<div class="hangar-head"><div><p class="eyebrow">MY HANGAR / RSI SYNC</p><h2>${t("我的机库","My Hangar")}</h2></div><div class="actions hangar-actions"><span class="hangar-sync-action" data-hangar-sync-action></span><button id="inventory-export">${t("导出库存快照","Export inventory snapshot")}</button></div></div>
<div class="hangar-sync" data-hangar-sync></div>
<div class="hangar-filters">
<label class="hangar-search">${t("搜索","Search")}<input id="inventory-search" type="search" placeholder="${t("中文 / English / 升级方向","Ship name or upgrade direction")}"></label>
<label>${t("分类","Category")}<select id="inventory-category"><option value="all">${t("全部资产","All assets")}</option><option value="ship">${t("机库船体","Hangar ships")}</option><option value="upgrade">${t("机库升级包","Hangar upgrades")}</option><option value="other">${t("机库其它资产","Other hangar items")}</option><option value="review">${t("机库待核对","Unmatched hangar entries")}</option><option value="buyback">${t("回购","Buybacks")}</option></select></label>
<label>${t("属性","Pricing type")}<select id="inventory-type"><option value="all">${t("全部","All")}</option><option value="WB">WB</option><option value="CCU">${t("普通 CCU","Standard CCU")}</option><option value="UNKNOWN">${t("未确认","Unconfirmed")}</option></select></label>
<label>${t("排序","Sort by")}<select id="inventory-sort"><option value="saving">${t("节省金额","Savings")}</option><option value="cost">${t("成本从低到高","Cost, low to high")}</option><option value="name">${t("名称","Name")}</option></select></label>
</div>
<section class="hangar-block" id="inventory-fleet-block"><h3 class="hangar-block-title">${svg('ship')}<span>${t("我的飞船机库","My Hangar Ships")}</span> <small id="inventory-fleet-count"></small><button type="button" class="hangar-add-toggle" data-hangar-toggle="inventory-add" aria-expanded="false" aria-controls="inventory-add">${plusIcon()}${t("录入整船","Add a ship")}</button></h3><form id="inventory-add" class="hangar-form hangar-entry" data-kind="ship" hidden><label>${t("船型","Ship")}<select name="name">${options()}</select></label><label>${t("单件已付 / USD","Price paid per ship / USD")}<input name="price" type="number" min="0" max="100000" step="0.01" required></label><label>${t("数量","Quantity")}<input name="quantity" type="number" min="1" max="9999" value="1" required></label><label>${t("保险","Insurance")}<select name="insurance"><option value="">${t("未记录","Not recorded")}</option><option value="LTI">LTI</option>${[120,60,36,24,12,6,3,1].map(months=>`<option value="${months}">${t(`${months} 个月`,`${months} months`)}</option>`).join('')}</select></label><button type="submit">${t("加入机库","Add to hangar")}</button><p role="status"></p></form><div id="inventory-fleet"></div></section>
<section class="hangar-block" id="inventory-upgrade-block"><h3 class="hangar-block-title">${svg('layers')}<span>${t("机库升级包","Hangar upgrades")}</span> <small id="inventory-upgrade-count"></small><span class="hangar-block-meta" id="inventory-summary"></span><button type="button" class="hangar-add-toggle" data-hangar-toggle="inventory-add-upgrade" aria-expanded="false" aria-controls="inventory-add-upgrade">${plusIcon()}${t("录入升级包","Add an upgrade")}</button></h3><form id="inventory-add-upgrade" class="hangar-form hangar-entry" data-kind="upgrade" hidden><label>${t("起始飞船","Starting ship")}<select name="from">${options()}</select></label><label>${t("目标飞船","Target ship")}<select name="to">${options()}</select></label><label>${t("属性","Pricing type")}<select name="type"><option value="UNKNOWN">${t("未确认","Unconfirmed")}</option><option value="WB">WB</option><option value="CCU">${t("普通 CCU","Standard CCU")}</option></select></label><label>${t("单件已付 / USD","Price paid per unit / USD")}<input name="price" type="number" min="0" max="100000" step="0.01" required></label><label>${t("数量","Quantity")}<input name="quantity" type="number" min="1" max="9999" value="1" required></label><button type="submit">${t("加入机库","Add to hangar")}</button><p role="status"></p></form><div id="inventory-list"></div></section>
<details class="hangar-bar" id="inventory-buyback-section"><summary>${t("回购记录","Buyback entries")} <small id="inventory-buyback-count"></small></summary><div class="hangar-bar-body" id="inventory-buybacks"></div></details>
<details class="hangar-bar" id="inventory-other-section" hidden><summary>${t("机库其它资产","Other hangar items")} <small id="inventory-other-count"></small></summary><div class="hangar-bar-body" id="inventory-other"></div></details>
<details class="hangar-bar" id="inventory-review-section" hidden><summary>${t("机库待核对条目","Unmatched hangar entries")} <small id="inventory-review-count"></small></summary><datalist id="inventory-review-models">${reviewModels}</datalist><div class="hangar-bar-body" id="inventory-review"></div></details>
<p id="inventory-review-status" role="status"></p>
<details class="hangar-bar"><summary>${t("备用：CSV / JSON 文件导入","Import a CSV or JSON backup")}</summary><div class="hangar-bar-body">
<p>${t("已有旧库存备份时可在这里导入；RSI 同步无需经过 CCU Game。导入前先校对匹配结果。支持 CSV 和 JSON 数组（或 inventory / upgrades / items 数组）。无法识别的行会列出原因。","Import a previous inventory backup and review the matches before saving. Import accepts CSV, a JSON array, or an inventory, upgrades, or items array. Unmatched rows show the reason they were skipped.")}</p>
<p><code>from,to,price,quantity,type,status</code>${t("：起始船、目标船、单件已付成本（USD）、数量、WB/CCU/UNKNOWN、hangar/buyback/applied。也接受 CCU Game 的 count / pledge / isBuyback / title / insurance，以及 fromShip / toShip、cost / paid、qty，以及明确的“起始船 to 目标船”标题。CCU Game 的 pledge 作为导出成本保留，可能是融船金额，不能自动等同现金支出；请核对来源。缺少金额的记录按未知成本参与规划。"," — Starting ship, target ship, unit price paid (USD), quantity, WB/CCU/UNKNOWN, and hangar/buyback/applied. CCU Game fields and exact “starting ship to target ship” titles are also supported. Check whether its pledge amount is the melt value or the amount paid. Blank amounts are treated as unknown.")}</p>

<p>${t("导出文件字段若不同，请先按上述表头整理。不会根据折扣金额推断 WB，也不会按船名模糊匹配。","If your export uses different fields, rename them to match these headers. Use exact ship names and an explicit pricing type.")}</p>
<label>${t("选择库存 CSV / JSON","Choose inventory CSV or JSON")}<input id="inventory-file" type="file" accept=".csv,.json,text/csv,application/json"></label>
<label>${t("或粘贴导出内容","Or paste the export")}<textarea id="inventory-text" rows="3" placeholder="${t("粘贴升级包 CSV / JSON","Paste upgrade CSV or JSON")}"></textarea></label>
<div class="actions"><button id="inventory-preview">${t("校对导入","Review import")}</button><button id="inventory-commit" disabled>${t("将校对结果加入库存","Add reviewed entries to inventory")}</button></div>
<div id="inventory-import-status" role="status"></div></div></details>

</section>`);

 $('#market').closest('label').insertAdjacentHTML('beforebegin',`<label class="check"><input id="use-inventory" type="checkbox" checked> ${t("使用我的已持有库存","Use my owned inventory")}</label><div class="field-row"><label>${t("规划策略","Planning objective")}<select id="plan-objective"><option value="total">${t("最低累计成本","Lowest total cost")}</option><option value="cash">${t("最低新增支付","Lowest new spending")}</option></select></label><label>${t("最多升级次数","Maximum upgrade steps")}<input id="plan-max-steps" type="number" min="1" max="100" value="30" required></label></div><p class="muted">${t("已持有升级包只计历史成本，不再计新资金或税费。规划不会消耗、应用或扣除库存；多个方案共用同一库存时需自行分配。","Owned upgrades count toward the total cost at the amount already paid. Planning leaves your inventory intact.")}</p>`);
 for(const id of ['use-inventory','plan-objective','plan-max-steps'])$('#'+id).oninput=onChange;
 function options(){return catalog.ships.filter(s=>s.msrp>0).map(s=>`<option value="${e(s.id)}">${!english&&s.zh&&s.zh!==s.name?e(s.zh)+' · ':''}${e(s.name)}</option>`).join('');}
 function notify(renderUI=true){window.dispatchEvent(new CustomEvent('dsa-inventory-active',{detail:{rows:rows.filter(usable)}}));if(renderUI)render();onChange();window.dispatchEvent(new CustomEvent('dsa-inventory-changed'));}
 function save(renderUI=true){localStorage.setItem('dsa-fleet',JSON.stringify(fleet));localStorage.setItem('dsa-buyback-fleet',JSON.stringify(buybackFleet));localStorage.setItem('dsa-buyback-other',JSON.stringify(buybackOther));localStorage.setItem('dsa-buybacks',JSON.stringify(buybacks));localStorage.setItem('dsa-inventory',JSON.stringify(rows));notify(renderUI);}
 function render(){
  renderBuybacks();
  renderOther();
  const currentRows=rows.filter(usable),currentFleet=fleet.filter(usable);
  const assets=sortedGroups(fleet.map((row,index)=>({row,index})).filter(({row})=>usable(row)&&visible(row,'ship')));
  const shipCount=currentFleet.reduce((n,r)=>n+r.quantity,0);
  $('#inventory-fleet-count').textContent=t(`${shipCount} 艘`,shipCount+(shipCount===1?' ship':' ships'));
  $('#inventory-fleet-block').hidden=!['all','ship'].includes(filter.category);
  $('#inventory-fleet').innerHTML=assets.length?assets.map(group=>{
   const ship=map.get(group.ship),reference=originalPrice(group),name=e(title(group.ship));
   // The upgrades of a ship are the coupons in the hangar that leave it.
   const inUse=currentRows.filter(r=>r.from===group.ship).reduce((n,r)=>n+r.quantity,0);
   const records=group.members.map(({row,index})=>`<div class="inventory-member"><span>${e(row.pledge_title||row.id||ship?.name)} · ${knownCost(row.price)?usd(row.price):t('未记录','Unrecorded')} × ${row.quantity??1}</span><button type="button" data-base="${index}">${t("用作起始船","Use as starting ship")}</button></div>`).join('');
   const origin=group.members.length===1?group.members[0].row.pledge_title:null;
   // The line under the name names the pledge when it says more than the title does, then the count.
   const pledge=origin&&![ship?.name,ship?.zh,title(group.ship)].includes(origin)?origin:!english&&ship?.name&&ship.name!==title(group.ship)?ship.name:'';
   // Cost and quantity are two figures (user, 2026-12-10): the cost is what one ship was paid for.
   return `<article class="hangar-ship"><span class="hangar-ship-art">${shipArt(ship)}</span><div class="hangar-ship-body"><b class="hangar-ship-name">${name}</b><small class="hangar-ship-sub">${parts(`${pledge?pledge+' · ':''}×${group.quantity}`)}</small><p class="hangar-ship-stats inventory-cost-readonly"><span>${t("成本","Cost")} <strong>${unitCost(group)}</strong></span><span>${t("数量","Quantity")} <strong>${group.quantity}</strong></span><span class="inventory-saving">${t("节省","Savings")} <strong>${parts(groupSaving(group,group.costs.length>1))}</strong></span></p><small class="hangar-ship-meta">${parts(`${t("目录原价","Catalog price")} ${usd(reference)} · ${inventoryInsuranceLabel(group.insurance,english)} · ${t("升级包","Upgrades")} ${inUse}${english?'':' 个'}`)}</small></div>${group.members.length===1?`<div class="hangar-ship-actions"><button type="button" data-base="${group.members[0].index}">${t("用作起始船","Use as starting ship")}</button></div>`:''}${group.members.length>1?`<details class="inventory-members"><summary>${t(`查看 ${group.members.length} 条原始记录`,`View original records (${group.members.length})`)}</summary>${records}</details>`:''}</article>`;
  }).join(''):'';
  const priced=currentRows.filter(r=>knownCost(r.price));
  const upgradeCount=currentRows.reduce((n,r)=>n+r.quantity,0),showUpgrades=['all','upgrade'].includes(filter.category);
  $('#inventory-upgrade-count').textContent=t(`${upgradeCount} 个`,upgradeCount+(upgradeCount===1?' item':' items'));
  $('#inventory-summary').innerHTML=`<span>${t("已付合计","Known cost")} <b>${priced.length?usd(priced.reduce((n,r)=>n+r.price*r.quantity,0)):''}</b></span>`;
  upgradeGroups=sortedGroups(rows.map((row,index)=>({row,index})).filter(({row})=>usable(row)&&visible(row,'upgrade')));
  $('#inventory-upgrade-block').hidden=!showUpgrades;$('#inventory-list').hidden=!showUpgrades;
  $('#inventory-list').innerHTML=upgradeGroups.length?`<div class="table-wrap inventory-scroll"><table><thead><tr><th>${t("起点 → 目标","Starting ship → Target ship")}</th><th class="hangar-type">${t("属性","Pricing type")}</th><th>${t("成本","Cost")}</th><th>${t("数量","Quantity")}</th><th>${t("节省","Savings")}</th></tr></thead><tbody>${upgradeGroups.map((group,index)=>{
   const sources=[...new Set(group.members.map(({row})=>reason(row.source||'用户手动录入')))].join(' / ');
   // Cost and quantity are two figures; the line names the coupon's source and insurance.
   return `<tr><td class="hangar-route"><span class="hangar-route-art">${upgradeArt(map.get(group.from),map.get(group.to))}</span><span><b><span class="hangar-route-name">${e(title(group.from))}</span> → <span class="hangar-route-name">${e(title(group.to))}</span></b><small class="hangar-route-sub">${parts(sources+" · "+inventoryInsuranceLabel(group.insurance,english))}</small></span></td><td class="hangar-type" data-label="${t("属性","Pricing type")}">${e(group.type)}</td><td class="inventory-cost-readonly" data-label="${t("成本","Cost")}">${unitCost(group)}</td><td class="inventory-quantity" data-label="${t("数量","Quantity")}"><b>${group.quantity}</b></td><td class="inventory-saving" data-label="${t("节省","Savings")}">${parts(groupSaving(group,group.costs.length>1))}</td></tr>`;
  }).join('')}</tbody></table></div>`:`<p class="empty">${rows.length?t('没有符合筛选条件的升级包','No upgrades match these filters.'):t('尚未同步机库。可使用上方只读同步，或直接前往升级规划器定制路线。','Sync your hangar above or open Upgrade Planner to build a route.')}</p>`;

 }
 function renderOther(){
  const items=hangarOther.filter(row=>!row.reason&&visible(row,'other'));
  $('#inventory-other-section').hidden=!items.length;
  $('#inventory-other-count').textContent=t(`${items.length} 条`,String(items.length));
  $('#inventory-other').innerHTML=items.length?inventoryOtherTable(items,english):'';
  const review=hangarOther.filter(row=>row.reason&&visible(row,'review'));
  const reviewSection=$('#inventory-review-section');
  reviewSection.hidden=!review.length;
  $('#inventory-review-count').textContent=t(`${review.length} 条`,String(review.length));
  $('#inventory-review').innerHTML=review.map(row=>{
   const upgrade=reviewIsUpgrade(row);
   const shipField=(name,label)=>`<label>${label}<input name="${name}" list="inventory-review-models" placeholder="${t("搜索船名","Search ship name")}" required></label>`;
   return `<form class="inventory-review-form" data-review-id="${e(row.id)}">
    <div><b>${e(row.title)}</b><small>${e(reason(row.reason))}</small></div>
    ${upgrade?shipField('from',t('起始船','Starting ship'))+shipField('to',t('目标船','Target ship'))+
     `<label>${t('价格属性','Pricing type')}<select name="type"><option value="UNKNOWN">${t('未确认','Unconfirmed')}</option><option value="WB">WB</option><option value="CCU">${t('普通 CCU','Standard CCU')}</option></select></label>`:shipField('ship',t('船型','Ship model'))}
    <label>${t("已付金额 / USD","Amount paid / USD")}<input name="price" type="number" min="0" max="100000" step="0.01" placeholder="${t("可留空","Optional")}"></label>
    <button type="submit">${t("确认并加入库存","Confirm and add to inventory")}</button>
   </form>`;
  }).join('');
 }
 function reviewIsUpgrade(row){return row.review_kind==='upgrade'||row.review_kind==null&&/升级|起点|终点/.test(row.reason);}
 $('#inventory-review').onsubmit=event=>{
  event.preventDefault();
  const form=event.target,status=$('#inventory-review-status');
  const record=hangarOther.find(row=>row.reason&&row.id===form.dataset.reviewId);
  if(!record)return;
  try{
   const values=Object.fromEntries(new FormData(form));
   const upgrade=reviewIsUpgrade(record);
   if(!upgrade){
    const knownIndexes=new Set(fleet.filter(row=>usable(row)&&pledgeId(row.id)===record.id).map(row=>row.id));
    let index=0;
    while(knownIndexes.has(record.id+':'+index))index++;
    values.id=record.id+':'+index;
    values.type='ship';
   }else values.id=record.id;
   const result=importInventory(JSON.stringify([values]),catalog);
   const entry=(upgrade?result.accepted:result.fleet)[0];
   if(!entry)throw Error(result.issues[0]?.reason||'请选择目录中的准确型号。');
   const connection=JSON.parse(localStorage.getItem('dsa-rsi-connection')||'null');
   if(connection?.account_hash!==activeAccount||!Number.isFinite(Date.parse(connection.checked_at)))throw Error('当前账户已变更，请刷新后重试。');
   const corrected={...entry,source:'用户核对的 RSI 机库',verification:'user_reported',manual_rsi:true,
    pledge_title:record.title,owned:true,cost_basis:entry.price===null?'用户核对，实付未填':'用户保存的实际累计成本'};
   const previous={rows,fleet,buybacks,buybackFleet,buybackOther,hangarOther,account:activeAccount};
   const next={...previous,hangarOther:hangarOther.filter(row=>row.id!==record.id)};
   if(upgrade)next.rows=[...rows.filter(row=>row.id!==record.id),corrected];
   else next.fleet=[...fleet.filter(row=>usable(row)||pledgeId(row.id)!==record.id),corrected];
   commitRSIInventoryState(localStorage,sessionStorage,next,previous,connection.checked_at);
   ({rows,fleet,hangarOther}=next);
   const pendingLink=document.querySelector('#rsi-sync-preview a[href="#inventory-review-section"]');
   if(pendingLink){
    const remaining=hangarOther.filter(row=>row.reason).length;
    if(remaining)pendingLink.textContent=t(`填写待核对条目（${remaining}）`,`Review unmatched entries (${remaining})`);
    else pendingLink.parentElement.remove();
   }
   notify();
   status.textContent=t('已加入库存。','Added to inventory.');
  }catch(error){status.textContent=reason(error.message);}
 };
 function renderBuybacks(){
  const panel=$('#inventory-buybacks');panel.closest('details').hidden=!['all','buyback'].includes(filter.category);
  const items=[...buybacks.map(r=>({...r,label:title(r.from)+' → '+title(r.to),record:t('升级包','Upgrade')})),...buybackFleet.map(r=>({...r,label:title(r.ship),record:t('船体','Ship')})),...buybackOther.map(r=>({...r,label:r.title,quantity:1,record:t('商品','Item')}))].filter(r=>visible(r,'buyback'));
  $('#inventory-buyback-count').textContent=t(`${items.length} 条`,String(items.length));
  const emptyMessage=activeAccount?t('已同步，回购清单为空。','Synced. Your buyback list is empty.'):t('尚未同步回购记录','No buybacks have been synced.');
  panel.innerHTML=items.length?`<div class="table-wrap inventory-scroll"><table><thead><tr><th>${t("回购条目","Buyback item")}</th><th>${t("类型","Type")}</th><th>${t("数量","Quantity")}</th><th>${t("RSI 页面报价","RSI page price")}</th><th>${t("目录差额估算 / USD","Estimated catalog difference / USD")}</th></tr></thead><tbody>${items.map(r=>{
   const {site,estimate}=buybackDisplayPrices(r,map,english);
   const tax=hasBuybackQuote(r.buyback_quote)&&labels[r.buyback_quote.tax_basis];
   return `<tr><td>${r.from&&r.to?'<span class="hangar-buyback-art">'+upgradeArt(map.get(r.from),map.get(r.to))+'</span>':''}${e(r.label)}</td><td>${r.record}</td><td>${e(r.quantity)}</td><td${tax?` title="${e(tax)}"`:''}>${e(site)}</td><td>${e(estimate)}</td></tr>`;
  }).join('')}</tbody></table></div>`:`<p class="empty">${buybacks.length+buybackFleet.length+buybackOther.length?t('没有符合筛选条件的回购记录','No buybacks match these filters.'):emptyMessage}</p>`;
 }

  // Each block files its own row (user, 2026-12-10): a whole ship into 我的飞船机库, an upgrade into
  // 机库升级包. Both go through the hangar's import check and take the shape of a row of the hangar
  // export, so a sync keeps them. The result is said once: the top toast on /ccu, a status line
  // inside the form on the extension's page.
  // The /ccu workbench is optional: the sync extension ships this module without it (see rsi-bridge/build-package.mjs),
  // so it is loaded only when its page is open.
  const workbench=()=>import('./ccu-workbench.js').catch(()=>null);
  const tell=(form,message)=>{const status=form.querySelector('[role=status]');if(!document.querySelector('.ccu-workbench')){if(status)status.textContent=message;return;}workbench().then(m=>m?m.notify(message,{hold:3200}):status&&(status.textContent=message));};
  const entry=(form,ship)=>{form.onsubmit=ev=>{ev.preventDefault();const target=ev.target,data=Object.fromEntries(new FormData(target));
   try{
    const result=importInventory(JSON.stringify([{...data,...(ship?{type:'ship'}:{})}]),catalog);
    const added=ship?result.fleet:result.accepted;
    if(!added[0])throw Error(result.issues[0]?.reason||'请选择目录中的准确型号。');
    const list=ship?fleet:rows;
    if(list.length+added.length>5000)throw Error('库存最多 5000 条');
    list.push(...added);save();target.reset();tell(target,t('已加入机库','Added to hangar'));
   }catch(err){tell(target,reason(err.message));}
  };};
  entry($('#inventory-add'),true);entry($('#inventory-add-upgrade'),false);
  // The button in a block title opens that block's form and closes it again.
  const reveal=(button,form)=>{button.onclick=()=>{form.hidden=!form.hidden;button.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden){form.scrollIntoView({block:'nearest'});form.querySelector('select,input')?.focus();}};};
  reveal($('[data-hangar-toggle="inventory-add"]'),$('#inventory-add'));reveal($('[data-hangar-toggle="inventory-add-upgrade"]'),$('#inventory-add-upgrade'));
  // Another tool on the page (the CCU page's ticket card, 「加入机库」) files one owned upgrade the
  // same way the form does: the import check decides, and the stock list and the planners see it at once.
  // Optional call: the window stub used by the unit tests can only dispatch.
  window.addEventListener?.('dsa-inventory-add-upgrade',event=>{
    const upgrade=event.detail?.upgrade,done=event.detail?.done;
    try{
      if(!upgrade||typeof upgrade!=='object')throw Error('需要一条升级记录');
      if(rows.length>=5000)throw Error('库存最多 5000 条');
      const result=importInventory(JSON.stringify([upgrade]),catalog);
      if(result.issues.length)throw Error(result.issues[0].reason);
      rows.push(...result.accepted);save();
      done?.({ok:true});
    }catch(err){done?.({ok:false,error:reason(err.message)});}
  });
 $('#inventory-file').onchange=async ev=>{const file=ev.target.files[0];if(!file)return;if(file.size>4*1024*1024){$('#inventory-import-status').textContent=t('请选择小于 4 MB 的升级包导出文件','Choose an inventory export smaller than 4 MB.');return;}$('#inventory-text').value=await file.text();preview=null;$('#inventory-commit').disabled=true;};
 $('#inventory-text').oninput=()=>{preview=null;$('#inventory-commit').disabled=true;};
 $('#inventory-preview').onclick=()=>{try{preview=importInventory($('#inventory-text').value,catalog);$('#inventory-import-status').innerHTML=`<p>${english?`Read ${preview.total} rows. Matched ${preview.accepted.length} upgrades and ${preview.fleet.length} ships. Skipped ${preview.issues.length} rows. Review before saving.`:`读取 ${preview.total} 行，匹配 ${preview.accepted.length} 条升级包、${preview.fleet.length} 条船体，跳过 ${preview.issues.length} 条。请核对后加入。`}</p><div class="inventory-scroll">${preview.fleet.slice(0,100).map(r=>`<p>${t('船体：','Ship: ')}${e(title(r.ship))} × ${r.quantity} · ${usd(r.price)}</p>`).join('')}${preview.accepted.slice(0,100).map(r=>`<p>${e(title(r.from))} → ${e(title(r.to))} · ${usd(r.price)} × ${r.quantity} · ${e(r.type)}</p>`).join('')}${preview.issues.slice(0,100).map(r=>`<p>${t(`第 ${r.row} 行：`,`Row ${r.row}: `)}${e(reason(r.reason))}</p>`).join('')}</div>`;$('#inventory-commit').disabled=!(preview.accepted.length+preview.fleet.length);}catch(err){preview=null;$('#inventory-commit').disabled=true;$('#inventory-import-status').textContent=reason(err.message);}};
 $('#inventory-commit').onclick=()=>{if(!preview)return;if(rows.length+preview.accepted.length>5000){$('#inventory-import-status').textContent=t('合并后超过 5000 条，请拆分整理','This import would exceed the 5,000-entry limit.');return;}rows.push(...preview.accepted);fleet.push(...preview.fleet);save();preview=null;$('#inventory-commit').disabled=true;$('#inventory-import-status').textContent=t('导入完成，同一文件请勿重复导入。','Import complete. Import each file only once.');$('#inventory-text').value='';};
 $('#inventory-search').oninput=ev=>{filter.query=ev.target.value;render();};for(const field of ['category','type','sort'])$('#inventory-'+field).onchange=ev=>{filter[field]=ev.target.value;if(field==='category'&&filter.category==='buyback')$('#inventory-buyback-section').open=true;if(field==='category'&&filter.category==='other')$('#inventory-other-section').open=true;if(field==='category'&&filter.category==='review')$('#inventory-review-section').open=true;render();};
 $('#inventory-fleet').onclick=ev=>{
  const base=ev.target.closest('[data-base]');
  if(base){const row=fleet[+base.dataset.base];if(!row||!usable(row))return;window.dispatchEvent(new CustomEvent('dsa-select-start',{detail:{...row}}));workbench().then(m=>m?.openPane('planner'));}
 };
 $('#inventory-export').onclick=()=>{
  const html=inventorySnapshotHTML(catalog,{inventory:rows.filter(usable),fleet:fleet.filter(usable),buybacks,buybackFleet,buybackOther,hangarOther},undefined,english);
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  const download=document.createElement('a');download.href=url;download.download=t('DSA-库存快照.html','DSA-inventory-snapshot.html');download.click();
  setTimeout(()=>URL.revokeObjectURL(url),10000);
 };
 render();
 // A sync or import in another tab can change the units available to an open plan.
 const storageKeys=new Set([...Object.values(inventoryKeys),'dsa-rsi-connection']);
 let reloadTimer;
 window.addEventListener?.('storage',event=>{
  if(event.storageArea!==localStorage || (event.key!==null && !storageKeys.has(event.key)))return;
  clearTimeout(reloadTimer);
  reloadTimer=setTimeout(()=>{loadStored();notify();},0);
 });
 // The automatic solver only accepts increasing catalog values. Owned historical
 // coupons keep their exact direction in the hangar and manual chain.
 const automaticRow=row=>usable(row) && map.get(row.to)?.msrp>map.get(row.from)?.msrp;
 function addShips(ids){
  if(fleet.length+ids.length>5000)throw Error(t('机库最多 5000 条','The hangar holds up to 5000 entries'));
  const result=importInventory(JSON.stringify(ids.map(ship=>({type:'ship',ship,quantity:1}))),catalog);
  if(result.issues.length)throw Error(reason(result.issues[0].reason));
  const next=[...fleet,...result.fleet];
  localStorage.setItem('dsa-fleet',JSON.stringify(next));fleet=next;notify();
 }
 return {addShips,getFleetInput:({historical=false}={})=>({inventory:rows.filter(historical?usable:automaticRow).map(x=>({...x})),fleet:fleet.filter(usable).map(x=>({...x})),buybacks:buybacks.map(x=>({...x}))}),replaceFromRSI(data){
   const previous={rows,fleet,buybacks,buybackFleet,buybackOther,hangarOther,account:activeAccount};

   const next=mergeRSIInventoryState(previous,data);
   commitRSIInventoryState(localStorage,sessionStorage,next,previous,data.checked_at);
   ({rows,fleet,buybacks,buybackFleet,buybackOther,hangarOther,account:activeAccount}=next);notify();
   return next;
  },getPlanInput:()=>({inventory:$('#use-inventory').checked?rows.filter(automaticRow):[],objective:$('#plan-objective').value,maxSteps:Number($('#plan-max-steps').value)})};
}

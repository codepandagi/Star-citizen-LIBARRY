import {shipPriceChangeNotice} from './ships.js';
import{installShipPriceHistory,loadShipPriceHistory,renderHistoryLegend}from'./ship-price-history.js';
import {installTicketDesk} from './ccu-ticket-desk.js';
import {installWorkbench, notify} from './ccu-workbench.js';
import {recentUpgradeOffers,couponExtras,defaultSelection,editionLabel,isDefaultSelection,historyMark,installPriceControls,loadPriceDraft,normalizeSelection,personalQuote,quoteFromPrices,renderPriceControl,resolveShipPrice,savePriceDraft,upgradeDifference,warbondAvailable} from './ccu-price-draft.js';
import {installCCUSearch} from './ccu-search.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(n,c='USD')=>n==null?'价格未收录':new Intl.NumberFormat(c==='CNY'?'zh-CN':'en-US',{style:'currency',currency:c,maximumFractionDigits:2}).format(n);
const cadences={permanent:'常驻',limited:'限时',unknown:'周期未确认'};
const variants={current:'现行版',legacy:'历史版',custom:'自定义价格',paint:'附带涂装',other:'其他版别'},types={CCU:'普通 CCU',WB:'WB 升级包',UNKNOWN:'属性未确认'},kinds={asking:'记录标价',trade:'实际花费记录'},platforms={xianyu:'来源记录',player:'个人记录',other:'其他参考'};
const observationLifetime=24*60*60*1000;
export function renderUpgradeObservations(observations,checkedAt,english=false,now=Date.now()){
 const age=now-Date.parse(checkedAt);
 if(!Array.isArray(observations)||!checkedAt||!Number.isFinite(age)||age<0||age>=observationLifetime)return '';
 const checked=new Intl.DateTimeFormat(english?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(checkedAt));
 if(!observations.length)return `<p class="market-note" data-upgrade-observations>${english?'No public upgrade quote for this direction when checked':'核验时该方向没有公开升级报价'} · ${e(checked)} ${english?'China Standard Time':'北京时间'}</p>`;
 return `<section class="market-history" data-upgrade-observations><h4>${english?'Observed upgrade prices · USD before tax':'实查升级报价 · USD 税前'}</h4><small>${english?'Observed':'核验时间'} ${e(checked)} ${english?'China Standard Time':'北京时间'}</small><div class="market-price-summary">${observations.map(row=>{
  const label=row.type==='WB'?(english?'Warbond CCU':'WB 升级包'):(english?'Standard CCU':'普通 CCU');
  const status=row.availableNow?(english?'Offered when checked':'核验时可购'):(english?'Not offered when checked':'核验时未开放');
  const limited=row.limitedTimeOffer?(english?' · Limited-time offer':' · 限时优惠'):'';
  return `<div><small>${label}</small><strong>${money(row.price)}</strong><small>${status}${limited}</small>${row.type==='WB'?`<small>${english?'New funds required':'需使用新资金'}</small>`:''}</div>`;
 }).join('')}</div><p class="market-note">${english?'Confirm the final price and eligibility at checkout. Offer cutoff time is unverified.':'实付金额及购买资格以结账页为准。优惠截止时间待核实。'}</p></section>`;
}
export function priceTrendSVG(group){const points=group.series;if(!points.length)return '';const w=620,h=220,pad={l:65,r:24,t:25,b:45},values=points.map(p=>p.median),rawMin=Math.min(...points.map(p=>p.min)),rawMax=Math.max(...points.map(p=>p.max)),margin=Math.max((rawMax-rawMin)*.15,rawMax*.03,.01),min=Math.max(0,rawMin-margin),max=rawMax+margin,start=Date.parse(points[0].date),end=Date.parse(points.at(-1).date),x=p=>end===start?(w+pad.l-pad.r)/2:pad.l+(Date.parse(p.date)-start)/(end-start)*(w-pad.l-pad.r),y=v=>h-pad.b-(v-min)/(max-min)*(h-pad.t-pad.b);const ticks=[0,.5,1].map(t=>{const v=min+(max-min)*t,py=y(v);return `<line x1="${pad.l}" x2="${w-pad.r}" y1="${py}" y2="${py}" class="trend-grid"/><text x="${pad.l-9}" y="${py+4}" text-anchor="end">${e(money(v,group.currency))}</text>`;}).join('');const dateIndexes=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];return `<svg class="price-trend" viewBox="0 0 ${w} ${h}" role="img" aria-label="${e(group.currency)} ${e(types[group.type])} ${e(variants[group.variant])} ${e(kinds[group.kind])}每日中位价趋势，${points.length} 个日期"><title>每日中位价；竖线为当日最低至最高反馈价</title>${ticks}${points.length>1?`<polyline points="${points.map(p=>x(p)+','+y(p.median)).join(' ')}" class="trend-line"/>`:''}${points.map(p=>`<g><title>${p.date} · ${money(p.median,group.currency)} · ${p.count} 个样本 · ${money(p.min,group.currency)}–${money(p.max,group.currency)}</title><line x1="${x(p)}" x2="${x(p)}" y1="${y(p.min)}" y2="${y(p.max)}" class="trend-range"/><circle cx="${x(p)}" cy="${y(p.median)}" r="4"/></g>`).join('')}${dateIndexes.map(i=>`<text x="${x(points[i])}" y="${h-15}" text-anchor="middle">${points[i].date.slice(5)}</text>`).join('')}</svg>`;}
function recordFilters(t){
 const options=(items)=>items.map(([value,zh,en])=>`<option value="${value}">${t(zh,en)}</option>`).join('');
 return `<div class="market-filters ccu-record-filters"><label>${t('币种','Currency')}<select id="market-currency">${options([['','全部币种','All currencies'],['USD','美元 USD','USD'],['CNY','人民币 CNY','CNY']])}</select></label>
  <label>${t('记录类型','Record type')}<select id="market-kind">${options([['','全部记录','All records'],['asking','所见标价','Asking price'],['trade','实际花费','Paid price']])}</select></label>
  <label>${t('时间','Period')}<select id="market-days"><option value="30">${t('近 30 天','30 days')}</option><option value="90" selected>${t('近 90 天','90 days')}</option><option value="365">${t('近一年','Past year')}</option><option value="all">${t('全部时间','All dates')}</option></select></label>
  <details class="ccu-extra-filters"><summary>${t('更多筛选','More filters')}</summary><div>
   <label>${t('券种','Coupon type')}<select id="market-type">${options([['','全部券种','All types'],['CCU','CCU','CCU'],['WB','WB','WB'],['UNKNOWN','来源未注明','Unspecified']])}</select></label>
   <label>${t('销售周期','Sale cadence')}<select id="market-cadence">${options([['','全部周期','All cadences'],['permanent','常驻','Permanent'],['limited','限时','Limited'],['unknown','未注明','Unspecified']])}</select></label>
   <label>${t('版别','Edition')}<select id="market-variant">${options([['','全部版别','All editions'],['current','现行','Current'],['legacy','历史','Historical'],['custom','自定义价格','Custom price'],['paint','附带涂装','With paint'],['other','自定义内容','Custom extras']])}</select></label>
  </div></details></div>`;
}

function recordForm(t){
 const today=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
 return `<section id="market-feedback-form" class="panel market-feedback" hidden>
  <div><h3>${t('记录我的价格','Record a price')}</h3></div><p id="market-report-pair" class="market-selected-pair"></p>
  <form id="market-report"><p class="ccu-report-basis" data-report-basis></p><div class="market-report-grid">
   <label>${t('单张券价','Coupon price')}<input name="price" type="number" min=".01" max="1000000" step=".01" inputmode="decimal" required></label>
   <label>${t('币种','Currency')}<select name="currency"><option value="USD">USD</option><option value="CNY">CNY</option></select></label>
   <label>${t('记录类型','Record type')}<select name="kind"><option value="asking">${t('所见标价','Asking price')}</option><option value="trade">${t('我的实际花费','Price I paid')}</option></select></label>
   <label>${t('记录日期','Observation date')}<input name="observed_date" type="date" required value="${today}" max="${today}"></label>
   <label data-legacy-field>${t('券种','Coupon type')}<select name="type"><option value="CCU">CCU</option><option value="WB">WB</option><option value="UNKNOWN">${t('来源未注明','Unspecified')}</option></select></label>
   <label data-legacy-field>${t('版别','Edition')}<select name="variant"><option value="current">${t('现行版','Current')}</option><option value="legacy">${t('历史版','Historical')}</option><option value="custom">${t('自定义价格','Custom price')}</option><option value="paint">${t('附带涂装','With paint')}</option><option value="other">${t('自定义内容','Custom extras')}</option><option value="recorded" hidden>${t('来源记录','Source record')}</option></select></label>
   <label data-legacy-field>${t('销售周期','Sale cadence')}<select name="sale_type"><option value="unknown">${t('未注明','Unspecified')}</option><option value="permanent">${t('常驻','Permanent')}</option><option value="limited">${t('限时','Limited')}</option></select></label>
   <label data-legacy-field>${t('渠道','Channel')}<select name="platform"><option value="player">${t('个人记录','Player')}</option><option value="other">${t('其他渠道','Other')}</option></select></label>
  </div><div class="ccu-report-extras"><label class="ccu-check" data-modern-field><input type="checkbox" data-report-paint>${t('附带涂装','Includes paint')}</label>
   <label class="ccu-extra-note">${t('涂装或自定义内容','Paint or custom extras')}<input name="note" maxlength="240" placeholder="${t('选填','Optional')}"></label></div>
  <input name="cig_id" type="hidden"><input name="price_basis" type="hidden"><label class="market-honeypot" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
  <div class="market-form-actions"><button class="primary" type="submit">${t('提交玩家记录','Submit record')}</button><button type="button" data-cancel-report>${t('取消','Cancel')}</button><small>${t('匿名公开，同日同条件会更新原记录。','Public and anonymous. A matching record on the same day is updated.')}</small></div>
  <p id="market-report-status" role="status"></p></form></section>`;
}

function recordList(data,t,legacy){
 const visible=data.submitted?[data.submitted,...data.rows]:data.rows;
 if(!visible.length)return `<p class="ccu-record-empty">${t('这组船对和筛选条件下还没有玩家记录。','No player records match this pair and these filters.')}</p>`;
 return `<ul class="ccu-record-list">${visible.map(row=>{
  const canPlan=row.currency==='USD', details=legacy?row.note:couponExtras(row,t);
  return `<li data-record-row="${e(row.id)}"><div class="ccu-record-price"><strong>${money(row.price,row.currency)}</strong><small>${e(row.currency)} · ${row.kind==='trade'?t('实际花费','Paid'):t('所见标价','Asking')}</small></div>
   <div class="ccu-record-detail"><b>${e(row.type==='UNKNOWN'?t('未注明券种','Type unspecified'):row.type)}${legacy?' · '+e(editionLabel(row,t)):''}</b><small>${e(row.observed_date)}${row.mine?' · '+t('我的记录','My record'):''}</small>${details?`<span>${e(details)}</span>`:''}</div>
   <div class="ccu-record-ops">${canPlan?`<button type="button" data-apply-record="${e(row.id)}">${t('加入链条','Add to chain')} →</button>`:`<small>${t('人民币参考','CNY reference')}</small>`}<button type="button" data-report-id="${e(row.id)}" data-action="${row.mine?'withdraw':'flag'}">${row.mine?t('撤回','Withdraw'):t('纠错','Flag')}</button></div></li>`;
 }).join('')}</ul>${data.total>data.rows.length?`<small>${t('显示最近 '+data.rows.length+' 条，共 '+data.total+' 条','Showing '+data.rows.length+' of '+data.total)}</small>`:''}`;
}


export function installCCUMarket(catalog, inventoryControl, {host, initialPane, fetchData=(...args)=>globalThis.fetch(...args), communitySite}={}){
 const english=document.documentElement?.lang==='en',t=(zh,en)=>english?en:zh;
 const getInventory=()=>inventoryControl?.getFleetInput({historical:true}) || {fleet:[],inventory:[]};
 const css=document.createElement('link');css.rel='stylesheet';css.href='/ccu-market.css';document.head.append(css);
 const section=document.createElement('section');
 section.id='market-overview';section.className='ccu-tab ccu-market';section.hidden=true;
 let overview,feedback;
 if(host){host.append(section);}else{
  const tabs=document.querySelector('.ccu-tabs');
  overview=document.createElement('button');feedback=document.createElement('button');
  overview.type=feedback.type='button';overview.dataset.tab='market-overview';feedback.dataset.tab='community-feedback';
  overview.textContent='官网标价与参考记录';feedback.textContent='玩家价格记录';
  tabs.prepend(overview);tabs.append(feedback);document.querySelector('#planner').before(section);
  overview.onclick=()=>show();feedback.onclick=()=>show(true);
 }
 const liveShips=new Map(catalog.ships.map(s=>[s.id,s]));
 const shipMap=catalog.archivedShips?.length?new Map([...catalog.archivedShips.map(s=>[s.id,s]),...liveShips]):liveShips;
 const ships=[...catalog.ships].sort((a,b)=>(a.msrp>0?a.msrp:Infinity)-(b.msrp>0?b.msrp:Infinity)),params=new URLSearchParams(location.search);const shipOptions=ships.map(s=>`<option value="${e(s.id)}">${e(s.zh||s.name)} / ${e(s.name)}</option>`).join('');
 section.innerHTML=`<div class="market-columns"><div class="market-official panel" id="market-official">
  <div class="ccu-pair-photos">${['from','to'].map(role=>{
   const previous=role==='from';
   const label=previous?t('向前选券，以此船为目标','Previous leg ending at this ship'):t('向后选券，从此船出发','Next leg starting from this ship');
   return `<div data-photo-role="${role}"><button type="button" class="ccu-pair-step" data-pair-step="${role}" aria-label="${label}" title="${label}" aria-controls="market-${role}-ship-matches" disabled>
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${previous?'M20 12H4m7-7-7 7 7 7':'M4 12h16m-7-7 7 7-7 7'}"/></svg></button></div>`;
  }).join('')}</div>
  <div class="ccu-official-content"><div id="market-official-body"></div>
   <div class="ccu-ticket-desk" data-ticket-desk><div class="ccu-ticket-heading"><div data-ticket-meta></div>
    <div class="ccu-ticket-quote"><div class="market-baseline" id="market-baseline"></div><button type="button" class="primary" id="market-plan" data-ticket-primary>${t('加入链条','Add to chain')} →</button></div></div>
    <div data-ticket-controls></div></div>
   <section class="ccu-market-ledger" data-market-ledger><div class="ccu-ledger-head"><div class="ccu-ledger-switch" role="group" aria-label="${t('左栏资料','Reference panel')}">
    <button type="button" data-ledger-mode="history" aria-label="${t('历史价格','Price history')}">${t('历史价格','History')}</button><button type="button" data-ledger-mode="inventory" aria-label="${t('库存速览','Hangar inventory')}">${t('库存速览','Inventory')}</button></div>${renderHistoryLegend(english)}</div><div data-history-list></div><div data-brief-inventory hidden></div></section>
    <div data-market-evidence></div></div></div>
   <div class="market-community panel"><div class="section-heading ccu-record-heading"><div><h3 data-record-context></h3><small>${t('匿名玩家记录 · 未独立核实','Anonymous player records · unverified')}</small></div><button type="button" data-open-report>${t('记录我的价格','Record a price')}</button></div>
   ${recordFilters(t)}<div id="market-trends"></div><div id="market-collected"></div><p class="market-note">${t('各币种、版别与记录类型分别统计。走势取每日中位价。','Daily medians are grouped by currency, edition and record type.')}</p></div></div>
   ${recordForm(t)}
   <section class="panel market-records"><div class="section-heading"><h3 data-record-count>${t('玩家记录','Player records')}</h3><button id="market-refresh" type="button">${t('刷新','Refresh')}</button></div>
    <div id="market-report-list" aria-live="polite"></div><p id="market-action-status" role="status"></p></section>`;

 // Right container: the other top tabs dock here behind small tabs (public/ccu-workbench.js). It needs
 // a real browser DOM (MutationObserver, container queries); on a stub document the market runs as before.
 let desk;
 const workbench=typeof MutationObserver==='function'&&typeof CSS!=='undefined'?installWorkbench({
  section,english,initialPane,onChange:pane=>{desk?.update();if(communitySite&&pane==='community')void loadMarket();},
  onReport:()=>{if(communitySite){openCommunitySite();return false;}return desk?.prepareReport();}
 }):{sync(){},select(){},setLegacyReport(){},openReport(){}};
 const initialShip=(role,fallback)=>{
  const id=params.get(role);
  return id===''||shipMap.has(id)?id:fallback;
 };
 let pairFrom=initialShip('from',ships.find(s=>s.name==='Nova')?.id||ships[0].id);
 let pairTo=initialShip('to',ships.find(s=>s.name==='RAFT')?.id||ships.at(-1).id);
 // Price draft: what each ship of the pair is worth to this user (see ccu-price-draft.js).
 const draft=loadPriceDraft(),historyRows=new Map();
 let pairData=null,historyElement=null,draftSaved=true,legacyReport=false;
 let fieldsReady=false,synchronizing=false,focusRole=null,reportRows=new Map();
 const selectionOf=ship=>draft.ships[String(ship.id)]||defaultSelection();
 const rowsOf=ship=>{const id=String(ship.id);return historyRows.has(id)?historyRows.get(id):null;};
 async function getRouteWarbonds(ids){
  const missing=ids.filter(id=>!historyRows.has(id));
  if(missing.length){
   try{
    const data=await loadShipPriceHistory(missing,url=>fetchData(url,{signal:AbortSignal.timeout(4000)}));
    for(const ship of data.ships)historyRows.set(String(ship.id),ship.rows||[]);
   }catch{ /* The catalog CCU still prices the leg when dated WB prices are unavailable. */ }
  }
  return new Map(ids.map(id=>[id,resolveShipPrice({ship:shipMap.get(id),rows:historyRows.get(id),selection:{kind:'warbond',origin:'current'}})]));
 }
 const resolvedOf=ship=>resolveShipPrice({ship,rows:rowsOf(ship),selection:selectionOf(ship)});
 const historyMarks=()=>Object.fromEntries([pairData?.from,pairData?.to].filter(Boolean).map(ship=>[String(ship.id),historyMark({rows:rowsOf(ship)??[],selection:selectionOf(ship)})]).filter(([,mark])=>mark));
 function baselineHTML(d){
  const from=resolvedOf(d.from),to=resolvedOf(d.to),difference=upgradeDifference(from,to),plain=isDefaultSelection(selectionOf(d.from))&&isDefaultSelection(selectionOf(d.to));
  const gap=difference!=null&&Number.isFinite(d.standard_difference)?Math.round((difference-d.standard_difference)*100)/100:null;
  const quote=quoteFromPrices({from,to,standardDifference:d.standard_difference});
  const reset=plain?'':`<button type="button" id="market-draft-reset">${t('恢复官网原价','Reset catalog prices')}</button>`;
  return `<div class="ccu-delta"><div><span>${plain?t('官网原价差额','Catalog difference'):t('所选价格差额','Selected difference')}</span><strong>${difference==null?'—':money(difference)}</strong></div>${reset}</div>
   ${gap?`<small>${t('相对官网差额','Versus catalog difference')} ${gap>0?'+':''}${money(gap)}</small>`:''}
   ${d.standard_difference!=null&&d.standard_difference<=0?`<small>${t('现价已非递增，历史券按买入时的金额记录。','Current values no longer increase. Enter the paid price for an existing coupon.')}</small>`:''}
   ${draftSaved?'':`<small>${t('草稿仅在当前页面有效。','Draft retained for this page only.')}</small>`}
   ${legacyReport?`<div class="market-baseline-actions"><button id="market-legacy-plan" type="button">用这组型号规划 →</button><button type="button" id="market-quote-save"${quote.error?' disabled':''}>保存到我的报价</button></div><p data-legacy-status role="status"></p>`:''}`;

 }
 // Keep both buttons in the DOM when a price commits on blur. The same pointer
 // press can then activate either pencil or the basis toggle on release.
 function drawPrice(host,ship,role){
  if(!ship){host.replaceChildren();return;}
  const markup=renderPriceControl({ship,role,resolved:resolvedOf(ship),selection:selectionOf(ship),available:warbondAvailable(rowsOf(ship)),english});
  const current=host.firstElementChild;
  if(!current || current.dataset.priceShip!==String(ship.id)){host.innerHTML=markup;host.priceMarkup=markup;return;}
  if(current.classList.contains('is-editing'))return;
  const input=current.querySelector('[data-price-input]');
  if(!input && host.priceMarkup===markup)return;
  const template=document.createElement('template');
  template.innerHTML=markup;
  const next=template.content.firstElementChild;
  current.className=next.className;
  current.dataset.priceKind=next.dataset.priceKind;
  (input || current.querySelector('[data-price-value]')).replaceWith(next.querySelector('[data-price-value]'));
  const toggle=current.querySelector('.market-price-toggle'), nextToggle=next.querySelector('.market-price-toggle');
  for(const attr of ['data-price-kind','aria-pressed','title','aria-label'])toggle.setAttribute(attr,nextToggle.getAttribute(attr));
  toggle.disabled=nextToggle.disabled;
  if(toggle.innerHTML!==nextToggle.innerHTML)toggle.replaceChildren(...nextToggle.childNodes);
  current.querySelector('.market-price-foot')?.remove();
  const foot=next.querySelector('.market-price-foot');
  if(foot)current.append(foot);
  host.priceMarkup=markup;
 }

 // The two ships' price rows break together. Each row keeps figure, 原价 / WB switch and pencil on
 // one line while its column can hold them (ccu-market.css sizes them from the column width). When
 // one row still has to break (a four-figure price, the English switch), the other row moves its
 // switch and pencil to the second line as well: the pair never shows one wrapped and one not.
 function syncPriceRows(){
  const rows=[...section.querySelectorAll('#market-official-body .market-price-row')];
  // Measure the natural layout first (the class is taken off for the measurement inside this task,
  // nothing is painted in between), then decide once for the pair.
  for(const row of rows)row.classList.remove('is-force-wrap');
  const broken=row=>{const figure=row.querySelector(':scope>.market-price-value,:scope>.market-price-input'),actions=row.querySelector(':scope>.market-price-actions');return !figure||!actions||actions.getBoundingClientRect().top>figure.getBoundingClientRect().top+3;};
  const any=rows.some(broken);
  for(const row of rows)row.classList.toggle('is-force-wrap',any);
 }
 function refreshPrices(){
  const body=section.querySelector('#market-official-body');
  if(!pairData||typeof body?.querySelectorAll!=='function')return;
  for(const role of ['from','to']){
   const host=body.querySelector(`[data-pair-ship="${role}"] [data-pair-price]`);
   if(host)drawPrice(host,pairData[role],role);
  }
  const baseline=section.querySelector('#market-baseline');
  if(baseline&&(legacyReport||!desk)){
   baseline.innerHTML=baselineHTML(pairData);
  }
  desk?.update();
  historyElement?.__sphMark?.(historyMarks());
  syncPriceRows();
 }
 function selectPrice(shipId,value){
  const selection=normalizeSelection(value);
  if(!selection)return;
  desk?.useShipPrices();
  if(isDefaultSelection(selection))delete draft.ships[shipId];else draft.ships[shipId]=selection;
  draftSaved=savePriceDraft(draft);
  refreshPrices();
  if(pairData){
   const from=resolvedOf(pairData.from),to=resolvedOf(pairData.to);
   window.dispatchEvent(new CustomEvent('dsa-ccu-price-draft',{detail:{from:{id:String(pairData.from.id),...from},to:{id:String(pairData.to.id),...to},difference:upgradeDifference(from,to)}}));
  }
 }
 function saveQuote(ticket=null,status=section.querySelector('[data-legacy-status]')){
  if(!pairData||!status)return;
  let quote=personalQuote({fromId:pairData.from.id,toId:pairData.to.id,from:resolvedOf(pairData.from),to:resolvedOf(pairData.to),standardDifference:pairData.standard_difference});
  if(ticket) {
   if(!Number.isFinite(ticket.price)){status.textContent=t('请选择有价格的船对或升级券记录。','Choose a priced ship pair or coupon record.');return;}
   quote={from:ticket.from,to:ticket.to,type:ticket.type,pricing_type:ticket.type,price:ticket.price,
    note:[editionLabel(ticket,t),ticket.date,ticket.note].filter(Boolean).join(' · '),
    variant:ticket.variant,price_basis:ticket.price_basis,sku:ticket.sku,date:ticket.date,sale_type:'unknown',current_sale_status:'unknown',verification:'user_reported',status_checked_at:new Date().toISOString()};
  }
  if(quote.error){status.textContent=quote.error;return;}
  // The planner tab owns the stored quotes, so it applies its own limit and lists the new one.
  let answered=false;
  window.dispatchEvent(new CustomEvent('dsa-ccu-save-quote',{detail:{quote,done:result=>{answered=true;status.replaceChildren();if(!result.ok){status.textContent=result.error;return;}status.append(t('已保存到我的报价。','Saved to my quotes.'));const link=document.createElement('button');link.type='button';link.dataset.workbenchOpen='hangar';link.textContent='查看我的报价 →';status.append(link);}}}));
  if(!answered)status.textContent='规划器尚未就绪，请稍后再试。';
 }

 let generation=0,marketGeneration=0,configRequested=false,collectedRequest=null,loadedPair=null,upgradeExpiryTimer;
 const pairKey=()=>JSON.stringify([pairFrom,pairTo]);
 function openCommunitySite(){
  const url=new URL('/ccu',communitySite);
  url.search=new URLSearchParams({from:pairFrom,to:pairTo,pane:'community',tab:'community-feedback'});
  window.open(url.href,'_blank','noopener,noreferrer');
 }
 if(communitySite)section.querySelector('[data-open-report]').textContent=t('在网站记录价格 ↗','Record a price on the website ↗');
 function show(report=false){
  // The old price-report tab needs the form and the records back above and below the columns.
  legacyReport=report;
  workbench.setLegacyReport(report);
  section.classList?.toggle('is-legacy-report',report);
  if(report){
   section.querySelector('[data-ledger-mode="history"]')?.click?.();
   const fields=section.querySelector('#market-report').elements;
   if(fields)fields.note.required=['paint','other'].includes(fields.variant.value);
  }
  if(host)section.hidden=false;
  else document.querySelectorAll('.ccu-tab').forEach(s=>s.hidden=s!==section);
  document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===(report?feedback:overview)));
  section.querySelector('[data-ticket-controls]').hidden=report;
  if(pairData)refreshPrices();
  if(!configRequested){
   configRequested=true;
   void fetchData('/api/config').then(response=>response.json()).then(data=>{
    if(data.offline)section.insertAdjacentHTML('afterbegin','<p class="inline-note">离线副本的反馈只保存在本机，不会自动上传到在线网站。</p>');
   }).catch(()=>{});
  }
  if(loadedPair!==pairKey())void loadPair();
  workbench.sync();
 }
 section.addEventListener('click',event=>{if(!event.target.closest('#market-legacy-plan'))return;const start=pairData?resolvedOf(pairData.from):null,chosen=start&&!isDefaultSelection(selectionOf(pairData.from))&&Number.isFinite(start.price)?start.price:null;window.dispatchEvent(new CustomEvent('dsa-ccu-pair',{detail:{from:pairFrom,to:pairTo,...(chosen!=null?{unitCost:chosen}:{})}}));for(const id of ['from','to']){const el=document.getElementById(id),value=id==='from'?pairFrom:pairTo;if(el.value!==value){el.value=value;el.dispatchEvent(new Event('change'));}}if(chosen!=null){const base=document.getElementById('base-cost');if(base){base.value=chosen;base.dispatchEvent?.(new Event('input',{bubbles:true}));}}document.querySelector('.ccu-tabs [data-tab="planner"]').click();});
 function filters(){return {from:pairFrom,to:pairTo,sale_type:section.querySelector('#market-cadence').value,currency:section.querySelector('#market-currency').value,type:section.querySelector('#market-type').value,variant:section.querySelector('#market-variant').value,kind:section.querySelector('#market-kind').value,days:section.querySelector('#market-days').value};}
 async function loadCollected(f,current){
  const target=section.querySelector('#market-collected');
  const pending=collectedRequest??=fetchData('/api/ccu/secondary-market').then(response=>{
   if(!response.ok)throw Error('读取历史采集资料失败');
   return response.json();
  });
  try{
   const collected=await pending;
   if(current!==marketGeneration)return;
   const sourceRows=collected?.data?.filter(x=>x.from===f.from&&x.to===f.to&&(!f.currency||x.currency===f.currency)&&(!f.type||x.type===f.type))||[];target.innerHTML=sourceRows.length?`<details class="market-snapshot"><summary>本站历史采集参考（不计入玩家趋势）</summary>${sourceRows.map(x=>`<p><b>${money(x.min,x.currency)}${x.max!==x.min?' – '+money(x.max,x.currency):''}</b><span>${e(x.type)} · ${e(x.variant)}</span><small>${e(x.checked_at.slice(0,10))} · 记录标价，未核实成交与库存</small></p>`).join('')}</details>`:'';
  }catch{
   if(collectedRequest===pending)collectedRequest=null;
   if(current===marketGeneration)target.textContent='本站历史采集参考暂不可读取。';
  }
 }
 function renderTrends(groups){
  return groups.map(g=>`<div class="market-trend-group"><div class="market-trend-title"><b>${e([g.type,legacyReport?[editionLabel(g,t),g.edition].filter(Boolean).join(' · '):couponExtras(g,t)].filter(Boolean).join(' · '))}</b><small>${e(cadences[g.sale_type]||cadences.unknown)} · ${e(kinds[g.kind])} / ${e(g.currency)}</small></div>
   <div class="market-price-summary"><div><small>${t('最新日中位价','Latest daily median')}</small><strong>${money(g.series.at(-1).median,g.currency)}</strong><small>${e(g.series.at(-1).date)}</small></div><div><small>${t('价格范围','Price range')}</small><b>${money(g.min,g.currency)} – ${money(g.max,g.currency)}</b></div><div><small>${t('样本','Samples')}</small><b>${g.count}</b></div></div>${g.series.length>1?priceTrendSVG(g):''}</div>`).join('');
 }
 async function loadMarket(focus){
  if(!pairFrom||!pairTo||pairFrom===pairTo)return;
  const current=++marketGeneration,f=filters(),list=section.querySelector('#market-report-list'),target=section.querySelector('#market-trends');
  reportRows.clear();list.textContent=t('读取玩家记录…','Loading player records…');target.replaceChildren();
  section.querySelector('[data-record-count]').textContent=t('玩家记录','Player records');
  void loadCollected(f,current);
  try{
   if(typeof focus==='string')f.focus=focus;
   const r=await fetchData('/api/ccu/feedback?'+new URLSearchParams(f)),data=await r.json();
   if(current!==marketGeneration)return;
   if(!r.ok)throw Error(data.error);
   target.innerHTML=data.groups.length?renderTrends(data.groups):`<p class="market-note">${t('暂无符合条件的价格走势。','No trend for these filters.')}</p>`;
   reportRows=new Map(data.rows.map(row=>[row.id,row]));
   if(data.submitted)reportRows.set(data.submitted.id,data.submitted);
   list.innerHTML=recordList(data,t,legacyReport);
   section.querySelector('[data-record-count]').textContent=t('玩家记录 · ','Player records · ')+data.total;
   for(const button of list.querySelectorAll('[data-apply-record]'))button.disabled=!pairData;
  }catch(error){
   if(current!==marketGeneration)return;
   list.innerHTML=`<p role="alert">${e(error.message)} <button type="button" data-retry-records>${t('重新读取','Retry')}</button></p>`;
  }
 }
 function choosePair(from,to,{focus=null}={}) {
  focusRole=focus;
  if(from!==pairFrom || to!==pairTo) {
   pairFrom=from; pairTo=to;
   void loadPair();
  } else if(focus) focusPicker();
 }
 function focusPicker() {
  if(!focusRole)return;
  const input=section.querySelector('#market-'+focusRole)?.nextElementSibling?.querySelector('input');
  if(input){focusRole=null;input.focus();input.scrollIntoView({block:'nearest'});}
 }
 function updateSaleClock(head,ship){
  const clock=head.querySelector('.ship-clock');
  if(!['limited','quantity_limited'].includes(ship?.sale_metadata?.cadence)){clock?.remove();return;}
  if(clock)return;
  const label=t('限时发售','Limited-time sale');
  head.insertAdjacentHTML('beforeend',`<span class="ship-clock" role="img" aria-label="${label}" title="${label}"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.8"></circle><path d="M12 6.5V12l4 2"></path></svg></span>`);
 }
 function drawShipFields(){
  const box=section.querySelector('#market-official-body');
  if(!fieldsReady){
   const insertLabel=t('插入中间船','Insert intermediate ship');
   const insert=`<button type="button" class="ccu-insert-ship" data-insert-ship="pair" aria-label="${insertLabel}" title="${insertLabel}" aria-haspopup="dialog" aria-controls="ccu-middle-panel">+</button>`;
   box.innerHTML=`<div class="market-ship-pair">${['from','to'].map(role=>`<div data-pair-ship="${role}"><div class="market-ship-head"><small>${role==='from'?t('起始型号','Starting ship'):t('目标型号','Target ship')}</small></div><select id="market-${role}" class="market-ship-select">${shipOptions}</select><div data-pair-price></div><div data-pair-notice></div></div>`).join(insert)}</div>`;
   installCCUSearch(catalog,['market-from','market-to'],{showPrice:false,priceText:s=>'$'+s.msrp.toFixed(2),
    priceReference:id=>id==='market-from'?{price:shipMap.get(pairTo)?.msrp,side:'below'}:{price:shipMap.get(pairFrom)?.msrp,side:'above'}});
   fieldsReady=true;
  }
  for(const [role,id] of [['from',pairFrom],['to',pairTo]]){
   const ship=shipMap.get(id), host=box.querySelector?.('[data-pair-ship="'+role+'"]');
   if(!host?.querySelector)continue;
   const picker=host.querySelector('select');
   if(picker.value!==id){picker.value=id;picker.dispatchEvent(new Event('change'));}
   const photo=section.querySelector('[data-photo-role="'+role+'"]');
   if(photo.dataset.model!==id){
    updateSaleClock(host.querySelector('.market-ship-head'),ship);
    photo.dataset.model=id;
    photo.querySelector('img')?.remove();
    photo.querySelector('[data-pair-step]').disabled=!ship;
    if(ship?.thumbnail){const img=document.createElement('img');img.alt=ship.name;img.src=ship.thumbnail;photo.prepend(img);}
   }
   drawPrice(host.querySelector('[data-pair-price]'),ship,role);
   host.querySelector('[data-pair-notice]').innerHTML=ship?shipPriceChangeNotice(ship.price_change):'';
  }
  focusPicker();
 }
 async function loadPair(){
  const current=++generation, previous=loadedPair;
  ++marketGeneration; clearTimeout(upgradeExpiryTimer);
  historyElement?.__sphObserver?.disconnect();
  pairData=null;historyElement=null;loadedPair=pairKey();reportRows.clear();
  const body=section.querySelector('#market-official-body');
  drawShipFields();
  const baseline=section.querySelector('#market-baseline');
  if(baseline)baseline.textContent=t('读取价格…','Loading prices…');
  desk?.refreshPair(pairFrom,pairTo);
  if(previous!==loadedPair){
   workbench.closeReport?.();
   const form=section.querySelector('#market-report');
   form.reset?.();
   if(form.elements)form.elements.note.required=false;
  }
  const from=shipMap.get(pairFrom),to=shipMap.get(pairTo);
  const report=section.querySelector('#market-report');
  const submit=report.querySelector?.('[type=submit]');
  if(submit)submit.disabled=!from || !to || from===to;
  section.querySelector('[data-history-list]').replaceChildren();
  section.querySelector('[data-market-evidence]').replaceChildren();
  section.querySelector('#market-collected').replaceChildren();section.querySelector('#market-trends').replaceChildren();
  section.querySelector('#market-report-list').textContent='';section.querySelector('#market-report-status').textContent='';section.querySelector('#market-action-status').textContent='';
  section.querySelector('[data-record-count]').textContent=t('玩家记录','Player records');
  section.querySelector('#market-report-pair').textContent=[from,to].map(s=>s?.zh||s?.name||'—').join(' → ');
  const query=new URLSearchParams({from:pairFrom,to:pairTo}),address=new URL(location.href);
  for(const [key,value] of query)address.searchParams.set(key,value);
  history.replaceState(history.state,'',address.pathname+address.search+address.hash);
  if(!from||!to||from===to){
   if(baseline)baseline.textContent=t('请选择两个不同的载具。','Choose two different ships.');
   section.querySelector('#market-report-list').textContent=t('选好两个不同型号后，这里会显示该船对的玩家记录。','Choose two different models to see player records for that pair.');
   return;
  }
  synchronizing=true;
  try{
   for(const [id,value] of [['from',pairFrom],['to',pairTo]]){
    const el=document.getElementById(id);
    if(el&&el.value!==value){el.value=value;el.dispatchEvent(new Event('change'));}
   }
  }finally{synchronizing=false;}
  if(!communitySite||workbench.pane()==='community')void loadMarket();
  if(from.msrp>0 && to.msrp>0 && to.msrp<=from.msrp)query.set('history','1');
  try{
   const r=await fetchData('/api/ccu/prices?'+query),d=await r.json();
   if(current!==generation)return;
   if(!r.ok)throw Error(d.error);
   pairData=d;
   for(const [role,ship] of [['from',d.from],['to',d.to]]){
    const head=body.querySelector('[data-pair-ship="'+role+'"] .market-ship-head');
    updateSaleClock(head,ship);
   }
   refreshPrices();
   for(const b of section.querySelectorAll('[data-apply-record]'))b.disabled=false;
   const evidence=section.querySelector('[data-market-evidence]');
   evidence.innerHTML=renderUpgradeObservations(d.upgrade_observations,d.upgrade_observed_at,english)+
    `<details class="market-sources"><summary>${t('官网来源与计算口径','Official sources and calculation')}</summary><p>${t('原价与 WB 价取自各日期的船体估值。选定船价的差额用于估算券价。选用库存或玩家记录时采用记录中的单张券价。','The selected ship values provide the coupon estimate. Imported records retain their recorded price.')}</p>${d.sources.map(source=>`<a href="${e(source.url)}" target="_blank" rel="noopener noreferrer">${e(source.name)} ↗</a>`).join('')}</details>`;
   const list=document.createElement('div');historyElement=list;
   section.querySelector('[data-history-list]').replaceChildren(list);
   void installShipPriceHistory(list,{from:d.from,to:d.to,english,getMarks:historyMarks,fetchImpl:fetchData,
    onPick:pick=>selectPrice(pick.shipId,{kind:pick.field,origin:'history',price:pick.price,date:pick.date}),
    onLoad:rows=>{if(current!==generation){list.__sphObserver?.disconnect();return;}for(const [id,records] of rows)historyRows.set(id,records);refreshPrices();}
   }).catch(()=>{list.textContent=t('历史价格暂不可读取。','Price history is unavailable.');});
   const observations=evidence.querySelector('[data-upgrade-observations]');
   if(observations)upgradeExpiryTimer=setTimeout(()=>{if(current===generation){observations.remove();loadedPair=null;refreshPrices();}},Math.max(0,Date.parse(d.upgrade_observed_at)+observationLifetime-Date.now()));
  }catch(error){
   if(current!==generation)return;
   loadedPair=null;
   baseline.innerHTML='<span role="alert">'+e(error.message)+'</span><button type="button" data-retry-pair>'+t('重试','Retry')+'</button>';
  }
 }
 section.addEventListener('change',event=>{
  const el=event.target;
  if(el.id==='market-from')choosePair(el.value,pairTo);
  if(el.id==='market-to')choosePair(pairFrom,el.value);
  if(legacyReport && el.name==='variant'){
   el.form.elements.note.required=['paint','other'].includes(el.value);
   el.form.elements.cig_id.value='';
  }
 });
 section.addEventListener('error',event=>{if(event.target.matches?.('.ccu-pair-photos img'))event.target.hidden=true;},true);
 section.querySelector('.ccu-pair-photos').addEventListener('click',event=>{
  const button=event.target.closest('[data-pair-step]');
  if(!button||button.disabled||legacyReport)return;
  const side=button.dataset.pairStep;
  section.querySelector('#market-official').scrollTop=0;
  desk?.stepPair(side,side==='from'?pairFrom:pairTo);
 });
 installPriceControls(section,{change:selectPrice,cancel:()=>refreshPrices(),reject:message=>notify(message,{hold:4200})});
 // The column width and the web fonts decide whether both rows fit; re-sync after either changes.
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>syncPriceRows()).observe(section.querySelector('#market-official-body'));
 document.fonts?.ready?.then(()=>syncPriceRows());
 section.addEventListener('click',event=>{
  const button=event.target.closest('#market-quote-save,#market-draft-reset,[data-workbench-open],[data-retry-pair]');
  if(!button||button.disabled)return;
  if(button.hasAttribute('data-retry-pair'))void loadPair();
  else if(button.id==='market-quote-save')saveQuote();
  else if(button.id==='market-draft-reset'){for(const ship of [pairData?.from,pairData?.to])if(ship)selectPrice(String(ship.id),defaultSelection());}
  else if(button.dataset.workbenchOpen){if(legacyReport)document.querySelector('.ccu-tabs [data-tab="wb"]').click();else workbench.select(button.dataset.workbenchOpen,{scroll:true});}
 });
 for(const id of ['from','to'])document.getElementById(id)?.addEventListener('change',()=>{
  if(synchronizing||!legacyReport)return;
  const value=document.getElementById(id).value;
  if(id==='from')choosePair(value,pairTo);else choosePair(pairFrom,value);
 });
 for(const id of ['market-cadence','market-currency','market-type','market-variant','market-kind','market-days'])section.querySelector('#'+id).onchange=loadMarket;section.querySelector('#market-refresh').onclick=loadMarket;
 const form=section.querySelector('#market-report');
 let submission=0;
 form.onsubmit=async event=>{
  event.preventDefault();
  const status=section.querySelector('#market-report-status'),button=form.querySelector('[type=submit]');
  if(button.disabled)return;
  const request=++submission,requestedPair=pairKey(),pairVersion=generation;
  const value={...Object.fromEntries(new FormData(form)),from:pairFrom,to:pairTo};
  if(legacyReport)delete value.price_basis;
  button.disabled=true;status.textContent=t('正在提交…','Submitting…');
  try{
   const r=await fetchData('/api/ccu/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)}),data=await r.json();
   if(request!==submission||requestedPair!==pairKey()||pairVersion!==generation)return;
   if(!r.ok)throw Error(data.error);
   for(const [key,field] of [['currency','currency'],['type','type'],['cadence','sale_type'],['variant','variant'],['kind','kind']]){
    const filter=section.querySelector('#market-'+key);
    if(filter.value && filter.value!==value[field] && !(key==='variant'&&filter.value===value.price_basis))filter.value=value[field];
   }
   const days=section.querySelector('#market-days');
   if(days.value!=='all' && value.observed_date<new Date(Date.now()-Number(days.value)*86400000).toISOString().slice(0,10))days.value='all';
   workbench.closeReport?.();status.textContent='';
   await loadMarket(data.id);
   if(request!==submission||pairVersion!==generation)return;
   const row=[...section.querySelectorAll('[data-record-row]')].find(el=>el.dataset.recordRow===data.id);
   if(row){row.dataset.justSaved='';if(!legacyReport){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'nearest'});}}
   section.querySelector('#market-action-status').textContent=data.message;
  }catch(error){if(request===submission&&pairVersion===generation)status.textContent=error.message;}
  finally{if(request===submission&&pairVersion===generation)button.disabled=!pairFrom||!pairTo||pairFrom===pairTo;}
 };
 section.querySelector('#market-report-list').onclick=async event=>{
  if(event.target.closest('[data-retry-records]')){void loadMarket();return;}
  const pick=event.target.closest('[data-apply-record]');
  if(pick){
   const row=reportRows.get(pick.dataset.applyRecord);
   if(row?.currency==='USD'){if(legacyReport)show();desk?.planRecord(row);}
   return;
  }
  const b=event.target.closest('[data-report-id]');
  if(!b)return;
  if(communitySite){openCommunitySite();return;}
  const pairVersion=generation;b.disabled=true;
  const status=section.querySelector('#market-action-status');
  try{
   const r=await fetchData('/api/ccu/feedback/'+b.dataset.reportId+'/'+b.dataset.action,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),d=await r.json();
   if(pairVersion!==generation)return;
   if(!r.ok)throw Error(d.error);
   status.textContent=d.message||t('记录已撤回。','Record withdrawn.');await loadMarket();
  }catch(error){if(pairVersion===generation)status.textContent=error.message;}finally{b.disabled=false;}
 };
 document.addEventListener('dsa-ccu-pair',event=>{
  if(!shipMap.has(event.detail?.from)||!shipMap.has(event.detail?.to))return;
  pairFrom=event.detail.from;pairTo=event.detail.to;
  show();
  workbench.select('community');
  section.scrollIntoView({behavior:'smooth',block:'start'});
 });
 if(workbench.root)desk=installTicketDesk({section,workbench,ships:shipMap,liveShips,choosePair,getInventory,saveQuote,english,siteOrigin:communitySite || location.origin,
  async getPlanOffers(){
   const response=await fetchData('/api/ccu/upgrade-observations');
   if(!response.ok)throw Error('无法读取公开升级报价');
   return recentUpgradeOffers(await response.json());
  },addShips:ids=>inventoryControl.addShips(ids),loadSnapshot:async()=>{
   const response=await fetchData('/api/ccu/ship-snapshot');
   if(!response.ok)throw Error('无法读取船价');
   return (await response.json()).ships;
  },getRouteWarbonds,getPairIds:()=>[pairFrom,pairTo],
  // endWarbond: the target's latest WB price whatever the card's toggle shows (the planner's default legs);
// historyReady: false until the price history has arrived.
getPair:()=>pairData && ({...pairData,start:resolvedOf(pairData.from),end:resolvedOf(pairData.to),standard:pairData.standard_difference,
endWarbond:resolveShipPrice({ship:pairData.to,rows:rowsOf(pairData.to),selection:{kind:'warbond',origin:'current'}}),historyReady:rowsOf(pairData.to)!==null})});
 const transferTokens=[new URLSearchParams((location.hash||'').slice(1)).get('rsi-sync'),params.get('sync')];
 if(params.get('view')!=='planner'&&!transferTokens.some(token=>/^[a-f0-9]{32}$/.test(token||'')))show();
 return {workbench,useOffer(row){
  if(!desk || !workbench.visible() || workbench.pane()!=='snapshot')return false;
  desk.useCoupon({...row,channel:'snapshot',type:row.pricing_type||row.type,price_basis:row.price_basis||(String(row.id).startsWith('custom-')?'custom':'legacy'),sku:row.sku || row.cig_id || '',date:row.snapshot_at || row.date,sourceId:row.id,
   note:row.note || row.source,owned:false},'planner');
  return true;
 }};
}

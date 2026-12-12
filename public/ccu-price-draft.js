// Per-ship price draft of the market overview (left container).
// The user decides what each ship of the pair is worth to them — the current
// official price, the latest WB price, a dated price from the history list, or a
// manual amount — because the site's records cannot know what anyone really paid.
// The draft drives the upgrade difference under the pair, feeds both planners, and
// is what 「保存到我的报价」 turns into a personal quote. It is keyed by ship id so it
// survives changing the pair, and it lives in this browser only.
export const PRICE_DRAFT_KEY='dsa-ccu-price-draft-v1';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
export const money=value=>Number.isFinite(value)?usd.format(value):'—';
const round=value=>Math.round(value*100)/100;
const amount=value=>Number.isFinite(value)&&value>=0;
const isDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;

// selection := {kind:'regular'|'warbond', origin:'current'|'history'|'manual', price?, date?}
//   current  官网现价（原价）or the newest dated WB price of the ship
//   history  one price picked from the dated list
//   manual   an amount typed by the user
export const defaultSelection=()=>({kind:'regular',origin:'current'});
export const isDefaultSelection=selection=>!selection||(selection.kind!=='warbond'&&selection.origin==='current');
const sameSelection=(a,b)=>a?.kind===b?.kind&&a?.origin===b?.origin&&a?.price===b?.price&&(a?.date??null)===(b?.date??null);

// Keeps only what still makes sense; anything else falls back to the default.
export function normalizeSelection(value){
  if(!value||typeof value!=='object')return null;
  const kind=value.kind==='warbond'?'warbond':'regular';
  if(value.origin==='manual')return amount(value.price)?{kind,origin:'manual',price:round(value.price)}:null;
  if(value.origin==='history')return isDay(value.date)&&amount(value.price)?{kind,origin:'history',price:round(value.price),date:value.date}:null;
  return {kind,origin:'current'};
}

export function loadPriceDraft(storage){
  const ships={};
  try{
    storage??=globalThis.localStorage;
    const stored=JSON.parse(storage.getItem(PRICE_DRAFT_KEY)||'null');
    for(const [id,value] of Object.entries(stored?.ships||{})){
      const selection=normalizeSelection(value);
      if(selection&&!isDefaultSelection(selection))ships[id]=selection;
    }
  }catch{}
  return {ships};
}

export function savePriceDraft(draft,storage){
  try{storage??=globalThis.localStorage;storage.setItem(PRICE_DRAFT_KEY,JSON.stringify({version:1,ships:draft.ships}));return true;}
  catch{return false;}
}

// The newest dated WB price; rows may arrive in any order.
export function latestWarbond(rows){
  let latest=null;
  for(const row of Array.isArray(rows)?rows:[]){
    if(!(row?.warbond>0)||!isDay(row.date))continue;
    if(!latest||row.date>latest.date)latest={date:row.date,price:row.warbond};
  }
  return latest;
}

// What the ship counts as right now. rows===null means its history is not read yet.
export function resolveShipPrice({ship,rows=null,selection=defaultSelection()}){
  const kind=selection?.kind==='warbond'?'warbond':'regular';
  if(selection?.origin==='manual')return {kind,origin:'manual',price:selection.price,date:null};
  if(selection?.origin==='history')return {kind,origin:'history',price:selection.price,date:selection.date};
  if(kind==='warbond'){
    const latest=latestWarbond(rows);
    if(latest)return {kind,origin:'current',price:latest.price,date:latest.date};
    return {kind,origin:'current',price:null,date:null,missing:rows===null?'loading':'no-warbond'};
  }
  return {kind,origin:'current',price:amount(ship?.msrp)?ship.msrp:null,date:null};
}

// Which history cell the selection uses, so the list can mark it.
export function historyMark({rows=[],selection}){
  if(selection?.origin==='history')return {date:selection.date,field:selection.kind};
  if(selection?.origin==='current'&&selection.kind==='warbond'){
    const latest=latestWarbond(rows);
    return latest?{date:latest.date,field:'warbond'}:null;
  }
  return null;
}

export function upgradeDifference(from,to){
  return amount(from?.price)&&amount(to?.price)?round(to.price-from.price):null;
}

// The starting ship at its current catalog price.
export function currentPrice(ship){
  return {kind:'regular',origin:'current',price:amount(ship?.msrp)?ship.msrp:null,date:null};
}

// A coupon belongs to the destination upgrade. What it costs when bought now is the target's
// selected price (regular → CCU, WB → WB) minus the starting ship's current catalog price: the
// starting ship's own WB / historical price is the price of the leg before it and does not enter
// (user's rule, 2026-12-08). A selected listing supplies its own price and type instead.
export function deriveCoupon(pair, source=null, now=Date.now()){
  const {start,end}=pair;
  const base=pair.from?currentPrice(pair.from):start?.origin==='current'&&start.kind!=='warbond'?start:null;
  const difference=upgradeDifference(base,end);
  const type=end.kind==='warbond'?'WB':'CCU';
  if(source){
    const basis=source.price_basis || (['current','legacy','custom'].includes(source.variant)?source.variant:null);
    const recordedType=source.type || (source.channel==='draft'?type:'UNKNOWN');
    return {difference, price:amount(source.price)?source.price:null, type:['CCU','WB'].includes(recordedType)?recordedType:'UNKNOWN', basis};
  }
  const age=now-Date.parse(pair.upgrade_observed_at);
  const confirmed=age>=0&&age<86400000&&pair.upgrade_observations?.some(row=>row.availableNow&&row.type===type&&row.price===difference);
  // Only the target's price decides the basis: the starting ship's selection is not part of the price.
  const basis=end.origin==='manual'?'custom':
    end.origin==='history'||(!confirmed&&end.kind==='warbond'&&end.date)?'legacy':'current';
  const price=difference>0 || (difference===0 && pair.standard>0)?difference:null;
  return {difference,price,type,basis};
}

// Default planner legs use the latest dated WB valuation when it prices an upgrade.
// The current CCU remains available for the same pair.
export function routeCoupons(from,to,endWarbond) {
  const base={from:from.id,to:to.id,owned:false,variant:'',sku:'',sourceId:null,note:'',fromValue:from.msrp,toValue:to.msrp};
  const pair={from,to,standard:round(to.msrp-from.msrp)};
  const rows=[];
  if (amount(endWarbond?.price)) {
    const wb=deriveCoupon({...pair,end:endWarbond});
    if (amount(wb.price)) rows.push({...base,type:'WB',price:wb.price,price_basis:'legacy',date:endWarbond.date||null});
  }
  const ccu=deriveCoupon({...pair,end:currentPrice(to)});
  if (amount(ccu.price)) rows.push({...base,type:'CCU',price:ccu.price,price_basis:ccu.basis});
  return rows;
}

export function editionLabel(row,t){
  const labels={current:t('现行','Current'),legacy:t('历史','Historical'),custom:t('自定义价格','Custom price'),paint:t('附带涂装','With paint'),other:t('自定义内容','Custom extras')};
  return [...new Set([labels[row.price_basis],labels[row.variant]].filter(Boolean))].join(' · ') || t('来源记录','Source record');
}

export function couponExtras(row,t){
  return [row.variant==='paint'?t('附带涂装','With paint'):'',row.note||row.edition].filter(Boolean).join(' · ');
}

// A new listing can have a different source ID and the same terms. Only group
// the menu entries. Keep the selected record, including its original source.
export function distinctStepQuotes(rows,selectedId,t){
  const choices=new Map();
  for(const row of rows){
    const key=JSON.stringify([row.type,money(row.price),couponExtras(row,t)]);
    if(!choices.has(key)||row.id===selectedId)choices.set(key,row);
  }
  return [...choices.values()];
}

// true / false once the history is read, null while it is not.
export function warbondAvailable(rows){
  return rows===null?null:!!latestWarbond(rows);
}

export function renderPriceControl({ship,role,resolved,selection=defaultSelection(),available=null,english=false}){
 const t=(zh,en)=>english?en:zh;
 const warbond=resolved.kind==='warbond',manual=resolved.origin==='manual';
 // One toggle per ship: it shows the basis in use (原价 / WB) and switches to the other one.
 const blocked=!warbond&&available===false;
 const title=warbond?t('当前按 WB 价格计算，点击切回原价','Currently the WB price. Click to switch back to the regular price.')
  :blocked?t('该型号没有 WB 价格记录','No WB price on record for this model')
  :t('当前按原价计算，点击切换为最近 WB 价格','Currently the regular price. Click to switch to the latest WB price.');
  // Nothing is written under the figure: which price is in use is shown by the toggle and by the
 // highlighted row of the history list. The one exception is a WB price that cannot be shown.
 const missing=resolved.kind==='warbond'&&resolved.price==null?(resolved.missing==='loading'?t('读取 WB 价格…','Loading WB price…'):t('暂无 WB 价格记录','No WB price on record')):'';
 const foot=missing?`<div class="market-price-foot"><small class="market-price-origin" data-price-origin>${esc(missing)}</small></div>`:'';
 return `<div class="market-price${warbond?' is-wb':''}${manual?' is-manual':''}" data-price-role="${esc(role)}" data-price-ship="${esc(ship.id)}" data-price-kind="${warbond?'warbond':'regular'}">
  <div class="market-price-row"><b class="market-price-value" data-price-value>${money(resolved.price)}</b><div class="market-price-actions"><button type="button" class="market-price-toggle" data-price-kind="${warbond?'regular':'warbond'}" aria-pressed="${warbond}"${blocked?' disabled':''} title="${esc(title)}" aria-label="${esc(title)}"><i aria-hidden="true">⇄</i>${warbond?'WB':t('原价','Regular')}</button><button type="button" data-price-edit title="${t('改价','Edit price')}" aria-label="${esc(t('修改','Edit price for ') + (english ? ship.name : ship.zh || ship.name) + (english ? '' : '的价格'))}"><svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14.5 5.5 4 4M4 20l4.6-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z"></path></svg></button></div></div>
  ${foot}
 </div>`;
}

// One delegated listener for every price control inside scope.
// change(shipId, selection) is the single way out; the caller re-renders.
export function installPriceControls(scope,{change,reject=()=>{},cancel=()=>{}}={}){
 if(typeof scope?.addEventListener!=='function')return;
 const controlOf=target=>target?.closest?.('[data-price-ship]');
 scope.addEventListener('click',event=>{
  const button=event.target.closest?.('button');
  const control=controlOf(button);
  if(!button||!control||button.disabled)return;
  const shipId=control.dataset.priceShip;
  if(button.dataset.priceKind){change(shipId,{kind:button.dataset.priceKind,origin:'current'});return;}
  if(button.hasAttribute('data-price-edit')){editPriceInPlace(control,{change,reject,cancel});return;}
 });
}

// "$ 1,200.50" → 1200.5; anything else → null (an empty box is not $0).
export function parseManualPrice(text){
 const typed=String(text??'').replace(/[$,\s]/g,'');
 if(!/^[0-9]*\.?[0-9]+$/.test(typed))return null;
 const value=Number(typed);
 return amount(value)&&value<=100000?round(value):null;
}

// 改价 edits the figure where it stands: the <b> gives way to an input of about the
// same width, Enter or blur keeps the amount, Escape or an empty/invalid blur puts the
// old figure back. Nothing is added below the row.
export function editPriceInPlace(control,{change,reject=()=>{},cancel=()=>{},create=tag=>globalThis.document?.createElement(tag)}={}){
 const shown=control.querySelector('[data-price-value]'),editButton=control.querySelector('[data-price-edit]');
 const input=create?.('input');
 if(!shown||!input)return false;
 input.type='text';
 input.inputMode='decimal';
 input.className='market-price-input';
 input.dataset.priceInput='';
 input.setAttribute('aria-label','手动价格 / USD');
 // the figure as plain digits (225, not 225.00): that is what a person retypes
 const clean=String(shown.dataset.rawValue??shown.textContent).replace(/[^0-9.]/g,''),number=Number(clean);
 input.value=clean&&Number.isFinite(number)?String(round(number)):clean;
 const shownPrice=parseManualPrice(shown.textContent);
 const base=Math.max(Number(shown.offsetWidth)||0,72);
 const fit=()=>{input.style.width=Math.max(base,String(input.value).length*12+14)+'px';};
 fit();
 shown.replaceWith(input);
 control.classList.add('is-editing');
 if(editButton)editButton.disabled=true;
 let done=false;
 const close=()=>{done=true;control.classList.remove('is-editing');if(editButton)editButton.disabled=false;};
 const cancelEdit=()=>{if(done)return;close();cancel(control.dataset.priceShip);};
 const commit=()=>{
  if(done)return false;
  const value=parseManualPrice(input.value);
  if(value==null)return false;
  // Confirming the figure as it stood is not an edit: the price keeps its origin and its colour.
  if(value===shownPrice){close();cancel(control.dataset.priceShip);return true;}
  close();
  change(control.dataset.priceShip,{kind:control.dataset.priceKind,origin:'manual',price:value});
  return true;
 };
 input.addEventListener('keydown',event=>{
  if(event.key==='Enter'){
   event.preventDefault();
   if(commit())editButton?.focus?.({preventScroll:true});
   else{input.classList.add('is-invalid');input.setAttribute('aria-invalid','true');reject('请填写 0 – 100000 之间的美元价格。');}
  }else if(event.key==='Escape'){event.preventDefault();cancelEdit();editButton?.focus?.({preventScroll:true});}
 });
 input.addEventListener('input',()=>{input.classList.remove('is-invalid');input.removeAttribute('aria-invalid');fit();});
 input.addEventListener('blur',()=>{if(!commit())cancelEdit();});
 input.focus();
 input.select();
 return true;
}

// The two chosen prices as one quote of the shape 「我的 WB / CCU 报价」 stores.
export function quoteFromPrices({from,to,standardDifference=null}){
  const price=upgradeDifference(from,to);
  if(price==null)return {error:'两艘船都有价格后才能保存为报价。'};
  if(price<=0)return {error:'所选价格下目标不高于起始，不能保存为升级报价。'};
  // The start ship sets the kind: a warbond start means a WB upgrade, which never
  // costs more than the standard difference of the same direction (the planners
  // drop such quotes silently, so refuse them here with a reason instead).
  const warbond=from.kind==='warbond';
  if(warbond&&standardDifference!=null&&price>standardDifference)return {error:'WB 升级不会高于该方向的标准差额（'+money(standardDifference)+'），请检查所选价格。'};
  return {type:warbond?'WB':'CCU',price};
}

export function personalQuote({fromId,toId,from,to,standardDifference=null,checkedAt=new Date().toISOString()}){
  const quote=quoteFromPrices({from,to,standardDifference});
  if(quote.error)return quote;
  const basis=resolved=>(resolved.kind==='warbond'?'WB':'原价')+' '+money(resolved.price)+(resolved.origin==='manual'?'（手动）':resolved.date?'（'+resolved.date+'）':'');
  return {...quote,from:String(fromId),to:String(toId),note:'左栏所选价格：起始 '+basis(from)+' → 目标 '+basis(to),
   pricing_type:quote.type,sale_type:'unknown',current_sale_status:'unknown',last_sale_at:null,sale_end_at:null,
   status_checked_at:checkedAt,verification:'user_reported',evidence_url:null};
}

export function recentUpgradeOffers({checkedAt,coverage,rows=[]}) {
  return rows.map(row=>{
    if (!Array.isArray(row)) return row;
    const [from,to,type,price,sku,limitedTimeOffer,stock,observedAt]=row;
    return {from,to,type,price,sku,limitedTimeOffer,stock,checked_at:observedAt||coverage?.originsCheckedAt?.[from]||checkedAt,availableNow:true};
  });
}

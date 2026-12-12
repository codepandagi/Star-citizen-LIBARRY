import {availableUnits, inventoryCoupon, inventoryLot, known} from './ccu-chain.js';
import {installChainView} from './ccu-chain-view.js';
import {deriveCoupon, money, routeCoupons} from './ccu-price-draft.js';
import {shipName} from './ship-price-history.js';
import {shipArt,upgradeArt} from './ccu-ship-art.js';
import {installShipSnapshot} from './ccu-ship-snapshot.js';
import {notify} from './ccu-workbench.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Keep edition and pricing metadata separate from the user's original note.
export function upgradeForHangar(row){
  return {from:row.from,to:row.to,price:known(row.price)&&row.price>0?row.price:null,quantity:1,
    type:row.type==='WB'||row.type==='CCU'?row.type:'UNKNOWN',variant:row.variant||'',
    price_basis:row.price_basis||null,sku:row.sku||'',note:row.note||''};
}

export function installTicketDesk({section, workbench, ships, liveShips=ships, getPair, getPairIds, getRouteWarbonds, getPlanOffers, choosePair, getInventory, addShips, loadSnapshot, english, siteOrigin}) {
  const t = (zh,en) => english ? en : zh;
  const title = id => shipName(ships.get(id),english) || id;
  const desk = section.querySelector('[data-ticket-desk]');
  const official=section.querySelector('#market-official');
  const stacked=()=>getComputedStyle(official).position!=='sticky';
  const ledger = section.querySelector('[data-market-ledger]');
  const inventoryBox = ledger.querySelector('[data-brief-inventory]');
  const historyBox = ledger.querySelector('[data-history-list]');
  const form = section.querySelector('#market-report');
  const baseline=desk.querySelector('#market-baseline'), addButton=desk.querySelector('#market-plan');
  const meta=desk.querySelector('[data-ticket-meta]');
  meta.innerHTML='<b data-coupon-type></b>';
  // The card follows the tool open on the right: one green button whose name and action belong to
  // that tool, and on phones a full-size 「查看工具 ↓」. The owned / paint / extras row, the per-tool
  // second button and 「恢复官网原价」 were taken out on 2026-12-08 (the 原价 / WB switch of either
  // ship returns to the catalog price and drops a selected coupon). The ticket still carries owned,
  // paint and note for records that come with them.
  desk.querySelector('[data-ticket-controls]').innerHTML=`<div class="ccu-ticket-tools"><button type="button" data-jump-tools>${t('查看工具 ↓','View tools ↓')}</button></div>`;
  desk.querySelector('[data-ticket-controls]').insertAdjacentHTML('afterbegin',`<div class="ccu-route-draft" data-route-draft hidden><span role="status"></span><button type="button" data-cancel-draft>${t('取消','Cancel')}</button></div>`);
  const find=selector=>desk.querySelector(selector);
  const draftBox=find('[data-route-draft]'),routeDraftKey='dsa-ccu-route-draft-v1';
  let routeDraft=null;
  try { routeDraft=JSON.parse(sessionStorage.getItem(routeDraftKey)); } catch {}
  function setDraft(value) {
    routeDraft=value;
    try { if (value) sessionStorage.setItem(routeDraftKey,JSON.stringify(value)); else sessionStorage.removeItem(routeDraftKey); } catch {}
  }
  const extras={owned:false,paint:false,note:''};let extrasEdited=false;
  let pairKey='',nextPreset=null,source=null,reportDraft=null,briefRows=[],pendingHull=null;
  let snapshot;
  const chain=installChainView(workbench.root.querySelector('[data-pane="planner"][role=tabpanel]'),{
    section,ships,english,getInventory,getPairIds,getPlanOffers,onAdd:addSelection,onNodePair(leg,reveal=false){
      // Browsing a ship shouldn't discard a pending insertion or selected hull.
      if (!reveal && (routeDraft || pendingHull)) return;
      setDraft(null);nextPreset=null;pendingHull=null;
      official.scrollTop=0;
      if (reveal && stacked()) official.scrollIntoView({block:'start',behavior:'instant'});
      showLeg(leg,reveal);
    },onBranch(row){
      if(row.projectedGap){
        nextPreset={from:row.from,to:row.to,ticket:null};
        choosePair(row.from,row.to);update();
      }else useCoupon({...row,channel:'chain'});
    },async priceLegs(ids){
      const prices=await getRouteWarbonds(ids.slice(1));
      return ids.slice(1).flatMap((id,i)=>routeCoupons(ships.get(ids[i]),ships.get(id),prices.get(id)));
    },onDraft(draft,first,origin){
      const back=getPairIds();
      setDraft({...draft,back,backSource:source});
      useCoupon({...first,channel:'chain'});
      if(workbench.pane()!=='planner') workbench.select('planner');
      if(origin==='planner'||origin==='edge') {
        if(stacked()) desk.scrollIntoView({block:'center',behavior:'instant'});
        else official.scrollTop=Math.max(0,desk.offsetTop+desk.offsetHeight-official.clientHeight+8);
      }
      find('[data-cancel-draft]').focus({preventScroll:true});
    },onSaved:update,notify
  });

  const wishKey='dsa-ccu-wishlist-v1';
  const wishes=()=>{try{const rows=JSON.parse(localStorage.getItem(wishKey)||'[]');return Array.isArray(rows)?rows:[];}catch{return [];}};
  const wishList=document.createElement('details');
  wishList.className='ccu-wishlist';wishList.dataset.noTranslate='';
  workbench.root.querySelector('[data-pane="community"][role=tabpanel]').prepend(wishList);
  function drawWishes(){
    const rows=wishes().filter(row=>row&&ships.has(row.from)&&ships.has(row.to));
    wishList.hidden=!rows.length;
    wishList.innerHTML='<summary>'+t('我的心愿单','My wishlist')+' · '+rows.length+'</summary>'+rows.map(row=>
      '<div><button type="button" data-wish-from="'+esc(row.from)+'" data-wish-to="'+esc(row.to)+'">'+esc(title(row.from)+' → '+title(row.to))+'</button><span>'+t('期望价','Target')+' '+money(row.price)+'</span><button type="button" data-remove-wish aria-label="'+t('移除心愿','Remove from wishlist')+'">×</button></div>').join('');
  }
  function saveWishes(rows){try{localStorage.setItem(wishKey,JSON.stringify(rows));drawWishes();return true;}catch{notify(t('心愿单保存失败。','Could not save the wishlist.'));return false;}}
  wishList.addEventListener('click',event=>{
    const item=event.target.closest('div')?.querySelector('[data-wish-from]');
    if(!item)return;
    const {wishFrom:from,wishTo:to}=item.dataset;
    if(event.target.closest('[data-remove-wish]'))saveWishes(wishes().filter(row=>row.from!==from||row.to!==to));
    else if(event.target.closest('[data-wish-from]'))choosePair(from,to);
  });
  drawWishes();
  function snapshotAction(action,ids,[from,to]){
    if(action==='ships'){
      try{addShips(ids);notify(t('已录入 '+ids.length+' 艘船。',ids.length+' ships added to your hangar.'));}catch(err){notify(err.message);}
      return;
    }
    if(action==='start'){choosePair(ids[0],'');workbench.select('planner',{scroll:true});chain.selectStart(ids[0]);return;}
    const row=ticket();
    if(!row||row.from!==from||row.to!==to)return;
    if(action==='chain'){addSelection();return;}
    if(action==='coupon'){addHangar(row);return;}
    if(action==='wish' && known(row.price)){
      const other=wishes().filter(item=>item.from!==from||item.to!==to);
      if(saveWishes([...other,{from,to,price:row.price}]))notify(t('已保存到价格记录里的心愿单。','Saved to the wishlist in Price records.'));
    }
  }
  function syncSnapshot(){
    if(workbench.pane()!=='snapshot')return;
    const [from,to]=getPairIds();
    if(!snapshot){
      snapshot=installShipSnapshot(workbench.root.querySelector('[data-pane="snapshot"][role=tabpanel]'),{
        ships:liveShips,english,siteOrigin,loadSnapshot,onPair:choosePair,onAction:snapshotAction,getQuote(a,b){
          const row=ticket();
          return row?.from===a&&row?.to===b?row:null;
        }
      });
    }
    if(!snapshot.aligned(from,to))snapshot.setSelection([from,to],{pin:true});
    snapshot.drawBar();
    void snapshot.load();
  }

  const draftKey='dsa-ccu-selected-coupon-v2';
  function remember(){
    if(!pairKey)return;
    try{sessionStorage.setItem(draftKey,JSON.stringify({pairKey,source,owned:extras.owned,paint:extras.paint,note:extras.note,extrasEdited}));}catch{}
  }
  function restore(key){
    pairKey=key;source=null;extras.owned=false;extras.paint=false;extras.note='';extrasEdited=false;
    try{
      let draft=JSON.parse(sessionStorage.getItem(draftKey));
      if(!draft){
        const old=JSON.parse(sessionStorage.getItem('dsa-ccu-selected-coupon-v1'));
        if(old?.pairKey===key){
          const [from,to]=JSON.parse(key);
          const preset=old.explicitPrice?{from,to,type:old.explicitType,price:old.price===''?null:Number(old.price),sku:old.sku,
            variant:old.variant,price_basis:old.source?.sourceId?null:'custom',channel:'draft',...old.source}:null;
          draft={pairKey:key,source:preset,owned:old.owned,paint:old.variant==='paint',note:old.note,extrasEdited:!!old.note};
        }
      }
      if(draft?.pairKey!==key)return;
      source=draft.source||null;extras.owned=!!draft.owned;extras.paint=!!draft.paint;extras.note=draft.note||'';extrasEdited=!!draft.extrasEdited;
    }catch{}
  }
  function loadPreset(row){
    source=row;extras.owned=!!row?.owned;extras.paint=row?.variant==='paint';extras.note=row?.note||'';extrasEdited=false;remember();
  }
  function selectedSource() {
    const [from,to]=getPairIds();
    if (nextPreset && nextPreset.from===from && nextPreset.to===to) return nextPreset.ticket;
    return source && source.from===from && source.to===to ? source : null;
  }
  function ticket(pair=getPair()){
    if(!pair) {
      // A priced insertion or a real lot can be confirmed while ship history is loading.
      const staged=selectedSource();
      return ['chain','inventory'].includes(staged?.channel)?staged:null;
    }
    const {price,type,basis,difference}=deriveCoupon(pair,source);
    if(source?.channel==='chain')return {...source,type,price,price_basis:basis,difference};
    const extra=extras.note.trim();
    const variant=extras.paint?'paint':extra&&(extrasEdited||!source||source.variant==='other')?'other':basis;
    const sameEdition=source && (!extrasEdited || (extras.paint===(source.variant==='paint') && extra===(source.note||'').trim()));
    return {from:pair.from.id,to:pair.to.id,type,price,difference,owned:extras.owned,variant:variant||source?.variant||'',
      price_basis:basis,note:extra,sku:sameEdition?(source.sku||''):'',sourceId:source?.sourceId||null,
      date:source?.date||pair.end.date||pair.start.date||null,
      fromValue:pair.from.msrp,toValue:pair.to.msrp,baseEstimate:pair.start.price,baseSelected:pair.start.origin!=='current'||pair.start.kind==='warbond'};
  }
  function planSelection(row) {
    if (!row) return {quote:null,coupon:null};
    const selected=selectedSource();
    if (selected?.channel==='inventory' && selected.stockKey) {
      const exact=getInventory().inventory.find(item=>availableUnits(item)>0 && inventoryLot(item).stockKey===selected.stockKey);
      const coupon=exact?inventoryLot(exact).coupon:null;
      return {quote:coupon,coupon};
    }
    const planned=chain.plannedCoupon(row);
    if (planned && !row.owned) return {quote:row,coupon:planned};
    const preference=chain.stockPreference(row);
    const stock=inventoryCoupon(row,getInventory().inventory,preference);
    if (stock) {
      const needsStock=row.owned || !known(row.price) || !(ships.get(row.to)?.msrp>ships.get(row.from)?.msrp);
      return {quote:needsStock?{...row,...stock}:row,coupon:stock};
    }
    if (!row.owned && known(row.price)) return {quote:row,coupon:row};
    // A saved inventory selection may outlive its unit; a planned step can
    // still use the current CCU difference when no recorded price is usable.
    const fromValue=ships.get(row.from)?.msrp,toValue=ships.get(row.to)?.msrp;
    const quote={from:row.from,to:row.to,fromValue,toValue,price:toValue>fromValue?(Math.round(toValue*100)-Math.round(fromValue*100))/100:null,
      type:'CCU',owned:false,price_basis:'current'};
    return {quote,coupon:quote};
  }
  function update(){
    if(routeDraft && routeDraft.stamp!==chain.draftStamp())setDraft(null);
    const pair=getPair();
    if(pair){
      const key=JSON.stringify([pair.from.id,pair.to.id]);
      if(key!==pairKey)restore(key);
      if(nextPreset?.from===pair.from.id&&nextPreset.to===pair.to.id){loadPreset(nextPreset.ticket);nextPreset=null;}
    }
    syncSnapshot();
    const row=ticket(pair),pane=workbench.pane();
    const shown=pane==='planner'?planSelection(row).coupon:row;
    draftBox.hidden=!routeDraft || pane!=='planner';
    if(!draftBox.hidden){
      const path=[routeDraft.from,routeDraft.middle,routeDraft.to].filter(Boolean).map(title).join(' → ');
      draftBox.querySelector('[role=status]').textContent=t('待加入','Pending')+' · '+path;
    }
    // One green button, named after what it does in the tool open on the right.
    const label={planner:t('加入链条','Add to chain'),hangar:t('加入机库','Add to hangar'),community:t('进入记录','Enter a record'),snapshot:t('商品查询','Look up offers')};
    addButton.textContent=(label[pane]||label.planner)+' →';
    addButton.dataset.pane=pane;
    // A chain needs a priced (or owned) coupon; the other tools take the pair as it stands.
    addButton.disabled=!shown || (pane==='planner'?!known(shown.price)&&!shown.owned:!pair);
    if(pendingHull && pane==='planner' && getPairIds()[0]===pendingHull.ship) {
      addButton.disabled=false;find('[data-coupon-type]').textContent=t('船体','Ship');
    } else find('[data-coupon-type]').textContent=shown && shown.type!=='UNKNOWN' ? shown.type : '—';
    // One word to the left of the figure and nothing under it (user, 2026-12-10: no small print on this line).
    if(row && !desk.querySelector('[data-ticket-controls]').hidden){
      baseline.innerHTML=`<div class="ccu-delta"><span>${t('花费','Cost')}</span><strong>${money(pane==='planner'?shown?.price:source?row.price:row.difference)}</strong></div>`;
    }
    const context=section.querySelector('[data-record-context]');
    if(context)context.textContent=pair?[title(pair.from.id),title(pair.to.id)].join(' → '):t('请选择起始和目标载具','Select a ship pair');
    const open=section.querySelector('[data-open-report]');if(open)open.disabled=!pair;
    if(reportDraft && workbench.reportOpen() && row)syncReport(row);
  }

  function confirmInPlanner(commit,stockKey){
    // Only entering the tool or starting an empty chain needs the tool header.
    if(workbench.pane()!=='planner' || !workbench.root.querySelector('[data-chain-ship]')){
      workbench.select('planner',{scroll:true});
      return commit();
    }
    return chain.keepPosition(commit,stacked(),stockKey);
  }
  function addSelection(){
    if(pendingHull && pendingHull.ship===getPairIds()[0]) {
      const stock=getInventory().fleet.find(r=>r.ship===pendingHull.ship && r.id===pendingHull.id && r.price===pendingHull.price && availableUnits(r)>0);
      pendingHull=null;
      if(stock)confirmInPlanner(()=>chain.setStart(stock.ship,stock.price));
      else notify(t('这艘库存船已不可用。','The selected ship is no longer available.'));
      update();return;
    }
    const selected=selectedSource();
    if(!routeDraft && selected?.channel==='inventory' && selected.stockKey){
      return confirmInPlanner(()=>chain.addStock(selected.stockKey),selected.stockKey);
    }
    const {quote:row}=planSelection(ticket());
    if(!row){desk.scrollIntoView({block:'nearest'});return;}
    if(routeDraft){
      const ok=confirmInPlanner(()=>chain.commitDraft(routeDraft,row));
      if(!ok){notify(t('当前路线已变化，请重新选择要接入的船段。','The route changed. Choose the segment again.'),{hold:3600});setDraft(null);update();return;}
      setDraft(null);update();return 'ready';
    }
    return confirmInPlanner(()=>chain.add(row));
  }
  // What the green button does follows the tool open on the right.
  function primary(){
    const pane=workbench.pane(),row=ticket();
    if(pane==='hangar')return addHangar(row);
    if(pane==='community'){workbench.openReport();return;}
    if(pane==='snapshot'){lookUpOffers();return;}
    return addSelection();
  }
  function lookUpOffers(){
    const pair=getPair();if(!pair)return;
    workbench.select('snapshot',{scroll:true});
    snapshot.setSelection([pair.from.id,pair.to.id],{reveal:true});
  }
  // 加入机库 files the coupon as one owned upgrade, through the hangar's own import check, so the
  // stock list, the chain and the brief list below all see it at once.
  function addHangar(row){
    if(!row)return;
    let answered=false;
    const upgrade=upgradeForHangar(row);
    window.dispatchEvent(new CustomEvent('dsa-inventory-add-upgrade',{detail:{upgrade,done:result=>{
      answered=true;
      notify(result.ok?(known(upgrade.price)?t('已加入机库。','Added to your hangar.'):t('已加入机库，成本记为待核。','Added to your hangar with the cost still to confirm.')):result.error,{hold:result.ok?2600:4200});
    }}}));
    if(!answered)notify(t('机库尚未就绪，请稍后再试。','The hangar is not ready yet. Try again shortly.'),{hold:4200});
  }
  function syncReport(row){
    const f=form.elements,formPaint=form.querySelector('[data-report-paint]');
    if(!reportDraft.amountEdited && f.currency.value==='USD')f.price.value=known(row.price)&&row.price>0?row.price:'';
    if(!reportDraft.extrasEdited){formPaint.checked=extras.paint;f.note.value=extras.note;}
    f.note.required=formPaint.checked;
    const basis=reportDraft.amountEdited||f.currency.value!=='USD'?'custom':row.price_basis;
    const customExtra=f.note.value.trim() && (row.variant==='other'||reportDraft.extrasEdited);
    f.type.value=row.type;f.price_basis.value=basis||'';
    f.variant.value=formPaint.checked?'paint':customExtra?'other':basis||'recorded';
    const sameEdition=formPaint.checked===extras.paint && f.note.value.trim()===row.note;
    f.cig_id.value=sameEdition&&/^[0-9]{1,20}$/.test(row.sku)?row.sku:'';
    form.querySelector('[data-report-basis]').textContent=[title(row.from)+' → '+title(row.to),row.type==='UNKNOWN'?'':row.type].filter(Boolean).join(' · ');
  }
  function prepareReport(){
    const row=ticket();if(!row)return false;
    if(!workbench.reportOpen() || !reportDraft){
      form.reset();reportDraft={amountEdited:false,extrasEdited:false};
      form.elements.currency.value='USD';
      // A coupon taken from a player record keeps that record's type, so recording it again on
      // the same day updates the original instead of adding a second one.
      form.elements.kind.value=row.owned||source?.kind==='trade'?'trade':'asking';
      form.elements.sale_type.value=source?.sale_type || 'unknown';
    }
    syncReport(row);return true;
  }
  form.addEventListener('input',event=>{
    if(!workbench.reportOpen() || !reportDraft)return;
    const f=form.elements;
    if(event.target===f.currency){reportDraft.amountEdited=false;f.price.value='';}
    if(event.target===f.price)reportDraft.amountEdited=true;
    if(event.target===f.note||event.target.hasAttribute('data-report-paint'))reportDraft.extrasEdited=true;
    const row=ticket();if(row)syncReport(row);
  });
  desk.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button||button.disabled)return;
    if(button.hasAttribute('data-cancel-draft') && routeDraft){
      const {back,backSource}=routeDraft;setDraft(null);
      if(backSource && backSource.from===back[0] && backSource.to===back[1])useCoupon(backSource);
      else { nextPreset={from:back[0],to:back[1],ticket:null};choosePair(...back);update(); }
      addButton.focus({preventScroll:true});return;
    }
    if(button===addButton){primary();return;}
    if(button.hasAttribute('data-jump-tools')){workbench.select(workbench.pane(),{scroll:true});workbench.root.querySelector('[aria-selected=true]')?.focus({preventScroll:true});return;}
  });
  function useCoupon(row,pane){
    nextPreset={from:row.from,to:row.to,ticket:row};choosePair(row.from,row.to);update();
    if(pane)workbench.select(pane,{scroll:true});
  }
  function stepPair(side,anchor){
    if(!anchor)return;
    showLeg(chain.getAdjacentLeg(side,anchor),true);
  }
  function showLeg(leg,focusMissing){
    if(leg.ticket){
      useCoupon({...leg.ticket,channel:'chain'});
    }else{
      const missing=!leg.from?'from':!leg.to?'to':null;
      nextPreset=missing?null:leg;
      if(missing)loadPreset(null);
      choosePair(leg.from,leg.to,{focus:focusMissing?missing:null});
      update();
    }
  }
  function planRecord(row){
    const pair=getPair();
    if(!pair||row.currency!=='USD'||row.from!==pair.from.id||row.to!==pair.to.id)return;
    setDraft(null);
    useCoupon({...row,channel:'community',date:row.observed_date,sku:row.cig_id,sourceId:row.id,owned:false});
    return addSelection();
  }
  function renderInventory() {
    const {fleet,inventory}=getInventory();
    briefRows=[...fleet.map(row=>({...row,shipRow:true})),...inventory].filter(row=>availableUnits(row)>0);
    const current=getPair();
    const related=row=>!!current && [row.ship,row.from,row.to].some(id=>id && (id===current.from.id||id===current.to.id));
    briefRows.sort((a,b)=>Number(related(b))-Number(related(a)));
    inventoryBox.innerHTML=briefRows.length?`<div class="ccu-brief-list">${briefRows.map((row,i)=>{
      const text=row.shipRow?title(row.ship):title(row.from)+' → '+title(row.to);
      return `<button type="button" data-brief-row="${i}">${row.shipRow?shipArt(ships.get(row.ship)):upgradeArt(ships.get(row.from),ships.get(row.to))}<span><b>${esc(text)}</b><small>${esc(row.shipRow?t('船体','Ship'):row.pricing_type||row.type||'UNKNOWN')} · ${esc(known(row.price)?money(row.price):t('成本待核','Unknown cost'))} · ×${esc(availableUnits(row))}</small></span><span>${row.shipRow?t('用作起始','Start here'):t('选用','Select')} →</span></button>`;
    }).join('')}</div>`:`<p>${t('尚无可用的机库船体或升级券。','No hangar ships or coupons yet.')}</p>`;
    inventoryBox.insertAdjacentHTML('beforeend',`<button type="button" data-open-hangar>${t('打开我的机库','Open my hangar')} →</button>`);
  }
  function ledgerMode(value) {
    const showStock=value==='inventory';
    historyBox.hidden=showStock; inventoryBox.hidden=!showStock;
    ledger.querySelector('[data-history-legend]').hidden=showStock;
    for(const button of ledger.querySelectorAll('[data-ledger-mode]')) button.setAttribute('aria-pressed',String(button.dataset.ledgerMode===value));
    if(showStock) renderInventory();
  }
  ledger.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.dataset.ledgerMode) ledgerMode(button.dataset.ledgerMode);
    if(button.hasAttribute('data-open-hangar')) workbench.select('hangar',{scroll:true});
    if(button.hasAttribute('data-brief-row')){
      const row=briefRows[Number(button.dataset.briefRow)];
      if(!row)return;
      if(row.shipRow) {
        setDraft(null);pendingHull=row;nextPreset=null;
        choosePair(row.ship,getPair()?.to.id===row.ship?'':getPair()?.to.id || '',{focus:'to'});
        workbench.select('planner');
      } else {
        setDraft(null);pendingHull=null;
        workbench.select('planner');
        useCoupon({...row,stockKey:inventoryLot(row).stockKey,channel:'inventory',type:row.pricing_type||row.type,owned:true,sku:row.sku||row.cig_id,sourceId:row.id || null});
        notify(t('已带入这张库存券。','Hangar coupon selected.'));
        desk.scrollIntoView({block:'nearest'});
      }
    }
  });
  window.addEventListener('dsa-inventory-changed',()=>{if(!inventoryBox.hidden)renderInventory();chain.refresh();update();});
  window.addEventListener('dsa-select-start',event=>{
    if(workbench.visible() && ships.has(event.detail?.ship)) chain.setStart(event.detail.ship,event.detail.price);
  });
  ledgerMode('history'); update();
  function refreshPair(from,to){
    if(pendingHull && pendingHull.ship!==from)pendingHull=null;
    chain.syncMiddle();
    if(nextPreset && (nextPreset.from!==from || nextPreset.to!==to))nextPreset=null;
    if(routeDraft && (routeDraft.from!==from || (routeDraft.middle||routeDraft.to)!==to))setDraft(null);
    update();
    if(!inventoryBox.hidden)renderInventory();
  }
  return {update,useCoupon,stepPair,planRecord,prepareReport,refreshPair,useShipPrices(){source=null;nextPreset=null;remember();}};
}

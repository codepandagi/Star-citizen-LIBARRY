import {currentStockOffers,projectStockPlan,setStockRule,stockAllowance,stockLots} from './ccu-stock-plan.js';
import {CHAIN_BOOK_KEY, activateTicket, addReferenceQuote, adjacentLeg, comparisonLeg, nearbyShips, shipLeg, branchControls, createChain, insertMiddleShip, inventoryOptions, joinTicket, known, pickInventory, inventoryLot, gapCoupon, anchorProjectedLeg, removeChainPart, allowChainStep, extendToCoupon, removeRelations, selectRelation, stageChain, middleSpan, planEnds, projectChain, readChainBook, rejoinShips} from './ccu-chain.js';
import {couponExtras,distinctStepQuotes,money} from './ccu-price-draft.js';
import {shipName} from './ship-price-history.js';
import {shipArt} from './ccu-ship-art.js';
import {installCCUSearch} from './ccu-search.js';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const usd = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', minimumFractionDigits:0, maximumFractionDigits:2});
const shortMoney = value => known(value) ? usd.format(value) : '—';

export function installChainView(host, {section, ships, getInventory, getPairIds, priceLegs, getPlanOffers, onDraft, onSaved, onBranch, onNodePair, onAdd, english, notify = null}) {
  const t = (zh,en) => english ? en : zh;
  const name = id => shipName(ships.get(id), english) || id;
  const book = readChainBook(ships);
  let state = book.chains.find(chain => chain.id === book.activeId);
  const unsaved = new Set();
  const messages = {
    ready:t('已更新这段路线。','Route updated.'),
    alternative:t('已保存这段路线的参考报价。','Reference price saved for this step.'),
    covered:t('这两个型号之间已有更细的路线。','These models are already connected through intermediate stops.'),
    branch:t('已选用该型号，可在船图切换。','Model selected. Switch models on the ship image.'),
    duplicate:t('路线中已有这一段和相同报价。','This step already has this quote.'),
    cycle:t('这段路线会绕回已经经过的型号。','This step would loop back to a model already on the route.'),
    ineligible:t('这个方向按现价无法新购，机库中需要有对应的历史券。','This direction requires a matching historical upgrade in your hangar.'),
    invalid:t('请选择两个不同型号，并核对券价。','Choose two different models and check the coupon price.')
  };
  const kind = value => value === 'UNKNOWN' ? t('属性待核','Unconfirmed') : value;
  const extras = row => couponExtras(row,t);
  const insertLabel = t('插入中间船','Insert intermediate ship');
  // One line on top: the start ship and the target ship as search pickers, the chain switcher at its
  // end. The chain that joins the two ships is on the cards below.
  host.innerHTML = `<section class="ccu-chain" data-no-translate>
    <div class="ccu-chain-route">
      <label class="ccu-chain-ship"><span>${t('起始船','Start ship')}</span><select id="ccu-chain-start"></select></label>
      <button type="button" class="ccu-insert-ship" data-insert-ship="planner" aria-label="${insertLabel}" title="${insertLabel}" aria-haspopup="dialog" aria-controls="ccu-middle-panel">+</button>
      <label class="ccu-chain-ship"><span>${t('终点船','Target ship')}</span><select id="ccu-chain-target"></select></label>
      <details class="ccu-chain-picker"><summary><span class="ccu-chain-title" data-chain-title></span><span class="ccu-chain-count" data-chain-count></span></summary>
        <div class="ccu-chain-menu"><div class="ccu-chain-list" role="group" aria-label="${t('选择升级链','Choose an upgrade chain')}" data-chain-list></div>
        <button type="button" data-new-chain>＋ ${t('新建链条','New chain')}</button></div></details>
    </div>
    <div data-chain-content></div>
    <section class="ccu-chain-stock" aria-labelledby="ccu-stock-title">
      <div class="ccu-stock-head"><h3 id="ccu-stock-title">${t('规划用券','Plan upgrades')}</h3>
        <div class="ccu-stock-modes" role="group" aria-label="${t('自动规划策略','Automatic route strategy')}">
          <button type="button" data-stock-mode="inventory" aria-pressed="false">${t('库存优先','Inventory first')}</button>
          <button type="button" data-stock-mode="optimal" aria-pressed="false">${t('最优链','Lowest cost')}</button>
        </div>
      </div>
      <p class="ccu-stock-policy" data-stock-policy></p>
      <div data-stock-list></div>
    </section><p class="ccu-chain-status" role="status"></p>
    <dialog class="ccu-node-dialog ccu-node-menu" aria-labelledby="ccu-node-title"></dialog>
    <dialog class="ccu-node-dialog ccu-route-confirm" aria-labelledby="ccu-route-title">
      <div class="ccu-dialog-head"><h3 id="ccu-route-title"></h3><small data-confirm-text></small></div>
      <ul data-confirm-legs></ul>
      <div class="ccu-confirm-foot"><p class="ccu-confirm-after" data-confirm-after></p><div class="ccu-node-actions"><button type="button" data-confirm-cancel data-autofocus>${t('取消','Cancel')}</button><button type="button" class="primary" data-confirm-ok>${t('确认移除','Remove')}</button></div></div>
    </dialog>
  </section>`;
  const content = host.querySelector('[data-chain-content]');
  const dialog = host.querySelector('.ccu-node-dialog:not(.ccu-route-confirm)'), confirmBox = host.querySelector('.ccu-route-confirm');
  const status = host.querySelector('[role=status]');
  const picker = host.querySelector('.ccu-chain-picker');
  const startSelect = host.querySelector('#ccu-chain-start'), endSelect = host.querySelector('#ccu-chain-target');
  section.insertAdjacentHTML('beforeend',`<dialog id="ccu-middle-panel" class="ccu-node-dialog ccu-middle-dialog" aria-label="${insertLabel}" data-no-translate>
    <select id="ccu-middle-ship"></select><p role="status" data-middle-status></p></dialog>`);
  const middleDialog = section.querySelector('#ccu-middle-panel'), middleSelect = middleDialog.querySelector('select');
  let view, manual, stockPlan, branches, selected = null, frame = 0;
  let editPoint=null, returnPoint=null;
  let saleOffers=[],offerRequest=null,loadedAt=0;
  function updateOffers() {
    if (!getPlanOffers || offerRequest || Date.now()-loadedAt<300000) return;
    offerRequest=Promise.resolve().then(getPlanOffers).then(rows=>{
      if (JSON.stringify(rows)===JSON.stringify(saleOffers))return;
      saleOffers=rows||[];loadedAt=Date.now();
      if (dialog.open)dialog.addEventListener('close',render,{once:true});else render();
    }).catch(()=>{}).finally(()=>{loadedAt=Date.now();offerRequest=null;});
  }
  // The chain switcher opens as a panel under its control: a click elsewhere or Escape closes it.
  document.addEventListener('click', event => { if (picker.open && !picker.contains(event.target)) picker.open = false; });
  host.addEventListener('keydown', event => {
    if (event.key === 'Escape' && picker.open) { picker.open = false; picker.querySelector('summary').focus({preventScroll:true}); }
  });
  // Cards hang off the control they belong to: the node actions off the ship card, the confirmation
  // off the picker that asked for it. Each is a plain non-modal dialog placed under its anchor, or
  // above it when the space below is short, that follows the anchor while the page scrolls and
  // closes on a click elsewhere or Escape. Nothing covers the rest of the page (user, 2026-12-09).
  const hanging = new Map();
  const rehang = () => { for (const [pop, item] of hanging) { if (item.anchor.isConnected) item.place(); else pop.close(); } };
  addEventListener('scroll', rehang, true);
  addEventListener('resize', rehang);
  window.visualViewport?.addEventListener('resize',rehang);
  window.visualViewport?.addEventListener('scroll',rehang);
  const resizeMenu = new ResizeObserver(entries => {
    for (const {target} of entries) if (target.open) hanging.get(target)?.place();
  });
  for (const pop of [dialog, confirmBox, middleDialog]) pop.addEventListener('close', () => {
    if (pop.open) return;
    if (pop===dialog) hanging.get(pop)?.anchor.setAttribute('aria-expanded','false');
    resizeMenu.unobserve(pop);
    hanging.delete(pop);
  });
  document.addEventListener('pointerdown', event => {
    for (const [pop, item] of hanging) if (!pop.contains(event.target) && !item.anchor.contains(event.target)) pop.close();
  });
  // Escape closes from wherever the focus is (a card opened by a touch may hold no focus).
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    for (const [pop,item] of [...hanging]) { pop.close();item.anchor.focus({preventScroll:true});event.preventDefault(); }
  });
  function hang(pop, anchor, focus) {
    // One card at a time.
    for (const other of [...hanging.keys()]) if (other !== pop) other.close();
    if (pop.open) pop.close();
    const nearby=pop.querySelector('.ccu-near-list');
    const place = (opening=false) => {
      const viewport = window.visualViewport;
      const x = viewport?.offsetLeft || 0, y = viewport?.offsetTop || 0;
      const width = viewport?.width ?? innerWidth, height = viewport?.height ?? innerHeight;
      const a = anchor.getBoundingClientRect();
      let ceiling=y+8;
      const header=document.querySelector('body > header')?.getBoundingClientRect();
      if (header && header.top<=ceiling) ceiling=Math.max(ceiling,header.bottom+8);
      const tabs=section.querySelector('.ccu-workbench-tabs')?.getBoundingClientRect();
      if (tabs && tabs.top<=ceiling) ceiling=Math.max(ceiling,tabs.bottom+8);
      if (y+height-ceiling<180) ceiling=y+8; // Leave space when the phone keyboard is open.
      const available=Math.max(1,y+height-ceiling-8);
      pop.style.maxHeight=available+'px';
      const before=a.top-ceiling-9, after=y+height-a.bottom-17;
      if (nearby) {
        // Only the ship list scrolls. Reserve the heading and actions, and
        // keep the selected card visible on a phone when the menu opens.
        const fixed=pop.scrollHeight-nearby.offsetHeight+2;
        const room=available-a.height-10-fixed;
        const row=parseFloat(getComputedStyle(nearby).getPropertyValue('--action-size'));
        const rows=Math.max(2,Math.min(5,Math.floor(room/row)));
        nearby.style.maxHeight=rows*row+'px';
        const h=pop.offsetHeight;
        if (opening && width<=900 && h>Math.max(before,after) && available>h+60) {
          window.scrollBy({top:before>after?before-h:Math.min(h-after,a.top-ceiling),behavior:'instant'});
          return place();
        }
      }
      // Choose the side using the full picker height. Filtering shortens only
      // the list, keeping the input next to the + and under the user's finger.
      const middle=pop===middleDialog;
      const pickerChrome=middle ? middleInput.offsetHeight+18 : 0; // border, padding and input gap
      const above=after<(middle?pickerChrome+200:pop.offsetHeight) && before>after;
      pop.classList.toggle('is-above', above);
      if (middle) {
        const room=Math.min(available,above?before:after);
        pop.style.setProperty('--ccu-list-space',Math.max(40,room-pickerChrome)+'px');
      }
      pop.style.overflowY=pop.scrollHeight>available?'auto':'';
      const w=pop.offsetWidth, h=pop.offsetHeight;
      const left = Math.max(x+8, Math.min(a.left + a.width / 2 - w / 2, x+width-w-8));
      pop.style.left = Math.round(left) + 'px';
      const top = above ? a.top - h - 9 : a.bottom + 9;
      pop.style.top = Math.round(Math.max(ceiling,Math.min(top,y+height-h-8))) + 'px';
      pop.style.setProperty('--tip', Math.round(Math.max(16, Math.min(a.left + a.width / 2, left + w - 16)) - left) + 'px');
    };
    pop.classList.add('is-placing');
    pop.show();
    place(true);
    if (nearby) {
      const reference=nearby.querySelector('[data-price-anchor]');
      if (reference) {
        const prior=reference.previousElementSibling;
        const first=prior && (nearby.clientHeight>=prior.offsetHeight+reference.offsetHeight+32 || !reference.querySelector('.is-same')) ? prior : reference;
        nearby.scrollTop=first.offsetTop-nearby.firstElementChild.offsetTop;
      }
    }
    pop.classList.remove('is-placing');
    if (focus) { focus(); place(); }
    else (pop.querySelector('[data-autofocus]') || pop).focus({preventScroll:true});
    hanging.set(pop, {place, anchor});
    resizeMenu.observe(pop);
  }

  // The two pickers search the catalog with the same component as the card on the left. A target
  // must sit above the start ship at catalog values: a new start narrows the targets again, and a
  // start is only offered below the target. Either ship can be chosen on its own (user, 2026-12-09).
  const ends = {start: '', end: ''};
  const models = [...ships.values()];
  const searchCatalog = {ships:models.filter(ship=>!ship.archived),archivedShips:models.filter(ship=>ship.archived)};
  const refreshSearch = installCCUSearch(searchCatalog, ['ccu-chain-start', 'ccu-chain-target'], {
    clearOnEmpty:false,
    filterShip: (ship, id) => {
      const starting=id==='ccu-chain-start';
      if (ship.id===(starting?ends.start:ends.end)) return true;
      return ship.msrp>0 && (starting ? !ends.end || ship.msrp<ships.get(ends.end)?.msrp : !ends.start || ship.msrp>ships.get(ends.start)?.msrp);
    },
    priceReference: id => id === 'ccu-chain-start' ? {price:ships.get(ends.end)?.msrp,side:'below'} : {price:ships.get(ends.start)?.msrp,side:'above'},
    priceText: ship => '$' + ship.msrp.toFixed(2)
  });
  // What the pickers change follows planEnds (ccu-chain.js): clearing the start or the target takes
  // that ship's step away, a start chosen higher or a target chosen lower cuts the steps beyond it,
  // a start chosen lower or a target chosen higher keeps everything. The missing link is filled
  // from the confirmed left-hand draft. Whatever removes steps asks first (user, 2026-12-09).
  // The route is what the chain counts (projectChain): from the ship it counts from to its last ship,
  // missing links included, pieces that fit nowhere left out. Its first and last ship are what the two
  // pickers show, whatever changed the chain: a coupon added from the card, a record, the hangar, or
  // the pickers themselves (user, 2026-12-09). A target that waits for its start is not part of it.
  function routeShips() {
    return view.route.filter(id => id !== view.target).map(String);
  }
  let draftRequest = 0, pendingPlan = null;
  let insertion = null;
  const middleStatus = middleDialog.querySelector('[data-middle-status]');
  const refreshMiddle = installCCUSearch(searchCatalog,[middleSelect.id],{
    clearOnEmpty:false,
    searchLabel:t('搜索中间船','Search intermediate ships'),priceText:ship=>shortMoney(ship.msrp),
    priceReference:()=>({price:ships.get(insertion?.from)?.msrp,side:'above'}),
    filterShip:ship=>!!insertion && !!middleSpan(view,ships,insertion.from,insertion.to,ship.id)
  });
  const middleInput = middleSelect.nextElementSibling.querySelector('input');
  function insertionEnds(origin,button) {
    if (origin==='edge')return [button?.dataset.from,button?.dataset.to];
    if (origin === 'planner' && (ends.start || ends.end)) return [ends.start,ends.end];
    return getPairIds();
  }
  function sameInsertion(context) {
    const [from,to] = insertionEnds(context.origin,context.button);
    return context === insertion && context.button.isConnected && context.chain === state.id && from === context.from && to === context.to;
  }
  function canInsert(from,to) {
    return ships.get(from)?.msrp>0 && ships.get(to)?.msrp>ships.get(from).msrp &&
      searchCatalog.ships.some(ship=>middleSpan(view,ships,from,to,ship.id));
  }
  function syncMiddle() {
    for (const button of section.querySelectorAll('[data-insert-ship]')) {
      const [from,to] = insertionEnds(button.dataset.insertShip,button);
      if (button.dataset.insertShip!=='edge') {
        button.disabled = !canInsert(from,to);
        button.title = button.disabled && from && to ? t('这段之间没有可插入的型号','No intermediate model fits this leg') : insertLabel;
      }
      button.setAttribute('aria-expanded',String(middleDialog.open && insertion?.button===button));
    }
    if (middleDialog.open && insertion && !sameInsertion(insertion)) middleDialog.close();
  }
  middleDialog.addEventListener('close',()=>{
    if (!middleDialog.open) insertion=null;
    syncMiddle();
  });
  middleDialog.addEventListener('focusout',event=>{
    if (event.relatedTarget && !middleDialog.contains(event.relatedTarget) && event.relatedTarget!==insertion?.button) middleDialog.close();
  });
  section.addEventListener('click',event=>{
    const button=event.target.closest('[data-insert-ship]');
    if (!button || button.disabled) return;
    if (middleDialog.open && insertion?.button === button) { middleDialog.close(); return; }
    const origin=button.dataset.insertShip, [from,to]=insertionEnds(origin,button);
    insertion={chain:state.id,from,to,origin,button};
    middleSelect.value='';
    middleInput.disabled=false;
    middleStatus.textContent='';
    refreshMiddle();
    hang(middleDialog,button,()=>refreshMiddle.open(middleSelect.id));
    syncMiddle();
  });
  middleSelect.addEventListener('change',async ()=>{
    const context=insertion, middle=middleSelect.value;
    if (!middle || !context || !sameInsertion(context) || middleInput.disabled) return;
    const span=middleSpan(view,ships,context.from,context.to,middle);
    if (!span) return;
    middleInput.disabled=true;
    middleStatus.textContent=t('正在计算两段券价…','Pricing both upgrades…');
    const stamp=draftStamp(), request=++draftRequest;
    const offers=await priceLegs([span[0],middle,span[1]]);
    if (!middleDialog.open || !sameInsertion(context)) return;
    if (request!==draftRequest || stamp!==draftStamp()) { middleDialog.close(); return; }
    middleDialog.close();
    if (context.origin==='edge') rememberEdit(context.button,middle,{from:span[0],to:middle});
    presentDraft({kind:'middle',from:span[0],middle,to:span[1],stamp,offers},context.origin);
  });

  function draftStamp() {
    return JSON.stringify([state.id,state.start,state.target||null,view.route,state.tickets.map(row=>[row.id,row.active])]);
  }
  function presentDraft(draft,origin) {
    const target=draft.middle || draft.to;
    const inRoute=state.relations?.some(row=>row.from===draft.from && row.to===target);
    const existing=inRoute?state.tickets.filter(row=>row.from===draft.from && row.to===target && !row.projectedGap):[];
    const first=existing.find(row=>row.active) || existing.find(row=>row.owned) || existing[0] || draft.offers.find(row=>row.from===draft.from && row.to===target);
    if (first) onDraft(draft,first,origin);
  }
  function applyEnds(chain,plan) {
    removeRelations(chain,plan.steps.map(([from,to])=>({from,to})),true);
    chain.start=plan.start;
    chain.target=plan.target||null;
    if (plan.base) chain.bases[plan.start]=plan.base;
  }
  async function applyPlan(plan) {
    if (!plan) return;
    const request=++draftRequest;
    if (plan.link) {
      const [from,to]=plan.link, stamp=draftStamp(), originalPair=getPairIds().join('>');
      syncRoute();
      const offers=await priceLegs(plan.link);
      if (request===draftRequest && stamp===draftStamp() && originalPair===getPairIds().join('>')) {
        presentDraft({kind:'link',from,to,plan,stamp,offers},'planner');
      }
      return;
    }
    applyEnds(state,plan);
    const count=plan.steps.length;
    save(count ? t('已移除 '+count+' 段路线。','Removed '+count+' steps.') : '');
  }
  function commitDraft(draft,first) {
    if (draft.stamp!==draftStamp() || first.from!==draft.from || first.to!==(draft.middle||draft.to)) return false;
    const staged=stageChain(state);
    if (draft.kind==='middle') {
      if (view.route.includes(draft.from) && view.route.includes(draft.to) &&
          !anchorProjectedLeg(staged,ships,view,draft.from,draft.to)) return false;
      if (!insertMiddleShip(staged,ships,draft.from,draft.middle,draft.to,draft.offers,first)) return false;
    } else if (draft.kind==='link' && draft.plan) {
      applyEnds(staged,draft.plan);
      const result=joinTicket(staged,ships,first);
      if (!['ready','branch','duplicate','alternative'].includes(result)) return false;
      const selected=staged.tickets.find(row=>row.from===first.from && row.to===first.to && row.active);
      if (!selected) return false;
      for (const offer of draft.offers) addReferenceQuote(staged,offer);
    } else return false;
    Object.assign(state,staged);
    save([draft.from,draft.middle,draft.to].filter(Boolean).map(name).join(' → '));
    return true;
  }
  function requestPlan(side, value) {
    const plan = planEnds(state, ships, side, value);
    if (plan.remove.length) return openConfirm(side, value, plan);
    applyPlan(plan);
  }
  function openConfirm(side, value, plan) {
    pendingPlan = plan;
    const what = side === 'start' ? t('起始船','the start ship') : t('终点船','the target ship');
    const count = plan.remove.length;
    confirmBox.querySelector('h3').textContent = value ? t('更换' + what, 'Change ' + what) : t('清空' + what, 'Clear ' + what);
    confirmBox.querySelector('[data-confirm-text]').textContent = t('会移除 ' + count + ' 段', 'removes ' + count + (count === 1 ? ' step' : ' steps'));
    confirmBox.querySelector('[data-confirm-legs]').innerHTML = plan.remove.map(row => {
      const coupon=view.nodes.find(node=>node.ticket?.id===row.id)?.coupon || row;
      const others=Math.max(0,(view.nodes.find(node=>node.ticket?.id===row.id)?.stockOptions?.length||0)-1);
      const details=[kind(coupon.type)+' '+shortMoney(coupon.price),coupon.owned?t('已持有','Owned'):'',others?t('库存备选 ','other owned: ')+others:''];
      return `<li><b>${esc(name(row.from))} → ${esc(name(row.to))}</b><small>${esc(details.filter(Boolean).join(' · '))}</small></li>`;
    }).join('');
    // kept is the route afterwards, a new start included; a new target joined by a link is added to it.
    const after = plan.link && side === 'end' ? [...plan.kept, value] : plan.kept;
    // A target left on its own keeps waiting for a new start.
    confirmBox.querySelector('[data-confirm-after]').textContent = plan.target ? t('之后：待选起始 → ','Afterwards: choose a start → ') + name(plan.target) : after.length ? t('之后：','Afterwards: ') + after.map(name).join(' → ') : t('之后链条为空。','The chain will be empty.');
    hang(confirmBox, host.querySelector(side === 'start' ? '#ccu-chain-start' : '#ccu-chain-target').parentElement);
  }
  startSelect.addEventListener('change', () => {
    if (startSelect.value===ends.start) return;
    ends.start = startSelect.value;
    if (ends.start && ends.end && !(ships.get(ends.end)?.msrp > ships.get(ends.start)?.msrp)) { ends.end = ''; endSelect.value = ''; }
    refreshSearch();
    // A route with steps is changed through the plan; a lone start ship is simply replaced.
    if (!ends.start || routeShips().length > 1) return requestPlan('start', ends.start);
    // A target waiting on its own gets its start: the card prices the link between them.
    if (view.target) {
      const target = view.target;
      if (ends.end) {
        applyPlan({steps:[],start:ends.start,target:null,link:[ends.start,target]});
        return;
      }
      state.target = null;
    }
    state.start = ends.start && ships.has(ends.start) ? ends.start : null;
    save(state.start ? t('已从 ' + name(state.start) + ' 起算。', 'Counting from ' + name(state.start) + '.') : '');
  });
  endSelect.addEventListener('change', () => {
    if (endSelect.value===ends.end) return;
    ends.end = endSelect.value;
    // With no start yet the target stands on its own and waits for one.
    if (view.target || !routeShips().length) {
      state.target = ships.has(ends.end) ? ends.end : null;
      state.start = null;
      save(state.target ? t('已选终点 ' + name(state.target) + '，再选起始船。', 'Target ' + name(state.target) + ' chosen; now choose the start ship.') : '');
      return;
    }
    requestPlan('end', ends.end);
  });
  // The pickers show the route as it is: its first ship and its last one. A route that is only a
  // start ship has no target yet; a target waiting for its start is a route of one ship that is not
  // a start. While a link is being priced they show the pair that was asked for.
  function syncRoute() {
    const path = routeShips();
    ends.start = path[0] || '';
    ends.end = view.target || (path.length > 1 ? path.at(-1) : '');
    // Rebuild the options for these ends before selecting them. A historical
    // route may finish below its start at today's catalog prices.
    refreshSearch({[startSelect.id]:ends.start,[endSelect.id]:ends.end});
    syncMiddle();
  }
  function routeTitle(route, index, full) {
    // The route is what the chain counts; a target waiting for its start is its one ship.
    const nodes = route.nodes.slice(route.start, route.start + route.route.length);
    const target = nodes.length ? name(nodes.at(-1).id) : '';
    const title = nodes.length > 1 ? target : (route.target ? t('待选起始','Choose a start') : t('待选终点','Choose a target')) + (book.chains.length > 1 ? ' · ' + (index + 1) : '');
    let path = '';
    if (nodes.length > 1) {
      path = full ? nodes.map((node, i) => (i ? node.gap ? ' ⇢ ' : ' → ' : '') + name(node.id)).join('') : name(nodes[0].id) + ' → ' + target;
    } else if (nodes.length) path = (route.target ? t('终点船 · ','Target · ') : t('起始船 · ','Start · ')) + name(nodes[0].id);
    else path = t('尚未规划路线','No route planned');
    return `<b>${esc(title)}</b><small>${esc(path)}</small>`;
  }

  function renderPicker(fleet,inventory) {
    const index = book.chains.indexOf(state);
    picker.querySelector('[data-chain-title]').innerHTML = routeTitle(view, index, false);
    picker.querySelector('[data-chain-count]').textContent = t(book.chains.length + ' 条链', book.chains.length + (book.chains.length === 1 ? ' chain' : ' chains'));
    picker.querySelector('[data-chain-list]').innerHTML = book.chains.map((chain, i) => {
      const active = chain.id === state.id;
      const route = active ? view : projectChain(chain,ships,fleet,inventory);
      return `<button type="button" data-select-chain="${esc(chain.id)}" aria-pressed="${active}"><span class="ccu-chain-title">${routeTitle(route, i, true)}</span><span aria-hidden="true">${active?'✓':''}</span></button>`;
    }).join('');
    syncRoute();
  }

  function edgeHTML(mapBox, from, to, horizontal, index, controls) {
    const node = view.nodes[index + 1], ticket = node.coupon || node.ticket;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    // A line is the coupon that arrives at the next ship, and it looks the way its ship card does: solid
    // and the link colour when the inventory has it, dashed in the planned colour when it lacks it (user,
    // 2026-12-10). The label is only what it costs; a missing link costs the current CCU difference.
    const detached=node.aside && !node.ticket;
    const price = detached ? t('未接入','Aside') : known(ticket?.price) ? shortMoney(ticket.price) : node.gap && known(node.gapPrice) ? shortMoney(node.gapPrice) : t('待核','Unknown');
    const caption = detached ? '' : node.stale ? t('需复核','Recheck') : ticket?.type === 'UNKNOWN' ? t('待核','Unverified') : ticket?.type || 'CCU';
    const forward=b.left>a.left;
    const x1=(horizontal ? (forward?a.right:a.left) : a.left+a.width/2)-mapBox.left;
    const x2=(horizontal ? (forward?b.left:b.right) : b.left+b.width/2)-mapBox.left;
    const left=Math.min(x1,x2), right=Math.max(x1,x2), mid=(left+right)/2;
    const y1=a.bottom-mapBox.top, y2=b.top-mapBox.top;
    const bend=!!to.closest('.has-entry-bend');
    const y=horizontal ? a.top+a.height/2-mapBox.top : bend ? y1+24 : (y1+y2)/2;
    const path=horizontal ? `M${x1},${y} H${x2}` : `M${x1},${y1} V${y} H${x2} V${y2}`;
    // A long elbow has room for the price above its horizontal run.
    // On a straight drop the price and + flank the arrow instead.
    const priceOnRight=mid<mapBox.width/2;
    const x=horizontal || bend ? mid : priceOnRight ? right+8 : left-8;
    const align=bend?'middle':priceOnRight?'start':'end';
    const alert = !detached && !ticket?.owned;
    const fromId=from.dataset.chainShip,toId=to.dataset.chainShip;
    const canEdit=((index>=view.start && index+1<view.start+view.route.length) || node.ticket?.from===fromId) && canInsert(fromId,toId);
    if (canEdit) {
      const side=horizontal || bend ? 'below' : priceOnRight ? 'left' : 'right';
      const addX=side==='below' ? mid : priceOnRight ? left-16 : right+16;
      controls.push({from:fromId,to:toId,x:addX,y:side==='below'?y+16:y,side,index});
    }
    const amount=esc(price),type=esc(caption);
    const label=horizontal
      ? `<text x="${x}" y="${y-6}" text-anchor="middle" class="ccu-edge-price">${amount}</text>${caption?`<text x="${x}" y="${y-20}" text-anchor="middle" class="ccu-edge-type">${type}</text>`:''}`
      : `<text x="${x}" y="${bend?y-6:y}" text-anchor="${align}"${bend?'':' dominant-baseline="central"'}><tspan class="ccu-edge-price">${amount}</tspan>${caption?`<tspan dx="4" class="ccu-edge-type">${type}</tspan>`:''}</text>`;
    return `<g class="ccu-chain-edge${alert?' is-gap':''}${detached?' is-aside':''}${index<view.start?' is-before':''}">
      <path d="${path}"${canEdit?` data-hover-leg="${index}"`:''} marker-end="url(#ccu-head-${alert?'gap':'link'})"></path>
      ${label}</g>`;
  }

  const tablist=section.querySelector('.ccu-workbench-tabs');
  const shipButton=id=>id && content.querySelector('[data-chain-ship="'+CSS.escape(id)+'"]');
  function visibleCenter(element) {
    if (!element?.isConnected) return null;
    const rect=element.getBoundingClientRect(), y=rect.top+rect.height/2;
    return rect.height && y>=tablist.getBoundingClientRect().bottom && y<innerHeight ? y : null;
  }
  // A phone leaves the chain to confirm in the desk. Save the ship's position
  // before that trip, not the scroll offset of the (variable-height) desk.
  function rememberEdit(element,id,{from,to}) {
    editPoint={chain:state.id,element,id,from,to,y:visibleCenter(element)};
  }
  function keepPosition(commit,stacked,stockKey) {
    const [from,to]=getPairIds();
    const edit=editPoint?.chain===state.id ? editPoint : null;
    editPoint=null;
    // In a split layout the user can still scroll the chain while editing.
    // A saved phone coordinate only applies to the pair sent to the desk.
    const matches=edit && (!edit.from || edit.from===from) && (!edit.to || edit.to===to);
    let id=matches ? edit.id : edit?.element.dataset.chainShip;
    let y=id && (visibleCenter(edit.element) ?? (stacked && matches ? edit.y : null));
    for (const ship of [to,from]) {
      if (y!=null) break;
      y=visibleCenter(shipButton(ship));
      if (y!=null) id=ship;
    }
    const result=commit();
    if ((y!=null || stacked) && (result===true || ['ready','branch','alternative','duplicate','covered'].includes(result))) {
      returnPoint={chain:state.id,id:y!=null?id:null,from,to,y,stockKey};
      drawLines();
    }
    return result;
  }
  function restorePosition({chain,id,from,to,y,stockKey}) {
    if (chain!==state.id) return;
    // An unused hangar upgrade can exist only in the list under the map.
    const card=shipButton(id) || shipButton(to) || shipButton(from) ||
      (stockKey && host.querySelector('[data-stock-row="'+CSS.escape(stockKey)+'"] select'));
    if (!card) return;
    const box=card.getBoundingClientRect(), half=box.height/2;
    const top=(parseFloat(getComputedStyle(tablist).getPropertyValue('--ccu-sticky-top'))||0)+tablist.offsetHeight+8;
    const center=Math.max(top+half,Math.min(y ?? (top+innerHeight)/2,innerHeight-half-8));
    const delta=Math.round(box.top+half-center);
    if (delta) window.scrollBy({top:delta,behavior:'instant'});
    card.focus({preventScroll:true});
  }

  function drawLines() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const point=returnPoint;
      returnPoint=null;
      const map = content.querySelector('.ccu-chain-map');
      if (!map || !map.clientWidth) return;
      const cards = [...map.querySelectorAll('[data-chain-ship]')];
      const slots = cards.map(card=>card.closest('.ccu-route-stop')||card);
      const cols = Math.min(Math.max(1,cards.length-1), map.clientWidth >= 570 ? 3 : map.clientWidth >= 282 ? 2 : 1);
      map.dataset.columns = cols;
      map.style.setProperty('--chain-cols', cols);
      slots.forEach((card, i) => {
        const last = i === cards.length - 1, row = Math.floor(i / cols);
        const col = row % 2 ? cols - 1 - i % cols : i % cols;
        card.style.gridRow = last ? Math.ceil(i / cols) + 1 : row + 1;
        card.style.gridColumn = last ? '1 / -1' : String(col + 1);
        // Reserve space only where the preceding column turns into the centred goal.
        card.classList.toggle('has-entry-bend',last && i>0 && Number(slots[i-1].style.gridColumn)!==(cols+1)/2);
      });
      const svg = map.querySelector('svg');
      const box = svg.getBoundingClientRect();
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      const controls=[];
      const edges=svg.querySelector('[data-chain-edges]');
      edges.innerHTML = cards.slice(1).map((card,index)=>
        edgeHTML(box,cards[index],card,slots[index].style.gridRow===slots[index+1].style.gridRow,index,controls)).join('');
      // One continuous hover area covers the path, its entire caption
      // (including spaces) and the route to the +. Only the + opens the picker.
      // Read all the bounds before adding the transparent rectangles.
      const areas=controls.map(({index})=>edges.children[index].getBBox());
      controls.forEach(({index,x,y},i)=>{
        const bounds=areas[i], pad=4;
        const left=Math.min(bounds.x,x)-pad, top=Math.min(bounds.y,y)-pad;
        const width=Math.max(bounds.x+bounds.width,x)+pad-left;
        const height=Math.max(bounds.y+bounds.height,y)+pad-top;
        edges.children[index].insertAdjacentHTML('beforeend',
          `<rect class="ccu-edge-hit" x="${left}" y="${top}" width="${width}" height="${height}"/>`);
      });
      const layer=map.querySelector('[data-chain-inserts]');
      const buttons=new Map([...layer.children].map(el=>[el.dataset.from+'>'+el.dataset.to,el]));
      for(const {from,to,x,y,side,index} of controls){
        const key=from+'>'+to;
        let button=buttons.get(key);
        if(!button){
          button=document.createElement('button');button.type='button';button.className='ccu-edge-add';
          button.dataset.insertShip='edge';button.dataset.from=from;button.dataset.to=to;
          button.setAttribute('aria-label',t('在「'+name(from)+' → '+name(to)+'」之间插入中间船','Insert a ship between '+name(from)+' and '+name(to)));
          button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','ccu-middle-panel');
          button.setAttribute('aria-expanded','false');
          const mark=document.createElement('span');mark.setAttribute('aria-hidden','true');mark.textContent='+';
          button.append(mark);layer.append(button);
        }
        button.dataset.leg=index;button.dataset.side=side;
        button.style.left=x+'px';button.style.top=y+'px';
        buttons.delete(key);
      }
      for(const old of buttons.values())old.remove();
      // Restoring earlier measures the temporary single column, before the
      // snake layout assigns the actual row and column of each ship.
      if (point) restorePosition(point);
    });
  }
  function hoverLeg(event,show){
    const line=event.target.closest('.ccu-chain-edge')?.querySelector('[data-hover-leg]');
    if(line)content.querySelector('[data-leg="'+line.dataset.hoverLeg+'"]')?.classList.toggle('is-over',show);
  }
  content.addEventListener('pointerover',event=>hoverLeg(event,true));
  content.addEventListener('pointerout',event=>hoverLeg(event,false));
  new ResizeObserver(drawLines).observe(content);

  // A ship can be both a choice of destination and a choice of starting model.
  // Finish the choices offered by this picture before considering another fork.
  function cycleOptions(ship) {
    return branches.controls.get(ship)||[];
  }

  function cardHTML(node, index) {
    const ship = ships.get(node.id), ticket = node.coupon || node.ticket;
    // The last ship of the route is the goal; a target waiting for its start is shown as that ship.
    const goal = index === view.start + view.route.length - 1 && (view.route.length > 1 || !!node.waiting);
    const start = index === view.start && !node.waiting;
    const label = [start?t('起始船','Start'):'',goal?t('目标船','Target'):''].filter(Boolean).join(' · ');
    // The chain cost is shown only where it is a discount. Equal to the catalog price (nothing
    // discounted was used) or unknown, the card shows the catalog price alone (user, 2026-12-09).
    const msrp = ship?.msrp > 0 ? ship.msrp : null;
    const discounted = known(node.cost) && known(msrp) && Math.round(node.cost * 100) !== Math.round(msrp * 100);
    const costLabel = node.estimated ? t('预计折后','Est. cost') : t('折后价','Chain cost');
    const cost = shortMoney(node.cost), original = shortMoney(msrp);
    // On the route every ship after the start is reached by a coupon: owned, or missing from the inventory.
    const body = start || node.aside;
    const owner = body ? (node.owned?t('船体已持有','Ship owned'):t('船体未持有','Ship not owned')) :
      (node.owned?t('升级券已持有','Coupon owned'):t('升级券缺券','Coupon missing'));
    const incoming = body ? '' : node.gap ? `${kind('CCU')} ${money(node.gapPrice)}` : ticket ? `${kind(ticket.type)} ${money(ticket.price)}` : '';
    const accessible = [name(node.id),label,owner,incoming,discounted?costLabel+' '+cost:'',t('原价 ','MSRP ')+original,t('查看节点操作','Node actions')].filter(Boolean).join(' · ');
    const card = `<button type="button" class="ccu-chain-node ${node.owned?'is-owned':'is-planned'}${goal?' is-goal':''}${node.aside?' is-aside':''}${index<view.start?' is-before':''}" data-chain-ship="${esc(node.id)}" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(accessible)}" title="${esc(owner)}">
      <span class="ccu-ship-art">${ship?.thumbnail?`<img src="${esc(ship.thumbnail)}" alt="">`:''}${label?`<span class="ccu-node-role">${label}</span>`:''}</span>
      <b>${esc(name(node.id))}</b><span class="ccu-node-prices">${discounted?`<span><small>${costLabel}</small><strong>${cost}</strong></span>`:''}<span><small>${t('原价','MSRP')}</small><em>${original}</em></span></span>
    </button>`;
    const options=cycleOptions(node.id);
    if (options.length<2) return card;
    const indexInCycle=options.findIndex(option=>option.ship===node.id);
    const next=options[(indexInCycle+1)%options.length], position=(indexInCycle+1)+'/'+options.length;
    const sameSlot=state.modelSlots?.some(slot=>options.every(option=>slot.includes(option.ship)));
    const action=(sameSlot?t('切换型号','Switch model'):t('切换分支','Switch branch'))+' '+position+' · '+t('下一艘','Next')+' '+name(next.ship);
    return `<div class="ccu-route-stop${goal?' is-goal':''}">${card}<div class="ccu-branch-overlay">
      <button type="button" class="ccu-branch-switch"${sameSlot?' data-switch-model':''} data-branch-from="${esc(next.from)}" data-branch-to="${esc(next.to)}" data-branch-ship="${esc(next.ship)}" aria-label="${esc(action)}" title="${esc(action)}"><span aria-hidden="true">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7h-9a6 6 0 0 0-6 6m15-6-3-3m3 3-3 3M4 17h9a6 6 0 0 0 6-6M4 17l3 3m-3-3 3-3"/></svg>${position}</span></button>
    </div></div>`;
  }


  function render() {
    if (dialog.open) dialog.close();
    const {fleet,inventory} = getInventory();
    stockPlan=projectStockPlan(state,ships,fleet,inventory,currentStockOffers(saleOffers));
    ({view,manual}=stockPlan);
    branches=branchControls(state,manual);
    renderStock();
    if (state.stockMode) updateOffers();
    const {nodes, stale, paid, original, saving, pending, estimated} = view;
    renderPicker(fleet,inventory);
    if (!nodes.length) {
      content.innerHTML = `<div class="ccu-chain-empty"><h3>${t('规划第一段路线','Plan your first step')}</h3><p>${t('在左栏选两艘船，点「加入链条」。每段会自动匹配机库里的升级券。','Choose two ships on the left and add the step. Each step checks your hangar for a matching upgrade.')}</p><button type="button" data-add-selection>${t('加入当前选择','Add selected step')}</button></div>`;
    } else {
      const savingTitle = saving < 0 ? t('超出原价','Over MSRP') : estimated ? t('预计节省','Estimated savings') : t('已节省','Savings');
      // Paid so far and still needed sit on the same level (user, 2026-12-09); the line that used to
      // repeat the total and the remainder between them is gone.
      const metrics = [[t('实际已付','Paid so far'), paid],[t('待投入','Still needed'), pending],[savingTitle,saving===null?null:Math.abs(saving)],[t('目标船原价','Target MSRP'), original]];
      const markers = ['link','gap'].map(id=>`<marker id="ccu-head-${id}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1 L7 4 L1 7" class="is-${id}"/></marker>`).join('');
      content.innerHTML = `<div class="ccu-chain-totals">${metrics.map(([label,value])=>`<div><span>${label}</span><strong>${money(value)}</strong></div>`).join('')}</div>
        ${stale?`<p class="ccu-chain-warning">${stale?t('待购路线的目录资料已变，请复核这段报价。','The catalog for this planned step has changed. Review its quote.'):''}</p>`:''}
        ${!known(view.base.price)?`<p class="ccu-chain-warning">${t('起始船成本待核对，可在我的机库查看。','Check the starting ship cost in your hangar.')}</p>`:''}
        <div class="ccu-chain-key"><small>${t('起始船体 / 各段升级券','Starting ship / incoming coupons')}</small><span class="is-owned">${t('已持有','Owned')}</span><span class="is-planned">${t('缺券 / 未持有','Missing / not owned')}</span></div>
        <div class="ccu-chain-map" aria-label="${t('按升级顺序排列的载具','Ships in upgrade order')}">
          <svg aria-hidden="true"><defs>${markers}</defs><g data-chain-edges></g></svg>${nodes.map(cardHTML).join('')}<div class="ccu-chain-inserts" data-chain-inserts></div></div>`;
      drawLines();
    }

  }

  function mergeStoredChains() {
    const local = new Map(book.chains.map(chain => [chain.id,chain]));
    for (const chain of readChainBook(ships).chains) {
      if (!unsaved.has(chain.id)) local.set(chain.id, chain);
    }
    book.chains = [...local.values()];
    state = local.get(book.activeId);
  }
  function save(message, edited = true) {
    draftRequest++;
    // A target only waits while there is no start and no active coupon; a chain that gets either no longer needs it.
    if (state.target && (state.start || state.tickets.some(row => row.active))) state.target = null;
    if (edited) {
      const route=projectChain(state,ships).route;
      if (route.length>1) state.goal=route.at(-1);
      else delete state.goal;
      if (!state.endChoices?.includes(state.goal)) delete state.endChoices;
    }
    let persisted = true;
    if (edited) unsaved.add(state.id);
    try {
      mergeStoredChains();
      localStorage.setItem(CHAIN_BOOK_KEY, JSON.stringify(book));
      unsaved.clear();
    } catch { persisted = false; }
    render();
    onSaved?.();
    status.textContent = [message, persisted?'':t('本次更改仅保存在当前页面。','Changes last for this page only.')].filter(Boolean).join(' ');
  }
  // Why a coupon did not join, naming the ship or leg in the way. The status line alone was missed, so the
  // reason also floats at the top of the page (user, 2026-12-10).
  function whyNot(result, input) {
    if (['alternative','duplicate','covered'].includes(result)) return messages[result];
    if (result === 'cycle') return messages.cycle;
    if (result === 'ineligible') return t(name(input.to) + ' 的现价不高于 ' + name(input.from) + '，这段升级买不了，没有接入。', name(input.to) + ' is not above ' + name(input.from) + ' in current price, so this upgrade cannot be bought. Not added.');
    return t('没有接入：请选两艘不同的船，并核对券价。', 'Not added: choose two different ships and check the coupon price.');
  }
  function add(input) {
    const staged=stageChain(state);
    allowChainStep(staged,input);
    const result=joinTicket(staged,ships,input);
    if (['ready','branch','alternative','duplicate','covered'].includes(result)) Object.assign(state,staged);
    const inventory=getInventory().inventory;
    const lot=input.owned && inventoryOptions(input,inventory)[0];
    if (lot && ['ready','branch','alternative','duplicate'].includes(result)) {
      pickInventory(state,input,lot.key,inventory);
      save(t('已为这段路线选用库存券。','Hangar upgrade selected for this step.'));
      return result;
    }
    if (['ready','branch','alternative'].includes(result)) save(messages[result]);
    else status.textContent = messages[result];
    if (result !== 'ready') notify?.(result==='branch'?messages.branch:whyNot(result,input), {hold:result==='branch'?2400:5200});
    return result;
  }
  function addStock(key) {
    const lots=stockLots(getInventory().inventory),lot=lots.get(key);
    if (!lot) {notify?.(t('这张券已没有可用数量。','This lot is no longer available.'));return;}
    const row=lot.coupon, path=manual.route, end=path.at(-1);
    const current=state.stockRows?.find(item=>item.key===key);
    const staged=stageChain(state);
    allowChainStep(staged,row);
    if (!path.length || path.length===1 || (ships.get(row.to)?.msrp>ships.get(end)?.msrp && (row.from===end || ships.get(row.from)?.msrp>ships.get(end)?.msrp))) {
      if (path.length===1 && !manual.target && end!==row.from && ships.get(row.from)?.msrp>ships.get(end)?.msrp)
        joinTicket(staged,ships,gapCoupon(ships,end,row.from));
      joinTicket(staged,ships,row);
    }
    setStockRule(staged,lot,current?.rule||'auto');
    Object.assign(state,staged);
    save(t('已加入本链的规划用券。','Added to this chain’s upgrade list.'));
    return 'ready';
  }

  function renderStock() {
    const {lots,used,problem}=stockPlan, mode=state.stockMode;
    for (const button of host.querySelectorAll('[data-stock-mode]'))button.setAttribute('aria-pressed',String(button.dataset.stockMode===mode));
    const policy=host.querySelector('[data-stock-policy]');
    const problems={missing:t('指定库存已没有可用数量，请调整该条目。','A required lot is unavailable. Change its rule.'),
      conflict:t('指定库存无法按当前起点、锚点和终点连成一条路线。','The required upgrades cannot connect the current start, stops and target.'),
      unreachable:t('当前锚点之间缺少可用的升级方向。','No available upgrade connects these stops.')};
    policy.textContent=problems[problem] || (mode==='inventory'?t('整条链比最低累计成本贵 $'+stockAllowance+' 以内（含）时，优先少掏新钱。','Within $20 of the lowest total, prefer less new spending.'):
      mode==='optimal'?t('比较可用库存、参考报价和目录差额，选累计成本最低的路线。','Choose the lowest total using available stock, quotes and catalog differences.'):'');
    policy.hidden=!policy.textContent;
    const rows=new Map((state.stockRows||[]).map(row=>[row.key,row]));
    for (const lot of lots.values()) if (!rows.has(lot.key) && (used.has(lot.key) ||
      state.stockChoices?.[lot.coupon.from+'>'+lot.coupon.to]===inventoryLot(lot.stock).key)) rows.set(lot.key,{...lot.coupon,key:lot.key,rule:'auto'});
    const goal=manual.route.at(-1);
    const list=host.querySelector('[data-stock-list]');
    list.innerHTML=rows.size?[...rows.values()].map(row=>{
      const lot=lots.get(row.key), item=lot?.coupon||row;
      const higher=goal && ships.get(row.to)?.msrp>ships.get(goal)?.msrp;
      const outside=higher && !used.has(row.key) && !manual.route.includes(row.to);
      const label=name(row.from)+' → '+name(row.to);
      const status=!lot?t('无可用数量','Unavailable'):row.rule==='excluded'?t('已排除','Excluded'):used.has(row.key)?t('已采用 ×1','Using ×1'):
        outside?t('超过当前终点','Beyond target'):row.rule==='required'&&problem?t('未接入','Not connected'):t('可选','Available');
      const options=[['auto',t('自动','Automatic')],['required',t('指定库存','Required stock')],['excluded',t('排除','Exclude')]];
      return `<div class="ccu-stock-row" data-stock-row="${esc(row.key)}"><div><b>${esc(label)}</b><small>${esc([kind(item.type),money(item.price),extras(item),item.date,'×'+(lot?.quantity||0),status].filter(Boolean).join(' · '))}</small></div>
        <div class="ccu-stock-actions"><select data-stock-rule aria-label="${esc(label+' · '+t('用券方式','Upgrade rule'))}">${options.map(([value,text])=>`<option value="${value}"${value===row.rule?' selected':''}>${text}</option>`).join('')}</select>
        ${outside&&lot?`<button type="button" data-extend-stock>${t('用此券延伸','Extend with upgrade')}</button>`:''}</div></div>`;
    }).join(''):`<p class="ccu-stock-empty">${t('在左侧「库存速览」选券，再点「加入链条」。','Select an upgrade in Hangar summary, then add it to the chain.')}</p>`;
  }
  host.addEventListener('change',event=>{
    if (!event.target.matches('[data-stock-rule]')) return;
    const key=event.target.closest('[data-stock-row]').dataset.stockRow,lot=stockPlan.lots.get(key);
    const rule=event.target.value,old=state.stockRows?.find(row=>row.key===key);
    if (lot) setStockRule(state,lot,rule);
    else if (old) {state.stockRows=state.stockRows.map(row=>row.key===key?{...row,rule}:row);state.stockMode??='inventory';}
    save('');
    host.querySelector('[data-stock-row="'+CSS.escape(key)+'"] select')?.focus({preventScroll:true});
  });
  function nodeChoices(node, previous, next) {
    const label = row => [kind(row.type),money(row.price),extras(row)].filter(Boolean).join(' · ');
    const choices=[];
    const lots=node.stockOptions||[];
    if (!state.stockMode && lots.length>1) {
      const options=lots.map(({key,coupon,quantity})=>
        `<option value="${esc(key)}">${esc([label(coupon),coupon.date,'×'+quantity].filter(Boolean).join(' · '))}</option>`);
      choices.push(`<label>${t('备选升级券','Owned upgrades')}<select data-stock-choice>${options.join('')}</select></label>`);
    }
    if (!state.stockMode && !node.coupon?.owned) {
      const quotes=distinctStepQuotes(node.quotes||[],node.quoteId,t);
      if (quotes.length>1) {
        const options=quotes.map(q=>
          `<option value="${esc(q.id)}"${q.id===node.quoteId?' selected':''}>${esc(label(q))}</option>`);
        choices.push(`<label>${t('待购参考价','Quote')}<select data-step-quote>${options.join('')}</select></label>`);
      }
    }
    const targets=rejoinShips(state,ships,node.id).filter(id=>id!==previous && id!==next);
    if (targets.length) {
      const options=targets.map(id=>`<option value="${esc(id)}">${esc(name(id))} · ${shortMoney(ships.get(id).msrp)}</option>`);
      choices.push(`<label>${t('接回已有船','Rejoin at')}<select data-rejoin><option value="">${t('选择型号…','Choose a ship…')}</option>${options.join('')}</select></label>`);
    }
    return choices.join('');
  }

  function nearbyTable(id) {
    const rows=nearbyShips(ships,id);
    if (!rows.length) return '';
    const items=rows.map(({ship,difference},index)=>{
      const delta=difference===0?t('同价','Same'):(difference>0?'+':'−')+shortMoney(Math.abs(difference));
      const {from,to}=comparisonLeg(view,ships,id,ship.id);
      const pair=[from?name(from):t('选起始船','Choose start'),to?name(to):t('选目标船','Choose target')].join(' → ');
      const controls=!from?'market-from-ship-matches':!to?'market-to-ship-matches':'market-official';
      const action=t('带入左栏','Preview')+' · '+pair;
      const anchor=difference>=0 && (!index || rows[index-1].difference<0);
      return `<button type="button" data-nearby-ship="${esc(ship.id)}"${anchor?' data-price-anchor':''} aria-controls="${controls}" title="${esc(action)}"
        aria-label="${esc([name(ship.id),shortMoney(ship.msrp),delta,action].join(' · '))}">
        ${shipArt(ship)}<span class="ccu-near-name">${esc(name(ship.id))}</span><span>${shortMoney(ship.msrp)}</span>
        <span class="ccu-near-delta${difference===0?' is-same':''}">${delta}</span></button>`;
    });
    return `<section class="ccu-nearby" aria-label="${t('临近价格的船','Ships near this price')}">
      <div class="ccu-near-head"><span>${t('附近船型','Nearby ships')} · ${rows.length}</span><span>${t('原价','MSRP')}</span><span>${t('价差','Diff.')}</span></div>
      <div class="ccu-near-list">${items.join('')}</div></section>`;
  }

  function openNode(id) {
    if (dialog.open && selected===id) { dialog.close(); return; }
    hanging.get(dialog)?.anchor.setAttribute('aria-expanded','false');
    selected = id;
    const node = view.nodes.find(item => item.id === id);
    const anchor = shipButton(id);
    const row=node.coupon||node.ticket;
    const previous=adjacentLeg(view,'from',id).from;
    const next=adjacentLeg(view,'to',id).to;
    const first=view.nodes[view.start]?.id===id;
    const startAction=node.waiting ? `<button type="button" data-pick-start aria-controls="ccu-chain-start-ship-matches">${t('选起始船','Choose start')}</button>` :
      !first ? `<button type="button" data-count-from>${t('设为起始船','Start here')}</button>` :
      state.start && view.start>0 ? `<button type="button" data-auto>${t('从链首起算','Start at first ship')}</button>` : '';
    const gift=row && extras(row);
    const actions=[];
    if (!node.waiting && !previous) actions.push(`<button type="button" data-extend-side="from" aria-controls="market-from-ship-matches">${t('向前加船','Add before')}</button>`);
    if (!node.waiting && !next) actions.push(`<button type="button" data-extend-side="to" aria-controls="market-to-ship-matches">${t('向后加船','Add after')}</button>`);
    if (previous) actions.push(`<button type="button" data-cut-from="${esc(previous)}" data-cut-to="${esc(id)}" title="${esc(name(previous)+' → '+name(id))}">${t('断开此段','Cut this leg')}</button>`);
    actions.push(`<button type="button" data-delete-ship>${t('删除此船','Remove ship')}</button>`);
    dialog.innerHTML=`<div class="ccu-node-head">
        <h3 id="ccu-node-title" tabindex="-1" data-autofocus>${esc(name(id))} <span>${shortMoney(ships.get(id)?.msrp)}</span></h3>${startAction}</div>
      ${gift?`<small class="ccu-node-gift">${esc(gift)}</small>`:''}
      ${node.waiting?'':nodeChoices(node,previous,next)}
      ${nearbyTable(id)}
      <div class="ccu-node-tools">${actions.join('')}</div>`;
    const leg=shipLeg(view,id);
    onNodePair(leg);
    anchor.setAttribute('aria-expanded','true');
    hang(dialog,anchor);
    rememberEdit(anchor,id,leg);
  }

  confirmBox.addEventListener('close', () => { if (pendingPlan && !confirmBox.open) { pendingPlan = null; syncRoute(); } });

  function focusShip(id) {
    const next = shipButton(id);
    (next || content.querySelector('button'))?.focus({preventScroll:true});
  }
  function saveStepChoice(message) {
    save(message);
    const step=view.nodes.find(node=>node.id===selected)?.coupon;
    const [from,to]=getPairIds();
    if (step && step.from===from && step.to===to) onBranch(step);
    focusShip(selected);
  }
  dialog.addEventListener('change',event=>{
    const node=view.nodes.find(item=>item.id===selected);
    if(event.target.matches('[data-stock-choice]')) {
      if (pickInventory(state,node?.coupon,event.target.value,getInventory().inventory)) {
        saveStepChoice(t('已切换这段的库存券。','Owned upgrade selected.'));
      }
      return;
    }
    if(event.target.matches('[data-step-quote]')) {
      if (node?.quotes?.some(row=>row.id===event.target.value) && activateTicket(state,event.target.value,ships)) {
        saveStepChoice(t('已更新这段的参考价。','Step estimate updated.'));
      }
      return;
    }
    if(!event.target.matches('[data-rejoin]') || !rejoinShips(state,ships,selected).includes(event.target.value)) return;
    const to=event.target.value;
    dialog.close();
    applyPlan({steps:[],start:state.start,target:state.target||null,link:[selected,to]});
  });
  host.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.selectChain || 'newChain' in data) {
      if (data.selectChain) book.activeId = data.selectChain;
      state = data.selectChain ? book.chains.find(chain => chain.id === book.activeId) : createChain(book);
      picker.open = false;
      save(data.selectChain ? t('已切换链条。','Chain selected.') : t('已新建链条，可从左栏加入第一段路线。','New chain ready. Add the first step from the left.'), !data.selectChain);
      picker.querySelector('summary').focus({preventScroll:true});
    }
    else if (data.branchFrom && data.branchTo) {
      if (selectRelation(state,ships,data.branchFrom,data.branchTo)) {
        save(('switchModel' in data?t('已切换型号','Model switched'):t('已切换分支','Switched branch'))+' · '+name(data.branchShip));
        const step=view.nodes.find(node=>node.ticket?.from===data.branchFrom && node.ticket?.to===data.branchTo);
        const ticket=step?.coupon||step?.ticket;
        if(ticket)onBranch(ticket);
        const card=shipButton(data.branchShip);
        const key=card?.closest('.ccu-route-stop')?.querySelector('.ccu-branch-switch')||card;
        key?.focus({preventScroll:true});
        requestAnimationFrame(()=>{
          if (!key?.isConnected) return;
          const rect=key.getBoundingClientRect();
          const tabs=tablist.getBoundingClientRect();
          if (rect.top<Math.max(0,tabs.bottom) || rect.bottom>innerHeight) key.scrollIntoView({block:'center',behavior:'instant'});
        });
      } else notify?.(messages.cycle,{hold:3600});
    }
    else if (data.chainShip) openNode(data.chainShip);
    else if ('addSelection' in data) onAdd();
    else if (data.stockMode) {state.stockMode=data.stockMode;save('');button.focus({preventScroll:true});}
    else if ('extendStock' in data) {
      const lot=stockPlan.lots.get(button.closest('[data-stock-row]').dataset.stockRow);
      if (lot && extendToCoupon(state,ships,lot.coupon)) {setStockRule(state,lot,'required');save(t('已延伸终点并指定这张券。','Target extended with this upgrade.'));}
      else notify?.(messages.cycle);
    }
    else if ('countFrom' in data) {
      dialog.close();
      if (!manual.route.includes(selected)) {
        const at=view.route.indexOf(selected);
        if (at>0 && !anchorProjectedLeg(state,ships,view,view.route[at-1],selected))return;
      }
      state.start=selected;save(t('已从此船起算。','Counting from this ship.'));focusShip(selected);
    }
    else if ('deleteShip' in data || data.cutFrom) {
      const part=data.cutFrom?{from:data.cutFrom,to:data.cutTo}:{ship:selected};
      dialog.close();removeChainPart(state,ships,part);
      save(data.cutFrom?t('已删除这段连接。','Connection removed.'):t('已从链条删除此船。','Ship removed from the chain.'));
      focusShip(data.cutFrom||view.route[0]);
    }
    else if ('confirmCancel' in data) confirmBox.close();
    else if ('confirmOk' in data) { const plan = pendingPlan; pendingPlan = null; confirmBox.close(); applyPlan(plan); }
    else if ('pickStart' in data) { dialog.close(); startSelect.nextElementSibling.querySelector('input')?.focus(); }
    else if (data.extendSide) {
      const leg=adjacentLeg(view,data.extendSide,selected);
      rememberEdit(shipButton(selected),selected,leg);
      dialog.close();
      onNodePair(leg,true);
    }
    else if (data.nearbyShip) {
      const leg=comparisonLeg(view,ships,selected,data.nearbyShip);
      if (!leg) return;
      const sameSlot=leg.from!==selected && leg.to!==selected;
      rememberEdit(shipButton(selected),sameSlot?data.nearbyShip:selected,leg);
      dialog.close();
      onNodePair(leg,true);
    }
    else if ('auto' in data) { state.start=null; dialog.close(); save(''); focusShip(selected); }
  });
  window.addEventListener('storage', event => {
    if (event.key === CHAIN_BOOK_KEY) { draftRequest++;mergeStoredChains();render();onSaved?.(); }
  });
  host.addEventListener('error', event => { if(event.target.matches?.('.ccu-ship-art img,.ccu-nearby img')) event.target.hidden=true; }, true);
  render();
  return {
    add, addStock, keepPosition, stockPreference:row=>state.stockChoices?.[row.from+'>'+row.to], refresh:render, commitDraft, draftStamp, syncMiddle,
    plannedCoupon(row) {
      if (!state.stockMode) return null;
      const match=!stockPlan.problem && view.nodes.slice(view.start+1,view.start+view.route.length)
        .find(node=>node.coupon?.from===row.from && node.coupon?.to===row.to);
      return match?.coupon || row;
    },
    getAdjacentLeg(side, anchor) { return adjacentLeg(view, side, anchor); },
    selectStart(id) {
      if (!ships.has(id) || startSelect.value===id) return;
      startSelect.value=id;
      startSelect.dispatchEvent(new Event('change',{bubbles:true}));
    },
    setStart(id, price) {
      if (!ships.has(id)) return;
      const target = state.target;
      const base={price:known(price)?price:null,owned:true};
      // A target waiting for its start is linked to it right away.
      if (target && (ships.get(target)?.msrp || 0) > (ships.get(id)?.msrp || 0)) {
        applyPlan({steps:[],start:id,target:null,link:[id,target],base});return;
      }
      state.start=id; state.bases[id]=base;
      save(t('已用机库船体作为起始船。','Now starting from the hangar ship.'));
      return true;
    }
  };
}

// Per-ship price history for the market overview (left container).
// The dated series is merged server-side by ship-price-history.mjs from every
// source the site keeps; this module only fetches and renders it as one bare
// list per ship: 年月日 / 常规价格 / WB 价格 (gold), newest first. Every price is a
// button: picking one makes it that ship's price in the pair above (ccu-price-draft.js).
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
const money=v=>Number.isFinite(v)?usd.format(v):'—';

export async function loadShipPriceHistory(ids,fetchImpl=globalThis.fetch){
 const response=await fetchImpl('/api/ccu/ship-price-history?ids='+ids.map(encodeURIComponent).join(','));
 const data=await response.json();
 if(!response.ok)throw Error(data?.error||'HTTP '+response.status);
 return data;
}

// marks: {shipId: {date, field}} — the price each ship currently uses.
// 盾博尔 新星 → 新星: the catalog writes the maker into the Chinese name (its Chinese form arrives from
// the API as manufacturer_zh); only the ship name is wanted.
export function shipName(ship,english=false){
 const full=String((english?ship?.name:ship?.zh)||ship?.name||'').trim();
 const maker=String(ship?.manufacturer_zh||'').trim();
 return maker&&full.startsWith(maker)?full.slice(maker.length).trim():full;
}

export function renderHistoryLegend(english=false){
 const items=[['',english?'Regular':'常规价'],['is-wb',english?'WB':'WB 价'],['is-up',english?'Increase':'涨价']];
 return `<ul class="sph-legend" data-history-legend aria-label="${english?'Price legend':'价格图例'}">${items.map(([style,label])=>`<li><i class="sph-swatch ${style}" aria-hidden="true"></i>${label}</li>`).join('')}</ul>`;
}

export function renderShipPriceHistory({from,to,english=false,marks={}}){
 const t=(zh,en)=>english?en:zh;
 const cell=(ship,row,field)=>{
  const value=row[field];
  if(!(value>0))return '<td class="sph-none">—</td>';
  const mark=marks[String(ship?.id)],on=!!mark&&mark.date===row.date&&mark.field===field;
  const label=row.date+' '+(field==='warbond'?(english?'Warbond':'WB'):(english?'Regular':'常规'))+' '+money(value);
  const classes=[field==='warbond'?'sph-wb':'',field==='regular'&&row.changed?(row.changed>0?'is-up':'is-down'):''].filter(Boolean).join(' ');
  return `<td class="${classes}"><button type="button" class="sph-pick${on?' is-selected':''}" data-sph-date="${row.date}" data-sph-field="${field}" data-sph-price="${value}" aria-pressed="${on}" aria-label="${esc(english?'Use '+label:'套用 '+label)}" title="${esc(english?'Use this price for the ship above':'套用为上方该船的价格')}">${money(value)}</button></td>`;
 };
 const column=(ship,role)=>{
  const name=shipName(ship,english);
  const rows=Array.isArray(ship?.rows)?ship.rows:[];
  const body=rows.length?rows.map(row=>`<tr><td>${esc(row.date)}</td>${cell(ship,row,'regular')}${cell(ship,row,'warbond')}</tr>`).join('')
   :`<tr><td colspan="3" class="sph-empty">${esc(ship?.error==='unknown_ship'?(english?'No history for this model.':'暂无该型号的历史价格。'):(english?'No dated price record yet.':'暂无带日期的价格记录。'))}</td></tr>`;
  const label=(role==='from'?t('起始船','Starting ship'):t('目标船','Target ship'))+(name?' · '+name:'');
  return `<article class="sph-col" data-sph-role="${role}"${ship?.id!=null?` data-sph-ship="${esc(ship.id)}"`:''} aria-label="${esc(label)}">
   <div class="sph-scroll" tabindex="0" role="region" aria-label="${esc(label)}"><table class="sph-table"><thead><tr><th scope="col"><span class="sph-vh">${esc(t('日期','Date'))} · </span>${esc(name)}</th><th scope="col">${esc(t('原价','Regular'))}</th><th scope="col">${esc(t('WB 价','WB'))}</th></tr></thead><tbody>${body}</tbody></table></div>
  </article>`;
 };
 const note=from?.error==='unknown_ship'&&to?.error==='unknown_ship'?'':`${from?.name||to?.name?'':`<p class="market-note" role="status">${esc(t('历史价格暂不可读取。','Price history is unavailable right now.'))}</p>`}`;
 return `<section class="ship-price-history" aria-label="${esc(t('历史价格','Price history'))}">
  <div class="sph-columns">${column(from,'from')}${column(to,'to')}</div>
  ${note}
 </section>`;
}

// Each list scrolls on its own; a fade under the last visible row signals that
// older dates remain, and disappears once the list is scrolled to its end.
function watchOverflow(scope){
 if(typeof scope?.querySelectorAll!=='function')return;
 scope.__sphObserver?.disconnect();
 const scrolls=[...scope.querySelectorAll('.sph-scroll')];
 if(!scrolls.length)return;
 const update=scroll=>{
  const col=scroll.closest('.sph-col');
  col.classList.toggle('is-overflowed',scroll.scrollHeight>scroll.clientHeight+1);
  col.classList.toggle('is-at-end',scroll.scrollTop+scroll.clientHeight>=scroll.scrollHeight-1);
 };
 for(const scroll of scrolls){
  scroll.addEventListener('scroll',()=>update(scroll),{passive:true});
  update(scroll);
 }
 if(typeof ResizeObserver==='function'){
  const observer=new ResizeObserver(()=>scrolls.forEach(update));
  scrolls.forEach(scroll=>observer.observe(scroll));
  scope.__sphObserver=observer;
 }
}

// A marked price may sit below the fold of a long list: bring it into view
// without touching the page scroll.
function revealMarked(scope){
 if(typeof scope?.querySelectorAll!=='function')return;
 for(const scroll of scope.querySelectorAll('.sph-scroll')){
  const marked=scroll.querySelector('.sph-pick.is-selected');
  if(!marked||scroll.scrollHeight<=scroll.clientHeight)continue;
  // Measured with rects: an inline button has no usable offsetTop, and the page must not move.
  const box=scroll.getBoundingClientRect(),cell=marked.getBoundingClientRect();
  const wanted=scroll.scrollTop+(cell.top-box.top)-(scroll.clientHeight-cell.height)/2;
  scroll.scrollTop=Math.max(0,Math.min(wanted,scroll.scrollHeight-scroll.clientHeight));
  scroll.dispatchEvent(new Event('scroll'));
 }
}

export async function installShipPriceHistory(container,{from,to,english=globalThis.document?.documentElement?.lang==='en',onPick=null,onLoad=null,getMarks=null,fetchImpl=globalThis.fetch}={}){
 if(!container||from?.id==null||to?.id==null)return container;
 container.innerHTML=`<section class="ship-price-history"><p role="status">${esc(english?'Loading price history…':'读取历史价格…')}</p></section>`;
 const data=await loadShipPriceHistory([from.id,to.id],fetchImpl);
 const byId=new Map((data.ships||[]).map(ship=>[String(ship.id),ship]));
 const marked=()=>{
  const marks={};
  try{Object.assign(marks,getMarks?.()||{});}catch{}
  return marks;
 };
 // the history rows carry no maker, so the pair's Chinese maker name travels along for the bare ship name
 const withMaker=ship=>{const rows=byId.get(String(ship.id));return rows?{...rows,manufacturer_zh:ship.manufacturer_zh}:rows;};
 container.innerHTML=renderShipPriceHistory({from:withMaker(from),to:withMaker(to),english,marks:marked()});
 watchOverflow(container);
 // Marks change in place, so the lists keep their scroll position.
 container.__sphMark=marks=>{
  if(typeof container.querySelectorAll!=='function')return;
  for(const button of container.querySelectorAll('.sph-pick')){
   const shipId=button.closest('[data-sph-ship]')?.dataset.sphShip,mark=marks?.[shipId];
   const on=!!mark&&mark.date===button.dataset.sphDate&&mark.field===button.dataset.sphField;
   button.classList.toggle('is-selected',on);
   button.setAttribute('aria-pressed',String(on));
  }
 };
 if(typeof container.addEventListener==='function'){
  container.addEventListener('click',event=>{
   const button=event.target.closest?.('.sph-pick');
   const shipId=button?.closest('[data-sph-ship]')?.dataset.sphShip;
   if(!button||shipId==null)return;
   onPick?.({shipId,date:button.dataset.sphDate,field:button.dataset.sphField,price:Number(button.dataset.sphPrice)});
  });
 }
 onLoad?.(new Map([...byId].map(([id,ship])=>[id,Array.isArray(ship?.rows)?ship.rows:[]])));
 revealMarked(container);
 return container;
}

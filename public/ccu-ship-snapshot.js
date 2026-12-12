import {searchScore} from './search-model.js';
import {shipArt} from './ccu-ship-art.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const amount = value => Number.isFinite(value) ? usd.format(value) : '—';
const shipName = (ship,english) => (english ? ship?.name : ship?.zh) || ship?.name || '';
const price = (ship, key) => key === 'msrp' && !(ship.msrp > 0) ? null : ship[key] ?? null;
const cadence = ship => ship.sale_metadata?.cadence || 'unknown';
const cadenceLabels = {
  limited:['限时','Limited'], permanent:['常驻','Always'], quantity_limited:['限量','Limited stock'],
  retired:['停售','Retired'], special:['特殊','Special'], unknown:['待核','Unknown']
};
const filtersDefault = () => ({maker:'',minMsrp:'',maxMsrp:'',minWb:'',maxWb:'',wbKnown:'',cadence:'',purchasable:''});

export function snapshotPair(selected, ships) {
  const ids = [...selected].filter(id => ships.has(id));
  if (!ids.length || ids.length > 2) return ['',''];
  ids.sort((a,b) => (price(ships.get(a),'msrp') ?? Infinity) - (price(ships.get(b),'msrp') ?? Infinity));
  return [ids[0],ids[1] || ''];
}

// The sandbox identifies models by their English catalog names, not CCU IDs.
export function snapshotSandboxUrl(ids, ships, siteOrigin) {
  const url=new URL('/sandbox',siteOrigin);
  for(const id of new Set(ids)){
    const name=ships.get(id)?.name;
    if(name)url.searchParams.append('ship',name);
  }
  return url.href;
}

export function snapshotRows(rows, {search='',filters={},sort='msrp',descending=false,english=false}={}) {
  const between = (value, min, max) => (!min && !max) || (value != null && (!min || value >= Number(min)) && (!max || value <= Number(max)));
  const saleState = row => row.sale_metadata?.purchasable === true ? 'yes' : row.sale_metadata?.purchasable === false ? 'no' : 'unknown';
  const value = row => sort === 'name' ? shipName(row,english) : sort === 'cadence' ? (cadenceLabels[cadence(row)] || cadenceLabels.unknown)[Number(english)] : price(row,sort);
  const compare = (a,b) => typeof a === 'number' ? a-b : String(a).localeCompare(String(b),english?'en':'zh-CN',{numeric:true});
  return rows.filter(row => {
    const wb = price(row,'warbond');
    return (!search || searchScore(row,search)>0) &&
      (!filters.maker || row.manufacturer===filters.maker) && (!filters.cadence || cadence(row)===filters.cadence) &&
      (!filters.purchasable || saleState(row)===filters.purchasable) &&
      (!filters.wbKnown || (filters.wbKnown==='known')===(wb!=null)) &&
      between(price(row,'msrp'),filters.minMsrp,filters.maxMsrp) && between(wb,filters.minWb,filters.maxWb);
  }).sort((a,b) => {
    const av=value(a), bv=value(b);
    if (av==null || bv==null) return av==null && bv==null ? compare(a.name,b.name) : av==null ? 1 : -1;
    return (descending ? -1 : 1)*compare(av,bv) || compare(a.name,b.name);
  });
}

export function installShipSnapshot(host,{ships,english,siteOrigin,loadSnapshot,onPair,onAction,getQuote}) {
  const t=(zh,en)=>english?en:zh;
  const fields={name:t('船型','Ship'),msrp:t('现原价','MSRP'),warbond:t('近 WB 价','Latest WB'),cadence:t('在售','Sale')};
  const rows=[...ships.values()].map(ship=>({...ship,aliases:[...(Array.isArray(ship.aliases)?ship.aliases:[]),ship.name.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(word=>word[0]).join('')],warbond:null}));
  const selected=new Set();
  let linkedPair=['',''];
  let sort='msrp',descending=false,search='',filters=filtersDefault(),filter='',loading=null,loaded=false,pinned=false;
  const makers=[...new Set(rows.map(row=>row.manufacturer).filter(Boolean))].sort();
  const head = Object.entries(fields).map(([key,label])=>'<th scope="col" data-column="'+key+'"><span><button type="button" data-sort="'+key+'">'+label+' <i aria-hidden="true"></i></button>'+
    '<button type="button" class="snapshot-filter" data-filter="'+key+'" aria-controls="snapshot-filters" aria-expanded="false" aria-label="'+label+' '+t('筛选','filter')+'" title="'+label+' '+t('筛选','filter')+'"><svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3.5h12l-4.7 5.1v3.1l-2.6 1V8.6z"/></svg></button></span></th>').join('');
  host.innerHTML='<div class="ccu-snapshot"><div class="snapshot-search"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 5 5"/></svg><input type="search" aria-label="'+t('搜索船型','Search ships')+'" placeholder="'+t('搜索船型（中文、英文或缩写）','Search ships by name or abbreviation')+'"><button type="button" class="snapshot-pin" aria-pressed="false" hidden></button><output></output></div>'+
    '<div id="snapshot-filters" class="snapshot-filters" hidden></div><div class="snapshot-notice" role="status" hidden></div>'+
    '<div class="snapshot-scroll"><table aria-label="'+t('单船价格快照','Ship price snapshots')+'"><thead><tr>'+head+'</tr></thead><tbody></tbody></table></div>'+
    '<div class="snapshot-bar" hidden><div class="snapshot-summary" aria-live="polite"></div>'+
    '<a class="snapshot-sandbox" target="_blank" rel="noopener noreferrer" title="'+t('在新标签页查看所选船型的尺寸','View selected ships in a new tab')+'">'+
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/></svg>'+
    t('尺寸沙盒','Scale Sandbox')+'<span aria-hidden="true">↗</span></a><div class="snapshot-actions"></div></div></div>';
  const q=s=>host.querySelector(s), body=q('tbody'), bar=q('.snapshot-bar'), filterBox=q('#snapshot-filters'), notice=q('.snapshot-notice');
  const keys={name:['maker'],msrp:['minMsrp','maxMsrp'],warbond:['minWb','maxWb','wbKnown'],cadence:['cadence','purchasable']};

  function drawRows() {
    const result=snapshotRows(rows,{search,filters,sort,descending,english});
    if(pinned)result.sort((a,b)=>Number(selected.has(b.id))-Number(selected.has(a.id)));
    const pin=q('.snapshot-pin');
    pin.hidden=!selected.size;pin.setAttribute('aria-pressed',String(pinned));
    pin.textContent=t('置顶已选','Pin selected')+' '+selected.size;
    q('output').textContent=result.length+' / '+rows.length;
    for(const th of host.querySelectorAll('th')){
      const key=th.dataset.column, active=sort===key, filterButton=th.querySelector('[data-filter]');
      th.setAttribute('aria-sort',active?(descending?'descending':'ascending'):'none');
      th.querySelector('i').textContent=active?(descending?'↓':'↑'):'↕';
      filterButton.classList.toggle('is-filtered',keys[key].some(id=>filters[id]!==''));
      filterButton.setAttribute('aria-expanded',String(filter===key));
    }
    body.innerHTML=result.map((row,index)=>{
      const on=selected.has(row.id), name=shipName(row,english);
      const label=cadenceLabels[cadence(row)] || cadenceLabels.unknown;
      return '<tr data-id="'+escape(row.id)+'" class="'+(on?'is-selected':'')+'"><td><button type="button" class="snapshot-ship" aria-pressed="'+on+'"><span class="snapshot-index">'+(index+1)+'</span>'+
        shipArt(row)+'<span class="snapshot-name"><b>'+escape(name)+'</b>'+(!english && row.name && name!==row.name?'<small lang="en">'+escape(row.name)+'</small>':'')+'</span></button></td>'+
        '<td class="snapshot-msrp">'+amount(price(row,'msrp'))+'</td><td title="'+escape(row.wbDate||'')+'">'+amount(row.warbond)+'</td><td><span class="snapshot-sale" data-cadence="'+escape(cadence(row))+'">'+label[Number(!!english)]+'</span></td></tr>';
    }).join('') || '<tr><td colspan="4" class="snapshot-empty">'+t('没有符合筛选的船型。','No ships match these filters.')+' <button type="button" data-reset>'+t('清除筛选','Clear filters')+'</button></td></tr>';
  }
  function drawBar() {
    bar.hidden=!selected.size;
    const sandbox=q('.snapshot-sandbox');
    if(!selected.size){sandbox.removeAttribute('href');return;}
    const ids=linkedPair, pair=selected.size===2, quote=pair?getQuote(...ids):null;
    sandbox.href=snapshotSandboxUrl(pair?ids:selected,ships,siteOrigin);
    const title=selected.size>2?t('已选 '+selected.size+' 艘船',selected.size+' ships selected'):ids.filter(Boolean).map(id=>shipName(ships.get(id),english)).join(' → ');
    q('.snapshot-summary').innerHTML='<b>'+escape(title)+'</b>'+(pair?'<strong>'+amount(quote?.price)+'</strong>':'');
    const actions=pair?[['wish',t('加入心愿单','Wishlist')],['chain',t('加入链条','Add to chain')],['coupon',t('加入机库','Add to hangar')]]:
      selected.size===1?[['ships',t('录入机库','Add ship to hangar')],['start',t('用作起始船','Use as start')]]:[['ships',t('批量录入机库','Add ships to hangar')]];
    q('.snapshot-actions').innerHTML=actions.map(([key,label])=>'<button type="button" data-action="'+key+'"'+(pair&&(!quote||(key!=='coupon'&&!Number.isFinite(quote.price)))?' disabled':'')+'>'+label+'</button>').join('')+
      '<button type="button" data-action="clear" aria-label="'+t('清除选择','Clear selection')+'" title="'+t('清除选择','Clear selection')+'">×</button>';
  }
  const options=(values,field)=>'<option value="">'+t('全部','All')+'</option>'+values.map(([val,label])=>'<option value="'+escape(val)+'"'+(val===filters[field]?' selected':'')+'>'+escape(label)+'</option>').join('');
  function drawFilter(focus=false){
    filterBox.hidden=!filter;
    if(!filter)return;
    const select=(field,values,label)=>'<label>'+label+'<select data-field="'+field+'">'+options(values,field)+'</select></label>';
    const range=(field,label)=>'<label>'+label+'<input type="number" min="0" step="any" inputmode="decimal" data-field="'+field+'" value="'+escape(filters[field])+'"></label>';
    let controls;
    if(filter==='name')controls=select('maker',makers.map(m=>[m,m]),t('制造商','Manufacturer'));
    else if(filter==='cadence')controls=select('cadence',Object.entries(cadenceLabels).map(([k,v])=>[k,v[Number(!!english)]]),t('销售周期','Sale cadence'))+
      select('purchasable',[['yes',t('可购','Available')],['no',t('不可购','Unavailable')],['unknown',t('待核实','Unknown')]],t('最近可购记录','Last observed availability'));
    else {
      const [min,max]=keys[filter];
      controls=range(min,t('最低 $','Min $'))+range(max,t('最高 $','Max $'));
      if(filter==='warbond')controls+=select('wbKnown',[['known',t('有记录','Recorded')],['unknown',t('无记录','Unknown')]],t('WB 记录','WB history'));
    }
    filterBox.innerHTML=controls+'<button type="button" data-clear-filter>'+t('重置','Reset')+'</button><button type="button" data-close-filter aria-label="'+t('收起筛选','Close filters')+'">×</button>';
    if(focus)filterBox.querySelector('[data-field]').focus({preventScroll:true});
  }
  function setSelection(ids,{link=false,reveal=false,pin=false}={}){
    selected.clear();for(const id of ids)if(ships.has(id))selected.add(id);
    linkedPair=link?snapshotPair(selected,ships):[0,1].map(i=>ships.has(ids[i])?ids[i]:'');
    pinned=Boolean(selected.size&&(reveal||pin));
    if(reveal){search='';q('[type=search]').value='';filters=filtersDefault();filter='';drawFilter();}
    drawRows();drawBar();
    if(link)onPair(...linkedPair);
    if(reveal||pin)q('.snapshot-scroll').scrollTop=0;
  }
  function toggle(id){
    if(selected.has(id))selected.delete(id);else selected.add(id);
    const focused=body.contains(document.activeElement);
    if(!selected.size)pinned=false;
    drawRows();
    if(focused)[...body.rows].find(row=>row.dataset.id===id)?.querySelector('button')?.focus({preventScroll:true});
    linkedPair=snapshotPair(selected,ships);
    onPair(...linkedPair);drawBar();
  }
  host.addEventListener('input',event=>{
    const el=event.target;
    if(el.matches('[type=search]'))search=el.value.trim();
    else if(el.dataset.field)filters[el.dataset.field]=el.value;
    else return;
    drawRows();q('.snapshot-scroll').scrollTop=0;
  });
  function closeFilter(){const old=filter;filter='';drawFilter();drawRows();q('[data-filter="'+old+'"]')?.focus({preventScroll:true});}
  host.addEventListener('keydown',event=>{if(event.key==='Escape'&&filter){event.preventDefault();closeFilter();}});
  host.addEventListener('click',event=>{
    const button=event.target.closest('button'), key=button?.dataset;
    if(button?.classList.contains('snapshot-pin')){pinned=!pinned;drawRows();q('.snapshot-scroll').scrollTop=0;}
    else if(key?.sort){pinned=false;descending=sort===key.sort?!descending:false;sort=key.sort;drawRows();q('.snapshot-scroll').scrollTop=0;}
    else if(key?.filter){filter=filter===key.filter?'':key.filter;drawFilter(true);drawRows();}
    else if(button?.hasAttribute('data-close-filter'))closeFilter();
    else if(button?.hasAttribute('data-clear-filter')){for(const k of keys[filter])filters[k]='';drawFilter();drawRows();}
    else if(button?.hasAttribute('data-reset')){search='';q('[type=search]').value='';filters=filtersDefault();drawFilter();drawRows();}
    else if(button?.hasAttribute('data-retry-snapshot'))void load();
    else if(key?.action){if(key.action==='clear')setSelection([],{link:true});else onAction(key.action,[...selected],linkedPair);}
    else {const tr=event.target.closest('tbody tr[data-id]');if(tr)toggle(tr.dataset.id);}
  });
  async function load(){
    if(loaded||loading)return loading;
    notice.hidden=false;notice.textContent=t('正在读取最近 WB 价格…','Loading latest WB prices…');
    loading=Promise.resolve().then(loadSnapshot).then(data=>{
      const byId=new Map(data.map(row=>[row.id,row]));
      for(const row of rows){const record=byId.get(row.id);row.warbond=record?.warbond??null;row.wbDate=record?.date??null;}
      loaded=true;notice.hidden=true;drawRows();
    }).catch(()=>{notice.innerHTML=t('近 WB 价暂不可用。','Latest WB prices are unavailable.')+' <button type="button" data-retry-snapshot>'+t('重试','Retry')+'</button>';}).finally(()=>{loading=null;});
    return loading;
  }
  return {setSelection,load,drawBar,aligned(from,to){return linkedPair[0]===from&&linkedPair[1]===to;}};
}

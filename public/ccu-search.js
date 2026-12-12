import {rankedSearch} from './search-model.js';

const catalogPrice = ship => ship.msrp > 0 ? ship.msrp : Infinity;
const byPrice = (a,b) => catalogPrice(a) - catalogPrice(b) || a.name.localeCompare(b.name) || String(a.id).localeCompare(String(b.id));

// Start just below the other ship for a starting model, just above it for a target.
function openingIndex(rows, reference, selected) {
  if (reference?.price > 0) {
    const index = reference.side === 'below'
      ? rows.findLastIndex(ship => catalogPrice(ship) < reference.price)
      : rows.findIndex(ship => ship.msrp > reference.price);
    if (index >= 0) return index;
    const priced = rows.findLastIndex(ship => ship.msrp > 0);
    return reference.side === 'below' ? 0 : Math.max(0, priced);
  }
  return Math.max(0, rows.findIndex(ship => String(ship.id) === selected));
}

export function installCCUSearch(catalog, ids=['from','to'], {filterShip=()=>true, showPrice=true, priceText=null, priceReference=null, searchLabel=null, clearOnEmpty=true}={}) {
  const english = document.documentElement?.lang === 'en';
  const ships = [...catalog.ships].sort(byPrice);
  const archived = catalog.archivedShips || [];
  const refreshers = [], openPickers = new Map();
  for (const id of ids) {
    const select = document.getElementById(id);
    if (!select) continue;
    const eligible = () => ships.filter(ship => filterShip(ship,id));
    const refreshOptions = (selected=select.value) => {
      // Archived models can label an existing private selection, but are absent from search results.
      select.replaceChildren(...eligible().concat(archived).map(ship => new Option(ship.name,ship.id)));
      select.value = selected;
    };
    refreshOptions();
    const wrap = document.createElement('div'), input = document.createElement('input'), list = document.createElement('div');
    const starting = id.endsWith('from') || id.includes('start');
    wrap.className = 'ccu-ship-picker';
    input.type = 'search';
    input.autocomplete = 'off';
    input.placeholder = english ? 'Search ships by name' : priceReference ? '搜索中英文船名' : '输入中文 / English 飞船名称';
    input.setAttribute('aria-label', searchLabel || (starting ? (english?'Search starting ships':'搜索起始飞船') : (english?'Search target ships':'搜索目标飞船')));
    input.setAttribute('role','combobox');
    input.setAttribute('aria-expanded','false');
    input.setAttribute('aria-autocomplete','list');
    list.id = id+'-ship-matches';
    list.className = priceReference ? 'ccu-ship-matches is-price-ordered' : 'ccu-ship-matches';
    list.setAttribute('role','listbox');
    input.setAttribute('aria-controls',list.id);
    select.after(wrap);
    wrap.append(input,list);
    select.hidden = true;
    select.removeAttribute('required');

    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'ccu-ship-clear';
    clear.textContent = '×';
    clear.title = starting ? (english?'Clear starting ship':'清除起始飞船') : (english?'Clear target ship':'清除目标飞船');
    clear.setAttribute('aria-label',clear.title);
    wrap.append(clear);
    let matches = [], active = -1;
    const formattedPrice = ship => priceText ? priceText(ship) : 'USD '+ship.msrp.toFixed(2);
    function label(ship, withPrice) {
      const name = (!english && ship.zh && ship.zh !== ship.name ? ship.zh+' / ' : '') + ship.name;
      if (!withPrice) return name;
      return name + ' · ' + (ship.msrp > 0 ? formattedPrice(ship) : (english?'Official price unavailable':'官网价格未收录'));
    }
    const syncClear = () => { clear.hidden = !select.value && !input.value; };
    function sync() {
      const ship = eligible().find(ship => String(ship.id) === select.value) || archived.find(ship => ship.id === select.value);
      input.value = ship ? label(ship, showPrice) : '';
      syncClear();
    }
    function close() {
      list.hidden = true;
      input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant');
    }
    function clearSelection() {
      const changed = select.value !== '';
      select.value = '';
      input.value = '';
      matches = [];
      if (changed) select.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
      close();
    }
    clear.onmousedown = event => event.preventDefault();
    clear.onclick = event => { event.preventDefault(); event.stopPropagation(); clearSelection(); };
    function choose(ship) {
      if (!filterShip(ship,id)) { refreshOptions(); sync(); close(); return; }
      select.value = ship.id;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      sync();
      close();
    }
    function highlight(index, center = false) {
      list.children[active]?.setAttribute('aria-selected','false');
      active = index;
      const option = list.children[index];
      if (!option) { input.removeAttribute('aria-activedescendant'); return; }
      option.setAttribute('aria-selected','true');
      input.setAttribute('aria-activedescendant',option.id);
      if (!list.getBoundingClientRect) return;
      const box = list.getBoundingClientRect(), item = option.getBoundingClientRect();
      if (center) list.scrollTop += item.top-box.top-(list.clientHeight-item.height)/2;
      else if (item.bottom > box.bottom) list.scrollTop += item.bottom-box.bottom;
      else if (item.top < box.top) list.scrollTop += item.top-box.top;
    }
    function draw() {
      const query = input.value.trim(), rows = eligible();
      matches = priceReference && !query ? rows : rankedSearch(rows,query,{fallback:true});
      const best = matches[0];
      if (query && priceReference) matches.sort(byPrice);
      active = -1;
      list.replaceChildren();
      for (const ship of matches) {
        const option = document.createElement('button');
        option.type = 'button';
        if (priceReference) option.tabIndex = -1;
        option.id = list.id+'-'+ship.id;
        if (priceReference) {
          const name = document.createElement('span'), price = document.createElement('span'), separator = document.createElement('span');
          name.className = 'ccu-match-name';
          if (!english && ship.zh && ship.zh !== ship.name) {
            const main = document.createElement('b'), alias = document.createElement('small');
            main.textContent = ship.zh;
            alias.textContent = ' / ' + ship.name;
            name.append(main,alias);
            option.title = label(ship,true);
          } else name.textContent = ship.name;
          price.className = 'ccu-match-price';
          price.textContent = ship.msrp > 0 ? formattedPrice(ship) : '—';
          separator.className = 'sph-vh';
          separator.textContent = ' · ';
          option.append(name,separator,price);
          option.setAttribute('aria-label',label(ship,true));
        } else option.textContent = label(ship,showPrice);
        option.setAttribute('role','option');
        option.setAttribute('aria-selected','false');
        option.onclick = () => choose(ship);
        list.append(option);
      }
      if (!matches.length) list.textContent = english ? 'No matching ships.' : '没有符合条件的型号';
      list.hidden = false;
      input.setAttribute('aria-expanded','true');
      const index = priceReference && !query ? openingIndex(matches,priceReference(id),select.value) : matches.indexOf(best);
      highlight(index, !!priceReference);
      syncClear();
    }
    function open() { input.value = ''; draw(); }
    openPickers.set(id,() => { input.focus({preventScroll:true}); if (list.hidden) open(); });
    input.onfocus = () => { input.select(); open(); };
    input.onclick = () => { if (list.hidden) open(); };
    // In a route picker the search is temporary. Backspacing the last character
    // should restore the price list, never remove an endpoint from the chain.
    input.oninput = () => { if (input.value || !clearOnEmpty) draw(); else clearSelection(); };
    input.onsearch = () => { if (!input.value && clearOnEmpty) clearSelection(); };
    input.onkeydown = event => {
      if (event.isComposing) return;
      if (priceReference && event.key === 'Tab') { sync(); close(); }
      if (event.key === 'Escape') { event.preventDefault(); sync(); close(); }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!list.hidden && matches[active]) choose(matches[active]);
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (list.hidden) { open(); return; }
        highlight(Math.max(0,Math.min(matches.length-1,active+(event.key === 'ArrowDown' ? 1 : -1))));
      }
    };
    document.addEventListener('click',event => {
      if (wrap.contains(event.target)) return;
      const controls = event.target.closest?.('button[aria-controls]')?.getAttribute('aria-controls');
      if (document.activeElement === input && controls && (controls === list.id || controls === wrap.closest?.('dialog')?.id)) return;
      sync(); close();
    });
    select.addEventListener('change',sync);
    refreshers.push(values => { refreshOptions(values?.[id]); sync(); close(); });
    sync(); close();
  }
  const refresh = values => refreshers.forEach(update => update(values));
  refresh.open = id => openPickers.get(id)?.();
  return refresh;
}

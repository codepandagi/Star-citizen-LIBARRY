// Tab order is also the landing order: the chain planner opens first, the hangar sits next to
// it, and the price records follow (user's choice, 2026-12-08).
export const WORKBENCH_PANES = Object.freeze([
  Object.freeze(['planner', '链条规划', 'Upgrade chain']),
  Object.freeze(['hangar', '我的机库', 'My hangar']),
  Object.freeze(['community', '价格记录', 'Price records']),
  Object.freeze(['snapshot', '商品快照', 'Ship snapshot'])
]);
export const DEFAULT_PANE = 'planner';

// Full-width legacy destinations. The old planner runs the fleet solver; the
// overview's planner is the manual chain.
export const PANE_OF_TOP_TAB = Object.freeze({ planner: 'planner', wb: 'hangar', quotes: 'snapshot', 'community-feedback': 'community' });
export const WORKBENCH_EVENT = 'dsa-ccu-workbench';
export const LOAD_QUOTES_EVENT = 'dsa-ccu-load-quotes';
export const STORAGE_KEY = 'dsa-ccu-workbench';

const CONTAINER = 'ccu-workbench';
const SCOPE = '.is-docked';
const STYLE_RULE = 1;
const MEDIA_RULE = 4;
const paneIds = WORKBENCH_PANES.map(([id]) => id);

const saved = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

export function normalizePane(value) {
  if (value === 'feedback') return 'community';
  return paneIds.includes(value) ? value : null;
}

export function paneLabel(value, english = false) {
  const pane = WORKBENCH_PANES.find(([id]) => id === value);
  return pane ? pane[english ? 2 : 1] : '';
}

const stripParentheses = text => {
  let value = String(text ?? '').trim();
  while (value.startsWith('(')) value = value.slice(1).trim();
  while (value.endsWith(')')) value = value.slice(0, -1).trim();
  return value;
};

// A media condition made of max-width features only, written as a container condition. Anything
// else in it (min-width, height, pointer, preference queries) describes the device rather than
// the width of the column, so the whole condition is refused.
export function widthOnlyCondition(conditionText) {
  const text = String(conditionText ?? '').trim();
  if (!text) return null;
  const queries = [];
  for (const query of text.split(',')) {
    const features = [];
    for (const part of query.split(' and ')) {
      const match = stripParentheses(part).match(/^(max-width)[ ]*:[ ]*([0-9.]+)px$/i);
      if (!match) return null;
      features.push('(' + match[1].toLowerCase() + ': ' + match[2] + 'px)');
    }
    if (!features.length) return null;
    queries.push(features.join(' and '));
  }
  return queries.join(', ');
}

// Splits a selector list on its top-level commas only (not those inside brackets or quotes).
export function splitSelectors(text) {
  const value = String(text ?? '');
  const out = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (quote) {
      if (ch === quote && value.charCodeAt(i - 1) !== 92) quote = '';
      continue;
    }
    if (ch === String.fromCharCode(34) || ch === String.fromCharCode(39)) quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      out.push(value.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(value.slice(start).trim());
  return out.filter(Boolean);
}

const splitPseudoElement = selector => {
  const index = selector.lastIndexOf('::');
  return index > 0 ? [selector.slice(0, index), selector.slice(index)] : [selector, ''];
};

// A docked node itself and everything below it. :where() and :is() add no specificity, so a
// mirrored rule keeps the exact place of the media rule it came from.
export function scopeSelector(selector) {
  const parts = [];
  for (const one of splitSelectors(selector)) {
    const [base, pseudo] = splitPseudoElement(one);
    parts.push(':where(' + SCOPE + ') :is(' + base + ')' + pseudo, ':where(' + SCOPE + '):is(' + base + ')' + pseudo);
  }
  return parts.join(', ');
}

// One max-width media rule, rewritten as a container rule for docked nodes.
export function containerRuleText(conditionText, styleRules) {
  const condition = widthOnlyCondition(conditionText);
  if (!condition) return null;
  const body = [];
  for (const rule of styleRules || []) {
    if (!rule || !rule.selectorText || !rule.cssText) continue;
    body.push(scopeSelector(rule.selectorText) + '{' + rule.cssText + '}');
  }
  return body.length ? '@container ' + CONTAINER + ' ' + condition + '{' + body.join('') + '}' : null;
}

// Mirrors every max-width media rule of a stylesheet right behind itself as a container rule.
function mirrorSheet(sheet) {
  let rules;
  try {
    rules = sheet && sheet.cssRules;
  } catch {
    return false;
  }
  if (!rules) return false;
  for (let i = rules.length - 1; i >= 0; i--) {
    const media = rules[i];
    if (!media || media.type !== MEDIA_RULE) continue;
    const styles = [];
    for (const rule of media.cssRules) {
      if (rule.type === STYLE_RULE) styles.push({ selectorText: rule.selectorText, cssText: rule.style.cssText });
    }
    const text = containerRuleText(media.conditionText, styles);
    if (!text) continue;
    try {
      sheet.insertRule(text, i + 1);
    } catch {
      // An engine that refuses the rewritten rule keeps the original; nothing else changes.
    }
  }
  return true;
}

function mirrorStylesheets() {
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || !CSS.supports('container-type: inline-size')) return;
  const done = new WeakSet();
  const visit = link => {
    if (done.has(link)) return;
    if (!link.sheet) {
      link.addEventListener('load', () => visit(link), { once: true });
      return;
    }
    if (mirrorSheet(link.sheet)) done.add(link);
  };
  const scan = () => document.querySelectorAll('link[rel~=stylesheet]').forEach(visit);
  scan();
  if (document.head) new MutationObserver(scan).observe(document.head, { childList: true });
}

let current = null;

// Cross-link entry for the left card, the offer table and the inventory: open a tool where the
// user is. On the overview tab that is the matching small tab; on an old top tab it is the old
// full-width tab, exactly as before.
export function openPane(name, options) {
  const id = normalizePane(name);
  if (!id || typeof document === 'undefined') return false;
  if (current && current.visible()) {
    current.select(id, options);
    return true;
  }
  const tab = id === 'community' ? 'market-overview' : Object.keys(PANE_OF_TOP_TAB).find(key => PANE_OF_TOP_TAB[key] === id);
  const button = tab ? document.querySelector('[data-tab="' + tab + '"]') : null;
  if (!button) return false;
  button.click();
  return true;
}

// Short results (已加入机库 …) float at the top of the page and fade out, so no card has to grow a
// status line for them and shift the page (user's choice, 2026-12-08). One notice at a time; a new
// message replaces the old one and restarts the timer.
export function notify(message, { hold = 2600 } = {}) {
  if (typeof document === 'undefined' || !message) return null;
  let el = document.getElementById('dsa-notice');
  if (!el) {
    el = document.createElement('div');
    el.id = 'dsa-notice';
    el.className = 'dsa-notice';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.textContent = message;
  el.classList.remove('is-leaving');
  el.classList.add('is-shown');
  clearTimeout(el.noticeTimer);
  el.noticeTimer = setTimeout(() => {
    el.classList.remove('is-shown');
    el.classList.add('is-leaving');
  }, hold);
  return el;
}

export function installWorkbench({ section, english = false, initialPane, onChange = null, onReport = null } = {}) {
  const columns = section && section.querySelector('.market-columns');
  const community = section && section.querySelector('.market-community');
  if (!columns || !community) throw new Error('右侧容器需要 .market-columns 及其内的 .market-community');
  const t = (zh, en) => (english ? en : zh);

  const root = document.createElement('div');
  root.className = CONTAINER + ' panel';
  const tablist = document.createElement('div');
  tablist.className = 'ccu-workbench-tabs';
  tablist.dataset.noTranslate = '';
  tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', t('右侧工具', 'Tools on the right'));
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'ccu-back-to-pair';
  back.textContent = t('选券 ↑','Select coupon ↑');
  back.onclick = () => { section.querySelector('#market-official').scrollIntoView({block:'start'}); section.querySelector('#market-from + .ccu-ship-picker input')?.focus({preventScroll:true}); };
  const tabs = [];
  const panes = {};
  for (const [id, zh, en] of WORKBENCH_PANES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'workbench-tab-' + id;
    button.dataset.pane = id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', 'workbench-pane-' + id);
    button.setAttribute('aria-selected', 'false');
    button.tabIndex = -1;
    button.textContent = t(zh, en);
    tablist.append(button);
    tabs.push(button);
    const panel = document.createElement('div');
    panel.className = 'ccu-workbench-pane';
    panel.id = 'workbench-pane-' + id;
    panel.dataset.pane = id;
    panel.hidden = true;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', button.id);
    root.append(panel);
    panes[id] = panel;
  }
  const toolbar = document.createElement('div');
  toolbar.className = 'ccu-workbench-toolbar';
  toolbar.append(tablist, back);
  root.prepend(toolbar);
  community.replaceWith(root);
  panes.community.append(community);

  const form = section.querySelector('#market-feedback-form');
  const records = section.querySelector('.market-records');
  const editor = document.createElement('div');
  editor.className = 'ccu-record-editor';
  editor.id = 'ccu-record-editor';
  editor.hidden = true;
  const heading = community.querySelector('.section-heading');
  const trigger = heading.querySelector('[data-open-report]');
  trigger.setAttribute('aria-controls',editor.id);
  trigger.setAttribute('aria-expanded','false');
  const filters = community.querySelector('.market-filters');
  const insights = document.createElement('details');
  insights.className = 'ccu-record-insights';
  insights.innerHTML = '<summary>' + t('价格走势与采集参考','Price trends and archived references') + '</summary>';
  panes.community.append(heading, editor, filters, records, insights);
  insights.append(community);
  editor.append(form);
  form.hidden = false;
  trigger.addEventListener('click',()=>openReport());
  form.querySelector('[data-cancel-report]').addEventListener('click',()=>{closeReport();trigger.focus();});
  const sources = {
    hangar: () => [...document.querySelector('#wb').children]
  };
  const docked = {hangar: []};
  const homes = new WeakMap();
  let active = normalizePane(new URLSearchParams(location.search).get('pane')) || normalizePane(initialPane) || normalizePane(saved()) || DEFAULT_PANE, legacy = false;
  const visible = () => !section.hidden && !legacy;

  // The legacy report still has its full-width form, filters and records. The
  // new route shares their data and listeners; neither layout wraps the other.
  function setLegacyReport(on) {
    if (legacy === on) return;
    legacy = on;
    closeReport();
    root.hidden = on;
    if (on) {
      community.prepend(heading,filters);
      columns.before(form);
      root.before(community);
      columns.after(records);
    } else {
      panes.community.append(heading, editor, filters, records, insights);
      insights.append(community);
      editor.append(form);
    }
    sync();
  }

  // Phone layout: the tools stack under the desk instead of sitting beside it.
  function isStacked() {
    const official = section.querySelector('#market-official');
    return !!official && root.getBoundingClientRect().top >= official.getBoundingClientRect().bottom - 1;
  }

  function openReport() {
    if (legacy) { form.scrollIntoView({block:'start'}); return; }
    select('community');
    if (onReport?.() === false) return;
    editor.hidden = false;
    trigger.setAttribute('aria-expanded','true');
    if (isStacked()) {
      // Phone: the form is far below the desk. Bring it up under the tab row, or the
      // on-screen keyboard (the price field is focused next) covers it.
      const scrollPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      editor.style.scrollMarginTop = Math.max(8, stickyTop + tablist.offsetHeight + 12 - scrollPadding) + 'px';
      editor.scrollIntoView({block:'start'});
    } else editor.scrollIntoView({block:'nearest'});
    form.querySelector('[name="price"]')?.focus({preventScroll:true});
  }
  function closeReport(){
    editor.hidden = true;
    trigger.setAttribute('aria-expanded','false');
  }

  function dock(id) {
    if (!sources[id]) return true;
    const host = panes[id];
    docked[id] = docked[id].filter(node => node.parentNode === host);
    const missing = sources[id]().filter(node => node.parentNode !== host);
    for (const node of missing) {
      homes.set(node, { parent: node.parentNode, next: node.nextSibling });
      node.classList.add('is-docked');
      host.append(node);
      docked[id].push(node);
    }
    if (docked[id].length) host.querySelector('.ccu-workbench-status')?.remove();
    else if (!host.firstElementChild) {
      const status = document.createElement('p');
      status.className = 'ccu-workbench-status';
      status.setAttribute('role', 'status');
      status.textContent = t('正在载入…', 'Loading…');
      host.append(status);
    }
    return docked[id].length > 0;
  }

  // Hands a tool back to its own top tab, each node to the place it was taken from.
  function release(id) {
    if (!sources[id]) return;
    const nodes = docked[id];
    docked[id] = [];
    for (let i = nodes.length - 1; i >= 0; i--) {
      const node = nodes[i];
      const home = homes.get(node);
      node.classList.remove('is-docked');
      if (node.parentNode !== panes[id] || !home || !home.parent || !home.parent.isConnected) continue;
      if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(node, home.next);
      else home.parent.append(node);
    }
  }

  function sync() {
    const shown = visible();
    for (const id of paneIds) {
      const on = shown && id === active;
      panes[id].hidden = !on;
      if (on) dock(id);
    }
  }

  function render() {
    for (const button of tabs) {
      const on = button.dataset.pane === active;
      button.classList.toggle('active', on);
      button.setAttribute('aria-selected', String(on));
      button.tabIndex = on ? 0 : -1;
    }
  }

  function select(name, { scroll = false } = {}) {
    active = normalizePane(name) || DEFAULT_PANE;
    try {
      sessionStorage.setItem(STORAGE_KEY, active);
    } catch {
      // Without storage the choice simply lasts for this page.
    }
    if (visible()) {
      const url = new URL(location.href);
      url.searchParams.set('pane', active);
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    render();
    sync();
    if (scroll && visible()) {
      const target = root;
      const top = target.getBoundingClientRect().top;
      if (top < 96 || top > window.innerHeight * 0.6) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else if (isStacked() && panes[active] && panes[active].getBoundingClientRect().top > window.innerHeight * 0.4) {
        // Phone: the card can be on screen while the tool itself starts far below it.
        // Bring the tool under the tab row, not only the card header.
        panes[active].scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
    if (onChange) onChange(active);
    window.dispatchEvent(new CustomEvent(WORKBENCH_EVENT, { detail: { pane: active } }));
  }

  // The old tab bar keeps working: a click on an old tab first hands the tool back to that tab,
  // before the tab bar swaps the panels (capture phase, so it also catches programmatic clicks).
  document.addEventListener('click', event => {
    const button = event.target && typeof event.target.closest === 'function' ? event.target.closest('.ccu-tabs [data-tab]') : null;
    if (!button) return;
    const id = PANE_OF_TOP_TAB[button.dataset.tab];
    if (id) release(id);
  }, true);

  // Safety net for tab changes that do not pass through the buttons, and for tools that mount
  // after the page is ready (the planner arrives with a dynamic import).
  const hosts = ['planner', 'wb', 'quotes'].map(id => document.getElementById(id)).filter(Boolean);
  const guard = new MutationObserver(() => {
    sync();
    for (const el of hosts) {
      if (!el.hidden && PANE_OF_TOP_TAB[el.id]) release(PANE_OF_TOP_TAB[el.id]);
    }
  });
  for (const el of [section, ...hosts]) guard.observe(el, { attributes: true, attributeFilter: ['hidden'] });
  const late = new MutationObserver(() => {
    if (visible()) sync();
  });
  for (const el of hosts) late.observe(el, { childList: true });

  tablist.addEventListener('click', event => {
    const button = event.target.closest('[role=tab]');
    if (button) select(button.dataset.pane);
  });
  tablist.addEventListener('keydown', event => {
    const index = tabs.indexOf(document.activeElement);
    if (index < 0 || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' ? 1 : tabs.length - 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (index + step) % tabs.length;
    select(tabs[next].dataset.pane);
    tabs[next].focus();
  });

  // The tab row is the card header. While a long tool scrolls it sticks under the site header; a
  // zero-height sentinel above the row tells when that happens, so only then does the row get its
  // own frosted background (at rest the card gradient shows through, no seam above the content).
  const sentinel = document.createElement('div');
  sentinel.className = 'ccu-workbench-sentinel';
  sentinel.setAttribute('aria-hidden', 'true');
  root.prepend(sentinel);
  let stickyTop = -1;
  let stickyObserver = null;
  const measure = () => {
    const header = document.querySelector('header');
    const top = header ? Math.ceil(header.getBoundingClientRect().bottom) : 0;
    if (top === stickyTop) return;
    stickyTop = top;
    columns.style.setProperty('--ccu-sticky-top', top + 'px');
    root.style.setProperty('--ccu-sticky-top', top + 'px');
    // scrollIntoView adds the page's own scroll-padding (135px under 800px wide) on top of a
    // scroll-margin. Keep only the part that is missing, so the card lands just under the header.
    const scrollPadding = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    root.style.scrollMarginTop = Math.max(8, top + 8 - scrollPadding) + 'px';
    stickyObserver?.disconnect();
    stickyObserver = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(([entry]) => root.classList.toggle('is-stuck', !entry.isIntersecting), { rootMargin: '-' + top + 'px 0px 0px 0px' })
      : null;
    if (stickyObserver) stickyObserver.observe(sentinel);
  };
  measure();
  window.addEventListener('resize', measure);

  mirrorStylesheets();
  const api = { select, release, sync, visible, setLegacyReport, openReport, closeReport, reportOpen:()=>!legacy&&!editor.hidden, pane: () => active, root };
  current = api;
  render();
  sync();
  return api;
}

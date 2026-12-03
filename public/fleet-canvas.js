const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

function shipPicture(model) {
  const source = model?.thumbnail;
  return typeof source === 'string' && /^(?:https:\/\/[^\s]+|\/(?!\/)[^\s]+)$/i.test(source)
    ? `<img src="${escapeHTML(source)}" alt="" width="176" height="78" loading="lazy" decoding="async" draggable="false">`
    : '';
}

function availability(edge, english) {
  if (edge.kind === 'owned') return ['owned', english ? 'In inventory' : '库存可用'];
  if (edge.kind === 'buyback') return ['buyback', english ? 'Buyback needed' : '需要回购'];
  if (edge.official_verified && edge.executable) return ['available', english ? 'Offer verified' : '已核验在售'];
  if (edge.recentSale) return ['available', english ? 'Available when checked' : '核验时可购'];
  if (edge.kind === 'history') return ['waiting', english ? 'Historical quote' : '历史报价'];
  if (edge.kind === 'scheduled') return ['waiting', english ? 'Waiting for sale' : '等待开售'];
  return ['missing', english ? 'Needs an upgrade' : '待补齐'];
}

function nodeHandle(name, english) {
  const label = `${english ? 'Move ship card' : '移动舰船卡片'} · ${name}`;
  const hint = english ? 'Drag or use the arrow keys' : '拖动或使用方向键移动';
  return `<button type="button" class="fleet-canvas-node-handle" data-fleet-canvas-node-handle aria-label="${escapeHTML(label)}" title="${hint}"><span aria-hidden="true">⠿</span></button>`;
}

function upgradeStep(edge, routeIndex, stepIndex, last, options) {
  const { english, shipName, shipModel, formatCost, edgeType, edgeDates, swapState } = options;
  const name = shipName(edge.to);
  const [tone, status] = availability(edge, english);
  const canSwap = last ? false : swapState(routeIndex, stepIndex);
  const maySwap = canSwap === 'check';
  const pending = canSwap === 'pending';
  const swapLabel = maySwap
    ? (english ? 'Check same-value ships' : '查看同价位型号')
    : (english ? 'Alternatives available' : '有可替换项');
  const model = shipModel(edge.to);
  const discount = Math.round(((model?.msrp ?? 0) - (shipModel(edge.from)?.msrp ?? 0)) * 100) - (edge.value?.cents ?? 0);
  const saving = discount > 0 && edge.value?.variables && Object.keys(edge.value.variables).length === 0
    ? `<span class="fleet-canvas-saving">${english ? 'Save' : '节省'} ${escapeHTML(formatCost({ cents: discount, variables: {} }))}</span>`
    : '';
  return `<li class="fleet-canvas-stage is-${tone}">
    <div class="fleet-canvas-link" aria-hidden="true"><span></span></div>
    <div class="fleet-canvas-node fleet-step-content${last ? ' is-target' : ''}" data-fleet-canvas-node="${stepIndex}">
      <div class="fleet-canvas-node-role">${last ? (english ? 'Target' : '目标舰') : (english ? 'Intermediate ship' : '中间舰')}
        <span class="fleet-canvas-state">${status}</span>
        ${nodeHandle(name, english)}
      </div>
      ${shipPicture(model)}
      <div class="fleet-canvas-node-name">${escapeHTML(name)}</div>
      <div class="fleet-canvas-fee"><span>${escapeHTML(edgeType(edge))}</span><strong>${escapeHTML(formatCost(edge.value))}</strong></div>
      ${saving}
      ${edge.recentSale && edge.limitedTimeOffer && !edge.sale_end_at ? `<small>${english ? 'Limited offer · end time unconfirmed' : '限时销售 · 截止待核'}</small>` : ''}
      <small class="fleet-sale-dates">${edgeDates(edge)}</small>
      ${canSwap ? `<button class="fleet-step-swap fleet-canvas-swap${maySwap ? ' is-unconfirmed' : ''}" type="button" data-fleet-swap-open="${stepIndex}" data-swap-route="${routeIndex}" aria-expanded="false" aria-label="${escapeHTML(`${swapLabel} · ${name}`)}"${pending ? ' hidden' : ''}><span aria-hidden="true">⇄</span> ${swapLabel}</button><div class="fleet-step-swap-panel" hidden></div>` : ''}
    </div>
  </li>`;
}

function shipLane(route, routeIndex, options) {
  const { english, shipName, shipModel, routeLabel, routeMetrics, formatCost } = options;
  const noUpgrades = route.edges.length === 0;
  const originLabel = noUpgrades ? (english ? 'Starting ship and target' : '起点即目标舰') : (english ? 'Starting ship' : '起点舰');
  const baseLabel = route.baseEstimated ? (english ? 'Estimated starting cost' : '起点成本估算') : (english ? 'Starting cost' : '起点累计成本');
  const prefix = route.prefix ?? [];
  return `<section class="fleet-canvas-lane" data-fleet-canvas-lane="${routeIndex}">
    <div class="fleet-canvas-lane-heading"><h4>${escapeHTML(routeLabel(route, routeIndex) ?? shipName(route.targetShip))}</h4>${routeMetrics(route, routeIndex)}</div>
    ${prefix.length ? `<details class="fleet-canvas-prefix"><summary>${english ? 'Applied upgrades included in starting cost' : '已应用前置链（已含于起点成本）'}</summary>
      <ol>${prefix.map(step => `<li>${escapeHTML(shipName(step.from))} → ${escapeHTML(shipName(step.to))} · ${escapeHTML(formatCost(step.cost))}</li>`).join('')}</ol></details>` : ''}
    <ol class="fleet-canvas-path">
      <li class="fleet-canvas-stage is-origin">
        <div class="fleet-canvas-node is-origin${noUpgrades ? ' is-target' : ''}" data-fleet-canvas-node="-1">
          <div class="fleet-canvas-node-role">${originLabel}${nodeHandle(shipName(route.startShip), english)}</div>
          ${shipPicture(shipModel(route.startShip))}
          <div class="fleet-canvas-node-name">${escapeHTML(shipName(route.startShip))}</div>
          <div class="fleet-canvas-fee"><span>${baseLabel}</span><strong>${escapeHTML(formatCost(route.amounts.base))}</strong></div>
          ${route.insurance ? `<small>${english ? 'Insurance' : '保险'} · ${escapeHTML(route.insurance)}</small>` : ''}
        </div>
      </li>
      ${route.edges.map((edge, stepIndex) => upgradeStep(edge, routeIndex, stepIndex, stepIndex === route.edges.length - 1, options)).join('')}
    </ol>
  </section>`;
}

export function renderFleetCanvasLanes(routes, {
  english = false, shipName, shipModel, routeLabel, routeMetrics = () => '', formatCost,
  edgeType, edgeDates = () => '', swapState = () => false,
}) {
  const options = { english, shipName, shipModel, routeLabel, routeMetrics, formatCost, edgeType, edgeDates, swapState };
  return routes.map((route, index) => shipLane(route, index, options)).join('');
}

export function renderFleetWorkspace(contentHtml, { english = false, navigation = '' } = {}) {
  if (!contentHtml) return '';
  const title = english ? 'Upgrade canvas' : '升级画布';
  const jumpLabel = english ? 'Jump to plan' : '定位方案';
  const jumps = Array.isArray(navigation) ? navigation.length > 1
    ? `<label class="fleet-canvas-jump"><span>${jumpLabel}</span><select data-fleet-canvas-jump><option value="">${english ? 'Choose a plan' : '选择方案'}</option>${navigation.map(({ slot, label }) => `<option value="${escapeHTML(slot)}">${escapeHTML(label)}</option>`).join('')}</select></label>` : ''
    : navigation;
  return `<section class="fleet-canvas fleet-canvas--workspace" aria-label="${title}">
    <div class="fleet-canvas-toolbar">
      <div class="fleet-canvas-toolbar-title"><h4>${title}</h4><small>${english ? 'Drag to pan · wheel to zoom · handles move ships' : '拖动平移 · 滚轮缩放 · 拖柄移动舰船'}</small></div>
      <div class="fleet-canvas-tools" role="group" aria-label="${english ? 'Canvas view' : '画布视图'}">
        <button type="button" data-fleet-canvas-action="minus" aria-label="${english ? 'Zoom out' : '缩小画布'}">−</button>
        <output class="fleet-canvas-zoom" aria-live="polite">100%</output>
        <button type="button" data-fleet-canvas-action="plus" aria-label="${english ? 'Zoom in' : '放大画布'}">+</button>
        <button type="button" data-fleet-canvas-action="fit">${english ? 'Fit' : '适应视图'}</button>
        <button type="button" data-fleet-canvas-action="reset">${english ? 'Reset' : '重置'}</button>
      </div>
      ${jumps ? `<div class="fleet-canvas-navigation">${jumps}</div>` : ''}
    </div>
    <div class="fleet-canvas-viewport" data-fleet-canvas-viewport tabindex="0" role="region" aria-label="${english ? 'Scrollable upgrade routes' : '可滚动的升级路线'}">
      <div class="fleet-canvas-board" data-fleet-canvas-board>${contentHtml}</div>
    </div>
  </section>`;
}

export function renderFleetCanvas(routes, options) {
  return renderFleetWorkspace(renderFleetCanvasLanes(routes, options), options);
}

const installed = new WeakSet();
const minimumZoom = 0.25;
const maximumZoom = 2;
const findCanvas = container => container?.matches?.('.fleet-canvas') ? container :
  container?.closest?.('.fleet-canvas') || container?.querySelector?.('.fleet-canvas');
const dragNodeSelector = '[data-fleet-canvas-node]';
const viewportSelector = '[data-fleet-canvas-viewport]';
const planSelector = '[data-fleet-plan-slot]';
const movableSelector = '[data-fleet-canvas-node-handle]';
const keyboardMoves = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] };
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export function fleetCanvasZoomAt(view, zoom, x, y) {
  zoom = clamp(zoom, minimumZoom, maximumZoom);
  return { zoom, left: Math.max(0, (view.left + x) * zoom / view.zoom - x),
    top: Math.max(0, (view.top + y) * zoom / view.zoom - y) };
}
const nodePosition = node => ({ x: Number(node?.dataset.dragX || 0), y: Number(node?.dataset.dragY || 0) });

function nodeKey(node) {
  const card = node.closest(planSelector);
  return JSON.stringify([card?.dataset.fleetPlanKey || card?.dataset.fleetPlanSlot || '',
    node.closest('[data-fleet-canvas-lane]').dataset.fleetCanvasLane, node.dataset.fleetCanvasNode]);
}

function positionTrack(stage, previous, current) {
  const link = stage?.querySelector('.fleet-canvas-link');
  if (!link) return;
  const horizontal = (Number.parseFloat(getComputedStyle(link).flexBasis) || 32) + current.x - previous.x;
  const vertical = current.y - previous.y;
  link.style.setProperty('--fleet-link-x', `${previous.x}px`);
  link.style.setProperty('--fleet-link-y', `${previous.y}px`);
  link.style.setProperty('--fleet-link-length', `${Math.hypot(horizontal, vertical)}px`);
  link.style.setProperty('--fleet-link-angle', `${Math.atan2(vertical, horizontal)}rad`);
}

function moveNode(node, x, y) {
  const stage = node.closest('.fleet-canvas-stage');
  const previous = nodePosition(stage.previousElementSibling?.querySelector(dragNodeSelector));
  const nextStage = stage.nextElementSibling;
  const next = nodePosition(nextStage?.querySelector(dragNodeSelector));
  const position = {
    x: Math.round(clamp(x, stage.previousElementSibling ? Math.max(-28, previous.x - 20) : -7,
      nextStage ? Math.min(28, next.x + 20) : 7)),
    y: Math.round(clamp(y, 0, 140)),
  };
  if (position.x || position.y) {
    node.dataset.dragX = String(position.x);
    node.dataset.dragY = String(position.y);
  } else {
    delete node.dataset.dragX;
    delete node.dataset.dragY;
  }
  node.style.setProperty('--fleet-node-x', `${position.x}px`);
  node.style.setProperty('--fleet-node-y', `${position.y}px`);
  positionTrack(stage, previous, position);
  positionTrack(nextStage, position, next);
  const depth = Math.max(0, ...Array.from(stage.parentElement.querySelectorAll('[data-drag-y]'), item => Number(item.dataset.dragY)));
  stage.parentElement.style.setProperty('--fleet-path-drag-depth', `${depth}px`);
}

export function fleetCanvasView(container) {
  const canvas = findCanvas(container);
  if (!canvas) return null;
  const viewport = canvas.querySelector(viewportSelector);
  const board = canvas.querySelector('[data-fleet-canvas-board]');
  const positions = [...board.querySelectorAll('[data-drag-x]')].map(node => [nodeKey(node), nodePosition(node)]);
  return { zoom: Number(board.dataset.zoom || 1), left: viewport.scrollLeft, top: viewport.scrollTop, positions };
}

export function restoreFleetCanvasView(container, state) {
  const canvas = findCanvas(container);
  if (!canvas || !state) return;
  const viewport = canvas.querySelector(viewportSelector);
  const board = canvas.querySelector('[data-fleet-canvas-board]');
  const zoom = clamp(state.zoom, minimumZoom, maximumZoom);
  board.dataset.zoom = String(zoom);
  board.style.setProperty('--fleet-canvas-zoom', String(zoom));
  canvas.querySelector('.fleet-canvas-zoom').value = `${Math.round(zoom * 100)}%`;
  canvas.querySelector('[data-fleet-canvas-action="minus"]').disabled = zoom <= minimumZoom;
  canvas.querySelector('[data-fleet-canvas-action="plus"]').disabled = zoom >= maximumZoom;
  if (state.positions?.length) {
    const saved = new Map(state.positions);
    const moved = [];
    for (const node of board.querySelectorAll(dragNodeSelector)) {
      const position = saved.get(nodeKey(node));
      if (position) moved.push([node, position]);
    }
    // Neighbors can constrain the horizontal offset while restoring their positions.
    for (let pass = 0; pass < 2; pass++) for (const [node, { x, y }] of moved) moveNode(node, x, y);
  }
  viewport.scrollTo(state.left, state.top);
}

export function focusFleetCanvasPlan(container, card) {
  const canvas = findCanvas(container);
  if (!canvas || !card || !canvas.contains(card)) return;
  const viewport = canvas.querySelector(viewportSelector);
  const top = viewport.scrollTop + card.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 10;
  viewport.scrollTo(0, top);
  const jump = canvas.querySelector('[data-fleet-canvas-jump]');
  if (jump) jump.value = card.dataset.fleetPlanSlot;
}

export function installFleetCanvasControls(container) {
  if (installed.has(container)) return;
  installed.add(container);
  let drag;

  container.addEventListener('wheel', event => {
    const viewport = event.target.closest(viewportSelector);
    if (!viewport || event.target.closest('select,input,textarea,.fleet-step-swap-panel')) return;
    event.preventDefault();
    const canvas = viewport.closest('.fleet-canvas');
    const current = fleetCanvasView(canvas);
    const rect = viewport.getBoundingClientRect();
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1);
    restoreFleetCanvasView(canvas, fleetCanvasZoomAt(current, current.zoom * Math.exp(-delta * 0.0015),
      event.clientX - rect.left, event.clientY - rect.top));
  }, { passive: false });

  container.addEventListener('click', event => {
    const button = event.target.closest('[data-fleet-canvas-action]');
    if (!button) return;
    const canvas = button.closest('.fleet-canvas');
    const board = canvas.querySelector('[data-fleet-canvas-board]');
    const viewport = canvas.querySelector(viewportSelector);
    const current = fleetCanvasView(canvas);
    const action = button.dataset.fleetCanvasAction;
    const fit = action === 'fit';
    const reset = action === 'reset';
    const ratio = fit ? (viewport.clientWidth - 18) / board.offsetWidth : reset ? 1 : current.zoom + (action === 'plus' ? 0.15 : -0.15);
    const zoom = clamp(Math.round(ratio * 100) / 100, minimumZoom, fit ? 1 : maximumZoom);
    if (reset) for (const node of board.querySelectorAll('[data-drag-x]')) moveNode(node, 0, 0);
    restoreFleetCanvasView(canvas, { zoom,
      left: fit || reset ? 0 : current.left * zoom / current.zoom,
      top: fit || reset ? 0 : current.top * zoom / current.zoom,
    });
  });

  container.addEventListener('change', event => {
    if (!event.target.matches('[data-fleet-canvas-jump]') || !event.target.value) return;
    const canvas = event.target.closest('.fleet-canvas');
    const card = [...canvas.querySelectorAll(planSelector)].find(item => item.dataset.fleetPlanSlot === event.target.value);
    focusFleetCanvasPlan(canvas, card);
  });

  container.addEventListener('keydown', event => {
    if (!event.target.matches(movableSelector) || !Object.hasOwn(keyboardMoves, event.key)) return;
    event.preventDefault();
    const node = event.target.closest(dragNodeSelector);
    const current = nodePosition(node);
    const [dx, dy] = keyboardMoves[event.key];
    moveNode(node, current.x + dx, current.y + dy);
  });

  container.addEventListener('pointerdown', event => {
    if (drag || event.button !== 0) return;
    const handle = event.target.closest(movableSelector);
    if (handle) {
      const node = handle.closest(dragNodeSelector);
      const zoom = Number(node.closest('[data-fleet-canvas-board]').dataset.zoom || 1);
      drag = { node, zoom, origin: nodePosition(node), pointerId: event.pointerId, x: event.clientX, y: event.clientY };
      handle.setPointerCapture(event.pointerId);
      node.classList.add('is-dragging');
      return;
    }
    if (event.pointerType === 'touch' || event.target.closest('button,a,summary,select,input,textarea,label,[contenteditable],.fleet-step-swap-panel')) return;
    const viewport = event.target.closest(viewportSelector);
    if (!viewport || (viewport.scrollWidth <= viewport.clientWidth && viewport.scrollHeight <= viewport.clientHeight)) return;
    if (event.target === viewport &&
        (event.offsetX >= viewport.clientWidth || event.offsetY >= viewport.clientHeight)) return;
    event.preventDefault();
    drag = { viewport, pointerId: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop };
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-panning');
  });
  container.addEventListener('pointermove', event => {
    if (drag?.pointerId !== event.pointerId) return;
    if (drag.node) {
      moveNode(drag.node, drag.origin.x + (event.clientX - drag.x) / drag.zoom,
        drag.origin.y + (event.clientY - drag.y) / drag.zoom);
      return;
    }
    drag.viewport.scrollTo(drag.left - (event.clientX - drag.x), drag.top - (event.clientY - drag.y));
  });
  const finishDrag = event => {
    if (drag?.pointerId !== event.pointerId) return;
    drag.viewport?.classList.remove('is-panning');
    drag.node?.classList.remove('is-dragging');
    drag = undefined;
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) container.addEventListener(type, finishDrag);
}

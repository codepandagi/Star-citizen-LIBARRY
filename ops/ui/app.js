const $ = selector => document.querySelector(selector);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));
const array = value => Array.isArray(value) ? value : [];
const stateLabels = {
  queued: ['排队中', 'running'], waiting: ['等待中', 'running'], running: ['运行中', 'running'],
  success: ['已完成', 'positive'], unchanged: ['检查完成，无变化', 'positive'],
  pending: ['待核实', 'warning'], backoff: ['退避中', 'running'],
  partial: ['部分完成', 'warning'], failed: ['失败', 'danger'], paused: ['已暂停', 'quiet'],
  skipped: ['已跳过', 'quiet'], restored: ['已恢复旧数据', 'warning'], cancelled: ['已取消', 'quiet'],
  changed: ['发现变化', 'positive'], deferred: ['待核实', 'warning']
};
const activeRunStates = new Set(['queued', 'waiting', 'running']);
const resultLabel = value => stateLabels[value]?.[0] || '待确认';
const kindLabels = {
  incremental: '增量更新', guard: '增量保底检查', events: '活动与版本检查', health: '健康检查',
  maintenance: '定时维护', pages: '页面巡检', wiki: 'Wiki 构建检查', rsiNews: 'RSI 官方新闻', news: '官方新闻',
  backup: '备份检查', backupStatus: '备份服务核验', retention: '留存检查', restore: '恢复暂存文件',
  officialVersions: '官方版本与 PTU 补丁',
  wikiVersion: 'Wiki 构建核验', wikiMissions: 'Wiki 任务与奖励', commerce: '商城与普通 CCU',
  wbccu: 'WBCCU 每日核验', siteData: '页面与数据覆盖核验',
  creator: '星河灯塔核验', media: '首页轮播核验', weekly: '全站周维护', monthly: '月度内容复盘'
};
const triggerLabels = { scheduled: '定时', manual: '手动', retry: '重试', guard: '保底', recovery: '恢复' };
const coverageLabels = {
  changed: ['已检查，有变化', 'positive'],
  unchanged: ['已检查，无变化', 'positive'],
  partial: ['部分完成', 'warning'],
  failed: ['检查失败', 'danger'],
  not_checked: ['本轮未检查', 'quiet'],
  unsupported: ['尚未支持', 'quiet'],
  pending: ['待核实', 'warning'],
  backoff: ['退避中', 'running'],
  not_applicable: ['不适用', 'quiet']
};
const coverageStatus = status => ({ skipped: 'not_checked', waiting: 'pending' })[status] || status;
const pageCoverageLabels = {
  verified: '已核对页面', data_checked: '页面数据已核对', pending: '待核对页面',
  failed: '页面核验失败', not_checked: '未核对页面', not_applicable: '不适用'
};
const verificationLabels = {
  verified: ['已核实', 'positive'],
  pending: ['证据待补', 'warning'],
  backoff: ['退避中', 'warning'],
  failed: ['核验失败', 'danger'],
  skipped: ['本轮未查', 'quiet']
};
const pages = {
  overview: ['运行总览', '查看运行队列与最新核验结果'],
  runs: ['任务记录', '按北京时间筛选服务器及本机留存记录'],
  coverage: ['更新覆盖', '查看各类数据的检查时间、关联页面和待处理内容'],
  activities: ['活动与版本', '核对官方依据、适用版本和覆盖范围'],
  settings: ['设置与维护', '查看固定计划、配置和本机公网检查']
};
const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23'
});
const formatDate = value => {
  if (!value) return '未记录';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : '未记录';
};
const elapsed = (start, end) => start && end && Date.parse(end) >= Date.parse(start)
  ? Math.round((Date.parse(end) - Date.parse(start)) / 1000) + ' 秒' : null;
const detailValue = value => value === null || value === undefined || value === '' ? '未记录' :
  typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
const statusTag = value => '<span class="tag ' + (stateLabels[value]?.[1] || 'quiet') + '">' + resultLabel(value) + '</span>';
const facts = values => '<dl class="fact-list">' + values.map(([name, value]) => (
  '<div><dt>' + escape(name) + '</dt><dd>' + escape(detailValue(value)) + '</dd></div>'
)).join('') + '</dl>';
const safeLink = (url, label) => {
  try {
    const parsed = new URL(url);
    if (['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password)
      return '<a target="_blank" rel="noopener noreferrer" href="' + escape(parsed.href) + '">' + escape(label || parsed.hostname) + ' ↗</a>';
  } catch {}
  return '';
};
const vm = {
  page: 'overview', summary: null, local: null, config: null, activities: null, coverage: null,
  coverageLoading: false, coverageSyncAt: null, coverageError: '', selectedStep: null,
  filters: {}, cursors: [null], index: 0, next: null, rows: [], run: null, selected: null,
  listGeneration: 0, detailGeneration: 0, logLimit: 25, busy: false,
  pendingRun: null, pendingReconciliation: null, configError: false, loadingLogs: false
};

async function api(route, options = {}) {
  const response = await fetch('/api/' + route, { cache: 'no-store', ...options });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error?.message || (typeof data?.error === 'string' ? data.error : '') ||
      (response.ok ? '本机服务返回了无法读取的数据。' : '本机服务请求未完成（HTTP ' + response.status + '）。'));
    error.code = data?.error?.code;
    throw error;
  }
  return data;
}
const post = (route, value = {}) => api(route, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value)
});

function notify(message, tone = '', id = null) {
  const box = $('#action-result');
  box.hidden = !message;
  box.className = 'notice ' + tone;
  box.querySelector('span').textContent = message;
  $('#action-run').hidden = !id;
  $('#action-run').dataset.runId = id || '';
}

function showRunResult(run) {
  const tone = run.status === 'failed' ? 'danger'
    : ['partial', 'pending', 'backoff', 'restored'].includes(run.status) ? 'warning' : '';
  notify('任务结果 · ' + resultLabel(run.status), tone, run.id);
}

function settleTrackedRun(run) {
  if (!run?.id || !run.status || activeRunStates.has(run.status) || String(run.id) !== String(vm.pendingRun)) return;
  vm.pendingRun = null;
  if ($('#action-run').dataset.runId === String(run.id)) showRunResult(run);
  renderConnection();
}

function applyPage() {
  const key = location.hash.slice(1);
  vm.page = Object.hasOwn(pages, key) ? key : 'overview';
  for (const link of document.querySelectorAll('[data-page]')) {
    if (link.dataset.page === vm.page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const id of Object.keys(pages)) {
    $('#' + id).hidden = id !== vm.page && !(id === 'runs' && vm.page === 'overview');
  }
  $('#page-title').textContent = pages[vm.page][0];
  renderConnection();
  if (vm.page === 'activities' && !vm.activities) void loadActivities();
  if (vm.page === 'coverage') void loadCoverage();
  if (vm.page === 'settings' && !vm.config) void loadConfig();
}

function renderConnection() {
  const local = vm.local;
  const mode = local?.mode || 'unavailable';
  const connected = mode === 'connected';
  const recovery = local?.connection;
  const reconnecting = mode === 'offline' && ['connecting', 'retrying', 'starting', 'checking'].includes(recovery?.state);
  const [label, tone] = ({
    connected: ['远端已连接', 'positive'], offline: ['远端连接中断', 'warning'],
    unconfigured: ['远端未配置', 'quiet'], unavailable: ['本机服务未响应', 'danger']
  })[mode] || ['连接状态未知', 'quiet'];
  const connection = $('#connection-mode');
  connection.textContent = reconnecting ? '正在恢复连接' : label;
  connection.className = 'tag ' + tone;
  $('#connection-time').textContent = '最近同步 ' + formatDate(local?.lastSyncAt);
  const detailOrigin = $('#detail-origin');
  if (detailOrigin) detailOrigin.textContent = (connected ? '远端记录' : '本机历史记录') + ' · ' + vm.run.id;
  const notice = $('#connection-note');
  notice.hidden = connected;
  notice.className = 'notice ' + (mode === 'unavailable' ? 'danger' : 'warning');
  if (!connected) {
    const history = local?.cache?.hasHistory || Number(local?.cache?.runs) > 0;
    notice.textContent = [
      mode === 'offline' ? (reconnecting ? '连接暂时中断，后台正在自动重连。' : '与服务器检测服务连接中断。') : mode === 'unconfigured' ? '尚未配置远端连接。' : '本机服务暂未响应。',
      history ? '以下远端结果来自本机缓存，仅供历史参考。' : '没有本机历史记录。',
      reconnecting && (recovery.nextRetryAt ? '下次重试 ' + formatDate(recovery.nextRetryAt) + '。恢复后自动同步记录。' : '恢复后自动同步记录，无需手动启动连接。'),
      recovery?.state === 'blocked' && recovery.lastError?.message,
      local?.cache?.gap && '部分服务器历史无法补齐。',
      typeof local?.remoteError === 'string' ? local.remoteError : local?.remoteError?.message
    ].filter(Boolean).join(' ');
  }
  const summary = vm.summary;
  $('#page-caption').textContent = vm.page === 'overview'
    ? (connected ? '下次计划运行 ' + formatDate(summary?.nextRunAt) : '远端下次运行时间待确认')
    : pages[vm.page][1];
  const active = summary?.active;
  const currentRun = active?.id || vm.pendingRun;
  const readOnly = !connected || local?.readOnly === true;
  for (const button of document.querySelectorAll('[data-command]')) {
    const action = button.dataset.command;
    const overlaps = currentRun && ['run', 'preview', 'retry', 'restore'].includes(action);
    button.disabled = Boolean(vm.busy || vm.pendingReconciliation || readOnly || overlaps ||
      (action === 'pause' && summary?.paused) || (action === 'resume' && summary && !summary.paused));
  }
  const update = $('[data-command="run"][data-kind="incremental"]');
  update.textContent = currentRun && connected ? '正在更新' : '立即更新';
  $('#sync-button').disabled = vm.busy || mode === 'unconfigured' || Boolean(local?.syncing);
  renderSettings();
  renderProbe();
}

function renderOverview() {
  const summary = vm.summary;
  const historic = vm.local?.mode !== 'connected';
  const suffix = historic && summary ? ' · 上次记录' : '';
  const active = summary?.active;
  const latestPublished = summary?.latestPublished;
  const counts = summary?.outcomes || {};
  const health = summary?.health;
  const activeText = active?.id ? (kindLabels[active.kind] || active.kind || '任务') + ' · ' + resultLabel(active.status) :
    summary && !historic ? '当前无运行任务' : '待确认';
  const stats = [
    ['published', '今日已发布', '轮'],
    ['failed', '今日失败', '步'],
    ['waiting', '今日待核实', '步'],
    ['backoff', '今日退避', '步']
  ];
  $('#overview-stats').innerHTML = stats.map(([key, label, unit]) =>
    '<article class="stat" data-stat="' + key + '"><small>' + escape(label + suffix) + '</small><strong>' +
    (Number.isSafeInteger(counts[key]) ? escape(counts[key] + ' ' + unit) : '暂无统计') + '</strong>' +
    (key === 'published' && Number.isSafeInteger(counts.published) ? '<small class="stat-note" data-latest-published>最近发布 ' +
      escape(formatDate(latestPublished?.finishedAt || latestPublished?.completedAt)) + '</small>' : '') + '</article>').join('');
  const healthText = health?.status ? (health.summary || ({ healthy: '健康', degraded: '部分异常', failed: '异常' })[health.status] || '待核查') : '待确认';
  $('#overview-runtime').innerHTML = '<span>' + escape('远端运行' + suffix) + ' · ' + escape(activeText) + '</span><span>' +
    escape('服务器健康' + suffix) + ' · ' + escape(healthText) + '</span>';
  if (active?.id && !historic && $('#action-result').hidden) notify(resultLabel(active.status) + ' · ' +
    (kindLabels[active.kind] || active.kind || '任务'), '', active.id);
}

function renderProbe() {
  const probe = vm.local?.publicProbe;
  const description = ({ healthy: '本机可以访问公网', unavailable: '本机未能访问公网', unconfigured: '公网检查未配置', pending: '尚未运行本机公网检查' })[probe?.status];
  const detail = [description, probe?.checkedAt && formatDate(probe.checkedAt),
    probe?.statusCode && 'HTTP ' + probe.statusCode,
    Number.isFinite(probe?.durationMs) && probe.durationMs + ' ms'].filter(Boolean).join(' · ');
  $('#overview-probe').textContent = detail || '当前没有本机检查结果。';
  const history = array(vm.local?.publicProbeHistory);
  $('#probe-history').innerHTML = history.length ? '<ul>' + history.slice(0, 8).map(entry =>
    '<li>' + escape(formatDate(entry.checkedAt)) + ' · ' + (entry.status === 'healthy' ? '可以访问' : '检查未通过') +
    (entry.statusCode ? ' · HTTP ' + escape(entry.statusCode) : '') + '</li>').join('') + '</ul>' :
    '<p class="muted">' + escape(detail || '暂无检查记录。') + '</p>';
  const disabled = vm.busy || vm.config?.publicProbeConfigured === false;
  $('#probe-button').disabled = disabled;
  $('#settings-probe').disabled = disabled;
}

function renderSettings() {
  const summary = vm.summary;
  const connected = vm.local?.mode === 'connected';
  $('#schedule-state').textContent = !connected ? '当前排程状态待远端确认。' :
    summary?.paused ? '远端增量排程已暂停。' : summary?.scheduleEnabled === false ? '远端定时执行未启用。' : '远端排程可用。';
  const config = vm.config;
  $('#local-config').innerHTML = config ? facts([
    ['远端接口', config.remoteConfigured ? '已配置' : '未配置'],
    ['本机公网检查', config.publicProbeConfigured ? '已配置' : '未配置'],
    ['本机检查时段', array(config.probeTimesBeijing).join('、') || '未记录']
  ]) : '<p class="muted">' + (vm.configError ? '本机配置暂未取得，可以重新打开设置重试。' : '本机配置正在读取。') + '</p>';
  const cache = vm.local?.cache;
  $('#local-cache-state').textContent = cache
    ? '本机留存 ' + (cache.runs ?? 0) + ' 条运行记录' + (cache.gap ? ' · 历史存在缺口' : '') : '本机缓存状态待确认。';
  const area = $('#source-settings');
  if (area && !area.contains(document.activeElement) && !area.querySelector('form[data-dirty]')) {
    const sources = Object.entries(summary?.sources || {}).filter(([key, value]) =>
      /^[a-zA-Z0-9_-]+$/.test(key) && (typeof value === 'boolean' || typeof value?.enabled === 'boolean'));
    area.innerHTML = sources.length ? '<form><fieldset ' + (!connected || vm.local?.readOnly || vm.busy || vm.pendingReconciliation ? 'disabled' : '') +
      '><legend>来源开关</legend>' + sources.map(([key, source]) =>
        '<label class="check"><input type="checkbox" name="' + escape(key) + '"' +
        ((typeof source === 'boolean' ? source : source.enabled) ? ' checked' : '') + '> ' + escape(kindLabels[key] || source.name || key) + '</label>'
      ).join(' ') + '<button type="submit">保存启停设置</button></fieldset></form>' :
      '<p class="muted">远端未提供可配置的来源开关。</p>';
  } else if (area) {
    const fields = area.querySelector('fieldset');
    if (fields) fields.disabled = !connected || vm.local?.readOnly || vm.busy || Boolean(vm.pendingReconciliation);
  }
}

async function loadConfig() {
  try {
    vm.config = await api('local-config');
    vm.configError = false;
  } catch {
    vm.config = null;
    vm.configError = true;
  }
  renderSettings();
  renderProbe();
}

async function refreshLocalStatus() {
  try {
    vm.local = await api('local-status');
  } catch {
    vm.local = vm.local ? { ...vm.local, mode: 'unavailable' } : null;
  }
}

async function refreshIndicators() {
  const [, summary] = await Promise.allSettled([refreshLocalStatus(), api('summary')]);
  if (summary.status === 'fulfilled') vm.summary = summary.value;
  if (vm.pendingReconciliation && vm.local?.mode === 'connected' && vm.local.lastSyncAt > vm.pendingReconciliation) {
    vm.pendingReconciliation = null;
    notify('已重新读取远端状态，可先在任务记录核对上次操作。', 'warning');
    void loadRuns(false);
  }
  const active = vm.summary?.active;
  if (active?.id && !vm.pendingRun) vm.pendingRun = active.id;
  if (vm.pendingRun && String(vm.pendingRun) !== String(active?.id) && vm.local?.mode === 'connected' && summary.status === 'fulfilled') {
    const pending = vm.pendingRun;
    try {
      const record = await api('runs/' + encodeURIComponent(pending) + '?logLimit=1');
      const run = record.run || record;
      settleTrackedRun(run);
      if (String(vm.selected) === String(pending)) void loadDetail(pending, false);
      void loadRuns(false);
    } catch {
      // Keep the last confirmed state until the next refresh can read the task record.
    }
  }
  renderConnection();
  renderOverview();
  if (vm.page === 'coverage' && vm.local?.lastSyncAt !== vm.coverageSyncAt) void loadCoverage();
}

function filterOptions(id, values) {
  const element = $('#' + id);
  for (const [value, title] of Object.entries(values)) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = Array.isArray(title) ? title[0] : title;
    element.append(option);
  }
}

function resetPages() {
  vm.index = 0;
  vm.cursors = [null];
  vm.next = null;
}

async function loadRuns(indicate = true) {
  const generation = ++vm.listGeneration;
  const params = new URLSearchParams({ ...vm.filters, limit: '12' });
  if (vm.cursors[vm.index]) params.set('cursor', vm.cursors[vm.index]);
  if (indicate) {
    $('#runs-status').hidden = false;
    $('#runs-status').textContent = '正在加载任务记录…';
    $('#run-prev').disabled = true;
    $('#run-next').disabled = true;
  }
  try {
    const data = await api('runs?' + params);
    if (generation !== vm.listGeneration) return;
    vm.rows = array(data.items);
    vm.next = data.nextCursor || null;
    settleTrackedRun(vm.rows.find(run => String(run.id) === String(vm.pendingRun)));
    renderRuns();
    if (!vm.rows.length) $('#runs-status').textContent = vm.local?.cache?.hasHistory || vm.local?.mode === 'connected'
      ? '没有符合条件的任务记录。' : '没有可显示的本机历史记录。';
  } catch (error) {
    if (generation !== vm.listGeneration) return;
    $('#runs-status').hidden = false;
    $('#runs-status').textContent = error.message;
    if (!vm.rows.length) $('#run-table').hidden = true;
  }
}

function outcomeText(outcomes) {
  if (!outcomes) return '';
  return Object.entries({ completed: '完成', failed: '失败', waiting: '待核实', backoff: '退避', skipped: '跳过' })
    .filter(([key]) => Number.isSafeInteger(outcomes[key]) && outcomes[key] > 0)
    .map(([key, label]) => label + ' ' + outcomes[key]).join(' · ');
}

function renderRuns() {
  $('#runs-status').hidden = vm.rows.length > 0;
  $('#run-table').hidden = !vm.rows.length;
  $('#run-pagination').hidden = !(vm.index || vm.next);
  $('#run-prev').disabled = vm.index === 0;
  $('#run-next').disabled = !vm.next;
  $('#run-page-number').textContent = '第 ' + (vm.index + 1) + ' 页';
  $('#export-runs').disabled = !vm.rows.length;
  $('#run-rows').innerHTML = vm.rows.map(row => {
    const outcomes = outcomeText(row.outcomes);
    return '<tr' + (String(row.id) === String(vm.selected) ? ' aria-selected="true"' : '') + '><td>' +
      escape(formatDate(row.plannedAt || row.startedAt)) + '</td><td><button type="button" data-run="' + escape(row.id) +
      '" class="run-link">' + escape(kindLabels[row.kind] || row.kind || row.id) + '</button></td><td>' +
      escape(triggerLabels[row.trigger] || row.trigger || '未记录') + '</td><td>' + statusTag(row.status) +
      (outcomes ? '<small class="run-outcomes">' + escape(outcomes) + '</small>' : '') + '</td></tr>';
  }).join('');
  if (!vm.run) renderLogs();
}

function changeDetails(changes, restoreAvailable = false) {
  return array(changes).map(change => {
    if (typeof change === 'string') return '<li>' + escape(change) + '</li>';
    const source = safeLink(change.sourceUrl || change.url || change.source?.url || change.source, '核验证据');
    const restore = restoreAvailable && change.after === '保留区' && /^ops-[a-zA-Z0-9_-]{1,80}\.tmp$/.test(change.entry)
      ? ' <button type="button" data-command="restore" data-name="' + escape(change.entry) + '">恢复暂存文件</button>' : '';
    return '<li><strong>' + escape([change.entry || change.title || change.entity || change.id, change.field].filter(Boolean).join(' · ') || '记录') + '</strong>' +
      (change.online === true ? ' · 已发布并核对' : '') +
      facts([['修改前', change.before ?? change.oldValue], ['修改后', change.after ?? change.newValue]]) + source + restore + '</li>';
  }).join('');
}

function stepPublication(step, mode) {
  if (mode === 'preview') return '预览';
  if (step.status === 'restored') return '发布核验失败，已恢复旧数据';
  if (step.online === true) return '已发布并核对';
  if (step.staged) return '待发布或复核';
  if (step.metrics?.pageReadback === 'failed') return '页面读回待复核';
  if (step.status === 'unchanged') return step.metrics?.pageReadback === 'verified'
    ? '页面数据已核对，本轮无内容改动' : '本轮无内容改动';
  if (step.status === 'changed' && array(step.changes).length && ['rsiNews', 'incremental'].includes(step.key)) {
    return '待发布或复核';
  }
  return '本步骤无发布记录';
}

function stepState(step) {
  if (step.status !== 'deferred') return step.status;
  const next = Date.parse(step.metrics?.retryAt || step.retryAt || '');
  const recorded = Date.parse(step.finishedAt || step.startedAt || '');
  return next > recorded ? 'backoff' : 'pending';
}

function retryReason(reason) {
  if (reason === 'invalid_next_page') return '上次检查未通过 Wiki 分页校验';
  if (reason === 'fetch failed' || reason === 'upstream_unreachable') return '上次请求未连通 Wiki API';
  if (reason === 'upstream_rate_limited') return '上次请求遇到 Wiki API 限流';
  return reason;
}

function retryTimeText(value) {
  const deadline = Date.parse(value);
  if (!Number.isFinite(deadline)) return null;
  if (deadline <= Date.now()) return '冷却已结束，等待可执行轮次';
  const scheduled = Date.parse(vm.summary?.nextRunAt);
  return scheduled >= deadline
    ? '预计在 ' + formatDate(vm.summary.nextRunAt) + ' 的定时轮次复查'
    : '到期后的定时轮次复查';
}

function verificationDetails(records, expanded = false) {
  const entries = array(records).filter(record => typeof record?.item === 'string' && record.item.trim());
  if (!entries.length) return '';
  return '<details class="verification" data-coverage-details="verification"' + (expanded ? ' open' : '') +
    '><summary>核实路径与结果 · ' + entries.length + ' 项</summary><ul class="verification-list">' +
    entries.map(entry => {
      const [label, tone] = Object.hasOwn(verificationLabels, entry.status)
        ? verificationLabels[entry.status] : verificationLabels.pending;
      const source = safeLink(entry.sourceUrl, entry.sourceName || '查看核验来源') ||
        (entry.sourceName ? escape(entry.sourceName) : '');
      return '<li><div class="verification-heading"><strong>' + escape(entry.item) +
        '</strong><span class="tag ' + tone + '">' + label + '</span></div>' +
        (source || entry.checkedAt ? '<div class="verification-source">' + source +
          (entry.checkedAt ? '<small>' + escape(formatDate(entry.checkedAt)) + '</small>' : '') + '</div>' : '') +
        (entry.method ? '<p>' + escape(entry.method) + '</p>' : '') +
        (entry.detail ? '<p>' + escape(entry.detail) + '</p>' : '') +
        (Array.isArray(entry.sources) && entry.sources.length ? '<p>已比对来源：' + entry.sources.slice(0, 5).map(row =>
          safeLink(row.sourceUrl, row.channel || '官方证据') || '').filter(Boolean).join(' · ') + '</p>' : '') +
        (entry.nextVerification ? '<p><strong>下一步核实：</strong>' + escape(entry.nextVerification) + '</p>' : '') + '</li>';
    }).join('') + '</ul></details>';
}

function renderRunDetail() {
  const run = vm.run;
  const host = $('#run-detail');
  if (!run) return;
  const historic = vm.local?.mode !== 'connected';
  const steps = array(run.steps);
  const publication = run.mode === 'preview' ? '预览' : run.online === true ? '有内容已发布并核对'
    : steps.map(step => stepPublication(step, run.mode)).find(label =>
      ['发布核验失败，已恢复旧数据', '待发布或复核', '页面读回待复核'].includes(label)) || '本轮无发布记录';
  const summary = typeof run.summary === 'string' ? run.summary : run.summary?.message;
  const canCancel = !run.cancelled && activeRunStates.has(run.status);
  const retryableFailure = steps.some(step => ['failed', 'restored'].includes(step.status) &&
    step.retryable !== false && step.key !== 'wbccu' && !(Date.parse(step.metrics?.retryAt ?? step.retryAt) > Date.now()));
  const canRetry = run.status === 'cancelled' || (['failed', 'restored', 'partial'].includes(run.status) &&
    (retryableFailure || !steps.length));
  const actions = [
    canRetry && '<button type="button" data-command="retry" data-id="' + escape(run.id) + '">重试失败部分</button>',
    canCancel && '<button type="button" data-command="cancel" data-id="' + escape(run.id) + '">取消这次运行</button>'
  ].filter(Boolean).join('');
  const outcomes = outcomeText(run.outcomes);
  host.innerHTML = '<div class="panel-header"><h2>' + escape(kindLabels[run.kind] || run.kind || '运行详情') +
    '</h2>' + statusTag(run.status) + '</div>' +
    '<p class="muted" id="detail-origin">' + escape(historic ? '本机历史记录' : '远端记录') + ' · ' + escape(run.id) + '</p>' +
    (summary ? '<p>' + escape(summary) + '</p>' : '') +
    facts([['计划时间', formatDate(run.plannedAt)], ['实际开始', formatDate(run.startedAt)], ['实际结束', formatDate(run.finishedAt)],
      ['耗时', Number.isFinite(run.durationMs) ? run.durationMs + ' ms' : elapsed(run.startedAt, run.finishedAt)],
      ['重试次数', run.retryCount], ['本轮发布', publication], ...(outcomes ? [['步骤结果', outcomes]] : [])]) +
    (actions ? '<div class="buttons">' + actions + '</div>' : '') +
    (steps.length ? '<h3>检查步骤</h3>' + steps.map(step => {
      const canRestore = step.key === 'retention' && run.mode === 'apply' && step.status === 'changed' &&
        (vm.summary?.supportsRestore === true || vm.config?.supportsRestore === true);
      const changed = changeDetails(step.changes, canRestore);
      const state = stepState(step);
      const open = step.key === vm.selectedStep || ['failed', 'partial', 'running', 'pending', 'backoff'].includes(state);
      const retryAt = step.metrics?.retryAt || step.retryAt;
      const failure = array(step.failed).map(item => typeof item === 'string' ? item : detailValue(item)).join('、');
      const source = safeLink(typeof step.source === 'string' ? step.source : step.source?.url, step.source?.name || '查看来源');
      return '<details data-step-key="' + escape(step.key) + '"' + (open ? ' open' : '') +
        '><summary>' + escape(step.label || kindLabels[step.key] || step.key || '步骤') +
        ' · ' + resultLabel(state) + '</summary><p>' + escape(step.summary || '暂无说明。') + '</p>' + source +
        facts([['核对条目', Array.isArray(step.checked) ? step.checked.length : step.checked],
          ...(failure ? [[state === 'failed' ? '失败原因' : '待核实项目', failure]] : []),
          ['页面发布', stepPublication(step, run.mode)],
          ...(retryAt ? [['退避至', formatDate(retryAt)], ['下次核验', retryTimeText(retryAt)]] : []),
          ...(step.metrics?.retryReason ? [['退避原因', retryReason(step.metrics.retryReason)]] : [])]) +
        verificationDetails(step.verification, true) +
        (changed ? '<ul>' + changed + '</ul>' : '') +
        (step.metrics ? '<details><summary>技术信息</summary><pre>' + escape(detailValue(step.metrics)) + '</pre></details>' : '') + '</details>';
    }).join('') : '') + (array(run.changes).length ? '<h3>变更明细</h3><ul>' + changeDetails(run.changes) + '</ul>' : '');
  host.hidden = false;
  renderConnection();
  renderLogs();
}

async function loadDetail(id, indicate = true, stepKey = null) {
  const generation = ++vm.detailGeneration;
  vm.selected = id;
  if (indicate) {
    vm.run = null;
    vm.selectedStep = stepKey;
    vm.logLimit = 25;
    vm.loadingLogs = false;
    const host = $('#run-detail');
    host.hidden = false;
    host.textContent = '正在加载任务详情…';
    renderRuns();
  }
  try {
    const response = await api('runs/' + encodeURIComponent(id) + '?logLimit=25');
    if (generation !== vm.detailGeneration) return;
    const run = response.run || response;
    settleTrackedRun(run);
    const known = array(vm.run?.logs);
    const loaded = array(run.logs);
    if (known.length && loaded.length && known.at(-1).id > loaded.at(-1).id) {
      const logs = new Map([...loaded, ...known].map(entry => [entry.id, entry]));
      vm.run = { ...run, logs: [...logs.values()], nextLogCursor: vm.run.nextLogCursor };
    } else vm.run = run;
    renderRunDetail();
    if (stepKey !== null) {
      const heading = [...$('#run-detail').querySelectorAll('[data-step-key]')]
        .find(step => step.dataset.stepKey === stepKey)?.querySelector('summary');
      (heading || $('#run-detail')).focus();
    }
  } catch (error) {
    if (generation !== vm.detailGeneration) return;
    $('#run-detail').textContent = error.message;
    if (stepKey !== null) $('#run-detail').focus();
  }
}

function renderLogs() {
  const source = vm.run ? array(vm.run.logs) : vm.rows.map(run => ({
    at: run.finishedAt || run.startedAt || run.plannedAt,
    message: (kindLabels[run.kind] || run.kind || '任务') + ' · ' + resultLabel(run.status) +
      (typeof run.summary === 'string' ? ' · ' + run.summary : '')
  }));
  const query = $('#log-query').value.trim().toLowerCase();
  const filtered = source.filter(row => [row.message, row.level, row.at, formatDate(row.at)]
    .some(value => String(value || '').toLowerCase().includes(query)));
  const items = $('#log-items');
  const oldScroll = items.scrollTop;
  const wasAtTail = items.scrollHeight - items.clientHeight - oldScroll < 25;
  const visible = filtered.slice(-vm.logLimit);
  items.innerHTML = visible.map(row => '<li><time>' + escape(formatDate(row.at)) +
    (row.level ? ' · ' + escape(({ info: '信息', warn: '警告', warning: '警告', error: '错误' })[row.level] || row.level) : '') +
    '</time>' + escape(row.message || '') + '</li>').join('');
  if ($('#log-follow').checked && wasAtTail) items.scrollTop = items.scrollHeight;
  else items.scrollTop = oldScroll;
  $('#logs-status').textContent = visible.length
    ? (vm.run ? '选中任务' : '本页任务摘要') + ' · 显示 ' + visible.length + ' / ' + filtered.length
    : (query ? '没有匹配的日志。' : '没有可显示的日志。');
  $('#copy-logs').disabled = !visible.length;
  $('#copy-logs').dataset.export = visible.map(row => formatDate(row.at) + ' · ' + row.message).join('\n');
  const button = $('#more-logs');
  button.hidden = visible.length >= filtered.length && !vm.run?.nextLogCursor;
  button.disabled = vm.loadingLogs;
  button.textContent = vm.loadingLogs ? '正在读取…' : '显示更多';
  if (vm.run?.moreLogsOnServer && !vm.run?.nextLogCursor) {
    $('#logs-status').textContent += ' · 连接远端后可核对其他日志';
  }
}

function renderActivities() {
  const host = $('#activity-content');
  const data = vm.activities || {};
  const eventStatus = {
    pending: '待确认', announced: '已公布', upcoming: '即将开始', active: '进行中',
    ended: '已结束', postponed: '已延期', cancelled: '已取消', testing: '测试中', released: '已发布'
  };
  const list = (title, rows) => '<section><h2>' + title + '</h2><div class="activity-list">' +
    (rows.length ? rows.map(row => {
      const name = row.name || row.title || row.version || row.id;
      const sources = array(row.sources).map(source => safeLink(typeof source === 'string' ? source : source.url, source.name));
      const direct = safeLink(row.sourceUrl || row.source_url || row.url || row.source?.url || row.source, '查看原始来源');
      return '<article class="panel"><h3>' + escape(name) + '</h3><p class="tag quiet">' +
        escape(eventStatus[row.status || row.state] || row.status || row.state || '状态待核实') + '</p>' +
        facts([['开始时间', formatDate(row.startsAt || row.startAt)], ['结束时间', formatDate(row.endsAt || row.endAt)],
          ['销售截止', formatDate(row.saleEndsAt)], ['奖励截止', formatDate(row.rewardEndsAt)],
          ['原始时区', row.sourceTimeZone || row.timeZone || row.timezone],
          ['环境', row.environment || row.channel], ['版本 / 构建', [row.version, row.build].filter(Boolean).join(' · ')],
          ['发布日期', formatDate(row.date)], ['最近核对', formatDate(row.checkedAt)],
          ['下次核对', formatDate(row.nextCheckAt)], ['相关页面', array(row.pages).join('、') || null]]) +
        '<div class="buttons">' + [direct, ...sources].filter(Boolean).join(' ') + '</div>' +
        (row.note || row.reason ? '<p class="muted">' + escape(row.note || row.reason) + '</p>' : '') + '</article>';
    }).join('') : '<p class="muted">暂无已同步记录。</p>') + '</div></section>';
  const coverage = array(data.coverage);
  host.innerHTML = list('活动记录', array(data.events)) + list('版本记录', array(data.versions)) +
    (coverage.length ? '<section class="panel settings-card"><h2>来源与覆盖范围</h2><ul>' + coverage.map(item =>
      '<li>' + escape(typeof item === 'string' ? item :
        [item.page || item.name, item.source, item.status || item.coverage, item.gap || item.reason,
          item.lastSuccessAt && '最近成功 ' + formatDate(item.lastSuccessAt)].filter(Boolean).join(' · ')) + '</li>'
    ).join('') + '</ul></section>' : '');
}

async function loadActivities() {
  $('#activity-content').textContent = '正在读取活动与版本记录…';
  try {
    vm.activities = await api('activities');
    renderActivities();
  } catch (error) {
    $('#activity-content').textContent = error.message;
  }
}

const coveragePageName = page => page.label || page.name || page.path || '页面待确认';
const coveragePageLink = (page, name) => {
  if (typeof page.path !== 'string' || !page.path.startsWith('/')) return '';
  const origin = 'https://scdsa.wiki';
  try {
    const url = new URL(page.path, origin);
    return url.origin === origin ? safeLink(url, name) : '';
  } catch {
    return '';
  }
};
const coverageList = (values, render) => values.length
  ? '<ul class="coverage-list">' + values.map(value => '<li>' + render(value) + '</li>').join('') + '</ul>'
  : '<span class="muted">—</span>';

function renderCoverageFilters(rows) {
  const options = {
    category: rows.map(row => [row.id, row.category]),
    source: rows.flatMap(row => array(row.sources).map(source => [source.name, source.name])),
    result: Object.entries(coverageLabels),
    page: rows.flatMap(row => array(row.pages).map(page => [coveragePageName(page), coveragePageName(page)]))
  };
  for (const [key, entries] of Object.entries(options)) {
    const select = $('#coverage-' + key);
    const selection = select.value;
    select.replaceChildren(select.options[0]);
    filterOptions(select.id, Object.fromEntries(entries.filter(([value, title]) => value && title)));
    if ([...select.options].some(option => option.value === selection)) select.value = selection;
  }
}

function renderCoverage() {
  const rows = array(vm.coverage?.items);
  const filters = Object.fromEntries(new FormData($('#coverage-filters')));
  const shown = rows.filter(row => (
    (!filters.category || row.id === filters.category) &&
    (!filters.source || array(row.sources).some(source => source.name === filters.source)) &&
    (!filters.result || coverageStatus(row.status) === filters.result) &&
    (!filters.page || array(row.pages).some(page => coveragePageName(page) === filters.page))
  ));
  const status = $('#coverage-status');
  const historicNote = vm.coverage?.cached === true || (rows.length && vm.local && vm.local.mode !== 'connected')
    ? '当前显示本机留存记录。' : '';
  const count = shown.length ? '显示 ' + shown.length + ' / ' + rows.length + ' 类' :
    rows.length ? '没有符合筛选条件的类别。' : '暂无更新覆盖记录。';
  status.textContent = vm.coverageLoading && !vm.coverage ? '正在读取更新覆盖…' :
    [vm.coverageError, historicNote, count].filter(Boolean).join(' ');
  $('#coverage-table-region').hidden = !shown.length;
  const host = $('#coverage-rows');
  const expanded = new Set([...host.querySelectorAll('details[data-coverage-details][open]')]
    .map(detail => detail.closest('tr').dataset.coverageId + '/' + detail.dataset.coverageDetails));
  host.innerHTML = shown.map(row => {
    const category = escape(row.category);
    const locations = array(row.dataLocations ?? row.data);
    const sourceList = coverageList(array(row.sources), source => safeLink(source.url, source.name) || escape(source.name));
    const pageList = coverageList(array(row.pages), page => {
      const name = coveragePageName(page);
      const label = pageCoverageLabels[page.status];
      return (coveragePageLink(page, name) || escape(name)) +
        (label ? '<small>' + escape((page.previous ? '上次 · ' : '') + label) + '</small>' : '') +
        (page.checkedAt ? '<small>' + escape(formatDate(page.checkedAt)) + '</small>' : '') +
        (page.detail ? '<small>' + escape(page.detail) + '</small>' : '');
    });
    const pending = coverageList(array(row.pending), escape);
    const [label, tone] = coverageLabels[coverageStatus(row.status)] || coverageLabels.pending;
    const run = row.runId ? '<button class="run-link" type="button" data-coverage-run="' + escape(row.runId) +
      '" data-coverage-step="' + escape(row.stepKey) + '" aria-label="查看' + category + '的任务详情">查看本轮详情</button>' : '';
    return '<tr data-coverage-id="' + escape(row.id) + '"><th scope="row"><strong>' + category + '</strong>' +
      (locations.length ? '<details data-coverage-details="locations"' + (expanded.has(row.id + '/locations') ? ' open' : '') +
        '><summary>数据位置</summary>' +
        coverageList(locations, location => '<code>' + escape(location) + '</code>') + '</details>' : '') + '</th><td>' +
      sourceList + '</td><td>' + pageList + '</td><td>' + escape(row.frequency || '待确认') +
      '</td><td>' + escape(formatDate(row.lastAttemptAt)) + '</td><td>' + escape(formatDate(row.lastSuccessAt)) +
      '</td><td><span class="tag ' + tone + '">' + label + '</span>' +
      (row.detail ? '<p>' + escape(row.detail) + '</p>' : '') +
      (row.status === 'backoff' && row.retryAt ? '<small>退避至 ' + escape(formatDate(row.retryAt)) +
        ' · ' + escape(retryTimeText(row.retryAt)) + '</small>' : '') +
      (row.retryReason ? '<small>' + escape(retryReason(row.retryReason)) + '</small>' : '') +
      '</td><td>' + pending + verificationDetails(row.verification, expanded.has(row.id + '/verification')) +
      run + '</td></tr>';
  }).join('');
}

async function loadCoverage() {
  if (vm.coverageLoading) return;
  vm.coverageLoading = true;
  vm.coverageSyncAt = vm.local?.lastSyncAt;
  if (!vm.coverage) renderCoverage();
  try {
    const result = await api('update-coverage');
    if (!Array.isArray(result.items)) throw new Error('无法读取服务器的更新覆盖记录。');
    vm.coverage = result;
    vm.coverageError = '';
    renderCoverageFilters(result.items);
  } catch (error) {
    vm.coverageError = error.message;
  } finally {
    vm.coverageLoading = false;
    renderCoverage();
  }
}

async function execute(action, kind, id, sources, name) {
  if (vm.busy || vm.pendingReconciliation || vm.local?.mode !== 'connected' || vm.local?.readOnly) return;
  vm.busy = true;
  renderConnection();
  notify('正在向远端提交操作…');
  try {
    const result = await post('action', { action, kind, id, sources, name });
    const run = result.run || result.active;
    if (run?.id && ['run', 'preview', 'retry', 'cancel', 'restore'].includes(action)) {
      vm.pendingRun = activeRunStates.has(run.status) ? run.id : null;
      if (vm.pendingRun) {
        notify((!result.run ? '已有任务正在排队或执行 · ' : action === 'cancel' ? '已登记取消请求 · ' : '任务已登记 · ') + resultLabel(run.status), '', run.id);
      } else showRunResult(run);
      if (vm.page === 'runs' || vm.page === 'overview') void loadDetail(run.id);
    } else {
      const message = ({ pause: '已暂停增量排程。', resume: '已恢复增量排程。', configure: '来源启停设置已保存。', cancel: '已登记取消请求。' })[action];
      if (message) notify(message, 'positive');
      else notify('尚未收到任务记录，正在重新读取远端状态。', 'warning');
    }
    if (action === 'configure') $('#source-settings form')?.removeAttribute('data-dirty');
    await refreshIndicators();
    void loadRuns(false);
  } catch (error) {
    if (error.code === 'ACTION_UNCERTAIN') vm.pendingReconciliation = vm.local?.lastSyncAt || '0';
    notify(error.message, 'warning');
    await refreshIndicators();
  } finally {
    vm.busy = false;
    renderConnection();
  }
}

async function runProbe() {
  if (vm.busy) return;
  vm.busy = true;
  renderConnection();
  notify('本机正在检查公网访问…');
  try {
    const probe = await post('public-probe');
    if (vm.local) vm.local.publicProbe = probe;
    renderProbe();
    notify(probe.status === 'healthy' ? '本机可以访问公网。' :
      probe.status === 'unconfigured' ? '本机公网检查未配置。' : '本机未能访问公网，具体原因待定位。',
      probe.status === 'healthy' ? 'positive' : 'warning');
    await refreshLocalStatus();
  } catch (error) {
    notify(error.message, 'warning');
  } finally {
    vm.busy = false;
    renderConnection();
  }
}

$('#sync-button').onclick = async () => {
  if (vm.busy) return;
  vm.busy = true;
  renderConnection();
  notify('正在同步远端记录…');
  try {
    const result = await post('sync');
    await refreshIndicators();
    if (vm.local?.mode === 'connected' && !vm.pendingReconciliation) notify('远端记录已同步。', 'positive');
    else notify(result?.remoteError?.message || vm.local?.remoteError?.message || '未取得远端新记录，保留本机历史。', 'warning');
    await loadRuns(false);
    if (vm.page === 'activities') void loadActivities();
    if (vm.page === 'coverage') void loadCoverage();
  } catch (error) {
    notify(error.message, 'warning');
    await refreshIndicators();
  } finally {
    vm.busy = false;
    renderConnection();
  }
};

filterOptions('kind-filter', kindLabels);
filterOptions('trigger-filter', triggerLabels);
filterOptions('state-filter', Object.fromEntries(Object.entries(stateLabels).filter(([state]) => !['changed', 'deferred'].includes(state))));
$('#run-filters').onsubmit = event => {
  event.preventDefault();
  const values = [...new FormData(event.currentTarget)].filter(([, value]) => value.trim());
  vm.filters = Object.fromEntries(values);
  resetPages();
  void loadRuns();
};
$('#run-filters').onreset = () => {
  vm.filters = {};
  resetPages();
  void loadRuns();
};
$('#show-issues').onclick = () => {
  $('#state-filter').value = 'failed';
  $('#run-filters').requestSubmit();
};
$('#coverage-filters').onchange = renderCoverage;
$('#coverage-filters').onreset = () => setTimeout(renderCoverage, 0);
$('#coverage-rows').onclick = event => {
  const button = event.target.closest('[data-coverage-run]');
  if (!button) return;
  location.hash = 'runs';
  applyPage();
  void loadDetail(button.dataset.coverageRun, true, button.dataset.coverageStep);
};
$('#run-next').onclick = () => {
  if (!vm.next) return;
  vm.cursors[++vm.index] = vm.next;
  void loadRuns();
};
$('#run-prev').onclick = () => {
  if (!vm.index) return;
  vm.index--;
  void loadRuns();
};
$('#run-rows').onclick = event => {
  const row = event.target.closest('[data-run]');
  if (row) void loadDetail(row.dataset.run);
};
$('#action-run').onclick = event => {
  location.hash = 'runs';
  void loadDetail(event.currentTarget.dataset.runId);
};
$('#log-query').oninput = () => { vm.logLimit = 25; renderLogs(); };
$('#more-logs').onclick = async () => {
  vm.logLimit += 25;
  const run = vm.run;
  if (!run?.nextLogCursor || vm.loadingLogs) {
    renderLogs();
    return;
  }
  vm.loadingLogs = true;
  renderLogs();
  try {
    const id = encodeURIComponent(run.id);
    const cursor = encodeURIComponent(run.nextLogCursor);
    const result = await api('runs/' + id + '?afterLog=' + cursor + '&logLimit=25');
    if (String(vm.selected) !== String(run.id)) return;
    const current = vm.run ?? run;
    const logs = new Map([...array(current.logs), ...array(result.logs)].map(entry => [entry.id, entry]));
    vm.run = { ...current, logs: [...logs.values()], nextLogCursor: result.nextLogCursor, moreLogsOnServer: result.moreLogsOnServer };
  } catch (error) {
    notify(error.message, 'warning');
  } finally {
    vm.loadingLogs = false;
    renderLogs();
  }
};
$('#all-logs').onclick = () => {
  vm.detailGeneration++;
  vm.selected = null;
  vm.run = null;
  $('#run-detail').hidden = true;
  renderRuns();
};
$('#copy-logs').onclick = async event => {
  try {
    await navigator.clipboard.writeText(event.currentTarget.dataset.export);
    notify('可见日志已复制。', 'positive');
  } catch {
    notify('当前浏览器无法访问剪贴板，可选中日志手动复制。', 'warning');
  }
};
$('#export-runs').onclick = () => {
  const blob = new Blob([JSON.stringify(vm.rows, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'dsa-runs-page-' + (vm.index + 1) + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('#probe-button').onclick = $('#settings-probe').onclick = runProbe;
document.addEventListener('click', event => {
  const button = event.target.closest('[data-command]');
  if (button && !button.disabled) void execute(button.dataset.command, button.dataset.kind, button.dataset.id, undefined, button.dataset.name);
});
document.addEventListener('input', event => {
  const form = event.target.closest('#source-settings form');
  if (form) form.setAttribute('data-dirty', '');
});
document.addEventListener('submit', event => {
  const form = event.target.closest('#source-settings form');
  if (!form) return;
  event.preventDefault();
  const sources = Object.fromEntries([...form.querySelectorAll('input[type="checkbox"]')].map(input => [input.name, input.checked]));
  void execute('configure', undefined, undefined, sources);
});
window.addEventListener('hashchange', applyPage);
applyPage();
void refreshIndicators().then(() => loadRuns());
setInterval(() => {
  if (document.hidden || vm.busy) return;
  void refreshIndicators();
  if (vm.selected && vm.run && activeRunStates.has(vm.run.status)) void loadDetail(vm.selected, false);
}, 15000);


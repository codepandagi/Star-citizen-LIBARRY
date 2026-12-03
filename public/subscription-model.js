// Public calculation only. Calendar dates are displayed and simulated in
// Asia/Shanghai; date-only announcements remain intervals, never invented times.
export const DAY = 86_400_000;
const OFFSET = 8 * 3_600_000;
const pad = (n) => String(n).padStart(2, '0');
export function dateParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) throw new Error('日期须为 YYYY-MM-DD');
  const [year, month, day] = match.slice(1).map(Number);
  const d = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 2200 || d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) throw new Error('日期无效');
  return { year, month, day };
}
export const dateStart = (date) => { dateParts(date); return Date.parse(`${date}T00:00:00+08:00`); };
export const localDate = (ms) => new Date(ms + OFFSET).toISOString().slice(0, 10);
export const localTime = (ms) => new Date(ms + OFFSET).toISOString().slice(11, 16);
export const shortDate = (date) => date.slice(5).replace('-', '/');
export function instant(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) throw new Error('时间须包含 Z 或时区偏移');
  dateParts(value.slice(0, 10));
  const ms = Date.parse(value);
  if (!Number.isFinite(ms) || Number(value.slice(11, 13)) > 23 || Number(value.slice(14, 16)) > 59) throw new Error('时间无效');
  return ms;
}
export function shiftMonth(month, offset) {
  dateParts(`${month}-01`);
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + offset, 1)).toISOString().slice(0, 7);
}
export function addCalendarMonth(ms) {
  const d = new Date(ms + OFFSET);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 2, 0)).getUTCDate();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, Math.min(d.getUTCDate(), last), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()) - OFFSET;
}
function firstTuesday(month) {
  const { year, month: m } = dateParts(`${month}-01`);
  const weekday = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();
  return 1 + (2 - weekday + 7) % 7;
}
function validateNode(node, kind) {
  if (!node || !['confirmed', 'estimated'].includes(node.status)) throw new Error(`${kind} 缺少确认状态`);
  if (node.precision === 'date') { dateParts(node.date); if (node.at != null) throw new Error('日期精度不能补造时刻'); }
  else if (node.precision === 'instant') instant(node.at);
  else throw new Error(`${kind} 精度无效`);
  if (node.status === 'confirmed' && !node.sourceUrl?.startsWith('https://robertsspaceindustries.com/')) throw new Error('确认节点需要官方来源');
}
export function validateCatalog(catalog) {
  if (catalog?.schemaVersion !== 1 || !Array.isArray(catalog.periods)) throw new Error('订阅资料格式无效');
  if (catalog.checkedOn) dateParts(catalog.checkedOn);
  const months = new Set();
  for (const p of catalog.periods) {
    dateParts(`${p.month}-01`);
    if (months.has(p.month)) throw new Error('订阅月份重复');
    months.add(p.month);
    if (p.opens) validateNode(p.opens, '开放');
    if (p.cutoff) validateNode(p.cutoff, '截止');
    if (p.announcedOn) dateParts(p.announcedOn);
    if (p.checkedOn) dateParts(p.checkedOn);
    for (const tier of ['centurion', 'imperator']) for (const gift of p.gifts?.[tier] ?? []) {
      if (!gift.name || !gift.imageKey || !gift.sourceUrl?.startsWith('https://robertsspaceindustries.com/') || !gift.imageUrl?.startsWith('https://robertsspaceindustries.com/')) throw new Error('礼物需要名称与官方来源');
    }
  }
  return catalog;
}
export function resolvePeriod(month, catalog) {
  dateParts(`${month}-01`);
  const first = firstTuesday(month), record = catalog.periods.find((p) => p.month === month);
  const opens = record?.opens ?? { date: `${month}-${pad(first)}`, precision: 'date', status: 'estimated', basis: '近期规律：当月第一个周二，具体开放时刻未知' };
  const cutoff = record?.cutoff ?? { at: `${month}-${pad(first + 7)}T20:00:00Z`, precision: 'instant', status: 'estimated', basis: '近期规律：当月第二个周二 20:00 UTC' };
  return { month, opens, cutoff, announcedOn: record?.announcedOn ?? null, gifts: record?.gifts ?? {}, checkedOn: record?.checkedOn ?? catalog.checkedOn ?? null };
}
export function nodeBounds(node) {
  if (node.precision === 'instant') { const t = instant(node.at); return { min: t, max: t }; }
  const start = dateStart(node.date);
  return { min: start, max: start + DAY };
}
function nodeDate(node) { return node.precision === 'date' ? node.date : localDate(instant(node.at)); }
export function evaluateSubscription(start, end, current, next) {
  if (end <= start) return { eligibility: 'ineligible', reasonCode: 'invalidExpiry', reason: '到期时间不晚于开通时间' };
  const cutoff = nodeBounds(current.cutoff), open = nodeBounds(next.opens);
  // Strict deadline: S == cutoff is excluded.
  if (start >= cutoff.max) return { eligibility: 'ineligible', reasonCode: 'pastCutoff', reason: '已错过本期资格截止' };
  const uncertainCutoff = current.cutoff.precision === 'date' && start >= cutoff.min;
  if (next.opens.precision === 'instant') {
    if (start > open.min) return { eligibility: 'ineligible', reasonCode: 'afterNextOpen', reason: '开通晚于下期开放' };
    if (end <= open.min) return { eligibility: 'ineligible', reasonCode: 'beforeNextOpen', reason: '订阅未覆盖下期开放' };
  } else {
    if (start >= open.max || end < open.min) return { eligibility: 'ineligible', reasonCode: 'outsideNextOpenDay', reason: '订阅未覆盖下期开放日' };
    if (localDate(end) === next.opens.date || start > open.min || end < open.max) return { eligibility: 'critical', reasonCode: 'checkNextOpen', reason: '临界，需核对下期开放时刻及账户到期时间' };
  }
  if (uncertainCutoff) return { eligibility: 'critical', reasonCode: 'checkCutoff', reason: '临界，需核对本期截止时刻' };
  return { eligibility: 'eligible', reasonCode: 'coversNextOpen', reason: '有效期覆盖下期资格开放' };
}
function daySegments(date, current, next, actualEnd) {
  const start = dateStart(date), end = start + DAY;
  const cutoff = nodeBounds(current.cutoff), open = nodeBounds(next.opens);
  const points = new Set([start, end]);
  const delta = addCalendarMonth(start) - start;
  // Within a Shanghai calendar day, month addition preserves wall-clock time.
  // Split at every strict/inclusive boundary; do not infer a whole day from noon.
  for (const point of [cutoff.min, cutoff.max, open.min, open.max, ...(actualEnd === null ? [open.min - delta, open.max - delta] : [actualEnd])]) {
    for (const p of [point, point + 1]) if (p > start && p < end) points.add(p);
  }
  const sorted = [...points].sort((a, b) => a - b), segments = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const from = sorted[i], to = sorted[i + 1];
    const result = evaluateSubscription(from, actualEnd ?? addCalendarMonth(from), current, next);
    const last = segments.at(-1);
    if (last?.eligibility === result.eligibility && last.reason === result.reason) last.to = to;
    else segments.push({ from, to, ...result });
  }
  return segments;
}
function viewNode(node) {
  const date = nodeDate(node);
  return { ...node, date, time: node.precision === 'instant' ? localTime(instant(node.at)) : null, label: `${shortDate(date)}${node.precision === 'instant' ? ` ${localTime(instant(node.at))}` : ''}`, statusLabel: node.status === 'confirmed' ? '已确认' : '预计' };
}
function giftsFor(period, tier, now) {
  const open = nodeBounds(period.opens), cutoff = nodeBounds(period.cutoff);
  const state = now >= cutoff.max ? 'closed' : now < open.min ? 'upcoming' : period.opens.precision === 'date' && now < open.max ? 'opening' : 'open';
  return { month: period.month, items: period.gifts[tier] ?? [], known: Boolean(period.gifts[tier]?.length), state,
    stateLabel: { closed: '已截止', upcoming: '未开放', opening: '开放日 · 时刻待确认', open: '资格已开放' }[state] };
}
export function calculateSubscriptionPlan(catalog, options = {}, clock = Date.now()) {
  validateCatalog(catalog);
  const now = options.asOf ? (/^\d{4}-\d{2}-\d{2}$/.test(options.asOf) ? dateStart(options.asOf) + DAY / 2 : instant(options.asOf)) : clock;
  const today = localDate(now), month = options.month || today.slice(0, 7), tier = options.tier || 'imperator';
  dateParts(`${month}-01`);
  if (!['centurion', 'imperator'].includes(tier)) throw new Error('会员档位无效');
  if (options.startDate && options.startAt) throw new Error('开通日期与时刻不能同时指定');
  if (options.startDate && !options.startDate.startsWith(`${month}-`) || options.startAt && localDate(instant(options.startAt)).slice(0, 7) !== month) throw new Error('开通时间必须属于所选月份');
  const current = resolvePeriod(month, catalog), next = resolvePeriod(shiftMonth(month, 1), catalog);
  const actualEnd = options.expiresAt ? instant(options.expiresAt) : null;
  const lastDay = new Date(dateStart(`${shiftMonth(month, 1)}-01`) - 1 + OFFSET).getUTCDate();
  const afterAnnouncement = [nodeDate(current.opens), current.announcedOn].filter(Boolean).sort().at(-1);
  const days = [], windows = [];
  for (let n = 1; n <= lastDay; n++) {
    const date = `${month}-${pad(n)}`, segments = daySegments(date, current, next, actualEnd);
    const full = segments.every((s) => s.eligibility === 'eligible');
    const partial = !full && segments.some((s) => s.eligibility === 'eligible');
    const critical = segments.some((s) => s.eligibility === 'critical');
    const recommended = full && date > afterAnnouncement;
    const day = { date, day: n, recommended, eligibility: full ? 'eligible' : partial ? 'partial' : critical ? 'critical' : 'ineligible', reason: segments[0].reason,
      intervals: segments.filter((s) => s.eligibility !== 'ineligible').map((s) => ({ ...s, from: new Date(s.from).toISOString(), toExclusive: new Date(s.to).toISOString(), to: undefined, label: `${localTime(s.from)}—${s.to === dateStart(date) + DAY ? '24:00' : localTime(s.to)}（结束时刻不含）` })) };
    days.push(day);
    if (recommended) {
      const window = windows.at(-1);
      if (window && dateStart(date) - dateStart(window.to) === DAY) window.to = date;
      else windows.push({ from: date, to: date });
    }
  }
  const exampleDate = options.startDate ?? (month === today.slice(0, 7) ? today : windows[0]?.from ?? `${month}-01`);
  // The visual strip includes an adjacent partial cutoff day. The suggested
  // whole-day window remains separate, so a connected strip never promises
  // that the entire cutoff day qualifies.
  const ranges = windows.map((window) => {
    const adjacent = days.find((day) => dateStart(day.date) === dateStart(window.to) + DAY);
    const partialCutoff = adjacent?.date === nodeDate(current.cutoff)
      && adjacent.eligibility === 'partial'
      && adjacent.intervals.some((interval) => interval.eligibility === 'eligible' && instant(interval.from) === dateStart(adjacent.date));
    return { from: window.from, to: partialCutoff ? adjacent.date : window.to, partialEnd: partialCutoff ? adjacent.date : null };
  });
  const start = options.startAt ? instant(options.startAt) : dateStart(exampleDate) + DAY / 2;
  const end = actualEnd ?? addCalendarMonth(start);
  const result = evaluateSubscription(start, end, current, next);
  const windowState = windows.length === 0 ? 'none' : today < windows[0].from ? 'upcoming' : today > windows.at(-1).to ? 'ended' : windows.some((w) => today >= w.from && today <= w.to) ? 'active' : 'between';
  const windowLabel = windows.map((w) => `${shortDate(w.from)}—${shortDate(w.to)}`).join('、') || '暂无稳妥窗口';
  const timeline = [
    { id: 'start', date: localDate(start), at: new Date(start).toISOString(), label: shortDate(localDate(start)), title: '订阅生效', detail: `${localTime(start)} 北京时间`, state: 'active' },
    { id: 'next', date: nodeDate(next.opens), at: next.opens.precision === 'instant' ? next.opens.at : null, label: shortDate(nodeDate(next.opens)), title: `下期${next.opens.status === 'estimated' ? '预计' : ''}开放`, detail: next.opens.precision === 'date' ? '资格开放日 · 时刻待核对' : `${localTime(instant(next.opens.at))} 北京时间`, state: next.opens.status === 'estimated' ? 'pending' : 'default' },
    { id: 'end', date: localDate(end), at: new Date(end).toISOString(), label: shortDate(localDate(end)), title: actualEnd ? '订阅实际到期' : '示例到期', detail: `${localTime(end)} · ${actualEnd ? '使用输入的订阅到期时间' : '按一个日历月估算'}`, state: 'default' },
  ].sort((a, b) => a.date.localeCompare(b.date) || (a.at && b.at ? instant(a.at) - instant(b.at) : 0));
  return { schemaVersion: 1, timezone: 'Asia/Shanghai', month, monthLabel: `${month.slice(0, 4)}年${Number(month.slice(5))}月`, previousMonth: shiftMonth(month, -1), nextMonth: next.month, tier,
    asOf: new Date(now).toISOString(), today, todayLabel: shortDate(today), simulated: Boolean(options.asOf), checkedOn: current.checkedOn,
    current: { month, opens: viewNode(current.opens), cutoff: viewNode(current.cutoff) }, next: { month: next.month, opens: viewNode(next.opens), cutoff: viewNode(next.cutoff) },
    gifts: { current: giftsFor(current, tier, now), next: giftsFor(next, tier, now) },
    recommendation: { windows, label: windowLabel, state: windowState, stateLabel: { none: '暂无稳妥窗口', upcoming: '窗口未到', active: '窗口内', ended: '本月窗口已结束', between: '等待下一段窗口' }[windowState], confidence: 'estimated', monthsLabel: `${Number(month.slice(5))}月 + ${Number(next.month.slice(5))}月`, basis: '本期公布后，全天满足两期资格条件的保守窗口' },
    calendar: { days, ranges }, boundaries: days.filter((d) => d.eligibility === 'partial' || d.eligibility === 'critical'),
    example: { startAt: new Date(start).toISOString(), expiresAt: new Date(end).toISOString(), startDate: localDate(start), startLabel: shortDate(localDate(start)), expiryBasis: actualEnd ? 'account' : 'calendar-month', ...result, timeline },
    notes: ['判断依据为资格开放时间，无需等礼物实际入库。', '到期时间优先以账户为准；模拟按一个日历月，月末落在目标月最后一天。', '仅日期的开放公告按北京时间日历日保留不确定区间，同日到期标为临界。'],
  };
}

import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join } from 'node:path';
import { createRsiCatalog } from './rsi-catalog.mjs';
import { createOfficialEventContent } from './rsi-event-content.mjs';
import { createWbccuVerification } from './wbccu-verification.mjs';

const directory = 'https://robertsspaceindustries.com/en/pledge/ships';
const endpoint = 'https://robertsspaceindustries.com/graphql';
const upgradeStore = 'https://robertsspaceindustries.com/pledge/ship-upgrades';
const upgradeRules = 'https://support.robertsspaceindustries.com/hc/en-us/articles/115010056848-Ship-Upgrades-CCUs';
const warbondRules = 'https://support.robertsspaceindustries.com/hc/en-us/articles/360043504053-What-is-a-Warbond-Pledge';
const officialNews = 'https://robertsspaceindustries.com/en/comm-link';
const newsHref = /^https:\/\/robertsspaceindustries\.com\/en\/comm-link\/(?:transmission|engineering|spectrum-dispatch)\/(\d+)-[\w-]+$/;
const prospectorsDay = Date.parse('2026-11-19T00:00:00+08:00');
const hour = 60 * 60_000;
const maxBytes = 2 * 1024 * 1024;
const beijing = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23',
});
const beijingDay = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short' });
const timestamp = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
const stamp = value => Number.isFinite(value) ? new Date(value).toISOString() : null;
const integer = value => Number.isSafeInteger(value) && value >= 0;
const count = value => integer(value) ? value : null;
const numberOf = value => Array.isArray(value) ? value.length : null;

async function snapshot(root, file) {
  try {
    const path = join(root, file);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.size > maxBytes) return { state: 'invalid' };
    const data = await readFile(path);
    if (data.length > maxBytes) return { state: 'invalid' };
    return {
      state: 'read', data: JSON.parse(data.toString('utf8').replace(/^\uFEFF/, '')),
      sha256: createHash('sha256').update(data).digest('hex'),
    };
  } catch (error) {
    return { state: error.code === 'ENOENT' ? 'missing' : 'invalid' };
  }
}

function prospector(rows) {
  if (!Array.isArray(rows)) return null;
  const matching = rows.filter(row => String(row?.id) === '109');
  return matching.length === 1 && matching[0].name === 'Prospector' ? matching[0] : null;
}

function priceSnapshots(history, now) {
  if (history.data?.currency !== 'USD' || !Array.isArray(history.data.snapshots)) return [];
  return history.data.snapshots.filter(row => row?.source_url === directory && timestamp(row.checked_at) <= now)
    .sort((a, b) => timestamp(b.checked_at) - timestamp(a.checked_at));
}

export function runtimeDirectoryEvidence(raw, now, maxAge) {
  const value = raw?.data, at = timestamp(value?.checked_at);
  if (raw?.state !== 'read' || value?.source_url !== directory || value.endpoint !== endpoint || value.query_name !== 'GetShipList'
    || !Number.isFinite(at) || at > now || now - at > maxAge || !Array.isArray(value.ships) || !value.ships.length
    || value.ships.some(row => !/^\d+$/.test(String(row?.id)) || typeof row.name !== 'string' || !row.name.trim()
      || row.msrp !== null && (!integer(row.msrp) || row.msrp < 0) || typeof row.purchasable !== 'boolean')
    || new Set(value.ships.map(row => String(row.id))).size !== value.ships.length) return null;
  return { ...raw, data: { currency: 'USD', snapshots: [{ source_url: directory, checked_at: value.checked_at,
    ships: value.ships.map(row => ({ id: String(row.id), name: row.name, msrp: row.msrp === null ? null : row.msrp / 100,
      purchasable: row.purchasable, productionStatus: row.productionStatus ?? null })) }] }, raw: value };
}

async function checkPrice(root, history, rows, now, maxAge, runtime) {
  const metrics = {
    history: history.state, historySha256: history.sha256 ?? null, catalogSource: directory,
    officialOperation: 'GetShipList', targetId: '109', priorCents: 15500, announcedCents: 17500,
    announcedDateBeijing: '2026-11-19', exactSwitchTime: null,
  };
  if (!rows.length) {
    return { waiting: true, details: '缺少可校验的官方 USD 价格历史', metrics };
  }
  const latest = rows[0];
  const model = prospector(latest?.ships);
  const checked = timestamp(latest?.checked_at);
  const cents = model?.msrp * 100;
  if (!integer(cents) || cents <= 0) {
    return { waiting: true, details: '官方价格历史缺少可唯一匹配的勘探者 ID 109', metrics };
  }
  Object.assign(metrics, { checkedAt: stamp(checked), catalogCents: cents, stale: now - checked > maxAge });
  const catalogAsOf = beijing.format(checked);
  if (now < prospectorsDay && cents === 15500) {
    metrics.state = 'before_announced_day';
    return { waiting: metrics.stale, details: '勘探者目录价 $155（' + catalogAsOf + '）；11 月 19 日另核官方生效证据', metrics };
  }
  if (cents === 17500) {
    const iso = stamp(checked);
    const day = iso.slice(0, 10);
    const names = [day + '.json', iso.replaceAll(':', '-') + '.json'];
    const raw = await Promise.all(names.map(name => snapshot(root, 'sources/official-price-history/' + name)));
    const exact = [runtime && { ...runtime, data: runtime.raw }, ...raw].filter(Boolean).find(item => item.data?.source_url === directory && item.data.endpoint === endpoint &&
      timestamp(item.data.checked_at) === checked && prospector(item.data.ships)?.msrp === 17500);
    if (exact && checked >= prospectorsDay) {
      Object.assign(metrics, { state: 'verified', rawSnapshotSha256: exact.sha256 });
      return { waiting: metrics.stale, details: '已在原始官方记录核对勘探者 $175（' + catalogAsOf + '）', metrics };
    }
    metrics.state = 'awaiting_raw_evidence';
    return { waiting: true, details: '目录历史出现 $175，尚缺时点与型号一致的原始官方 17500 美分记录', metrics };
  }
  metrics.state = cents === 15500 ? 'awaiting_17500' : 'unexpected_price';
  return { waiting: true, details: '勘探者目录记录 $' + (cents / 100) + '（' + catalogAsOf + '），$175 生效仍待核验', metrics };
}

function checkWbHistory(report, state, now) {
  const record = report.data;
  const completed = timestamp(record?.completed_at);
  const cadence = integer(record?.cadence_ms) && record.cadence_ms > 0 ? record.cadence_ms : null;
  const completedValid = Number.isFinite(completed) && completed <= now;
  const nextFromReport = completedValid && cadence ? completed + cadence : NaN;
  const nextRecorded = state.data?.next_due_at;
  const sameRun = timestamp(state.data?.last_completed_at) === completed;
  const next = sameRun && integer(nextRecorded) && nextRecorded >= completed ? nextRecorded : nextFromReport;
  const status = typeof record?.status === 'string' && /^[a-z_]{1,64}$/.test(record.status) ? record.status : null;
  const sourceNames = new Set(['rsi-commlink', 'test-defencecon-2956']);
  const sources = Array.isArray(record?.sources) ? record.sources.filter(item => sourceNames.has(item?.id)).map(item => ({
    id: item.id,
    status: typeof item.status === 'string' && /^[a-z_]{1,64}$/.test(item.status) ? item.status : 'unknown',
    retryAt: stamp(timestamp(item.retry_at)), exactPairs: count(item.exact_pairs),
  })) : [];
  const stale = !(completedValid && Number.isFinite(next) && now <= next);
  const pending = numberOf(record?.pending);
  const metrics = {
    report: report.state, reportSha256: report.sha256 ?? null, state: state.state, stateSha256: state.sha256 ?? null,
    status, completedAt: completedValid ? stamp(completed) : null, nextDueAt: stamp(next), stale,
    pending, discoveredArticles: numberOf(record?.discoveries), requests: count(record?.requests),
    added: count(record?.added), exactPairs: sources.some(row => row.exactPairs !== null)
      ? sources.reduce((sum, row) => sum + (row.exactPairs ?? 0), 0) : null, sources,
  };
  if (!completedValid) return { waiting: true, details: '历史 WB 采集缺少已完成的本地记录', metrics };
  if (status !== 'complete') return { waiting: true, details: '历史 WB 本地记录显示采集尚未完整结束', metrics };
  const prefix = '旧脚本最近完成历史 WB 核查 ' + beijing.format(completed);
  if (stale) return { waiting: true, details: prefix + '，记录已过旧', metrics };
  if (pending > 0) return { waiting: true, details: prefix + '，仍有 ' + pending + ' 条待核线索', metrics };
  const cooling = sources.find(row => timestamp(row.retryAt) > now);
  const added = Number.isSafeInteger(metrics.added) ? '，入库 ' + metrics.added + ' 条历史报价' : '';
  return { waiting: false, details: prefix + added + (cooling ? '；已有来源处于退避' : ''), metrics };
}

function absolutePath(value) {
  return typeof value === 'string' && isAbsolute(value);
}

function projectPathPending(source) {
  return { status: 'pending', retryable: false, source, summary: '尚未配置可读取的本地项目绝对路径。', online: false };
}

function currentOfficialOffers(evidence, type, now, maxAge) {
  const offers = Array.isArray(evidence.data?.officialOffers) ? evidence.data.officialOffers : [];
  const accepted = new Map();
  for (const offer of offers) {
    if (offer?.kind !== 'official' || offer.type !== type || offer.isUpgrade !== true || offer.verification !== 'verified') continue;
    const checked = timestamp(offer.checked_at ?? offer.status_checked_at);
    const start = offer.sale_start_at == null ? null : timestamp(offer.sale_start_at);
    const end = offer.sale_end_at == null ? null : timestamp(offer.sale_end_at);
    const from = String(offer.from);
    const to = String(offer.to);
    const source = officialLink(offer.source_url ?? offer.evidence_url);
    if (!source || !/^\d+$/.test(from) || !/^\d+$/.test(to) || from === to ||
      !Number.isFinite(offer.price) || offer.price <= 0 || Math.abs(offer.price * 100 - Math.round(offer.price * 100)) > 0.0001 ||
      offer.currency !== 'USD' || typeof offer.taxIncluded !== 'boolean' ||
      !Number.isFinite(checked) || checked > now || now - checked > maxAge ||
      (start !== null && !(start <= now)) || (end !== null && !(end > now)) ||
      typeof offer.availableNow !== 'boolean' || offer.eligibilityConfirmed !== true ||
      typeof offer.conditions !== 'string' || !offer.conditions.trim()) continue;
    const sku = String(offer.sku ?? '');
    if (sku && !/^[\w.-]{1,80}$/.test(sku)) continue;
    const key = [from, to, sku].join('|');
    const record = {
      from, to, sku: sku || null, checkedAt: stamp(checked), source, priceCents: Math.round(offer.price * 100),
      currency: 'USD', taxIncluded: offer.taxIncluded, availability: offer.availableNow ? 'available' : 'unavailable',
      conditions: offer.conditions.slice(0, 400), saleStartAt: offer.sale_start_at ?? null, saleEndAt: offer.sale_end_at ?? null,
    };
    const previous = accepted.get(key);
    if (previous?.checked > checked) continue;
    if (previous?.checked === checked) {
      const { source: previousSource, ...previousFields } = previous.record;
      const { source: currentSource, ...currentFields } = record;
      if (JSON.stringify(previousFields) !== JSON.stringify(currentFields)) previous.conflict = true;
      continue;
    }
    accepted.set(key, { checked, record, conflict: false });
  }
  const observations = [...accepted.values()].sort((a, b) => b.checked - a.checked);
  const records = observations.filter(row => !row.conflict);
  return {
    checkedAt: stamp(records[0]?.checked), count: records.length,
    offers: records.slice(0, 20).map(row => row.record),
    conflicts: observations.filter(row => row.conflict).map(row => [row.record.from, row.record.to].join('→')).slice(0, 20),
  };
}

function officialLink(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      ['robertsspaceindustries.com', 'support.robertsspaceindustries.com'].includes(url.hostname) ? url.href : null;
  } catch { return null; }
}

function cashDirectory(rows, now, maxAge) {
  const examined = timestamp(rows[0]?.checked_at);
  const ships = Array.isArray(rows[0]?.ships) ? rows[0].ships : [];
  return {
    source: directory, checkedAt: stamp(examined), stale: !Number.isFinite(examined) || now - examined > maxAge,
    listed: ships.length,
    purchasable: ships.filter(ship => ship?.purchasable === true).length,
    notPurchasable: ships.filter(ship => ship?.purchasable === false).length,
    missingAvailability: ships.filter(ship => typeof ship?.purchasable !== 'boolean').length,
  };
}

function verificationRow(checkedAt, item, sourceName, sourceUrl, method, status, detail) {
  return { item, sourceName, sourceUrl, method, status, detail, checkedAt };
}

function readbackOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) &&
        !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) return url.origin;
  } catch {}
  return null;
}

async function readback(origin, route, fetcher, signal) {
  if (!origin) return { status: 'skipped', detail: '尚未配置本站回读地址。' };
  try {
    const timeout = AbortSignal.timeout(8_000);
    const response = await fetcher(new URL(route, origin), { redirect: 'error',
      headers: { Accept: 'application/json' }, signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
    const contentType = response.headers.get('Content-Type') || '';
    if (!response.ok || !/application\/json/i.test(contentType)) {
      await response.body?.cancel();
      return { status: 'failed', detail: '本站接口未返回可核验的 JSON（HTTP ' + response.status + '）。' };
    }
    const body = [];
    let size = 0;
    for await (const chunk of response.body || []) {
      size += chunk.byteLength;
      if (size > maxBytes) throw new Error('body too large');
      body.push(chunk);
    }
    return { status: 'verified', data: JSON.parse(Buffer.concat(body).toString('utf8')) };
  } catch {
    signal?.throwIfAborted();
    return { status: 'failed', detail: '本站接口回读失败，未采用不完整数据。' };
  }
}

const offerKey = offer => [offer.from, offer.to, offer.sku].join('|');
function displayPair(offer) {
  return offer.from + ' → ' + offer.to + (offer.sku ? '（SKU ' + offer.sku + '）' : '');
}

async function verifyOffers({ checkedAt, observed, evidence, exact, type, maxAge, origin, fetcher, signal }) {
  const isWb = type === 'WB';
  const label = isWb ? '当期 WB 升级' : '当前普通 CCU';
  const rule = isWb ? warbondRules : upgradeRules;
  const path = '在 RSI 升级商店分别选择准确起点和目标型号，核对方向、SKU（如有）、税前／税后金额、销售窗和账户资格。';
  const row = (item, name, link, method, status, detail) =>
    verificationRow(checkedAt, item, name, link, method, status, detail);
  const entries = [];
  if (evidence.state !== 'read' || !Array.isArray(evidence.data?.officialOffers)) {
    entries.push(row(label, 'RSI 升级商店', upgradeStore, '检查本期官方精确报价证据',
      evidence.state === 'invalid' || evidence.state === 'read' ? 'failed' : 'pending',
      '未取得可读取的本期精确报价。' + path));
    return entries;
  }
  if (exact.conflicts.length) {
    entries.push(row(label, 'RSI 升级商店', upgradeStore, '核对同一方向及 SKU 的同期价格',
      'pending', '同期证据冲突的方向：' + exact.conflicts.join('、') + '。' + path));
  }
  if (!exact.count) {
    entries.push(row(label, 'RSI 升级商店', upgradeStore, '核对保存的官方具体升级与最近核验时间',
      'pending', '暂无可确认的当前具体升级报价。' + path + '整船目录、公告标题和历史记录仅供查找线索。'));
    entries.push(row(isWb ? 'Warbond 付款要求' : '普通 CCU 升级规则', 'RSI 官方支持', rule,
      '供后续查证购买规则', 'skipped', '规则页提供通用购买条件。具体升级资格、可购状态和价格仍须核对对应商品。'));
    if (!isWb) return entries;
  }

  // Read the planner's evidence feed only from the configured local site. This is not an external shop request.
  const site = await readback(origin, '/api/ccu/fleet-evidence', fetcher, signal);
  const feed = Array.isArray(site.data?.officialOffers);
  const method = '回读本站升级规划官方证据（/api/ccu/fleet-evidence）';
  if (site.status !== 'verified' || !feed) {
    entries.push(row(label, '本站升级规划', 'https://scdsa.wiki/ccu', method,
      site.status === 'verified' ? 'failed' : site.status, site.detail || '本站证据未返回有效的具体升级列表。'));
    return entries;
  }
  const current = currentOfficialOffers(site, type, observed, maxAge);
  if (!exact.count) {
    entries.push(row(label, '本站升级规划', 'https://scdsa.wiki/ccu', method,
      'pending', current.count ? '本站返回了本地记录之外的报价，待核对发布快照。' : '本站也暂无可确认的当期具体 WB 报价。'));
    return entries;
  }
  const visible = new Map(current.offers.map(offer => [offerKey(offer), offer]));
  for (const offer of exact.offers) {
    const served = visible.get(offerKey(offer));
    const matches = served && JSON.stringify(served) === JSON.stringify(offer);
    entries.push(row(displayPair(offer), 'RSI 具体升级报价', offer.source, method,
      matches ? 'verified' : 'pending',
      matches ? '官方证据与本站回读一致。USD ' + (offer.priceCents / 100).toFixed(2) + '（' +
        (offer.taxIncluded ? '含税' : '未含税') + '），' + (offer.availability === 'available' ? '可购买' : '不可购买') +
        '。购买条件：' + offer.conditions + '。原始核验时间 ' + beijing.format(timestamp(offer.checkedAt)) + '。'
        : '本站与官方证据的方向、SKU、金额、条件或时点不一致。' + path));
  }
  return entries;
}

async function verifyWholeShip({ checkedAt, price, store, rows, history, origin, fetcher, signal, runtime }) {
  const row = (item, method, status, detail) =>
    verificationRow(checkedAt, item, 'RSI 官方整船目录', directory, method, status, detail);
  const entries = [];
  if (!store.checkedAt || store.stale) {
    entries.push(row('整船目录价', '核对官方 GetShipList 目录和快照日期',
      history.state === 'invalid' ? 'failed' : 'pending', store.checkedAt
        ? '最新目录快照为 ' + beijing.format(timestamp(store.checkedAt)) + '，需重新取得官方当期目录。'
        : '没有可核对的官方目录，待补当期 GetShipList 证据。'));
  } else if (runtime) {
    const site = await readback(origin, '/api/ccu/catalog?scope=ships', fetcher, signal);
    const ships = site.data?.ships;
    const unique = Array.isArray(ships) && new Set(ships.map(ship => String(ship.id))).size === ships.length;
    const served = new Map((Array.isArray(ships) ? ships : []).map(ship => [String(ship.id), ship]));
    const usable = runtime.raw.ships.filter(ship => ship.msrp > 0);
    const matches = unique && usable.length > 0 && usable.every(ship => {
      const current = served.get(String(ship.id));
      return current?.name === ship.name && current.msrp === ship.msrp / 100
        && (current.msrp_checked_at === runtime.raw.checked_at || current.official_checked_at === runtime.raw.checked_at);
    });
    entries.push(row('整船目录价', '交叉核对共享的原始 GetShipList 分币快照、完整型号及正式规划接口',
      site.status === 'verified' ? matches ? 'verified' : 'pending' : site.status,
      site.detail || (matches ? '本轮完整原始目录与正式页面的所有正标价型号、金额及核验时点一致。'
        : '本轮目录与正式页面存在型号、金额或时点差异，保留待核。')));
  } else {
    const site = await readback(origin, '/official-price-history.json', fetcher, signal);
    const served = priceSnapshots(site, timestamp(checkedAt)).find(item => timestamp(item.checked_at) === timestamp(store.checkedAt));
    const matches = served && JSON.stringify(rows[0].ships) === JSON.stringify(served.ships);
    entries.push(row('整船目录价', '对照官方 GetShipList 快照与本站价格历史',
      site.status === 'verified' ? matches ? 'verified' : 'pending' : site.status,
      site.detail || (matches ? '本站快照日期及整船价格、销售标记与已存目录一致。'
        : '本站价格历史未回读到一致的当期目录。')));
  }
  if (price.metrics.state === 'before_announced_day') {
    entries.push(row('勘探者目录价变更', '按已公布日期，查 RSI 官方目录 GetShipList 的型号 ID 109',
      'skipped', '11 月 19 日起核对原始 USD 分币金额和时间。目录确认前保留原有价格。'));
  } else {
    const verified = price.metrics.state === 'verified' && !price.waiting;
    entries.push(row('勘探者目录价变更', '比对 11 月 19 日起原始 USD 分币记录、型号 ID 109 与目录时点',
      verified ? 'verified' : 'pending', price.details + '。'));
  }
  return entries;
}

function stagedNewsCandidates(index, now) {
  const fetchedAt = timestamp(index.data?.fetched_at);
  const items = Array.isArray(index.data?.items) ? index.data.items : [];
  const currentDay = Number.isFinite(fetchedAt) && fetchedAt <= now && beijingDay.format(fetchedAt) === beijingDay.format(now);
  const seen = new Set();
  const candidates = currentDay && index.data.stale === false ? items.flatMap(item => {
    const id = String(item?.id);
    const source = officialLink(item?.url);
    if (!source || source.match(newsHref)?.[1] !== id
      || typeof item.title !== 'string' || !/\b(?:warbond|ccu|ship upgrades?|pledge|sale|IAE|Invictus|DefenceCon|Kraken|Marauder|Drake|new ships?|limited stock)\b/i.test(item.title)
      || seen.has(id)) return [];
    seen.add(id);
    return [{ id, title: item.title.slice(0, 180), source,
      publishedAt: stamp(timestamp(item.published_at)), checkedAt: stamp(fetchedAt), status: 'pending' }];
  }) : [];
  return { state: index.state, checkedAt: stamp(fetchedAt), usable: currentDay && index.data.stale === false && items.length > 0,
    candidates: candidates.length, matches: candidates.slice(0, 20) };
}

function priceMaxAge(config) {
  const requestedAge = config.commerce?.priceMaxAgeHours;
  return Number.isFinite(requestedAge) && requestedAge > 0 ? requestedAge * hour : 24 * hour;
}

export function createCommerceCheck(config, { now = Date.now, fetcher = fetch } = {}) {
  const { projectRoot } = config;
  const maxAge = priceMaxAge(config);
  const origin = readbackOrigin(config.publicOrigin);
  const refreshDirectory = createRsiCatalog(config, { now, fetcher });
  const refreshEvents = createOfficialEventContent(config, { now, fetcher });
  return async function commerce(context = {}) {
    context.signal?.throwIfAborted();
    const source = 'RSI 整船目录与普通 CCU 证据';
    if (!absolutePath(projectRoot)) return projectPathPending(source);
    const liveCatalog = await refreshDirectory(context);
    const liveEvents = await refreshEvents(context);
    const observed = +now();
    const runtimePath = config.commerce?.publishSnapshot;
    const [savedHistory, ordinaryEvidence, index, runtimeSnapshot] = await Promise.all([
      snapshot(projectRoot, 'public/official-price-history.json'),
      snapshot(projectRoot, 'sources/ccu-official-review.json'),
      absolutePath(config.stateDirectory) ? snapshot(config.stateDirectory, 'rsi-news-candidate.json') : { state: 'missing' },
      absolutePath(runtimePath) && basename(runtimePath) === 'official-ships.json'
        ? snapshot(dirname(runtimePath), basename(runtimePath)) : { state: 'missing' },
    ]);
    const runtime = runtimeDirectoryEvidence(runtimeSnapshot, observed, maxAge);
    const historicTime = timestamp(priceSnapshots(savedHistory, observed)[0]?.checked_at);
    const useRuntime = runtime && (!Number.isFinite(historicTime) || timestamp(runtime.raw.checked_at) >= historicTime);
    const history = useRuntime ? runtime : savedHistory;
    const officialIndex = stagedNewsCandidates(index, observed);
    const rows = priceSnapshots(history, observed);
    const price = await checkPrice(projectRoot, history, rows, observed, maxAge, useRuntime ? runtime : null);
    const store = cashDirectory(rows, observed, maxAge);
    const ordinaryCcu = currentOfficialOffers(ordinaryEvidence, 'CCU', observed, maxAge);
    const checkedAt = stamp(observed);
    const [directoryVerification, upgradeVerification] = await Promise.all([
      verifyWholeShip({ checkedAt, price, store, rows, history, origin, fetcher, signal: context.signal, runtime: useRuntime ? runtime : null }),
      verifyOffers({ checkedAt, observed, evidence: ordinaryEvidence, exact: ordinaryCcu, type: 'CCU', maxAge,
        origin, fetcher, signal: context.signal }),
    ]);
    const verification = [...(liveCatalog?.verification || []), ...(liveEvents?.verification || []), ...directoryVerification, ...upgradeVerification,
      ...officialIndex.matches.map(match => verificationRow(checkedAt, match.title, 'RSI 官方新船与销售公告', match.source,
        '复用本轮新闻索引，按准确公告 ID 进入新船、销售或限量波次核验', 'pending',
        '标题线索仅供发现；具体型号、活动时间、SKU、升级方向与销售资格须由正文和商店证据确认。'))];
    context.signal?.throwIfAborted();
    const invalid = verification.some(entry => entry.status === 'failed');
    const pending = ['当前商城的限时返场、独立 SKU 和结账资格仍待核对', '普通 CCU 目录差额为估算，实际升级可售按精确方向及销售条件核验'];
    if (store.stale) pending.push('最近的已核整船目录已超出核验有效期');
    pending.push(...(liveEvents?.pending || []));
    if (ordinaryCcu.conflicts.length) pending.push('普通 CCU 官方证据存在冲突：' + ordinaryCcu.conflicts.join('、'));
    const coverageStatus = invalid ? 'failed' : store.checkedAt || ordinaryCcu.count ? 'partial' : 'pending';
    return {
      status: invalid || liveCatalog?.status === 'failed' || liveEvents?.status === 'failed' ? 'failed' : liveCatalog?.status === 'changed' || liveEvents?.status === 'changed' ? 'changed' : 'pending',
      retryable: liveCatalog?.retryable ?? false,
      source,
      summary: (invalid ? '本轮有未通过的独立核验项。' : '') +
        (liveCatalog ? liveCatalog.summary + ' ' : '') + (liveEvents ? liveEvents.summary + ' ' : '') + price.details + '。' + (ordinaryCcu.count ? '已有 ' + ordinaryCcu.count + ' 个普通 CCU 方向的官方证据。' : '普通 CCU 的实时销售未核实。'),
      checked: ['RSI 整船目录历史', 'RSI 普通 CCU 证据', ...officialIndex.matches, ...(liveEvents?.checked || [])],
      pending, verification, failed: [...(liveCatalog?.failed || []), ...(liveEvents?.failed || [])],
      changes: [...(liveCatalog?.changes || []), ...(liveEvents?.changes || [])],
      metrics: {
        checkedAt, lastSuccessAt: liveCatalog?.metrics?.lastSuccessAt ?? liveEvents?.metrics?.lastSuccessAt ?? (upgradeVerification.some(row => row.status === 'verified') ? checkedAt : null),
        independentResults: [liveCatalog && {source:'officialCatalog',status:liveCatalog.status,online:liveCatalog.online===true,summary:liveCatalog.summary},
          liveEvents && {source:'officialEvents',status:liveEvents.status,online:liveEvents.online===true,summary:liveEvents.summary}].filter(Boolean),
        coverageStatus, price: { ...price.metrics, evidenceChannel: useRuntime ? 'runtime-raw-directory' : 'historical-directory' }, store, ordinaryCcu, officialIndex, ...(liveCatalog ? { liveCatalog: liveCatalog.metrics } : {}),
        ...(liveEvents ? { officialEvents: liveEvents.metrics } : {}),
        availability: '整船目录的可购字段描述所核快照。普通 CCU 的期限、资格和金额分别核验。',
      },
      online: liveCatalog?.online === true || liveEvents?.online === true,
    };
  };
}

export function wbccuPublications(live) {
  if (live?.status !== 'changed' || live.online !== true || live.metrics?.published !== true ||
      live.metrics.pageReadback !== 'verified' || !Array.isArray(live.changes) || !live.changes.length) return [];
  return [{ category: 'maintenance', status: 'changed', online: true,
    metrics: { published: true, pageReadback: 'verified' },
    changes: live.changes.map(change => ({ ...change, field: '页面维护修复' })) }];
}

export function wbccuCoverageStatus(live, { invalid = false, otherEvidence = false } = {}) {
  if (invalid || ['failed', 'restored'].includes(live?.status) || live?.metrics?.pageReadback === 'failed') return 'failed';
  if (live?.metrics?.coverage?.complete === true && live.metrics.pageReadback === 'verified' &&
      ['changed', 'unchanged'].includes(live.status)) return live.status;
  return live?.metrics?.pageReadback === 'verified' || otherEvidence ? 'partial' : 'pending';
}

export function createWbccuCheck(config, { now = Date.now, fetcher = fetch } = {}) {
  const { projectRoot, stateDirectory } = config;
  const wbRoot = config.commerce?.wbRoot ?? projectRoot;
  const origin = readbackOrigin(config.publicOrigin);
  const liveCheck = createWbccuVerification(config, { now, fetcher });
  return async function wbccu(context = {}) {
    context.signal?.throwIfAborted();
    const source = 'RSI 升级商店、官方新闻索引与历史 WB 升级报价';
    if (!absolutePath(projectRoot) || !absolutePath(wbRoot)) return projectPathPending(source);
    const observed = +now();
    const live = await liveCheck(context);
    const [report, state, evidence, index] = await Promise.all([
      snapshot(wbRoot, 'sources/wb-refresh-status.json'),
      snapshot(wbRoot, 'storage/wb-refresh/state.json'),
      snapshot(projectRoot, 'sources/ccu-official-review.json'),
      absolutePath(stateDirectory) ? snapshot(stateDirectory, 'rsi-news-candidate.json') : { state: 'missing' },
    ]);
    const wb = checkWbHistory(report, state, observed);
    const officialIndex = stagedNewsCandidates(index, observed);
    const exactCurrent = currentOfficialOffers(evidence, 'WB', observed, 24 * hour);
    const checkedAt = stamp(observed);
    const upgradeVerification = live ? live.verification : await verifyOffers({ checkedAt, observed, evidence, exact: exactCurrent, type: 'WB',
      maxAge: 24 * hour, origin, fetcher, signal: context.signal });
    const sourcesBackingOff = wb.metrics.sources.filter(item => timestamp(item.retryAt) > observed);
    const verification = [
      verificationRow(checkedAt, '当期 WB 公告线索', 'RSI 官方新闻', officialNews,
        '当日新闻索引按公告 ID 去重，查看来源与发布时间', live ? officialIndex.usable ? 'verified' : 'skipped' : index.state === 'invalid' ? 'failed' : 'pending',
        (officialIndex.usable ? live ? '发现已完成，共 ' + officialIndex.candidates + ' 条公告线索；价格和在售由精确接口独立核对。' : '发现 ' + officialIndex.candidates + ' 条相关标题，须到对应活动公告或升级商店寻找具体报价。'
          : live ? '本轮未复用当日公告索引；精确报价核验独立执行，未把缺少标题当作报价失败。' : '未取得今天的可核验索引，继续等待已排定的新闻采集。')),
      ...officialIndex.matches.map(match => verificationRow(checkedAt, match.title, 'RSI 官方公告', match.source,
        '核对公告标题与来源，留作精确升级查证入口', live ? 'verified' : 'pending', live ? '发现已完成；此项仅核对公告身份。方向、SKU、价格和在售由精确升级接口单独核验。' : '公告索引无法确认具体升级方向、金额和在售。')),
      ...upgradeVerification,
      verificationRow(checkedAt, '历史 WB 核验记录', 'RSI 升级商店与已归档证据', upgradeStore,
        '匹配旧核验记录、完成时间与保留来源', live ? 'skipped' : wb.waiting ? 'pending' : 'verified', wb.details + (live ? '。仅作历史归档，旧记录过期不阻塞本轮精确报价核验。' : '。这一项仅供历史参考。')),
      ...sourcesBackingOff.map(item => verificationRow(checkedAt, '历史 WB 来源退避', item.id, null,
        '读取已有退避记录', live ? 'skipped' : 'backoff', '退避至 ' + beijing.format(timestamp(item.retryAt)) + (live ? '，仅属历史来源归档；当前精确报价遵守独立共享退避。' : '，沿用已有记录。'))),
    ];
    context.signal?.throwIfAborted();
    const invalid = verification.some(entry => entry.status === 'failed');
    const todo = live ? [...(live.pending || [])] : ['当期优惠升级的准确方向、税费、适用条件及销售状态仍需覆盖完整的官方报价来源'];
    if (!live && !officialIndex.usable) todo.push('当日 RSI 新闻索引不可用，沿用已有资料');
    if (!live && wb.waiting) todo.push(wb.details);
    if (!live && exactCurrent.conflicts.length) todo.push('WB 官方证据存在冲突：' + exactCurrent.conflicts.join('、'));
    const coverageStatus = wbccuCoverageStatus(live, { invalid,
      otherEvidence: Boolean(officialIndex.usable || wb.metrics.completedAt || exactCurrent.count) });
    const publications = wbccuPublications(live);
    return {
      status: invalid ? 'failed' : live?.status || 'pending', retryable: live?.retryable ?? false, source,
      summary: invalid ? 'WBCCU 的证据核对有失败项，现有数据已保留。' :
        (live ? live.summary + ' ' : '') + (officialIndex.usable ? live ? '公告发现已完成，共 ' + officialIndex.candidates + ' 条线索；价格另按精确接口核验。' : '复用当日 RSI 索引核查，发现 ' + officialIndex.candidates + ' 条可能相关的公告。' : live ? '本轮公告索引未复用，精确报价独立核验。' : '当日 RSI 新闻索引尚未核实。') +
        (live ? '' : exactCurrent.count ? '已读取 ' + exactCurrent.count + ' 个有官方证据的 WB 方向，其他方向待核。' : '当天优惠升级的价格和在售仍待核实。'),
      checked: [...(live ? officialIndex.matches.map(match => ({ ...match, status: 'verified', scope: 'announcement_discovery_only' })) : officialIndex.matches), ...(live?.checked || [])],
      pending: todo, verification, changes: live?.changes || [],
      metrics: {
        checkedAt, lastSuccessAt: live?.metrics?.lastSuccessAt || (upgradeVerification.some(row => row.status === 'verified') ? checkedAt : null),
        coverageStatus, ...(live ? { coverageScope: 'RSI 公开匿名 WB / CCU 报价；账户资格、实际结账和销售截止单独核实。' } : {}),
        wb: wb.metrics, officialIndex, exactCurrent,
        sourceUrl: upgradeStore, pageStatus: live?.metrics?.pageReadback || 'pending', ...(live ? { live: live.metrics } : {}),
      },
      online: live?.online === true,
      ...(publications.length ? { publications } : {}),
    };
  };
}

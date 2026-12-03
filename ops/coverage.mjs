import { stepOutcome } from './store.mjs';

const statusLabels = Object.freeze({
  changed: '已检查，有变化',
  unchanged: '已检查，无变化',
  partial: '部分完成',
  failed: '检查失败',
  skipped: '本轮未检查',
  unsupported: '尚未支持',
  waiting: '等待确认',
  backoff: '退避中',
  not_applicable: '不适用',
});

const source = (name, url = null) => ({ name, url });
const page = (name, path) => ({ name, path });
const rsiNews = source('RSI Comm-Link', 'https://robertsspaceindustries.com/en/comm-link');
const rsiStore = source('RSI 商店与升级目录', 'https://robertsspaceindustries.com/en/pledge/ships');
const wiki = source('Star Citizen Wiki API', 'https://api.star-citizen.wiki/');
const uex = source('UEX 游戏内记录', 'https://uexcorp.space/');
const ships = page('飞船与载具', '/library?kind=ships');
const items = page('装备与物品', '/library?kind=items');
const market = page('CCU / WB 查询与升级规划', '/ccu');
const roadmap = page('版本路线图', '/library?kind=changes');
const homepage = page('资料首页', '/');
const archive = page('官方新闻归档', '/news');
const guides = page('玩法攻略', '/guides');
const increment = '00:05、09:00、17:00（01:00 按需补跑）';
const siteRounds = '00:05、09:00、17:00 核验站点数据，01:00 按需补跑';

function category(id, label, steps, sources, dataLocations, pages, frequency, pending, available = 'supported') {
  return { id, category: label, steps, sources, dataLocations, pages, frequency, pending, available };
}

const registry = [
  category('ships', '新船、变体和飞船状态', ['siteData'], [wiki, rsiNews],
    ['storage/library.sqlite · 飞船档案', 'sources/releases/catalog.json'],
    [ships, homepage, roadmap], siteRounds, '待按型号与适用构建核对新增、概念状态及 LIVE / PTU 可飞状态。'),
  category('loaners', '借船', ['siteData'], [
    source('RSI Loaner Ship Matrix', 'https://support.robertsspaceindustries.com/hc/en-us/articles/360003093114-Loaner-Ship-Matrix')
  ], ['sources/loaners/table.json', 'public/loaners-data.json'],
  [page('借船对照表', '/loaners'), ships], siteRounds, '已保存的借船关系需与官方现行借船表核对。'),
  category('acquisitions', '游戏内购买与租赁', ['siteData'], [wiki, uex],
    ['sources/ship-shop-observations.json', 'sources/item-acquisition-evidence.json', 'storage/library.sqlite · 购买与租赁资料'],
    [ships, items], siteRounds, '待核对应构建下的购买、租赁地点、aUEC 价格和限制。'),
  category('wbccu', 'WBCCU', ['wbccu'], [rsiStore, rsiNews, source('历史升级记录（只作参考）')],
    ['sources/wb-history.json', 'storage/wb-refresh', 'storage/library.sqlite · 升级档案'],
    [market], '每日 09:00，仅在已排定的轮次检查', '可购的 WB 升级仍须核对指定起终点、金额、资格和时限。'),
  category('store', '商城、限时返场和普通 CCU', ['commerce'], [rsiStore, rsiNews],
    ['public/official-price-history.json', 'sources/ccu-official-review.json', 'storage/library.sqlite · 现金价格与销售口径'],
    [ships, market], increment, '整船在售、返场、普通 CCU 和限量条件分别核验。'),
  category('bundles', '物品与捆绑', [], [rsiStore, rsiNews, wiki],
    ['storage/library.sqlite · 装备与外观', 'sources/official-news/ · 已保存的礼包公告'],
    [items, page('涂装与外观', '/library?kind=cosmetics'), archive, page('礼包内容目录', null)],
    '待接入', '礼包数量、总价、资格和内容变动缺少可自动验证的完整来源。', 'unsupported'),
  category('components', '飞船组件和武器', ['siteData'], [wiki, source('已核验游戏构建数据')],
    ['storage/library.sqlite · 装备、挂点与组件'],
    [items, ships], siteRounds, '待按适用构建核对性能、尺寸和购买渠道。'),
  category('mining', '矿物与采矿', ['siteData'], [wiki, uex, source('SC Miner 留存资料')],
    ['storage/library.sqlite · 制造与矿物', 'public/refining-data.json'],
    [page('材料与矿物', '/industry?kind=material'), page('矿物分布', '/industry?kind=location'),
      page('精炼站与方式', '/industry?kind=refining'), guides],
    siteRounds, '矿物属性、当前产出、价格、地点和效率须按适用版本另核。'),
  category('trade', '经济与贸易', ['siteData'], [uex, wiki],
    ['sources/uex-items_prices_all.json', 'sources/uex-terminals.json', 'storage/library.sqlite · 购买参考'],
    [items, page('实时供需与贸易路线', null)], siteRounds, '现有档案提供历史买价参考，实时供需与路线收益暂无站内页。'),
  category('locations', '地图与地点', ['siteData'], [
    source('RSI ARK Starmap', 'https://robertsspaceindustries.com/en/starmap'), wiki, uex
  ], ['public/starmap-data.json', 'sources/uex-terminals.json', 'storage/library.sqlite · 地点与矿物档案'],
  [page('中文星图', '/starmap'), page('宇宙笔记', '/library?kind=worlds'), page('矿物分布', '/industry?kind=location')],
  siteRounds, '尚待核对新版地点的坐标、改名、设施状态与适用构建。'),
  category('manufacturing', '制造、Wikelo 与任务', ['siteData', 'wikiMissions'], [wiki, source('已核验的任务与交换记录')],
    ['storage/library.sqlite · 配方、任务与蓝图', 'sources/wikelo/verified-missions.json', 'sources/wiki-missions/ · 按构建'],
    [page('制造与矿物', '/industry'), page('维克洛兑换', '/wikelo'), page('任务奖励', '/library?kind=rewards')],
    '增量轮次核对发布数据，Wiki 按到期机制核验任务', '配方、材料、任务条件、地点和奖励需在同一适用构建中逐条核验。'),
  category('officialVersions', '官方版本与 PTU 补丁', ['officialVersions'], [
    source('RSI DevTracker 与 CIG 官方补丁正文', 'https://robertsspaceindustries.com/en/community/devtracker')
  ], ['sources/releases/catalog.json', '/var/lib/dsa-wiki/official-releases.json'],
    [roadmap, homepage], increment, '已核 PTU 正文独立发布，不等待 Wiki；LIVE 晋升与 EPTU 保持单独核验。'),
  category('versions', 'Wiki 构建与物品差异', ['wikiVersion'], [wiki],
    ['Wiki 版本缓存 · 保留已核 LIVE 及候选构建'],
    [roadmap], '09:00、17:00 按到期机制补全', 'Wiki 构建和物品差异独立核验，不阻断官方补丁日志发布。'),
  category('news', '官方新闻', ['rsiNews', 'news'], [rsiNews],
    ['/var/lib/dsa-wiki/news/page-1.json', 'sources/official-news/ · 正文与索引留存'],
    [homepage, archive], increment, '索引与正文可用性分别核验，源站缺少发布日期时留空。'),
  category('bilibili', 'B站内容', ['creator'], [source('已获准的 Bilibili 账号', 'https://www.bilibili.com/')],
    ['public/creators/catalog.json', 'public/creators/videos.json'],
    [page('星河灯塔', '/creators'), page('社区消息', '/community-news'), homepage],
    '每日 09:00', '自动检查已保存投稿，新投稿须通过来源核对 BV、作者、发布时间与内容。'),
  category('models', '模型与相关素材', [], [source('项目已审模型与素材清单')],
    ['public/sandbox-catalog.json', 'sources/official-models/', 'sources/sandbox-models-20261114/'],
    [page('尺寸沙盒', '/sandbox'), ships], '待接入', '模型实际加载、比例、方向、构建和素材许可仍待支持自动核验。', 'unsupported'),
  category('events', '活动和波次', ['events'], [rsiNews],
    ['运维活动目录（如已配置）', 'sources/official-news/', '/var/lib/dsa-wiki/news/page-1.json'],
    [homepage, archive, roadmap, market, page('独立活动目录', null)],
    '01:00、09:00、17:00', '待核实当年活动窗口、展商日、销售波次及各自截止时间。'),
  category('outdated', '过时内容', ['siteData', 'weekly', 'monthly'], [source('已发布的攻略、销售记录和活动档案')],
    ['public/guides/catalog.json', 'public/maintenance-log.json', 'sources/releases/catalog.json'],
    [guides, roadmap, archive, market], '增量轮次抽查入口，每周及每月复盘', '疑似过时内容进入修订或归档清单，待逐条核对版本和历史价值。'),
];

export const coverageSourceKeys = [...new Set(registry.flatMap(row => row.steps))];

function timestamp(value) {
  const time = typeof value === 'string' && /T.*(?:Z|[+-]\d\d:\d\d)$/i.test(value) ? Date.parse(value) : NaN;
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
}

const legacyStatuses = Object.freeze({
  deferred: 'waiting', restored: 'failed', not_checked: 'skipped', pending: 'waiting',
});
const normalizeStatus = status => Object.hasOwn(statusLabels, status) ? status :
  Object.hasOwn(legacyStatuses, status) ? legacyStatuses[status] : null;

function resultFromStep(row, step) {
  const metrics = step.metrics ?? {};
  const specific = metrics.coverage?.[row.id];
  if (specific && normalizeStatus(specific.status)) {
    return { ...specific, status: normalizeStatus(specific.status), detail: specific.detail ?? step.summary };
  }
  const status = step.status === 'deferred' && stepOutcome(step) === 'backoff' ? 'backoff' : normalizeStatus(step.status);
  if (!status) return null;
  const base = { status, detail: step.summary, changes: step.changes, retryAt: metrics.retryAt,
    retryReason: metrics.retryReason,
    verification: step.verification,
    ...(status === 'backoff' ? { lastAttemptAt: timestamp(metrics.checkedAt) } : {}),
    pending: [...toEntries(step.coverage), ...toEntries(step.pending)] };
  if (status === 'failed' && Array.isArray(step.failed)) base.pending.push(...step.failed);
  const waitingForPages = step.staged || (row.id === 'news' && step.status === 'changed' && step.online !== true);
  if (waitingForPages) return { ...base, status: 'partial' };
  if (step.key === 'rsiNews') {
    const published = step.online === true && status === 'changed';
    const check = published ? 'verified' : metrics.pageReadback;
    const pages = check === 'verified' ? [{ path: '/news', status: 'data_checked',
      detail: published ? '已从生产新闻接口读取新增条目。' : '已从生产新闻接口读取当前新闻，本轮无新增。' }]
      : check === 'failed' ? [{ path: '/news', status: 'failed', detail: '生产新闻接口未返回本轮用于核对的条目。' }] : [];
    return { ...base, lastSuccessAt: metrics.lastSuccessAt,
      pages };
  }
  if (step.key === 'news') return { ...base, status: status === 'changed' || status === 'unchanged' ? 'partial' : status };
  if (step.key === 'officialVersions') {
    const readback = metrics.pageReadback === 'verified';
    const published = step.online === true && metrics.published === true && readback;
    return { ...base, status: status === 'changed' && !published ? 'partial' : status,
      lastSuccessAt: metrics.lastSuccessAt,
      pages: readback ? [{ path: '/library?kind=changes', status: 'data_checked',
        detail: '已按准确版本 ID、PTU 构建与官方来源回读生产版本接口。' }] : [] };
  }
  if (step.key === 'wikiVersion' || step.key === 'wikiMissions') {
    const reusedCache = status === 'unchanged' && !['current', 'updated', 'candidate', 'ready'].includes(metrics.status);
    return { ...base, lastSuccessAt: metrics.successfulAt, build: metrics.build,
      status: reusedCache ? 'skipped' : status === 'unchanged' && row.id === 'manufacturing' ? 'partial' : status,
      lastAttemptAt: reusedCache || status === 'backoff' || (status === 'waiting' && !metrics.status && metrics.retryAt)
        ? timestamp(metrics.checkedAt) : undefined };
  }
  if (step.key === 'wbccu' || step.key === 'commerce') {
    const recordedStatus = normalizeStatus(metrics.coverageStatus);
    return { ...base, lastSuccessAt: metrics.lastSuccessAt, lastAttemptAt: metrics.checkedAt,
      status: recordedStatus ?? (status === 'unchanged' && !timestamp(metrics.lastSuccessAt) ? 'partial' : status),
      pages: metrics.pageStatus === 'pending' ? [{
        path: '/ccu', status: 'pending', detail: '已记录证据范围，待确认当前可购并核对页面。',
      }] : [] };
  }
  if (['creator', 'events', 'weekly', 'monthly'].includes(step.key)) {
    const checkedSome = Array.isArray(step.checked) && step.checked.length > 0;
    return { ...base, status: checkedSome && ['unchanged', 'waiting'].includes(status) ? 'partial' : status };
  }
  // A siteData result needs category details to claim anything specific about a page or source.
  return ['failed', 'skipped'].includes(status) ? base : null;
}

function recordFor(row, history) {
  const found = [];
  for (const step of history) {
    if (!row.steps.includes(step.key) || step.mode === 'preview') continue;
    const result = resultFromStep(row, step);
    if (result) found.push({ step, result });
  }
  return found;
}

function pageResults(pages, records, pendingPublication) {
  const states = ['verified', 'pending', 'failed', 'not_checked', 'not_applicable', 'data_checked'];
  return pages.map(page => {
    if (!page.path) return { ...page, status: 'not_applicable' };
    for (const [index, { step, result }] of records.entries()) {
      if (index > 0 && pendingPublication) break;
      const matched = (Array.isArray(result.pages) ? result.pages : [])
        .find(item => item?.path === page.path && states.includes(item.status));
      if (!matched || matched.status === 'not_checked') continue;
      return { ...page, status: matched.status === 'verified' && step.key === 'siteData' ? 'data_checked' : matched.status,
        detail: matched.detail ?? null, previous: index > 0,
        checkedAt: timestamp(matched.checkedAt ?? step.finishedAt ?? step.startedAt) };
    }
    return { ...page, status: pendingPublication ? 'pending' : 'not_checked' };
  });
}

function toEntries(supplied) {
  return Array.isArray(supplied) ? [...supplied] : typeof supplied === 'string' ? [supplied] : [];
}

function readPending(configured, supplied, status, pendingPublication) {
  const entries = toEntries(supplied);
  if (pendingPublication || !['changed', 'unchanged'].includes(status)) entries.push(configured);
  return [...new Set(entries.filter(row => typeof row === 'string' && row.trim()))].slice(0, 20);
}

export function buildCoverage({ history = [], activeSourceKeys, now = Date.now() } = {}) {
  const enabled = new Set(activeSourceKeys ?? coverageSourceKeys);
  const items = registry.map(row => {
    const { steps, available, pending, ...definition } = row;
    const records = recordFor(row, history);
    const { step, result } = records[0] ?? {};
    const disabled = steps.length > 0 && steps.every(key => !enabled.has(key));
    const status = disabled ? 'skipped' : result?.status ?? (available === 'supported' ? 'skipped' : available);
    const detail = disabled ? '当前配置中已停用该类检查。' : result?.detail ?? (
      status === 'skipped' ? '等待首次定时检查。' : pending);
    const lastAttemptAt = records.map(({ step, result }) => {
      if (['skipped', 'unsupported', 'not_applicable'].includes(result.status)) return timestamp(result.lastAttemptAt);
      return result.lastAttemptAt === null ? null : timestamp(result.lastAttemptAt ?? step.startedAt);
    }).find(Boolean) ?? null;
    const lastSuccessAt = records.map(({ result }) => timestamp(result.lastSuccessAt))
      .filter(Boolean).sort().at(-1) ?? null;
    const changes = Array.isArray(result?.changes) ? result.changes.slice(0, 30) : [];
    const pendingPublication = Boolean(step?.staged || (changes.length && step?.online !== true &&
      !['failed', 'skipped', 'unsupported', 'not_applicable'].includes(status)));
    const retryAt = timestamp(result?.retryAt);
    const lastFailedAttempt = status === 'backoff' && retryAt
      ? records.find(prior => prior.step.key === step?.key && prior.result.status === 'failed' &&
        timestamp(prior.result.retryAt) === retryAt)
      : null;
    const historicalReason = toEntries(lastFailedAttempt?.step.failed).find(value => typeof value === 'string');
    return {
      ...definition, status, statusLabel: statusLabels[status], detail, lastAttemptAt, lastSuccessAt,
      pages: pageResults(row.pages, records, pendingPublication),
      pending: readPending(pending, result?.pending, status, pendingPublication), runId: step?.runId ?? null,
      stepKey: step?.key ?? null, build: result?.build ?? null, retryAt,
      retryReason: result?.retryReason ?? historicalReason ?? null, changes,
      verification: Array.isArray(result?.verification) ? result.verification.slice(0, 30) : [],
    };
  });
  return { generatedAt: new Date(now).toISOString(), items };
}

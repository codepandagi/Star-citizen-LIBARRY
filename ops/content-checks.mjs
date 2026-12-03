import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const officialUid = '3707023877212604';
const sources = {
  creator: 'https://www.bilibili.com/',
  media: 'https://robertsspaceindustries.com/en/',
};
const dayMs = 86_400_000;
const beijingDays = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short' });
const jsonLimit = 4 * 1024 * 1024;

function stamp(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return null;
  return Number.isFinite(Date.parse(value)) ? value : null;
}

function safeRelative(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative && !path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep);
}

async function sourceFile(root, relative, limit = Infinity) {
  const filename = await realpath(path.join(root, relative)).catch(() => null);
  if (!filename || !safeRelative(root, filename)) return null;
  const info = await stat(filename).catch(() => null);
  return info?.isFile() && info.size > 0 && info.size <= limit ? filename : null;
}

async function evidenceJson(root, relative) {
  const filename = await sourceFile(root, relative, jsonLimit);
  if (!filename) return null;
  try {
    return JSON.parse((await readFile(filename, 'utf8')).replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
}

async function assetExists(root, relative, directory) {
  if (typeof relative !== 'string' || !relative.startsWith('/' + directory + '/') || !/^\/[A-Za-z0-9._/-]+$/.test(relative)) return false;
  if (relative.split('/').some(part => part === '.' || part === '..')) return false;
  return Boolean(await sourceFile(root, 'public' + relative));
}

async function confirmReviewedSubmissions(root, index, approved, instant) {
  const checkedAt = instant.toISOString();
  const method = '复核投稿留档的 BV、授权 UID、发布时间、本地封面校验值和当前公开列表';
  const allowed = new Map(approved.map(creator => [String(creator.mid), creator.name]));
  const directory = await realpath(path.join(root, 'sources', 'creators')).catch(() => null);
  const names = directory && safeRelative(root, directory)
    ? (await readdir(directory)).filter(name => /^submission-review-\d{8}\.json$/.test(name)).sort().reverse().slice(0, 5)
    : [];
  const reviews = await Promise.all(names.map(name => evidenceJson(root, 'sources/creators/' + name)));
  const seen = new Set();
  const verification = [];
  for (const review of reviews) {
    if (!Array.isArray(review?.reviewed)) continue;
    const sourceChecked = Date.parse(review.checked_at);
    if (!Number.isFinite(sourceChecked) || sourceChecked > +instant || +instant - sourceChecked > 3 * dayMs) continue;
    for (const item of review.reviewed.slice(0, 15)) {
      const id = item?.bvid;
      const uid = String(item?.owner_uid);
      if (!allowed.has(uid) || !/^BV[A-Za-z0-9]{10}$/.test(id) || seen.has(id)) continue;
      seen.add(id);
      const sourceUrl = 'https://www.bilibili.com/video/' + id + '/';
      const published = Number.isSafeInteger(item.published_at) && item.published_at > 0 && item.published_at * 1000 <= sourceChecked;
      const sameOwner = item.owner_verified === true && item.sc_verified === true &&
        item.url === sourceUrl && item.owner_evidence === sourceUrl;
      const matchingCover = new RegExp('^/creators/videos/' + id + '\\.(?:jpg|png|webp)$').test(item.cover);
      const filename = matchingCover ? await sourceFile(root, 'public' + item.cover, jsonLimit) : null;
      const cover = filename && /^[a-f0-9]{64}$/i.test(item.cover_sha256) &&
        createHash('sha256').update(await readFile(filename)).digest('hex') === item.cover_sha256.toLowerCase();
      const latest = index.accounts[uid]?.latest;
      const current = Array.isArray(latest) && latest.find(record => record?.bvid === id);
      const listed = current && String(current.owner_uid) === uid && current.published_at === item.published_at &&
        current.cover === item.cover;
      const verified = published && sameOwner && cover && listed;
      verification.push({ item: allowed.get(uid) + ' · ' + id, sourceName: 'Bilibili 公开视频详情留档',
        sourceUrl, method, checkedAt, status: verified ? 'verified' : 'pending',
        detail: verified ? '已复核已发布列表与投稿证据一致。来源留档核验于 ' + new Date(sourceChecked).toISOString()
          : '留档、封面或公开列表之间存在缺项，保留现有展示。' });
    }
  }
  return verification;
}

function urlIs(value, { root, path: expected = null } = {}) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password
      && (url.hostname === root || url.hostname.endsWith('.' + root))
      && (!expected || expected.test(url.pathname));
  } catch {
    return false;
  }
}

function makeResult(status, summary, fields) {
  return { status, summary, ...fields, changes: [], online: false };
}

async function creatorReport(root, instant) {
  const [catalog, data] = await Promise.all([
    evidenceJson(root, 'public/creators/catalog.json'), evidenceJson(root, 'public/creators/videos.json'),
  ]);
  const workflow = '公开新投稿仍须通过 Bilibili 详情核对 BV、上传者、真实发布时间和星际公民相关性。';
  if (!Array.isArray(catalog?.creators) || !data?.accounts || typeof data.accounts !== 'object') {
    return makeResult('failed', '星河灯塔目录或已核对投稿缓存缺失或无法读取。', {
      source: sources.creator, retryable: false, coverage: [workflow], checkedAt: instant.toISOString(),
    });
  }
  const approved = catalog.creators.filter(row => /^\d+$/.test(String(row?.mid)) &&
    (row.authorized_updates === true || (String(row.mid) === officialUid && row.group === 'official')));
  const conflicts = [];
  const seenAccounts = new Set();
  const observations = [];
  let cachedEntries = 0;
  for (const creator of approved) {
    const mid = String(creator.mid);
    if (seenAccounts.has(mid)) {
      conflicts.push('重复的账号 UID ' + mid);
      continue;
    }
    seenAccounts.add(mid);
    const account = data.accounts[mid];
    const list = Array.isArray(account?.latest) ? account.latest : [];
    const seen = new Set();
    let previous = Infinity;
    let verified = 0;
    if (!list.length) conflicts.push('账号 ' + mid + ' 缺少已核对投稿');
    if (list.length > 5) conflicts.push('账号 ' + mid + ' 最新投稿超过 5 条');
    for (const item of list.slice(0, 20)) {
      const bv = item?.bvid;
      const seconds = item?.published_at;
      if (typeof bv !== 'string' || !/^BV[A-Za-z0-9]{10}$/.test(bv) || seen.has(bv)) {
        conflicts.push('账号 ' + mid + ' 有重复或无效 BV 号');
        continue;
      }
      seen.add(bv);
      const dateValid = Number.isSafeInteger(seconds) && seconds > 0 && seconds <= Math.floor(instant.getTime() / 1000);
      const coverSource = urlIs(item.source_cover, { root: 'hdslb.com' }) || urlIs(item.source_cover, { root: 'biliimg.com' });
      const ownerStory = item.owner_verified === true && String(item.owner_uid) === mid && item.sc_verified === true;
      const linked = urlIs(item.url, { root: 'bilibili.com', path: new RegExp('^/video/' + bv + '/?$') });
      const cover = await assetExists(root, item.cover, 'creators');
      if (!dateValid || !ownerStory || !linked || !cover || !coverSource) conflicts.push(bv + ' 的归属、发布时间、链接或封面有缺项');
      else verified++;
      if (dateValid && seconds > previous) conflicts.push('账号 ' + mid + ' 投稿排列与已存发布时间不符');
      if (dateValid) previous = seconds;
    }
    cachedEntries += list.length;
    observations.push({
      uid: mid, name: typeof creator.name === 'string' ? creator.name.slice(0, 100) : mid,
      checkedAt: stamp(account?.checked_at), ownerCheckedAt: stamp(account?.owner_checked_at),
      recorded: list.length, verified,
    });
  }
  const unauthorized = Object.keys(data.accounts).filter(id => !seenAccounts.has(id));
  if (unauthorized.length) conflicts.push('有 ' + unauthorized.length + ' 个未授权账号缓存，检测范围已排除');
  if (!seenAccounts.size) conflicts.push('未找到获准采集的账号');
  const verification = await confirmReviewedSubmissions(root, data, approved, instant);
  verification.push({ item: '尚未留档的新投稿', sourceName: 'Bilibili 获准创作者的公开投稿',
    sourceUrl: sources.creator, method: '先取得公开视频候选，再用视频详情复核 BV、归属、发布时间与相关性',
    checkedAt: instant.toISOString(), status: 'pending',
    detail: '自动候选来源尚未启用。本轮只复核现有目录和近三日人工留档。' });
  return makeResult('pending', '核对 ' + seenAccounts.size + ' 个获准账号和 ' + cachedEntries
    + ' 条留存投稿，待核新投稿。', {
    source: sources.creator, retryable: false, checkedAt: instant.toISOString(), observations, verification,
    metrics: { accounts: seenAccounts.size, cachedEntries, localIssues: conflicts.length, lastOwnerCheckAt: stamp(data.owner_checked_at) },
    checked: ['public/creators/catalog.json', 'public/creators/videos.json'],
    coverage: [...conflicts.slice(0, 18), workflow],
  });
}

async function mediaReport(root, instant) {
  const [manifest, status] = await Promise.all([
    evidenceJson(root, 'public/posters.json'), evidenceJson(root, 'sources/media-refresh-status.json'),
  ]);
  const pool = manifest?.videos;
  const videos = Array.isArray(pool) ? pool : pool && typeof pool === 'object'
    ? Object.values(pool).filter(Array.isArray).flat() : [];
  const entries = new Map();
  const conflicts = [];
  for (const video of videos.slice(0, 200)) {
    if (typeof video?.id !== 'string' || !/^rsi-[A-Za-z0-9-]{1,80}$/.test(video.id)) {
      conflicts.push('轮播中有缺少有效 ID 的视频');
      continue;
    }
    const prior = entries.get(video.id);
    if (prior && (prior.src !== video.src || prior.poster !== video.poster)) {
      conflicts.push(video.id + ' 在不同轮播分类引用不同素材');
    }
    if (!prior) entries.set(video.id, video);
  }
  for (const video of entries.values()) {
    const sourceOK = urlIs(video.source_url, { root: 'robertsspaceindustries.com' }) &&
      urlIs(video.source_page, { root: 'robertsspaceindustries.com' });
    const [clip, poster] = await Promise.all([
      assetExists(root, video.src, 'hero-media'), assetExists(root, video.poster, 'hero-media'),
    ]);
    if (!sourceOK || !clip || !poster) conflicts.push(video.id + ' 的来源、视频或封面有缺项');
  }
  if (!entries.size || videos.length > 200) conflicts.push('轮播视频清单缺失或超过本轮读取范围');
  const attemptedAt = stamp(status?.attempted_at);
  const nextRunAt = stamp(status?.next_run_at);
  const due = !nextRunAt || Date.parse(nextRunAt) <= instant.getTime();
  const previousVerified = Boolean(attemptedAt && ['updated', 'checked'].includes(status?.status)
    && Number.isInteger(status.pending) && status.pending === 0);
  if (!previousVerified) conflicts.push('缺少权威的最近一次轮播成功核验状态');
  if (due) conflicts.push('已到素材刷新时间，待有界核对官网轮播及封面。');
  return makeResult(conflicts.length ? 'deferred' : 'unchanged', '检查 ' + entries.size + ' 条现有 RSI 轮播视频及封面'
    + (conflicts.length ? '，部分证据待补。' : '，已存核验记录仍在有效周期内。'), {
    source: sources.media, checkedAt: instant.toISOString(), checked: ['public/posters.json', 'sources/media-refresh-status.json'],
    metrics: { videoCount: entries.size, lastManifestCheckAt: stamp(manifest?.checked_at), attemptedAt, nextRunAt, due },
    coverage: conflicts.slice(0, 18),
  });
}

function loopback(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && ['127.0.0.1', '[::1]'].includes(url.hostname)
      && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) return url;
  } catch {}
  return null;
}

async function checkLocal(origin, signal, fetchImpl) {
  if (!origin) return null;
  try {
    const response = await fetchImpl(new URL('/api/health', origin), {
      redirect: 'error', signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return { status: 'unavailable', statusCode: response.status };
    }
    const data = await response.json();
    return { status: data?.ok === true ? 'healthy' : 'unavailable', statusCode: response.status };
  } catch {
    signal.throwIfAborted();
    return { status: 'unavailable', statusCode: null };
  }
}

function lastMonth(instant) {
  const day = beijingDays.format(instant);
  const previous = new Date(day.slice(0, 7) + '-01T00:00:00Z');
  previous.setUTCMonth(previous.getUTCMonth() - 1);
  return previous.toISOString().slice(0, 7);
}

async function siteReport(root, instant, monthly, localHealth) {
  const paths = ['sources/releases/catalog.json', 'sources/official-news/page-1.json',
    'public/maintenance-log.json', 'public/official-price-history.json', 'public/guides/catalog.json'];
  const [releases, news, maintenance, prices, guides] = await Promise.all(paths.map(file => evidenceJson(root, file)));
  const today = beijingDays.format(instant);
  const from = monthly ? lastMonth(instant) : beijingDays.format(new Date(instant.getTime() - 6 * dayMs));
  const notes = Array.isArray(maintenance) ? maintenance.filter(row => (
    stamp(row?.date) && (monthly ? row.date.startsWith(from + '-') : row.date >= from && row.date <= today)
  )) : [];
  const live = Array.isArray(releases?.entries) ? releases.entries.find(row =>
    row.version === releases.current && typeof row.build === 'string' && row.build.includes('-LIVE.')) : null;
  const validNews = Array.isArray(news?.items) ? news.items.filter(row => /^\d+$/.test(String(row?.id))) : [];
  const priceDates = Array.isArray(prices?.snapshots) ? prices.snapshots.map(row => stamp(row?.checked_at)).filter(Boolean) : [];
  const priceCheckedAt = priceDates.sort((left, right) => Date.parse(right) - Date.parse(left))[0] ?? null;
  const coverage = [];
  if (!live) coverage.push('缺少与当前 LIVE 对应的构建证据。');
  if (!validNews.length || !stamp(news?.fetched_at)) coverage.push('缺少可核验的官方新闻索引。');
  if (!Array.isArray(maintenance)) coverage.push('缺少公开更新记录。');
  if (!priceCheckedAt || Date.parse(priceCheckedAt) < instant.getTime() - 7 * dayMs) {
    coverage.push('官方价格记录已超过一周或缺少时间证据。历史报价不可据此当作当前在售。');
  }
  if (!localHealth) coverage.push('未配置独立站点的本机健康入口，未测 HTTP。');
  else if (localHealth.status !== 'healthy') coverage.push('本机健康接口当前未通过。');
  if (monthly) {
    if (!Array.isArray(guides?.guides) || !stamp(guides?.checked_at)) coverage.push('攻略目录缺少可追溯核验日期。');
    coverage.push('待人工抽查旧攻略、配方、Wikelo 与装备中文。');
    coverage.push('待浏览器核验移动端、键盘操作、搜索、素材许可和加载体验。');
    coverage.push('仅使用公开记录，脱敏反馈与使用统计留待可用汇总。');
  } else {
    coverage.push('新物品、蓝图、模型实渲染和 CCU 销售窗口仍须使用相应来源逐项核对。');
  }
  return makeResult('deferred', (monthly ? '月度复盘' : '周维护')
    + '已核对公开资料与现行记录，发现 ' + notes.length + ' 条对应期间的站点更新。', {
    checkedAt: instant.toISOString(), checked: paths,
    observations: notes.slice(0, 12).map(row => ({ date: row.date, title: String(row.title ?? '').slice(0, 130) })),
    metrics: {
      period: monthly ? from : from + ' 至 ' + today, maintenanceEntries: notes.length,
      liveBuild: live?.build ?? null, versionCheckedAt: stamp(releases?.checked_at),
      officialNews: validNews.length, recentNewsIds: validNews.slice(0, 3).map(row => String(row.id)),
      newsFetchedAt: stamp(news?.fetched_at), priceCheckedAt, guideCheckedAt: stamp(guides?.checked_at), localHealth,
    },
    coverage: monthly ? coverage.slice(0, 5) : coverage,
  });
}

export function createContentChecks(config, { fetchImpl = globalThis.fetch, now = () => new Date() } = {}) {
  const origin = loopback(config.contentChecks?.loopbackOrigin);
  function adapter(label, report) {
    return async ({ signal = new AbortController().signal } = {}) => {
      signal.throwIfAborted();
      const instant = now();
      const root = config.projectRoot ? await realpath(config.projectRoot).catch(() => null) : null;
      if (!root) return makeResult('deferred', label + '未取得已配置的项目目录。', { checkedAt: instant.toISOString() });
      const outcome = await report(root, instant, signal);
      signal.throwIfAborted();
      return outcome;
    };
  }
  return {
    creator: adapter('星河灯塔检查', creatorReport),
    media: adapter('首页轮播检查', mediaReport),
    weekly: adapter('周维护', async (root, instant, signal) =>
      siteReport(root, instant, false, await checkLocal(origin, signal, fetchImpl))),
    monthly: adapter('月度复盘', async (root, instant, signal) =>
      siteReport(root, instant, true, await checkLocal(origin, signal, fetchImpl))),
  };
}


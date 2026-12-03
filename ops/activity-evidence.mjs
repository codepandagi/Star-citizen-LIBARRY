import { createHash } from 'node:crypto';

const hour = 3600000;
const norm = value => String(value || '').toLowerCase().replace(/[’']/g, '').replace(/[-\s]+/g, ' ').trim();
const stamp = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const articleId = value => { try { return /\/comm-link\/[^/]+\/(\d+)-/.exec(new URL(value).pathname)?.[1] || null; } catch { return null; } };
export function activitySourceKey(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash ||
        !['robertsspaceindustries.com', 'www.robertsspaceindustries.com', 'support.robertsspaceindustries.com'].includes(url.hostname)) return null;
    const article = articleId(url.href);
    if (article) return 'comm-link:' + article;
    if (url.hostname === 'support.robertsspaceindustries.com') return 'support:' + (/\/articles\/(\d+)/.exec(url.pathname)?.[1] || url.pathname);
    const thread = url.pathname.match(/^\/spectrum\/community\/SC\/forum\/\d+\/thread\/[^/]+/)?.[0];
    return thread ? 'spectrum:' + thread : null;
  } catch { return null; }
}
function source(value, now, kind) {
  if (!activitySourceKey(value?.sourceUrl) || !stamp(value.checkedAt) || Date.parse(value.checkedAt) > now ||
      !/^[a-f0-9]{64}$/.test(value.bodySha256 || '')) return null;
  return { sourceUrl: value.sourceUrl, channel: kind || value.kind, checkedAt: value.checkedAt,
    bodySha256: value.bodySha256 };
}
export function activityDocuments(value, now) {
  if (value?.schema !== 1 || !Array.isArray(value.documents)) return [];
  return value.documents.filter(row => row?.edition === 'IAE2956' && source(row, now) &&
    typeof row.title === 'string' && typeof row.body === 'string' && row.body.length >= 80 && row.body.length <= 200000 &&
    /\b(?:IAE\s*2956|Intergalactic Aerospace Expo\s*2956)\b/i.test(row.title + ' ' + row.body) &&
    !/\b(?:IAE|Intergalactic Aerospace Expo)\s*295[0-57-9]\b/i.test(row.title) &&
    createHash('sha256').update(row.body).digest('hex') === row.bodySha256 &&
    (row.articleId == null || String(row.articleId) === articleId(row.sourceUrl)));
}
function uniqueSources(rows) {
  return [...new Map(rows.filter(Boolean).map(row => [activitySourceKey(row.sourceUrl), row])).values()];
}
function subject(candidate) {
  const url = new URL(candidate.source);
  const slug = /-IAE-2956-([a-z0-9-]+)$/i.exec(url.pathname)?.[1];
  return slug ? norm(slug) : null;
}
function calendarStart(body, manufacturer) {
  const text = norm(body), name = norm(manufacturer);
  if (!name || !text.includes(name) || /\b202[0-57-9]\b/.test(body)) return null;
  // Read only an explicit manufacturer/date association, never its position in a list.
  const rows = body.split(/\n|[.;](?!\d)/).map(norm).filter(line => line.includes(name));
  const dates = rows.flatMap(line => [...line.matchAll(/\bnov(?:ember)?\s+(\d{1,2})(?:\s*(?:-|–|—|to)\s*(\d{1,2}))?\b/gi)]);
  const unique = [...new Set(dates.map(row => row[1]))];
  const match = unique.length === 1 ? dates[0] : null;
  if (!match || +match[1] < 1 || +match[1] > 30) return null;
  // A day label has no precise time unless the same document explicitly states the rotation time.
  if (!/\b16:00\s*(?:utc|universal)/i.test(body) && !/\b4\s*(?:pm|p\.m\.)\s*utc/i.test(body)) return null;
  return new Date(Date.UTC(2026, 10, +match[1], 16)).toISOString();
}
const required = (candidate, detail, next, sources = [], scope = 'event') => ({
  row: { ...candidate, status: 'pending', scope, sources },
  sourcePaths: [],
  verification: { item: candidate.title, sourceName: '官方多渠道证据复核', sourceUrl: candidate.source,
    method: '按准确公告 ID、同届活动、厂商主体与字段范围比对既有正文、总排期及已发布记录。',
    status: 'pending', detail, nextVerification: next, sources },
});
export function verifyActivityCandidate(candidate, { documents, reviewed = [], registry, versions, now }) {
  const key = activitySourceKey(candidate.source), own = documents.filter(row => activitySourceKey(row.sourceUrl) === key);
  const known = reviewed.filter(row => row.sourcePaths.some(url => activitySourceKey(url) === key));
  const docs = uniqueSources(own.map(row => source(row, now)));
  const checkedAt = new Date(now).toISOString();
  const make = (status, scope, detail, sources, fields = {}) => ({
    row: { ...candidate, status, scope, sources, ...fields }, sourcePaths: status === 'verified' ? [candidate.source] : [],
    verification: { item: candidate.title, sourceName: '官方多渠道证据复核', sourceUrl: candidate.source,
      method: '复用已缓存的原文和独立官方发布入口，按准确公告 ID、同届活动及同一字段交叉比对；镜像和同帖副本去重。',
      checkedAt, status, scope, sources, independentSources: uniqueSources(sources).length,
      detail: detail + ' 本轮仅比对已有留档，不代表重新在线采集；销售、奖励截止和账户资格不在本项确认范围。' },
  });
  const informational = /(?:q[&\s-]*a|questions?\s+(?:and|&)\s+answers?|new[\s-]+ships?)/i.test(candidate.title + ' ' + new URL(candidate.source).pathname);
  const manufacturer = informational ? null : subject(candidate);
  if (manufacturer) {
    const schedules = documents.filter(row => ['manufacturer-schedule', 'official-support-guide'].includes(row.kind));
    const matches = schedules.flatMap(row => { const start = calendarStart(row.body, manufacturer); return start ? [{ start, document: row }] : []; });
    const local = known.filter(row => stamp(row.row.startsAt));
    const points = [...matches.map(row => row.start), ...local.map(row => new Date(row.row.startsAt).toISOString())];
    const ownPoints = own.map(row => calendarStart(row.body, manufacturer)).filter(Boolean);
    const dates = [...new Set([...points, ...ownPoints])];
    const proof = uniqueSources([...docs, ...matches.map(row => source(row.document, now)),
      ...local.flatMap(row => row.row.sources || [])]);
    if (dates.length > 1) return { ...make('pending', 'showcase', '同一展商开始时间在已留档渠道间存在冲突，保留原记录。', proof),
      conflicts: dates, verification: { ...make('pending', 'showcase', '同一展商开始时间在已留档渠道间存在冲突，保留原记录。', proof).verification,
        conflicts: dates, nextVerification: '核对同届总排期的修改时间与该展商公告正文；冲突消除前不自动更改日期。' } };
    const authoritative = matches.filter(row => row.document.kind === 'manufacturer-schedule' &&
      articleId(row.document.sourceUrl) === '21386');
    if (dates.length === 1 && authoritative.length === 1 && !own.some(row => calendarStart(row.body, manufacturer) || /(?:manufacturer|exhibitor|full)\s+schedule/i.test(row.body))) {
      const explicitRotation = /(?:each\s+day|every\s+day|daily|manufacturer\s+rotation|rotations?)[^.\n]{0,100}(?:16:00|4\s*(?:pm|p\.m\.))\s*(?:utc|universal)/i.test(authoritative[0].document.body);
      return make('verified', 'showcase-date',
        '官方同届总排期明确列出该展商的 UTC 日期 ' + dates[0].slice(0,10) + '，核对了公告主体与该排期；' +
          (explicitRotation ? '同一正文也明确了每日轮换时刻。' : '精确每日轮换时刻仍单独核对，不以展会总开幕时刻代替。') + '本项不确认销售页正文或结束时间。',
        proof, explicitRotation ? { startsAt: dates[0], recorded: Date.parse(dates[0]) <= now ? 'started' : 'announced',
          expected: Date.parse(dates[0]) <= now ? 'started' : 'announced' } :
          { startsOnUtc: dates[0].slice(0,10), recorded: 'date-verified', expected: 'date-verified' });
    }
    if (local.length && !own.length && !matches.length) return known[0];
    const referredSchedule = own.some(row => /(?:manufacturer|exhibitor|full)\s+schedule/i.test(row.body));
    if (dates.length === 1 && own.length && (ownPoints.length || referredSchedule) && uniqueSources(proof).length >= 2) {
      return make('verified', 'showcase', '展商公告与总排期/已审页面的开始时间一致，仅确认展商轮换开始。', proof,
        { startsAt: dates[0], recorded: Date.parse(dates[0]) <= now ? 'started' : 'announced', expected: Date.parse(dates[0]) <= now ? 'started' : 'announced' });
    }
    const pending = required(candidate, own.length ? '已取得本公告原文，仍缺少同届总排期的明确厂商日期或开始时刻。'
      : '已读取总排期和已审记录；本公告正文尚未留档，不能仅以新闻标题推定时间。',
    '由既有活动正文采集器轮转核对本公告，再与同届官方总排期和 Support 展会指南逐字段比对。', proof, 'showcase');
    pending.verification.checkedAt = checkedAt;
    return pending;
  }
  if (informational && own.length && own.some(row => row.kind === 'new-ships-qa')) {
    return make('verified', 'information', '已核对该届官方新船问答正文；说明类条目不要求虚构活动开始或结束时间。', docs);
  }
  // Official version evidence may confirm a build even while publication is still a separate obligation.
  const versionRows = Array.isArray(versions?.entries) ? versions.entries.filter(row => activitySourceKey(row.sourceUrl) === key &&
    source(row, now, 'official-version-body') && /-CIG$/i.test(row.author || '') &&
    /^\d+\.\d+\.\d+-(LIVE|EPTU|PTU)\.\d+$/.test(row.build || '') && row.channel === row.build.match(/-(LIVE|EPTU|PTU)\./)[1] &&
    typeof row.body === 'string' && row.body.includes(row.build) &&
    createHash('sha256').update(row.body).digest('hex') === row.bodySha256) : [];
  if (versionRows.length === 1) return make('verified', 'version-evidence',
    '已核对官方作者、准确构建与环境；' + (versionRows[0].applied === true ? '已有独立页面匹配记录。' : '版本页面实装另列待办，不把构建发现当成页面发布。'),
    versionRows.map(row => source(row, now, 'official-version-body')), { build: versionRows[0].build, pageApplied: versionRows[0].applied === true });
  const registryRows = Array.isArray(registry?.sources) ? registry.sources.filter(row => activitySourceKey(row.source_url) === key &&
    row.status === 'verified' && row.requires_review !== true && row.kind === 'official-new-ship-article' &&
    source({sourceUrl:row.source_url,checkedAt:row.last_success_at,bodySha256:row.body_sha256}, now) &&
    typeof row.facts?.model === 'string' && row.facts.model.length > 0 && row.facts.fly_now === true) : [];
  if (registryRows.length === 1) return make('verified', 'ship-information',
    '已复用准确型号的官方技术正文与来源登记；具体售价和账户购买资格由独立商城步骤核对。',
    registryRows.map(row => source({sourceUrl:row.source_url,checkedAt:row.last_success_at,bodySha256:row.body_sha256}, now, 'official-new-ship-article')));
  const pending = required(candidate, '该条目的说明或版本事实仍缺少对应原文证据，不能用展会总排期代替具体内容。',
    '按准确公告 ID 核对官方正文；版本比对 Spectrum 原帖和 DevTracker 的准确构建，商品比对官方目录及精确 SKU。', docs, informational ? 'information' : 'event');
  pending.verification.checkedAt = checkedAt;
  return pending;
}

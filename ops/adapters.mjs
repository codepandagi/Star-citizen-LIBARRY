import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import fs, { statfs } from 'node:fs/promises';
import path from 'node:path';
import { availableParallelism, freemem, loadavg, totalmem } from 'node:os';
import { pathToFileURL } from 'node:url';

import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { reviewedActivityEvidence, reviewedRestockEvidence } from './activity-verification.mjs';
import { activityDocuments, activitySourceKey, verifyActivityCandidate } from './activity-evidence.mjs';

const executable = promisify(execFile);

const maxDataBytes = 12 * 1024 * 1024;
const shaPattern = /^[a-f0-9]{64}$/;
const managedTemporary = /^ops-[a-zA-Z0-9_-]{1,80}\.tmp$/;
const newsPath = 'sources/official-news/page-1.json';
const releasePath = 'sources/releases/catalog.json';
const eventPath = 'sources/ops-events.json';
const wikiPath = 'sources/wiki-refresh/state.json';
const reviewedPaths = new Set([newsPath, releasePath, eventPath]);
const rsiHosts = new Set(['robertsspaceindustries.com', 'www.robertsspaceindustries.com', 'support.robertsspaceindustries.com']);
const pageDefaults = [
  { path: '/', format: 'html' },
  { path: '/news', format: 'html' },
  { path: '/api/config', format: 'json' },
  { path: '/api/news-archive?page=1', format: 'json', field: 'items' },
  { path: '/api/changes', format: 'json', field: 'data' },
];

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const cleanDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const strictTime = value => cleanDate(value) && /\dT\d{2}:\d{2}.*(?:Z|[+-]\d{2}:\d{2})$/.test(value);
const say = (status, summary, rest = {}) => ({ status, summary, ...rest });

const explanation = error => error?.code === 'ENOENT' ? '未找到需要的本地记录。'
  : error?.code === 'EACCES' || error?.code === 'EPERM' ? '本地记录访问受限。'
  : error?.name === 'AbortError' || error?.name === 'TimeoutError' ? '操作已取消或超时。'
  : typeof error?.message === 'string' && /^[\u3400-\u9fff]/.test(error.message) ? error.message
  : '数据校验或读取失败。';

function ensure(test, message) {
  if (!test) throw new Error(message);
}

async function optional(read) {
  try { return await read(); } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function bytes(file) {
  const info = await fs.lstat(file);
  ensure(info.isFile() && !info.isSymbolicLink() && info.size <= maxDataBytes,
    '记录必须是受限大小的普通文件。');
  return fs.readFile(file);
}

const json = async file => JSON.parse((await bytes(file)).toString('utf8').replace(/^\uFEFF/, ''));
const record = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const parse = value => JSON.parse(value.toString('utf8').replace(/^\uFEFF/, ''));

async function saveJson(directory, filename, value) {
  const temporary = path.join(directory, filename + '.' + randomUUID() + '.tmp');
  try {
    await fs.writeFile(temporary, record(value), { flag: 'wx', mode: 0o600 });
    await fs.rename(temporary, path.join(directory, filename));
  } finally {
    await fs.unlink(temporary).catch(() => {});
  }
}
async function effect(context, label, action) {
  context.signal?.throwIfAborted();
  try {
    return await action();
  } catch (error) {
    if (context.signal?.aborted) throw context.signal.reason;
    return say('failed', explanation(error), { source: label, failed: [label] });
  }
}

function officialUrl(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && rsiHosts.has(u.hostname) && !u.username && !u.password &&
      !u.port && /^\/(?:[a-z]{2}\/)?comm-link\/(?:[^/]+\/)?\d+-|^\/hc\/[a-z-]+\/articles\/\d+|^\/spectrum\/community\/SC\/forum\//.test(u.pathname)
      ? u : null;
  } catch { return null; }
}

function equal(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

const articleIdPattern = /^\/(?:transmission|engineering|spectrum-dispatch|Patch-Notes|[a-z-]+)\/(\d+)-[a-zA-Z0-9-]+$/;

function newsItems(raw) {
  ensure(raw?.page === 1 && Array.isArray(raw.items) && raw.items.length > 0 &&
    strictTime(raw.fetched_at) && raw.stale === false, '新闻候选没有完整的第一页成功快照。');
  indexed(raw.items, 'id', '新闻');
  for (const row of raw.items) {
    const url = officialUrl(row.url);
    ensure(typeof row.title === 'string' && row.title.trim() && typeof row.id === 'string' &&
      articleIdPattern.exec(row.article)?.[1] === row.id &&
      url?.pathname === '/en/comm-link' + row.article &&
      (row.published_at === null || strictTime(row.published_at) ||
        (/^\d{4}-\d{2}-\d{2}$/.test(row.published_at ?? '') && cleanDate(row.published_at))),
    '新闻条目 ID、标题、来源或日期无效。');
  }
  return raw.items;
}

function releaseItems(raw) {
  ensure(Array.isArray(raw?.entries) && raw.entries.length > 0, '版本目录没有有效记录。');
  const selected = raw.entries.filter(row => row.version === raw.current && row.state === 'released');
  ensure(selected.length === 1 && typeof selected[0].build === 'string' &&
    officialUrl(selected[0].source_url), '正式构建身份或来源待核实。');
  indexed(raw.entries, 'id', '版本目录');
  return raw.entries;
}

function eventItems(raw) {
  ensure(raw?.schema === 1 && Array.isArray(raw.events), '活动证据应为含 events 的版本 1 目录。');
  indexed(raw.events, 'id', '活动');
  const states = new Set(['pending', 'announced', 'active', 'ended', 'postponed', 'cancelled']);
  for (const row of raw.events) {
    ensure(typeof row.title === 'string' && row.title.trim() && officialUrl(row.sourceUrl) &&
      strictTime(row.checkedAt) && states.has(row.status) && typeof row.timezone === 'string' && row.timezone &&
      ['startsAt', 'endsAt', 'saleEndsAt', 'rewardEndsAt'].every(key => row[key] == null || strictTime(row[key])) &&
      (!row.startsAt || !row.endsAt || Date.parse(row.startsAt) < Date.parse(row.endsAt)),
    '活动条目的证据、状态或时间无效。');
    try { new Intl.DateTimeFormat('en', { timeZone: row.timezone }); } catch {
      throw new Error('活动原始时区无效。');
    }
  }
  return raw.events;
}

function indexed(rows, key, label) {
  const result = new Map();
  for (const row of rows) {
    ensure(typeof row?.[key] === 'string' && row[key] && !result.has(row[key]), label + '含重复或缺失的稳定 ID。');
    result.set(row[key], row);
  }
  return result;
}

const currentRelease = data => data.entries.find(row => row.version === data.current && row.state === 'released');
function compareSource(relative, before, after, source) {
  const readers = { [newsPath]: newsItems, [releasePath]: releaseItems, [eventPath]: eventItems };
  const label = relative === newsPath ? '官方新闻' : relative === releasePath ? '版本目录' : '活动';
  const read = readers[relative];
  const old = before && parse(before);
  const oldRows = indexed(old ? read(old) : [], 'id', label);
  const newer = parse(after);
  const newRows = indexed(read(newer), 'id', label);
  if (relative === releasePath) {
    ensure(old && old.current === newer.current && currentRelease(old).build === currentRelease(newer).build,
      '正式服版本切换需要沿用独立版本更新流程。');
  }
  ensure([...oldRows.keys()].every(id => newRows.has(id)), label + '候选缺少仍在使用的记录。');
  const changes = [];
  for (const [id, next] of newRows) {
    const prior = oldRows.get(id);
    if (!prior) {
      changes.push({ entry: id, path: relative, field: 'entry', before: null,
        after: next.title || id, source: next.sourceUrl || next.source_url || next.url || source });
      continue;
    }
    for (const field of new Set([...Object.keys(prior), ...Object.keys(next)])) {
      if (relative === newsPath && field === 'relative_label') continue;
      if (!equal(prior[field], next[field])) {
        changes.push({ entry: id, path: relative, field, before: prior[field] ?? null,
          after: next[field] ?? null, source: next.sourceUrl || next.source_url || next.url || source });
      }
    }
  }
  if (relative === newsPath && !equal([...oldRows.keys()], [...newRows.keys()])) {
    changes.push({ path: relative, field: 'order', before: [...oldRows.keys()], after: [...newRows.keys()], source });
  }
  return changes;
}

function absoluteUrl(value) {
  const url = new URL(value);
  const localhost = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  ensure(!url.username && !url.password && (url.protocol === 'https:' || (localhost && url.protocol === 'http:')),
    '公网检查地址只接受 HTTPS 或本机 HTTP。');
  return url.origin;
}

function child(parent, candidate) {
  const sub = path.relative(parent, candidate);
  return sub !== '' && sub !== '..' && !sub.startsWith('..' + path.sep) && !path.isAbsolute(sub);
}

async function isolatedState(options, root) {
  ensure(options.stateDirectory || options.stateDir, '需要配置独立的运维状态目录。');
  const dir = path.resolve(options.stateDirectory || options.stateDir);
  ensure(!root || (dir !== root && !child(root, dir) && !child(dir, root)), '运维状态目录须与站点目录分开。');
  for (let current = dir; ; current = path.dirname(current)) {
    const real = await optional(() => fs.realpath(current));
    if (!real) continue;
    ensure(path.relative(current, real) === '', '运维状态目录不能通过链接指向其他工作目录。');
    break;
  }
  return dir;
}

async function stateSubdirectory(state, name) {
  await fs.mkdir(state, { recursive: true, mode: 0o700 });
  const dir = path.join(state, name);
  const real = await optional(() => fs.realpath(dir));
  ensure(!real || path.relative(dir, real) === '', '运维操作目录不能是链接。');
  await fs.mkdir(dir, { recursive: true, mode: 0o700 });
  return dir;
}

function snapshotDatabase(state, readOnly = false) {
  const db = new DatabaseSync(path.join(state, 'verified-snapshots.sqlite'), { readOnly });
  db.exec('PRAGMA busy_timeout=3000;');
  if (!readOnly) db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY, parent TEXT, manifest TEXT NOT NULL); CREATE TABLE IF NOT EXISTS revision_files(revision TEXT NOT NULL REFERENCES revisions(id), path TEXT NOT NULL, sha256 TEXT NOT NULL, base_sha256 TEXT, source TEXT NOT NULL, reviewed_at TEXT NOT NULL, contents BLOB NOT NULL, PRIMARY KEY(revision,path)); CREATE TABLE IF NOT EXISTS active(id INTEGER PRIMARY KEY CHECK(id=1), revision TEXT NOT NULL REFERENCES revisions(id));');
  return db;
}

const head = db => db.prepare('SELECT revision FROM active WHERE id=1').get()?.revision ?? null;
const currentFiles = (db, active) => new Map(active ?
  db.prepare('SELECT path,sha256,base_sha256,source,reviewed_at,contents FROM revision_files WHERE revision=?').all(active)
    .map(row => [row.path, { ...row, contents: Buffer.from(row.contents) }]) : []);

async function existingSnapshot(state) {
  const info = await optional(() => fs.lstat(path.join(state, 'verified-snapshots.sqlite')));
  if (!info) return { revision: null, files: new Map() };
  ensure(info.isFile() && !info.isSymbolicLink(), '运维候选数据库文件无效。');
  const db = snapshotDatabase(state, true);
  try {
    db.exec('BEGIN');
    const revision = head(db);
    const files = currentFiles(db, revision);
    db.exec('COMMIT');
    return { revision, files };
  } finally { db.close(); }
}

const snapshotFileRecord = row => ({ path: row.path, beforeSha256: row.base_sha256,
  sha256: row.sha256, source: row.source, reviewedAt: row.reviewed_at });

export async function listVerifiedSnapshot(options) {
  const state = await isolatedState(options, options.projectRoot ? path.resolve(options.projectRoot) : null);
  const { revision, files } = await existingSnapshot(state);
  return { revision, files: [...files.values()].map(snapshotFileRecord) };
}

export async function exportVerifiedSnapshot(options, destination) {
  const state = await isolatedState(options, options.projectRoot ? path.resolve(options.projectRoot) : null);
  const { revision, files } = await existingSnapshot(state);
  ensure(revision && files.size, '还没有已核验的候选版本。');
  const parent = await stateSubdirectory(state, 'exports');
  const dir = path.resolve(destination || path.join(parent, revision));
  ensure(path.dirname(dir) === parent, '候选发布包只能写到运维状态目录的 exports 下。');
  await fs.mkdir(dir, { mode: 0o700 });
  for (const entry of files.values()) {
    ensure(reviewedPaths.has(entry.path) && digest(entry.contents) === entry.sha256, '候选发布包校验失败。');
    const target = path.join(dir, entry.path);
    await fs.mkdir(path.dirname(target), { recursive: true, mode: 0o700 });
    await fs.writeFile(target, entry.contents, { flag: 'wx', mode: 0o600 });
  }
  const manifest = { schema: 1, revision, files: [...files.values()].map(snapshotFileRecord) };
  await fs.writeFile(path.join(dir, 'candidate.json'), record(manifest), { flag: 'wx', mode: 0o600 });
  return { directory: dir, ...manifest };
}

async function getPublic(origin, entry, signal, includeData = false) {
  const target = entry.path;
  ensure(typeof target === 'string' && /^\/(?!\/)/.test(target) && !target.includes('\\') &&
    !/[\r\n]/.test(target), '页面检查仅接受同站公开路径。');
  const url = new URL(target, origin);
  ensure(url.origin === origin, '禁止检查未配置的站点。');
  const started = performance.now();
  const timeout = AbortSignal.timeout(8_000);
  const stop = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const response = await fetch(url, { signal: stop, redirect: 'manual', headers: { Accept: entry.format === 'json' ? 'application/json' : 'text/html' } });
  if (!response.ok) {
    await response.body?.cancel();
    return { path: target, httpStatus: response.status, ms: Math.round(performance.now() - started), valid: false,
      ...(includeData ? { retryAfter: response.headers.get('Retry-After') } : {}) };
  }
  const media = response.headers.get('content-type') || '';
  const expected = entry.format === 'json' ? /application\/(?:[\w.+-]+\+)?json/i : /text\/html/i;
  let valid = false, data;
  if (expected.test(media) && response.body) {
    const reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    try {
      for (;;) {
        const item = await reader.read();
        if (item.done) break;
        length += item.value.length;
        if (length > 4 * 1024 * 1024) break;
        chunks.push(item.value);
      }
      const page = Buffer.concat(chunks).toString('utf8');
      if (length <= 4 * 1024 * 1024 && entry.format === 'json') {
        try {
          data = JSON.parse(page);
          valid = !!data && typeof data === 'object' && !Array.isArray(data) && !data.error &&
            (!entry.expectedOk || data.ok === true) && (!entry.field || Array.isArray(data[entry.field]));
        } catch { valid = false; }
      } else if (length <= 4 * 1024 * 1024) {
        valid = /<(?:!doctype html|html|main)\b/i.test(page) && !/cf-chl|verify you are human|需要登录/i.test(page);
      }
    } finally { await reader.cancel().catch(() => {}); }
  } else await response.body?.cancel();
  return { path: target, httpStatus: response.status, ms: Math.round(performance.now() - started), valid,
    ...(includeData ? { data } : {}) };
}



export function createAdapters(config = {}) {
  const projectRoot = config.projectRoot ? path.resolve(config.projectRoot) : null;
  const state = () => isolatedState(config, projectRoot);

  const incremental = context => effect(context, '经核验资料', async () => {
    if (!projectRoot) return say('deferred', '没有配置站点项目路径。');
    context.progress?.('核对已确认版本、新闻索引与 Wiki 缓存');
    const [release, news, wiki] = await Promise.all([releasePath, newsPath, wikiPath].map(relative =>
      optional(() => json(path.join(projectRoot, relative)))));
    if (release) releaseItems(release);
    if (news) newsItems(news);
    const checked = [
      ...(release ? ['已发布目录构建 ' + currentRelease(release).build] : []),
      ...(news ? ['官方新闻索引 ' + news.items.length + ' 条'] : []),
      ...(wiki ? ['最近 Wiki 核验 ' + (wiki.checkedAt || '未知')] : []),
    ];
    if (!config.reviewedDirectory) return say('deferred', '已检查本地来源现状，未配置已核验候选资料。',
      { checked, source: '经核验资料', failed: ['候选资料未配置'] });
    const manifestRoot = await fs.realpath(path.resolve(config.reviewedDirectory));
    const target = await state();
    ensure(manifestRoot !== target && !child(target, manifestRoot) && !child(manifestRoot, target),
      '候选资料和运维状态不能重叠。');
    const manifest = await optional(() => json(path.join(manifestRoot, 'reviewed.json')));
    if (!manifest) return say('deferred', '没有已核验候选清单，尚无可应用的增量。', { checked });
    ensure(manifest.schema === 1 && strictTime(manifest.reviewedAt) && Array.isArray(manifest.files) &&
      manifest.files.length > 0 && manifest.files.length <= reviewedPaths.size, '候选清单格式无效。');
    const { revision, files } = await existingSnapshot(target);
    const next = new Map(files);
    const changes = [];
    const seen = new Set();
    for (const item of manifest.files) {
      context.signal?.throwIfAborted();
      ensure(item && typeof item === 'object', '候选文件条目无效。');
      const relative = item.path;
      ensure(reviewedPaths.has(relative) && !seen.has(relative) && shaPattern.test(item.sha256) &&
        (item.beforeSha256 === null || shaPattern.test(item.beforeSha256)) && officialUrl(item.source),
      '候选文件越界、重复或缺少核验值与官方链接。');
      seen.add(relative);
      const filename = path.join(manifestRoot, relative);
      ensure(child(manifestRoot, await fs.realpath(filename)), '候选文件链接超出核验目录。');
      const contents = await bytes(filename);
      ensure(digest(contents) === item.sha256, '候选文件校验值不符。');
      const original = await optional(() => bytes(path.join(projectRoot, relative)));
      const originalHash = original ? digest(original) : null;
      const previous = files.get(relative);
      ensure(!previous || originalHash === previous.base_sha256,
        '站点资料在候选生成后已变化，需要重新核对。');
      const baseline = previous?.contents ?? original;
      const beforeHash = baseline ? digest(baseline) : null;
      if (beforeHash === item.sha256) continue;
      ensure(beforeHash === item.beforeSha256, '候选文件基线已变动，需重新核对。');
      const fileChanges = compareSource(relative, baseline, contents, item.source);
      if (!fileChanges.length) continue;
      changes.push(...fileChanges);
      next.set(relative, { path: relative, sha256: item.sha256, base_sha256: originalHash,
        source: item.source, reviewed_at: manifest.reviewedAt, contents });
    }
    if (!changes.length) return say('unchanged', '已核验候选与当前资料一致。', { checked, online: false });
    if (context.mode === 'preview') return say('changed', '生成候选差异，尚未提交候选版本。', { checked, changes, online: false });
    ensure(context.mode === 'apply', '操作模式无效。');
    context.progress?.('提交经过验证的候选版本');
    await fs.mkdir(target, { recursive: true, mode: 0o700 });
    const nextRevision = digest(record({ parent: revision, files: [...next.values()].map(({ path: name, sha256 }) => [name, sha256]).sort() }));
    const database = snapshotDatabase(target);
    try {
      database.exec('BEGIN IMMEDIATE');
      context.signal?.throwIfAborted();
      ensure(head(database) === revision, '候选基线在处理期间改变，需重新读取。');
      database.prepare('INSERT INTO revisions VALUES(?,?,?)').run(nextRevision, revision, JSON.stringify({ reviewedAt: manifest.reviewedAt, changes }));
      const insert = database.prepare('INSERT INTO revision_files VALUES(?,?,?,?,?,?,?)');
      for (const row of next.values()) {
        insert.run(nextRevision, row.path, row.sha256, row.base_sha256, row.source, row.reviewed_at, row.contents);
      }
      database.prepare('INSERT INTO active(id,revision) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision').run(nextRevision);
      database.exec('COMMIT');
    } catch (error) {
      if (database.isTransaction) database.exec('ROLLBACK');
      throw error;
    } finally { database.close(); }
    return say('changed', '候选版本已持久保存，等待发布与正式验证。',
      { checked, changes, online: false, metrics: { revision: nextRevision, previousRevision: revision } });
  });
 
  const news = context => effect(context, 'RSI 官方新闻', async () => {
    const source = 'RSI 官方新闻';
    if (!config.publicOrigin || config.news?.enabled === false) {
      return say('deferred', '官方新闻自动检查尚未配置站点地址，或已关闭。', { source, online: false });
    }
    const directory = await stateSubdirectory(await state(), 'news-evidence');
    const filename = 'current.json';
    const prior = await optional(() => json(path.join(directory, filename)));
    const currentTime = Date.now();
    if (Number(prior?.nextAttemptAt) > currentTime) {
      const available = prior.page && !prior.inBackoff;
      return say(available ? 'unchanged' : 'deferred',
        available ? '沿用本刷新间隔内成功核验的官方新闻索引。' : '官方新闻仍在退避期。',
        { source, online: false, metrics: { retryAt: new Date(prior.nextAttemptAt).toISOString() } });
    }
    const origin = absoluteUrl(config.publicOrigin);
    const endpoint = '/api/news-archive?page=1';
    const intervalMs = config.news?.intervalMs ?? 60 * 60 * 1_000;
    ensure(Number.isSafeInteger(intervalMs) && intervalMs >= 10 * 60 * 1_000 && intervalMs <= 7 * 86_400_000,
      '新闻核验间隔必须在 10 分钟到 7 天之间。');
    let response;
    context.progress?.('通过站点既有缓存核对 RSI 官方新闻索引');
    try {
      response = await getPublic(origin, { path: endpoint, format: 'json', field: 'items' }, context.signal, true);
    } catch (error) {
      if (context.signal?.aborted) throw error;
      response = { valid: false };
    }
    context.signal?.throwIfAborted();
    const page = response.data;
    if (!response.valid || page.stale || page.page !== 1) {
      const until = typeof response.retryAfter === 'string' && /^\d+$/.test(response.retryAfter)
        ? currentTime + 1_000 * Number(response.retryAfter)
        : Date.parse(page?.retry_at ?? response.retryAfter ?? '');
      const nextAttemptAt = Math.max(currentTime + intervalMs, Number.isFinite(until) ? until : 0);
      await saveJson(directory, filename, { ...prior, nextAttemptAt, inBackoff: true });
      return say('deferred', '官方新闻索引未返回本轮可用资料，已保留上次核验结果。',
        { source, online: false, failed: [endpoint], metrics: { retryAt: new Date(nextAttemptAt).toISOString() } });
    }
    const rows = newsItems(page);
    const bundled = !prior?.page && projectRoot ? await optional(() => json(path.join(projectRoot, newsPath))) : null;
    const older = prior?.page ?? bundled;
    const oldRows = indexed(older ? newsItems(older) : [], 'id', '新闻');
    const changes = [];
    for (const row of rows) {
      const added = !oldRows.has(row.id);
      const before = oldRows.get(row.id);
      if (added || !equal([before.title, before.published_at, before.type], [row.title, row.published_at, row.type])) {
        changes.push({ entry: row.id, field: added ? 'entry' : 'details',
          before: before?.title ?? null, after: row.title, publishedAt: row.published_at, source: row.url });
      }
    }
    await saveJson(directory, filename, { nextAttemptAt: currentTime + intervalMs, page });
    return say(changes.length ? 'changed' : 'unchanged',
      changes.length ? '检查到官方新闻索引变化，核验结果已留存。' : '官方新闻索引核验完成，未发现新条目。',
      { source, online: false, changes, checked: [endpoint], metrics: { indexed: rows.length, fetchedAt: page.fetched_at } });
  });

  const wiki = context => effect(context, 'Star Citizen Wiki', async () => {
    if (!projectRoot || config.wiki?.enabled !== true) return say('deferred', 'Wiki 单次采集尚未启用。');
    const location = await stateSubdirectory(await state(), 'wiki-collector');
    const script = path.join(projectRoot, 'wiki-version-refresh.mjs');
    const { refreshWikiVersions } = await import(pathToFileURL(script).href);
    const prior = await optional(() => json(path.join(location, 'state.json'))) ||
      await optional(() => json(path.join(projectRoot, wikiPath)));
    context.progress?.('按现有退避和请求限额检查已确认 LIVE 构建');
    const fetcher = (input, init = {}) => {
      const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
      ensure(url.origin === 'https://api.star-citizen.wiki' && !url.username && !url.password, 'Wiki 采集请求超出允许来源。');
      const signals = [context.signal, init.signal].filter(Boolean);
      return fetch(input, { ...init, redirect: 'error',
        ...(signals.length ? { signal: AbortSignal.any(signals) } : {}) });
    };
    const wait = async (delay, value, opts = {}) => {
      const { setTimeout } = await import('node:timers/promises');
      const signals = [context.signal, opts.signal].filter(Boolean);
      return setTimeout(delay, value, signals.length ? { ...opts, signal: AbortSignal.any(signals) } : opts);
    };
    const cache = await refreshWikiVersions({
      root: projectRoot, stateDirectory: location, intervalMs: () => 6 * 3_600_000, force: false, fetcher, wait,
    });
    context.signal?.throwIfAborted();
    const metrics = { checkedAt: cache.checkedAt ?? prior?.checkedAt ?? null, retryAt: cache.retryAt ?? null,
      state: cache.status, confirmedBuild: cache.confirmedBuild ?? prior?.confirmedBuild ?? null };
    if (cache.status === 'stale') return say('failed', 'Wiki 检查未成功，保留上次可用缓存。',
      { source: 'Star Citizen Wiki', failed: [cache.errorReason], metrics, online: false });
    if (cache.status === 'skipped' && prior?.successfulAt && !cache.retryAt && prior.status !== 'stale') {
      return say('unchanged', '沿用本刷新间隔内成功核验的 Wiki 资料。', {
        source: 'Star Citizen Wiki', checked: [prior.confirmedBuild], metrics, online: false });
    }
    if (!['current', 'updated', 'candidate'].includes(cache.status)) return say('deferred', 'Wiki 本轮未完成新核验，保留已有记录。',
      { source: 'Star Citizen Wiki', checked: [cache.status], metrics, online: false });
    const diff = [];
    if (!equal(prior?.candidates || [], cache.candidates || [])) diff.push({ entry: 'LIVE 候选', field: 'candidates',
      before: prior?.candidates || [], after: cache.candidates || [], source: cache.source });
    if (!equal(prior?.wikiChangelog ?? null, cache.wikiChangelog ?? null)) diff.push({
      entry: 'Wiki 构建日志', field: 'wikiChangelog', before: prior?.wikiChangelog?.toBuild ?? null,
      after: cache.wikiChangelog?.toBuild ?? null, source: cache.source });
    if (!equal(prior?.comparison ?? null, cache.comparison ?? null)) diff.push({ entry: '构建资料差异', field: 'builds',
      before: prior?.comparison?.toBuild ?? null, after: cache.comparison?.toBuild ?? null, source: cache.source,
      counts: cache.comparison?.counts });
    return say(diff.length ? 'changed' : 'unchanged', diff.length ? '获得新的 Wiki 证据，未切换正式资料。' : 'Wiki 核验完成，未取得新差异。',
      { source: 'Star Citizen Wiki', metrics, changes: diff, checked: [cache.confirmedBuild], online: false });
  });

  const events = context => effect(context, '活动日期', async () => {
    const now = Date.now();
    const checkedAt = new Date(now).toISOString();
    const source = 'RSI 官方公告与活动目录';
    const stateRoot = config.stateDirectory || config.stateDir ? await state() : null;
    const [eventFile, releases, recentNews, directNews, bundled, runtimeNotes, activityEvidence, registry, versions] = await Promise.all([
      config.eventsFile ? json(path.resolve(config.eventsFile)) : projectRoot && optional(() => json(path.join(projectRoot, eventPath))),
      projectRoot && optional(() => json(path.join(projectRoot, releasePath))),
      stateRoot && optional(() => json(path.join(stateRoot, 'news-evidence', 'current.json'))),
      stateRoot && optional(() => json(path.join(stateRoot, 'rsi-news-candidate.json'))),
      projectRoot && optional(() => json(path.join(projectRoot, newsPath))),
      config.officialEvents?.enabled && config.officialEvents.publishSnapshot ? optional(() => json(path.resolve(config.officialEvents.publishSnapshot))) : null,
      stateRoot && optional(() => json(path.join(stateRoot, 'activity-source-evidence.json'))),
      stateRoot && optional(() => json(path.join(stateRoot, 'official-source-registry.json'))),
      stateRoot && optional(() => json(path.join(stateRoot, 'official-version-candidate.json'))),
    ]);
    const items = eventFile ? eventItems(eventFile) : [];
    let reviewed = [...(eventFile ? [] : reviewedActivityEvidence(releases, now, officialUrl)),
      ...reviewedRestockEvidence(runtimeNotes, now)];
    const sourceKey = url => /\/comm-link\/[^/]+\/(\d+)-/.exec(url.pathname)?.[1] ?? url.pathname;
    const inputUrls = items.flatMap(event => [event.sourceUrl, ...(Array.isArray(event.relatedSources) ? event.relatedSources : [])]);
    const reviewedPages = new Set(inputUrls
      .map(officialUrl).filter(Boolean).map(sourceKey));
    const page = [recentNews?.page, directNews, bundled].filter(Boolean)
      .sort((a, b) => (Date.parse(b.fetched_at) || 0) - (Date.parse(a.fetched_at) || 0))[0];
    const recent = page && now >= Date.parse(page.fetched_at) && now - Date.parse(page.fetched_at) < 7 * 86_400_000;
    const discoveries = recent ? newsItems(page).filter(row =>
      /\b(?:IAE|Intergalactic Aerospace Expo|Invictus|Ship Showdown|Luminalia|CitizenCon|Foundation Festival|Free Fly|Patch Notes|Public Test Universe|Kraken|Marauder|Drake|new ships?|limited stock|limited sale)\b/i
        .test(row.title) && !reviewedPages.has(sourceKey(new URL(row.url)))).slice(0, 10)
      .map(row => ({ id: row.id, title: row.title, status: 'pending', source: row.url,
        publishedAt: row.published_at, checkedAt: page.fetched_at })) : [];
    const documents = activityDocuments(activityEvidence, now);
    const assessments = discoveries.map(candidate => verifyActivityCandidate(candidate, { documents, reviewed, registry, versions, now }));
    const discoveredKeys = new Set(discoveries.map(row => activitySourceKey(row.source)));
    reviewed = [...reviewed.filter(item => !item.sourcePaths.some(url => discoveredKeys.has(activitySourceKey(url)))),
      ...assessments.filter(item => item.verification.status === 'verified')];
    const unresolved = assessments.filter(item => item.verification.status !== 'verified');
    const candidates = unresolved.map(item => item.row);
    if (!items.length && !reviewed.length && !candidates.length) {
      return say('pending', '等待可核实的活动日历或近期官方公告线索。', {
        source, retryable: false, online: false,
        verification: [{ item: '活动日历', sourceName: source, sourceUrl: null,
          method: '复核现有活动目录、LIVE 版本档案和已缓存的官方新闻索引。',
          status: 'pending', detail: '没有可配对的活动日期证据。', checkedAt }],
      });
    }
    const counts = Object.create(null);
    const checks = items.map(event => {
      const expected = ['postponed', 'cancelled'].includes(event.status) ? event.status
        : event.endsAt && Date.parse(event.endsAt) <= now ? 'ended'
        : event.startsAt && Date.parse(event.startsAt) <= now ? 'active'
        : event.startsAt ? 'announced' : 'pending';
      counts[expected] = (counts[expected] || 0) + 1;
      return { id: event.id, title: event.title, recorded: event.status, expected,
        source: event.sourceUrl, checkedAt: event.checkedAt };
    });
    for (const { row } of reviewed) { const key = row.expected || row.scope || 'verified'; counts[key] = (counts[key] || 0) + 1; }
    const due = checks.filter(row => row.expected !== row.recorded);
    const pending = checks.filter(row => row.expected === 'pending');
    const waiting = due.length || pending.length || candidates.length;
    const verification = [
      ...checks.map(row => ({ item: row.title, sourceName: 'RSI 公告与项目活动日历', sourceUrl: row.source,
        method: '读取已核验的活动日期，比对当前时间与已记录状态。',
        status: row.expected === 'pending' || row.expected !== row.recorded ? 'pending' : 'verified',
        detail: row.expected === 'pending' ? '活动开始时间尚无已核验证据。'
          : row.expected !== row.recorded ? '时间证据已读取，页面记录的活动状态需要更新。' : '活动状态与已核验的日期范围一致。',
        checkedAt })),
      ...reviewed.map(item => item.verification),
      ...unresolved.map(item => item.verification),
    ];
    return say(waiting ? 'pending' : 'unchanged',
      due.length ? '活动状态需核对对应页面后更新。'
        : candidates.length ? '已交叉核对已有正文、官方排期和页面记录；仍有 ' + candidates.length + ' 条缺少具体字段或存在冲突。'
        : pending.length ? '部分活动日期仍待公布。' : '已交叉核对活动日期、官方正文与已保存记录；本轮没有新增待核项。',
      { source, checked: [...checks, ...reviewed.map(item => item.row), ...candidates], verification,
        ...(waiting ? { retryable: false, pending: [
          ...due.map(row => row.title + ' · 核对页面上的活动状态'),
          ...pending.map(row => row.title + ' · 活动开始时间尚缺明确证据'),
          ...unresolved.map(item => item.row.title + ' · ' + item.verification.detail),
        ] } : {}),
        metrics: { ...counts, awaitingEvidence: candidates.length, verifiedEvidence: reviewed.length,
          independentDocuments: new Set(documents.map(row => activitySourceKey(row.sourceUrl))).size,
          conflicts: unresolved.filter(item => item.conflicts?.length).length }, online: false });
  });

  const health = context => effect(context, '本机与站点健康', async () => {
    const dir = projectRoot || await state();
    const disk = await statfs(dir);
    const total = disk.blocks * disk.bsize;
    const free = disk.bavail * disk.bsize;
    const usage = total ? Math.round((1 - free / total) * 100) : null;
    const metrics = { diskFreeBytes: free, diskTotalBytes: total, diskUsedPercent: usage,
      memoryTotalBytes: totalmem(), memoryFreeBytes: freemem(), logicalCpu: availableParallelism(),
      loadAverage: process.platform === 'win32' ? null : loadavg(),
      diskLevel: usage >= 95 ? 'critical' : usage >= 90 ? 'warning' : usage >= 80 ? 'notice' : 'normal' };
    const checked = ['本机磁盘、内存与 CPU'];
    const failed = [];
    if (projectRoot && config.health?.checkProjectDatabase === true) {
      let database;
      try {
        database = new DatabaseSync(path.join(projectRoot, 'storage', 'library.sqlite'), { readOnly: true });
        const readable = database.prepare("SELECT 1 AS ok FROM sqlite_schema WHERE type='table' AND name='meta'").get();
        ensure(readable?.ok === 1, '资料库缺少 meta 表');
        checked.push('百科资料库只读查询');
      } catch { failed.push('百科资料库只读查询'); }
      finally { database?.close(); }
    }
    if (config.health?.systemd === true && process.platform === 'linux') {
      const wikiOwner = config.productionWiki?.enabled ? 'dsa-ops-v03.service' : 'dsa-wiki-refresh.service';
      for (const unit of ['dsa.service', 'caddy.service', wikiOwner, 'dsa-backup.timer']) {
        context.signal?.throwIfAborted();
        try {
          const { stdout } = await executable('/usr/bin/systemctl', ['show', unit, '-p', 'ActiveState', '-p',
            'NRestarts', '-p', 'LastTriggerUSec'], { timeout: 5000, maxBuffer: 16384, signal: context.signal });
          const state = Object.fromEntries(stdout.trim().split('\n').map(line => line.split(/=(.*)/).slice(0, 2)));
          checked.push({ unit, state: state.ActiveState ?? '未知', restarts: state.NRestarts ?? null,
            lastTriggered: state.LastTriggerUSec ?? null });
          if (state.ActiveState !== 'active') failed.push(unit);
        } catch (error) {
          if (context.signal?.aborted) throw error;
          failed.push(unit);
        }
      }
    }
    if (!config.publicOrigin) return say('deferred', '本机磁盘已检查，公网地址和服务器内部状态尚未核验。',
      { metrics, checked, failed: [...failed, '公网未配置'] });
    let site;
    try {
      site = await getPublic(absoluteUrl(config.publicOrigin),
        { path: '/api/health', format: 'json', expectedOk: true }, context.signal);
    } catch (error) {
      if (context.signal?.aborted) throw error;
      return say('failed', '公网探测未完成，请查看已独立核验的内部项目。', { metrics, checked, failed: [...failed, '公网连接'] });
    }
    if (!site.valid) failed.push(site.path);
    return say(failed.length ? 'failed' : 'unchanged', failed.length ? '部分健康检查未通过。'
      : '本机资源和已配置的健康项目通过检查。',
      { checked: [...checked, site], failed, metrics });
  });

  const pages = context => effect(context, '公开页面', async () => {
    if (!config.publicOrigin) return say('deferred', '没有配置公开站点地址。');
    const origin = absoluteUrl(config.publicOrigin);
    const entries = config.pageChecks || pageDefaults;
    ensure(Array.isArray(entries) && entries.length > 0 && entries.length <= 12, '页面检查数量超出限制。');
    const checked = [], failed = [];
    for (const entry of entries) {
      context.signal?.throwIfAborted();
      ensure(entry && ['html', 'json'].includes(entry.format), '页面检查格式无效。');
      context.progress?.('检查公开入口 ' + entry.path);
      try {
        const row = await getPublic(origin, entry, context.signal);
        checked.push(row);
        if (!row.valid) failed.push(row.path);
      } catch (error) {
        if (context.signal?.aborted) throw error;
        failed.push(entry.path);
      }
    }
    return say(failed.length ? 'failed' : 'unchanged',
      failed.length ? '部分公开入口无法取得可验证的响应。' : '配置的公开入口均有可验证响应。',
      { checked, failed, metrics: { requested: entries.length, failures: failed.length } });
  });

  const backup = context => effect(context, '机器备份', async () => {
    if (!config.backupDirectory) return say('deferred', '未配置可读取的既有备份目录。');
    const dir = path.resolve(config.backupDirectory);
    const entries = (await fs.readdir(dir, { withFileTypes: true })).filter(entry =>
      entry.isFile() && /^feedback-\d{8}-\d{4,6}\.sqlite$/.test(entry.name)).map(entry => entry.name).sort().reverse();
    if (!entries.length) return say('failed', '未找到反馈库快照。');
    const latest = path.join(dir, entries[0]);
    const stat = await fs.lstat(latest);
    ensure(stat.size > 0 && stat.size <= 64 * 1024 * 1024, '反馈库快照大小超出安全检查范围。');
    ensure(process.platform === 'win32' || (stat.mode & 0o077) === 0, '反馈库快照对其他用户开放。');
    const database = new DatabaseSync(latest, { readOnly: true });
    try {
      const result = database.prepare('PRAGMA integrity_check').all();
      ensure(result.length === 1 && result[0].integrity_check === 'ok', '反馈库快照完整性检查失败。');
      const tables = database.prepare("SELECT COUNT(*) AS count FROM sqlite_schema WHERE type='table' AND name IN ('quotes','flags')").get();
      ensure(tables.count === 2, '反馈库快照缺少关键表。');
    } finally { database.close(); }
    const age = Date.now() - stat.mtimeMs;
    const newestAt = stat.mtime.toISOString();
    return say(age > 36 * 3_600_000 ? 'failed' : 'unchanged',
      age > 36 * 3_600_000 ? '最近可读反馈库备份已超过 36 小时。' : '最近的反馈库快照通过只读完整性与关键表检查。',
      { checked: ['反馈快照完整性', 'quotes', 'flags'], metrics: { newestAt, bytes: stat.size } });
  });

  const retention = context => effect(context, '运维临时文件', async () => {
    if (config.retention?.enabled !== true) return say('deferred', '运维临时文件整理未启用。');
    const target = await state();
    const directory = path.join(target, 'scratch');
    const exists = await optional(() => fs.realpath(directory));
    if (!exists) return say('unchanged', '运维暂存目录暂无可整理资料。');
    ensure(exists === directory, '暂存目录不能通过链接指向别处。');
    const days = config.retention.minAgeDays ?? 3;
    ensure(Number.isInteger(days) && days >= 1, '保留期限必须是大于零的天数。');
    const cutoff = Date.now() - days * 86_400_000;
    const changes = [], failed = [];
    const entries = await fs.opendir(directory);
    for await (const file of entries) {
      context.signal?.throwIfAborted();
      if (!file.isFile() || !managedTemporary.test(file.name)) continue;
      if (changes.length + failed.length >= 200) break;
      const location = path.join(directory, file.name);
      const stat = await optional(() => fs.lstat(location));
      if (!stat?.isFile() || stat.mtimeMs >= cutoff) continue;
      try {
        if (context.mode === 'apply') {
          const quarantine = await stateSubdirectory(target, 'quarantine');
          const moved = path.join(quarantine, file.name);
          await fs.link(location, moved);
          try { await fs.unlink(location); }
          catch (error) {
            await fs.unlink(moved).catch(() => {});
            throw error;
          }
        }
        changes.push({ entry: file.name, field: '位置', before: '暂存', after: '保留区', bytes: stat.size });
      } catch {
        failed.push(file.name);
      }
    }
    return say(failed.length ? 'failed' : changes.length ? 'changed' : 'unchanged',
      failed.length ? '部分临时文件无法安全移入保留区。' : changes.length
        ? (context.mode === 'apply' ? '旧运维临时文件已移入可恢复保留区，磁盘空间未释放。' : '已预览可移入保留区的文件。')
        : '没有达到整理条件的运维临时文件。',
      { changes, failed, metrics: { moved: context.mode === 'apply' ? changes.length : 0, freedBytes: 0 } });
  });
  return { incremental, news, wiki, events, health, pages, backup, retention };
}

export async function restoreRetained(config, name) {
  assert(typeof name === 'string' && managedTemporary.test(name), '只能恢复本工具管理的临时文件。');
  const target = await isolatedState(config, config.projectRoot ? path.resolve(config.projectRoot) : null);
  const scratch = await stateSubdirectory(target, 'scratch');
  const quarantine = await stateSubdirectory(target, 'quarantine');
  const source = path.join(quarantine, name);
  const info = await fs.lstat(source);
  ensure(info.isFile() && !info.isSymbolicLink(), '保留区文件无效。');
  const restored = path.join(scratch, name);
  await fs.link(source, restored);
  try { await fs.unlink(source); }
  catch (error) { await fs.unlink(restored).catch(() => {}); throw error; }
  return { name, bytes: info.size };
}

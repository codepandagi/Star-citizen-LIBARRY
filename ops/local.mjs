import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadSshTunnelConfig, createSshTunnel } from './ssh-tunnel.mjs';

const directory = path.dirname(fileURLToPath(import.meta.url));
export const localDashboardProduct = 'dsa-ops-local';
const probeHours = ['01:00', '09:00', '17:00'];
const beijing = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short',
});
const maxHistory = 2000;
const maxLogsPerRun = 500;
const staleMilliseconds = 10000;
const acceptedActions = new Set(['run', 'preview', 'retry', 'cancel', 'pause', 'resume', 'configure', 'restore']);
const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/style.css', ['style.css', 'text/css; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
]);
const emptyProbe = { status: 'unconfigured', checkedAt: null, statusCode: null, durationMs: null, checks: [] };

class LocalError extends Error {
  constructor(code, message, status = 503, details = null) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function endpoint(value, loopbackHttp = false) {
  const url = new URL(value);
  const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(loopbackHttp && loopback && url.protocol === 'http:')) {
    throw new Error('管理连接须使用 HTTPS 或接到本机的受保护隧道。公网检查须使用 HTTPS。');
  }
  if (url.username || url.password || url.search || url.hash) throw new Error('连接地址不得内嵌登录信息、查询参数或片段。');
  return url;
}

export function loadLocalConfig(env = process.env) {
  const stateDir = env.DSA_OPS_LOCAL_STATE_DIR || path.join(env.LOCALAPPDATA || os.homedir(), 'DSA-Ops');
  const configFile = env.DSA_OPS_LOCAL_CONFIG || path.join(stateDir, 'config.json');
  let file = {};
  try {
    file = JSON.parse(readFileSync(configFile, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    if (error.code !== 'ENOENT') throw new Error('本机配置文件无法读取。请检查文件权限和 JSON 格式。');
  }
  const port = Number(env.DSA_OPS_LOCAL_PORT || file.port || 8765);
  const pollMinutes = Number(file.pollMinutes ?? 5);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('本机端口须在 1024 至 65535 范围内。');
  if (!Number.isInteger(pollMinutes) || pollMinutes < 1 || pollMinutes > 60) throw new Error('本机同步间隔须在 1 至 60 分钟范围内。');
  const remoteSetting = env.DSA_OPS_REMOTE_URL || file.remoteUrl || '';
  const remoteUrl = remoteSetting ? endpoint(remoteSetting, true) : null;
  let token = (env.DSA_OPS_REMOTE_TOKEN || '').trim();
  if (remoteUrl && !token && file.remoteTokenFile) {
    try {
      token = readFileSync(path.resolve(path.dirname(configFile), file.remoteTokenFile), 'utf8').trim();
    } catch {
      throw new Error('无法读取本机管理令牌文件。请检查文件路径和权限。');
    }
  }
  if (remoteUrl && (!token || /[\r\n]/.test(token))) throw new Error('设置管理连接后须提供有效的本机管理令牌。');
  const urls = file.publicUrls ?? [];
  if (!Array.isArray(urls) || urls.length > 4) throw new Error('可配置最多四个公开检查地址。');
  const publicUrls = urls.map(({ label, url }) => ({ label: String(label || '公开页面').slice(0, 80), url: endpoint(url) }));
  const sshTunnel = loadSshTunnelConfig(file.sshTunnel, { remoteUrl, configDir: path.dirname(configFile) });
  return { stateDir, configFile, port, pollMinutes, remoteUrl, token, publicUrls, sshTunnel };
}

function openCache(filename) {
  const db = new DatabaseSync(filename);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000;');
  db.exec('CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL);'
    + 'CREATE TABLE IF NOT EXISTS runs (id INTEGER PRIMARY KEY, record TEXT NOT NULL, detail TEXT, detail_key TEXT);'
    + 'CREATE TABLE IF NOT EXISTS probes (checked_at TEXT PRIMARY KEY, result TEXT NOT NULL);');
  const meta = db.prepare('SELECT value FROM metadata WHERE key=?');
  const setMeta = db.prepare('INSERT INTO metadata VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  const putRun = db.prepare('INSERT INTO runs(id,record) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET record=excluded.record');
  const putDetail = db.prepare('INSERT INTO runs VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET detail=excluded.detail,detail_key=excluded.detail_key');
  const detailById = db.prepare('SELECT detail FROM runs WHERE id=?');
  const pendingDetails = db.prepare('SELECT id,record,detail_key FROM runs ORDER BY id DESC LIMIT ?');
  const runById = db.prepare('SELECT record FROM runs WHERE id=?');
  const range = db.prepare('SELECT min(id) AS earliestId, max(id) AS latestId FROM runs');
  const metrics = db.prepare('SELECT count(*) AS runs, count(detail) AS detailCount FROM runs');
  const putProbe = db.prepare('INSERT OR REPLACE INTO probes VALUES (?,?)');
  const latestProbes = db.prepare('SELECT result FROM probes ORDER BY checked_at DESC LIMIT 12');
  return {
    close: () => db.close(),
    get: (key, fallback = null) => {
      const entry = meta.get(key);
      return entry ? JSON.parse(entry.value) : fallback;
    },
    set: (key, value) => setMeta.run(key, JSON.stringify(value)),
    putRuns: (items) => {
      db.exec('BEGIN IMMEDIATE');
      try {
        for (const item of items) putRun.run(item.id, JSON.stringify(item));
        db.exec('DELETE FROM runs WHERE id IN (SELECT id FROM runs ORDER BY id DESC LIMIT -1 OFFSET ' + maxHistory + ')');
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
    runPage({ firstAfter, cursor, limit, filters }) {
      const ascending = firstAfter !== null;
      const position = ascending ? firstAfter : (cursor ?? Number.MAX_SAFE_INTEGER);
      const predicates = [ascending ? 'id>?' : 'id<?'];
      const parameters = [position];
      const add = (predicate, value) => { predicates.push(predicate); parameters.push(value); };
      if (filters.kind) add("json_extract(record,'$.kind')=?", filters.kind);
      if (filters.state) add("json_extract(record,'$.status')=?", filters.state);
      if (filters.trigger) add("json_extract(record,'$.trigger')=?", filters.trigger);
      const day = "date(json_extract(record,'$.plannedAt'), '+8 hours')";
      if (filters.dateFrom) add(day + '>=?', filters.dateFrom);
      if (filters.dateTo) add(day + '<=?', filters.dateTo);
      if (filters.query) add("instr(lower(record || coalesce(detail,'')),?)>0", filters.query.toLowerCase());
      const sql = 'SELECT record FROM runs WHERE ' + predicates.join(' AND ')
        + ' ORDER BY id ' + (ascending ? 'ASC' : 'DESC') + ' LIMIT ?';
      const rows = db.prepare(sql).all(...parameters, limit + 1);
      const items = rows.slice(0, limit).map(row => JSON.parse(row.record));
      return { items, nextCursor: rows.length > limit ? items.at(-1).id : null, ...range.get() };
    },
    putDetail: (id, result, revision) => {
      const json = JSON.stringify(result);
      putDetail.run(id, json, json, revision);
    },
    detail: id => JSON.parse(detailById.get(id)?.detail ?? 'null'),
    run: id => JSON.parse(runById.get(id)?.record ?? 'null'),
    pendingDetails: count => pendingDetails.all(count).map(row => ({ ...row, record: JSON.parse(row.record) })),
    metrics: () => metrics.get(),
    putProbe: result => {
      putProbe.run(result.checkedAt, JSON.stringify(result));
      db.exec('DELETE FROM probes WHERE checked_at IN (SELECT checked_at FROM probes ORDER BY checked_at DESC LIMIT -1 OFFSET 90)');
    },
    probes: () => latestProbes.all().map(row => JSON.parse(row.result)),
  };
}

function safeContent(value, token) {
  if (Array.isArray(value)) return value.map(item => safeContent(item, token));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([key]) => (
      !/^(?:authorization|proxy-authorization|cookie|(?:set-)?cookie|(?:access|refresh|api|csrf|remote)[_-]?(?:token|key)|token|password|passwd|secret|private[_-]?key|database[_-]?url)$/i.test(key)
    )).map(([key, field]) => [key, safeContent(field, token)]));
  }
  if (typeof value !== 'string') return value;
  let clean = token ? value.replaceAll(token, '[已隐藏]') : value;
  clean = clean.replace(/\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{6,}/gi, '[已隐藏]')
    .replace(/(?:-----BEGIN [A-Z ]*PRIVATE KEY-----)[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----)/g, '[已隐藏]')
    .replace(/\b(?:https?|postgres(?:ql)?|mysql):\/\/[^/\s@]+:[^/\s@]+@/gi, match => match.split('://')[0] + '://[已隐藏]@')
    .replace(/(\b(?:password|passwd|token|api[_-]?key|secret|authorization|cookie)\s*[=:]\s*)[^\s&;"']+/gi, '$1[已隐藏]');
  return clean;
}

async function limitedJson(response) {
  if (!response.body) throw new Error('Empty response');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2 * 1024 * 1024) {
      await reader.cancel();
      throw new Error('Oversized response');
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function queryInteger(value, name, minimum, maximum) {
  const result = Number(value);
  if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(result) || result < minimum || result > maximum) {
    throw new LocalError('INVALID_QUERY', name + ' 的数值无效。', 400);
  }
  return result;
}

const recordId = value => queryInteger(value, '任务编号', 1, Number.MAX_SAFE_INTEGER - 1);
const resultId = value => Number.isSafeInteger(value) && value > 0;
function listFilters(params) {
  const filters = {};
  for (const key of ['kind', 'state', 'trigger']) {
    const value = params.get(key);
    if (!value) continue;
    if (!/^[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(value)) throw new LocalError('INVALID_QUERY', '任务筛选值无效。', 400);
    filters[key] = value;
  }
  for (const key of ['dateFrom', 'dateTo']) {
    const value = params.get(key);
    if (!value) continue;
    const date = new Date(value + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new LocalError('INVALID_QUERY', '任务筛选日期无效。', 400);
    }
    filters[key] = value;
  }
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    throw new LocalError('INVALID_QUERY', '开始日期须早于或等于结束日期。', 400);
  }
  const query = params.get('query')?.trim();
  if (query) filters.query = query.slice(0, 102);
  return filters;
}

function detailRevision(record) {
  return JSON.stringify([record.status, record.finishedAt, record.startedAt, record.updatedAt, record.summary, record.steps]);
}

export function createLocalDashboard(config, {
  fetchImpl = globalThis.fetch, now = () => new Date(), database = null, uiDir = path.join(directory, 'ui'),
  createTunnel = createSshTunnel,
} = {}) {
  if (!database) mkdirSync(config.stateDir, { recursive: true, mode: 0o700 });
  const cache = openCache(database ?? path.join(config.stateDir, 'local-history.sqlite'));
  let synchronization;
  let probing;
  let clock;
  let lastReadAttempt = -Infinity;
  let remoteError = cache.get('remoteError');
  let online = false;
  const iso = () => now().toISOString();
  const configured = Boolean(config.remoteUrl);
  const publicConfigured = Boolean(config.publicUrls.length);
  const tunnel = config.sshTunnel ? createTunnel(config.sshTunnel, {
    remoteUrl: config.remoteUrl, token: config.token, fetchImpl, now: () => now().getTime(),
    onConnected: () => { void sync({ force: true }); },
    onDisconnected: () => markConnectionFailure(new LocalError('REMOTE_UNREACHABLE', '管理连接已中断，后台正在自动恢复。')),
  }) : null;
  const status = () => {
    const metrics = cache.metrics();
    const probes = cache.probes();
    const publicProbe = publicConfigured
      ? (probes[0] ?? { ...emptyProbe, status: 'pending' })
      : emptyProbe;
    return {
      mode: configured ? (online ? 'connected' : 'offline') : 'unconfigured',
      readOnly: !configured || !online,
      lastSyncAt: cache.get('lastSyncAt'),
      lastAttemptAt: cache.get('lastAttemptAt'),
      remoteError: configured ? remoteError : null,
      syncing: Boolean(synchronization),
      connection: tunnel ? tunnel.status() : { state: configured ? 'manual' : 'disabled' },
      cache: { ...metrics, hasHistory: Boolean(cache.get('lastSyncAt') || metrics.runs), gap: cache.get('gap') },
      publicProbe,
      publicProbeHistory: probes,
    };
  };

  async function remote(resource, action) {
    if (!configured) throw new LocalError('REMOTE_UNCONFIGURED', '尚未配置管理连接。');
    const base = new URL(config.remoteUrl);
    base.pathname = base.pathname.replace(/\/?$/, '/');
    const url = new URL(resource.slice(1), base);
    const headers = { Authorization: 'Bearer ' + config.token, Accept: 'application/json' };
    if (action) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await fetchImpl(url, {
        method: action ? 'POST' : 'GET',
        headers, body: action ? JSON.stringify(action) : undefined,
        signal: AbortSignal.timeout(5000), redirect: 'error',
      });
    } catch {
      tunnel?.wake();
      if (action) throw new LocalError('ACTION_UNCERTAIN', '管理连接中断，无法确认任务是否启动。请先刷新并核对任务记录。');
      throw new LocalError('REMOTE_UNREACHABLE', '本机当前无法连接服务器管理接口。');
    }
    if (response.status === 401 || response.status === 403) {
      await response.body?.cancel();
      throw new LocalError('REMOTE_AUTH', '服务器拒绝管理连接。请核对本机令牌和服务器访问设置。');
    }
    if (!action && response.status === 404) {
      await response.body?.cancel();
      throw new LocalError('REMOTE_NOT_FOUND', '服务器未保留该条记录或管理路径不正确。', 404);
    }
    if (!response.ok && (!action || response.status >= 500)) {
      await response.body?.cancel();
      if (action) throw new LocalError('ACTION_UNCERTAIN', '服务器返回异常，无法确认任务结果。请先核对任务记录。');
      throw new LocalError('REMOTE_RESPONSE', '服务器管理接口暂时无法提供有效记录。');
    }
    let payload;
    try {
      payload = safeContent(await limitedJson(response), config.token);
      if (payload === null || typeof payload !== 'object') throw new Error('Invalid response');
    } catch {
      if (action) throw new LocalError('ACTION_UNCERTAIN', '未收到可确认的任务响应。请先核对任务记录。');
      throw new LocalError('REMOTE_RESPONSE', '服务器管理接口返回的记录无法读取。');
    }
    if (!response.ok) throw new LocalError('ACTION_REJECTED', '服务器未接受本次操作。', response.status, payload);
    return payload;
  }

  function markConnectionFailure(error) {
    online = false;
    remoteError = error instanceof LocalError ? { code: error.code, message: error.message }
      : { code: 'SYNC_FAILED', message: '本机运维记录同步失败。请稍后重试并检查本机记录目录。' };
    cache.set('remoteError', remoteError);
  }

  async function readRuns(query) {
    const next = await remote('/api/runs?' + query);
    if (!Array.isArray(next.items) || next.items.some(item => !resultId(item?.id))) {
      throw new LocalError('REMOTE_RESPONSE', '服务器管理接口返回的任务列表无法读取。');
    }
    return next;
  }

  async function readDetail(id, revision, afterLog = 0, logLimit = 100) {
    const detail = await remote('/api/runs/' + id + '?afterLog=' + afterLog + '&logLimit=' + logLimit);
    if (detail.id !== id || !Array.isArray(detail.logs)) {
      throw new LocalError('REMOTE_RESPONSE', '服务器管理接口返回的任务详情无法读取。');
    }
    const previous = cache.detail(id);
    const knownLogs = previous?.logs ?? [];
    const byId = new Map([...knownLogs, ...detail.logs].filter(entry => resultId(entry.id)).map(entry => [entry.id, entry]));
    const allLogs = [...byId.values()].sort((left, right) => left.id - right.id);
    const reachesKnownEnd = (!knownLogs.length || (detail.logs.at(-1)?.id ?? afterLog) >= knownLogs.at(-1).id);
    cache.putDetail(id, {
      ...detail, logs: allLogs.slice(-maxLogsPerRun),
      nextLogCursor: reachesKnownEnd ? detail.nextLogCursor : previous.nextLogCursor,
      locallyTrimmedLogs: previous?.locallyTrimmedLogs === true || allLogs.length > maxLogsPerRun,
    }, revision);
    return detail;
  }

  function localLogPage(data, afterLog, limit) {
    const available = data.logs.filter(entry => entry.id > afterLog);
    const logs = available.slice(0, limit);
    return {
      ...data, logs,
      nextLogCursor: available.length > limit ? logs.at(-1).id : null,
      moreLogsOnServer: Boolean(data.nextLogCursor),
    };
  }

  function noteGap(first, last) {
    if (first > last) return;
    const current = cache.get('gap');
    cache.set('gap', { first: Math.min(first, current?.first ?? first), last: Math.max(last, current?.last ?? last) });
  }

  async function reconcile(summary, activities) {
    const newest = await readRuns('limit=50');
    const start = cache.get('newestSyncedId');
    if (start !== null) {
      let marker = start;
      if (resultId(newest.earliestId) && newest.earliestId > marker + 1) noteGap(marker + 1, newest.earliestId - 1);
      for (let page = 0; page < 10; page++) {
        const recent = await readRuns('after=' + marker + '&limit=100');
        const inOrder = [...recent.items].sort((left, right) => left.id - right.id);
        if (inOrder.length && inOrder[0].id <= marker) {
          throw new LocalError('REMOTE_RESPONSE', '服务器没有按编号返回新增任务，本机仍保留上次同步记录。');
        }
        for (const item of inOrder) {
          if (item.id > marker + 1) noteGap(marker + 1, item.id - 1);
          marker = item.id;
        }
        cache.putRuns(inOrder);
        cache.set('newestSyncedId', marker);
        if (!recent.nextCursor && inOrder.length < 100) break;
        if (!inOrder.length) break;
      }
    } else if (newest.items.length) {
      cache.set('newestSyncedId', Math.max(...newest.items.map(item => item.id)));
    }
    cache.putRuns(newest.items);
    cache.set('summary', summary);
    cache.set('activities', activities);

    const pending = cache.pendingDetails(maxHistory).filter(row => row.detail_key !== detailRevision(row.record)).slice(0, 12);
    let detailError;
    for (let index = 0; index < pending.length; index += 4) {
      await Promise.all(pending.slice(index, index + 4).map(async ({ id, record }) => {
        try {
          await readDetail(id, detailRevision(record));
        } catch (error) {
          if (error.status !== 404) detailError ??= error;
        }
      }));
    }
    if (detailError) throw detailError;
  }

  function sync({ force = false } = {}) {
    if (!configured) return Promise.resolve();
    if (synchronization) return synchronization;
    if (!force && now().getTime() - lastReadAttempt < staleMilliseconds) return Promise.resolve();
    lastReadAttempt = now().getTime();
    cache.set('lastAttemptAt', iso());
    synchronization = (async () => {
      try {
        const [summary, activities] = await Promise.all([remote('/api/summary'), remote('/api/activities')]);
        await reconcile(summary, activities);
        cache.set('lastSyncAt', iso());
        remoteError = null;
        online = true;
      } catch (error) {
        markConnectionFailure(error);
      } finally {
        cache.set('remoteError', remoteError);
      }
    })().finally(() => { synchronization = null; });
    return synchronization;
  }

  function probe() {
    if (!publicConfigured) return Promise.resolve(emptyProbe);
    if (probing) return probing;
    probing = (async () => {
      const checks = await Promise.all(config.publicUrls.map(async ({ label, url }) => {
        const started = performance.now();
        let statusCode = null;
        let healthy = false;
        try {
          const response = await fetchImpl(url, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
          statusCode = response.status;
          healthy = response.ok;
          await response.body?.cancel();
        } catch {
          healthy = false;
        }
        return { label, status: healthy ? 'healthy' : 'unavailable', statusCode, durationMs: Math.round(performance.now() - started) };
      }));
      const { statusCode, durationMs } = checks[0];
      const result = {
        status: checks.every(check => check.status === 'healthy') ? 'healthy' : 'unavailable',
        checkedAt: iso(), statusCode, durationMs, checks,
      };
      cache.putProbe(result);
      return result;
    })().finally(() => { probing = null; });
    return probing;
  }

  function scheduledProbe() {
    const slot = beijing.format(now());
    if (publicConfigured && probeHours.some(hour => slot.endsWith(hour)) && cache.get('lastProbeSlot') !== slot) {
      cache.set('lastProbeSlot', slot);
      return probe();
    }
  }

  function send(res, statusCode, payload) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  }

  async function readAction(req) {
    if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
      throw new LocalError('INVALID_ACTION', '操作请求需要 JSON。', 415);
    }
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 8192) {
        throw new LocalError('INVALID_ACTION', '操作请求内容过长。', 413);
      }
      chunks.push(chunk);
    }
    let input;
    try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw new LocalError('INVALID_ACTION', '操作请求格式无效。', 400); }
    if (!acceptedActions.has(input?.action)) throw new LocalError('INVALID_ACTION', '未识别的运维操作。', 400);
    const action = { action: input.action };
    if (input.kind !== undefined) {
      if (typeof input.kind !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,40}$/.test(input.kind)) {
        throw new LocalError('INVALID_ACTION', '任务类型无效。', 400);
      }
      action.kind = input.kind;
    }
    if (input.id !== undefined) action.id = recordId(input.id);
    if (input.action === 'restore') {
      if (typeof input.name !== 'string' || !/^ops-[A-Za-z0-9_-]{1,80}\.tmp$/.test(input.name)) {
        throw new LocalError('INVALID_ACTION', '只能选择本后台已整理的临时文件。', 400);
      }
      action.name = input.name;
    }
    if (input.action === 'configure') {
      const entries = input.sources && typeof input.sources === 'object' && !Array.isArray(input.sources)
        ? Object.entries(input.sources) : [];
      if (!entries.length || entries.length > 40
        || entries.some(([key, value]) => !/^[A-Za-z][A-Za-z0-9_-]{0,60}$/.test(key) || typeof value !== 'boolean')) {
        throw new LocalError('INVALID_ACTION', '采集来源设置无效。', 400);
      }
      action.sources = Object.fromEntries(entries);
    }
    return action;
  }

  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Content-Security-Policy', "default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'");
    try {
      const port = server.address().port;
      if (!['127.0.0.1:' + port, 'localhost:' + port].includes(req.headers.host)) {
        throw new LocalError('LOCAL_ORIGIN', '此后台只允许本机访问。', 403);
      }
      const origin = 'http://' + req.headers.host;
      const originInvalid = req.headers.origin && req.headers.origin !== origin;
      if (originInvalid || req.headers['sec-fetch-site'] === 'cross-site'
        || (req.method === 'POST' && req.headers.origin !== origin)) {
        throw new LocalError('LOCAL_ORIGIN', '该操作只允许从当前本机后台发出。', 403);
      }
      const url = new URL(req.url, origin);
      const pathname = url.pathname;
      const file = staticFiles.get(pathname) || (pathname.startsWith('/ui/') && staticFiles.get(pathname.slice(3)));
      if (req.method === 'GET' && file) {
        try {
          const content = readFileSync(path.join(uiDir, file[0]));
          res.writeHead(200, { 'Content-Type': file[1] });
          res.end(content);
        } catch {
          throw new LocalError('MISSING_UI', '本机后台页面文件缺失，请检查解压目录。', 404);
        }
        return;
      }
      if (req.method === 'POST' && pathname === '/api/sync') {
        await sync({ force: true });
        send(res, 200, status());
        return;
      }
      if (req.method === 'POST' && pathname === '/api/public-probe') {
        send(res, 200, await probe());
        return;
      }
      if (req.method === 'POST' && pathname === '/api/action') {
        const action = await readAction(req);
        if (!configured) throw new LocalError('REMOTE_UNCONFIGURED', '尚未配置管理连接，未发送操作。');
        if (!online) {
          await sync({ force: true });
          if (!online) throw new LocalError('REMOTE_OFFLINE', '管理连接不可用，本机未发送操作。', 503, remoteError);
        }
        const result = await remote('/api/action', action);
        void sync({ force: true });
        send(res, 200, result);
        return;
      }
      if (req.method !== 'GET') throw new LocalError('UNKNOWN_ROUTE', '地址不存在。', 404);
      if (pathname === '/api/local-status') {
        send(res, 200, status());
        return;
      }
      if (pathname === '/api/local-config') {
        const summary = cache.get('summary');
        send(res, 200, {
          product: localDashboardProduct,
          remoteConfigured: configured, publicProbeConfigured: publicConfigured,
          pollMinutes: config.pollMinutes, probeTimesBeijing: probeHours,
          autoReconnect: Boolean(tunnel),
          supportsRestore: summary?.supportsRestore === true || summary?.capabilities?.restore === true,
        });
        return;
      }

      if (pathname === '/api/update-coverage') {
        await sync();
        const coverage = cache.get('activities')?.updateCoverage;
        if (!coverage) throw new LocalError('COVERAGE_UNAVAILABLE', '当前连接还没有更新覆盖记录。', 503);
        send(res, 200, coverage);
        return;
      }
      if (pathname === '/api/summary' || pathname === '/api/activities') {
        await sync();
        const data = cache.get(pathname.slice(5));
        if (data === null) throw new LocalError('NO_LOCAL_HISTORY', '没有本地历史记录。', 503);
        send(res, 200, data);
        return;
      }
      if (pathname === '/api/runs') {
        const firstAfter = url.searchParams.has('after') ? queryInteger(url.searchParams.get('after'), '任务同步位置', 0, Number.MAX_SAFE_INTEGER - 1) : null;
        const cursor = url.searchParams.has('cursor') ? recordId(url.searchParams.get('cursor')) : null;
        const limit = url.searchParams.has('limit') ? queryInteger(url.searchParams.get('limit'), '每页条数', 1, 100) : 50;
        if (firstAfter !== null && cursor !== null) throw new LocalError('INVALID_QUERY', '只可使用一种任务位置。', 400);
        await sync();
        const filters = listFilters(url.searchParams);
        const filtered = Object.keys(filters).length > 0;
        const local = cache.runPage({ firstAfter, cursor, limit, filters });
        if (online && (filtered || !local.nextCursor)) {
          const { dateFrom, dateTo, ...remoteFilters } = filters;
          const params = new URLSearchParams({ limit: String(limit), ...remoteFilters });
          if (dateFrom) params.set('from', dateFrom);
          if (dateTo) params.set('to', dateTo);
          if (firstAfter !== null) params.set('after', String(firstAfter));
          if (cursor !== null) params.set('cursor', String(cursor));
          try {
            const page = await readRuns(params);
            cache.putRuns(page.items);
            send(res, 200, page);
            return;
          } catch (error) {
            markConnectionFailure(error);
          }
        }
        send(res, 200, local);
        return;
      }
      const detailMatch = pathname.match(/^\/api\/runs\/(\d+)$/);
      if (detailMatch) {
        const id = recordId(detailMatch[1]);
        const afterLog = url.searchParams.has('afterLog')
          ? queryInteger(url.searchParams.get('afterLog'), '日志同步位置', 0, Number.MAX_SAFE_INTEGER - 1) : 0;
        const logLimit = url.searchParams.has('logLimit')
          ? queryInteger(url.searchParams.get('logLimit'), '每页日志条数', 1, maxLogsPerRun) : 100;
        const data = cache.detail(id);
        if (online || (!data && configured)) {
          try {
            const summary = cache.run(id);
            send(res, 200, await readDetail(id, summary ? detailRevision(summary) : null, afterLog, logLimit));
            return;
          } catch (error) {
            if (error.status !== 404) {
              markConnectionFailure(error);
              if (!data) throw error;
            }
          }
        }
        if (!data) throw new LocalError('NO_LOCAL_DETAIL', '本机没有该任务的详情记录。', 404);
        send(res, 200, localLogPage(data, afterLog, logLimit));
        return;
      }
      throw new LocalError('UNKNOWN_ROUTE', '地址不存在。', 404);
    } catch (error) {
      if (['ACTION_UNCERTAIN', 'REMOTE_AUTH'].includes(error.code)) void sync({ force: true }).catch(() => {});
      if (!(error instanceof LocalError)) {
        send(res, 500, { error: { code: 'LOCAL_ERROR', message: '本机后台读取失败。' } });
        return;
      }
      send(res, error.status, { error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } });
    }
  });

  function startBackground() {
    if (clock) return;
    tunnel?.start();
    void sync();
    void scheduledProbe();
    let nextSync = now().getTime() + config.pollMinutes * 60000;
    clock = setInterval(() => {
      const reconnecting = !online && remoteError?.code !== 'REMOTE_AUTH' && tunnel?.status().state !== 'blocked'
        && now().getTime() - lastReadAttempt >= 15000;
      if (now().getTime() >= nextSync || reconnecting) {
        nextSync = now().getTime() + config.pollMinutes * 60000;
        void sync();
      }
      void scheduledProbe();
    }, 15000);
    clock.unref();
  }

  server.once('close', () => {
    tunnel?.stop();
    clearInterval(clock);
    void Promise.allSettled([synchronization, probing]).then(() => cache.close());
  });
  return { server, sync, probe, status, startBackground };
}

function openBrowser(url) {
  if (process.platform === 'win32') {
    const opener = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', url], { stdio: 'ignore', windowsHide: true });
    opener.on('error', () => console.log('请在浏览器打开 ' + url));
    opener.unref();
  }
}

async function main() {
  const config = loadLocalConfig();
  const local = createLocalDashboard(config);
  const url = 'http://127.0.0.1:' + config.port;
  const shouldOpen = process.argv.includes('--open');
  local.server.on('error', async error => {
    if (error.code === 'EADDRINUSE') {
      try {
        const response = await fetch(url + '/api/local-config', { signal: AbortSignal.timeout(1000), redirect: 'error' });
        const schema = response.ok ? await response.json() : null;
        if (typeof schema?.remoteConfigured === 'boolean' && Array.isArray(schema.probeTimesBeijing)) {
          console.log('本机运维后台已启动 ' + url);
          if (shouldOpen) openBrowser(url);
          return;
        }
      } catch {}
      console.error('本机端口已被占用，请在本机配置中更改端口。');
    } else {
      console.error('本机后台无法启动，请检查本机配置和目录权限。');
    }
    process.exitCode = 1;
  });
  local.server.listen(config.port, '127.0.0.1', () => {
    console.log('DSA 本机运维后台 ' + url);
    console.log('关闭浏览器或启动窗口后后台继续运行。电脑休眠或断网后会在网络恢复时重连；服务器任务独立运行。');
    local.startBackground();
    if (shouldOpen) openBrowser(url);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => local.server.close());
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch(error => {
    console.error(error.code ? '本机后台无法启动，请检查本机配置目录。' : error.message);
    process.exitCode = 1;
  });
}


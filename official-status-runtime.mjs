import { randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { mergeOfficialStatus } from './official-status-source.mjs';

const origin = 'https://status.robertsspaceindustries.com';
const apiPath = '/index.json';
const minute = 60_000, hour = 60 * minute, day = 24 * hour;
const maximum = 2 * 1024 * 1024;
const requiredSystems = ['Platform', 'Persistent Universe', 'Arena Commander'];
const products = 'DSAStatus';
const challenge = /cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const messages = {
  CONFIGURATION: '实时状态缓存尚未正确配置。', CACHE_WRITE: '实时状态缓存暂时无法保存，沿用已有记录。',
  NETWORK: '暂时无法连接官方状态来源。', HTTP: '官方状态来源暂时不可用。',
  REFUSED: '官方状态来源拒绝访问或要求验证，已暂停该来源请求。',
  ROBOTS_DISALLOWED: '官方访问规则暂不允许读取状态，已暂停该来源请求。',
  INVALID: '官方状态格式未通过核验，沿用已有记录。',
};
const groups = {
  operational: ['operational', 0], degraded: ['degraded', 2], degraded_performance: ['degraded', 2],
  maintenance: ['maintenance', 1], under_maintenance: ['maintenance', 1],
  partial: ['partial', 3], partial_outage: ['partial', 3],
  major: ['major', 4], outage: ['major', 4], major_outage: ['major', 4],
};
const normalized = value => typeof value === 'string' ? value.toLowerCase().replace(/[ -]/g, '_') : '';
const timestamp = value => typeof value === 'string' && /Z$/.test(value) ? Date.parse(value) : NaN;
const iso = value => Number.isFinite(value) ? new Date(value).toISOString() : null;
const isTime = (value, now) => Number.isFinite(timestamp(value)) && timestamp(value) <= now;
const safeDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(Date.parse(value)).toISOString().slice(0, 10) === value ? value : null;

class StatusError extends Error {
  constructor(code, retryMs = 0, stopped = false) { super(messages[code]); this.code = code; this.retryMs = retryMs; this.stopped = stopped; }
}
function retryAfter(value, now) {
  const delay = /^\d+$/.test(value || '') ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isSafeInteger(delay) && delay <= 365 * day ? Math.max(0, delay) : 0;
}
function robotsAllows(text, target) {
  const rows = []; let group;
  for (const line of text.split(/\r?\n/)) {
    const entry = line.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    const key = entry?.[1].toLowerCase();
    if (key === 'user-agent') {
      if (!group || group.rules.length) rows.push(group = { agents: [], rules: [] });
      if (entry[2]) group.agents.push(entry[2].toLowerCase());
    } else if (group && ['allow', 'disallow'].includes(key) && entry[2].startsWith('/')) {
      group.rules.push({ allow: key === 'allow', pattern: entry[2] });
    }
  }
  const match = item => Math.max(0, ...item.agents.filter(agent => agent !== '*' && products.toLowerCase().startsWith(agent)).map(agent => agent.length));
  const longest = Math.max(0, ...rows.map(match));
  const rules = rows.filter(item => longest ? match(item) === longest : item.agents.includes('*')).flatMap(item => item.rules);
  return rules.filter(rule => {
    const end = rule.pattern.endsWith('$'), value = end ? rule.pattern.slice(0, -1) : rule.pattern;
    const pattern = value.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp('^' + pattern + (end ? '$' : '')).test(target);
  }).sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow))[0]?.allow ?? true;
}
function cleanApi(value) {
  if (!value || typeof value.summaryStatus !== 'string' || !/^[a-z_ -]{1,50}$/i.test(value.summaryStatus) ||
      !Array.isArray(value.systems) || value.systems.length < 3 || value.systems.length > 20) throw new StatusError('INVALID');
  const names = new Set();
  const systems = value.systems.map(system => {
    if (typeof system?.name !== 'string' || !system.name.trim() || system.name.length > 100 || names.has(system.name) ||
        typeof system.status !== 'string' || !/^[a-z_ -]{1,50}$/i.test(system.status) || !Array.isArray(system.unresolvedIssues)) throw new StatusError('INVALID');
    names.add(system.name);
    return { name: system.name, status: normalized(system.status), unresolvedIssues: system.unresolvedIssues.slice(0, 100).map(() => ({})) };
  });
  if (requiredSystems.some(name => !names.has(name))) throw new StatusError('INVALID');
  return { summaryStatus: normalized(value.summaryStatus), systems, buildDate: safeDate(value.buildDate) };
}
function mergeConservatively(api, html) {
  const page = mergeOfficialStatus(api, html);
  const components = [...html.matchAll(/<div class="component">([\s\S]*?)<span class="component-status" data-status="([^"]+)"/g)]
    .map(row => row[1].replace(/<[^>]+>/g, '').trim());
  if (!/^[a-z_ -]{1,50}$/i.test(page.announcement_summary || '') ||
      requiredSystems.some(name => components.filter(value => value === name).length !== 1) ||
      page.systems.some(system => !/^[a-z_ -]{1,50}$/i.test(system.announcement_status || ''))) throw new StatusError('INVALID');
  let conflict = false;
  const choose = (first, second) => {
    const a = normalized(first), b = normalized(second), x = groups[a] || ['unknown', 5], y = groups[b] || ['unknown', 5];
    if (x[0] !== y[0]) conflict = true;
    return y[1] >= x[1] ? (groups[b] ? b : 'unknown') : (groups[a] ? a : 'unknown');
  };
  return { ...api, announcement_summary: choose(api.summaryStatus, page.announcement_summary),
    systems: page.systems.map(system => ({ ...system, announcement_status: choose(system.status, system.announcement_status) })),
    source_conflict: conflict, status_source: origin + '/', precedence: 'conservative_api_and_official_page' };
}
async function fileJson(file) {
  const info = await lstat(file);
  if (!info.isFile() || info.isSymbolicLink() || info.size > maximum) throw new StatusError('INVALID');
  return JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
}
async function atomic(file, value) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try {
    const content = JSON.stringify(value);
    if (Buffer.byteLength(content) > maximum) throw new StatusError('CACHE_WRITE');
    await writeFile(temp, content, { flag: 'wx', mode: 0o640 });
    await rename(temp, file);
  } finally { await unlink(temp).catch(() => {}); }
}
function conditionalHeaders(prior) {
  const headers = {};
  if (typeof prior?.etag === 'string' && prior.etag.length < 256 && !/[\r\n]/.test(prior.etag)) headers['If-None-Match'] = prior.etag;
  if (typeof prior?.modified === 'string' && prior.modified.length < 128 && !/[\r\n]/.test(prior.modified)) headers['If-Modified-Since'] = prior.modified;
  return headers;
}

export function createOfficialStatusRuntime({ root, stateDirectory, fetcher = fetch, now = Date.now } = {}) {
  let state = { schema: 1 }, seed = null, loaded = false, pending = null, file;
  async function initialize() {
    if (loaded) return;
    if (!path.isAbsolute(root || '') || !path.isAbsolute(stateDirectory || '')) throw new StatusError('CONFIGURATION');
    const part = path.relative(path.resolve(root), path.resolve(stateDirectory));
    if (!part || part !== '..' && !part.startsWith('..' + path.sep) && !path.isAbsolute(part)) throw new StatusError('CONFIGURATION');
    const base = await lstat(stateDirectory).catch(() => null);
    if (!base?.isDirectory() || base.isSymbolicLink()) throw new StatusError('CONFIGURATION');
    const directory = path.join(stateDirectory, 'official-status');
    await mkdir(directory, { recursive: true, mode: 0o750 });
    const info = await lstat(directory);
    if (!info.isDirectory() || info.isSymbolicLink()) throw new StatusError('CONFIGURATION');
    file = path.join(directory, 'state.json');
    try {
      const value = await fileJson(file);
      if (value.schema === 1) state = value;
    } catch { /* A missing or invalid cache never constitutes a current status. */ }
    try { seed = cleanApi(await fileJson(path.join(root, 'sources/community/rsi-status-data.json'))); } catch { /* No packaged fallback is required. */ }
    loaded = true;
  }
  function snapshot(current) {
    const saved = state.snapshot;
    if (!saved || !isTime(saved.last_success_at, current) || typeof saved.page?.html !== 'string' || saved.page.html.length > maximum / 2) return null;
    try { return { ...saved, data: mergeConservatively(cleanApi(saved.api?.data), saved.page.html) }; } catch { return null; }
  }
  function envelope(current) {
    const saved = snapshot(current), success = saved?.last_success_at || null;
    const attempt = isTime(state.last_attempt_at, current) ? state.last_attempt_at : null;
    const error = typeof state.last_error === 'string' && Object.hasOwn(messages, state.last_error)
      ? { code: state.last_error, message: messages[state.last_error] } : null;
    const fresh = Boolean(saved && !state.last_error && current - timestamp(success) < minute);
    return { data: structuredClone(saved?.data || seed), stale: !fresh, mode: fresh ? 'live' : saved || seed ? 'cached' : 'unavailable',
      fetched_at: success, checked_at: attempt, last_success_at: success, last_attempt_at: attempt,
      retry_at: isTime(state.retry_at, Infinity) && timestamp(state.retry_at) > current ? state.retry_at : null,
      error, source: origin + '/', source_api: origin + apiPath };
  }
  async function responseBody(response, limit) {
    const chunks = []; let size = 0;
    for await (const part of response.body || []) {
      size += part.byteLength;
      if (size > limit) { await response.body?.cancel().catch(() => {}); throw new StatusError('INVALID'); }
      chunks.push(part);
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  async function check() {
    const current = +now();
    try { await initialize(); } catch { return { data: null, stale: true, mode: 'unavailable', fetched_at: null, checked_at: null,
      last_success_at: null, last_attempt_at: null, retry_at: null, error: { code: 'CONFIGURATION', message: messages.CONFIGURATION }, source: origin + '/' }; }
    const saved = snapshot(current);
    if (timestamp(state.retry_at) > current || saved && !state.last_error && current - timestamp(saved.last_success_at) < minute) return envelope(current);
    const checkedAt = iso(current), signal = AbortSignal.timeout(8000);
    let robots = state.robots;
    const request = async (route, prior, kind) => {
      let response;
      try {
        response = await fetcher(origin + route, { redirect: 'error', signal,
          headers: { 'User-Agent': products + '/1.0 (scdsa.wiki)', Accept: kind === 'api' ? 'application/json' : kind === 'robots' ? 'text/plain' : 'text/html', ...conditionalHeaders(prior) } });
      } catch { throw new StatusError('NETWORK'); }
      const retryMs = retryAfter(response.headers.get('Retry-After'), current);
      if ([401, 403, 429].includes(response.status) || response.headers.has('cf-mitigated')) {
        await response.body?.cancel().catch(() => {});
        throw new StatusError('REFUSED', retryMs, true);
      }
      if (response.status === 304) {
        await response.body?.cancel().catch(() => {});
        if (!prior) throw new StatusError('INVALID');
        return prior;
      }
      if (kind === 'robots' && response.status === 404) return { text: '', checked_at: checkedAt };
      if (!response.ok) { await response.body?.cancel().catch(() => {}); throw new StatusError('HTTP', retryMs); }
      const body = await responseBody(response, kind === 'robots' ? 128 * 1024 : maximum / 2);
      if (challenge.test(body)) throw new StatusError('REFUSED', retryMs, true);
      const validators = { etag: response.headers.get('ETag'), modified: response.headers.get('Last-Modified') };
      if (kind === 'robots') return { ...validators, text: body, checked_at: checkedAt };
      if (kind === 'api') {
        if (!/application\/json/i.test(response.headers.get('Content-Type') || '')) throw new StatusError('INVALID');
        try { return { ...validators, data: cleanApi(JSON.parse(body)) }; } catch { throw new StatusError('INVALID'); }
      }
      return { ...validators, html: body };
    };
    try {
      if (typeof robots?.text !== 'string' || robots.text.length > 128 * 1024 || !isTime(robots.checked_at, current) || current - timestamp(robots.checked_at) >= day) {
        robots = { ...await request('/robots.txt', robots, 'robots'), checked_at: checkedAt };
      }
      if (!robotsAllows(robots.text, apiPath) || !robotsAllows(robots.text, '/')) throw new StatusError('ROBOTS_DISALLOWED', day, true);
      const api = await request(apiPath, saved?.api, 'api');
      const page = await request('/', saved?.page, 'page');
      const data = mergeConservatively(api.data, page.html);
      const next = { schema: 1, robots, last_attempt_at: checkedAt, last_success_at: checkedAt, failures: 0,
        retry_at: null, last_error: null, snapshot: { api, page, last_success_at: checkedAt, data } };
      try { await atomic(file, next); } catch { throw new StatusError('CACHE_WRITE'); }
      state = next;
    } catch (failure) {
      const error = failure instanceof StatusError ? failure : new StatusError('INVALID');
      const failures = Math.min(100, Math.max(0, Number.isSafeInteger(state.failures) ? state.failures : 0) + 1);
      const delay = Math.max(error.retryMs, error.stopped ? hour : Math.min(15 * minute, minute * 2 ** Math.min(10, failures - 1)));
      state = { ...state, schema: 1, robots, last_attempt_at: checkedAt, failures, last_error: error.code, retry_at: iso(current + delay) };
      // Failure receipts never replace the last verified data or advance its success time.
      await atomic(file, state).catch(() => {});
    }
    return envelope(+now());
  }
  return { get() {
    if (pending) return pending;
    pending = check().finally(() => { pending = null; });
    return pending;
  } };
}

const runtimes = new Map();
export async function readLiveOfficialStatus({ root }) {
  if (process.env.DSA_OFFICIAL_STATUS_LIVE !== '1') return null;
  const stateDirectory = process.env.DSA_WIKI_STATE_DIR;
  const key = root + '\n' + stateDirectory;
  if (!runtimes.has(key)) runtimes.set(key, createOfficialStatusRuntime({ root, stateDirectory }));
  return runtimes.get(key).get();
}

import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, rename, unlink, writeFile, realpath } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const origin = 'https://robertsspaceindustries.com';
export const upgradeEndpoint = origin + '/pledge-store/api/upgrade/graphql';
const store = origin + '/pledge/ship-upgrades';
const hour = 3_600_000, maxBytes = 8 * 1024 * 1024;
const pricingFields = 'app { pricing { currencyCode exchangeRate exponent taxRate isTaxInclusive } }';
const skuFields = 'id title price upgradePrice available unlimitedStock availableStock limitedTimeOffer';
const challenge = /cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const digest = value => createHash('sha256').update(value).digest('hex');
const id = value => /^[1-9]\d{0,11}$/.test(String(value));
const dated = (value, now) => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value)) && Date.parse(value) <= now;
const within = (root, file) => { const part = relative(root, file); return !isAbsolute(part) && part !== '..' && !part.startsWith('..\\') && !part.startsWith('../'); };

function usd(data) {
  const p = data?.app?.pricing;
  return p?.currencyCode === 'USD' && p.exchangeRate === 1 && p.exponent === 2 && p.taxRate === 0 && p.isTaxInclusive === false;
}

export function upgradeCatalogRequest() {
  return { operationName: 'CatalogCoverage', query: `query CatalogCoverage { ${pricingFields} from { ships { id } } ships { id name msrp } }` };
}

export function upgradePairsRequest(ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 2 || !ids.every(id) || new Set(ids.map(String)).size !== ids.length) throw Error('每个请求只允许一至两个准确起点');
  return { operationName: 'CaptureUpgradeLists', query: `query CaptureUpgradeLists { ${pricingFields} ${ids.map(value => `from${value}: to(from:${value}) { ships { id skus { ${skuFields} } } }`).join(' ')} }` };
}

function validCatalog(capture, now) {
  const data = capture?.result?.data;
  return dated(capture?.received_at, now) && !capture.result.errors?.length && usd(data) && Array.isArray(data?.from?.ships) && data.from.ships.length > 0 &&
    data.from.ships.every(row => id(row?.id)) && new Set(data.from.ships.map(row => String(row.id))).size === data.from.ships.length &&
    Array.isArray(data.ships) && data.ships.length > 0 && data.ships.every(row => id(row?.id) && typeof row.name === 'string' && row.name.trim() && Number.isSafeInteger(row.msrp) && row.msrp >= 0) &&
    new Set(data.ships.map(row => String(row.id))).size === data.ships.length && data.from.ships.every(row => data.ships.some(ship => String(ship.id) === String(row.id)));
}

/** Normalize only public guest observations. Account eligibility is never asserted. */
export function normalizeWbccuEvidence(catalog, captures, now = Date.now()) {
  if (!validCatalog(catalog, now)) throw Error('升级目录身份、税制或币种未通过核验');
  const models = new Map(catalog.result.data.ships.map(ship => [String(ship.id), ship]));
  const eligible = catalog.result.data.from.ships.map(row => String(row.id));
  const byOrigin = new Map(), pending = [];
  for (const capture of captures) {
    const data = capture?.result?.data;
    if (!dated(capture?.received_at, now) || now - Date.parse(capture.received_at) >= 24 * hour || !usd(data) || capture.result.errors?.length) {
      pending.push('未采用过期、未来时点、非 USD 税前或错误的升级响应'); continue;
    }
    for (const [field, list] of Object.entries(data)) {
      if (field === 'app') continue;
      const from = field.match(/^from([1-9]\d*)$/)?.[1];
      if (!from || !eligible.includes(from) || !Array.isArray(list?.ships)) throw Error('升级响应含未请求或无法匹配的起点');
      const offers = [], seen = new Set();
      for (const target of list.ships) {
        const to = String(target?.id);
        if (!id(to) || !models.has(to) || to === from || !Array.isArray(target.skus)) throw Error('升级目标型号身份不完整');
        for (const sku of target.skus) {
          const type = /\bwarbond\b/i.test(sku.title) ? 'WB' : sku.title === 'Standard Edition' ? 'CCU' : null;
          if (!type) { pending.push('SKU ' + sku.id + ' 的升级类型尚未识别'); continue; }
          if (!id(sku.id) || typeof sku.available !== 'boolean' || !Number.isSafeInteger(sku.price) || !Number.isSafeInteger(sku.upgradePrice) ||
              sku.upgradePrice <= 0 || sku.price < sku.upgradePrice || typeof sku.limitedTimeOffer !== 'boolean' || typeof sku.unlimitedStock !== 'boolean' ||
              models.get(to).msrp <= models.get(from).msrp || sku.price - sku.upgradePrice !== models.get(from).msrp) throw Error('SKU 方向、税前美分或起点目录差额不一致');
          const key = [from, to, sku.id].join(':');
          if (seen.has(key)) throw Error('同一起点、目标及 SKU 重复');
          seen.add(key);
          offers.push({ from, to, sku: String(sku.id), type, currency: 'USD', taxIncluded: false,
            price: sku.upgradePrice / 100, targetValue: sku.price / 100, fromValue: models.get(from).msrp / 100,
            checked_at: capture.received_at, availableNow: sku.available, limitedTimeOffer: sku.limitedTimeOffer,
            stock: sku.unlimitedStock || !Number.isSafeInteger(sku.availableStock) ? null : sku.availableStock,
            verification: 'official_public_observed', eligibilityConfirmed: false });
        }
      }
      const previous = byOrigin.get(from);
      if (!previous || Date.parse(capture.received_at) > Date.parse(previous.checked_at)) byOrigin.set(from, { checked_at: capture.received_at, offers });
      else if (capture.received_at === previous.checked_at && JSON.stringify(offers) !== JSON.stringify(previous.offers)) throw Error('同一时点起点报价存在冲突');
    }
  }
  const offers = [...byOrigin.values()].flatMap(row => row.offers);
  const checked = [...byOrigin.values()].map(row => row.checked_at).sort();
  const verifiedIds = [...byOrigin.keys()];
  const snapshot = { checked_at: checked[0] || null, source_url: store, endpoint: upgradeEndpoint, currency: 'USD',
    scope: 'RSI 公开匿名精确升级报价；起点范围见 coverage，不代表账户资格或未来销售窗。',
    taxIncluded: false, eligibilityConfirmed: false,
    conditions: 'RSI 公开匿名升级列表；每条记录确认准确方向、SKU、USD 税前金额及观察时可售标记。账户资格、结账及下架时刻另核。',
    coverage: { started_at: checked[0] || null, finished_at: checked.at(-1) || null, complete: verifiedIds.length === eligible.length,
      eligibleOrigins: eligible.length, verifiedOrigins: verifiedIds.length, verifiedOriginIds: verifiedIds,
      originsCheckedAt: Object.fromEntries([...byOrigin].map(([from, row]) => [from, row.checked_at])),
      verifiedPairs: new Set(offers.map(row => row.from + ':' + row.to)).size, targetModels: new Set(offers.map(row => row.to)).size,
      originsWithoutQuotes: [...byOrigin].filter(([, row]) => !row.offers.length).map(([from]) => from), uncheckedOrigins: eligible.filter(from => !byOrigin.has(from)) },
    offers, models: [...models.values()].map(ship => ({ id: String(ship.id), name: ship.name.trim(), msrp: ship.msrp / 100 })), pending };
  return snapshot;
}

// Same longest-rule matching and specific-agent precedence used by the other RSI collectors.
function upgradeRobotsPolicy(text, target, agent = 'DSAOperations') {
  const groups = []; let group, rulesStarted = false;
  for (const line of String(text).split(/\r?\n/)) {
    const match = line.replace(/#.*$/, '').trim().match(/^([\w-]+)\s*:\s*(.*)$/); if (!match) continue;
    const key = match[1].toLowerCase(), value = match[2].trim();
    if (key === 'user-agent') { if (!group || rulesStarted) { group = { agents: [], rules: [], delay: 0 }; groups.push(group); rulesStarted = false; } group.agents.push(value.toLowerCase()); }
    else if (group && ['allow', 'disallow'].includes(key)) { rulesStarted = true; if (value) group.rules.push({ allow: key === 'allow', path: value }); }
    else if (group && key === 'crawl-delay') { rulesStarted = true; if (Number.isFinite(Number(value)) && Number(value) > 0) group.delay = Math.max(group.delay, Number(value) * 1000); }
  }
  const score = g => Math.max(0, ...g.agents.filter(name => name !== '*' && agent.toLowerCase().includes(name)).map(name => name.length));
  const best = Math.max(0, ...groups.map(score));
  let winner;
  const chosen = groups.filter(g => best ? score(g) === best : g.agents.includes('*'));
  for (const g of chosen) for (const rule of g.rules) {
    const pattern = rule.path.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replace(/\\\$$/, '$');
    if (new RegExp('^' + pattern).test(target) && (!winner || rule.path.length > winner.path.length || rule.path.length === winner.path.length && rule.allow)) winner = rule;
  }
  return { allowed: groups.length > 0 && winner?.allow !== false, delay: Math.max(0, ...chosen.map(g => g.delay)) };
}
export function upgradeRobotsAllows(text, target, agent = 'DSAOperations') { return upgradeRobotsPolicy(text, target, agent).allowed; }

async function read(file) {
  try { const stat = await lstat(file); if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maxBytes) throw Error('升级证据缓存类型或大小无效'); return await readFile(file); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
const parse = value => value ? JSON.parse(value.toString('utf8').replace(/^\uFEFF/, '')) : null;
async function atomic(file, value) {
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const temporary = file + '.' + randomUUID() + '.tmp';
  try { await writeFile(temporary, value, { flag: 'wx', mode: 0o644 }); await rename(temporary, file); }
  finally { await unlink(temporary).catch(() => {}); }
}
async function body(response) {
  const parts = []; let size = 0;
  for await (const part of response.body || []) { size += part.byteLength; if (size > maxBytes) throw Error('升级响应过大'); parts.push(part); }
  return Buffer.concat(parts).toString('utf8');
}
function loopback(value) {
  try { const url = new URL(value); return url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash ? url.origin : null; }
  catch { return null; }
}

/** No timer is created: the existing operations schedule invokes this bounded adapter. */
export function createWbccuVerification(config, { fetcher = fetch, now = Date.now, sleep = pause } = {}) {
  return async function collect(context = {}) {
    const options = config.wbccuVerification;
    if (options?.enabled !== true) return null;
    if (!isAbsolute(config.stateDirectory || '') || !isAbsolute(options.publishDirectory || '') || !isAbsolute(config.projectRoot || '')) throw Error('WBCCU 状态与发布目录必须为绝对路径');
    const verifyOrigin = loopback(options.verifyOrigin || config.publicOrigin);
    if (!verifyOrigin) throw Error('WBCCU 核验须配置本机回读地址');
    const project = await realpath(config.projectRoot);
    await mkdir(config.stateDirectory, { recursive: true, mode: 0o700 }); await mkdir(options.publishDirectory, { recursive: true, mode: 0o755 });
    const stateRoot = await realpath(config.stateDirectory), publish = await realpath(options.publishDirectory);
    if (within(project, stateRoot) || within(project, publish) || within(stateRoot, publish)) throw Error('WBCCU 状态及发布目录必须独立于站点版本和彼此');
    const observed = +now(), checkedAt = new Date(observed).toISOString(), signal = context.signal || new AbortController().signal;
    const maxRequests = Math.max(1, Math.min(128, Math.trunc(Number(options.maxRequests) || 3)));
    const maxOrigins = Math.max(1, Math.min(250, Math.trunc(Number(options.maxOrigins) || 2)));
    const deadline = observed + Math.max(1000, Math.min(8 * 60_000, Number(options.maxDurationMs) || 8 * 60_000));
    const stateFile = join(stateRoot, 'wbccu-verification-state.json'), gateFile = join(stateRoot, 'rsi-source-state.json');
    const lockFile = join(stateRoot, 'wbccu-verification.lock'), checkpoint = join(stateRoot, 'wbccu-verification');
    const target = join(publish, 'ccu-rsi-observations.json');
    const transactionFile = join(checkpoint, 'pending-publication.json');
    let transaction = null;
    const verification = [], pending = [], changes = []; let requests = 0, online = false, batches = 0, originsThisRun = 0, roundLimit = null;
    const row = (status, detail) => ({ item: 'RSI 公开精确 WB / CCU 报价', sourceName: 'RSI 官方升级目录', sourceUrl: store,
      method: '核对准确起点、目标、SKU、USD 税前金额及公开可售标记；账户资格由结账另核。', status, detail, checkedAt });
    const result = (status, summary, extra = {}) => ({ status, summary, retryable: false, source: 'RSI 公开升级 GraphQL', online,
      verification, pending, changes, checked: verification.filter(item => item.status === 'verified'),
      metrics: { checkedAt, requests, maxRequests, maxOrigins, batches, originsThisRun, roundLimit, elapsedMs: Math.max(0, +now() - observed), endpoint: upgradeEndpoint, ...(extra.metrics || {}) }, ...Object.fromEntries(Object.entries(extra).filter(([key]) => key !== 'metrics')) });
    const lock = JSON.stringify({ pid: process.pid, started_at: checkedAt, token: randomUUID() });
    try { await writeFile(lockFile, lock, { flag: 'wx', mode: 0o600 }); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const priorBytes = await read(lockFile); let prior;
      try { prior = parse(priorBytes); } catch { /* Unknown locks are retained for inspection. */ }
      let alive = true;
      if (Number.isSafeInteger(prior?.pid) && prior.pid > 0) { try { process.kill(prior.pid, 0); } catch (check) { alive = check.code === 'EPERM'; } }
      if (!alive && dated(prior?.started_at, observed) && observed - Date.parse(prior.started_at) > 5 * 60_000 && (await read(lockFile))?.equals(priorBytes)) {
        await unlink(lockFile);
        try { await writeFile(lockFile, lock, { flag: 'wx', mode: 0o600 }); }
        catch (acquire) { if (acquire.code === 'EEXIST') return result('deferred', '另一轮 WBCCU 核验已接续，本轮沿用既有记录。'); throw acquire; }
      } else return result('deferred', '已有 WBCCU 核验正在执行，本轮复用既有记录。');
    }
    try {
      const unfinished = parse(await read(transactionFile));
      if (unfinished) {
        const current = await read(target), currentHash = current ? digest(current) : null;
        if (!/^[a-f0-9]{64}$/.test(unfinished.after || '') || unfinished.before !== null && !/^[a-f0-9]{64}$/.test(unfinished.before || '')) throw Error('报价待核发布记录无效');
        if (currentHash === unfinished.after) {
          if (unfinished.before) {
            const backup = await read(join(checkpoint, 'backups', unfinished.before + '.json'));
            if (!backup || digest(backup) !== unfinished.before) throw Error('报价发布备份校验失败');
            await atomic(target, backup);
          } else await unlink(target);
        } else if (currentHash !== unfinished.before) throw Error('报价待核发布后存在其它修改，已保留人工现值');
        await unlink(transactionFile);
      }
      const state = parse(await read(stateFile)) || { origins: {} }; state.origins ||= {};
      let gate = parse(await read(gateFile)) || {};
      const news = parse(await read(join(stateRoot, 'rsi-news-state.json'))) || {};
      const blockedUntil = Math.max(Date.parse(gate.retryAt) || 0, news.lastIssue === '拒绝、限流或人机验证' ? Date.parse(news.retryAt) || 0 : 0, Date.parse(state.retryAt) || 0);
      if (blockedUntil > observed) { verification.push(row('backoff', '来源按既有规则退避至 ' + new Date(blockedUntil).toISOString() + '；未发送请求。')); return result('backoff', 'RSI 来源处于共享退避，保留现有报价。', { metrics: { retryAt: new Date(blockedUntil).toISOString(), lastSuccessAt: state.lastSuccessAt || null } }); }
      let minimumDelay = Math.max(1500, Math.min(15000, Number(options.hostDelayMs) || 1800));
      const request = async (url, init = {}, shop = true) => {
        signal.throwIfAborted();
        const latest = parse(await read(gateFile)) || {};
        if (Date.parse(latest.retryAt) > +now()) throw Object.assign(Error('RSI 共享退避已生效'), { backoff: true });
        if (requests >= maxRequests || +now() >= deadline) throw Object.assign(Error('本轮升级核验请求或八分钟时限已到'), { limited: true });
        if (requests) await sleep(minimumDelay, undefined, { signal });
        if (+now() >= deadline) throw Object.assign(Error('本轮升级核验八分钟时限已到'), { limited: true });
        requests++;
        const response = await fetcher(url, { ...init, redirect: 'manual', headers: { 'User-Agent': 'DSAOperations/0.3 (scdsa.wiki)', ...init.headers }, signal: AbortSignal.any([signal, AbortSignal.timeout(Math.max(1, Math.min(20_000, deadline - +now())))]) });
        const denied = [401, 403, 412, 429].includes(response.status) || response.headers.get('cf-mitigated');
        const stopDenied = async () => {
          const retry = response.headers.get('Retry-After') || '';
          const wait = /^\d+$/.test(retry) ? Number(retry) * 1000 : (Date.parse(retry) || 0) - observed;
          const current = parse(await read(gateFile)) || {};
          const retryAt = new Date(Math.max(Date.parse(current.retryAt) || 0, observed + Math.max(24 * hour, wait))).toISOString();
          await atomic(gateFile, JSON.stringify({ ...current, retryAt, lastIssue: '拒绝、限流或人机验证' }));
          try { await response.body?.cancel(); } catch { /* The shared refusal gate remains durable even if cancellation fails. */ }
          throw Object.assign(Error('来源拒绝、限流或人机验证；已停止该来源'), { backoff: true, retryAt });
        };
        if (denied) await stopDenied();
        const raw = await body(response);
        if (challenge.test(raw)) await stopDenied();
        if (!response.ok) throw Error('RSI HTTP ' + response.status);
        if (shop && !/application\/json/i.test(response.headers.get('content-type') || '')) throw Error('升级目录未返回 JSON');
        return raw;
      };
      if (typeof gate.robots !== 'string' || !(observed - Date.parse(gate.robotsAt) >= 0 && observed - Date.parse(gate.robotsAt) < 24 * hour)) {
        const robots = await request(origin + '/robots.txt', {}, false);
        gate = { ...(parse(await read(gateFile)) || {}), robots, robotsAt: checkedAt };
        await atomic(gateFile, JSON.stringify(gate));
      }
      const policy = upgradeRobotsPolicy(gate.robots, new URL(upgradeEndpoint).pathname);
      if (!policy.allowed) { verification.push(row('pending', 'robots 未取得可信规则或未允许升级接口，本轮未请求报价。')); return result('deferred', '升级接口访问规则未允许，保留现有报价。'); }
      if (policy.delay > 30_000) { verification.push(row('pending', 'robots 要求超过三十秒的间隔，未继续此轮限额采集。')); return result('deferred', '来源访问间隔较长，本轮保留已有报价。'); }
      minimumDelay = Math.max(minimumDelay, policy.delay);
      let catalog = state.catalog;
      if (!validCatalog(catalog, observed) || observed - Date.parse(catalog.received_at) >= 6 * hour) {
        context.progress?.('核验 RSI 公开升级目录与 USD 税前配置');
        const query = upgradeCatalogRequest();
        catalog = { received_at: new Date(+now()).toISOString(), query: query.query, result: JSON.parse(await request(upgradeEndpoint, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(query) })) };
        // The receipt time is recorded after the response has arrived.
        catalog.received_at = new Date(+now()).toISOString();
        if (!validCatalog(catalog, +now())) throw Error('官方升级目录或 USD 税前配置无效');
        const signature = data => JSON.stringify({ ships: (data?.ships || []).map(ship => [String(ship.id), ship.name, ship.msrp]).sort((a, b) => Number(a[0]) - Number(b[0])),
          eligibleOrigins: (data?.from?.ships || []).map(ship => String(ship.id)).sort((a, b) => Number(a) - Number(b)) });
        if (state.catalog && signature(state.catalog.result?.data) !== signature(catalog.result.data)) state.origins = {};
        state.catalog = catalog; await atomic(stateFile, JSON.stringify(state));
      }
      const eligible = catalog.result.data.from.ships.map(row => String(row.id));
      const models = new Map(catalog.result.data.ships.map(ship => [String(ship.id), ship]));
      const preferred = (Array.isArray(options.priorityOrigins) ? options.priorityOrigins : []).map(String).filter(from => eligible.includes(from));
      const preference = new Map(preferred.map((from, index) => [from, index]));
      const ordered = eligible.slice().sort((a, b) => {
        const aChecked = dated(state.origins[a]?.checked_at, observed), bChecked = dated(state.origins[b]?.checked_at, observed);
        if (aChecked !== bChecked) return aChecked ? 1 : -1;
        if (aChecked) return Date.parse(state.origins[a].checked_at) - Date.parse(state.origins[b].checked_at) || models.get(a).msrp - models.get(b).msrp || Number(a) - Number(b);
        return (preference.get(a) ?? 1_000_000) - (preference.get(b) ?? 1_000_000) || models.get(a).msrp - models.get(b).msrp || Number(a) - Number(b);
      });
      const ttl = Math.max(hour, Math.min(24 * hour, Number(options.freshnessMs) || 6 * hour));
      const due = ordered.filter(from => !dated(state.origins[from]?.checked_at, observed) || observed - Date.parse(state.origins[from].checked_at) >= ttl);
      const scheduled = due.slice(0, maxOrigins);
      for (let offset = 0; offset < scheduled.length; offset += 2) {
        if (requests >= maxRequests || +now() >= deadline) { roundLimit = requests >= maxRequests ? 'request_limit' : 'time_limit'; break; }
        const chosen = scheduled.slice(offset, offset + 2);
        context.progress?.('核验升级起点 ' + chosen.join('、') + ' 的准确方向和 SKU');
        const query = upgradePairsRequest(chosen);
        let raw;
        try { raw = await request(upgradeEndpoint, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(query) }); }
        catch (error) { if (error.limited) { roundLimit = +now() >= deadline ? 'time_limit' : 'request_limit'; break; } throw error; }
        const capture = { query: query.query, result: JSON.parse(raw) };
        capture.received_at = new Date(+now()).toISOString();
        if (capture.result.errors?.length || !usd(capture.result.data) || chosen.some(from => !Array.isArray(capture.result.data?.['from' + from]?.ships)) || Object.keys(capture.result.data).filter(key => key !== 'app').some(key => !chosen.includes(key.slice(4)))) throw Error('官方升级响应未覆盖请求的准确起点');
        normalizeWbccuEvidence(catalog, [capture], +now());
        const filename = capture.received_at.replace(/[:.]/g, '-') + '-' + chosen.join('-') + '.json';
        await atomic(join(checkpoint, filename), JSON.stringify(capture));
        for (const from of chosen) state.origins[from] = { checked_at: capture.received_at, file: filename };
        state.retryAt = null; state.lastSuccessAt = capture.received_at;
        await atomic(stateFile, JSON.stringify(state)); online = true;
        batches++; originsThisRun += chosen.length;
      }
      if (!roundLimit && due.length > scheduled.length) roundLimit = 'origin_limit';
      const files = [...new Set(Object.values(state.origins).filter(item => dated(item?.checked_at, +now()) && +now() - Date.parse(item.checked_at) < 24 * hour && /^[\dTZ-]+-\d+(?:-\d+)?\.json$/.test(item.file || '')).map(item => item.file))];
      const captures = (await Promise.all(files.map(file => read(join(checkpoint, file))))).filter(Boolean).map(parse);
      const snapshot = normalizeWbccuEvidence(catalog, captures, +now());
      pending.push(...snapshot.pending);
      if (snapshot.coverage.uncheckedOrigins.length) pending.push('尚有 ' + snapshot.coverage.uncheckedOrigins.length + ' 个准确起点未取得当前有效报价，后续计划轮次按检查点继续。');
      if (roundLimit) pending.push('本轮按请求、起点或八分钟时限结束，成功批次已保存，后续按既有计划继续。');
      pending.push('匿名接口不确认各账户购买资格；账户限制、结账价格及实际下架时刻仍须分别核对。');
      if (!snapshot.coverage.verifiedOrigins) { verification.push(row('pending', '尚无有效起点响应，保留旧报价。')); return result('pending', '本轮未取得有效的公开升级报价。'); }
      const next = Buffer.from(JSON.stringify(snapshot));
      if(next.length>maxBytes)throw Error('报价快照超过 8MB 发布上限，保留此前资料');
      const before = await read(target), beforeHash = before ? digest(before) : null;
      let published = before?.equals(next) || false;
      if (!published && context.mode !== 'preview') {
        if (before) await atomic(join(checkpoint, 'backups', beforeHash + '.json'), before);
        if ((await read(target))?.toString() !== before?.toString()) throw Error('报价发布前出现其他修改，保留现值');
        await atomic(transactionFile, JSON.stringify({ before: beforeHash, after: digest(next) }));
        transaction = { before, next };
        await atomic(target, next); published = true;
      }
      if (context.mode === 'preview') { verification.push(row('verified', '预览已核对 ' + snapshot.coverage.verifiedOrigins + ' 个起点的原始匿名报价，未发布。')); return result('unchanged', '公开升级报价预览核验完成。', { snapshot, metrics: { coverage: snapshot.coverage, published: false } }); }
      let matched = false;
      try {
        const response = await fetcher(verifyOrigin + '/api/ccu/upgrade-observations', { redirect: 'manual', headers: { accept: 'application/json' }, signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]) });
        if (response.ok && /application\/json/i.test(response.headers.get('content-type') || '')) {
          const feed = JSON.parse(await body(response));
          const key = row => [String(row[0]), String(row[1]), row[2], row[3], String(row[4])].join('|');
          const served = new Set((Array.isArray(feed.rows) ? feed.rows : []).map(key));
          const expected = snapshot.offers.filter(offer => offer.availableNow && !(Date.parse(feed.coverage?.originsCheckedAt?.[offer.from]) > Date.parse(offer.checked_at))).map(offer => [offer.from, offer.to, offer.type, offer.price, offer.sku]);
          const covered = snapshot.coverage.verifiedOriginIds.every(from => Date.parse(feed.coverage?.originsCheckedAt?.[from]) >= Date.parse(snapshot.coverage.originsCheckedAt[from]));
          const feedTime = Date.parse(feed.checkedAt);
          matched = expected.every(row => served.has(key(row))) && covered && Number.isFinite(feedTime) && feedTime <= +now() && +now() - feedTime < 24 * hour;
        } else await response.body?.cancel();
      } catch { signal.throwIfAborted(); }
      if (!matched) {
        if ((await read(target))?.equals(next)) { if (before) await atomic(target, before); else await unlink(target); }
        await unlink(transactionFile).catch(() => {}); transaction = null;
        verification.push(row('failed', '公开报价已核实，但本站规划接口未回读到对应 SKU/金额，发布已恢复。'));
        return result('restored', '报价未通过规划页面接口回读，已恢复此前数据。', { metrics: { coverage: snapshot.coverage, published: false, pageReadback: 'failed' } });
      }
      signal.throwIfAborted();
      await unlink(transactionFile).catch(() => {}); transaction = null;
      const wb = snapshot.offers.filter(offer => offer.type === 'WB').length;
      verification.push(row('verified', '已核对并回读 ' + snapshot.coverage.verifiedOrigins + '/' + snapshot.coverage.eligibleOrigins + ' 个起点、' + snapshot.coverage.verifiedPairs + ' 个精确方向，WB SKU ' + wb + ' 条；' + (snapshot.coverage.complete ? '已覆盖本期目录全部起点，账户资格另核。' : '其余准确起点仍待后续批次核验。')));
      if (!before?.equals(next)) changes.push({ entry: 'RSI 公开 WB / CCU 精确报价', field: '已核样本与规划接口', before: beforeHash, after: { origins: snapshot.coverage.verifiedOrigins, pairs: snapshot.coverage.verifiedPairs, wb }, source: store });
      return result(changes.length ? 'changed' : 'unchanged', '公开 WB / CCU 报价已核验并供升级规划使用，已覆盖 ' + snapshot.coverage.verifiedOrigins + '/' + snapshot.coverage.eligibleOrigins + ' 个起点；账户资格和销售截止另核。', { snapshot, metrics: { coverage: snapshot.coverage, publicQuotes: snapshot.offers.length, wb, published, pageReadback: 'verified', lastSuccessAt: state.lastSuccessAt } });
    } catch (error) {
      signal.throwIfAborted();
      const state = parse(await read(stateFile)) || {};
      state.retryAt = error.retryAt || new Date(observed + 15 * 60_000).toISOString();
      state.lastIssue = String(error.message).slice(0, 180); await atomic(stateFile, JSON.stringify(state));
      verification.push(row(error.backoff ? 'backoff' : 'pending', state.lastIssue));
      pending.push(state.lastIssue);
      return result(error.backoff ? 'backoff' : 'pending', '本轮报价未完整核验，保留此前资料。', { metrics: { retryAt: state.retryAt } });
    } finally {
      try {
        if (transaction && (await read(target))?.equals(transaction.next)) {
          if (transaction.before) await atomic(target, transaction.before); else await unlink(target);
          await unlink(transactionFile).catch(() => {});
        }
      } finally { if ((await read(lockFile))?.toString() === lock) await unlink(lockFile).catch(() => {}); }
    }
  };
}

import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, statfs, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const rsi = 'https://robertsspaceindustries.com';
const endpoint = '/api/hub/getCommlinkItems';
const route = '/api/news-archive?page=1';
const maximum = 2 * 1024 * 1024;
const hour = 3_600_000;
const pathPattern = /^\/[a-z-]+\/(\d+)-[A-Za-z0-9-]+$/i;
const challenge = /cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const hash = contents => contents && createHash('sha256').update(contents).digest('hex');
const outcome = (status, summary, report = {}) => ({ status, summary, source: rsi + '/en/comm-link', ...report });

function within(parent, filename) {
  const parts = relative(parent, filename);
  return parts === '' || (parts !== '..' && !parts.startsWith('..' + (process.platform === 'win32' ? '\\' : '/'))
    && !/^[A-Za-z]:|^[\\/]/.test(parts));
}
async function read(path) {
  try {
    const info = await lstat(path);
    if (!info.isFile() || info.size > maximum) throw new Error('新闻缓存路径或大小无效');
    return await readFile(path);
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}
const parse = bytes => bytes ? JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')) : null;
async function swap(path, contents) {
  const temporary = path + '.' + randomUUID() + '.tmp';
  try {
    await writeFile(temporary, contents, { flag: 'wx', mode: 0o640, flush: true });
    await rename(temporary, path);
  } finally { await unlink(temporary).catch(() => {}); }
}
async function body(response) {
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return Buffer.concat(chunks).toString('utf8');
      total += value.byteLength;
      if (total > maximum) throw new Error('来源响应超过允许大小');
      chunks.push(value);
    }
  } finally { await reader.cancel().catch(() => {}); }
}

export function robotsAllows(text, target, agent = 'DSAOperations') {
  let group = null;
  const groups = [];
  for (const raw of text.split(/\r?\n/)) {
    const match = raw.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);
    const field = match?.[1].toLowerCase();
    if (field === 'user-agent') {
      if (!group || group.rules.length) {
        group = { agents: [], rules: [] };
        groups.push(group);
      }
      if (match[2]) group.agents.push(match[2].toLowerCase());
    } else if (group && ['allow', 'disallow'].includes(field) && match[2]?.startsWith('/')) {
      group.rules.push({ allow: field === 'allow', pattern: match[2] });
    }
  }
  const product = agent.toLowerCase();
  const matching = group => Math.max(0, ...group.agents.filter(name => name !== '*' && product.startsWith(name)).map(name => name.length));
  const best = Math.max(0, ...groups.map(matching));
  const rules = groups.filter(value => best ? matching(value) === best : value.agents.includes('*')).flatMap(value => value.rules);
  const matches = rules.filter(rule => {
    const anchored = rule.pattern.endsWith('$');
    const value = anchored ? rule.pattern.slice(0, -1) : rule.pattern;
    const escaped = value.split('*').map(part => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp('^' + escaped + (anchored ? '$' : '')).test(target);
  });
  matches.sort((a, b) => b.pattern.length - a.pattern.length || Number(b.allow) - Number(a.allow));
  return matches[0]?.allow ?? true;
}

function entries(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.filter(item => {
    const id = typeof item?.article === 'string' && item.article.match(pathPattern)?.[1];
    if (!id || String(item.id) !== id || seen.has(id)
        || typeof item.title !== 'string' || !item.title.trim()
        || item.url !== rsi + '/en/comm-link' + item.article) return false;
    seen.add(id);
    return true;
  });
}
const timestamp = value => Date.parse(value?.fetched_at) || 0;
const changedFields = fresh => fresh.map(item => ({
  entry: item.title, field: '官方新闻', before: null, after: { id: item.id, title: item.title, publishedAt: item.published_at },
  source: item.url
}));

export function createRsiNews(config, { fetcher = fetch, now = Date.now } = {}) {
  return async ({ signal, mode, progress }) => {
    const options = config.rsiNews;
    if (!options?.enabled) return outcome('deferred', 'RSI 独立新闻采集未启用。');
    const project = await realpath(resolve(config.projectRoot));
    const root = resolve(config.stateDirectory);
    await mkdir(root, { recursive: true, mode: 0o700 });
    const stateDir = await realpath(root);
    if (within(project, stateDir)) throw new Error('新闻运行状态需独立于站点发布目录');
    const space = await statfs(stateDir);
    const free = space.bavail * space.bsize;
    if (free < (config.minFreeBytes ?? 512 * 1024 * 1024) || (space.blocks && space.bavail / space.blocks < 0.05)) {
      return outcome('deferred', '可用磁盘空间过低，暂停新闻下载和写入。', { metrics: { freeBytes: free } });
    }
    const stateFile = join(stateDir, 'rsi-news-state.json');
    const candidateFile = join(stateDir, 'rsi-news-candidate.json');
    const state = parse(await read(stateFile)) ?? {};
    const sharedFile = join(stateDir, 'rsi-source-state.json');
    const shared = parse(await read(sharedFile)) ?? {};
    const saveState = values => swap(stateFile, JSON.stringify(Object.assign(state, values)));
    const headers = { 'User-Agent': 'DSAOperations/0.3 (scdsa.wiki)' };
    const request = (url, init = {}) => fetcher(url, { ...init, redirect: 'manual',
      headers: { ...headers, ...init.headers }, signal: AbortSignal.any([signal, AbortSignal.timeout(16_000)]) });
    let liveFile, liveBytes;
    if (options.publishDirectory) {
      const live = await realpath(resolve(options.publishDirectory));
      if (within(project, live) || within(stateDir, live) || !/[\\/]news$/i.test(live)) {
        throw new Error('发布目录必须是站点已有的独立 news 缓存目录');
      }
      liveFile = join(live, 'page-1.json');
      liveBytes = await read(liveFile);
    }
    const onlineOrigin = options.verifyOrigin && new URL(options.verifyOrigin);
    const verify = async expected => {
      if (!onlineOrigin || onlineOrigin.username || onlineOrigin.password
          || !(onlineOrigin.protocol === 'https:' || (onlineOrigin.protocol === 'http:' && onlineOrigin.hostname === '127.0.0.1'))) {
        throw new Error('需要配置可信的正式新闻核验地址');
      }
      const response = await request(new URL(route, onlineOrigin));
      if (!response.ok) return false;
      const published = new Set(entries(JSON.parse(await body(response))?.items).map(item => item.id));
      return expected.every(item => published.has(item.id));
    };
    const backups = join(stateDir, 'news-backups');
    async function recover(pending, message) {
      if (pending.filename !== liveFile || !liveFile || (pending.before && !/^[a-f0-9]{64}$/.test(pending.before))
          || !/^[a-f0-9]{64}$/.test(pending.after) || !Array.isArray(pending.expected) || !pending.expected.length) {
        throw new Error('待核验的写入日志与本次配置不一致，需要人工核对');
      }
      const actual = hash(await read(liveFile));
      if (actual === pending.before) {
        await saveState({ pending: null });
        return null;
      }
      if (actual !== pending.after) return outcome('failed', '后续写入改变了新闻缓存，已保留现值并暂停自动写入。');
      let published;
      try { published = await verify(pending.expected); }
      catch {
        // An abandoned request cannot tell whether the public cache reflects the file.
        // Roll back the exact write while its previous bytes are still available.
        published = false;
      }
      if (published) {
        await saveState({ pending: null });
        return outcome('changed', message, { changes: pending.changes,
          metrics: { ...pending.metrics, pageReadback: 'verified' }, online: true });
      }
      if (hash(await read(liveFile)) !== pending.after) {
        return outcome('failed', '后续写入改变了新闻缓存，已保留现值并暂停自动写入。');
      }
      if (pending.before) {
        const previous = await read(join(backups, pending.before + '.json'));
        if (hash(previous) !== pending.before) throw new Error('回退备份未通过校验，需人工处理');
        await swap(liveFile, previous);
      } else await unlink(liveFile);
      await saveState({ pending: null });
      return outcome('restored', '写入后未通过页面验证，已恢复上一份新闻缓存。',
        { changes: pending.changes, metrics: pending.metrics, online: false });
    }
    if (state.pending && mode === 'preview') return outcome('deferred', '存在待核验的写入记录，请先由执行轮次处理。');
    if (state.pending) {
      const result = await recover(state.pending, '已对中断的写入完成正式页面核验。');
      if (result) return result;
    }
    let incoming = parse(await read(candidateFile));
    const currentTime = now();
    const retryAt = Math.max(Date.parse(state.retryAt) || 0, Date.parse(shared.retryAt) || 0);
    if (retryAt > currentTime) {
      return outcome('backoff', '上游仍在退避，继续保留已保存资料。', {
        metrics: { retryAt: new Date(retryAt).toISOString(), lastSuccessAt: state.lastSuccessAt ?? null },
      });
    }
    let cacheMs = 10 * 60_000;
    try {
      const { wikiEventCadence } = await import(pathToFileURL(join(project, 'wiki-event-cadence.mjs')));
      const configured = wikiEventCadence(currentTime).newsMs;
      if (Number.isFinite(configured)) cacheMs = Math.max(5 * 60_000, Math.min(10 * 60_000, configured));
    } catch {}
    if (!incoming || currentTime - timestamp(incoming) >= cacheMs) {
      let blocked = false;
      let retryHeader = null;
      try {
        if (!state.robotsAt || currentTime - Date.parse(state.robotsAt) > 24 * hour) {
          progress?.('核对 RSI robots.txt');
          const response = typeof shared.robots === 'string' && currentTime - Date.parse(shared.robotsAt) < 24 * hour
            ? new Response(shared.robots, { headers: { 'Content-Type': 'text/plain' } }) : await request(rsi + '/robots.txt');
          retryHeader = response.headers.get('Retry-After');
          blocked = [401, 403, 429].includes(response.status) || Boolean(response.headers.get('cf-mitigated'));
          const robots = response.ok ? await body(response) : '';
          if (challenge.test(robots)) blocked = true;
          if (blocked || (!response.ok && response.status !== 404)) throw new Error('RSI robots.txt 当前无法取得可信结果');
          state.robotsAt = new Date(currentTime).toISOString();
          state.robotsAllowed = robotsAllows(robots, endpoint);
          await swap(sharedFile, JSON.stringify({ ...shared, robots, robotsAt: state.robotsAt, retryAt: null }));
          await saveState({});
        }
        if (state.robotsAllowed !== true) {
          return outcome('deferred', 'RSI robots 规则禁止该采集路径，本轮没有访问新闻接口。');
        }
        progress?.('读取 RSI 官方新闻索引');
        const response = await request(rsi + endpoint, { method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ page: 1, search: '', channel: '', series: '', sort: 'publish_new' }) });
        retryHeader = response.headers.get('Retry-After');
        blocked = [401, 403, 429].includes(response.status) || Boolean(response.headers.get('cf-mitigated'));
        if (!response.ok || blocked) throw new Error(`RSI 新闻返回 HTTP ${response.status}`);
        const responseBody = await body(response);
        if (challenge.test(responseBody)) blocked = true;
        if (blocked || !response.headers.get('Content-Type')?.includes('json')) throw new Error('RSI 新闻返回验证页或非 JSON');
        const data = JSON.parse(responseBody);
        const { parseNews } = await import(pathToFileURL(join(project, 'operations-core.mjs')));
        const items = data?.success === 1 && typeof data.data === 'string' ? entries(parseNews(data.data, { limit: 50 })) : [];
        if (items.length < 5) throw new Error('新闻索引记录过少或格式变化，保留已有资料');
        incoming = { page: 1, items, has_more: items.length >= 10, fetched_at: new Date(currentTime).toISOString(), stale: false };
        signal.throwIfAborted();
        await swap(candidateFile, JSON.stringify(incoming));
        await saveState({ retryAt: null, lastSuccessAt: incoming.fetched_at });
      } catch (error) {
        if (signal.aborted) throw signal.reason;
        const retryDelay = retryHeader && /^\d+$/.test(retryHeader)
          ? Number(retryHeader) * 1000 : (Date.parse(retryHeader) || 0) - currentTime;
        const delay = Math.max(blocked ? 24 * hour : 15 * 60_000, retryDelay);
        const next = new Date(Math.min(currentTime + delay, 8_640_000_000_000_000)).toISOString();
        await saveState({ retryAt: next, lastIssue: blocked ? '拒绝、限流或人机验证' : '来源响应待核对' });
        if (blocked) await swap(sharedFile, JSON.stringify({ ...shared, retryAt: next, lastIssue: '拒绝、限流或人机验证' }));
        return outcome(blocked ? 'deferred' : 'failed',
          blocked ? 'RSI 拒绝、限流或返回验证，已停止该来源请求。' : '未得到完整的官方新闻索引，已保留旧资料。',
          { failed: [error?.message?.startsWith('RSI 新闻返回 HTTP') ? error.message : '来源请求或结构检查'],
            metrics: { retryAt: next, lastSuccessAt: state.lastSuccessAt ?? null } });
      }
    }

    const seed = parse(await read(join(project, 'sources', 'official-news', 'page-1.json')));
    const live = parse(liveBytes);
    const latest = [seed, live].sort((a, b) => timestamp(b) - timestamp(a))[0];
    const old = entries(latest?.items);
    if (!old.length) throw new Error('缺少有效新闻基线，未写入');
    const oldIds = new Set(old.map(item => item.id));
    const fresh = entries(incoming.items).filter(item => !oldIds.has(item.id));
    const metrics = { lastSuccessAt: incoming.fetched_at, count: incoming.items.length };
    const compare = changedFields(fresh);
    const checked = incoming.items.map(item => ({ id: item.id, title: item.title, source: item.url }));
    if (!fresh.length) {
      if (mode === 'apply' && liveFile) {
        const verified = await verify(incoming.items.slice(0, 3));
        metrics.pageReadback = verified ? 'verified' : 'failed';
        if (!verified) return outcome('deferred', '没有新差异，正式页面的新闻索引仍需复核。', { checked, metrics });
      }
      return outcome('unchanged', '新闻索引核验完成，没有新增文章。', { checked, metrics });
    }
    if (mode === 'preview' || !liveFile) {
      return outcome('changed', mode === 'preview' ? '已生成新闻差异预览。' : '已发现新文章，等待新闻缓存发布配置。',
        { checked, changes: compare, metrics, online: false });
    }
    if (!(await verify(old.slice(0, 1)))) throw new Error('发布前未能确认正式页面读取现有新闻基线');
    const merged = { ...incoming, items: [...fresh, ...old] };
    const snapshot = Buffer.from(JSON.stringify(merged));
    if (snapshot.length > maximum || timestamp(latest) > timestamp(merged)) {
      throw new Error('新索引大小异常或基线比候选更新，保留旧资料');
    }
    if (liveBytes) {
      await mkdir(backups, { recursive: true, mode: 0o700 });
      const filename = join(backups, hash(liveBytes) + '.json');
      await writeFile(filename, liveBytes, { flag: 'wx', mode: 0o600, flush: true })
        .catch(error => { if (error.code !== 'EEXIST') throw error; });
    }
    const pending = { filename: liveFile, before: hash(liveBytes), after: hash(snapshot),
      expected: fresh.map(({ id }) => ({ id })), changes: compare, metrics };
    signal.throwIfAborted();
    if (hash(await read(liveFile)) !== hash(liveBytes)) throw new Error('新闻缓存已被其他操作更新，需重新核对');
    await saveState({ pending });
    await swap(liveFile, snapshot);
    const result = await recover(pending, '新条目已在正式新闻接口核验。');
    return result ? { ...result, checked } : outcome('failed', '写入后的内容已改变，需核对正式状态。', { checked });
  };
}

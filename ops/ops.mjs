import { execFile } from 'node:child_process';
import { timingSafeEqual } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { uptime } from 'node:os';
import { basename, dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { createStore, redact } from './store.mjs';
import { createScheduler } from './scheduler.mjs';
import { buildCoverage, coverageSourceKeys } from './coverage.mjs';
import { createPublicUpdatePublisher } from './public-updates.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
const envName = 'DSA_OPS_TOKEN';
const defaultConfig = resolve(directory, 'server.config.json');
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const execLocal = promisify(execFile);

async function checkBackupTimer({ signal }) {
  const source = 'dsa-backup.service';
  if (process.platform !== 'linux') return { status: 'deferred', summary: '服务器备份检查需要 Linux。', source };
  const { stdout } = await execLocal('/usr/bin/systemctl', ['show', source, '-p', 'ActiveState',
    '-p', 'Result', '-p', 'ExecMainExitTimestampMonotonic'], { signal, timeout: 5000, maxBuffer: 16384 });
  const unit = Object.fromEntries(stdout.trim().split('\n').map(line => line.split(/=(.*)/).slice(0, 2)));
  const exitedAt = Number(unit.ExecMainExitTimestampMonotonic || 0) / 1000;
  const age = exitedAt ? Math.max(0, uptime() * 1000 - exitedAt) : null;
  const metrics = { result: unit.Result ?? null,
    lastSuccessAt: unit.Result === 'success' && age !== null ? new Date(Date.now() - age).toISOString() : null };
  if (['activating', 'active'].includes(unit.ActiveState)) return { status: 'deferred', summary: '原备份服务当前正在执行。', source, metrics };
  if (unit.Result !== 'success' || age === null || age > 36 * 3_600_000) {
    return { status: 'failed', summary: '原备份服务没有可验证的近期成功记录，请检查服务日志。', source, metrics };
  }
  return { status: 'unchanged', summary: '原备份服务近期成功。', checked: ['备份服务退出结果'], source, metrics };
}

function configuration(path) {
  const root = dirname(resolve(path));
  const config = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const absolute = value => isAbsolute(value) ? value : resolve(root, value);
  const privatePaths = ['projectRoot', 'stateDirectory', 'reviewedDirectory', 'eventsFile', 'backupDirectory', 'tokenFile'];
  for (const key of privatePaths) {
    if (typeof config[key] === 'string' && config[key]) config[key] = absolute(config[key]);
  }
  if (!config.projectRoot || !config.stateDirectory) throw new Error('配置需指定 projectRoot 和 stateDirectory');
  const port = config.port ?? 8092;
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('服务器管理端口无效');
  const token = process.env[envName] || (config.tokenFile ? readFileSync(config.tokenFile, 'utf8').trim() : '');
  if (typeof token !== 'string' || !/^[A-Za-z0-9._~-]{32,256}$/.test(token)) {
    throw new Error(`请在 ${envName} 或 tokenFile 设置至少 32 字符的随机访问口令`);
  }
  return { ...config, port, token };
}

function authenticated(header, token) {
  const proposed = Buffer.from(header ?? '');
  const expected = Buffer.from(`Bearer ${token}`);
  return proposed.length === expected.length && timingSafeEqual(proposed, expected);
}
function reply(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  response.end(JSON.stringify(body));
}
async function readAction(request) {
  if (!(request.headers['content-type'] ?? '').startsWith('application/json')) throw new Error('请求须使用 JSON');
  let size = 0;
  const buffers = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 8192) throw new Error('请求内容太长');
    buffers.push(chunk);
  }
  const value = JSON.parse(Buffer.concat(buffers).toString('utf8'));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('请求内容无效');
  return value;
}
function integer(value, fallback, max = Number.MAX_SAFE_INTEGER) {
  if (value === null || value === '' || value === undefined) return fallback;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) throw new Error('分页参数无效');
  return Math.min(number, max);
}
function filters(params) {
  const date = (...keys) => {
    const value = keys.map(key => params.get(key)).find(Boolean);
    if (!value) return undefined;
    if (!datePattern.test(value)) throw new Error('日期使用 YYYY-MM-DD');
    return value;
  };
  const values = {
    after: integer(params.get('after'), undefined), cursor: integer(params.get('cursor'), undefined),
    limit: Math.max(1, integer(params.get('limit'), 30, 100)), kind: params.get('kind'),
    state: params.get('state') || params.get('status'), trigger: params.get('trigger'),
    query: params.get('query') || params.get('q'), day: date('day', 'date'),
    from: date('from', 'fromDate', 'startDate', 'dateFrom'), to: date('to', 'toDate', 'endDate', 'dateTo')
  };
  if (values.from && values.to && values.from > values.to) throw new Error('起始日期晚于结束日期');
  return values;
}
function readObject(file, byteLimit = 2 * 1024 * 1024) {
  if (!file) return null;
  try {
    if (statSync(file).size > byteLimit) return null;
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch { return null; }
}
export function publicActivities(config, store) {
  const data = readObject(config.eventsFile);
  const release = readObject(resolve(config.projectRoot, 'sources/releases/catalog.json'));
  const current = store.latestStep('events');
  const news = store.latestStep('rsiNews') ?? store.latestStep('news');
  const wiki = store.latestStep('wikiVersion') ?? store.latestStep('wiki');
  const creators = store.latestStep('creator');
  const media = store.latestStep('media');
  const commerce = store.latestStep('commerce');
  const covered = [
    { page: '首页新闻、新闻归档', source: 'RSI Comm-Link', lastSuccessAt: news?.metrics?.lastSuccessAt ?? null,
      gap: news?.summary ?? '当前运行尚无来源结果' },
    { page: '舰船、装备、任务、奖励和蓝图', source: 'Star Citizen Wiki API／已核验构建',
      lastSuccessAt: wiki?.metrics?.lastSuccessAt ?? null, gap: '构建发现与站点全量实装各自核验' },
    { page: '限时活动与版本', source: 'RSI 活动与版本公告',
      lastSuccessAt: current?.finishedAt ?? null, gap: current?.summary ?? '日期和独立截止尚待核对' },
    { page: '销售、WB／CCU 与购买地点', source: 'RSI 商店、升级目录及有适用版本的游戏内商店',
      lastSuccessAt: commerce?.metrics?.lastSuccessAt ?? null,
      gap: commerce?.summary ?? '只有具备明确型号、价格与条件的审核资料可以进入候选' },
    { page: '社区投稿', source: '获准的 Bilibili 投稿目录', gap: creators?.summary ?? '人工核验的投稿索引可检查，新增投稿需有受支持的来源' },
    { page: '首页轮播', source: 'RSI 官网首页与官方活动页',
      lastSuccessAt: media?.metrics?.lastSuccessAt ?? null, gap: media?.summary ?? '按到期时间检查官方视频、封面与现有素材目录' },
    { page: '攻略、配方和素材', source: '既有项目来源', gap: '脚本检查上架内容和页面。改稿与授权素材需核验。' }
  ];
  const versions = data?.versions ?? release?.entries?.slice(0, 50).map(item => ({
    name: item.title?.zh ?? item.title ?? item.version, version: item.version,
    environment: item.branch ?? item.channel ?? item.build?.match(/-(LIVE|EPTU|PTU)\./i)?.[1],
    build: item.build, date: item.date ?? item.published_at, source: item.source_url ?? item.source?.url,
    status: item.status ?? item.label ?? '项目版本档案'
  }));
  const events = Array.isArray(data?.events) ? data.events.slice(0, 180) : [];
  for (const row of [...(current?.checked ?? []), ...(commerce?.checked ?? [])]) {
    if ((row?.status === 'pending' || row?.status === 'verified' && /^limited-sale-/.test(row.id)) && row.source && !events.some(event => event.id === row.id)) {
      events.push({ ...row, sourceUrl: row.source });
    }
  }
  return redact({
    events: events.slice(0, 200),
    versions: Array.isArray(versions) ? versions.slice(0, 100) : [],
    coverage: covered
  });
}
export function createApi({ token, scheduler, store, activities, coverage }) {
  return createServer(async (request, response) => {
    if (!authenticated(request.headers.authorization, token)) {
      reply(response, 401, { error: '管理接口需要有效的连接口令' });
      return;
    }
    try {
      const url = new URL(request.url, 'http://127.0.0.1');
      if (request.method === 'GET' && url.pathname === '/api/summary') return reply(response, 200, scheduler.summary());
      if (request.method === 'GET' && url.pathname === '/api/activities') {
        return reply(response, 200, coverage ? { ...activities(), updateCoverage: coverage() } : activities());
      }
      if (request.method === 'GET' && url.pathname === '/api/update-coverage' && coverage) return reply(response, 200, coverage());
      if (request.method === 'GET' && url.pathname === '/api/runs') return reply(response, 200, store.list(filters(url.searchParams)));
      const run = url.pathname.match(/^\/api\/runs\/(\d+)$/);
      if (request.method === 'GET' && run) {
        const id = integer(run[1], undefined);
        const result = store.detail(id, {
          afterLog: integer(url.searchParams.get('afterLog'), 0),
          logLimit: Math.max(1, integer(url.searchParams.get('logLimit'), 100, 500))
        });
        return reply(response, result ? 200 : 404, result ?? { error: '任务记录不存在' });
      }
      if (request.method === 'POST' && url.pathname === '/api/action') {
        if (request.headers.origin) return reply(response, 403, { error: '请使用本机后台连接管理服务' });
        return reply(response, 200, scheduler.action(await readAction(request)));
      }
      return reply(response, 404, { error: '管理接口不存在' });
    } catch (error) {
      return reply(response, 400, { error: String(redact(error?.message ?? error)).slice(0, 300) });
    }
  });
}

export function attachPublicUpdates(adapters, config, { createPublisher = createPublicUpdatePublisher } = {}) {
  if (config.publicUpdates?.enabled !== true) return adapters;
  const publish = createPublisher({ file: config.publicUpdates.file,
    projectRoot: config.projectRoot, stateDirectory: config.stateDirectory });
  for (const [key, adapter] of Object.entries(adapters)) {
    if (typeof adapter !== 'function') continue;
    adapters[key] = async context => {
      const result = await adapter(context);
      try {
        const logged = await publish({ key, context, result });
        if (logged.added) context.progress?.(`已同步 ${logged.added} 条已发布内容到网站最近更新。`);
      } catch {
        context.progress?.('网站内容已按原结果处理；最近更新记录暂未写入，已保留的摘要将在后续步骤重试。');
      }
      return result;
    };
  }
  return adapters;
}

async function server(config) {
  const adapterConfig = { ...config };
  delete adapterConfig.token;
  const { createAdapters, restoreRetained } = await import('./adapters.mjs');
  const { createRsiNews } = await import('./rsi-news.mjs');
  const { createOfficialVersions } = await import('./official-versions.mjs');
  const { createProductionWiki } = await import('./wiki-production.mjs');
  const { createContentChecks } = await import('./content-checks.mjs');
  const { createCommerceCheck, createWbccuCheck } = await import('./commerce-check.mjs');
  const { createSiteCoverage } = await import('./site-coverage.mjs');
  const { createActivitySourceCheck } = await import('./activity-sources.mjs');
  const adapters = createAdapters(adapterConfig);
  Object.assign(adapters, createProductionWiki(adapterConfig), createContentChecks(adapterConfig));
  if (adapterConfig.heroMedia?.enabled === true) {
    const { createOfficialHeroRefresh } = await import('./official-hero-refresh.mjs');
    Object.assign(adapters, { media: createOfficialHeroRefresh(adapterConfig) });
  }
  adapters.rsiNews = createRsiNews(adapterConfig);
  adapters.officialVersions = createOfficialVersions(adapterConfig);
  adapters.commerce = createCommerceCheck(adapterConfig);
  adapters.wbccu = createWbccuCheck(adapterConfig);
  adapters.siteData = createSiteCoverage(adapterConfig);
  const collectActivitySources = createActivitySourceCheck(adapterConfig);
  const verifyEvents = adapters.events;
  adapters.events = async context => {
    const sources = await collectActivitySources(context);
    const result = await verifyEvents(context);
    return { ...result, verification: [...(result.verification || []), ...(sources.verification || [])],
      metrics: { ...result.metrics, crossChannelRequests: sources.requests,
        crossChannelDocuments: sources.documents || 0 } };
  };
  adapters.backupStatus = checkBackupTimer;
  adapters.restore = async ({ input, signal }) => {
    signal.throwIfAborted();
    const result = await restoreRetained(adapterConfig, input.name);
    return { status: 'changed', summary: `已恢复 ${result.name}`, changes: [
      { entry: result.name, field: '位置', before: '保留区', after: '暂存', bytes: result.bytes }
    ] };
  };
  attachPublicUpdates(adapters, config);
  process.umask(0o077);
  const store = createStore(resolve(config.stateDirectory, 'runs.sqlite'));
  const scheduler = createScheduler(store, adapters, {
    ...config, onHung(id, key) {
      console.error(`任务 #${id} 的步骤 ${key} 未在超时后停止，退出供服务管理器恢复`);
      process.exit(70);
    }
  });
  const api = createApi({ token: config.token, scheduler, store, activities: () => publicActivities(config, store),
    coverage: () => {
      const activeSourceKeys = Object.values(scheduler.summary().sources).filter(item => item.enabled).map(item => item.name);
      return redact(buildCoverage({ history: store.stepHistory(coverageSourceKeys), activeSourceKeys }));
    } });
  let closing = false;
  let interval;
  const tick = () => Promise.resolve().then(() => scheduler.tick()).catch(error => {
    console.error(String(redact(error?.message ?? error)).slice(0, 300));
  });
  const stop = async () => {
    if (closing) return;
    closing = true;
    clearInterval(interval);
    api.close();
    await scheduler.stop();
    store.close();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  api.listen(config.port, '127.0.0.1', () => {
    console.log(`DSA 管理服务正在监听 127.0.0.1:${config.port}。自动执行：${config.scheduleEnabled === true ? '启用' : '停用'}`);
    tick();
    interval = setInterval(tick, 15_000);
    interval.unref();
  });
}

const cliActions = ['run', 'preview', 'retry', 'cancel', 'pause', 'resume', 'restore'];
async function client(config, command, args) {
  let endpoint;
  let action;
  if (command === 'status') endpoint = '/api/summary';
  else if (command === 'activities') endpoint = '/api/activities';
  else if (command === 'coverage') endpoint = '/api/update-coverage';
  else if (command === 'logs') endpoint = args[0] ? `/api/runs/${integer(args[0], 0)}` : '/api/runs';
  else if (cliActions.includes(command)) {
    endpoint = '/api/action';
    action = { action: command };
    if (['retry', 'cancel'].includes(command)) action.id = integer(args[0], 0);
    else if (command === 'restore') action.name = args[0];
    else if (args[0]) action.kind = args[0];
  } else if (command === 'enable' || command === 'disable') {
    if (!args[0]) throw new Error('请指定来源名称');
    endpoint = '/api/action';
    action = { action: 'configure', sources: { [args[0]]: command === 'enable' } };
  } else throw new Error('未知命令，请使用 help');
  const response = await fetch(`http://127.0.0.1:${config.port}${endpoint}`, {
    method: action ? 'POST' : 'GET', headers: { Authorization: `Bearer ${config.token}`,
      ...(action ? { 'Content-Type': 'application/json' } : {}) },
    body: action ? JSON.stringify(action) : undefined, signal: AbortSignal.timeout(10_000)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error ?? `HTTP ${response.status}`);
  console.log(JSON.stringify(result, null, 2));
}

export async function main(args) {
  const parsed = [...args];
  const flag = parsed.indexOf('--config');
  const configPath = flag < 0 ? defaultConfig : parsed.splice(flag, 2)[1];
  const [command = 'help', ...rest] = parsed;
  if (command === 'help' || command === '--help') {
    console.log('ops.mjs [--config FILE] server|status|activities|coverage|logs [ID]|run [KIND]|preview [KIND]|retry ID|cancel ID|pause|resume|enable SOURCE|disable SOURCE|restore NAME|candidate|export-candidate');
    return;
  }
  if (!configPath) throw new Error('--config 后需要配置文件路径');
  const config = configuration(configPath);
  if (command === 'server') await server(config);
  else if (command === 'candidate' || command === 'export-candidate') {
    const { listVerifiedSnapshot, exportVerifiedSnapshot } = await import('./adapters.mjs');
    const read = command === 'candidate' ? listVerifiedSnapshot : exportVerifiedSnapshot;
    console.log(JSON.stringify(await read(config), null, 2));
  } else await client(config, command, rest);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).catch(error => {
    console.error(`${basename(import.meta.filename)}：${String(redact(error?.message ?? error)).slice(0, 300)}`);
    process.exitCode = 1;
  });
}

import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const maxBytes = 4 * 1024 * 1024;
const hasRows = key => value => Array.isArray(value?.[key]) && value[key].length > 0;
const entries = hasRows('data');

async function diskJson(root, name) {
  const file = join(root, name);
  if ((await stat(file)).size > maxBytes) throw Error('资料文件超出检查上限');
  return JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
}

async function siteJson(origin, route, signal, fetchImpl, requestTimeoutMs) {
  signal.throwIfAborted();
  const timeout = AbortSignal.timeout(requestTimeoutMs);
  const stop = AbortSignal.any([signal, timeout]);
  try {
    const response = await fetchImpl(new URL(route, origin), { redirect: 'error', signal: stop });
    if (!response.ok || !response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
      await response.body?.cancel();
      throw Error('接口未提供可核对的 JSON（HTTP ' + response.status + '）');
    }
    let total = 0;
    const chunks = [];
    for await (const part of response.body) {
      stop.throwIfAborted();
      total += part.byteLength;
      if (total > maxBytes) throw Error('接口响应超出检查上限');
      chunks.push(part);
    }
    stop.throwIfAborted();
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch (error) {
    signal.throwIfAborted();
    if (timeout.aborted) throw Error('接口请求超时（' + requestTimeoutMs / 1000 + ' 秒）');
    throw error;
  }
}

function localOrigin(config) {
  const endpoint = new URL(config.contentChecks?.loopbackOrigin ?? 'http://127.0.0.1:8080');
  if (!['127.0.0.1', '[::1]', 'localhost'].includes(endpoint.hostname) || endpoint.protocol !== 'http:'
      || endpoint.username || endpoint.password) throw Error('站点覆盖核验只允许站点本机接口');
  return endpoint.origin;
}

export function createSiteCoverage(config, {
  fetchImpl = globalThis.fetch, requestTimeoutMs = 12_000, stepBudgetMs = 60_000,
} = {}) {
  const origin = localOrigin(config);
  return async ({ signal = new AbortController().signal }) => {
    // A slow local API must not flood the single-threaded site or occupy the
    // whole scheduler watchdog. A caller cancellation still aborts the run.
    signal.throwIfAborted();
    const budget = AbortSignal.timeout(stepBudgetMs);
    const budgetExceeded = Error('本步检查已达到 ' + stepBudgetMs / 1000 + ' 秒用时上限，剩余接口未核实');
    const probe = AbortSignal.any([signal, budget]);
    const cached = new Map();
    const get = route => {
      if (budget.aborted) throw budgetExceeded;
      // Reuse the parsed result (including a failure) only inside this run.
      if (!cached.has(route)) cached.set(route, siteJson(origin, route, probe, fetchImpl, requestTimeoutMs));
      return cached.get(route);
    };
    const coverage = {};

    const check = async (key, route, page, valid, { file, scope, pending, extra } = {}) => {
      const checkedAt = new Date().toISOString();
      const proof = (status, detail) => ({ item: '现有站点资料抽检 · ' + route, sourceName: 'DSA 正式站接口与发布资料',
        sourceUrl: new URL(route, 'https://scdsa.wiki').href,
        method: file ? '比较站点当前返回的 JSON 与本次发布目录的原始文件'
          : '读取现有站点接口并检查适用的数据字段与版本',
        status, detail, checkedAt });
      const outstanding = { item: '上游新增与变更', sourceName: '本分类所列的上游资料',
        method: '按对应来源核对日期、构建及身份，再确认页面使用的资料',
        status: 'pending', detail: pending, checkedAt };
      try {
        signal.throwIfAborted();
        const value = await get(route);
        if (!valid(value)) throw Error('接口缺少可核验的资料字段');
        if (file && !isDeepStrictEqual(value, await diskJson(config.projectRoot, file))) {
          coverage[key] = { status: 'partial', detail: '接口内容与当前发布目录不一致，页面数据待刷新。',
            verification: [proof('pending', '接口返回值和发布文件不一致。'), outstanding],
            pending: [pending, '核对站点所读版本和缓存'], pages: [{ path: page, status: 'pending', detail: '页面读取的数据与发布目录不同' }] };
          return;
        }
        if (extra) await extra(value);
        coverage[key] = { status: 'partial', detail: scope,
          verification: [proof('verified', scope), outstanding],
          pending: [pending], pages: [{ path: page, status: 'data_checked', detail: '已验证现有数据接口；界面渲染与上游新内容另核' }] };
      } catch (error) {
        signal.throwIfAborted();
        if (budget.aborted) error = budgetExceeded;
        coverage[key] = { status: 'failed', detail: '现有页面数据检查失败：' + (error?.message ?? '无法读取'),
          verification: [proof('failed', error?.message ?? '无法读取'), outstanding],
          pending: [pending], pages: [{ path: page, status: 'failed', detail: '无法确认页面读取的数据' }] };
      }
    };

    const shops = async () => {
      try {
        const evidence = await diskJson(config.projectRoot, 'sources/ship-shop-observations.json');
        const sample = Object.values(evidence.live ?? {}).find(item => item.game_build && item.rows?.length && /^[\w-]+$/.test(item.slug));
        if (!sample) throw Error('当前发布目录缺少带 LIVE 构建号的购买样本');
        await check('acquisitions', '/api/purchases/' + encodeURIComponent(sample.slug), '/library?kind=ships',
          value => value?.currency === 'aUEC' && Array.isArray(value.ptu_rows) && value.ptu_rows.every(row => row.channel === 'PTU')
            && value.rows?.every(row => row.channel !== 'PTU') && value.live_observation?.game_build === sample.game_build,
          { scope: '已核对代表舰船的 aUEC 购买记录，PTU 单列，LIVE 构建号与发布目录一致。',
            pending: '购买、租赁地点与价格的上游增量及全量抽样仍待接入。' });
      } catch (error) {
        signal.throwIfAborted();
        coverage.acquisitions = { status: 'failed', detail: '购买与租赁抽样未完成：' + error.message,
          pending: ['核对带构建号的 LIVE 购买证据及租赁资料。'],
          verification: [{ item: '游戏内购买样本', sourceName: 'DSA 购买记录与游戏构建',
            sourceUrl: 'https://scdsa.wiki/library?kind=ships',
            method: '先从正式服购买留档选择带构建号的代表舰船，再回读站点购买数据',
            status: 'failed', detail: error.message, checkedAt: new Date().toISOString() }] };
      }
    };

    const staticCheck = (key, route, page, field, scope, pending) =>
      check(key, route, page, hasRows(field), { file: 'public' + route, scope, pending });
    const checks = [
      () => check('ships', '/api/ships?limit=2', '/library?kind=ships', entries,
        { scope: '飞船与载具索引有可用条目。', pending: '新变体、公开与实装状态需要带构建号的来源，完整 LIVE 切换仍需人工触发。' }),
      () => staticCheck('loaners', '/loaners-data.json', '/loaners', 'rows',
        '借船页面使用的快照与当前发布目录相同。', 'RSI 借船表的新增和适用版本仍需核实。'),
      shops,
      () => check('components', '/api/items?limit=2', '/library?kind=items', entries,
        { scope: '装备条目接口可读。', pending: '舰载武器与组件的版本、尺寸适配和数值仍需针对型号核对。' }),
      () => check('trade', '/api/items?limit=2', '/library?kind=items',
        value => entries(value) && value.data.some(item => Object.hasOwn(item, 'auec_shops')),
        { scope: '装备索引保留游戏内商店参考字段，当前没有独立实时贸易页。',
          pending: '实时供需、交易限制和路线收益尚无可核实来源。' }),
      () => check('mining', '/api/industry?kind=material', '/industry?kind=material', entries,
        { scope: '矿物与材料页面的条目接口可读。', pending: '矿价、产地和效率的实时来源仍待核实。' }),
      () => staticCheck('locations', '/starmap-data.json', '/starmap', 'systems',
        '星图快照与当前发布目录相同。', '新地点、关闭和改名需核对构建与位置证据。'),
      () => check('manufacturing', '/api/industry?kind=recipe', '/industry', entries,
        { scope: '配方索引可读取。', pending: 'Wiki 任务增量另有步骤，配方、任务、Wikelo 的条件和奖励须成组验证后更新。',
          extra: async () => {
            if (!hasRows('data')(await get('/api/tasks'))) throw Error('任务索引缺少可读资料');
          } }),
      () => staticCheck('outdated', '/guides/catalog.json', '/guides', 'guides',
        '攻略目录与当前发布目录相同。', '内容过时、外链失效与应归档的条目待逐项核对，保留历史。')
    ];
    // Await the response body and dependent checks before starting another URL.
    for (const check of checks) {
      signal.throwIfAborted();
      await check();
    }
    const results = Object.values(coverage);
    const verified = results.filter(row => row.pages?.some(page => page.status === 'data_checked')).length;
    const status = verified === results.length ? 'unchanged' : verified ? 'deferred' : 'failed';
    return { status,
      summary: '代表数据链路已核对 ' + verified + '/' + results.length + ' 项，新增来源及页面渲染见分类记录。',
      checked: [...cached.keys()], metrics: { coverage, probeBudgetExceeded: budget.aborted },
      verification: results.flatMap(row => row.verification ?? []), online: false };
  };
}

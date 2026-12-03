import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const exec = promisify(execFile);
const wikiOrigin = 'https://api.star-citizen.wiki';
const versionInterval = 6 * 3600_000;
const missionInterval = 24 * 3600_000;
const gateName = '.dsa-ops-wiki-backoff.json';
const source = 'Star Citizen Wiki';
const buildPattern = /^\d+\.\d+\.\d+-LIVE\.\d+$/;
const blockedStatus = new Set([403, 412, 429]);

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

const result = (status, summary, details = {}) => ({ status, summary, source, online: false, ...details });
const retryTime = value => typeof value === 'string' ? (Date.parse(value) || 0) : 0;
const eligible = (cached, interval, time) => !cached || !retryTime(cached) || time >= retryTime(cached) + interval;

const paginationReasons = {
  invalid_link: '下一页链接无法解析', credentials: '下一页地址携带了不允许的认证信息',
  origin: '下一页来源与当前 Wiki 来源不同', endpoint: '下一页资料接口发生变化',
  duplicate_page: '下一页页码参数重复', missing_page: '下一页缺少页码',
  page_sequence: '下一页页码与预期页序不符', scope_conflict: '下一页改变了原请求的核验范围',
};
const paginationScopes = { version: '固定构建', 'filter[channel]': 'LIVE 环境筛选',
  'filter[grouped]': '任务分组筛选', 'page[size]': '每页数量' };
function paginationContext(state) {
  const value = state?.errorContext;
  if (state?.errorReason !== 'invalid_next_page' || value?.operation !== 'pagination' ||
      typeof value.endpoint !== 'string' || value.endpoint.length > 180 ||
      !(/^\/api\/(?:game-versions|vehicles|items|missions|blueprints)$/.test(value.endpoint) ||
        /^\/api\/game-versions\/\d+\.\d+\.\d+-LIVE\.\d+\/changelog\/changes$/.test(value.endpoint)) ||
      !Number.isSafeInteger(value.expectedPage) || value.expectedPage < 2 || value.expectedPage > 600 ||
      typeof value.reason !== 'string' || !Object.hasOwn(paginationReasons, value.reason) ||
      value.reason === 'scope_conflict' && (typeof value.scope !== 'string' || !Object.hasOwn(paginationScopes, value.scope))) return null;
  const context = { operation: 'pagination', endpoint: value.endpoint, expectedPage: value.expectedPage,
    reason: value.reason, ...(value.reason === 'scope_conflict' ? { scope: value.scope } : {}) };
  // Diagnostic values are bounded page numbers, never a raw next URL or query.
  // Older state without these optional fields remains readable.
  if (Number.isSafeInteger(value.currentPage) && value.currentPage === value.expectedPage - 1) {
    context.currentPage = value.currentPage;
  }
  const parameters = value.pageParameters;
  if (Array.isArray(parameters) && parameters.length > 0 && parameters.length <= 2 &&
      new Set(parameters.map(row => row?.key)).size === parameters.length &&
      parameters.every(row => row && ['page', 'page[number]'].includes(row.key) &&
        Array.isArray(row.values) && row.values.length > 0 && row.values.length <= 8 &&
        row.values.every(number => Number.isSafeInteger(number) && number >= 1 && number <= 600))) {
    context.pageParameters = parameters.map(({key, values}) => ({key, values:values.slice()}));
  }
  return context;
}
function paginationDetail(context) {
  if (!context) return '';
  return ' Wiki 分页诊断：' + context.endpoint + '，预期第 ' + context.expectedPage + ' 页；' +
    paginationReasons[context.reason] + (context.scope ? '（' + paginationScopes[context.scope] + '）' : '') +
    (context.currentPage ? '，已校验当前第 ' + context.currentPage + ' 页' : '') +
    (context.pageParameters ? '；页码参数 ' + context.pageParameters.map(row => row.key + '=[' + row.values.join(',') + ']').join('，') : '') +
    '。保留已有资料，需待当前退避结束后的正常轮次确认。';
}

function isInside(parent, location) {
  const relative = path.relative(parent, location);
  return relative === '' || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative));
}

async function readJSON(filename, optional = false) {
  try {
    const stat = await fs.lstat(filename);
    requireCondition(stat.isFile() && stat.size < 16 * 1024 * 1024, 'Wiki 状态缓存文件无效。');
    return JSON.parse((await fs.readFile(filename, 'utf8')).replace(/^\uFEFF/, ''));
  } catch (error) {
    if (optional && error.code === 'ENOENT') return null;
    throw error;
  }
}

async function saveGate(directory, entry) {
  const file = path.join(directory, gateName);
  const temporary = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(temporary, JSON.stringify(entry) + '\n', { flag: 'wx', mode: 0o600 });
    await fs.rename(temporary, file);
  } finally {
    await fs.unlink(temporary).catch(() => {});
  }
}

async function sharedDirectory(config, projectRoot) {
  const configured = config.productionWiki.stateDirectory || config.productionWiki.stateDir;
  requireCondition(typeof configured === 'string' && path.isAbsolute(configured), 'Wiki 共享缓存必须设置为绝对目录。');
  const dir = await fs.realpath(configured);
  requireCondition(path.relative(configured, dir) === '' && (await fs.stat(dir)).isDirectory(), 'Wiki 共享缓存不能是链接。');
  const state = config.stateDirectory || config.stateDir;
  requireCondition(!isInside(projectRoot, dir) && !isInside(dir, projectRoot) &&
    (!state || (!isInside(path.resolve(state), dir) && !isInside(dir, path.resolve(state)))),
  'Wiki 共享缓存与项目或后台状态目录重叠。');
  const missions = path.join(dir, 'missions');
  try {
    const resolved = await fs.realpath(missions);
    requireCondition(path.relative(missions, resolved) === '' && (await fs.stat(missions)).isDirectory(), 'Wiki 任务缓存目录不能是链接。');
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
  return dir;
}

async function legacyInactive(signal) {
  try {
    await exec('/usr/bin/systemctl', ['is-active', 'dsa-wiki-refresh.service'], { signal, timeout: 3000 });
    return false;
  } catch (error) {
    if (signal?.aborted) throw signal.reason;
    return error.code === 3 && /\binactive\b/.test(error.stdout || '');
  }
}

function parseDelay(value, now) {
  if (/^\d+$/.test(value || '')) {
    const seconds = Number(value);
    return Number.isSafeInteger(seconds) && seconds <= 31536000 ? now + 1000 * seconds : 0;
  }
  return retryTime(value);
}

function blockedVersion(state) {
  return ['upstream_rate_limited', 'upstream_http_403', 'upstream_http_412'].includes(state?.errorReason)
    ? retryTime(state.retryAt) : 0;
}

function blockedMission(state) {
  return /\bHTTP (?:403|412|429)\b/.test(state?.last_attempt?.reason || '') ? retryTime(state.retry_at) : 0;
}

function confirmedBuild(catalog) {
  const entry = catalog?.entries?.find(row => row.version === catalog.current && row.state === 'released' &&
    buildPattern.test(row.build) && /^https:\/\/robertsspaceindustries\.com\//.test(row.source_url || ''));
  requireCondition(entry, '尚无可核实的 LIVE 构建。');
  return entry.build;
}

function selectedFields(row) {
  if (!row) return null;
  const { checked_at, ...fields } = row;
  return fields;
}

function missionChanges(before, after, version) {
  const changes = [];
  for (const [id, mission] of Object.entries(after?.records || {})) {
    const prior = before?.records?.[id];
    const oldRecord = selectedFields(prior);
    const newRecord = selectedFields(mission);
    if (JSON.stringify(oldRecord) === JSON.stringify(newRecord)) continue;
    const fields = Object.keys(newRecord).filter(key => JSON.stringify(oldRecord?.[key]) !== JSON.stringify(newRecord[key]));
    changes.push({ entry: id, field: '任务资料', before: prior?.title ?? (prior ? id : null), after: mission.title || id,
      fields, build: version, source: wikiOrigin + '/api/missions/' + encodeURIComponent(id) + '?version=' + encodeURIComponent(version) });
  }
  for (const [id, pending] of Object.entries(after?.pending || {})) {
    const prior = before?.pending?.[id];
    if (prior?.status === pending.status) continue;
    changes.push({ entry: id, field: '任务来源状态', before: prior?.status ?? null,
      after: pending.status, build: version, source: pending.source_url || wikiOrigin });
  }
  return changes;
}

function versionChanges(before, after) {
  const changes = [];
  for (const [key, label] of [['candidates', 'LIVE 候选构建'], ['comparison', '构建差异'], ['wikiChangelog', 'Wiki 构建日志']]) {
    if (JSON.stringify(before?.[key] ?? null) === JSON.stringify(after?.[key] ?? null)) continue;
    const succinct = value => Array.isArray(value) ? value.map(row => row.build) : value?.toBuild ?? null;
    changes.push({ field: label, before: succinct(before?.[key]), after: succinct(after?.[key]), source: after.source || wikiOrigin });
  }
  return changes;
}

export function createProductionWiki(config, dependencies = {}) {
  const clock = dependencies.now || Date.now;
  const fetcher = dependencies.fetcher || fetch;
  const verifyLegacy = dependencies.legacyInactive || legacyInactive;

  function step(kind) {
    return async context => {
      const { signal, mode } = context;
      signal?.throwIfAborted();
      let directory, blockedUntil = 0, denial = null;
      try {
        if (config.productionWiki?.enabled !== true) return result('pending', '正式 Wiki 固定采集尚未启用。', { retryable: false });
        const release = await fs.realpath(config.projectRoot);
        directory = await sharedDirectory(config, release);
        const build = confirmedBuild(await readJSON(path.join(release, 'sources', 'releases', 'catalog.json')));
        const [versionState, missionState, gate] = await Promise.all([
          readJSON(path.join(directory, 'state.json'), true).then(saved =>
            saved ?? readJSON(path.join(release, 'sources', 'wiki-refresh', 'state.json'), true)),
          readJSON(path.join(directory, 'missions', build + '.json'), true).then(saved =>
            saved ?? readJSON(path.join(release, 'sources', 'wiki-missions', build + '.json'), true)),
          readJSON(path.join(directory, gateName), true),
        ]);
        if (versionState) requireCondition(versionState.schema === 1, 'Wiki 构建缓存格式未获确认。');
        if (missionState) requireCondition(missionState.schema === 1 && missionState.version === build, 'Wiki 任务缓存版本未获确认。');
        if (gate) requireCondition(gate.schema === 1 && retryTime(gate.retryAt), 'Wiki 来源退避记录无效。');
        const current = clock();
        const version = kind === 'version';
        const prior = version ? versionState : missionState;
        const sourceLimit = retryTime(gate?.retryAt);
        const versionLimit = blockedVersion(versionState);
        const missionLimit = blockedMission(missionState);
        const ownLimit = version ? retryTime(prior?.retryAt) : retryTime(prior?.retry_at);
        const retryAt = Math.max(sourceLimit, versionLimit, missionLimit, ownLimit);
        const lastCheck = version ? prior?.checkedAt : prior?.checked_at;
        const lastSuccess = version ? prior?.successfulAt : prior?.last_success_at;
        const priorPagination = version ? paginationContext(prior) : null;
        const metrics = { build, checkedAt: lastCheck ?? null, successfulAt: lastSuccess ?? null,
          retryAt: retryAt ? new Date(retryAt).toISOString() : null,
          ...(priorPagination ? { errorContext: priorPagination } : {}) };
        const label = version ? '构建及物品差异' : '任务详情';
        const checkedAt = new Date(current).toISOString();
        const verify = (status, detail, pagination = null) => [{ item: label + ' · ' + build, sourceName: source,
          sourceUrl: wikiOrigin + (version ? '/api/game-versions' : '/api/missions'),
          method: version ? '对照 RSI 确认的 LIVE 构建，复核 Wiki 分页、总数和 UUID'
            : '按本地任务 UUID 和已确认 LIVE 构建复核任务与奖励',
          status, detail: detail + paginationDetail(pagination), checkedAt }];
        if (retryAt > current) {
          const reason = retryAt === sourceLimit ? 'Wiki API HTTP ' + gate.status
            : retryAt === versionLimit ? versionState?.errorReason
              : retryAt === missionLimit ? missionState?.last_attempt?.reason
                : version ? prior?.errorReason : prior?.last_attempt?.reason;
          return result('backoff', 'Wiki 来源仍在退避期，沿用已核验缓存。', {
            metrics: { ...metrics, retryReason: typeof reason === 'string' ? reason.slice(0, 200) : null },
            verification: verify('backoff', '按既有退避期限暂停外部取数，保留最近成功记录。',
              reason === 'invalid_next_page' ? priorPagination : null),
          });
        }
        if (mode === 'preview') {
          return result(lastSuccess ? 'unchanged' : 'pending',
            lastSuccess ? '已预览 Wiki 缓存与上次核验记录。' : 'Wiki 缓存尚无成功核验记录。', { metrics, checked: [label] });
        }
        requireCondition(mode === 'apply', 'Wiki 执行模式无效。');
        if (!eligible(lastCheck, version ? versionInterval : missionInterval, current) && !retryTime(version ? prior?.retryAt : prior?.retry_at)) {
          return result(lastSuccess ? 'unchanged' : 'pending', 'Wiki 缓存仍在核验间隔内。', {
            metrics, checked: [label], verification: verify('skipped', '复用了本检查间隔内的缓存。'),
          });
        }
        if (process.platform === 'linux' && config.productionWiki.verifyLegacyStopped !== false && !await verifyLegacy(signal)) {
          return result('pending', '等待确认原 Wiki 采集服务已停止。', { metrics, retryable: false });
        }
        const guardedFetch = async (input, init = {}) => {
          signal?.throwIfAborted();
          requireCondition(!denial, 'Wiki 已拒绝本轮请求。');
          const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
          requireCondition(url.origin === wikiOrigin && !url.username && !url.password, 'Wiki 请求地址超出授权来源。');
          const signals = [signal, init.signal].filter(Boolean);
          const response = await fetcher(url, { ...init, redirect: 'error',
            ...(signals.length ? { signal: AbortSignal.any(signals) } : {}) });
          const contentType = response.headers.get('Content-Type') || '';
          const challenge = !!response.headers.get('cf-mitigated') || /text\/html/i.test(contentType);
          if (!blockedStatus.has(response.status) && !challenge) return response;
          denial = { status: blockedStatus.has(response.status) ? response.status : 403 };
          const upstreamRetry = response.headers.get('Retry-After');
          blockedUntil = Math.max(clock() + 3600_000, parseDelay(upstreamRetry, clock()));
          await response.body?.cancel().catch(() => {});
          return new Response(null, { status: denial.status, headers: upstreamRetry ? { 'Retry-After': upstreamRetry } : {} });
        };
        context.progress?.('使用既有 Wiki 缓存与退避核验' + label);
        let collected;
        try {
          if (version) {
            const { refreshWikiVersions } = await import(pathToFileURL(path.join(release, 'wiki-version-refresh.mjs')).href);
            collected = await refreshWikiVersions({ root: release, stateDirectory: directory,
              fetcher: guardedFetch, wait: (ms) => delay(ms, undefined, { signal }), now: clock,
              force: false, intervalMs: () => versionInterval });
          } else {
            const { refreshWikiMissions } = await import(pathToFileURL(path.join(release, 'wiki-mission-refresh.mjs')).href);
            collected = await refreshWikiMissions({ root: release, stateDir: directory, fetcher: guardedFetch, now: clock, force: false, limit: 6 });
          }
        } finally {
          if (denial) {
            const until = Math.max(blockedUntil, retryTime(collected?.retryAt ?? collected?.retry_at));
            await saveGate(directory, { schema: 1, status: denial.status, retryAt: new Date(until).toISOString() });
          }
        }
        signal?.throwIfAborted();
        const finalMetrics = { ...metrics, status: collected?.status,
          checkedAt: collected?.checkedAt ?? collected?.checked_at ?? metrics.checkedAt,
          successfulAt: collected?.successfulAt ?? collected?.last_success_at ?? metrics.successfulAt,
          retryAt: collected?.retryAt ?? collected?.retry_at ?? metrics.retryAt };
        // New successful results must not retain a prior failure's diagnostic.
        delete finalMetrics.errorContext;
        const currentPagination = version ? paginationContext(collected) : null;
        if (currentPagination) finalMetrics.errorContext = currentPagination;
        if (['stale', 'retry_pending'].includes(collected?.status)) {
          return result('failed', 'Wiki 来源取数失败，仍使用上次可用证据。', {
            metrics: finalMetrics, failed: [collected.errorReason || collected.last_attempt?.reason || label],
            verification: verify('failed', '本轮请求或校验未完成，保留上次可用证据。', currentPagination) });
        }
        if (version && ['current', 'updated', 'candidate'].includes(collected?.status)) {
          const changes = versionChanges(prior, collected);
          return result(changes.length ? 'changed' : 'unchanged',
            changes.length ? 'Wiki 构建证据有变化，已保存到共享缓存。' : 'Wiki 构建核验完成，未发现新差异。',
            { changes, checked: [label], metrics: finalMetrics,
              verification: verify('verified', '版本索引与本轮适用构建资料通过校验，结果已记入 Wiki 缓存。') });
        }
        if (!version && collected?.status === 'ready') {
          const after = await readJSON(path.join(directory, 'missions', build + '.json'));
          const changes = missionChanges(prior, after, build);
          const pending = collected.pending ?? Object.keys(after.pending || {}).length;
          return result(changes.length ? 'changed' : 'unchanged',
            changes.length ? 'Wiki 任务证据有变化，已保存到共享缓存。' : 'Wiki 任务核验完成，未发现新差异。',
            { changes, checked: [label], verification: verify(pending ? 'pending' : 'verified',
              '本批通过 ' + (collected.accepted ?? 0) + ' 条，缓存中仍待核 ' + pending + ' 条。'),
              metrics: { ...finalMetrics, accepted: collected.accepted, pending, checkedAt: after.checked_at,
              successfulAt: after.last_success_at } });
        }
        if (['skipped', 'not_due'].includes(collected?.status) && lastSuccess && retryTime(finalMetrics.retryAt) <= clock()) {
          return result('unchanged', '沿用本核验间隔内成功核实的 Wiki 资料。', { metrics: finalMetrics, checked: [label] });
        }
        return result('pending', 'Wiki 当前未完成新核验，已保留已有缓存。', {
          metrics: finalMetrics, checked: [label], verification: verify('pending', '上游尚无可用于本轮确认的结果。'),
        });
      } catch (error) {
        if (signal?.aborted) throw signal.reason;
        const detail = error?.message || '';
        return result('failed', /^[\u3400-\u9fff]/.test(detail) ? detail : 'Wiki 缓存无效或核验未完成。',
          { failed: [kind] });
      }
    };
  }

  return { wikiVersion: step('version'), wikiMissions: step('missions') };
}

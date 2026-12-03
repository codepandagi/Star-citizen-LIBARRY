import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { stepOutcome } from './store.mjs';

export const timeZone = 'Asia/Shanghai';
export const schedule = Object.freeze({
  incremental: Object.freeze(['00:05', '09:00', '17:00']),
  guard: '01:00',
  maintenance: Object.freeze(['01:00', '09:00', '17:00'])
});
const slots = ['00:05', '01:00', '09:00', '17:00'];
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
const accepted = new Set(['changed', 'unchanged', 'skipped']);
const taskResults = new Set([...accepted, 'deferred', 'pending', 'backoff', 'failed', 'restored']);
const evidenceOnly = new Set(['commerce', 'wbccu', 'events', 'creator']);

function retryAllowed(step, date) {
  if (!step) return true;
  if (accepted.has(step.status) || step.retryable === false || Date.parse(step.metrics?.retryAt) > +date) return false;
  return !(step.status === 'deferred' && evidenceOnly.has(step.key));
}

export function beijing(date) {
  const fields = Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]));
  return { day: `${fields.year}-${fields.month}-${fields.day}`, time: `${fields.hour}:${fields.minute}` };
}

function slotAt(day, time) {
  return new Date(`${day}T${time}:00+08:00`).toISOString();
}
function shiftDay(date, delta) {
  return beijing(new Date(date.getTime() + delta * 86_400_000)).day;
}
export function periodFor(date) {
  const { day, time } = beijing(date);
  const due = slots.findLast(slot => slot <= time);
  const next = slots.find(slot => slot > time);
  return {
    due: due ? { day, time: due } : { day: shiftDay(date, -1), time: '17:00' },
    nextAt: next ? slotAt(day, next) : slotAt(shiftDay(date, 1), '00:05')
  };
}

function birth(pid) {
  if (process.platform !== 'linux') return '';
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
    return stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];
  } catch { return ''; }
}
const worker = `${hostname()}|${birth(process.pid)}|${randomUUID()}`;
function ownerDead(name, pid) {
  const [machine, started] = String(name).split('|');
  if (machine !== hostname()) return false;
  try { process.kill(pid, 0); } catch (error) { return error.code === 'ESRCH'; }
  const currentBirth = birth(pid);
  return Boolean(started && currentBirth && started !== currentBirth);
}

export function createScheduler(store, adapters, options = {}) {
  const now = options.now ?? (() => new Date());
  const enabled = options.scheduleEnabled === true;
  const publishedKeys = new Set(options.requireOnline === false ? [] : ['incremental', 'rsiNews']);
  const stepTimeout = options.stepTimeoutMs ?? 8 * 60_000;
  const stepGroups = {
    incremental: options.incrementalSteps ?? ['incremental', 'rsiNews', 'news', 'wiki'].filter(key => adapters[key]),
    maintenance: options.maintenanceSteps ?? ['events', 'health', 'pages', 'backup', 'retention'].filter(key => adapters[key])
  };
  for (const plan of Object.values(stepGroups)) {
    if (!Array.isArray(plan) || new Set(plan).size !== plan.length || plan.some(key => typeof adapters[key] !== 'function')) {
      throw new Error('任务组含未登记或重复的来源');
    }
  }
  const windows = options.scheduledSourceWindows ?? {};
  const daily = new Set(options.onceDailySources ?? []);
  const weekdays = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const windowTimes = rule => rule.times ?? [rule.time];
  for (const [key, rule] of Object.entries(windows)) {
    const oneWindow = rule && typeof rule === 'object' && !Array.isArray(rule)
      && (Object.hasOwn(rule, 'time') !== Object.hasOwn(rule, 'times'));
    const times = oneWindow ? windowTimes(rule) : [];
    if (!Object.hasOwn(adapters, key) || !oneWindow || !Array.isArray(times) || !times.length
        || new Set(times).size !== times.length || times.some(time => !slots.includes(time))
        || (rule.weekday !== undefined && !weekdays.includes(rule.weekday))
        || (rule.firstWeek !== undefined && typeof rule.firstWeek !== 'boolean')) {
      throw new Error('来源排程必须使用已登记的来源和固定检查点');
    }
  }
  for (const key of daily) {
    if (!Object.hasOwn(windows, key) || !windows[key].time || windows[key].weekday || windows[key].firstWeek) {
      throw new Error('每日限查来源须绑定每日检查点');
    }
  }
  const allKinds = [...new Set(['incremental', 'maintenance', ...Object.keys(adapters)])].filter(key => !['guard', 'restore'].includes(key));
  let current;
  let drainPromise;
  let stopped = false;

  const sources = () => {
    const overrides = { ...options.initialSources, ...store.setting('sources', {}) };
    return Object.fromEntries(Object.keys(adapters).filter(key => key !== 'restore').map(name => [
      name, { name, enabled: overrides[name] !== false }
    ]));
  };
  function plan(kind, { slot } = {}) {
    const group = stepGroups[kind] ?? (Object.hasOwn(adapters, kind) ? [kind] : []);
    const state = sources();
    return group.filter(key => {
      if (!state[key]?.enabled) return false;
      if (!slot && daily.has(key)) return false;
      const window = slot && windows[key];
      if (!window) return true;
      const sameDay = weekdays[new Date(slot.day + 'T00:00:00Z').getUTCDay()];
      return windowTimes(window).includes(slot.time) && (!window.weekday || window.weekday === sameDay)
        && (!window.firstWeek || Number(slot.day.slice(-2)) <= 7);
    });
  }
  function morning(day) { return store.forKey(`${day}/00:05/incremental`); }
  function scheduledJobs({ day, time }) {
    const slotKey = `${day}/${time}`;
    const active = store.active();
    const status = active ? 'waiting' : 'queued';
    const kinds = time === '00:05' ? ['incremental']
      : time === '01:00' ? ['guard', 'maintenance'] : ['incremental', 'maintenance'];
    return kinds.map(kind => {
      const first = kind === 'guard' ? morning(day) : null;
      const wait = kind === 'guard' && first?.status === 'running'
        ? `等待当天 00:05 原任务 #${first.id} 结束后判断`
        : active ? `等待当前执行的任务 #${active.id}` : '已到计划时间，进入队列';
      return { kind, day, slotKey, status, trigger: 'scheduled', plannedAt: slotAt(day, time),
        uniqueKey: `${slotKey}/${kind}`, summary: wait, plan: plan(kind, { slot: { day, time } }), targetId: first?.id };
    });
  }

  function guard(run) {
    const original = morning(run.day);
    const previousPlan = original ? JSON.parse(original.plan) : plan('incremental', { slot: { day: run.day, time: '00:05' } });
    const recorded = new Map((original ? store.getSteps(original.id) : []).map(step => [step.key, step]));
    const done = new Set([...recorded.values()].filter(step => accepted.has(step.status)).map(step => step.key));
    const remaining = previousPlan.filter(key => !done.has(key));
    const date = now();
    // An older 00:05 plan can predate a source-window change. Its history is
    // retained, but the 01:00 repair must still respect the current windows.
    const repairTime = run.slot_key?.split('/').at(-1);
    const retryable = remaining.filter(key => retryAllowed(recorded.get(key), date)
      && (!windows[key] || windowTimes(windows[key]).includes(repairTime)));
    const base = { targetId: original?.id ?? null, targetStatus: original?.status ?? 'missing',
      skippedSources: [...done], remainingSources: remaining };
    if (original && done.size > 0 && remaining.length === 0) {
      return store.finish(run.id, 'skipped', `当天 00:05 任务 #${original.id} 的全部步骤已有完成记录，本次增量跳过`, {
        ...base, decision: 'skip'
      }, now());
    }
    if (!remaining.length) {
      return store.finish(run.id, 'failed', '当天增量任务缺少可执行来源，请检查来源设置', {
        ...base, decision: 'no-enabled-source'
      }, now());
    }
    if (!retryable.length) {
      const inBackoff = remaining.every(key => Date.parse(recorded.get(key)?.metrics?.retryAt) > +date);
      return store.finish(run.id, inBackoff ? 'backoff' : 'pending',
        '00:05 待处理步骤仍在退避或等待证据，按后续定时轮次继续核验。', { ...base, decision: 'wait' }, date);
    }
    const reason = original ? `当天 00:05 任务 #${original.id} 有未完成步骤` : '当天 00:05 任务没有启动记录';
    return store.transaction(() => {
      const retry = store.queue({ kind: 'incremental', trigger: 'retry', day: run.day, plannedAt: run.planned_at,
        parentId: run.id, targetId: original?.id, mode: 'apply', slotKey: run.slot_key,
        uniqueKey: `${run.slot_key}/repair`, plan: retryable, summary: `${reason}，补跑 ${retryable.join('、')}` }, now());
      return store.finish(run.id, 'success', `${reason}，已登记补跑 #${retry.id}`, {
        ...base, waitingSources: remaining.filter(key => !retryable.includes(key)), retryId: retry.id, decision: 'retry'
      }, now());
    });
  }

  function reportSteps(steps) {
    const counts = { added: 0, modified: 0, unchanged: 0, failed: 0, deferred: 0 };
    const outcomes = { completed: 0, failed: 0, waiting: 0, backoff: 0, skipped: 0 };
    for (const step of steps) {
      outcomes[stepOutcome(step)]++;
      if (step.status === 'unchanged') counts.unchanged += (step.checked?.length || 1);
      if (step.status === 'failed') counts.failed += (step.failed?.length || 1);
      if (['deferred', 'pending', 'backoff'].includes(step.status)) counts.deferred++;
      for (const change of step.changes ?? []) counts[change.before == null ? 'added' : 'modified']++;
    }
    return { counts, outcomes, online: steps.some(step => step.online === true),
      checkedSources: steps.filter(step => step.status !== 'skipped').map(step => step.key), stepCount: steps.length };
  }

  function dailySkip(key, run) {
    const date = now();
    const today = beijing(date).day;
    if (run.mode !== 'apply' || run.trigger !== 'scheduled' || run.day !== today
        || run.slot_key !== `${today}/${windows[key].time}`) {
      return { status: 'skipped', summary: `每天北京时间 ${windows[key].time} 检查一次，本轮未查。` };
    }
    const marker = `daily-source/${key}`;
    return store.transaction(() => {
      const prior = store.setting(marker, null);
      if (prior?.day === today) {
        return { status: 'skipped', summary: `当天已登记检查 #${prior.runId}，本轮未重复请求。` };
      }
      store.set(marker, { day: today, runId: run.id, attemptedAt: date.toISOString() });
      return null;
    });
  }

  async function execute(run) {
    if (run.kind === 'guard') {
      guard(run);
      return;
    }
    const keys = JSON.parse(run.plan);
    if (!keys.length) {
      store.finish(run.id, 'skipped', '这一轮没有启用的来源', {}, now());
      return;
    }
    current = { id: run.id, controller: new AbortController() };
    const results = [];
    try {
      for (const key of keys) {
        if (store.get(run.id).cancelled || stopped) break;
        const startedAt = now().toISOString();
        store.updateReport(run.id, { ...reportSteps(results), currentStep: key, expectedSteps: keys.length }, now());
        store.addLog(run.id, 'info', `正在检查 ${key}`, now());
        const timeout = new AbortController();
        const timer = setTimeout(() => {
          timeout.abort(new Error(`步骤 ${key} 超过时限`));
          store.addLog(run.id, 'warning', '达到步骤时限，正在等待安全停止', now());
        }, stepTimeout);
        timer.unref?.();
        const watchdog = options.onHung ? setTimeout(() => options.onHung(run.id, key), stepTimeout + 30_000) : null;
        watchdog?.unref?.();
        let result;
        try {
          const signal = AbortSignal.any([current.controller.signal, timeout.signal]);
          signal.throwIfAborted();
          const skipped = daily.has(key) ? dailySkip(key, run) : null;
          result = skipped ?? await adapters[key]({
            signal, mode: run.mode, input: JSON.parse(run.input), plan: { id: run.id, step: key, kind: run.kind, trigger: run.trigger,
              plannedAt: run.planned_at, targetId: run.target_id, day: run.day },
            progress: message => store.addLog(run.id, 'info', message, now())
          });
          if (!taskResults.has(result?.status)) throw new Error('来源没有返回可用的执行结果');
          if (publishedKeys.has(key) && run.mode === 'apply'
              && result.status === 'changed' && !result.online) {
            result = { ...result, status: 'pending', staged: true,
              summary: `${result.summary || '候选已有变化'}。正式页面生效待验证。` };
          }
        } catch (error) {
          result = { status: 'failed', summary: timeout.signal.aborted ? timeout.signal.reason.message
            : String(error?.message ?? error), online: false };
        } finally {
          clearTimeout(timer);
          if (watchdog) clearTimeout(watchdog);
        }
        results.push(store.recordStep(run.id, key, { ...result, startedAt, finishedAt: now().toISOString() }, now()));
        store.addLog(run.id, accepted.has(result.status) ? 'info' : 'warning', result.summary ?? result.status, now());
      }
      const bad = results.filter(step => !accepted.has(step.status));
      const report = { ...reportSteps(results), expectedSteps: keys.length };
      const { completed, failed, waiting, backoff } = report.outcomes;
      const cancelled = store.get(run.id).cancelled || stopped;
      if (cancelled) store.finish(run.id, 'cancelled', '已在安全停止点结束，保留实际完成的步骤', report, now());
      else if (bad.some(step => step.status === 'restored') && bad.length === 1) {
        store.finish(run.id, 'restored', '存在失败步骤，恢复结果已记录', report, now());
      } else if (bad.length) {
        const status = failed ? completed ? 'partial' : 'failed' : waiting ? 'pending' : 'backoff';
        const summary = [`${completed} 项已完成`, failed && `${failed} 项失败`,
          waiting && `${waiting} 项待核实`, backoff && `${backoff} 项退避中`].filter(Boolean).join('，');
        store.finish(run.id, status, summary, report, now());
      } else {
        const changed = results.some(step => step.status === 'changed');
        const status = changed ? 'success' : results.every(step => step.status === 'skipped') ? 'skipped' : 'unchanged';
        const summary = { success: '已完成，发现已记录的变化', unchanged: '检查完整，未发现变化', skipped: '计划步骤本轮均跳过' };
        store.finish(run.id, status, summary[status], report, now());
      }
    } finally {
      current = null;
    }
  }

  function drain() {
    if (drainPromise || stopped) return drainPromise;
    drainPromise = Promise.resolve().then(async () => {
      for (let run = store.claim(worker, process.pid, now()); run && !stopped;
           run = stopped ? null : store.claim(worker, process.pid, now())) {
        try { await execute(run); }
        catch (error) { store.finish(run.id, 'failed', `执行器错误：${error?.message ?? error}`, {}, now()); }
      }
    }).finally(() => { drainPromise = null; });
    return drainPromise;
  }

  function tick() {
    const date = now();
    if (stopped) return;
    store.recover(ownerDead, date);
    if (current && store.get(current.id).cancelled) current.controller.abort(new Error('用户取消'));
    if (enabled) {
      const due = periodFor(date).due;
      const slotKey = `${due.day}/${due.time}`;
      store.schedule(slotKey, scheduledJobs(due), date);
    }
    return drain();
  }

  function action({ action: name, id, kind = 'incremental', sources: switches, name: filename } = {}) {
    const date = now();
    if (name === 'pause' || name === 'resume') {
      const result = store.togglePause(name === 'pause', date);
      if (!result.paused) tick();
      return result;
    }
    if (name === 'configure') {
      if (!switches || typeof switches !== 'object' || Array.isArray(switches)
          || Object.entries(switches).some(([key, value]) => !Object.hasOwn(sources(), key) || typeof value !== 'boolean')) {
        throw new Error('来源选项无效');
      }
      store.set('sources', { ...store.setting('sources', {}), ...switches });
      return { sources: sources(), active: store.active() };
    }
    if (name === 'cancel') {
      if (!Number.isSafeInteger(id) || id <= 0 || !store.get(id)) throw new Error('找不到要取消的任务');
      const run = store.requestCancel(id, date);
      if (current?.id === id) current.controller.abort(new Error('用户取消'));
      return { run };
    }
    if (name === 'restore') {
      if (typeof filename !== 'string' || !/^ops-[A-Za-z0-9_-]{1,80}\.tmp$/.test(filename) || !adapters.restore) {
        throw new Error('只能选择本后台已整理的临时文件');
      }
      const result = store.manual({ kind: 'restore', mode: 'apply', trigger: 'manual',
        day: beijing(date).day, plannedAt: date.toISOString(), plan: ['restore'],
        input: { name: filename }, summary: `登记恢复 ${filename}` }, date);
      if (result.run) drain();
      return result;
    }
    if (!['run', 'preview', 'retry'].includes(name)) throw new Error('未知操作');
    const target = name === 'retry' && Number.isSafeInteger(id) ? store.row(id) : null;
    if (name === 'retry' && !['failed', 'partial', 'pending', 'backoff', 'restored', 'cancelled'].includes(target?.status)) {
      throw new Error('请选择有未完成步骤的任务');
    }
    if (target) kind = target.kind;
    if (!allKinds.includes(kind) && target?.kind !== 'restore') throw new Error('未知任务类型');
    const recorded = new Map((target ? store.getSteps(target.id) : []).map(step => [step.key, step]));
    const keys = target ? JSON.parse(target.plan).filter(key => retryAllowed(recorded.get(key), date) && !daily.has(key)) : plan(kind);
    if (daily.has(kind)) throw new Error(`此来源固定在北京时间 ${windows[kind].time} 每天检查一次`);
    if (!keys.length) throw new Error('没有需要执行的来源。待核实或退避中的来源将按定时轮次继续检查。');
    const mode = name === 'preview' ? 'preview' : target?.mode ?? 'apply';
    const result = store.manual({ kind, mode, trigger: name === 'retry' ? 'retry' : 'manual',
      day: beijing(date).day, plannedAt: date.toISOString(), targetId: target?.id, plan: keys,
      input: target ? JSON.parse(target.input) : undefined,
      summary: name === 'retry' ? `仅重试 #${id} 未完成步骤：${keys.join('、')}` : undefined }, date);
    if (result.run) drain();
    return result;
  }
  function summary() {
    const date = now();
    const paused = store.setting('paused', false);
    return {
      timeZone, schedule, paused, scheduleEnabled: enabled, nextRunAt: enabled && !paused ? periodFor(date).nextAt : null,
      active: store.active(), latestSuccess: store.latestSuccess(), totals: store.totals(beijing(date).day),
      latestPublished: store.latestPublished(), outcomes: store.dayOutcomes(beijing(date).day),
      kinds: allKinds, sources: sources(), health: store.latestStep('health'), supportsRestore: Boolean(adapters.restore)
    };
  }
  async function stop() {
    stopped = true;
    current?.controller.abort(new Error('执行服务停止'));
    await drainPromise;
  }
  return { tick, drain, action, summary, stop };
}

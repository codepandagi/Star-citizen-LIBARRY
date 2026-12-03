import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApi } from './ops.mjs';
import { beijing, createScheduler, periodFor } from './scheduler.mjs';
import { createStore } from './store.mjs';

const beijingDate = (time, day = '2026-11-16') => new Date(`${day}T${time}:00+08:00`);
const ok = { status: 'unchanged', summary: '来源完整，无变化' };

function fixture(t, { time = '00:05', steps, ...extra } = {}) {
  const store = createStore(':memory:');
  let instant = beijingDate(time);
  const seen = [];
  const adapters = steps ?? {
    incremental: async () => ok, wiki: async () => ok,
    health: async () => ok, events: async () => ok
  };
  const traced = Object.fromEntries(Object.entries(adapters).map(([key, value]) => [key, async context => {
    seen.push({ key, ...context.plan, mode: context.mode });
    return value(context);
  }]));
  const scheduler = createScheduler(store, traced, { scheduleEnabled: true, now: () => instant, ...extra });
  t.after(async () => { await scheduler.stop(); store.close(); });
  return {
    store, scheduler, seen,
    at(time, day) { instant = beijingDate(time, day); return scheduler.tick(); },
    row(time, kind, day = '2026-11-16') { return store.forKey(`${day}/${time}/${kind}`); }
  };
}

test('Beijing clock, successful no-change 00:05 skips only the 01:00 incremental task', async t => {
  const f = fixture(t);
  assert.deepEqual(beijing(new Date('2026-11-15T16:05:00Z')), { day: '2026-11-16', time: '00:05' });
  assert.equal(periodFor(beijingDate('17:00')).nextAt, beijingDate('00:05', '2026-11-17').toISOString());
  await f.at('00:05');
  await f.at('01:00');
  assert.equal(f.row('00:05', 'incremental').status, 'unchanged');
  assert.equal(f.row('01:00', 'guard').status, 'skipped');
  assert.equal(f.row('01:00', 'maintenance').status, 'unchanged');
  assert.equal(f.seen.filter(step => step.key === 'incremental').length, 1);
  await f.at('09:00');
  await f.at('17:00');
  assert.equal(f.seen.filter(step => step.key === 'incremental').length, 3);
  assert.equal(f.seen.filter(step => step.key === 'health').length, 3);
  const count = f.store.list().items.length;
  await f.at('17:11');
  assert.equal(f.store.list().items.length, count);
});

test('daily, weekly and monthly checks use only configured Beijing windows', async t => {
  const f = fixture(t, {
    steps: { incremental: async () => ok, health: async () => ok,
      creator: async () => ok, media: async () => ok, weekly: async () => ok, monthly: async () => ok },
    incrementalSteps: ['incremental'],
    maintenanceSteps: ['health', 'creator', 'media', 'weekly', 'monthly'],
    scheduledSourceWindows: {
      creator: { time: '09:00' }, media: { time: '17:00', weekday: 'TH' },
      weekly: { time: '09:00', weekday: 'MO' }, monthly: { time: '17:00', weekday: 'MO', firstWeek: true }
    }
  });
  await f.at('00:05', '2026-11-02');
  await f.at('01:00', '2026-11-02');
  await f.at('09:00', '2026-11-02');
  await f.at('17:00', '2026-11-02');
  await f.at('17:00', '2026-11-05');
  await f.at('17:00', '2026-11-09');
  assert.deepEqual(f.seen.filter(step => !['incremental', 'health'].includes(step.key))
    .map(({ key, day, plannedAt }) => [key, day, plannedAt]), [
    ['creator', '2026-11-02', '2026-11-02T01:00:00.000Z'],
    ['weekly', '2026-11-02', '2026-11-02T01:00:00.000Z'],
    ['monthly', '2026-11-02', '2026-11-02T09:00:00.000Z'],
    ['media', '2026-11-05', '2026-11-05T09:00:00.000Z']
  ]);
});

test('official-only 00:05 excludes Wiki, then 09:00 and 17:00 complete Wiki without adding schedule slots', async t => {
  const f = fixture(t, {
    steps: {
      rsiNews: async () => ({ status: 'changed', online: true }), commerce: async () => ok,
      wikiVersion: async () => ({ status: 'failed', summary: '分页结构仍待修复' }),
      wikiMissions: async () => ok, health: async () => ok
    },
    incrementalSteps: ['rsiNews', 'commerce', 'wikiVersion', 'wikiMissions'], maintenanceSteps: ['health'],
    scheduledSourceWindows: {
      wikiVersion: { times: ['09:00', '17:00'] }, wikiMissions: { times: ['09:00', '17:00'] }
    }
  });
  await f.at('00:05');
  const first = f.store.detail(f.row('00:05', 'incremental').id);
  assert.deepEqual(first.steps.map(step => step.key), ['rsiNews', 'commerce']);
  assert.equal(first.status, 'success');
  await f.at('01:00');
  assert.equal(f.row('01:00', 'guard').status, 'skipped');
  assert.equal(f.seen.filter(step => step.key.startsWith('wiki')).length, 0);
  await f.at('09:00');
  await f.at('17:00');
  assert.equal(f.row('09:00', 'incremental').status, 'partial');
  assert.equal(f.row('17:00', 'incremental').status, 'partial');
  assert.deepEqual(f.seen.filter(step => step.key === 'wikiVersion').map(step => step.plannedAt),
    ['2026-11-16T01:00:00.000Z', '2026-11-16T09:00:00.000Z']);
  const count = f.store.list().items.length;
  await f.at('17:20');
  assert.equal(f.store.list().items.length, count);
  assert.equal(f.scheduler.summary().nextRunAt, beijingDate('00:05', '2026-11-17').toISOString());
});

test('01:00 repairs only the failed official source; manual Wiki requests remain available', async t => {
  let calls = 0;
  const f = fixture(t, {
    steps: {
      rsiNews: async () => ++calls === 1 ? { status: 'failed', summary: '官方接口暂时失败' } : ok,
      commerce: async () => ok, wikiVersion: async () => ({ status: 'backoff',
        metrics: { retryAt: beijingDate('09:00').toISOString() } })
    },
    incrementalSteps: ['rsiNews', 'commerce', 'wikiVersion'], maintenanceSteps: [],
    scheduledSourceWindows: { wikiVersion: { times: ['09:00', '17:00'] } }
  });
  await f.at('00:05');
  await f.at('01:00');
  const guard = f.store.detail(f.row('01:00', 'guard').id);
  assert.deepEqual(f.store.detail(guard.retryId).steps.map(step => step.key), ['rsiNews']);
  assert.equal(f.seen.filter(step => step.key === 'wikiVersion').length, 0);
  const requested = f.scheduler.action({ action: 'run', kind: 'wikiVersion' });
  await f.scheduler.drain();
  assert.equal(f.store.detail(requested.run.id).status, 'backoff');
  assert.equal(f.seen.filter(step => step.key === 'wikiVersion').length, 1);
});

test('01:00 does not replay Wiki from a morning plan created before the window change', async t => {
  const f = fixture(t, {
    steps: { rsiNews: async () => ok, wikiVersion: async () => ok },
    incrementalSteps: ['rsiNews', 'wikiVersion'], maintenanceSteps: [],
    scheduledSourceWindows: { wikiVersion: { times: ['09:00', '17:00'] } }
  });
  const morning = f.store.queue({ kind: 'incremental', trigger: 'scheduled', day: '2026-11-16',
    slotKey: '2026-11-16/00:05', uniqueKey: '2026-11-16/00:05/incremental',
    plannedAt: beijingDate('00:05').toISOString(), plan: ['rsiNews', 'wikiVersion'] }, beijingDate('00:05'));
  f.store.recordStep(morning.id, 'rsiNews', ok, beijingDate('00:05'));
  f.store.recordStep(morning.id, 'wikiVersion', { status: 'failed', summary: '原分页失败' }, beijingDate('00:05'));
  f.store.finish(morning.id, 'partial', '1 项已完成，1 项失败', {}, beijingDate('00:05'));
  await f.at('01:00');
  assert.equal(f.row('01:00', 'guard').status, 'pending');
  assert.equal(f.row('00:05', 'incremental').status, 'partial');
  assert.equal(f.seen.length, 0);
  await f.at('09:00');
  assert.equal(f.row('09:00', 'incremental').status, 'unchanged');
  assert.equal(f.seen.filter(step => step.key === 'wikiVersion').length, 1);
});

test('multiple source windows reject ambiguous or extra schedule points and stay incompatible with once-daily markers', t => {
  const store = createStore(':memory:');
  t.after(() => store.close());
  for (const rule of [{ times: [] }, { times: ['09:00', '09:00'] }, { times: ['06:05'] },
    { times: '09:00' }, { time: '09:00', times: ['17:00'] }]) {
    assert.throws(() => createScheduler(store, { wikiVersion: async () => ok }, {
      incrementalSteps: ['wikiVersion'], maintenanceSteps: [], scheduledSourceWindows: { wikiVersion: rule }
    }), /固定检查点/);
  }
  assert.throws(() => createScheduler(store, { wikiVersion: async () => ok }, {
    incrementalSteps: ['wikiVersion'], maintenanceSteps: [],
    scheduledSourceWindows: { wikiVersion: { times: ['09:00', '17:00'] } }, onceDailySources: ['wikiVersion']
  }), /每日检查点/);
});

test('WBCCU attempts only the 09:00 slot once per Beijing day even on failure', async t => {
  const f = fixture(t, {
    steps: { incremental: async () => ok, wbccu: async () => ({ status: 'failed', summary: 'blocked' }) },
    incrementalSteps: ['incremental', 'wbccu'], scheduledSourceWindows: { wbccu: { time: '09:00' } },
    onceDailySources: ['wbccu']
  });
  await f.at('00:05');
  await f.at('01:00');
  await f.at('09:00');
  assert.throws(() => f.scheduler.action({ action: 'run', kind: 'wbccu' }), /09:00/);
  assert.throws(() => f.scheduler.action({ action: 'retry', id: f.row('09:00', 'incremental').id }), /没有需要执行/);
  f.scheduler.action({ action: 'run', kind: 'incremental' });
  await f.scheduler.drain();
  await f.at('09:05');
  await f.at('17:00');
  await f.at('09:00', '2026-11-17');
  assert.deepEqual(f.seen.filter(step => step.key === 'wbccu').map(step => step.day), ['2026-11-16', '2026-11-17']);
  const history = f.store.stepHistory(['wbccu']);
  assert.equal(history.length, 2);
  assert.equal(history[0].mode, 'apply');
  assert.equal(history[0].runId, f.row('09:00', 'incremental', '2026-11-17').id);
});

test('01:00 retries only failed scopes and links the check and the repair to the original id', async t => {
  let calls = 0;
  const f = fixture(t, { steps: {
    incremental: async () => ok,
    wiki: async () => ++calls === 1 ? { status: 'failed', summary: '分页结构无效' } : ok,
    health: async () => ok
  } });
  await f.at('00:05');
  await f.at('01:00');
  const original = f.row('00:05', 'incremental');
  const guard = f.store.detail(f.row('01:00', 'guard').id);
  const repair = f.store.detail(guard.retryId);
  assert.equal(original.status, 'partial');
  assert.equal(guard.targetId, original.id);
  assert.equal(repair.parentId, guard.id);
  assert.equal(repair.targetId, original.id);
  assert.equal(repair.status, 'unchanged');
  assert.deepEqual(repair.steps.map(step => step.key), ['wiki']);
  assert.equal(f.seen.filter(step => step.key === 'incremental').length, 1);
});

test('verified publishing, failed checks, waiting evidence and cooldown are counted separately', async t => {
  const f = fixture(t, { steps: {
    rsiNews: async ({ mode }) => ({ status: 'changed', online: mode === 'apply', changes: [{ before: null, after: '新闻' }] }),
    wiki: async () => ({ status: 'backoff', metrics: { retryAt: beijingDate('09:00').toISOString() } }),
    wikiMissions: async () => ({ status: 'failed', summary: 'invalid_next_page', metrics: { retryAt: beijingDate('09:00').toISOString() } }),
    commerce: async () => ({ status: 'pending', retryable: false })
  }, incrementalSteps: ['rsiNews', 'wiki', 'wikiMissions', 'commerce'], maintenanceSteps: [] });
  await f.at('00:05');
  const first = f.row('00:05', 'incremental');
  assert.equal(first.status, 'partial');
  assert.deepEqual(f.store.detail(first.id).outcomes, { completed: 1, failed: 1, waiting: 1, backoff: 1, skipped: 0 });
  await f.at('01:00');
  assert.equal(f.row('01:00', 'guard').status, 'pending');
  assert.throws(() => f.scheduler.action({ action: 'retry', id: first.id }), /退避中/);
  assert.equal(f.seen.length, 4);
  assert.deepEqual(f.scheduler.summary().outcomes, { published: 1, failed: 1, waiting: 1, backoff: 1 });
  assert.equal(f.scheduler.summary().latestPublished.id, first.id);
  assert.equal(f.scheduler.summary().latestSuccess, null);
});

test('a retry that only waits for a source is recorded as cooldown rather than partial success', async t => {
  const f = fixture(t, { steps: {
    wiki: async () => ({ status: 'backoff', metrics: { retryAt: beijingDate('09:00').toISOString() } })
  } });
  await f.at('00:05');
  assert.equal(f.row('00:05', 'incremental').status, 'backoff');
  await f.at('01:00');
  assert.equal(f.row('01:00', 'guard').status, 'backoff');
  assert.equal(f.seen.length, 1);
});

test('missing 00:05 cannot be replaced by a previous day or a manual run', async t => {
  const f = fixture(t);
  await f.at('17:00', '2026-11-15');
  f.scheduler.action({ action: 'run', kind: 'incremental' });
  await f.scheduler.drain();
  await f.at('01:00');
  const guard = f.store.detail(f.row('01:00', 'guard').id);
  assert.equal(guard.targetStatus, 'missing');
  assert.equal(guard.targetId, null);
  assert.equal(f.store.detail(guard.retryId).trigger, 'retry');
});

test('running original waits, manual clicking returns the same task, later guard observes completion', async t => {
  let releaseStep;
  let entered;
  const started = new Promise(resolve => { entered = resolve; });
  const delayed = new Promise(resolve => { releaseStep = resolve; });
  const f = fixture(t, { steps: { incremental: async () => { entered(); await delayed; return ok; } } });
  const active = f.at('00:05');
  await started;
  f.at('01:00');
  const guard = f.row('01:00', 'guard');
  assert.equal(guard.status, 'waiting');
  assert.match(guard.summary, /00:05/);
  const click = f.scheduler.action({ action: 'run' });
  assert.equal(click.run, null);
  assert.equal(click.active.id, f.row('00:05', 'incremental').id);
  releaseStep();
  await active;
  assert.equal(f.row('01:00', 'guard').status, 'skipped');
  assert.equal(f.seen.length, 1);
});

test('superseded queued slots are coalesced to the latest regular window', async t => {
  let finish;
  let enter;
  const running = new Promise(resolve => { enter = resolve; });
  const block = new Promise(resolve => { finish = resolve; });
  const f = fixture(t, { steps: { incremental: async () => { enter(); await block; return ok; } } });
  const first = f.at('00:05');
  await running;
  f.at('01:00');
  f.at('09:00');
  f.at('17:00');
  assert.equal(f.row('01:00', 'guard').status, 'skipped');
  assert.equal(f.row('09:00', 'incremental').status, 'skipped');
  finish();
  await first;
  assert.equal(f.row('17:00', 'incremental').status, 'unchanged');
  assert.equal(f.seen.length, 2);
});

test('persistent lock prevents duplicate workers and preserves completed steps after dead worker recovery', t => {
  const dir = mkdtempSync(join(tmpdir(), 'dsa-ops-lock-'));
  const a = createStore(join(dir, 'runs.db'));
  const b = createStore(join(dir, 'runs.db'));
  t.after(() => { a.close(); b.close(); rmSync(dir, { recursive: true }); });
  const now = beijingDate('00:05');
  const task = a.queue({ kind: 'incremental', trigger: 'scheduled', day: '2026-11-16',
    plannedAt: now.toISOString(), plan: ['incremental', 'wiki'] }, now);
  assert.equal(a.claim('worker1', 1000, now).id, task.id);
  assert.equal(b.claim('worker2', 1001, now), null);
  a.recordStep(task.id, 'incremental', ok, now);
  assert.equal(b.recover(() => false, now), null);
  assert.equal(b.recover((owner, pid) => owner === 'worker1' && pid === 1000, now).status, 'partial');
  assert.equal(b.detail(task.id).steps[0].status, 'unchanged');
});

test('uncertain publication remains pending, explicit preview does not publish, cancel waits for checkpoint', async t => {
  let enter;
  const started = new Promise(resolve => { enter = resolve; });
  const f = fixture(t, { scheduleEnabled: false, steps: {
    incremental: async ({ mode }) => ({ status: 'changed', summary: '已创建候选', online: false,
      changes: [{ after: '候选记录' }], mode }),
    health: async ({ signal }) => {
      enter();
      await new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
      return ok;
    }
  } });
  const apply = f.scheduler.action({ action: 'run' }).run;
  await f.scheduler.drain();
  assert.equal(f.store.get(apply.id).status, 'pending');
  assert.equal(f.store.detail(apply.id).steps[0].staged, true);
  const preview = f.scheduler.action({ action: 'preview' }).run;
  await f.scheduler.drain();
  assert.equal(f.store.get(preview.id).status, 'success');
  assert.equal(f.store.get(preview.id).online, false);
  const awaited = f.scheduler.action({ action: 'run', kind: 'health' }).run;
  await started;
  f.scheduler.action({ action: 'cancel', id: awaited.id });
  await f.scheduler.drain();
  assert.equal(f.store.get(awaited.id).status, 'cancelled');
});

test('operator HTTP API authenticates, filters and paginates, and redacts sensitive logs', async t => {
  const f = fixture(t, { scheduleEnabled: false, steps: {
    incremental: async ({ progress }) => { progress('测试 token=SHOULD_BE_HIDDEN'); return ok; }
  } });
  const token = 'fixture-token-not-used-outside-localhost';
  const api = createApi({ token, scheduler: f.scheduler, store: f.store, activities: () => ({ events: [] }) });
  await new Promise((resolve, reject) => api.once('error', reject).listen(0, '127.0.0.1', resolve));
  t.after(() => { api.close(); });
  const root = `http://127.0.0.1:${api.address().port}`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  assert.equal((await fetch(root + '/api/summary')).status, 401);
  const post = body => fetch(root + '/api/action', { method: 'POST', headers, body: JSON.stringify(body) });
  const result = await (await post({ action: 'run' })).json();
  await f.scheduler.drain();
  await (await post({ action: 'preview' })).json();
  await f.scheduler.drain();
  const listing = await (await fetch(root + '/api/runs?after=0&query=%E6%B5%8B%E8%AF%95&limit=1', { headers })).json();
  assert.equal(listing.items.length, 1);
  assert.equal(listing.items[0].id, result.run.id);
  assert.equal(listing.nextCursor, result.run.id);
  const body = await (await fetch(root + '/api/runs/' + result.run.id, { headers })).text();
  assert.match(body, /已隐藏/);
  assert.doesNotMatch(body, /SHOULD_BE_HIDDEN/);
});

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createLocalDashboard } from './local.mjs';
import { createApi } from './ops.mjs';
import { createScheduler } from './scheduler.mjs';
import { createStore } from './store.mjs';

const token = 'supplied-test-secret-12345';
const config = {
  pollMinutes: 5,
  remoteUrl: new URL('http://127.0.0.1:8092'),
  token,
  publicUrls: [
    { label: '首页', url: new URL('https://example.test/') },
    { label: '公开接口', url: new URL('https://example.test/api/stats') },
  ],
};

function fixture() {
  const record = (id, kind, status) => ({
    id, kind, status, trigger: 'manual',
    plannedAt: '2026-11-15T17:00:00.000Z', updatedAt: '2026-11-15T17:01:00.000Z', summary: '待查记录',
  });
  const stub = {
    offline: false, failedAction: false, requests: [], actions: [], probeAuth: [],
    rows: [record(1, 'health', 'succeeded'), record(2, 'incremental', 'partial')],
    later: [record(4, 'incremental', 'succeeded')],
  };
  stub.fetch = async (url, options = {}) => {
    stub.requests.push(url.pathname);
    if (url.hostname === 'example.test') {
      stub.probeAuth.push(options.headers?.Authorization ?? null);
      return new Response('', {status: url.pathname === '/' ? 200 : 503});
    }
    assert.equal(options.headers.Authorization, 'Bearer ' + token);
    if (stub.offline) throw new Error('Upstream simulated down ' + token);
    if (url.pathname === '/api/summary') return Response.json({paused: false, health: {status:'healthy'}, supportsRestore:true});
    if (url.pathname === '/api/activities') return Response.json({events: [], versions: [], coverage: []});
    if (url.pathname === '/api/runs') {
      const after = url.searchParams.get('after');
      const cursor = url.searchParams.get('cursor');
      const filter = url.searchParams.get('kind');
      const limit = Number(url.searchParams.get('limit'));
      const ascending = after !== null;
      const rows = stub.rows.filter(row => (
        (ascending ? row.id > Number(after) : row.id < (cursor === null ? Infinity : Number(cursor)))
        && (!filter || row.kind === filter)
      )).sort((left, right) => ascending ? left.id - right.id : right.id - left.id);
      return Response.json({
        items: rows.slice(0, limit), nextCursor: rows.length > limit ? rows[limit - 1].id : null,
        earliestId: stub.rows[0]?.id ?? null, latestId: stub.rows.at(-1)?.id ?? null,
      });
    }
    if (url.pathname === '/api/action') {
      const request = JSON.parse(options.body);
      stub.actions.push(request);
      if (stub.failedAction) throw new Error('Lost acknowledgement ' + token);
      return Response.json({accepted: true, id: 2});
    }
    const id = Number(url.pathname.split('/').at(-1));
    const row = stub.rows.find(item => item.id === id);
    if (!row) return Response.json({error:'Missing'}, {status:404});
    const afterLog = Number(url.searchParams.get('afterLog') || 0);
    const limit = Number(url.searchParams.get('logLimit') || 100);
    const logs = Array.from({length: 3}, (_,i) => ({id: id*10+i, message: '故障诊断 password=top-secret bearer ' + token}))
      .filter(log => log.id > afterLog);
    return Response.json({
      ...row, logs: logs.slice(0, limit), nextLogCursor: logs.length > limit ? logs[limit-1].id : null,
      authorization: token, private_key: 'private-key-value',
    });
  };
  return stub;
}

async function start(config, options) {
  const local = createLocalDashboard(config, options);
  const started = once(local.server, 'listening');
  local.server.listen(0, '127.0.0.1');
  await started;
  const origin = 'http://127.0.0.1:' + local.server.address().port;
  return {
    ...local, origin,
    async request(route, options) {
      const response = await fetch(origin + route, options);
      return {code: response.status, ...(await response.json())};
    },
    post(route, payload, sourceOrigin = origin) {
      const headers = { Origin: sourceOrigin };
      if (payload) headers['Content-Type'] = 'application/json';
      return this.request(route, {method: 'POST', headers, body: payload ? JSON.stringify(payload) : undefined});
    },
    async close() {
      await new Promise(resolve => local.server.close(resolve));
      await new Promise(resolve => setImmediate(resolve));
    },
  };
}

test('cold offline panel serves status and does not stage actions without a connection', async () => {
  const remote = fixture();
  const local = await start({...config, remoteUrl: null, publicUrls: []}, {
    database: ':memory:', fetchImpl: remote.fetch,
  });
  try {
    assert.equal((await local.request('/api/local-status')).mode, 'unconfigured');
    assert.equal((await local.request('/api/summary')).error.code, 'NO_LOCAL_HISTORY');
    assert.deepEqual((await local.request('/api/runs')).items, []);
    assert.equal((await local.post('/api/action', {action:'run', kind:'incremental'})).error.code, 'REMOTE_UNCONFIGURED');
    assert.equal((await local.post('/api/public-probe')).status, 'unconfigured');
    assert.deepEqual(remote.requests, []);
  } finally { await local.close(); }
});

test('sync, persisted offline data, independent probe, filters and reconnected gap', async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsa-ops-local-test-'));
  const shutdown = () => local?.close();
  const remote = fixture();
  const options = {database: path.join(dir,'history.sqlite'), fetchImpl: remote.fetch};
  let local;
  try {
    local = await start(config, options);
    const connected = await local.post('/api/sync');
    assert.equal(connected.mode, 'connected');
    assert.equal(connected.cache.runs, 2);
    assert.ok(connected.lastSyncAt);
    const detail = await local.request('/api/runs/2');
    assert.equal(detail.id, 2);
    assert.match(detail.logs[0].message, /故障诊断/);
    assert.doesNotMatch(JSON.stringify(detail), /supplied-test-secret|top-secret|private-key-value/);
    const pagedLog = await local.request('/api/runs/2?afterLog=20&logLimit=1');
    assert.deepEqual(pagedLog.logs.map(entry => entry.id), [21]);
    assert.equal(pagedLog.nextLogCursor, 21);
    const probe = await local.post('/api/public-probe');
    assert.equal(probe.status, 'unavailable');
    assert.deepEqual(probe.checks.map(item => item.statusCode), [200, 503]);
    assert.deepEqual(remote.probeAuth, [null, null]);
    assert.equal((await local.request('/api/local-status')).mode, 'connected');
    await local.close();

    remote.offline = true;
    local = await start(config, options);
    const lost = await local.post('/api/sync');
    assert.equal(lost.mode, 'offline');
    assert.equal(lost.lastSyncAt, connected.lastSyncAt);
    assert.equal(lost.publicProbeHistory[0].checkedAt, probe.checkedAt);
    assert.equal((await local.request('/api/summary')).health.status,'healthy');
    assert.equal((await local.request('/api/runs/2')).id, 2);
    const cachedLog = await local.request('/api/runs/2?afterLog=20&logLimit=1');
    assert.deepEqual(cachedLog.logs.map(entry => entry.id), [21]);
    assert.equal(cachedLog.nextLogCursor, 21);
    assert.equal(cachedLog.moreLogsOnServer, false);
    const filtered = await local.request('/api/runs?state=partial&dateFrom=2026-11-16&dateTo=2026-11-16&query=' + encodeURIComponent('故障诊断'));
    assert.deepEqual(filtered.items.map(item => item.id), [2]);
    assert.equal((await local.post('/api/action', {action:'run',kind:'incremental'})).error.code, 'REMOTE_OFFLINE');
    assert.deepEqual(remote.actions, []);

    remote.rows = remote.later;
    remote.offline = false;
    const restored = await local.post('/api/sync');
    assert.deepEqual(restored.cache.gap, {first:3,last:3});
    assert.equal(restored.cache.runs, 3);
    assert.equal((await local.request('/api/runs?after=2')).items[0].id, 4);
    const paged = await local.request('/api/runs?cursor=4&limit=1');
    assert.deepEqual(paged.items.map(item => item.id), [2]);
    assert.equal(paged.nextCursor, 2);
    assert.equal((await local.request('/api/runs?dateFrom=2026-02-31')).error.code, 'INVALID_QUERY');
  } finally {
    await shutdown();
    await rm(dir, {recursive: true, force: true});
  }
});

test('action endpoint checks origin, config format, and never retries an unconfirmed action', async () => {
  const remote = fixture();
  const local = await start(config, {database:':memory:', fetchImpl:remote.fetch});
  try {
    await local.post('/api/sync');
    assert.equal((await local.request('/api/local-config')).supportsRestore, true);
    assert.equal((await local.post('/api/action', {action:'restore',name:'../private.db'})).code, 400);
    assert.equal((await local.post('/api/action', {action:'run',kind:'incremental'}, 'http://untrusted.test')).code, 403);
    assert.equal((await local.post('/api/action', {action:'configure',sources:{source:'yes'}})).code, 400);
    assert.deepEqual(remote.actions, []);
    const configured = await local.post('/api/action', {action:'configure',sources:{rsiNews:true}});
    assert.equal(configured.accepted, true);
    const selected = await local.post('/api/action', {action:'restore',name:'ops-verified.tmp'});
    assert.equal(selected.accepted, true);
    assert.deepEqual(remote.actions, [{action:'configure',sources:{rsiNews:true}}, {action:'restore',name:'ops-verified.tmp'}]);
    remote.failedAction = true;
    const uncertain = await local.post('/api/action', {action:'run',kind:'incremental'});
    assert.equal(uncertain.error.code, 'ACTION_UNCERTAIN');
    await local.sync();
    assert.deepEqual(remote.actions, [{action:'configure',sources:{rsiNews:true}}, {action:'restore',name:'ops-verified.tmp'}, {action:'run',kind:'incremental'}]);
  } finally {
    await local.close();
  }
});

test('dashboard and real management API agree on filters, task actions and logs', async () => {
  const store = createStore(':memory:');
  let clock = new Date('2026-11-15T15:30:00Z');
  const result = async () => ({status:'unchanged',summary:'本机集成测试资料无变化'});
  const scheduler = createScheduler(store, { incremental: result, health: result }, {now: () => clock});
  const coverage = () => ({ items: store.stepHistory(['health']).map(step => ({
    id: 'health-test', status: step.status, runId: step.runId, stepKey: step.key
  })) });
  const remote = createApi({ token, scheduler, store, activities: () => ({events:[],versions:[],coverage:[]}), coverage });
  const remoteReady = once(remote, 'listening');
  remote.listen(0, '127.0.0.1');
  await remoteReady;
  let local;
  try {
    local = await start({
      ...config, remoteUrl: new URL('http://127.0.0.1:' + remote.address().port), publicUrls: [],
    }, {database:':memory:'});
    assert.equal((await local.post('/api/sync')).mode, 'connected');
    const first = await local.post('/api/action', {action:'preview',kind:'incremental'});
    assert.ok(first.run.id);
    await scheduler.drain();
    clock = new Date('2026-11-15T17:30:00Z');
    const second = await local.post('/api/action', {action:'run',kind:'health'});
    assert.ok(second.run.id);
    await scheduler.drain();
    // The automatic read kicked off by the action may have started before the task finished.
    await local.post('/api/sync');
    await local.post('/api/sync');
    const filtered = await local.request('/api/runs?dateFrom=2026-11-16&dateTo=2026-11-16');
    assert.deepEqual(filtered.items.map(item => item.id), [second.run.id]);
    const detail = await local.request('/api/runs/' + second.run.id + '?logLimit=1');
    assert.deepEqual((await local.request('/api/update-coverage')).items, coverage().items);
    assert.equal(coverage().items[0].runId, detail.id);
    assert.equal(detail.status, 'unchanged');
    assert.equal(detail.steps[0].key,'health');
    assert.equal(detail.logs.length,1);
    assert.ok(detail.nextLogCursor);
  } finally {
    if (local) await local.close();
    await new Promise(resolve => remote.close(resolve));
    await scheduler.stop();
    store.close();
  }
});


import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createOfficialStatusRuntime, readLiveOfficialStatus } from './official-status-runtime.mjs';

const source = 'https://status.robertsspaceindustries.com';
const initialTime = Date.parse('2026-11-20T12:13:00.000Z');
const minute = 60_000;
const day = 86_400_000;
const names = ['Platform', 'Persistent Universe', 'Arena Commander'];
const iso = time => new Date(time).toISOString();
const noRequests = () => assert.fail('this result must reuse the existing evidence without contacting an upstream');

function api(state = 'operational', overrides = {}) {
  return { summaryStatus: state, buildDate: '2026-11-12', systems: names.map(name => ({
    name, status: overrides[name] || state, unresolvedIssues: [],
  })) };
}
function page(state = 'operational', overrides = {}) {
  return '<div class="summary" data-status="' + state + '"></div>' + names.map(name =>
    '<div class="component"><span>' + name + '</span><span class="component-status" data-status="' +
    (overrides[name] || state) + '"></span></div>').join('');
}
function mockSource({ rules = 'User-agent: *\nDisallow:\n', state = 'operational', systems = {}, pageState = state,
  pageSystems = systems, handler = null } = {}) {
  const calls = [];
  return { calls, fetcher: async (input, init) => {
    const url = new URL(input);
    assert.equal(url.origin, source);
    assert.equal(init.redirect, 'error');
    assert.ok(init.signal instanceof AbortSignal);
    const request = { path: url.pathname, headers: new Headers(init.headers) };
    calls.push(request);
    if (handler) {
      const response = await handler(request, calls.length);
      if (response) return response;
    }
    if (url.pathname === '/robots.txt') return new Response(rules, { headers: { 'Content-Type': 'text/plain', ETag: '"rules-1"' } });
    if (url.pathname === '/index.json') return Response.json(api(state, systems), { headers: { ETag: '"api-1"' } });
    if (url.pathname === '/') return new Response(page(pageState, pageSystems), { headers: { 'Content-Type': 'text/html', ETag: '"page-1"' } });
    assert.fail('unexpected source path ' + url.pathname);
  } };
}
async function fixture(t, seed = null) {
  const base = path.resolve(os.tmpdir());
  const directory = await fs.mkdtemp(path.join(base, 'dsa-live-status-test-'));
  t.after(async () => {
    assert.equal(path.dirname(directory), base);
    await fs.rm(directory, { recursive: true, force: true });
  });
  const root = path.join(directory, 'release');
  const stateDirectory = path.join(directory, 'shared');
  await Promise.all([fs.mkdir(path.join(root, 'sources', 'community'), { recursive: true }), fs.mkdir(stateDirectory)]);
  if (seed) await fs.writeFile(path.join(root, 'sources', 'community', 'rsi-status-data.json'), JSON.stringify(seed));
  let time = initialTime;
  return { root, stateDirectory, now: () => time, setTime: value => { time = value; }, advance: value => { time += value; } };
}

test('the real-time result has the actual verification time, separate source build date and all official systems', async t => {
  const f = await fixture(t);
  const upstream = mockSource();
  const result = await createOfficialStatusRuntime({ ...f, ...upstream }).get();
  assert.equal(result.mode, 'live');
  assert.equal(result.stale, false);
  assert.equal(result.source, source + '/');
  assert.equal(result.fetched_at, iso(initialTime));
  assert.equal(result.last_success_at, iso(initialTime));
  assert.equal(result.checked_at, iso(initialTime));
  assert.equal(result.data.buildDate, '2026-11-12');
  assert.notEqual(result.data.buildDate, result.fetched_at);
  assert.equal(result.data.announcement_summary, 'operational');
  assert.equal(result.data.source_conflict, false);
  assert.deepEqual(result.data.systems.map(row => row.name), names);
  assert.deepEqual(upstream.calls.map(row => row.path), ['/robots.txt', '/index.json', '/']);
});

test('simultaneous visitors share a single verification and every-minute refresh reuses the daily robots check', async t => {
  const f = await fixture(t);
  const upstream = mockSource();
  const runtime = createOfficialStatusRuntime({ ...f, ...upstream });
  const responses = await Promise.all(Array.from({ length: 15 }, () => runtime.get()));
  assert.ok(responses.every(row => row.mode === 'live'));
  assert.equal(upstream.calls.length, 3);
  f.advance(minute - 1);
  const cached = await runtime.get();
  assert.equal(cached.fetched_at, iso(initialTime));
  assert.equal(upstream.calls.length, 3);
  f.advance(1);
  const fresh = await runtime.get();
  assert.equal(fresh.fetched_at, iso(initialTime + minute));
  assert.deepEqual(upstream.calls.map(row => row.path), ['/robots.txt', '/index.json', '/', '/index.json', '/']);
  f.advance(day);
  await runtime.get();
  assert.equal(upstream.calls.filter(row => row.path === '/robots.txt').length, 2);
});

test('restart reuses a recent persisted result; failure retains its success time, and retry expiry allows recovery', async t => {
  const f = await fixture(t);
  const upstream = mockSource();
  const first = await createOfficialStatusRuntime({ ...f, ...upstream }).get();
  const restarted = await createOfficialStatusRuntime({ ...f, fetcher: noRequests }).get();
  assert.equal(restarted.mode, 'live');
  assert.equal(restarted.last_success_at, first.last_success_at);
  f.advance(minute + 1);
  let attempts = 0;
  const failedRuntime = createOfficialStatusRuntime({ ...f, fetcher: async () => {
    attempts++;
    throw new Error('private-network-path Bearer do-not-display');
  } });
  const failed = await failedRuntime.get();
  assert.equal(failed.mode, 'cached');
  assert.equal(failed.stale, true);
  assert.equal(failed.last_success_at, first.last_success_at);
  assert.equal(failed.fetched_at, first.fetched_at);
  assert.equal(failed.checked_at, iso(f.now()));
  assert.equal(failed.error.code, 'NETWORK');
  assert.ok(Date.parse(failed.retry_at) > f.now());
  assert.doesNotMatch(JSON.stringify(failed), /private-network-path|Bearer|do-not-display/);
  await failedRuntime.get();
  assert.equal(attempts, 1);
  const stillBackingOff = await createOfficialStatusRuntime({ ...f, fetcher: noRequests }).get();
  assert.equal(stillBackingOff.stale, true);
  assert.equal(stillBackingOff.last_success_at, first.last_success_at);
  f.setTime(Date.parse(failed.retry_at));
  const recovered = await createOfficialStatusRuntime({ ...f, ...mockSource({ state: 'maintenance' }) }).get();
  assert.equal(recovered.mode, 'live');
  assert.equal(recovered.stale, false);
  assert.equal(recovered.data.announcement_summary, 'maintenance');
  assert.equal(recovered.last_success_at, iso(f.now()));
  assert.equal(recovered.error, null);
  assert.equal(recovered.retry_at, null);
});

test('the packaged offline seed stays historical when verification fails and never acquires a fake check time', async t => {
  const f = await fixture(t, api('operational'));
  const result = await createOfficialStatusRuntime({ ...f, fetcher: async () => { throw Error('offline'); } }).get();
  assert.equal(result.mode, 'cached');
  assert.equal(result.stale, true);
  assert.equal(result.data.summaryStatus, 'operational');
  assert.equal(result.fetched_at, null);
  assert.equal(result.last_success_at, null);
  assert.equal(result.checked_at, iso(initialTime));
});

test('API and announcement disagreement uses the more conservative status in either direction', async t => {
  const cases = [
    ['operational', 'major_outage', {}, {}, 'major_outage'],
    ['major_outage', 'operational', {}, {}, 'major_outage'],
    ['operational', 'operational', { Platform: 'partial_outage' }, {}, 'operational'],
    ['operational', 'operational', {}, { 'Persistent Universe': 'maintenance' }, 'operational'],
  ];
  for (const [state, pageState, systems, pageSystems, summary] of cases) {
    const f = await fixture(t);
    const result = await createOfficialStatusRuntime({ ...f, ...mockSource({ state, pageState, systems, pageSystems }) }).get();
    assert.equal(result.stale, false);
    assert.equal(result.data.source_conflict, true);
    assert.equal(result.data.announcement_summary, summary);
    if (systems.Platform) assert.equal(result.data.systems.find(row => row.name === 'Platform').announcement_status, systems.Platform);
    if (pageSystems['Persistent Universe']) assert.equal(result.data.systems.find(row => row.name === 'Persistent Universe').announcement_status, 'maintenance');
  }
});

test('unknown official status values never turn into an all-operational result', async t => {
  const f = await fixture(t);
  const result = await createOfficialStatusRuntime({ ...f, ...mockSource({ state: 'new_status_code', pageState: 'operational' }) }).get();
  assert.equal(result.mode, 'live');
  assert.equal(result.data.announcement_summary, 'unknown');
  assert.equal(result.data.source_conflict, true);
  assert.ok(result.data.systems.every(row => row.announcement_status === 'unknown'));
});

test('conditional 304 checks reuse the verified source bodies and advance actual verification time', async t => {
  const f = await fixture(t);
  let conditional = false;
  const upstream = mockSource({ handler: request => {
    if (!conditional || request.path === '/robots.txt') return null;
    assert.equal(request.headers.get('If-None-Match'), request.path === '/index.json' ? '"api-1"' : '"page-1"');
    return new Response(null, { status: 304 });
  } });
  const runtime = createOfficialStatusRuntime({ ...f, ...upstream });
  const before = await runtime.get();
  f.advance(minute);
  conditional = true;
  const after = await runtime.get();
  assert.equal(after.stale, false);
  assert.equal(after.last_success_at, iso(f.now()));
  assert.notEqual(after.last_success_at, before.last_success_at);
  assert.equal(after.data.buildDate, before.data.buildDate);
  assert.equal(upstream.calls.length, 5);
});

test('robots disallow stops the round before the status API or official page is requested', async t => {
  const f = await fixture(t);
  const upstream = mockSource({ rules: 'User-agent: *\nDisallow: /index.json\n' });
  const runtime = createOfficialStatusRuntime({ ...f, ...upstream });
  const result = await runtime.get();
  assert.equal(result.mode, 'unavailable');
  assert.equal(result.stale, true);
  assert.equal(result.error.code, 'ROBOTS_DISALLOWED');
  assert.deepEqual(upstream.calls.map(row => row.path), ['/robots.txt']);
  await runtime.get();
  assert.equal(upstream.calls.length, 1);
  assert.ok(Date.parse(result.retry_at) - f.now() >= day);
});

test('403, 429 and human-verification responses stop the source and obey Retry-After without repeated requests', async t => {
  for (const denial of [403, 429, 'challenge']) {
    const f = await fixture(t, api());
    const upstream = mockSource({ handler: request => {
      if (request.path !== '/index.json') return null;
      return denial === 'challenge'
        ? new Response('<title>Just a moment</title>', { headers: { 'Content-Type': 'text/html' } })
        : new Response(null, { status: denial, headers: { 'Retry-After': '7200' } });
    } });
    const runtime = createOfficialStatusRuntime({ ...f, ...upstream });
    const result = await runtime.get();
    assert.equal(result.mode, 'cached');
    assert.equal(result.stale, true);
    assert.equal(result.error.code, 'REFUSED');
    assert.deepEqual(upstream.calls.map(row => row.path), ['/robots.txt', '/index.json']);
    const minimum = denial === 'challenge' ? 3_600_000 : 7_200_000;
    assert.ok(Date.parse(result.retry_at) - f.now() >= minimum);
    await runtime.get();
    await createOfficialStatusRuntime({ ...f, fetcher: noRequests }).get();
    assert.equal(upstream.calls.length, 2);
  }
});

test('invalid JSON or incomplete announcement data preserves the preceding verified snapshot', async t => {
  for (const broken of ['json', 'systems', 'page']) {
    const f = await fixture(t);
    const good = await createOfficialStatusRuntime({ ...f, ...mockSource() }).get();
    f.advance(minute + 1);
    const upstream = mockSource({ handler: request => {
      if (broken === 'json' && request.path === '/index.json') return new Response('{invalid', { headers: { 'Content-Type': 'application/json' } });
      if (broken === 'systems' && request.path === '/index.json') return Response.json({ ...api(), systems: api().systems.slice(0, 2) });
      if (broken === 'page' && request.path === '/') return new Response('<div class="summary" data-status="operational"></div>');
      return null;
    } });
    const failed = await createOfficialStatusRuntime({ ...f, ...upstream }).get();
    assert.equal(failed.mode, 'cached');
    assert.equal(failed.stale, true);
    assert.equal(failed.error.code, 'INVALID');
    assert.equal(failed.last_success_at, good.last_success_at);
    assert.deepEqual(failed.data, good.data);
  }
});

test('real-time status requires explicit opt-in and can run while the site remains offline', async t => {
  const f = await fixture(t);
  const previous = Object.fromEntries(['DSA_OFFICIAL_STATUS_LIVE', 'DSA_WIKI_STATE_DIR', 'DSA_OFFLINE'].map(key => [key, process.env[key]]));
  const originalFetch = globalThis.fetch;
  const upstream = mockSource();
  t.after(() => {
    globalThis.fetch = originalFetch;
    for (const [key, value] of Object.entries(previous)) if (value === undefined) delete process.env[key]; else process.env[key] = value;
  });
  process.env.DSA_OFFLINE = '1';
  process.env.DSA_WIKI_STATE_DIR = f.stateDirectory;
  delete process.env.DSA_OFFICIAL_STATUS_LIVE;
  globalThis.fetch = upstream.fetcher;
  assert.equal(await readLiveOfficialStatus({ root: f.root }), null);
  assert.equal(upstream.calls.length, 0);
  process.env.DSA_OFFICIAL_STATUS_LIVE = '1';
  const result = await readLiveOfficialStatus({ root: f.root });
  assert.equal(result.stale, false);
  assert.equal(result.mode, 'live');
  assert.equal(process.env.DSA_OFFLINE, '1');
  assert.deepEqual(upstream.calls.map(row => row.path), ['/robots.txt', '/index.json', '/']);
  process.env.DSA_OFFICIAL_STATUS_LIVE = '0';
  assert.equal(await readLiveOfficialStatus({ root: f.root }), null);
  assert.equal(upstream.calls.length, 3);
});

test('missing absolute shared-state configuration never triggers network requests', async t => {
  const f = await fixture(t);
  const result = await createOfficialStatusRuntime({ root: f.root, stateDirectory: 'relative-path', fetcher: noRequests, now: f.now }).get();
  assert.equal(result.stale, true);
  assert.equal(result.mode, 'unavailable');
  assert.equal(result.error.code, 'CONFIGURATION');
  assert.equal(result.last_success_at, null);
});

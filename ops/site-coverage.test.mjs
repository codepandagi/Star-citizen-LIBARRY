import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createSiteCoverage } from './site-coverage.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'dsa-site-coverage-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = {
    'public/loaners-data.json': { rows: [{ row: 'published' }] },
    'public/starmap-data.json': { systems: [1] },
    'public/guides/catalog.json': { guides: [1] },
    'sources/ship-shop-observations.json': { live: { sample: { slug: 'sample', game_build: '4.10.3-LIVE.2', rows: [1] } } },
  };
  for (const [name, data] of Object.entries(files)) {
    const file = join(root, name);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, JSON.stringify(data));
  }
  const payload = url => url.pathname.startsWith('/api/purchases/') ? {
    currency: 'aUEC', rows: [{ channel: 'LIVE' }], ptu_rows: [{ channel: 'PTU' }],
    live_observation: { game_build: '4.10.3-LIVE.2' },
  } : files['public' + url.pathname] ?? { data: [{ id: 1, auec_shops: 0 }] };
  return { root, config: { projectRoot: root }, payload };
}

test('data probes distinguish matching publication, stale page data, invalid APIs and LIVE/PTU mix-up', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsa-site-coverage-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const staticFiles = {
    'public/loaners-data.json': { rows: [{ row: 'published' }] },
    'public/starmap-data.json': { systems: [1] },
    'public/guides/catalog.json': { guides: [1] },
    'sources/ship-shop-observations.json': { live: { sample: { slug: 'sample', game_build: '4.10.3-LIVE.2', rows: [1] } } }
  };
  for (const [name, data] of Object.entries(staticFiles)) {
    const file = join(root, name);
    await mkdir(join(file, '..'), { recursive: true });
    await writeFile(file, JSON.stringify(data));
  }
  let valid = false;
  const visits = [];
  const inspect = createSiteCoverage({ projectRoot: root }, { fetchImpl: async url => {
    assert.equal(url.origin, 'http://127.0.0.1:8080');
    visits.push(url.pathname + url.search);
    if (url.pathname === '/api/items' && !valid) return new Response('<html>Challenge</html>', { headers: { 'content-type': 'text/html' } });
    if (url.pathname === '/loaners-data.json' && !valid) return Response.json({ rows: [{ row: 'stale' }] });
    if (url.pathname.startsWith('/api/purchases/')) return Response.json({
      currency: 'aUEC', rows: [{ channel: valid ? 'LIVE' : 'PTU' }], ptu_rows: [{ channel: 'PTU' }],
      live_observation: { game_build: '4.10.3-LIVE.2' }
    });
    return Response.json(staticFiles['public' + url.pathname] ?? { data: [{ id: 1, auec_shops: 0 }] });
  } });
  const signal = new AbortController().signal;
  const partial = await inspect({ signal });
  assert.equal(partial.status, 'deferred');
  assert.equal(partial.metrics.coverage.loaners.pages[0].status, 'pending');
  assert.equal(partial.metrics.coverage.components.status, 'failed');
  assert.equal(partial.metrics.coverage.acquisitions.status, 'failed');
  assert.equal(partial.metrics.coverage.locations.pages[0].status, 'data_checked');
  assert.equal(new Set(visits).size, visits.length);
  valid = true;
  const repeat = await inspect({ signal });
  assert.equal(repeat.status, 'unchanged');
  assert.equal(repeat.metrics.coverage.acquisitions.pages[0].status, 'data_checked');
  assert.equal(repeat.metrics.coverage.acquisitions.lastSuccessAt, undefined);
  assert.equal(repeat.online, false);
});

test('only configured loopback can be probed', () => {
  assert.throws(() => createSiteCoverage({ contentChecks: { loopbackOrigin: 'http://example.test' } }), /本机接口/);
});

test('probes are serial through body consumption and share one parsed response per URL only within a run', async t => {
  const f = await fixture(t);
  let active = 0, maximum = 0, bodies = 0, generation = 1;
  const visits = [];
  const inspect = createSiteCoverage(f.config, { fetchImpl: async (url, { signal, redirect }) => {
    assert.equal(redirect, 'error');
    signal.throwIfAborted();
    active++;
    maximum = Math.max(maximum, active);
    visits.push(url.pathname + url.search);
    const value = structuredClone(f.payload(url));
    if (url.pathname === '/api/items' && generation === 2) delete value.data[0].auec_shops;
    return new Response(new ReadableStream({
      async start(controller) {
        try {
          // Headers arrive before the local API response body has finished.
          await delay(2, undefined, { signal });
          controller.enqueue(Buffer.from(JSON.stringify(value)));
          bodies++;
          active--;
          controller.close();
        } catch (error) {
          active--;
          controller.error(error);
        }
      },
    }), { headers: { 'content-type': 'application/json' } });
  } });
  const first = await inspect({ signal: new AbortController().signal });
  assert.equal(first.status, 'unchanged');
  assert.equal(maximum, 1, 'a local API body must finish before another URL starts');
  assert.equal(visits.length, 9);
  assert.equal(bodies, 9);
  assert.equal(visits.filter(route => route === '/api/items?limit=2').length, 1);
  assert.equal(new Set(visits).size, visits.length);
  assert.equal(first.metrics.coverage.components.status, 'partial');
  assert.equal(first.metrics.coverage.trade.status, 'partial');
  assert(first.verification.some(item => item.item === '上游新增与变更' && item.status === 'pending'));
  generation = 2;
  const second = await inspect({ signal: new AbortController().signal });
  assert.equal(visits.length, 18, 'the next run must fetch all URLs again');
  assert.equal(visits.filter(route => route === '/api/items?limit=2').length, 2);
  assert.equal(second.metrics.coverage.components.pages[0].status, 'data_checked');
  assert.equal(second.metrics.coverage.trade.status, 'failed', 'do not reuse the prior run trade evidence');
  assert.equal(second.status, 'deferred');
});

test('a failed shared URL is requested once and both affected categories keep the real failure', async t => {
  const f = await fixture(t);
  let itemRequests = 0;
  const inspect = createSiteCoverage(f.config, { fetchImpl: async url => {
    if (url.pathname === '/api/items') {
      itemRequests++;
      return Response.json({ error: 'unavailable' }, { status: 503 });
    }
    return Response.json(f.payload(url));
  } });
  const result = await inspect({ signal: new AbortController().signal });
  assert.equal(itemRequests, 1);
  assert.equal(result.status, 'deferred');
  for (const key of ['components', 'trade']) {
    const category = result.metrics.coverage[key];
    assert.equal(category.status, 'failed');
    assert.match(category.detail, /HTTP 503/);
    assert.equal(category.verification[0].status, 'failed');
    assert.equal(category.verification[1].status, 'pending');
  }
  assert.equal(result.metrics.coverage.outdated.pages[0].status, 'data_checked');
});

test('one request timeout is a real category failure while later independent checks still run', async t => {
  const f = await fixture(t);
  const visits = [];
  const inspect = createSiteCoverage(f.config, {
    requestTimeoutMs: 20, stepBudgetMs: 1000,
    fetchImpl: async (url, { signal }) => {
      visits.push(url.pathname + url.search);
      if (url.pathname === '/loaners-data.json') await delay(1000, undefined, { signal });
      return Response.json(f.payload(url));
    },
  });
  const result = await inspect({ signal: new AbortController().signal });
  assert.equal(result.status, 'deferred');
  assert.equal(result.metrics.coverage.loaners.status, 'failed');
  assert.match(result.metrics.coverage.loaners.detail, /接口请求超时/);
  assert.equal(result.metrics.coverage.acquisitions.pages[0].status, 'data_checked');
  assert.equal(result.metrics.coverage.outdated.pages[0].status, 'data_checked');
  assert.equal(result.metrics.probeBudgetExceeded, false);
  assert.equal(visits.length, 9);
});

test('the whole step budget cancels the active request and starts no further URL', async t => {
  const f = await fixture(t);
  const visits = [];
  let activeSignal;
  const inspect = createSiteCoverage(f.config, {
    requestTimeoutMs: 1000, stepBudgetMs: 30,
    fetchImpl: async (url, { signal }) => {
      visits.push(url.pathname + url.search);
      if (url.pathname === '/loaners-data.json') {
        activeSignal = signal;
        await delay(1000, undefined, { signal });
      }
      return Response.json(f.payload(url));
    },
  });
  const result = await inspect({ signal: new AbortController().signal });
  assert.deepEqual(visits, ['/api/ships?limit=2', '/loaners-data.json']);
  assert.equal(activeSignal.aborted, true);
  assert.equal(result.status, 'deferred');
  assert.equal(result.metrics.probeBudgetExceeded, true);
  assert.equal(result.metrics.coverage.ships.pages[0].status, 'data_checked');
  for (const key of ['loaners', 'acquisitions', 'components', 'trade', 'mining', 'locations', 'manufacturing', 'outdated']) {
    assert.equal(result.metrics.coverage[key].status, 'failed');
    assert.match(result.metrics.coverage[key].detail, /本步检查已达到/);
  }
});

test('a stalled response body stays inside its request timeout instead of leaving a parallel download', async t => {
  const f = await fixture(t);
  let bodyStopped = false, laterRequest = false;
  const inspect = createSiteCoverage(f.config, {
    requestTimeoutMs: 20, stepBudgetMs: 1000,
    fetchImpl: async (url, { signal }) => {
      if (url.pathname === '/loaners-data.json') {
        return new Response(new ReadableStream({
          async start(controller) {
            try {
              await delay(1000, undefined, { signal });
              controller.enqueue(Buffer.from(JSON.stringify(f.payload(url))));
              controller.close();
            } catch (error) {
              bodyStopped = true;
              controller.error(error);
            }
          },
        }), { headers: { 'content-type': 'application/json' } });
      }
      if (url.pathname.startsWith('/api/purchases/')) {
        assert.equal(bodyStopped, true, 'the failed body must stop before the next URL');
        laterRequest = true;
      }
      return Response.json(f.payload(url));
    },
  });
  const result = await inspect({ signal: new AbortController().signal });
  assert.equal(bodyStopped, true);
  assert.equal(laterRequest, true);
  assert.match(result.metrics.coverage.loaners.detail, /接口请求超时/);
  assert.equal(result.metrics.coverage.acquisitions.pages[0].status, 'data_checked');
});

test('caller cancellation propagates without starting queued requests or returning a success report', async t => {
  const f = await fixture(t);
  const controller = new AbortController();
  const reason = Error('user cancelled the run');
  let announceStart;
  const started = new Promise(resolve => { announceStart = resolve; });
  const visits = [];
  const inspect = createSiteCoverage(f.config, { fetchImpl: async (url, { signal }) => {
    visits.push(url.pathname + url.search);
    announceStart();
    await delay(1000, undefined, { signal });
    return Response.json(f.payload(url));
  } });
  const pending = inspect({ signal: controller.signal });
  await started;
  controller.abort(reason);
  await assert.rejects(pending, error => error === reason);
  assert.deepEqual(visits, ['/api/ships?limit=2']);
  await assert.rejects(inspect({ signal: controller.signal }), error => error === reason);
  assert.equal(visits.length, 1, 'a previously cancelled run must make no request');
});

test('malformed JSON remains failed and does not prevent other categories being checked', async t => {
  const f = await fixture(t);
  const inspect = createSiteCoverage(f.config, { fetchImpl: async url => url.pathname === '/loaners-data.json'
    ? new Response('{invalid', { headers: { 'content-type': 'application/json' } })
    : Response.json(f.payload(url)) });
  const result = await inspect({ signal: new AbortController().signal });
  assert.equal(result.status, 'deferred');
  assert.equal(result.metrics.coverage.loaners.status, 'failed');
  assert.equal(result.metrics.coverage.loaners.verification[0].status, 'failed');
  assert.equal(result.metrics.coverage.outdated.pages[0].status, 'data_checked');
  assert.equal(result.online, false);
});

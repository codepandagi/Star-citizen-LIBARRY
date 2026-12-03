import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createWbccuVerification, normalizeWbccuEvidence, upgradePairsRequest, upgradeRobotsAllows, upgradeEndpoint } from './wbccu-verification.mjs';
import { mergeRuntimeUpgradeObservations, readRuntimeUpgradeObservations } from './ccu-official-runtime.mjs';

const checked = '2026-11-21T02:00:00.000Z', now = Date.parse(checked);
const pricing = { currencyCode: 'USD', exchangeRate: 1, exponent: 2, taxRate: 0, isTaxInclusive: false };
const models = [{ id: 1, name: 'Aurora ES', msrp: 2000 }, { id: 3, name: 'Aurora MR', msrp: 2500 }, { id: 4, name: 'ATLS', msrp: 4000 }, { id: 109, name: 'Prospector', msrp: 17500 }];
const catalog = () => ({ received_at: checked, result: { data: { app: { pricing }, from: { ships: [{ id: 1 }, { id: 3 }, { id: 4 }] }, ships: models } } });
function capture(ids = ['1', '3']) {
  return { received_at: checked, result: { data: { app: { pricing }, ...Object.fromEntries(ids.map(from => ['from' + from, { ships: [{ id: 109, skus: [{ id: Number(from + '109'), title: 'Standard Edition', price: 17500, upgradePrice: 17500 - models.find(ship => String(ship.id) === from).msrp, available: true, unlimitedStock: true, availableStock: 0, limitedTimeOffer: true }, { id: Number(from + '110'), title: 'Warbond Edition', price: 15000, upgradePrice: 15000 - models.find(ship => String(ship.id) === from).msrp, available: true, unlimitedStock: true, availableStock: 0, limitedTimeOffer: true }] }] }])) } } };
}
const response = value => new Response(JSON.stringify(value), { headers: { 'content-type': 'application/json' } });

async function fixture(t, scenario = {}) {
  const parent = await mkdtemp(join(tmpdir(), 'dsa-wbccu-'));
  const project = join(parent, 'project'), state = join(parent, 'state'), publish = join(parent, 'wiki', 'ccu');
  await mkdir(project, { recursive: true }); await mkdir(state);
  t.after(() => rm(parent, { recursive: true, force: true }));
  const config = { projectRoot: project, stateDirectory: state, publicOrigin: 'http://127.0.0.1:8080', wbccuVerification: { enabled: true, publishDirectory: publish, verifyOrigin: 'http://127.0.0.1:8080' } };
  const calls = [];
  let clock = now;
  const fetcher = async (raw, init) => {
    const url = new URL(raw); calls.push({ url: url.href, init });
    if (url.hostname === '127.0.0.1') {
      scenario.onReadback?.();
      if (scenario.readback === false) return response({ checkedAt: null, rows: [] });
      const saved = JSON.parse(await readFile(join(publish, 'ccu-rsi-observations.json'), 'utf8'));
      const runtime = scenario.readbackBase ? mergeRuntimeUpgradeObservations(scenario.readbackBase, saved, clock) : saved;
      return response({ checkedAt: runtime.checked_at, coverage: runtime.coverage, rows: runtime.offers.filter(row => row.availableNow).map(row => [row.from, row.to, row.type, row.price, row.sku, row.limitedTimeOffer, row.stock]) });
    }
    if (url.pathname === '/robots.txt') return new Response(scenario.robots || 'User-agent: *\nAllow: /');
    assert.equal(url.href, upgradeEndpoint);
    const query = JSON.parse(init.body);
    if (scenario.blocked) { const blocked = typeof scenario.blocked === 'function' ? scenario.blocked({ state, query }) : new Response('too many', { status: 429, headers: { 'Retry-After': '172800' } }); if (blocked) return blocked; }
    if (query.operationName === 'CatalogCoverage') return response(scenario.catalog ? scenario.catalog().result : catalog().result);
    const ids = [...query.query.matchAll(/from(\d+):/g)].map(match => match[1]);
    return response(scenario.capture ? scenario.capture(ids).result : capture(ids).result);
  };
  return { parent, project, state, publish, config, calls, fetcher, setNow(value) { clock = value; }, collect: createWbccuVerification(config, { now: () => clock, fetcher, sleep: async ms => { scenario.onSleep?.(ms, { now: clock, setNow(value) { clock = value; } }); } }),
    save: (file, value) => writeFile(join(state, file), JSON.stringify(value)) };
}

test('exact public SKU normalization keeps USD cents and never asserts account eligibility', () => {
  const snapshot = normalizeWbccuEvidence(catalog(), [capture()], now);
  assert.equal(snapshot.coverage.verifiedOrigins, 2);
  assert.equal(snapshot.coverage.complete, false);
  assert.equal(snapshot.offers.length, 4);
  assert.equal(snapshot.offers[1].type, 'WB');
  assert.equal(snapshot.offers[1].price, 130);
  assert.equal(snapshot.offers[1].eligibilityConfirmed, false);
  assert.equal(snapshot.offers[1].taxIncluded, false);
  assert.equal(snapshot.offers[1].checked_at, checked);
  assert.throws(() => upgradePairsRequest(['1', '3', '4']));
});

test('stale 11/18 captures remain historical, and non-USD/mismatched amounts cannot be promoted', () => {
  const stale = capture(); stale.received_at = '2026-11-18T01:00:00.000Z';
  assert.equal(normalizeWbccuEvidence(catalog(), [stale], now).offers.length, 0);
  const wrong = capture(); wrong.result.data.app.pricing = { ...pricing, taxRate: 0.1 };
  assert.equal(normalizeWbccuEvidence(catalog(), [wrong], now).offers.length, 0);
  const bad = capture(); bad.result.data.from1.ships[0].skus[0].upgradePrice = 1;
  assert.throws(() => normalizeWbccuEvidence(catalog(), [bad], now), /差额/);
});

test('first bounded round verifies only two origins, publishes and reads the real planner output', async t => {
  const f = await fixture(t);
  const result = await f.collect({});
  assert.equal(result.status, 'changed');
  assert.equal(result.online, true);
  assert.equal(result.metrics.requests, 3);
  assert.equal(result.metrics.coverage.verifiedOrigins, 2);
  assert.equal(result.metrics.pageReadback, 'verified');
  assert.equal(f.calls.filter(call => call.url === upgradeEndpoint).length, 2);
  const pairRequest = f.calls.find(call => call.init?.body?.includes('CaptureUpgradeLists'));
  assert.equal([...JSON.parse(pairRequest.init.body).query.matchAll(/from\d+:/g)].length, 2);
  assert.equal(JSON.parse(await readFile(join(f.publish, 'ccu-rsi-observations.json'))).offers.length, 4);
});

test('a following round resumes the checkpoint, reuses robots/catalog and does not repeat the first two origins', async t => {
  const f = await fixture(t); await f.collect({}); f.calls.length = 0;
  const result = await f.collect({});
  assert.equal(result.metrics.requests, 1);
  assert.equal(result.metrics.coverage.verifiedOrigins, 3);
  assert.equal(result.metrics.coverage.complete, true);
  const query = JSON.parse(f.calls.find(call => call.url === upgradeEndpoint).init.body).query;
  assert.match(query, /from4:/); assert.doesNotMatch(query, /from1:|from3:/);
});

test('shared RSI/news backoff sends no upstream request', async t => {
  const f = await fixture(t);
  await f.save('rsi-news-state.json', { lastIssue: '拒绝、限流或人机验证', retryAt: '2026-11-22T00:00:00.000Z' });
  const result = await f.collect({});
  assert.equal(result.status, 'backoff'); assert.equal(f.calls.length, 0);
});

test('robots disallow stops shop access and a 429 stops all further requests and shares Retry-After', async t => {
  const denied = await fixture(t, { robots: 'User-agent: *\nDisallow: /pledge-store/api/' });
  assert.equal((await denied.collect({})).status, 'deferred');
  assert.equal(denied.calls.length, 1);
  const limited = await fixture(t, { blocked: true });
  assert.equal((await limited.collect({})).status, 'backoff');
  assert.equal(limited.calls.length, 2);
  const gate = JSON.parse(await readFile(join(limited.state, 'rsi-source-state.json')));
  assert.equal(gate.retryAt, '2026-11-23T02:00:00.000Z');
  limited.calls.length = 0; await limited.collect({}); assert.equal(limited.calls.length, 0);
  assert.equal(upgradeRobotsAllows('User-agent: *\nDisallow: /pledge-store\nAllow: /pledge-store/api/upgrade/graphql$', '/pledge-store/api/upgrade/graphql'), true);
  const invalid = await fixture(t, { robots: '<html>unrelated response</html>' });
  assert.equal((await invalid.collect({})).status, 'deferred'); assert.equal(invalid.calls.length, 1);
  const delayed = await fixture(t, { robots: 'User-agent: *\nAllow: /\nCrawl-delay: 120' });
  assert.equal((await delayed.collect({})).status, 'deferred'); assert.equal(delayed.calls.length, 1);
});

test('a failed planner readback restores the exact preceding file', async t => {
  const f = await fixture(t, { readback: false }); await mkdir(f.publish, { recursive: true });
  const before = '{"manual":"preserve exact bytes"}\n';
  await writeFile(join(f.publish, 'ccu-rsi-observations.json'), before);
  const result = await f.collect({});
  assert.equal(result.status, 'restored');
  assert.equal(await readFile(join(f.publish, 'ccu-rsi-observations.json'), 'utf8'), before);
});

test('partial response, amount mismatch and preview cannot replace the published snapshot', async t => {
  const f = await fixture(t, { capture(ids) { const data = capture(ids); delete data.result.data['from' + ids.at(-1)]; return data; } });
  assert.equal((await f.collect({})).status, 'pending');
  await assert.rejects(readFile(join(f.publish, 'ccu-rsi-observations.json')), /ENOENT/);
  const preview = await fixture(t);
  assert.equal((await preview.collect({ mode: 'preview' })).status, 'unchanged');
  await assert.rejects(readFile(join(preview.publish, 'ccu-rsi-observations.json')), /ENOENT/);
});

test('runtime merge replaces only a whole newer checked origin and preserves a more recent manual origin', () => {
  const base = normalizeWbccuEvidence(catalog(), [capture(['1', '3'])], now);
  const runtime = normalizeWbccuEvidence(catalog(), [capture(['1'])], now);
  base.models[0].zh = '人工中文名';
  runtime.offers[0].price = 149;
  assert.equal(mergeRuntimeUpgradeObservations(base, runtime, now).offers.find(row => row.from === '1' && row.type === 'CCU').price, 155, 'same-time manual/source wins');
  runtime.checked_at = '2026-11-21T02:01:00.000Z'; runtime.coverage.originsCheckedAt['1'] = runtime.checked_at;
  runtime.offers.forEach(row => row.checked_at = runtime.checked_at);
  const merged = mergeRuntimeUpgradeObservations(base, runtime, now + 60_000);
  assert.equal(merged.offers.find(row => row.from === '1' && row.type === 'CCU').price, 149);
  assert.equal(merged.offers.filter(row => row.from === '3').length, 2);
  assert.equal(merged.models[0].zh, '人工中文名');
  assert.equal(merged.coverage.selectedSource['1'], 'runtime');
  assert.equal(merged.coverage.selectedSource['3'], 'project');
});

test('runtime preserves explicit empty origins, ignores stale/future evidence and reads the shared file', async t => {
  const f = await fixture(t);
  const runtime = normalizeWbccuEvidence(catalog(), [capture(['1'])], now);
  runtime.offers = []; runtime.coverage.originsWithoutQuotes = ['1'];
  const base = normalizeWbccuEvidence(catalog(), [capture(['1'])], now);
  base.offers.forEach(row => row.checked_at = '2026-11-20T23:00:00.000Z'); base.checked_at = '2026-11-20T23:00:00.000Z'; base.coverage.originsCheckedAt['1'] = base.checked_at;
  assert.equal(mergeRuntimeUpgradeObservations(base, runtime, now).offers.length, 0);
  const past = mergeRuntimeUpgradeObservations(base, runtime, now + 25 * 3_600_000);
  assert.equal(past, base);
  await mkdir(f.publish, { recursive: true }); await writeFile(join(f.publish, 'ccu-rsi-observations.json'), JSON.stringify(runtime));
  assert.equal(readRuntimeUpgradeObservations(base, { env: { DSA_WIKI_STATE_DIR: join(f.parent, 'wiki') }, now }).offers.length, 0);
  assert.equal(readRuntimeUpgradeObservations(base, { env: {}, now }), base);
});

test('daily rounds prioritize never-checked origins and then oldest checks instead of starving later IDs', async t => {
  const f = await fixture(t);
  f.config.wbccuVerification.priorityOrigins = ['1', '3'];
  await f.collect({});
  f.calls.length = 0; f.setNow(now + 24 * 3_600_000);
  await f.collect({});
  const next = JSON.parse(f.calls.find(call => call.init?.body?.includes('CaptureUpgradeLists')).init.body).query;
  assert.match(next, /from4:/, 'the never-checked third origin is not starved by the preferred first two');
  const state = JSON.parse(await readFile(join(f.state, 'wbccu-verification-state.json')));
  assert.deepEqual(Object.keys(state.origins).sort(), ['1', '3', '4']);
  f.calls.length = 0; f.setNow(now + 48 * 3_600_000);
  await f.collect({});
  const third = JSON.parse(f.calls.find(call => call.init?.body?.includes('CaptureUpgradeLists')).init.body).query;
  assert.match(third, /from3:/, 'the oldest checked origin rotates back in');
});

test('aborted post-publication readback restores prior bytes and an interrupted receipt is reconciled next round', async t => {
  const controller = new AbortController();
  const f = await fixture(t, { onReadback() { controller.abort(new Error('test interrupted')); throw new Error('test interrupted'); } });
  await mkdir(f.publish, { recursive: true });
  const before = '{"manual":"before interrupt"}\n';
  await writeFile(join(f.publish, 'ccu-rsi-observations.json'), before);
  await assert.rejects(f.collect({ signal: controller.signal }), /test interrupted/);
  assert.equal(await readFile(join(f.publish, 'ccu-rsi-observations.json'), 'utf8'), before);
  const g = await fixture(t, { robots: 'User-agent: *\nDisallow: /pledge-store' });
  const { createHash } = await import('node:crypto');
  const sha = value => createHash('sha256').update(value).digest('hex');
  await mkdir(join(g.state, 'wbccu-verification', 'backups'), { recursive: true });
  await mkdir(g.publish, { recursive: true });
  const after = '{"unverified":"interrupted bytes"}';
  await writeFile(join(g.state, 'wbccu-verification', 'backups', sha(before) + '.json'), before);
  await writeFile(join(g.publish, 'ccu-rsi-observations.json'), after);
  await writeFile(join(g.state, 'wbccu-verification', 'pending-publication.json'), JSON.stringify({ before: sha(before), after: sha(after) }));
  await writeFile(join(g.state, 'wbccu-verification.lock'), JSON.stringify({ pid: 2147483647, started_at: '2026-11-20T01:00:00.000Z', token: 'interrupted' }));
  assert.equal((await g.collect({})).status, 'deferred');
  assert.equal(await readFile(join(g.publish, 'ccu-rsi-observations.json'), 'utf8'), before);
});

test('malformed runtime evidence cannot empty a valid manual origin', () => {
  const base = normalizeWbccuEvidence(catalog(), [capture(['1'])], now);
  const broken = structuredClone(base); broken.offers[0].price = -1;
  assert.equal(mergeRuntimeUpgradeObservations(base, broken, now), base);
});

test('readback checks each sampled origin timestamp, allowing an older fresh unrelated manual origin', async t => {
  const prior = normalizeWbccuEvidence(catalog(), [capture(['4'])], now);
  prior.checked_at = '2026-11-21T01:00:00.000Z'; prior.coverage.originsCheckedAt['4'] = prior.checked_at;
  prior.offers.forEach(offer => offer.checked_at = prior.checked_at);
  const f = await fixture(t, { readbackBase: prior });
  const result = await f.collect({});
  assert.equal(result.status, 'changed');
  assert.equal(result.metrics.pageReadback, 'verified');
});
test('a normalized snapshot over 8MB is rejected before publication and preserves prior bytes',async t=>{
 const f=await fixture(t,{capture(ids){const value=capture(ids);for(const from of ids){const target=value.result.data['from'+from].ships[0],standard=target.skus[0];
  target.skus=Array.from({length:20000},(_,index)=>({...standard,id:Number(from)*1000000+index+1}));}return value;}});
 await mkdir(f.publish,{recursive:true});const before='{"manual":"existing snapshot"}\n';await writeFile(join(f.publish,'ccu-rsi-observations.json'),before);
 const result=await f.collect({});assert.equal(result.status,'pending');
 assert.match(result.pending.join('\n'),/8MB 发布上限/);assert.equal(await readFile(join(f.publish,'ccu-rsi-observations.json'),'utf8'),before);
 assert.equal(f.calls.some(call=>call.url.startsWith('http://127.0.0.1')),false);
});

test('an eligible-origin change clears incompatible checkpoints even when every ship name and price is unchanged', async t => {
  const scenario = {}, f = await fixture(t, scenario);
  await f.collect({});
  scenario.catalog = () => { const value = catalog(); value.result.data.from.ships = [{ id: 4 }]; return value; };
  f.setNow(now + 7 * 3_600_000); f.calls.length = 0;
  const result = await f.collect({});
  assert.equal(result.status, 'changed');
  assert.deepEqual(result.metrics.coverage.verifiedOriginIds, ['4']);
  const state = JSON.parse(await readFile(join(f.state, 'wbccu-verification-state.json')));
  assert.deepEqual(Object.keys(state.origins), ['4']);
  const saved = JSON.parse(await readFile(join(f.publish, 'ccu-rsi-observations.json')));
  assert.ok(saved.offers.every(offer => offer.from === '4'));
});

test('401/403/412/429 persist shared refusal before cancelling an unread oversized response body', async t => {
  for (const status of [401, 403, 412, 429]) {
    let bodyReads = 0, cancelled = false;
    const f = await fixture(t, { blocked({ state }) {
      return { status, ok: false, headers: new Headers({ 'Retry-After': '172800' }), body: {
        async *[Symbol.asyncIterator]() { bodyReads++; yield Buffer.alloc(8 * 1024 * 1024 + 1); },
        async cancel() {
          const gate = JSON.parse(await readFile(join(state, 'rsi-source-state.json')));
          assert.equal(gate.lastIssue, '拒绝、限流或人机验证');
          assert.equal(gate.retryAt, '2026-11-23T02:00:00.000Z');
          cancelled = true;
        },
      } };
    } });
    const result = await f.collect({});
    assert.equal(result.status, 'backoff', String(status));
    assert.equal(bodyReads, 0, String(status));
    assert.equal(cancelled, true, String(status));
    f.calls.length = 0;
    assert.equal((await f.collect({})).status, 'backoff');
    assert.equal(f.calls.length, 0, 'shared gate prevents subsequent requests');
  }
});

test('configured bounded batches cover all 244 origins within 128 requests, each request containing at most two origins', async t => {
  const ships = Array.from({ length: 244 }, (_, index) => ({ id: index + 1, name: 'Ship ' + (index + 1), msrp: 1000 + index * 5 }));
  const f = await fixture(t, { catalog() { return { result: { data: { app: { pricing }, from: { ships: ships.map(({ id }) => ({ id })) }, ships: [...ships, { id: 999, name: 'Target', msrp: 20000 }] } } }; },
    capture(ids) { return { result: { data: { app: { pricing }, ...Object.fromEntries(ids.map(from => ['from' + from, { ships: [{ id: 999, skus: [{ id: Number(from) * 10000 + 999, title: 'Standard Edition', price: 20000,
      upgradePrice: 20000 - ships.find(ship => String(ship.id) === from).msrp, available: true, unlimitedStock: true, availableStock: 0, limitedTimeOffer: false }] }] }])) } } }; } });
  Object.assign(f.config.wbccuVerification, { maxRequests: 128, maxOrigins: 250 });
  const result = await f.collect({});
  assert.equal(result.status, 'changed');
  assert.equal(result.metrics.coverage.complete, true);
  assert.equal(result.metrics.coverage.verifiedOrigins, 244);
  assert.equal(result.metrics.batches, 122);
  assert.equal(result.metrics.requests, 124);
  for (const call of f.calls.filter(call => call.init?.body?.includes('CaptureUpgradeLists'))) assert.ok([...JSON.parse(call.init.body).query.matchAll(/from\d+:/g)].length <= 2);
  const state = JSON.parse(await readFile(join(f.state, 'wbccu-verification-state.json')));
  assert.equal(Object.keys(state.origins).length, 244);
  assert.equal(result.pending.some(item => /未取得当前有效报价/.test(item)), false);
  assert.ok(result.pending.some(item => /账户购买资格/.test(item)));
});

test('request and duration limits publish only completed batches and the following run resumes missing origins', async t => {
  const limited = await fixture(t); Object.assign(limited.config.wbccuVerification, { maxRequests: 3, maxOrigins: 250 });
  const first = await limited.collect({});
  assert.equal(first.status, 'changed'); assert.equal(first.metrics.roundLimit, 'request_limit'); assert.equal(first.metrics.coverage.verifiedOrigins, 2);
  const resumed = await limited.collect({});
  assert.equal(resumed.metrics.coverage.complete, true); assert.equal(resumed.metrics.requests, 1);
  const timed = await fixture(t, { onSleep(ms, clock) { clock.setNow(clock.now + ms); } });
  Object.assign(timed.config.wbccuVerification, { maxRequests: 128, maxOrigins: 250, maxDurationMs: 5000 });
  const timedResult = await timed.collect({});
  assert.equal(timedResult.status, 'changed'); assert.equal(timedResult.metrics.roundLimit, 'time_limit'); assert.equal(timedResult.metrics.originsThisRun, 2);
  timed.setNow(now + 6000);
  assert.equal((await timed.collect({})).metrics.coverage.complete, true);
});

test('a refusal in a later batch stops immediately and preserves every earlier successful checkpoint', async t => {
  let pairs = 0;
  const f = await fixture(t, { blocked({ query }) { if (query.operationName === 'CaptureUpgradeLists' && ++pairs === 2) return new Response('denied', { status: 403 }); return null; } });
  Object.assign(f.config.wbccuVerification, { maxRequests: 128, maxOrigins: 250 });
  const result = await f.collect({});
  assert.equal(result.status, 'backoff'); assert.equal(pairs, 2);
  const state = JSON.parse(await readFile(join(f.state, 'wbccu-verification-state.json')));
  assert.deepEqual(Object.keys(state.origins).sort(), ['1', '3']);
  f.calls.length = 0; await f.collect({}); assert.equal(f.calls.length, 0);
});

import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { createCommerceCheck, createWbccuCheck, wbccuPublications, wbccuCoverageStatus } from './commerce-check.mjs';

const directory = 'https://robertsspaceindustries.com/en/pledge/ships';
const endpoint = 'https://robertsspaceindustries.com/graphql';
const stamp = '2026-11-19T09:00:00.000Z';
const after = '2026-11-19T09:15:00.000Z';

async function fixture(t) {
  const parent = resolve(process.env.DSA_TEST_TEMP_DIR ?? tmpdir());
  const root = await mkdtemp(join(parent, 'dsa-commerce-test-'));
  t.after(async () => {
    if (dirname(resolve(root)) !== parent || !basename(root).startsWith('dsa-commerce-test-')) throw new Error('Unexpected fixture directory');
    await rm(root, { recursive: true, force: true });
  });
  const write = async (name, data) => {
    const file = join(root, name);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, JSON.stringify(data));
  };
  const config = { projectRoot: root, stateDirectory: join(root, 'ops') };
  return {
    root, write,
    adapter: (value, { publicOrigin, fetcher } = {}) => createCommerceCheck({ ...config, publicOrigin },
      { now: () => Date.parse(value), fetcher }),
    wb: (value, { publicOrigin, fetcher } = {}) => createWbccuCheck({ ...config, publicOrigin },
      { now: () => Date.parse(value), fetcher }),
  };
}

function price(stamped, msrp, id = '109') {
  return { source_url: directory, checked_at: stamped, ships: [{ id, name: 'Prospector', msrp }] };
}

test('enabled exact WB adapter publishes and returns the verified live result through the operations entry point', async t => {
  const data = await fixture(t);
  const projectRoot = join(data.root, 'project'), stateDirectory = join(data.root, 'ops');
  const publishDirectory = join(data.root, 'shared', 'ccu');
  await mkdir(projectRoot); await mkdir(stateDirectory);
  await data.write('ops/rsi-news-candidate.json', { fetched_at: after, stale: false, items: Array.from({ length: 9 }, (_, index) => ({
    id: 21420 + index, title: 'IAE 2956 Ship Sale ' + index, url: 'https://robertsspaceindustries.com/en/comm-link/transmission/' + (21420 + index) + '-IAE-Ship-Sale-' + index,
  })) });
  await data.write('project/sources/wb-refresh-status.json', { status: 'complete', completed_at: '2026-11-01T00:00:00.000Z', cadence_ms: 21600000, pending: [], sources: [] });
  const pricing = { currencyCode: 'USD', exchangeRate: 1, exponent: 2, taxRate: 0, isTaxInclusive: false };
  const fetcher = async (value, init) => {
    const url = new URL(value);
    if (url.hostname === '127.0.0.1') {
      const snapshot = JSON.parse(await readFile(join(publishDirectory, 'ccu-rsi-observations.json'), 'utf8'));
      return new Response(JSON.stringify({ checkedAt: snapshot.checked_at, coverage: snapshot.coverage,
        rows: snapshot.offers.map(offer => [offer.from, offer.to, offer.type, offer.price, offer.sku]) }), { headers: { 'Content-Type': 'application/json' } });
    }
    if (url.pathname === '/robots.txt') return new Response('User-agent: *\nAllow: /');
    const query = JSON.parse(init.body);
    const body = query.operationName === 'CatalogCoverage' ? { app: { pricing }, from: { ships: [{ id: 1 }, { id: 3 }] },
      ships: [{ id: 1, name: 'Aurora ES', msrp: 2000 }, { id: 3, name: 'Aurora MR', msrp: 2500 }, { id: 109, name: 'Prospector', msrp: 17500 }] } :
      { app: { pricing }, ...Object.fromEntries([['1', 2000], ['3', 2500]].map(([from, msrp]) => ['from' + from, { ships: [{ id: 109, skus: [{ id: Number(from + '109'), title: 'Warbond Edition', price: 15000, upgradePrice: 15000 - msrp,
        available: true, unlimitedStock: true, availableStock: 0, limitedTimeOffer: true }] }] }])) };
    return new Response(JSON.stringify({ data: body }), { headers: { 'Content-Type': 'application/json' } });
  };
  const check = createWbccuCheck({ projectRoot, stateDirectory, publicOrigin: 'http://127.0.0.1:8080',
    wbccuVerification: { enabled: true, publishDirectory, verifyOrigin: 'http://127.0.0.1:8080' } }, { now: () => Date.parse(after), fetcher });
  const result = await check({});
  assert.equal(result.status, 'changed');
  assert.equal(result.online, true);
  assert.equal(result.metrics.live.pageReadback, 'verified');
  assert.equal(result.metrics.live.coverage.complete, true);
  assert.equal(result.metrics.coverageStatus, 'changed');
  assert.match(result.metrics.coverageScope, /公开匿名/);
  assert.match(result.metrics.coverageScope, /账户资格.*单独核实/);
  assert.equal(result.changes.length, 1);
  assert.deepEqual(result.publications, [{ category: 'maintenance', status: 'changed', online: true,
    metrics: { published: true, pageReadback: 'verified' },
    changes: result.changes.map(change => ({ ...change, field: '页面维护修复' })) }]);
  assert.equal(result.metrics.exactCurrent.count, 0, 'the empty legacy static file is not mislabeled as fresh evidence');
  assert.ok(result.verification.some(row => row.status === 'verified' && row.item.includes('公开精确')));
  const discovered = result.verification.filter(row => row.sourceName === 'RSI 官方公告');
  assert.equal(discovered.length, 9);
  assert.ok(discovered.every(row => row.status === 'verified' && /发现已完成/.test(row.detail)));
  assert.equal(result.verification.find(row => row.item === '历史 WB 核验记录').status, 'skipped');
  assert.equal(result.pending.length, 1);
  assert.match(result.pending[0], /账户购买资格/);
  const unchanged = await check({});
  assert.equal(unchanged.status, 'unchanged');
  assert.equal(unchanged.metrics.coverageStatus, 'unchanged');
  assert.ok(unchanged.pending.some(row => /账户购买资格/.test(row)), 'public coverage completion does not verify account eligibility');
  assert.equal(Object.hasOwn(unchanged, 'publications'), false, 'reusing the same published evidence must not create a fresh public receipt');
});

test('complete verified public quote coverage is complete while account conditions remain separate', () => {
  const account = '账户购买资格、实际结账与销售截止仍须用户单独核实';
  for (const status of ['changed', 'unchanged']) {
    const live = { status, pending: [account], verification: [{ status: 'pending', detail: account }],
      metrics: { pageReadback: 'verified', coverage: { complete: true, verifiedOrigins: 244, eligibleOrigins: 244 } } };
    const before = structuredClone(live);
    assert.equal(wbccuCoverageStatus(live), status);
    assert.deepEqual(live, before, 'completion must not clear independent account conditions');
  }
});

test('incomplete or unverified public coverage retains partial status even after a sample was published', () => {
  const partial = { status: 'changed', online: true,
    metrics: { published: true, pageReadback: 'verified', coverage: { complete: false, verifiedOrigins: 2, eligibleOrigins: 244 } } };
  assert.equal(wbccuCoverageStatus(partial), 'partial');
  assert.equal(wbccuCoverageStatus({ ...partial, status: 'unchanged' }), 'partial');
  assert.equal(wbccuCoverageStatus({ ...partial, metrics: { ...partial.metrics, coverage: undefined } }), 'partial');
  assert.equal(wbccuCoverageStatus({ ...partial, metrics: { coverage: { complete: true } } }, { otherEvidence: true }), 'partial');
});

test('failed checks and failed readback cannot become complete because an older coverage marker is complete', () => {
  const complete = { status: 'changed', metrics: { pageReadback: 'verified', coverage: { complete: true } } };
  assert.equal(wbccuCoverageStatus(complete, { invalid: true }), 'failed');
  assert.equal(wbccuCoverageStatus({ ...complete, status: 'failed' }), 'failed');
  assert.equal(wbccuCoverageStatus({ ...complete, status: 'restored' }), 'failed');
  assert.equal(wbccuCoverageStatus({ ...complete, metrics: { ...complete.metrics, pageReadback: 'failed' } }), 'failed');
});

test('WB publication receipts require an actual changed live publication and successful page readback', () => {
  const live = { status: 'changed', online: true, metrics: { published: true, pageReadback: 'verified' },
    changes: [{ entry: 'RSI 公开 WB / CCU 精确报价', field: '已核样本与规划接口', before: 'previous-hash',
      after: { origins: 2, pairs: 5, wb: 3 }, source: 'https://robertsspaceindustries.com/pledge/ship-upgrades' }] };
  const before = structuredClone(live);
  const receipts = wbccuPublications(live);
  assert.equal(receipts.length, 1);
  assert.equal(receipts[0].changes[0].field, '页面维护修复');
  assert.deepEqual(receipts[0].changes[0].after, live.changes[0].after);
  assert.deepEqual(live, before, 'public logging must not rewrite the precise source result');
  for (const rejected of [
    null, { ...live, status: 'unchanged' }, { ...live, status: 'pending' }, { ...live, status: 'restored' },
    { ...live, online: false }, { ...live, metrics: { published: false, pageReadback: 'verified' } },
    { ...live, metrics: { published: true, pageReadback: 'failed' } }, { ...live, metrics: { published: true } },
    { ...live, changes: [] }, { ...live, changes: undefined },
  ]) assert.deepEqual(wbccuPublications(rejected), []);
});

test('incremental commerce discovers new ship and limited-sale titles at the current node without claiming dates or prices', async t => {
  const data = await fixture(t);
  const item = { id: 21429, title: 'Drake Marauder - Limited Stock',
    url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21429-Drake-Marauder-Limited-Stock' };
  await data.write('ops/rsi-news-candidate.json', { fetched_at: stamp, stale: false, items: [item] });
  const result = await data.adapter(after)();
  const discovery = result.checked.find(row => row?.id === String(item.id));
  assert.equal(discovery.status, 'pending');
  assert.equal(discovery.source, item.url);
  assert.equal(discovery.startsAt, undefined);
  assert.equal(discovery.price, undefined);
  assert.equal(result.metrics.officialIndex.candidates, 1);
  assert.equal(result.verification.find(row => row.sourceUrl === item.url).status, 'pending');
  assert.equal(result.online, false);
});

test('unconfirmed 175 dollar history cannot substitute for exact raw source after MISC day', async t => {
  const data = await fixture(t);
  await data.write('public/official-price-history.json', { currency: 'USD', snapshots: [price(stamp, 175)] });
  await data.write('sources/official-price-history/2026-11-19.json', { ...price(stamp, 17500, '110'), endpoint });
  const pending = await data.adapter(after)();
  assert.equal(pending.status, 'pending');
  assert.equal(pending.retryable, false);
  assert.equal(pending.metrics.price.state, 'awaiting_raw_evidence');
  assert.equal(pending.online, false);
  await data.write('sources/official-price-history/2026-11-19.json', { ...price(stamp, 17500), endpoint });
  const verified = await data.adapter(after)();
  assert.equal(verified.metrics.price.state, 'verified');
  assert.match(verified.metrics.price.rawSnapshotSha256, /^[a-f0-9]{64}$/);
  assert.equal(verified.verification.find(entry => entry.item === '勘探者目录价变更').status, 'verified');
  assert.equal(verified.status, 'pending', 'Verified MSRP only covers the directory snapshot');
  assert.equal(verified.metrics.wb, undefined);
  assert.equal(verified.metrics.coverageStatus, 'partial');
});

test('runs one WB readback and leaves announcement-only leads and empty planner evidence pending', async t => {
  const data = await fixture(t);
  const news = { id: 21409, title: 'IAE 2956 Crusader Industries',
    url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21409-IAE-2956-Crusader-Industries' };
  await data.write('ops/rsi-news-candidate.json', { fetched_at: stamp, stale: false, items: [news] });
  await data.write('sources/ccu-official-review.json', { officialOffers: [], historicalOffers: [quote()] });
  const calls = [];
  const result = await data.wb(after, { publicOrigin: 'http://127.0.0.1:8080',
    fetcher: async (url, request) => {
      calls.push(url.href);
      assert.equal(request.redirect, 'error');
      return Response.json({ officialOffers: [] });
    } })();
  assert.deepEqual(calls, ['http://127.0.0.1:8080/api/ccu/fleet-evidence']);
  assert.equal(result.status, 'pending');
  assert.equal(result.verification.find(entry => entry.sourceUrl === news.url).status, 'pending');
  assert.match(result.verification.find(entry => entry.sourceName === '本站升级规划').detail, /暂无可确认/);
  assert.equal(result.online, false);
});

test('verifies the exact matching quote in the planner and leaves conflicting or refused evidence unresolved', async t => {
  const data = await fixture(t);
  const book = { officialOffers: [
    quote({ sku: 'one' }), quote({ sku: 'two' }), quote({ type: 'CCU', from: '3', sku: 'three' }),
  ] };
  const directoryHistory = { currency: 'USD', snapshots: [price(stamp, 155)] };
  await data.write('sources/ccu-official-review.json', book);
  await data.write('public/official-price-history.json', directoryHistory);
  const paths = [];
  const fetcher = async url => {
    paths.push(url.pathname);
    if (url.pathname === '/official-price-history.json') return Response.json(directoryHistory);
    return Response.json({ officialOffers: [book.officialOffers[0],
      { ...book.officialOffers[1], price: 10 }, book.officialOffers[2]] });
  };
  const publicOrigin = 'http://127.0.0.1:8080';
  const wb = await data.wb(after, { publicOrigin, fetcher })();
  assert.deepEqual(paths, ['/api/ccu/fleet-evidence']);
  assert.equal(wb.verification.find(entry => entry.item.includes('SKU one')).status, 'verified');
  assert.equal(wb.verification.find(entry => entry.item.includes('SKU two')).status, 'pending');
  assert.equal(wb.metrics.lastSuccessAt, after);
  assert.equal(wb.status, 'pending', 'a scoped verification does not claim complete coverage');
  assert.equal(wb.online, false);

  const commerce = await data.adapter(after, { publicOrigin, fetcher })();
  assert.equal(commerce.verification.find(entry => entry.item === '整船目录价').status, 'verified');
  assert.equal(commerce.verification.find(entry => entry.item.includes('SKU three')).status, 'verified');
  const blocked = await data.wb(after, { publicOrigin,
    fetcher: async () => new Response('<html>', { status: 403 }) })();
  assert.equal(blocked.status, 'failed');
  assert.match(blocked.verification.find(entry => entry.status === 'failed').detail, /HTTP 403/);
  const unsafe = await data.wb(after, { publicOrigin: 'https://example.test/',
    fetcher: () => assert.fail('External URLs must never be requested') })();
  assert.ok(unsafe.verification.some(entry => entry.status === 'skipped'));
  assert.deepEqual(JSON.parse(await readFile(join(data.root, 'sources/ccu-official-review.json'), 'utf8')), book);
});

test('keeps the old WB job as historical evidence and does not treat it as current offers', async t => {
  const data = await fixture(t);
  const asOf = '2026-11-18T09:00:00.000Z';
  await data.write('public/official-price-history.json', { currency: 'USD', snapshots: [price(asOf, 155)] });
  await data.write('sources/wb-refresh-status.json', {
    status: 'complete', completed_at: asOf, cadence_ms: 21600000, requests: 2, added: 0,
    sources: [{ id: 'rsi-commlink', status: 'received', exact_pairs: 0 }], pending: [], discoveries: [{}],
  });
  await data.write('storage/wb-refresh/state.json', {
    last_completed_at: asOf, next_due_at: Date.parse('2026-11-18T12:00:00.000Z'),
  });
  const current = await data.wb('2026-11-18T09:30:00.000Z')();
  assert.equal(current.status, 'pending');
  assert.equal(current.retryable, false);
  assert.equal(current.online, false);
  assert.equal(current.metrics.price, undefined);
  assert.equal(current.metrics.lastSuccessAt, null);
  assert.equal(current.metrics.wb.nextDueAt, '2026-11-18T12:00:00.000Z');
  assert.equal(current.metrics.wb.exactPairs, 0);
  assert.equal(current.metrics.exactCurrent.count, 0);
  const stale = await data.wb('2026-11-18T12:00:01.000Z')();
  assert.equal(stale.status, 'pending');
  assert.equal(stale.metrics.wb.stale, true);
});

const quote = (overrides = {}) => ({
  kind: 'official', type: 'WB', isUpgrade: true, verification: 'verified', checked_at: stamp,
  from: '1', to: '2', price: 5, currency: 'USD', taxIncluded: false, availableNow: true,
  eligibilityConfirmed: true, conditions: '新资金，账号须拥有起点型号',
  source_url: 'https://robertsspaceindustries.com/pledge/ship-upgrades', ...overrides,
});

test('reuses the official news snapshot and separates exact WB, ordinary CCU, and whole ships', async t => {
  const data = await fixture(t);
  const catalog = price(stamp, 155);
  catalog.ships.push({ id: '7', name: 'Ship 7', msrp: 45, purchasable: true },
    { id: '8', name: 'Ship 8', msrp: 55, purchasable: false });
  await data.write('public/official-price-history.json', { currency: 'USD', snapshots: [catalog] });
  const review = {
    officialOffers: [
      quote({ sku: 'sku-one' }), quote({ sku: 'sku-two', price: 10, availableNow: false }),
      quote({ type: 'CCU', price: 20 }), quote({ type: 'WB', isUpgrade: false, from: '3' }),
      quote({ from: '4', kind: 'history', availableNow: false }), quote({ from: '5', currency: 'EUR' }),
      quote({ from: '6', checked_at: '2026-11-17T09:00:00.000Z' }),
      quote({ from: '10', price: 10 }), quote({ from: '10', price: 15 }),
    ],
  };
  await data.write('sources/ccu-official-review.json', review);
  const newsEntry = { id: 21409, title: 'IAE 2956 Crusader Industries', published_at: null,
    url: 'https://robertsspaceindustries.com/en/comm-link/transmission/21409-IAE-2956-Crusader-Industries' };
  await data.write('ops/rsi-news-candidate.json', { fetched_at: stamp, stale: false, items: [
    newsEntry, newsEntry, { ...newsEntry, id: 21407 }, { ...newsEntry, id: 21408, url: newsEntry.url.replace('21409', '21408').replace('.com/', '.com.evil.test/') },
  ] });

  const [wb, commerce] = await Promise.all([data.wb(after)(), data.adapter(after)()]);
  assert.equal(wb.metrics.exactCurrent.count, 2, 'Different exact SKUs are retained separately');
  assert.deepEqual(wb.metrics.exactCurrent.conflicts, ['10→2']);
  assert.deepEqual(wb.metrics.exactCurrent.offers.map(offer => [offer.sku, offer.priceCents, offer.availability]), [
    ['sku-one', 500, 'available'], ['sku-two', 1000, 'unavailable'],
  ]);
  assert.equal(wb.metrics.officialIndex.checkedAt, stamp);
  assert.equal(wb.metrics.officialIndex.candidates, 1);
  assert.equal(wb.checked[0].publishedAt, null);
  assert.equal(wb.metrics.pageStatus, 'pending');
  assert.equal(wb.online, false);
  assert.equal(commerce.metrics.ordinaryCcu.count, 1);
  assert.equal(commerce.metrics.ordinaryCcu.offers[0].priceCents, 2000);
  assert.deepEqual([commerce.metrics.store.purchasable, commerce.metrics.store.notPurchasable,
    commerce.metrics.store.missingAvailability], [1, 1, 1]);
  assert.equal(commerce.metrics.wb, undefined);
  assert.deepEqual(JSON.parse(await readFile(join(data.root, 'sources/ccu-official-review.json'), 'utf8')), review);
});

test('ignores yesterday’s Beijing news and marks a malformed snapshot as failed', async t => {
  const data = await fixture(t);
  const yesterday = '2026-11-18T15:59:59Z';
  const newDay = '2026-11-18T16:00:00Z';
  await data.write('ops/rsi-news-candidate.json', { fetched_at: yesterday, stale: false, items: [{
    id: 7, title: 'IAE 2956', url: 'https://robertsspaceindustries.com/en/comm-link/transmission/7-IAE',
  }] });
  const skipped = await data.wb(newDay)();
  assert.equal(skipped.metrics.officialIndex.usable, false);
  assert.equal(skipped.metrics.coverageStatus, 'pending');
  await writeFile(join(data.root, 'ops/rsi-news-candidate.json'), '<html>blocked</html>');
  const failed = await data.wb(newDay)();
  assert.equal(failed.status, 'failed');
  assert.equal(failed.retryable, false);
  assert.equal(failed.metrics.coverageStatus, 'failed');
});

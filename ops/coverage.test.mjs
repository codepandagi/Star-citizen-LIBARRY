import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCoverage, coverageSourceKeys } from './coverage.mjs';

const at = hour => `2026-11-17T${hour}:00:00.000Z`;
const row = (result, id) => result.items.find(item => item.id === id);
const snapshot = history => buildCoverage({ now: Date.parse(at('12')), history });
const step = (key, status, runId, hour, input = {}) => ({
  key, status, runId, mode: 'apply', startedAt: at(hour), ...input,
});

test('coverage publishes the latest verification record with its source without treating it as an online change', () => {
  const proof = { item: '展馆排期', status: 'verified', sourceName: 'RSI', method: '对照现有档案', checkedAt: at('10') };
  const report = row(snapshot([step('events', 'pending', 2, '10', { verification: [proof] })]), 'events');
  assert.deepEqual(report.verification, [proof]);
  assert.equal(report.status, 'waiting');
  assert.ok(report.pages.every(page => page.status !== 'verified'));
});

test('official PTU publishing and Wiki failures appear as separate coverage records', () => {
  const coverage=snapshot([
    step('officialVersions','changed',80,'10',{online:true,metrics:{published:true,pageReadback:'verified',lastSuccessAt:at('10')}}),
    step('wikiVersion','failed',79,'09',{summary:'Wiki 分页未完成'})
  ]);
  assert.equal(row(coverage,'officialVersions').status,'changed');
  assert.equal(row(coverage,'officialVersions').pages[0].status,'data_checked');
  assert.equal(row(coverage,'officialVersions').pages[1].status,'not_checked');
  assert.equal(row(coverage,'versions').status,'failed');
  const pending=row(snapshot([step('officialVersions','changed',81,'11',{online:false})]),'officialVersions');
  assert.equal(pending.status,'partial');
  assert(coverageSourceKeys.includes('officialVersions'));
});

test('lists every category with source, data, pages and cadence before the first run', () => {
  const coverage = snapshot([]);
  assert.equal(coverage.generatedAt, at('12'));
  assert.equal(coverage.items.length, 18);
  assert.equal(new Set(coverage.items.map(entry => entry.id)).size, 18);
  assert.equal(coverageSourceKeys.includes('wbccu'), true);
  assert.ok(coverage.items.every(item => item.sources.length && item.pages.length &&
    item.dataLocations.length && item.frequency && item.lastSuccessAt === null));
  assert.match(row(coverage, 'wbccu').frequency, /09:00/);
  assert.equal(row(coverage, 'models').status, 'unsupported');
  assert.equal(row(coverage, 'bundles').pages.find(page => !page.path).status, 'not_applicable');
  assert.equal(row(coverage, 'news').status, 'skipped');
});

test('keeps successful source time and the latest failure details separately', () => {
  const coverage = snapshot([
    step('rsiNews', 'failed', 8, '11', { summary: 'HTTP 429', failed: ['已退避'] }),
    step('rsiNews', 'changed', 7, '10', { mode: 'preview', metrics: { lastSuccessAt: at('10') } }),
    step('rsiNews', 'changed', 6, '09', { online: true, metrics: { lastSuccessAt: at('09') } }),
  ]);
  const news = row(coverage, 'news');
  assert.equal(news.status, 'failed');
  assert.equal(news.lastAttemptAt, at('11'));
  assert.equal(news.lastSuccessAt, at('09'));
  assert.equal(news.runId, 8);
  assert.equal(news.stepKey, 'rsiNews');
  assert.equal(news.detail, 'HTTP 429');
  assert.ok(news.pending.includes('已退避'));
  assert.equal(news.pages.find(page => page.path === '/').status, 'not_checked');
  const archive = news.pages.find(page => page.path === '/news');
  assert.equal(archive.status, 'data_checked');
  assert.equal(archive.previous, true);
  assert.equal(archive.checkedAt, at('09'));
});

test('claims production data readback only when the news change was actually verified', () => {
  const newsStep = step('rsiNews', 'changed', 7, '10', { changes: [{ entry: '21408' }], metrics: { lastSuccessAt: at('10') } });
  const pending = row(snapshot([newsStep]), 'news');
  assert.equal(pending.status, 'partial');
  assert.equal(pending.lastSuccessAt, null);
  assert.equal(pending.pages.find(page => page.path === '/news').status, 'pending');
  const published = row(snapshot([{ ...newsStep, online: true }]), 'news');
  assert.equal(published.status, 'changed');
  assert.equal(published.lastSuccessAt, at('10'));
  assert.equal(published.pages.find(page => page.path === '/news').status, 'data_checked');
  assert.equal(published.pages.find(page => page.path === '/').status, 'not_checked');
});

test('siteData checks are category-specific and distinguish serving data from rendering', () => {
  const pending = ['等待核对正式服与测试服。'];
  const coverage = snapshot([step('siteData', 'deferred', 2, '10', {
    metrics: { coverage: {
      ships: { status: 'partial', pending, pages: [{ path: '/library?kind=ships', status: 'verified' }] },
      loaners: { status: 'failed', detail: '借船接口不可用' },
    } },
  })]);
  const ships = row(coverage, 'ships');
  assert.equal(ships.status, 'partial');
  assert.equal(ships.lastAttemptAt, at('10'));
  assert.equal(ships.lastSuccessAt, null);
  assert.equal(ships.pages[0].status, 'data_checked');
  assert.equal(pending.length, 1, 'reading a report must not mutate stored history');
  assert.equal(row(coverage, 'loaners').detail, '借船接口不可用');
  assert.equal(row(coverage, 'mining').status, 'skipped');
});

test('archive readback survives an unchanged historical run but a newer failed readback takes precedence', () => {
  const published = step('rsiNews', 'changed', 1, '08', { online: true });
  const unchanged = step('rsiNews', 'unchanged', 2, '09');
  const archive = coverage => row(coverage, 'news').pages.find(page => page.path === '/news');
  assert.equal(archive(snapshot([unchanged, published])).checkedAt, at('08'));
  const readback = step('rsiNews', 'unchanged', 3, '10', { metrics: { pageReadback: 'verified' } });
  assert.deepEqual(
    [archive(snapshot([readback, published])).status, archive(snapshot([readback, published])).previous],
    ['data_checked', false],
  );
  const failed = step('rsiNews', 'deferred', 4, '11', { metrics: { pageReadback: 'failed' } });
  assert.equal(archive(snapshot([failed, readback, published])).status, 'failed');
});

test('Wiki cooldown shows the historical check and keeps the new build pending publication', () => {
  const success = step('wikiVersion', 'changed', 1, '09', { online: false, changes: [{ field: 'PTU', after: '5.0' }],
    metrics: { checkedAt: at('09'), successfulAt: at('09'), status: 'candidate', build: '4.10.3-LIVE.13165946' } });
  const build = row(snapshot([success]), 'versions');
  assert.equal(build.status, 'changed');
  assert.equal(build.build, '4.10.3-LIVE.13165946');
  assert.ok(build.pages.every(page => page.status === 'pending'));
  const cache = step('wikiVersion', 'unchanged', 2, '10', { metrics: {
    checkedAt: at('09'), successfulAt: at('09'), status: 'not_due',
  } });
  const skipped = row(snapshot([cache, success]), 'versions');
  assert.equal(skipped.status, 'skipped');
  assert.equal(skipped.lastAttemptAt, at('09'));
  assert.equal(skipped.lastSuccessAt, at('09'));
});

test('legacy Wiki cooldown reports the earlier error only for the same worker and retry deadline', () => {
  const history = [
    step('wikiVersion', 'backoff', 9, '11', { metrics: { retryAt: at('13') } }),
    step('wikiVersion', 'failed', 8, '10', { metrics: { retryAt: at('12') }, failed: ['older error'] }),
    step('wikiMissions', 'failed', 7, '09', { metrics: { retryAt: at('13') }, failed: ['unrelated'] }),
    step('wikiVersion', 'failed', 6, '08', { metrics: { retryAt: at('13') }, failed: ['invalid_next_page'] }),
  ];
  const result = row(snapshot(history), 'versions');
  assert.equal(result.retryAt, at('13'));
  assert.equal(result.retryReason, 'invalid_next_page');
});

test('does not count the cache-only commercial report as a current successful quote check', () => {
  const coverage = snapshot([
    step('commerce', 'unchanged', 3, '11', { metrics: { price: { checkedAt: at('09') } } }),
    step('wbccu', 'deferred', 2, '09', { metrics: { wb: { completedAt: at('08') } } }),
  ]);
  assert.equal(row(coverage, 'store').status, 'partial');
  assert.equal(row(coverage, 'store').lastSuccessAt, null);
  assert.equal(row(coverage, 'wbccu').status, 'waiting');
  assert.equal(row(coverage, 'wbccu').lastSuccessAt, null);
  const wb = row(snapshot([step('wbccu', 'deferred', 3, '09', {
    pending: ['起终点仍需核对'], metrics: { coverageStatus: 'partial', pageStatus: 'pending', checkedAt: at('09') },
  })]), 'wbccu');
  assert.equal(wb.status, 'partial');
  assert.equal(wb.lastAttemptAt, at('09'));
  assert.equal(wb.pages[0].status, 'pending');
  assert.ok(wb.pending.includes('起终点仍需核对'));
  const disabled = buildCoverage({ history: [step('wbccu', 'changed', 2, '09', {
    metrics: { lastSuccessAt: at('09') },
  })], activeSourceKeys: [] });
  assert.equal(row(disabled, 'wbccu').status, 'skipped');
  assert.equal(row(disabled, 'wbccu').lastSuccessAt, at('09'));
});

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { createAdapters, exportVerifiedSnapshot, listVerifiedSnapshot, restoreRetained } from './adapters.mjs';

const relative = 'sources/official-news/page-1.json';
const checkedAt = '2026-11-16T00:05:00Z';
const source = 'https://robertsspaceindustries.com/en/comm-link/transmission/21389-Countdown-To-IAE-2956';
const digest = input => createHash('sha256').update(input).digest('hex');
const run = mode => ({ mode, signal: AbortSignal.timeout(10_000), plan: {} });

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'dsa-ops-adapters-'));
  t.after(async () => {
    assert.equal(path.dirname(root), path.resolve(os.tmpdir()));
    await fs.rm(root, { recursive: true, force: true });
  });
  const config = {
    projectRoot: path.join(root, 'project'),
    stateDirectory: path.join(root, 'state'),
    reviewedDirectory: path.join(root, 'reviewed'),
    backupDirectory: path.join(root, 'backup'),
    retention: { enabled: true, minAgeDays: 3 },
  };
  await fs.mkdir(config.projectRoot);
  return config;
}

async function write(file, value) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const bytes = Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
  await fs.writeFile(file, bytes, { mode: 0o600 });
  return digest(bytes);
}

function row(id, slug) {
  const article = '/transmission/' + id + '-' + slug;
  return { id, title: slug, article, url: 'https://robertsspaceindustries.com/en/comm-link' + article,
    published_at: null };
}

const item1 = row('21389', 'Countdown-To-IAE-2956');
const item2 = row('21400', 'Confirmed-Article');
const item3 = row('21401', 'Following-Article');
const page = (items, more = {}) => ({ page: 1, stale: false, fetched_at: checkedAt, items, ...more });

async function candidate(config, beforeSha256, items) {
  const sha256 = await write(path.join(config.reviewedDirectory, relative), page(items));
  await write(path.join(config.reviewedDirectory, 'reviewed.json'), {
    schema: 1, reviewedAt: checkedAt, files: [{ path: relative, beforeSha256, sha256, source }],
  });
  return sha256;
}

test('preview, apply, repeat and export retain the original CAS and source', async t => {
  const config = await fixture(t);
  const baseline = await write(path.join(config.projectRoot, relative), page([item1]));
  const first = await candidate(config, baseline, [item2, item1]);
  const { incremental } = createAdapters(config);
  const preview = await incremental(run('preview'));
  assert.equal(preview.status, 'changed', JSON.stringify(preview));
  assert.equal(preview.online, false);
  assert.ok(preview.changes.some(change => change.entry === item2.id && change.source === item2.url));
  assert.equal((await listVerifiedSnapshot(config)).revision, null);
  const commit = await incremental(run('apply'));
  assert.equal(commit.status, 'changed', JSON.stringify(commit));
  assert.equal(commit.online, false);
  assert.equal((await incremental(run('apply'))).status, 'unchanged');

  const second = await candidate(config, first, [item3, item2, item1]);
  const next = await incremental(run('apply'));
  assert.equal(next.status, 'changed', JSON.stringify(next));
  assert.equal(next.metrics.previousRevision, commit.metrics.revision);
  const exported = await exportVerifiedSnapshot(config);
  assert.equal(exported.revision, next.metrics.revision);
  assert.deepEqual(exported.files, [{ path: relative, beforeSha256: baseline, sha256: second, source,
    reviewedAt: checkedAt }]);
  assert.equal(digest(await fs.readFile(path.join(exported.directory, relative))), second);
  assert.equal(digest(await fs.readFile(path.join(config.projectRoot, relative))), baseline);
});

test('wrong candidate hash, omitted rows, escaped state and changed baseline preserve the active revision', async t => {
  const config = await fixture(t);
  const baseline = await write(path.join(config.projectRoot, relative), page([item1]));
  const committedSha = await candidate(config, baseline, [item2, item1]);
  const { incremental } = createAdapters(config);
  const commit = await incremental(run('apply'));
  assert.equal(commit.status, 'changed', JSON.stringify(commit));
  await candidate(config, 'ab'.repeat(32), [item3, item2, item1]);
  assert.equal((await incremental(run('apply'))).status, 'failed');
  await candidate(config, committedSha, [item3, item1]);
  assert.equal((await incremental(run('apply'))).status, 'failed');
  await candidate(config, committedSha, [item3, item2, item1]);
  const nested = createAdapters({ ...config, stateDirectory: path.join(config.projectRoot, 'state') });
  assert.equal((await nested.incremental(run('apply'))).status, 'failed');
  await write(path.join(config.projectRoot, relative), page([item3, item1]));
  assert.equal((await incremental(run('apply'))).status, 'failed');
  assert.equal((await listVerifiedSnapshot(config)).revision, commit.metrics.revision);
});

test('retention previews, quarantines and restores only aged owned files', async t => {
  const config = await fixture(t);
  const old = path.join(config.stateDirectory, 'scratch', 'ops-stale.tmp');
  const kept = path.join(config.stateDirectory, 'scratch', 'manual.tmp');
  const recent = path.join(config.stateDirectory, 'scratch', 'ops-recent.tmp');
  await write(old, 'stale');
  await write(kept, 'manual');
  await write(recent, 'fresh');
  const before = new Date(Date.now() - 8 * 86_400_000);
  await fs.utimes(old, before, before);
  await fs.utimes(kept, before, before);
  const { retention } = createAdapters(config);
  assert.equal((await retention(run('preview'))).status, 'changed');
  assert.equal(await fs.readFile(old, 'utf8'), 'stale');
  const result = await retention(run('apply'));
  assert.equal(result.status, 'changed', JSON.stringify(result));
  assert.deepEqual(result.metrics, { moved: 1, freedBytes: 0 });
  await assert.rejects(fs.access(old), { code: 'ENOENT' });
  assert.equal(await fs.readFile(kept, 'utf8'), 'manual');
  assert.equal(await fs.readFile(recent, 'utf8'), 'fresh');
  await assert.rejects(restoreRetained(config, '../ops-stale.tmp'));
  assert.deepEqual(await restoreRetained(config, 'ops-stale.tmp'), { name: 'ops-stale.tmp', bytes: 5 });
  assert.equal(await fs.readFile(old, 'utf8'), 'stale');
});

test('machine backup verifies SQLite and fails if required table is missing', async t => {
  const config = await fixture(t);
  await fs.mkdir(config.backupDirectory);
  const filename = path.join(config.backupDirectory, 'feedback-20261116-0400.sqlite');
  const db = new DatabaseSync(filename);
  db.exec('CREATE TABLE quotes (id INTEGER PRIMARY KEY); CREATE TABLE flags (id INTEGER PRIMARY KEY);');
  db.close();
  await fs.chmod(filename, 0o600);
  const { backup } = createAdapters(config);
  assert.equal((await backup(run('apply'))).status, 'unchanged');
  const incomplete = new DatabaseSync(filename);
  incomplete.exec('DROP TABLE flags');
  incomplete.close();
  assert.equal((await backup(run('apply'))).status, 'failed');
});

test('configured archive uses a single site request with local refresh cooldown and public shape check', async t => {
  const config = await fixture(t);
  await write(path.join(config.projectRoot, relative), page([item1]));
  const requests = [];
  const server = createServer((request, response) => {
    requests.push(request.url);
    if (request.url === '/api/health') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end('{"ok":true}');
      return;
    }
    if (request.url === '/api/news-archive?page=1') {
      response.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(page([item2, item1])));
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Verify you are human</title>');
  });
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  t.after(() => new Promise(resolve => {
    server.closeAllConnections();
    server.close(resolve);
  }));
  const site = 'http://127.0.0.1:' + server.address().port;
  const adapters = createAdapters({ ...config, publicOrigin: site, pageChecks: [{ path: '/news', format: 'html' }] });
  const news = await adapters.news(run('preview'));
  assert.equal(news.status, 'changed', JSON.stringify(news));
  assert.deepEqual(news.changes.map(change => change.entry), [item2.id]);
  assert.equal(news.online, false);
  await adapters.news(run('apply'));
  assert.equal(requests.filter(target => target.startsWith('/api/news-archive')).length, 1);
  assert.equal((await adapters.health(run('apply'))).status, 'unchanged');
  assert.equal((await adapters.pages(run('preview'))).status, 'failed');
  await assert.rejects(adapters.news({ ...run('preview'), signal: AbortSignal.abort() }), { name: 'AbortError' });
});

test('Wiki uses only isolated state through the project cadence and stays off by default', async t => {
  const config = await fixture(t);
  await write(path.join(config.projectRoot, 'wiki-version-refresh.mjs'),
    'export async function refreshWikiVersions({stateDirectory,force,intervalMs}) {' +
    'if (!stateDirectory.endsWith("wiki-collector")||force!==false||intervalMs()<3600000) throw Error("scope");' +
    'return { status:"candidate", candidates:[{build:"4.10.3-LIVE.2"}], confirmedBuild:"4.10.3-LIVE.1" }; }');
  assert.equal((await createAdapters(config).wiki(run('preview'))).status, 'deferred');
  const enabled = createAdapters({ ...config, wiki: { enabled: true, stateDirectory: config.projectRoot } });
  const result = await enabled.wiki(run('apply'));
  assert.equal(result.status, 'changed', JSON.stringify(result));
  assert.equal(result.online, false);
});


test('recent official activity headlines appear as undated evidence until a reviewer confirms the calendar', async t => {
  const config = await fixture(t);
  const now = Date.now();
  await write(path.join(config.projectRoot, relative),
    page([item1], { fetched_at: new Date(now - 60_000).toISOString() }));
  const pending = await createAdapters(config).events(run('preview'));
  assert.equal(pending.status, 'pending');
  assert.equal(pending.retryable, false);
  assert.equal(pending.pending.length, 1);
  assert.ok(pending.pending[0].startsWith(item1.title + ' · '));
  assert.match(pending.verification[0].nextVerification, /准确公告 ID/);
  assert.equal(pending.failed, undefined);
  assert.deepEqual(pending.checked.map(({ id, status }) => ({ id, status })), [{ id: item1.id, status: 'pending' }]);
  assert.equal(pending.verification[0].sourceUrl, item1.url);
  assert.equal(pending.verification[0].status, 'pending');
  const eventsFile = path.join(config.projectRoot, 'verified-event-fixture.json');
  await write(eventsFile, {
    schema: 1,
    events: [{ id: 'iae-2956', title: 'IAE 2956', checkedAt, timezone: 'Asia/Shanghai',
      sourceUrl: item1.url, status: 'active', startsAt: new Date(now - 60_000).toISOString(),
      endsAt: new Date(now + 86_400_000).toISOString(), rewardEndsAt: null }],
  });
  const verified = await createAdapters({ ...config, eventsFile }).events(run('preview'));
  assert.equal(verified.status, 'unchanged', JSON.stringify(verified));
  assert.equal(verified.checked[0].expected, 'active');
  assert.equal(verified.metrics.awaitingEvidence, 0);
  assert.equal(verified.verification[0].status, 'verified');
});

test('reviews matching activity dates against the pinned LIVE archive without assigning sale deadlines', async t => {
  const config = await fixture(t);
  const catalog = path.join(config.projectRoot, 'sources/releases/catalog.json');
  const now = new Date().toISOString();
  const schedule = row('21386', 'Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule');
  const origin = row('21411', 'IAE-2956-Origin-Jumpworks');
  const tumbril = row('21408', 'IAE-2956-Tumbril-Land-Systems');
  await write(path.join(config.projectRoot, relative), page([origin, tumbril], { fetched_at: now }));
  const entry = {
    id: 'release-4-10-3', state: 'released', build: '4.10.3-LIVE.13165946',
    sources: [schedule, origin],
    sections: [{ title: 'IAE 2956 · 起源跃动展出', body: '起源跃动展区于北京时间 11 月 15 日 00:00 开启，本轮展船按官方排期开放 48 小时。' }],
  };
  await write(catalog, { entries: [entry] });
  const { events } = createAdapters(config);
  const result = await events(run('preview'));
  assert.equal(result.status, 'pending');
  assert.deepEqual(result.verification.map(({ status,sourceUrl }) => [status,sourceUrl]),
    [['verified',origin.url],['pending',tumbril.url]]);
  assert.equal(result.checked[0].startsAt, '2026-11-14T16:00:00.000Z');
  assert.equal(result.checked[0].endsAt, '2026-11-16T16:00:00.000Z');
  assert.equal(result.checked[0].saleEndsAt, undefined);
  assert.equal(result.metrics.awaitingEvidence, 1);
  await write(catalog, { entries: [{ ...entry, sections: [{ ...entry.sections[0], body: '待确认展区日期。' }] }] });
  const stale = await events(run('preview'));
  assert.deepEqual(stale.verification.map(({ status }) => status), ['pending','pending']);
});


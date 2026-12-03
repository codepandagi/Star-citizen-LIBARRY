import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createPublicUpdatePublisher, publicUpdateEntries } from './public-updates.mjs';

const instant = new Date('2026-11-19T16:01:23.456Z');
const official = 'https://robertsspaceindustries.com/en/pledge/ships';
const ctx = (id = 24, mode = 'apply') => ({ mode, plan: { id } });
const catalogChanges = [
  { entry: 'Prospector', field: 'msrp', before: 15500, after: 17500, source: official },
  { entry: 'Marauder', field: '新增官方船型', before: null, after: { id: 329, msrp: 15000 }, source: official },
];
function commerce({ catalog = 'changed', events = 'changed', status = 'changed' } = {}) {
  return { status, online: true,
    changes: [...catalogChanges, { entry: 'Kraken', field: '官方限量整船波次', before: null,
      after: [{ starts_at: '2026-11-20T16:00:00Z', checked_at: instant.toISOString() }],
      source: 'https://robertsspaceindustries.com/spectrum/community/SC/forum/1/thread/iae-2956-faq-choose-your-adventure/575984' }],
    verification: [{ item: '官方限量整船排期', status: 'verified', detail: '正文排期与正式接口逐项一致。' }],
    metrics: { independentResults: [
      { source: 'officialCatalog', status: catalog, online: catalog === 'changed' },
      { source: 'officialEvents', status: events, online: events === 'changed' }],
    liveCatalog: { published: true, pageReadback: 'verified' }, officialEvents: { published: true } },
  };
}
const news = () => ({ status: 'changed', online: true, metrics: { pageReadback: 'verified' }, changes: [
  { entry: 'IAE 2956', field: '官方新闻', before: null, after: { id: '21400', title: 'IAE 2956' },
    source: 'https://robertsspaceindustries.com/en/comm-link/transmission/21400-IAE-2956' },
] });

test('real catalog and event publication receipts produce separate bilingual public records with Beijing time', () => {
  const entries = publicUpdateEntries({ key: 'commerce', context: ctx(), result: commerce() }, instant);
  assert.equal(entries.length, 2);
  assert.equal(entries[0].date, '2026-11-20');
  assert.equal(entries[0].published_at, instant.toISOString());
  assert.equal(entries[0].category, 'officialCatalog');
  assert.match(entries[0].changes.join(''), /1 款飞船的官方税前目录价/);
  assert.equal(entries[0].changes.length, entries[0].changes_en.length);
  assert.equal(entries[1].category, 'officialEvents');
  assert.equal(entries[0].sources[0].url, official);
});

test('mixed commerce results only expose the independently published leaf', () => {
  const entries = publicUpdateEntries({ key: 'commerce', context: ctx(),
    result: commerce({ events: 'restored', status: 'failed' }) }, instant);
  assert.deepEqual(entries.map(row => row.category), ['officialCatalog']);
  assert.doesNotMatch(JSON.stringify(entries), /Kraken|限量整船/);
});

test('actual news readback is required; indexing, candidates and preview do not publish updates', () => {
  const input = { key: 'rsiNews', context: ctx(), result: news() };
  assert.equal(publicUpdateEntries(input, instant).length, 1);
  for (const status of ['unchanged', 'pending', 'backoff', 'deferred', 'restored', 'failed']) {
    assert.deepEqual(publicUpdateEntries({ ...input, result: { ...news(), status } }, instant), []);
  }
  assert.deepEqual(publicUpdateEntries({ ...input, context: ctx(24, 'preview') }, instant), []);
  assert.deepEqual(publicUpdateEntries({ ...input, result: { ...news(), online: false } }, instant), []);
  assert.deepEqual(publicUpdateEntries({ ...input, result: { ...news(), metrics: {} } }, instant), []);
  assert.deepEqual(publicUpdateEntries({ ...input, key: 'news' }, instant), []);
});

test('official PTU records require the dedicated source, readback receipt and exact official patch-note identity', () => {
  const change={entry:'Star Citizen Alpha 5.0 PTU 13248297',field:'官方PTU版本',before:null,
    after:{id:'alpha-5-0-ptu-13248297',build:'13248297',channel:'PTU',state:'testing'},
    source:'https://robertsspaceindustries.com/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-ptu-patch-notes-4/9250020'};
  const receipt={category:'officialVersions',status:'changed',online:true,metrics:{published:true,pageReadback:'verified'},changes:[change]};
  const input={key:'officialVersions',context:ctx(),result:{status:'pending',publications:[receipt]}};
  assert.equal(publicUpdateEntries(input,instant).length,1);
  for(const key of ['events','wikiVersion','rsiNews'])assert.deepEqual(publicUpdateEntries({...input,key},instant),[]);
  for(const override of [{online:false},{status:'restored'},{metrics:{published:true,pageReadback:'pending'}}]) {
    assert.deepEqual(publicUpdateEntries({...input,result:{publications:[{...receipt,...override}]}},instant),[]);
  }
  for(const override of [{after:{...change.after,channel:'LIVE'}},{source:change.source.replace('/190048/','/4/')},
    {source:change.source+'?token=private'},{source:change.source.replace('patch-notes','feedback')}]) {
    assert.deepEqual(publicUpdateEntries({...input,result:{publications:[{...receipt,changes:[{...change,...override}]}]}},instant),[]);
  }
});

test('catalog and event readback markers cannot be replaced by a generic online flag', () => {
  const result = commerce();
  result.metrics.liveCatalog.pageReadback = 'pending';
  result.verification = [];
  assert.deepEqual(publicUpdateEntries({ key: 'commerce', context: ctx(), result }, instant), []);
});

test('Wiki cache evidence and unchanged maintenance checks do not enter the public feed', () => {
  for (const key of ['wikiVersion', 'wikiMissions', 'health', 'backup', 'retention', 'pages']) {
    assert.deepEqual(publicUpdateEntries({ key, context: ctx(), result: {
      status: 'changed', online: false, changes: catalogChanges, metrics: { published: true, pageReadback: 'verified' },
    } }, instant), []);
  }
});

test('explicit live maintenance fixes qualify without exposing the repair payload or operational errors', () => {
  const result = { status: 'partial', summary: 'secret token abc123', failed: ['ssh root@private-server'],
    publications: [{ category: 'maintenance', status: 'changed', online: true,
      metrics: { published: true, pageReadback: 'verified' }, changes: [
        { entry: '/srv/private/path', field: '页面维护修复', before: 'token=secret', after: 'password=private' },
      ] }] };
  const entries = publicUpdateEntries({ key: 'pages', context: ctx(), result }, instant);
  assert.equal(entries.length, 1);
  assert.match(entries[0].changes_en[0], /1 website maintenance fix/);
  assert.doesNotMatch(JSON.stringify(entries), /secret|token|password|private|ssh|\/srv/);
  result.publications[0].metrics.pageReadback = 'pending';
  assert.deepEqual(publicUpdateEntries({ key: 'pages', context: ctx(), result }, instant), []);
});

test('public records use fixed safe summaries and omit source URLs carrying credentials or parameters', () => {
  const result = news();
  result.summary = 'password=secret';
  result.changes[0].entry = 'secret internal path C:/tokens';
  result.changes[0].after = { token: 'private-secret' };
  result.changes[0].source += '?token=private';
  const entry = publicUpdateEntries({ key: 'rsiNews', context: ctx(), result }, instant)[0];
  assert.equal(entry.sources, undefined);
  assert.doesNotMatch(JSON.stringify(entry), /secret|token|internal|private/);
});

test('same changes have a stable fingerprint despite ordering and verification timestamps', () => {
  const one = commerce();
  const two = commerce();
  two.changes.reverse();
  two.changes.find(row => row.field === '官方限量整船波次').after[0].checked_at = '2026-11-20T03:00:00Z';
  const first = publicUpdateEntries({ key: 'commerce', context: ctx(), result: one }, instant);
  const second = publicUpdateEntries({ key: 'commerce', context: ctx(25), result: two }, instant);
  assert.equal(first[0].fingerprint, second[0].fingerprint);
  assert.equal(first[1].fingerprint, second[1].fingerprint);
});

test('catalog summaries show actual ship names and verified cent-based list price changes in both languages', () => {
  const result = commerce();
  const [catalog, events] = publicUpdateEntries({ key: 'commerce', context: ctx(), result }, instant);
  for (const changes of [catalog.changes, catalog.changes_en]) {
    assert.match(changes.join(''), /Prospector[^。]*\$155\.00 → \$175\.00/);
    assert.match(changes.join(''), /Marauder[^。]*\$150\.00/);
  }
  assert.match(events.changes.join(''), /Kraken/);
  assert.match(events.changes_en.join(''), /Kraken/);
});

test('news summaries show at most three public headlines and state how many other entries changed', () => {
  const result = news();
  result.changes = Array.from({ length: 5 }, (_, index) => ({ entry: 'IAE Day ' + (index + 1), field: '官方新闻', before: null,
    after: { id: String(21400 + index), title: 'IAE Day ' + (index + 1) },
    source: `https://robertsspaceindustries.com/en/comm-link/transmission/${21400 + index}-IAE-2956` }));
  const [entry] = publicUpdateEntries({ key: 'rsiNews', context: ctx(), result }, instant);
  assert.match(entry.changes[0], /IAE Day 1.*IAE Day 2.*IAE Day 3.*其余 2 项/);
  assert.match(entry.changes_en[0], /IAE Day 1.*IAE Day 2.*IAE Day 3.*2 other changes/);
  assert.doesNotMatch(JSON.stringify(entry.changes), /IAE Day [45]/);
  assert.doesNotMatch(JSON.stringify(entry.changes_en), /IAE Day [45]/);
});

test('headline samples require matching real public fields and the corresponding official article ID', () => {
  for (const alter of [
    row => { row.after.title = 'private error'; },
    row => { row.after.id = '99999'; },
    row => { row.entry = row.after.title = 'C:/private/credentials'; },
    row => { row.entry = row.after.title = 'password private'; },
    row => { row.entry = row.after.title = '<script>private</script>'; },
    row => { row.entry = row.after.title = 'private'.repeat(30); },
  ]) {
    const result = news();
    alter(result.changes[0]);
    const [entry] = publicUpdateEntries({ key: 'rsiNews', context: ctx(), result }, instant);
    assert.doesNotMatch(JSON.stringify(entry.changes), /private|script|password|credentials/);
    assert.doesNotMatch(JSON.stringify(entry.changes_en), /private|script|password|credentials/);
    assert.match(entry.changes[0], /更新 1 条官方动态/);
  }
});

test('catalog samples never render arbitrary status values, string prices or paths from other fields', () => {
  const result = commerce({ events: 'unchanged' });
  result.changes = [
    { entry: 'Prospector', field: 'msrp', before: 'secret', after: 'private-price', source: official },
    { entry: 'Marauder', field: 'productionStatus', before: 'in-concept', after: 'token=private', source: official },
    { entry: 'C:/private/config', field: 'purchasable', before: false, after: true, source: official },
  ];
  const [entry] = publicUpdateEntries({ key: 'commerce', context: ctx(), result }, instant);
  const text = JSON.stringify([entry.changes, entry.changes_en]);
  assert.match(text, /Prospector/);
  assert.match(text, /Marauder/);
  assert.doesNotMatch(text, /secret|private|token|C:/);
});

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'dsa-public-updates-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const projectRoot = join(directory, 'release'), stateDirectory = join(directory, 'operations'), runtime = join(directory, 'wiki');
  await Promise.all([mkdir(projectRoot), mkdir(stateDirectory), mkdir(runtime)]);
  const file = join(runtime, 'maintenance-log.json');
  const manual = { date: '2026-11-18', title: '人工记录', changes: ['原内容'], note: 'keep this field' };
  await writeFile(file, JSON.stringify([manual]));
  return { directory, projectRoot, stateDirectory, file, manual,
    publisher: createPublicUpdatePublisher({ file, projectRoot, stateDirectory }, { now: () => instant }) };
}

test('writes preserve manual history, retain a backup and deduplicate same run and same verified content', async t => {
  const f = await fixture(t);
  const input = { key: 'commerce', context: ctx(), result: commerce() };
  assert.equal((await f.publisher(input)).added, 2);
  assert.equal((await f.publisher(input)).added, 0);
  assert.equal((await f.publisher({ ...input, context: ctx(25) })).added, 0);
  const entries = JSON.parse(await readFile(f.file));
  assert.equal(entries.length, 3);
  assert.deepEqual(entries.at(-1), f.manual);
  assert.equal((await readdir(join(f.stateDirectory, 'public-updates-backups'))).length, 1);
  assert.deepEqual(await readdir(join(f.stateDirectory, 'public-updates-pending')), []);
});

test('failed log writes preserve existing bytes and retry only the safe pending receipt on an unchanged next cycle', async t => {
  const f = await fixture(t);
  await writeFile(f.file, '{manual-incomplete');
  await assert.rejects(f.publisher({ key: 'rsiNews', context: ctx(), result: news() }), { code: 'DSA_PUBLIC_UPDATES_WRITE' });
  assert.equal(await readFile(f.file, 'utf8'), '{manual-incomplete');
  assert.equal((await readdir(join(f.stateDirectory, 'public-updates-pending'))).length, 1);
  await writeFile(f.file, JSON.stringify([f.manual]));
  const result = await f.publisher({ key: 'rsiNews', context: ctx(25), result: { status: 'unchanged' } });
  assert.equal(result.added, 1);
  const entries = JSON.parse(await readFile(f.file));
  assert.equal(entries[0].published_at, instant.toISOString());
  assert.deepEqual(entries[1], f.manual);
});

test('unrelated source runs still flush receipts without inventing maintenance updates', async t => {
  const f = await fixture(t);
  const result = await f.publisher({ key: 'health', context: ctx(), result: { status: 'unchanged' } });
  assert.equal(result.status, 'skipped');
  assert.deepEqual(JSON.parse(await readFile(f.file)), [f.manual]);
});

test('publisher refuses to alter a manifest-controlled release directory', async t => {
  const f = await fixture(t);
  const file = join(f.projectRoot, 'maintenance-log.json');
  const publish = createPublicUpdatePublisher({ file, projectRoot: f.projectRoot, stateDirectory: f.stateDirectory });
  await assert.rejects(publish({ key: 'rsiNews', context: ctx(), result: news() }), { code: 'DSA_PUBLIC_UPDATES_WRITE' });
});

test('parallel adapter completions preserve both publication categories and all manual entries', async t => {
  const f = await fixture(t);
  await Promise.all([
    f.publisher({ key: 'commerce', context: ctx(), result: commerce() }),
    f.publisher({ key: 'rsiNews', context: ctx(), result: news() }),
  ]);
  const entries = JSON.parse(await readFile(f.file));
  assert.equal(entries.length, 4);
  assert.equal(new Set(entries.map(row => row.id)).size, 4);
  assert.deepEqual(entries.at(-1), f.manual);
});

test('a busy writer retains its receipt and an expired abandoned lock is recovered safely', async t => {
  const f = await fixture(t);
  const lock = join(f.stateDirectory, 'public-updates.lock');
  await writeFile(lock, JSON.stringify({ pid: process.pid, at: new Date().toISOString() }));
  await assert.rejects(f.publisher({ key: 'rsiNews', context: ctx(), result: news() }), { code: 'DSA_PUBLIC_UPDATES_WRITE' });
  assert.deepEqual(JSON.parse(await readFile(f.file)), [f.manual]);
  assert.equal((await readdir(join(f.stateDirectory, 'public-updates-pending'))).length, 1);
  await writeFile(lock, '');
  const old = new Date(Date.now() - 11 * 60_000);
  await utimes(lock, old, old);
  assert.equal((await f.publisher({ key: 'health', context: ctx(25), result: { status: 'unchanged' } })).added, 1);
  assert.deepEqual(await readdir(join(f.stateDirectory, 'public-updates-pending')), []);
});

import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { mergeMaintenanceUpdates, readMaintenanceUpdates } from './maintenance-updates.mjs';

const now = Date.parse('2026-11-20T06:00:00.000Z');
const manual = { date: '2026-11-18', title: '人工修订', title_en: 'Manual fixes', changes: ['保留记录'],
  changes_en: ['Retain history'], custom_note: 'unchanged', sources: [{ name: '人工来源', url: 'https://example.org/source' }] };
const auto = (id = 'a', published_at = '2026-11-19T16:01:00.000Z') => ({
  id: 'ops-' + id.repeat(24), origin: 'dsa-ops', category: 'officialCatalog', fingerprint: id.repeat(64),
  published_at, date: '2026-11-20', title: '官方舰船目录更新', title_en: 'Official ship catalog updates',
  changes: ['更新飞船目录。'], changes_en: ['Updated the ship catalog.'],
});

test('merges real-time automatic updates with unchanged manual and older records', () => {
  const newer = auto('b', '2026-11-20T03:00:00.000Z');
  const entries = mergeMaintenanceUpdates([manual], [auto(), newer], { now });
  assert.deepEqual(entries.map(row => row.title), [newer.title, auto().title, manual.title]);
  assert.deepEqual(entries.map(row => row.published_at), [newer.published_at, auto().published_at, undefined]);
  assert.deepEqual(entries.at(-1), manual);
});

test('deduplicates stable IDs and gives the manual seed precedence on identity conflicts', () => {
  const seed = { ...manual, id: auto().id };
  assert.deepEqual(mergeMaintenanceUpdates([seed], [auto(), auto()], { now }), [seed]);
  assert.equal(mergeMaintenanceUpdates([manual], [auto(), auto()], { now }).length, 2);
});

test('bilingual schema, actual Beijing date, future times and malformed runtime entries are checked', () => {
  for (const invalid of [
    { ...auto(), date: '2026-11-19' }, { ...auto(), changes_en: [] },
    { ...auto(), published_at: '2026-11-21T00:00:00.000Z', date: '2026-11-21' },
    { ...auto(), published_at: 'not-a-date' }, { ...auto(), origin: 'internal-health' },
    { ...auto(), fingerprint: 'invalid' }, { ...auto(), date: '2026-02-30' },
  ]) assert.deepEqual(mergeMaintenanceUpdates([manual], [invalid], { now }), [manual]);
});

test('runtime operational fields are omitted and unsafe source addresses never become public', () => {
  const entry = { ...auto(), token: 'secret', failed: ['private error'], summary: '/srv/private/path',
    sources: [{ name: 'RSI', url: 'https://robertsspaceindustries.com/en/pledge/ships' },
      { name: 'bad', url: 'http://127.0.0.1:8092/private' },
      { name: 'bad', url: 'https://robertsspaceindustries.com/?token=secret' }] };
  const result = mergeMaintenanceUpdates([], [entry], { now })[0];
  assert.equal(result.sources.length, 1);
  assert.doesNotMatch(JSON.stringify(result), /secret|token|private|summary|failed/);
});

test('manual date-only rows do not outrank verified updates at the start of the same Beijing day', () => {
  const sameDay = { ...manual, date: '2026-11-20' };
  const entries = mergeMaintenanceUpdates([sameDay], [auto()], { now });
  assert.equal(entries[0].origin, 'dsa-ops');
});

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsa-maintenance-reader-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'release'), stateDirectory = path.join(directory, 'wiki');
  await Promise.all([mkdir(path.join(root, 'public'), { recursive: true }), mkdir(stateDirectory)]);
  const seedFile = path.join(root, 'public', 'maintenance-log.json'), runtimeFile = path.join(stateDirectory, 'maintenance-log.json');
  await writeFile(seedFile, JSON.stringify([manual]));
  return { root, stateDirectory, seedFile, runtimeFile };
}

test('read path uses the shared runtime directory and preserves original manifest-controlled seed bytes', async t => {
  const f = await fixture(t);
  const before = await readFile(f.seedFile);
  await writeFile(f.runtimeFile, JSON.stringify([auto()]));
  const entries = await readMaintenanceUpdates({ ...f, now });
  assert.equal(entries.length, 2);
  assert.deepEqual(await readFile(f.seedFile), before);
});

test('missing, invalid or oversized runtime logs fall back to manual records without leaking failures', async t => {
  const f = await fixture(t);
  assert.deepEqual(await readMaintenanceUpdates({ ...f, now }), [manual]);
  await writeFile(f.runtimeFile, '{invalid');
  assert.deepEqual(await readMaintenanceUpdates({ ...f, now }), [manual]);
  await writeFile(f.runtimeFile, 'x'.repeat(8 * 1024 * 1024 + 1));
  assert.deepEqual(await readMaintenanceUpdates({ ...f, now }), [manual]);
});

test('valid runtime history remains readable when a seed package is missing', async t => {
  const f = await fixture(t);
  await rm(f.seedFile);
  await writeFile(f.runtimeFile, JSON.stringify([auto()]));
  assert.equal((await readMaintenanceUpdates({ ...f, now })).length, 1);
});

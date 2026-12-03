import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import {
  applyOfficialPlanningCatalog, applyOfficialShipRecord, mergeOfficialShipNotes, officialShipAdditions,
  readOfficialShipNotes, readOfficialShipObservations, validateOfficialShipObservations,
} from './official-ship-observations.mjs';

const source_url = 'https://robertsspaceindustries.com/en/pledge/ships';
const endpoint = 'https://robertsspaceindustries.com/graphql';
const checked_at = '2026-11-17T16:01:00Z';
const now = Date.parse('2026-11-18T12:00:00Z');
const ship = (overrides = {}) => ({
  id: '329', name: 'Marauder', msrp: 18500, purchasable: true, productionStatus: 'flight-ready',
  manufacturer: { name: 'Drake Interplanetary' }, ...overrides,
});
const snapshot = (...ships) => ({ checked_at, source_url, endpoint, ships });
const temp = context => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dsa-official-overlay-'));
  fs.mkdirSync(path.join(root, 'sources'));
  context.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
};
const write = (file, data) => {
  const pending = file + '.pending';
  fs.writeFileSync(pending, JSON.stringify(data));
  fs.renameSync(pending, file);
};

test('only a complete dated official USD GetShipList response can become an observation', () => {
  const valid = snapshot(ship());
  assert.equal(validateOfficialShipObservations(valid, now), valid);
  for (const invalid of [
    { ...valid, source_url: 'https://example.com/ships' },
    { ...valid, endpoint: 'https://example.com/graphql' },
    { ...valid, query_name: 'GetUpgradeList' }, { ...valid, currency: 'EUR' },
    { ...valid, checked_at: '2026-11-18' }, { ...valid, checked_at: '2099-11-18T00:00:00Z' },
    { ...valid, ships: [] }, snapshot(ship(), ship()),
    snapshot(ship({ msrp: undefined })), snapshot(ship({ msrp: 185.5 })),
    snapshot(ship({ purchasable: 'true' })), snapshot(ship({ name: '' })),
  ]) assert.equal(validateOfficialShipObservations(invalid, now), null);
  assert.ok(validateOfficialShipObservations(snapshot(ship({ msrp: null, productionStatus: null })), now));
});

test('runtime observation supersedes seed only when valid and later; invalid/future files retain seed', context => {
  const root = temp(context), stateDirectory = path.join(root, 'state');
  fs.mkdirSync(stateDirectory);
  const seed = snapshot(ship()), latest = { ...seed, checked_at: '2026-11-18T02:00:00Z' };
  write(path.join(root, 'sources/official-ships-observations.json'), seed);
  write(path.join(stateDirectory, 'official-ships.json'), latest);
  assert.equal(readOfficialShipObservations(root, { now, stateDirectory }).checked_at, latest.checked_at);
  write(path.join(stateDirectory, 'official-ships.json'), { ...latest, checked_at: '2099-11-18T00:00:00Z' });
  assert.equal(readOfficialShipObservations(root, { now, stateDirectory }).checked_at, seed.checked_at);
  fs.writeFileSync(path.join(stateDirectory, 'official-ships.json'), '{broken');
  assert.equal(readOfficialShipObservations(root, { now, stateDirectory }).checked_at, seed.checked_at);
  fs.unlinkSync(path.join(root, 'sources/official-ships-observations.json'));
  assert.equal(readOfficialShipObservations(root, { now, stateDirectory }), null);
});

test('official identity and recency update sale, MSRP and flight readiness without replacing game or manual data', () => {
  const raw = { uuid: 'existing-game-uuid', components: ['manual-component'] };
  const matrix = { dimension: { length: 12 }, production_status: 'in-concept', production_status_checked_at: '2026-10-24' };
  const record = { record_id: 'local-ship', official_id: '329', name: '  MARAUDER ', zh: '人工中文名',
    rsi_msrp: 10000, status: 'in-concept', raw, official_matrix: matrix, desc: '人工说明', cargo: 1,
    official_checked_at: '2026-10-24', sale_snapshot: { purchasable: false, date: '2026-10-24' } };
  const result = applyOfficialShipRecord(record, snapshot(ship()));
  assert.equal(result.rsi_msrp, 18500);
  assert.equal(result.msrp_checked_at, checked_at);
  assert.equal(result.status, 'flight-ready');
  assert.equal(result.purchasable, true);
  assert.equal(result.sale_snapshot.checked_at, checked_at);
  assert.equal(result.sale_snapshot.date, '2026-11-18');
  assert.equal(result.zh, '人工中文名');
  assert.equal(result.desc, '人工说明');
  assert.equal(result.cargo, 1);
  assert.equal(result.raw, raw);
  assert.equal(result.official_matrix.dimension, matrix.dimension);
  assert.equal(record.rsi_msrp, 10000);
  for (const other of [ { ...record, official_id: '330' }, { ...record, name: 'Marauder Pirate' },
    { ...record, wikelo_variant: true }, { ...record, pyam_variant: true } ]) {
    assert.equal(applyOfficialShipRecord(other, snapshot(ship())), other);
  }
});

test('older observations do not roll back recently verified MSRP, sale, flight state or same-day game evidence', () => {
  const record = { official_id: '329', name: 'Marauder', rsi_msrp: 20000, status: 'flight-ready',
    msrp_checked_at: '2026-11-18T05:00:00Z', official_checked_at: '2026-11-18T05:00:00Z',
    game_content_checked_at: '2026-11-18',
    sale_snapshot: { purchasable: true, checked_at: '2026-11-18T05:00:00Z' } };
  const result = applyOfficialShipRecord(record, snapshot(ship({ productionStatus: 'in-concept', purchasable: false })));
  assert.equal(result.rsi_msrp, 20000);
  assert.equal(result.status, 'flight-ready');
  assert.deepEqual(result.sale_snapshot, record.sale_snapshot);
  assert.equal(result.official_checked_at, record.official_checked_at);
  const newerGame = { ...record, official_checked_at: '2026-10-24',
    official_matrix: { production_status_checked_at: '2026-10-24' } };
  assert.equal(applyOfficialShipRecord(newerGame, snapshot(ship({ productionStatus: 'in-concept' }))).status, 'flight-ready');
  const delisted = applyOfficialShipRecord({ ...record, official_checked_at: '2026-10-24',
    sale_snapshot: { purchasable: true, date: '2026-11-17' } }, snapshot(ship({ purchasable: false })));
  assert.equal(delisted.sale_snapshot.purchasable, false);
  assert.equal(delisted.last_purchasable_record_at, '2026-11-17');
});

test('announced Prospector price cannot activate before the published date or from unknown MSRP', () => {
  const price_change = { announced_msrp: 175, event_start_date: '2026-11-19' };
  const record = { official_id: '109', name: 'Prospector', rsi_msrp: 15500, price_change };
  const pending = snapshot(ship({ id: '109', name: 'Prospector', msrp: 17500 }));
  assert.equal(applyOfficialShipRecord(record, pending).rsi_msrp, 15500);
  assert.deepEqual(applyOfficialShipRecord(record, pending).price_change, price_change);
  const live = { ...pending, checked_at: '2026-11-18T16:05:00Z' };
  assert.equal(applyOfficialShipRecord(record, live).rsi_msrp, 17500);
  assert.equal(applyOfficialShipRecord(record, live).price_change, null);
  assert.equal(applyOfficialShipRecord(record, snapshot(ship({ id: '109', name: 'Prospector', msrp: null }))).rsi_msrp, 15500);
});

test('new official-only model has a stable permalink and leaves unsupported game fields and images unknown', () => {
  const data = snapshot(ship({ url: 'https://robertsspaceindustries.com/en/pledge/ships/marauder/Marauder',
    imageComposer: [{ url: 'https://example.com/fake.jpg' }], type: 'combat', focus: 'Medium Fighter' }),
    ship({ id: '109', name: 'Prospector', msrp: null }));
  const existing = { official_id: '109', name: 'Prospector', zh: '勘探者' };
  const [added] = officialShipAdditions([existing], data);
  assert.equal(officialShipAdditions([existing], data).length, 1);
  assert.equal(added.record_id, 'rsi-329');
  assert.equal(added.permalink, 'marauder-rsi-329');
  assert.equal(added.rsi_msrp, 18500);
  assert.equal(added.raw.official_id, '329');
  for (const field of ['cargo', 'length', 'mass', 'crew_min', 'crew_max', 'shield_hp', 'scm_speed', 'pilot_dps', 'game_version', 'thumbnail']) {
    assert.equal(added[field], null, field);
  }
  assert.equal(added.official_matrix.dimension.length, null);
  assert.deepEqual(added.offers, []);
});

test('planning catalog retains historical inventory identities and offers; standalone observations do not invent WB', () => {
  const offers = [{ from: '156', to: '329', type: 'owned-WB', cost: 5 }];
  const catalog = { ships: [ { id: '109', name: 'Prospector', zh: '本地勘探者', msrp: 155 },
    { id: '156', name: 'Constellation Phoenix Emerald', msrp: 350 } ], offers };
  const result = applyOfficialPlanningCatalog(catalog, snapshot(ship(), ship({ id: '109', name: 'Prospector', msrp: 15500 })));
  assert.equal(result.offers, offers);
  assert.equal(result.ships.length, 3);
  assert.equal(result.ships.find(row => row.id === '156'), catalog.ships[1]);
  assert.equal(result.ships.find(row => row.id === '109').zh, '本地勘探者');
  assert.equal(result.ships.find(row => row.id === '329').msrp, 185);
  assert.equal(result.ships.find(row => row.id === '329').msrp_checked_at, checked_at);
  assert.equal(result.ships.find(row => row.id === '329').sale_metadata.purchasable, true);
  assert.equal(result.ships.find(row => row.id === '329').sale_metadata.purchasable_checked_at, checked_at);
  assert.equal(catalog.ships.length, 2);
});

test('the checked official seed exposes Marauder with accurate USD MSRP and its original relative image and detail URL', () => {
  const root = path.dirname(fileURLToPath(import.meta.url));
  const data = readOfficialShipObservations(root, { now, stateDirectory: null });
  assert.ok(data, 'the reviewed GetShipList seed must remain loadable');
  const live = data.ships.find(row => String(row.id) === '329');
  assert.equal(live.name, 'Marauder');
  assert.ok(Number.isSafeInteger(live.msrp) && live.msrp > 0);
  assert.equal(live.productionStatus, 'flight-ready');
  const added = officialShipAdditions([], data).find(row => row.official_id === '329');
  assert.equal(added.rsi_url, 'https://robertsspaceindustries.com/pledge/ships/marauder/Marauder');
  assert.ok(added.thumbnail.startsWith('https://robertsspaceindustries.com/i/'));
  const plan = applyOfficialPlanningCatalog({ ships: [], offers: [] }, data).ships.find(row => row.id === '329');
  assert.equal(plan.msrp, live.msrp / 100);
  assert.equal(plan.sale_metadata.purchasable, true);
  assert.equal(plan.msrp_checked_at, data.checked_at);
});

test('reviewed official bilingual notes and sale waves attach only to the exact model without overwriting authored text', context => {
  const root = temp(context);
  const source = 'https://robertsspaceindustries.com/en/comm-link/transmission/21413-IAE-2956-Drake-Interplanetary';
  const note = { name: 'Marauder', zh: '德雷克 Marauder', description_zh: '中型战斗机。',
    description_en: 'A medium fighter.', checked_at, source_url: source,
    sale_events: [{ title: '限量销售波次', title_en: 'Limited sale wave', checked_at, starts_at: '2026-11-18T08:00:00Z',
      source_url: source, model_ids: ['329'] },
    { title: '错误型号', checked_at, starts_at: '2026-11-18T08:00:00Z', source_url: source, model_ids: ['170'] }] };
  write(path.join(root, 'sources/official-ship-notes.json'), { ships: { '329': note,
    '330': { ...note, source_url: 'https://example.com/fake' }, '331': { ...note, checked_at: '2099-01-01T00:00:00Z' } } });
  const notes = readOfficialShipNotes(root, { now });
  assert.deepEqual(Object.keys(notes.ships), ['329']);
  assert.equal(notes.ships['329'].sale_events.length, 1);
  const [added] = officialShipAdditions([], snapshot(ship()));
  const result = mergeOfficialShipNotes(added, notes);
  assert.equal(result.zh, '德雷克 Marauder');
  assert.equal(result.desc, added.desc);
  assert.equal(result.official_content.description_en, 'A medium fighter.');
  const manual = { ...added, record_id: 'existing', permalink: 'marauder', zh: '人工船名', desc: '人工原文' };
  assert.equal(mergeOfficialShipNotes(manual, notes).zh, '人工船名');
  assert.equal(mergeOfficialShipNotes(manual, notes).desc, '人工原文');
  const mismatch = { ...manual, name: 'Marauder Replica' };
  assert.equal(mergeOfficialShipNotes(mismatch, notes), mismatch);
  assert.equal(applyOfficialPlanningCatalog({ ships: [], offers: [] }, snapshot(ship()), notes).ships[0].zh, '德雷克 Marauder');
});


test('a newer validated shared directory is reused while corrupt shared data retains the local snapshot', context => {
  const root=temp(context), shared=temp(context);
  const local=snapshot(ship({msrp:15000}));
  const latest={...snapshot(ship({msrp:16000})),checked_at:'2026-11-18T02:00:00Z'};
  write(path.join(root,'sources/official-ships-observations.json'),local);
  write(path.join(shared,'sources/official-ships-observations.json'),latest);
  assert.equal(readOfficialShipObservations(root,{now,stateDirectory:null,dataRoot:shared}).checked_at,latest.checked_at);
  write(path.join(shared,'sources/official-ships-observations.json'),{...latest,endpoint:'https://example.org/graphql'});
  assert.equal(readOfficialShipObservations(root,{now,stateDirectory:null,dataRoot:shared}).checked_at,local.checked_at);
});

test('shared factual notes preserve local ship names and aliases and complete the pre-existing planning-only model', context => {
  const root=temp(context),shared=temp(context);
  const source='https://robertsspaceindustries.com/en/comm-link/transmission/21345-Drake-Marauder';
  write(path.join(root,'sources/official-ship-notes.json'),{ships:{329:{name:'Marauder',zh:'德雷克 劫掠者',aliases:['劫掠者','Drake Marauder'],source_url:source,checked_at}}});
  write(path.join(shared,'sources/official-ship-notes.json'),{ships:{329:{name:'Marauder',zh:'Shared translation',description_zh:'新的官方说明',description_en:'Updated official details.',source_url:source,checked_at:'2026-11-18T02:00:00Z'}}});
  const notes=readOfficialShipNotes(root,{now,dataRoot:shared,stateDirectory:null});
  assert.equal(notes.ships[329].zh,'德雷克 劫掠者');
  assert.equal(notes.ships[329].description_en,'Updated official details.');
  const previous={id:'329',name:'Marauder',zh:'Marauder',msrp:150,permalink:null,upgradeable:true};
  const result=applyOfficialPlanningCatalog({ships:[previous],offers:[]},snapshot(ship({msrp:15000,url:'/pledge/ships/marauder/Marauder'})),notes);
  assert.equal(result.ships.length,1);
  assert.equal(result.ships[0].permalink,'marauder-rsi-329');
  assert.equal(result.ships[0].rsi_url,'https://robertsspaceindustries.com/pledge/ships/marauder/Marauder');
  assert.equal(result.ships[0].zh,'德雷克 劫掠者');
  assert(result.ships[0].aliases.includes('劫掠者'));
  assert.equal(result.ships[0].upgradeable,true);
  assert.equal(previous.permalink,null);
});

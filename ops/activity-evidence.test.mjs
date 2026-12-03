import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { activityDocuments, activitySourceKey, verifyActivityCandidate } from './activity-evidence.mjs';
import { reviewedActivityEvidence } from './activity-verification.mjs';
import { createAdapters } from './adapters.mjs';
const now = Date.parse('2026-11-20T09:00:00Z');
const at = '2026-11-20T08:00:00.000Z';
const origin = 'https://robertsspaceindustries.com';
const url = (id, name) => `${origin}/en/comm-link/transmission/${id}-${name}`;
const schedule = url('21386', 'Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule');
const misc = url('21402', 'IAE-2956-MISC');
const candidate = { id: '21402', title: 'IAE 2956 MISC', source: misc };
const hash = body => createHash('sha256').update(body).digest('hex');
function document(sourceUrl, kind, body, extra = {}) {
  return { sourceUrl, kind, edition: 'IAE2956', checkedAt: at, title: 'IAE 2956', body,
    bodySha256: hash(body), ...extra };
}
const scheduleBody = 'IAE 2956 Manufacturer Schedule. MISC NOV 19-20. The manufacturer rotation begins at 16:00 UTC. Official exhibit dates are separate from individual store offer windows.';
const announcementBody = 'IAE 2956 MISC showcase starts November 19 at 16:00 UTC. Consult the full Manufacturer Schedule for the different exhibitors. These are official event and expo exhibit arrangements.';
const docs = () => [document(schedule, 'manufacturer-schedule', scheduleBody), document(misc, 'manufacturer-announcement', announcementBody)];
const verify = (documents, extra = {}) => verifyActivityCandidate(candidate, { documents: activityDocuments({ schema: 1, documents }, now), now, ...extra });

test('dated reviewed releases cover all matching manufacturer sections without a three-article whitelist', () => {
  const rows = [
    ['21409', 'Crusader-Industries', '十字军工业', 'Crusader Industries', '17'],
    ['21408', 'Tumbril-Land-Systems', '坦布里', 'Tumbril Land Systems', '17'],
    ['21407', 'Drake-Interplanetary', '德雷克', 'Drake Interplanetary', '18'],
  ];
  const release = { state: 'released', build: '4.10.3-LIVE.13165946', sources: [{ url: schedule },
    ...rows.map(([id, slug]) => ({ url: url(id, 'IAE-2956-' + slug) }))],
  sections: rows.map(([, , zh, en, day]) => ({ title: 'IAE 2956 · ' + zh,
    title_en: 'IAE 2956 · ' + en, body: `展区于北京时间 11 月 ${day} 日 00:00 开启。`, body_en: `Official ${en} showcase.` })) };
  const verified = reviewedActivityEvidence({ entries: [release] }, now, value => new URL(value));
  assert.equal(verified.length, 3);
  assert.equal(verified[2].row.startsAt, '2026-11-17T16:00:00.000Z');
  assert.equal(verified[2].row.endsAt, null);
  assert.equal(verified[2].row.saleEndsAt, undefined);
  assert.match(verified[2].verification.detail, /不是本轮在线抓取/);
  assert.equal(reviewedActivityEvidence({ entries: [{ ...release, build: '5.0.0-PTU.9' }] }, now, value => new URL(value)).length, 0);
  assert.equal(reviewedActivityEvidence({ entries: [{ ...release, sources: release.sources.map(row => ({ url: row.url.replace('2956', '2955') })) }] }, now, value => new URL(value)).length, 0);
});

test('manufacturer announcement and independent official schedule confirm only their explicit start', () => {
  const result = verify(docs());
  assert.equal(result.verification.status, 'verified');
  assert.equal(result.verification.independentSources, 2);
  assert.equal(result.row.startsAt, '2026-11-19T16:00:00.000Z');
  assert.equal(result.row.endsAt, undefined);
  assert.equal(result.row.saleEndsAt, undefined);
  assert.equal(result.row.scope, 'showcase');
  assert.match(result.verification.detail, /仅比对已有留档/);
});

test('conflicting dates preserve the pending item and explicit next verification path', () => {
  const values = docs();
  values[0] = document(schedule, 'manufacturer-schedule', scheduleBody.replace('NOV 19-20', 'NOV 18-19'));
  const result = verify(values);
  assert.equal(result.verification.status, 'pending');
  assert.equal(result.conflicts.length, 2);
  assert.match(result.verification.nextVerification, /冲突消除前/);
  assert.equal(result.row.startsAt, undefined);
});

test('an explicit official master schedule can verify its date scope without inventing sales-page facts', () => {
  const scheduleOnly = verify([docs()[0]]);
  assert.equal(scheduleOnly.verification.status, 'verified');
  assert.equal(scheduleOnly.verification.independentSources, 1);
  assert.equal(scheduleOnly.row.scope, 'showcase-date');
  assert.equal(scheduleOnly.row.startsAt, '2026-11-19T16:00:00.000Z');
  assert.equal(scheduleOnly.row.endsAt, undefined);
  assert.equal(scheduleOnly.row.saleEndsAt, undefined);
  assert.match(scheduleOnly.verification.detail, /不确认销售页正文/);
});

test('the overall expo opening hour cannot supply an individual manufacturer rotation hour', () => {
  const body='IAE 2956. The event lands in New Babbage on November 13, 16:00 UTC.\nMISC Day 7, November 19-20.\nManufacturers have individual showcase days; see the schedule for the confirmed calendar.';
  const result=verify([document(schedule,'manufacturer-schedule',body)]);
  assert.equal(result.verification.status,'verified');
  assert.equal(result.row.startsOnUtc,'2026-11-19');
  assert.equal(result.row.startsAt,undefined);
  assert.match(result.verification.detail,/精确每日轮换时刻仍单独核对/);
});

test('same article and localized mirrors are one source rather than fabricated cross-channel confirmation', () => {
  const first = document(misc, 'manufacturer-announcement', announcementBody);
  const mirror = document(misc.replace('/en/', '/fr/'), 'manufacturer-schedule', scheduleBody);
  const result = verify([first, mirror]);
  assert.equal(activitySourceKey(first.sourceUrl), activitySourceKey(mirror.sourceUrl));
  assert.equal(result.verification.status, 'pending');
  assert.equal(result.verification.sources.length, 1);
});

test('wrong edition, future evidence, changed bodies and mismatched IDs cannot resolve a pending candidate', () => {
  const valid = docs()[1];
  for (const invalid of [{ ...valid, edition: 'IAE2955' }, { ...valid, checkedAt: '2027-01-01T00:00:00Z' },
    { ...valid, body: valid.body + ' modified' }, { ...valid, articleId: '21448' },
    document(misc, 'manufacturer-announcement', announcementBody, { title: 'IAE 2955', body: announcementBody.replace('2956', '2955') })]) {
    const result = verify([invalid]);
    assert.equal(result.verification.status, 'pending');
    const invalidMaster = {...docs()[0], bodySha256:'0'.repeat(64)};
    assert.equal(verify([invalidMaster, invalid]).verification.status,'pending');
  }
  assert.equal(activitySourceKey('https://evil.example/en/comm-link/transmission/21402-IAE-2956-MISC'), null);
});

test('an authoritative question-and-answer article is verified as information without demanding fictitious deadlines', () => {
  const source = url('21448', 'Q-A-IAE-2956-New-Ships');
  const row = { id: '21448', title: 'Q&A: IAE 2956 New Ships', source };
  const body = 'IAE 2956 New Ships Q&A. Official answers cover the new vehicles and their intended roles. The technical information is distinct from exact purchase prices, store availability and account-specific checkout eligibility.';
  const documents = activityDocuments({ schema: 1, documents: [document(source, 'new-ships-qa', body)] }, now);
  const result = verifyActivityCandidate(row, { documents, now });
  assert.equal(result.verification.status, 'verified');
  assert.equal(result.row.scope, 'information');
  assert.equal(result.row.startsAt, undefined);
  assert.equal(result.row.endsAt, undefined);
});

test('exact CIG version evidence verifies a build but does not claim page publication or LIVE promotion', () => {
  const source = origin + '/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-ptu-patch-notes/123';
  const body = 'Star Citizen Alpha 5.0.0-PTU.13228337 is a test build. This announcement is official build evidence.';
  const row = { id: 'ptu', title: 'Star Citizen PTU Patch Notes', source };
  const version = { sourceUrl: source, checkedAt: at, author: 'Developer-CIG', channel: 'PTU', build: '5.0.0-PTU.13228337', body, bodySha256: hash(body), applied: false };
  const result = verifyActivityCandidate(row, { documents: [], versions: { entries: [version] }, now });
  assert.equal(result.verification.status, 'verified');
  assert.equal(result.row.pageApplied, false);
  assert.equal(result.row.build, version.build);
  assert.match(result.verification.detail, /版本页面实装另列待办/);
  assert.equal(verifyActivityCandidate(row, { documents: [], versions: { entries: [{ ...version, channel: 'LIVE' }] }, now }).verification.status, 'pending');
});

test('the events adapter reads the collector cache, retains manual bytes and reports resolved evidence without network claims', async t => {
  const directory = await mkdtemp(path.join(tmpdir(), 'dsa-activity-evidence-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'project'), state = path.join(directory, 'state');
  await mkdir(path.join(root, 'sources/official-news'), { recursive: true });
  await mkdir(state);
  const checkedAt = new Date().toISOString();
  const values = docs().map(row => ({ ...row, checkedAt }));
  const file = path.join(root, 'sources/official-news/page-1.json');
  const seed = JSON.stringify({ page: 1, stale: false, fetched_at: checkedAt, items: [{
    id: candidate.id, title: candidate.title, article: '/transmission/21402-IAE-2956-MISC', url: misc, published_at: null,
  }] });
  await writeFile(file, seed);
  await writeFile(path.join(state, 'activity-source-evidence.json'), JSON.stringify({ schema: 1, checkedAt, documents: values }));
  const result = await createAdapters({ projectRoot: root, stateDirectory: state }).events({ mode: 'apply', plan: {} });
  assert.equal(result.status, 'unchanged', JSON.stringify(result));
  assert.equal(result.metrics.awaitingEvidence, 0);
  assert.equal(result.metrics.independentDocuments, 2);
  assert.equal(result.online, false);
  assert.equal(result.verification[0].status, 'verified');
  assert.equal((await readFile(file, 'utf8')), seed);
});

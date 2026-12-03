import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const landing = 'https://robertsspaceindustries.com';
const endpoint = landing + '/pledge-store/api/upgrade/graphql';
const pricing = 'app { pricing { currencyCode exchangeRate exponent taxRate isTaxInclusive } }';
const usd = { currencyCode: 'USD', exchangeRate: 1, exponent: 2, taxRate: 0, isTaxInclusive: false };
const quoteFields = 'id title price upgradePrice available unlimitedStock availableStock limitedTimeOffer';
const numberId = (value) => /^[1-9]\d*$/.test(String(value));
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const captureDirectory = process.argv[2];
if (!captureDirectory) throw Error('Supply a staging directory for the capture and checkpoint');
const normalizeOnly = process.argv[3] === '--normalize-only';
const staged = path.resolve(captureDirectory);
fs.mkdirSync(staged, { recursive: true });
const catalogFile = path.join(staged, 'catalog.json');
const checkpointFile = path.join(staged, 'responses.ndjson');
const snapshotFile = path.join(staged, 'ccu-rsi-observations.json');
const stopFile = path.join(staged, 'stop.json');
const withTimestamp = () => new Date().toISOString();

async function request(operationName, selection) {
  const query = `query ${operationName} { ${pricing} ${selection} }`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ operationName, query }),
    signal: AbortSignal.timeout(20000),
    redirect: 'error',
  });
  if (!response.ok) {
    const delay = response.headers.get('retry-after');
    throw Error(`RSI HTTP ${response.status}${delay ? ` (Retry-After: ${delay})` : ''}`);
  }
  assert.match(response.headers.get('content-type') || '', /^application\/json/i, 'Expected JSON from the upgrade tool');
  const result = await response.json();
  assert(!result.errors?.length, JSON.stringify(result.errors));
  assert.deepEqual(result.data.app.pricing, usd);
  return { received_at: withTimestamp(), query, result };
}

function readBaseline() {
  const connection = new DatabaseSync(path.join(root, 'storage/library.sqlite'), { readOnly: true });
  try {
    const { value } = connection.prepare("SELECT value FROM ccu WHERE key='catalog'").get();
    return new Map(JSON.parse(value).ships.map((ship) => [String(ship.id), ship]));
  } finally {
    connection.close();
  }
}

function checkpointData() {
  if (!fs.existsSync(checkpointFile)) return [];
  return fs.readFileSync(checkpointFile, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
}

function aggregate(catalog, captures, baseline, completed) {
  const origins = new Set();
  const originsWithQuotes = new Set();
  const seen = new Set();
  const observed = [];
  const extraModels = new Map();
  const excluded = { unknownShip: 0, mismatchedName: 0, unclassifiedSku: 0, invalidAmount: 0 };
  const directory = new Map(catalog.result.data.ships.map((ship) => [String(ship.id), ship]));
  const officialNameMatches = (id) => {
    const normalized = (value) => value.trim().toLowerCase();
    return normalized(baseline.get(id).name) === normalized(directory.get(id).name);
  };
  for (const capture of captures) {
    for (const [field, list] of Object.entries(capture.result.data)) {
      if (field === 'app') continue;
      const from = field.slice('from'.length);
      assert(numberId(from) && Array.isArray(list.ships), 'Invalid returned origin list');
      origins.add(from);
      for (const { id, skus } of list.ships) {
        const to = String(id);
        for (const sku of skus) {
          if (!directory.has(from) || !directory.has(to)) {
            excluded.unknownShip++;
            continue;
          }
          if ([from, to].some((id) => baseline.has(id) && !officialNameMatches(id))) {
            excluded.mismatchedName++;
            continue;
          }
          const type = /\bwarbond\b/i.test(sku.title) ? 'WB' : sku.title === 'Standard Edition' ? 'CCU' : null;
          if (!type) {
            excluded.unclassifiedSku++;
            continue;
          }
          if (!numberId(sku.id) || typeof sku.available !== 'boolean' || !Number.isSafeInteger(sku.price) ||
            !Number.isSafeInteger(sku.upgradePrice) || sku.upgradePrice <= 0 || sku.price < sku.upgradePrice || from === to) {
            excluded.invalidAmount++;
            continue;
          }
          const key = [from, to, sku.id].join(':');
          assert(!seen.has(key), `Duplicate quote ${key}`);
          seen.add(key);
          originsWithQuotes.add(from);
          for (const id of [from, to]) {
            if (!baseline.has(id)) {
              const model = directory.get(id);
              assert(typeof model.name === 'string' && model.name.trim() && Number.isSafeInteger(model.msrp) && model.msrp > 0);
              extraModels.set(id, { id, name: model.name.trim(), msrp: model.msrp / 100 });
            }
          }
          observed.push({
            from, to, sku: String(sku.id), type, currency: 'USD', taxIncluded: false,
            price: sku.upgradePrice / 100, targetValue: sku.price / 100,
            fromValue: (sku.price - sku.upgradePrice) / 100,
            checked_at: capture.received_at, availableNow: sku.available,
            limitedTimeOffer: sku.limitedTimeOffer === true,
            stock: sku.unlimitedStock === true || !Number.isSafeInteger(sku.availableStock) ? null : sku.availableStock,
          });
        }
      }
    }
  }
  const listedOrigins = catalog.result.data.from.ships.map(({ id }) => String(id));
  const coverage = {
    started_at: catalog.received_at,
    finished_at: captures.at(-1)?.received_at ?? catalog.received_at,
    complete: completed && origins.size === listedOrigins.length,
    eligibleOrigins: listedOrigins.length,
    verifiedOrigins: origins.size,
    targetModels: new Set(observed.map(({ to }) => to)).size,
    verifiedPairs: new Set(observed.map(({ from, to }) => `${from}:${to}`)).size,
    originsWithoutQuotes: [...origins].filter((id) => !originsWithQuotes.has(id)),
    uncheckedOrigins: listedOrigins.filter((id) => !origins.has(id)),
    excluded,
  };
  const result = {
    checked_at: captures[0]?.received_at ?? catalog.received_at, currency: 'USD', coverage, offers: observed, models: [...extraModels.values()],
    catalog_sha256: sha256(fs.readFileSync(catalogFile)),
    evidence_sha256: fs.existsSync(checkpointFile) ? sha256(fs.readFileSync(checkpointFile)) : null,
  };
  fs.writeFileSync(snapshotFile + '.tmp', JSON.stringify(result) + '\n');
  fs.renameSync(snapshotFile + '.tmp', snapshotFile);
  return result;
}

if (fs.existsSync(stopFile) && !normalizeOnly) throw Error('Capture stopped previously. Review stop.json and the stated retry window before resuming.');
let catalog;
try {
  if (!fs.existsSync(catalogFile)) {
    assert(!normalizeOnly, 'No captured catalog to normalize');
    const robots = await fetch(landing + '/robots.txt', { signal: AbortSignal.timeout(12000), redirect: 'error' });
    assert.equal(robots.status, 200, 'Unable to verify the public endpoint’s robots policy');
    const policy = await robots.text();
    const rules = policy.split(/\r?\n/).map((line) => /^\s*Disallow:\s*(\S+)/i.exec(line)?.[1]).filter(Boolean);
    assert(!rules.some((rule) => {
      const escaped = rule.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replaceAll('*', '.*');
      return new RegExp('^' + escaped).test(new URL(endpoint).pathname);
    }), 'The robots policy disallows the upgrade endpoint');
    catalog = await request('CatalogCoverage', 'from { ships { id } } ships { id name msrp }');
    fs.writeFileSync(catalogFile, JSON.stringify(catalog) + '\n', { flag: 'wx' });
    await pause(1800);
  } else {
    catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
    if (!normalizeOnly) assert(Date.now() - Date.parse(catalog.received_at) < 12 * 60 * 60 * 1000, 'Start a fresh capture for the new sale window');
  }
  const baseline = readBaseline();
  const originIds = catalog.result.data.from.ships.map(({ id }) => String(id));
  assert(originIds.length && originIds.every(numberId) && new Set(originIds).size === originIds.length);
  const captures = checkpointData();
  const queried = new Set(captures.flatMap(({ result }) => Object.keys(result.data).filter((key) => key.startsWith('from')).map((key) => key.slice(4))));
  const remaining = originIds.filter((id) => !queried.has(id));
  if (normalizeOnly) {
    const snapshot = aggregate(catalog, captures, baseline, remaining.length === 0);
    console.log(JSON.stringify({ coverage: snapshot.coverage, ordinary: snapshot.offers.filter((x) => x.type === 'CCU').length, wb: snapshot.offers.filter((x) => x.type === 'WB').length }));
    process.exit(0);
  }
  console.log(`RSI guest origins: ${originIds.length}. Reusing ${queried.size} responses from this capture.`);
  for (let offset = 0; offset < remaining.length; offset += 2) {
    const group = remaining.slice(offset, offset + 2);
    const selection = group.map((id) => `from${id}: to(from:${id}) { ships { id skus { ${quoteFields} } } }`).join(' ');
    const capture = await request('CaptureUpgradeLists', selection);
    assert(group.every((id) => Array.isArray(capture.result.data[`from${id}`]?.ships)), 'Missing requested origin');
    fs.appendFileSync(checkpointFile, JSON.stringify(capture) + '\n');
    captures.push(capture);
    const covered = queried.size + offset + group.length;
    if (covered % 20 === 0 && covered < originIds.length) {
      const snapshot = aggregate(catalog, captures, baseline, false);
      console.log(`${covered}/${originIds.length} origins, ${snapshot.offers.length} quotes`);
    }
    if (offset + group.length < remaining.length) await pause(1800);
  }
  const snapshot = aggregate(catalog, captures, baseline, true);
  console.log(JSON.stringify({ coverage: snapshot.coverage, ordinary: snapshot.offers.filter((x) => x.type === 'CCU').length, wb: snapshot.offers.filter((x) => x.type === 'WB').length }));
} catch (error) {
  fs.writeFileSync(stopFile, JSON.stringify({ stopped_at: withTimestamp(), error: error.message }) + '\n');
  if (catalog && fs.existsSync(checkpointFile)) aggregate(catalog, checkpointData(), readBaseline(), false);
  throw error;
}

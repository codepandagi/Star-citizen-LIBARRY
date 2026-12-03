import fs from 'node:fs';
import path from 'node:path';

const ageLimit = 24 * 60 * 60 * 1000;
const endpoint = 'https://robertsspaceindustries.com/pledge-store/api/upgrade/graphql';
const validId = value => /^[1-9]\d*$/.test(String(value));
const at = value => typeof value === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(value) ? Date.parse(value) : NaN;
const rootOf = env => typeof env.DSA_WIKI_STATE_DIR === 'string' && path.isAbsolute(env.DSA_WIKI_STATE_DIR) ? env.DSA_WIKI_STATE_DIR : null;
export function runtimeUpgradeFile(env = process.env) { const root = rootOf(env); return root ? path.join(root, 'ccu', 'ccu-rsi-observations.json') : null; }
export function runtimeUpgradeVersion(env = process.env) {
  const file = runtimeUpgradeFile(env);
  if (!file) return 'disabled';
  try { const stat = fs.lstatSync(file); return stat.isFile() && !stat.isSymbolicLink() && stat.size <= 8 * 1024 * 1024 ? `${file}:${stat.ino}:${stat.ctimeMs}:${stat.mtimeMs}:${stat.size}` : `${file}:invalid`; }
  catch { return `${file}:missing`; }
}

function origins(snapshot, now, strict) {
  const result = new Map();
  if (snapshot?.currency !== 'USD' || !Array.isArray(snapshot.offers) || strict && snapshot.endpoint !== endpoint) return result;
  for (const [from, checked] of Object.entries(snapshot.coverage?.originsCheckedAt || {})) {
    const time = at(checked);
    if (validId(from) && time <= now && now - time < ageLimit) result.set(from, { checked, time, offers: [] });
  }
  for (const from of snapshot.coverage?.originsWithoutQuotes || []) {
    const checked = snapshot.coverage?.originsCheckedAt?.[String(from)] || snapshot.checked_at, time = at(checked);
    if (!result.has(String(from)) && validId(from) && time <= now && now - time < ageLimit) result.set(String(from), { checked, time, offers: [] });
  }
  for (const offer of snapshot.offers) {
    const checked = offer.checked_at || snapshot.checked_at, time = at(checked), from = String(offer.from);
    if (!validId(from) || !validId(offer.to) || from === String(offer.to) || !validId(offer.sku) || !['WB', 'CCU'].includes(offer.type) ||
        !Number.isFinite(offer.price) || offer.price <= 0 || Math.abs(offer.price * 100 - Math.round(offer.price * 100)) > 0.00001 ||
        typeof offer.availableNow !== 'boolean' || typeof offer.limitedTimeOffer !== 'boolean' ||
        !(time <= now && now - time < ageLimit) || strict && (offer.currency !== 'USD' || offer.taxIncluded !== false || offer.eligibilityConfirmed !== false ||
          at(snapshot.coverage?.originsCheckedAt?.[from]) !== time)) {
      if (strict) return new Map();
      continue;
    }
    const previous = result.get(from);
    if (!previous || time > previous.time) result.set(from, { checked, time, offers: [offer] });
    else if (time === previous.time) previous.offers.push(offer);
  }
  if (strict && [...result].some(([from, row]) => !row.offers.length && !snapshot.coverage?.originsWithoutQuotes?.map(String).includes(from))) return new Map();
  return result;
}

/** Merge one whole checked origin at a time. A newer manual/source record always wins. */
export function mergeRuntimeUpgradeObservations(fallback, runtime, now = Date.now()) {
  const runtimeOrigins = origins(runtime, now, true);
  if (!runtimeOrigins.size) return fallback;
  const selected = origins(fallback, now, false), selectedSource = Object.fromEntries([...selected.keys()].map(from => [from, 'project']));
  for (const [from, row] of runtimeOrigins) {
    if (!selected.has(from) || row.time > selected.get(from).time) { selected.set(from, row); selectedSource[from] = 'runtime'; }
  }
  const checked = [...selected.values()].map(row => row.checked).sort();
  const offers = [...selected.values()].flatMap(row => row.offers);
  const models = new Map((fallback?.models || []).map(model => [String(model.id), model]));
  for (const model of runtime.models || []) {
    const prior = models.get(String(model.id));
    models.set(String(model.id), prior ? at(fallback?.checked_at) > at(runtime.checked_at) ? { ...model, ...prior } : { ...prior, ...model, ...(prior.zh ? { zh: prior.zh } : {}) } : model);
  }
  const eligible = new Set([...(runtime.coverage?.uncheckedOrigins || []).map(String), ...runtimeOrigins.keys(), ...(fallback?.coverage?.uncheckedOrigins || []).map(String), ...selected.keys()]);
  const unchecked = [...eligible].filter(from => !selected.has(from));
  return { ...runtime, checked_at: checked[0], offers, models: [...models.values()],
    coverage: { ...runtime.coverage, started_at: checked[0], finished_at: checked.at(-1), complete: unchecked.length === 0, eligibleOrigins: eligible.size, verifiedOrigins: selected.size,
      verifiedOriginIds: [...selected.keys()], originsCheckedAt: Object.fromEntries([...selected].map(([from, row]) => [from, row.checked])),
      selectedSource, uncheckedOrigins: unchecked, originsWithoutQuotes: [...selected].filter(([, row]) => !row.offers.length).map(([from]) => from),
      verifiedPairs: new Set(offers.map(offer => offer.from + ':' + offer.to)).size, targetModels: new Set(offers.map(offer => String(offer.to))).size } };
}

export function readRuntimeUpgradeObservations(fallback, { env = process.env, now = Date.now() } = {}) {
  const file = runtimeUpgradeFile(env);
  if (!file) return fallback;
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 8 * 1024 * 1024) return fallback;
    const runtime = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    return mergeRuntimeUpgradeObservations(fallback, runtime, now);
  } catch { return fallback; }
}

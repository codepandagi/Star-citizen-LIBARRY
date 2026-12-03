import fs from 'node:fs';
import path from 'node:path';

const sourceUrl = 'https://robertsspaceindustries.com/en/pledge/ships';
const endpoint = 'https://robertsspaceindustries.com/graphql';
const maximumBytes = 8 * 1024 * 1024;
const cachedFiles = new Map();
const snapshots = new WeakMap();
const beijingDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});
const normalizedName = name => typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').toLowerCase() : '';
const sameName = (left, right) => Boolean(normalizedName(left)) && normalizedName(left) === normalizedName(right);
const validTimestamp = value => typeof value === 'string' && /T.*(?:Z|[+-]\d\d:\d\d)$/.test(value) && Number.isFinite(Date.parse(value));
const validPrice = value => Number.isSafeInteger(value) && value > 0;
const states = new Set(['flight-ready', 'in-concept', 'in-production']);

function officialAsset(value, allowRelative = false) {
  try {
    if (typeof value !== 'string' || !value.trim() ||
        !(value.startsWith('https://') || allowRelative && value.startsWith('/'))) return null;
    const url = new URL(value, 'https://robertsspaceindustries.com');
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      ['robertsspaceindustries.com', 'media.robertsspaceindustries.com', 'cdn.robertsspaceindustries.com']
        .includes(url.hostname) ? url.href : null;
  } catch { return null; }
}

export function validateOfficialShipObservations(data, now = Date.now()) {
  if (!data || data.source_url !== sourceUrl || data.endpoint !== endpoint ||
      (data.query_name !== undefined && data.query_name !== 'GetShipList') ||
      (data.currency !== undefined && data.currency !== 'USD') ||
      !validTimestamp(data.checked_at) || Date.parse(data.checked_at) > now ||
      !Array.isArray(data.ships) || !data.ships.length || data.ships.length > 1000) return null;
  const ids = new Set();
  for (const ship of data.ships) {
    const id = String(ship?.id);
    if (!/^\d{1,8}$/.test(id) || ids.has(id) || !normalizedName(ship.name) ||
        ship.name.length > 200 ||
        !(ship.msrp === null || Number.isSafeInteger(ship.msrp) && ship.msrp >= 0) ||
        typeof ship.purchasable !== 'boolean' ||
        !(ship.productionStatus === null || typeof ship.productionStatus === 'string')) return null;
    ids.add(id);
  }
  return data;
}

function readSnapshot(file) {
  try {
    const info = fs.statSync(file, { bigint: true });
    if (!info.isFile() || info.size > BigInt(maximumBytes)) return null;
    const key = `${info.ino}:${info.birthtimeNs}:${info.mtimeNs}:${info.ctimeNs}:${info.size}`;
    if (cachedFiles.get(file)?.key !== key) {
      const data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
      cachedFiles.set(file, { key, data });
    }
    return cachedFiles.get(file).data;
  } catch (error) {
    if (['ENOENT', 'EACCES', 'EPERM', 'EISDIR'].includes(error.code) || error instanceof SyntaxError) return null;
    throw error;
  }
}

export function readOfficialShipObservations(root, {
  now = Date.now(), stateDirectory = process.env.DSA_WIKI_STATE_DIR,
  dataRoot = process.env.DSA_OFFICIAL_DATA_ROOT,
} = {}) {
  const files = [path.join(root, 'sources/official-ships-observations.json')];
  if (dataRoot && path.resolve(dataRoot) !== path.resolve(root)) {
    files.push(path.join(dataRoot, 'sources/official-ships-observations.json'));
  }
  if (stateDirectory) files.push(path.join(stateDirectory, 'official-ships.json'));
  return files.map(readSnapshot).map(data => validateOfficialShipObservations(data, now)).filter(Boolean)
    .sort((a, b) => Date.parse(b.checked_at) - Date.parse(a.checked_at))[0] ?? null;
}

function shipIndex(snapshot) {
  if (!snapshot) return new Map();
  if (!snapshots.has(snapshot)) snapshots.set(snapshot, new Map(snapshot.ships.map(ship => [String(ship.id), ship])));
  return snapshots.get(snapshot);
}

function afterSnapshot(snapshot, previous) {
  if (!previous) return true;
  if (/^\d{4}-\d{2}-\d{2}$/.test(previous)) {
    return beijingDay.format(new Date(snapshot.checked_at)) > previous;
  }
  const time = Date.parse(previous);
  return !Number.isFinite(time) || Date.parse(snapshot.checked_at) >= time;
}

function acceptedPrice(record, ship, snapshot) {
  if (!validPrice(ship.msrp) || !afterSnapshot(snapshot, record.msrp_checked_at)) return false;
  const notice = record.price_change;
  if (!notice || ship.msrp !== Math.round(notice.announced_msrp * 100)) return true;
  const day = /^\d{4}-\d{2}-\d{2}$/.test(notice.event_start_date) &&
    Date.parse(notice.event_start_date + 'T00:00:00+08:00');
  return Number.isFinite(day) && Date.parse(snapshot.checked_at) >= day;
}

function saleSnapshot(ship, snapshot) {
  return {
    purchasable: ship.purchasable,
    date: beijingDay.format(new Date(snapshot.checked_at)), checked_at: snapshot.checked_at,
    source: 'RSI 官网公开飞船目录', source_url: sourceUrl, verified: true,
    current_status: ship.purchasable ? '目录可购买' : '目录未开放购买',
  };
}

export function applyOfficialShipRecord(record, snapshot) {
  if (!snapshot || record?.wikelo_variant || record?.pyam_variant) return record;
  const official = shipIndex(snapshot).get(String(record.official_id));
  if (!official || !sameName(record.name, official.name)) return record;
  const result = { ...record };
  if (acceptedPrice(record, official, snapshot)) {
    result.rsi_msrp = official.msrp;
    result.msrp_checked_at = snapshot.checked_at;
    if (record.price_change && official.msrp === Math.round(record.price_change.announced_msrp * 100)) {
      result.price_change = null;
    }
  }
  const previousSale = record.sale_snapshot;
  if (afterSnapshot(snapshot, previousSale?.checked_at ?? previousSale?.date)) {
    result.sale_snapshot = { ...previousSale, ...saleSnapshot(official, snapshot) };
    result.purchasable = official.purchasable;
    if (official.purchasable === false && previousSale?.purchasable === true) {
      const previousDate = previousSale.date;
      if (/^\d{4}-\d{2}-\d{2}$/.test(previousDate ?? '') &&
          (!record.last_purchasable_record_at || previousDate > record.last_purchasable_record_at)) {
        result.last_purchasable_record_at = previousDate;
      }
    }
  }
  const statusChecks = [record.official_matrix?.production_status_checked_at,
    record.game_content_checked_at, record.official_checked_at].filter(Boolean);
  if (states.has(official.productionStatus) && statusChecks.every(value => afterSnapshot(snapshot, value))) {
    result.status = official.productionStatus;
    result.official_matrix = {
      ...record.official_matrix, production_status: official.productionStatus,
      production_status_source: sourceUrl, production_status_checked_at: snapshot.checked_at,
    };
  }
  if (afterSnapshot(snapshot, record.official_checked_at)) result.official_checked_at = snapshot.checked_at;
  return result;
}

function officialRecord(ship, snapshot) {
  const id = String(ship.id);
  const slug = ship.name.trim().toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'ship';
  const page = officialAsset(ship.url, true) ?? sourceUrl;
  const images = Array.isArray(ship.imageComposer) ? ship.imageComposer : [];
  const thumbnail = images.map(image => officialAsset(image.url, true)).find(Boolean) ?? null;
  const manufacturer = typeof ship.manufacturer?.name === 'string' ? ship.manufacturer.name : null;
  const status = states.has(ship.productionStatus) ? ship.productionStatus : null;
  const record = {
    record_id: 'rsi-' + id, official_id: id, permalink: `${slug}-rsi-${id}`,
    name: ship.name.trim(), zh: ship.name.trim(), manufacturer,
    type: typeof ship.type === 'string' ? ship.type : null,
    role: typeof ship.focus === 'string' ? ship.focus : null, status,
    rsi_msrp: validPrice(ship.msrp) ? ship.msrp : null,
    msrp_checked_at: validPrice(ship.msrp) ? snapshot.checked_at : null,
    official_checked_at: snapshot.checked_at,
    purchasable: ship.purchasable, sale_snapshot: saleSnapshot(ship, snapshot),
    thumbnail, image_source: thumbnail ? 'RSI 官网公开飞船目录' : null,
    rsi_url: page, source: 'RSI 官网公开飞船目录', source_url: sourceUrl,
    dataset_date: beijingDay.format(new Date(snapshot.checked_at)),
    has_wiki: false, has_store: false, offers: [], ship_edition: 'standard',
    crew_min: null, crew_max: null, cargo: null, mass: null, length: null, beam: null, height: null,
    shield_hp: null, scm_speed: null, pilot_dps: null, game_version: null,
    desc: '已收录官网公开型号、开发状态和船体标价。游戏内参数与购买地点待核实。',
    official_matrix: {
      id, name: ship.name.trim(), manufacturer, focus: typeof ship.focus === 'string' ? ship.focus : null,
      production_status: status, production_status_source: sourceUrl, production_status_checked_at: snapshot.checked_at,
      dimension: { length: null, width: null, height: null }, crew: { min: null, max: null },
      cargo: null, size: null, modified_at: ship.lastUpdate ?? null, checked_at: snapshot.checked_at, source_url: sourceUrl,
    },
    raw: { official_id: id, source_url: sourceUrl },
  };
  return record;
}

export function officialShipAdditions(existing, snapshot) {
  if (!snapshot) return [];
  const ids = new Set(existing.map(record => String(record.official_id)));
  return snapshot.ships.filter(ship => !ids.has(String(ship.id))).map(ship => officialRecord(ship, snapshot));
}

export function readOfficialShipNotes(root, {
  now = Date.now(), stateDirectory = process.env.DSA_WIKI_STATE_DIR,
  dataRoot = process.env.DSA_OFFICIAL_DATA_ROOT,
} = {}) {
  const localFile = path.join(root, 'sources/official-ship-notes.json');
  const files = [];
  if (dataRoot && path.resolve(dataRoot) !== path.resolve(root)) {
    files.push(path.join(dataRoot, 'sources/official-ship-notes.json'));
  }
  files.push(localFile);
  if (stateDirectory) files.push(path.join(stateDirectory, 'official-ship-notes.json'));
  const ships = {};
  const localNames = new Map();
  const entries = files.flatMap(file => {
    const data = readSnapshot(file);
    if (!data?.ships || typeof data.ships !== 'object' || Array.isArray(data.ships)) return [];
    return Object.entries(data.ships).map(([id,note]) => ({id,note,local:file === localFile}));
  }).sort((a,b) => Date.parse(a.note?.checked_at) - Date.parse(b.note?.checked_at));
  for (const {id, note, local} of entries) {
    if (!/^\d{1,8}$/.test(id) || !normalizedName(note?.name) ||
        !officialAsset(note.source_url) || !validTimestamp(note.checked_at) || Date.parse(note.checked_at) > now) continue;
    const content = { name: note.name, source_url: note.source_url, checked_at: note.checked_at };
    for (const key of ['zh', 'description_zh', 'description_en']) {
      if (typeof note[key] === 'string' && note[key].trim()) content[key] = note[key].trim();
    }
    content.aliases = (Array.isArray(note.aliases) ? note.aliases : [])
      .filter(alias => typeof alias === 'string' && alias.trim() && alias.length <= 200)
      .slice(0,50).map(alias => alias.trim());
    if (local && (content.zh || content.aliases.length)) {
      localNames.set(id,{name:note.name,zh:content.zh,aliases:content.aliases});
    }
    content.sale_events = (Array.isArray(note.sale_events) ? note.sale_events : []).filter(event =>
      typeof event?.title === 'string' && event.title.trim() &&
      validTimestamp(event.starts_at) && officialAsset(event.source_url) &&
      validTimestamp(event.checked_at) && Date.parse(event.checked_at) <= now &&
      (!event.model_ids || Array.isArray(event.model_ids) && event.model_ids.length > 0 &&
        event.model_ids.every(model => /^\d{1,8}$/.test(String(model))) && event.model_ids.map(String).includes(id))
    ).map(event => ({
      title: event.title.trim(), title_en: typeof event.title_en === 'string' ? event.title_en.trim() : null,
      note: typeof event.note === 'string' ? event.note.trim() : null,
      note_en: typeof event.note_en === 'string' ? event.note_en.trim() : null,
      starts_at: event.starts_at, source_url: event.source_url, checked_at: event.checked_at,
      model_ids: event.model_ids?.map(String) ?? [id],
    }));
    const validEvents = Array.isArray(note.sale_events) && note.sale_events.length === content.sale_events.length;
    const replaceEvents = validEvents || !ships[id] && content.sale_events.length > 0;
    if (ships[id] && !sameName(ships[id].name, content.name)) continue;
    if (content.description_zh || content.description_en || content.zh || content.aliases.length || replaceEvents) {
      const previous = ships[id];
      ships[id] = { ...previous, ...content,
        aliases: [...new Set([...(previous?.aliases ?? []), ...content.aliases])],
        sale_events: replaceEvents ? content.sale_events : previous?.sale_events ?? [],
      };
    }
  }
  for (const [id, local] of localNames) {
    if (!ships[id] || !sameName(ships[id].name, local.name)) continue;
    if (local.zh) ships[id].zh = local.zh;
    ships[id].aliases = [...new Set([...(ships[id].aliases ?? []), ...local.aliases])];
  }
  return { ships };
}

export function mergeOfficialShipNotes(record, notes) {
  const id = String(record?.official_id ?? record?.id);
  const note = notes?.ships?.[id];
  if (!note || !sameName(record.name, note.name) ||
      !afterSnapshot(note, record.official_content?.checked_at)) return record;
  const { name, zh, aliases, ...official_content } = note;
  const result = { ...record, official_content };
  if (aliases?.length) result.aliases = [...new Set([...(record.aliases ?? []), ...aliases])];
  // Newly discovered official-only entries can acquire a reviewed local name;
  // existing translations and their authored descriptions remain untouched.
  if (zh && record.permalink?.endsWith(`-rsi-${id}`) && sameName(record.zh, record.name)) result.zh = zh;
  return result;
}

export function applyOfficialPlanningCatalog(catalog, snapshot, notes = null) {
  if (!snapshot) return catalog;
  const known = new Set(catalog.ships.map(ship => String(ship.id)));
  const additions = snapshot.ships.filter(ship => !known.has(String(ship.id))).map(ship => {
    const record = officialRecord(ship, snapshot);
    return {
      id: String(ship.id), name: record.name, zh: record.zh, manufacturer: record.manufacturer,
      permalink: record.permalink, thumbnail: record.thumbnail, msrp: validPrice(ship.msrp) ? ship.msrp / 100 : null,
      status: record.status, msrp_checked_at: record.msrp_checked_at, official_checked_at: snapshot.checked_at,
    };
  });
  const ships = [...catalog.ships, ...additions].map(ship => {
    const official = shipIndex(snapshot).get(String(ship.id));
    if (!official || !sameName(ship.name, official.name)) return ship;
    const result = { ...ship };
    const directory = officialRecord(official,snapshot);
    for (const key of ['permalink','thumbnail','manufacturer','rsi_url']) {
      if (!result[key]) result[key] = directory[key];
    }
    if (acceptedPrice(ship, official, snapshot)) {
      result.msrp = official.msrp / 100;
      result.msrp_checked_at = snapshot.checked_at;
      if (ship.price_change && official.msrp === Math.round(ship.price_change.announced_msrp * 100)) result.price_change = null;
    }
    if (states.has(official.productionStatus) && afterSnapshot(snapshot, ship.official_checked_at)) {
      result.status = official.productionStatus;
    }
    if (afterSnapshot(snapshot, ship.official_checked_at)) result.official_checked_at = snapshot.checked_at;
    const prior = ship.sale_metadata;
    if (afterSnapshot(snapshot, prior?.purchasable_checked_at)) {
      result.sale_metadata = { ...prior, purchasable: official.purchasable,
        purchasable_checked_at: snapshot.checked_at, purchasable_source_url: sourceUrl };
    }
    return result;
  });
  return { ...catalog, ships: notes ? ships.map(ship => mergeOfficialShipNotes(ship, notes)) : ships };
}

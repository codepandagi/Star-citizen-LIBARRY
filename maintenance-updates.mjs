import { lstat, readFile } from 'node:fs/promises';
import path from 'node:path';

const maximum = 8 * 1024 * 1024;
const formatDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});
const categories = new Set(['officialCatalog', 'officialEvents', 'officialNews', 'officialVersions', 'maintenance']);
const text = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;
const dateValue = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const basic = row => row && dateValue(row.date) && text(row.title) &&
  Array.isArray(row.changes) && row.changes.length > 0 && row.changes.every(text);
const timestamp = row => Date.parse(row.published_at || `${row.date}T00:00:00+08:00`);
const identity = row => row.id || `${row.date}\n${row.title}`;

function source(row) {
  try {
    const url = new URL(row?.url);
    if (url.protocol !== 'https:' || url.hostname !== 'robertsspaceindustries.com' || url.port ||
        url.username || url.password || url.search || url.hash || !text(row.name)) return null;
    return { name: row.name, url: url.href };
  } catch { return null; }
}

function automated(row, now) {
  if (!basic(row) || row.origin !== 'dsa-ops' || !/^ops-[a-f0-9]{24}$/.test(row.id || '') ||
      !categories.has(row.category) || !/^[a-f0-9]{64}$/.test(row.fingerprint || '') ||
      typeof row.published_at !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(row.published_at) ||
      !Number.isFinite(Date.parse(row.published_at)) || Date.parse(row.published_at) > now ||
      row.date !== formatDay.format(new Date(row.published_at)) || !text(row.title_en) ||
      !Array.isArray(row.changes_en) || row.changes_en.length !== row.changes.length || !row.changes_en.every(text)) return null;
  // Runtime files are never reflected wholesale: only the public update schema is exposed.
  return { id: row.id, origin: row.origin, category: row.category, fingerprint: row.fingerprint,
    published_at: row.published_at, date: row.date, title: row.title, title_en: row.title_en,
    changes: row.changes, changes_en: row.changes_en,
    ...(Array.isArray(row.sources) ? { sources: row.sources.map(source).filter(Boolean) } : {}),
    ...(Array.isArray(row.sources_en) ? { sources_en: row.sources_en.map(source).filter(Boolean) } : {}) };
}

async function entries(file) {
  const stat = await lstat(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maximum) throw new Error('invalid-update-file');
  const value = JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
  if (!Array.isArray(value)) throw new Error('invalid-update-file');
  return value;
}

export function mergeMaintenanceUpdates(seed, runtime, { now = Date.now() } = {}) {
  const manual = (Array.isArray(seed) ? seed : []).filter(basic);
  const keys = new Set(manual.map(identity));
  const published = [];
  for (const raw of Array.isArray(runtime) ? runtime : []) {
    const row = automated(raw, +now);
    if (!row || keys.has(identity(row))) continue;
    keys.add(identity(row));
    published.push(row);
  }
  // Seed entries win identity conflicts; neither manual history nor older automatic rows are dropped.
  return [...manual, ...published].sort((a, b) => timestamp(b) - timestamp(a));
}

export async function readMaintenanceUpdates({ root, stateDirectory = process.env.DSA_WIKI_STATE_DIR, now = Date.now() }) {
  let seed = [], runtime = [];
  try { seed = await entries(path.join(root, 'public', 'maintenance-log.json')); } catch { /* Keep the runtime archive available. */ }
  if (typeof stateDirectory === 'string' && path.isAbsolute(stateDirectory)) {
    try { runtime = await entries(path.join(stateDirectory, 'maintenance-log.json')); } catch { /* Retain the manual seed on missing or invalid runtime data. */ }
  }
  return mergeMaintenanceUpdates(seed, runtime, { now });
}

import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { officialMediaKey } from './official-media-discovery.mjs';
import { wikiEventCadence } from './wiki-event-cadence.mjs';

const maximumCatalog = 8 * 1024 * 1024;
const mediaPath = /^\/hero-media\/(rsi-\d{1,12}(?:-(?:1280|1920|[a-f0-9]{12}))?\.(?:mp4|webm|jpg|jpeg|png|webp))$/;
const pools = ['explore', 'fleet'];
const checkedFiles = new Map();
const beijingDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
const calendarDay = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const instant = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(instant) && new Date(instant).toISOString().slice(0, 10) === value;
};

// State is shared by release versions; the release package itself stays immutable.
export function siteStateDir(root, { stateDirectory = process.env.DSA_WIKI_STATE_DIR } = {}) {
  if (!path.isAbsolute(root || '')) return null;
  const fallback = path.join(path.resolve(root), 'site-state');
  if (stateDirectory === undefined || stateDirectory === '') return fallback;
  if (!path.isAbsolute(stateDirectory)) return null;
  const base = path.resolve(stateDirectory), relative = path.relative(path.resolve(root), base);
  if (base !== fallback && (!relative || (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative)))) return null;
  return base;
}
export function heroMediaDirectory(options = {}) {
  const base = siteStateDir(options.root, options);
  return base ? path.join(base, 'hero-media') : null;
}

function regular(file, maximum) {
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0 || stat.size > maximum) throw Error('invalid-hero-file');
  return stat;
}
function directory(file) {
  const stat = fs.lstatSync(file);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error('invalid-hero-directory');
}
function source(value, media = false) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port &&
      (media ? ['media.robertsspaceindustries.com', 'robertsspaceindustries.com'] : ['robertsspaceindustries.com']).includes(url.hostname)
      ? url.href : null;
  } catch { return null; }
}
export function heroAssetMetadata(pathname, row) {
  const match = mediaPath.exec(pathname);
  if (!match || row?.file !== match[1] || !/^[a-f0-9]{64}$/.test(row.sha256 || '') || !source(row.source_url, true)) return null;
  const type = /\.(?:mp4|webm)$/.test(pathname) ? 'video' : 'image';
  if (row.type !== type || !Number.isSafeInteger(row.bytes) || row.bytes <= 0 || row.bytes > (type === 'video' ? 75_000_000 : 15_000_000)) return null;
  return { source_url: row.source_url, type };
}
export function verifyHeroAssetBuffer(pathname, row, data) {
  if (!heroAssetMetadata(pathname, row) || !Buffer.isBuffer(data) || data.length !== row.bytes ||
      createHash('sha256').update(data).digest('hex') !== row.sha256) return false;
  return pathname.endsWith('.mp4') ? data.toString('ascii', 4, 8) === 'ftyp'
    : pathname.endsWith('.webm') ? data.subarray(0, 4).toString('hex') === '1a45dfa3'
    : /\.jpe?g$/.test(pathname) ? data.subarray(0, 3).toString('hex') === 'ffd8ff'
    : pathname.endsWith('.png') ? data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
    : data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP';
}
function checkedAsset(base, pathname, row) {
  const asset = heroAssetMetadata(pathname, row);
  if (!asset) return null;
  const type = asset.type;
  const match = mediaPath.exec(pathname);
  const file = path.join(base, 'files', match[1]);
  try {
    const stat = regular(file, type === 'video' ? 75_000_000 : 15_000_000);
    if (stat.size !== row.bytes) return null;
    const stamp = `${stat.dev}:${stat.ino}:${stat.size}:${stat.mtimeMs}:${stat.ctimeMs}:${row.sha256}`;
    if (checkedFiles.get(file) !== stamp) {
      if (!verifyHeroAssetBuffer(pathname, row, fs.readFileSync(file))) return null;
      checkedFiles.set(file, stamp);
    }
    return { file, asset: { source_url: row.source_url, type } };
  } catch { return null; }
}
export function verifiedHeroVideo(row, assets, { now = Date.now() } = {}) {
  if (!row || typeof row.id !== 'string' || !/^rsi-\d{1,12}(?:-[a-f0-9]{12})?$/.test(row.id) ||
      row.disabled === true || row.enabled === false || row.playable === false || row.verified !== true || row.verification?.status !== 'verified' ||
      (row.event_ends_on !== undefined && !calendarDay(row.event_ends_on)) ||
      row.type !== 'video' || typeof row.name !== 'string' || !row.name.trim() || row.name.length > 2000 ||
      assets[row.src]?.asset?.type !== 'video' || assets[row.poster]?.asset?.type !== 'image' ||
      source(row.source_url, true) !== assets[row.src].asset.source_url || !source(row.source_page)) return null;
  if (row.poster_source && source(row.poster_source, true) !== assets[row.poster].asset.source_url) return null;
  const clean = { id: row.id, type: 'video', name: row.name, src: row.src, poster: row.poster,
    source_url: row.source_url, source_page: row.source_page, poster_source: assets[row.poster].asset.source_url,
    credit: 'RSI / Cloud Imperium Games', homepage_current: row.homepage_current !== false,
    verified: true, verification: { status: 'verified' } };
  if (typeof row.verification.checked_at === 'string' && Number.isFinite(Date.parse(row.verification.checked_at))) clean.verification.checked_at = row.verification.checked_at;
  if (typeof row.event_current === 'boolean') clean.event_current = row.event_current;
  if (calendarDay(row.event_ends_on)) {
    clean.event_ends_on = row.event_ends_on;
    // This is a display-time expiry of the confirmed event window, never a publication date or a catalog rewrite.
    if (clean.event_current === true && beijingDay.format(new Date(+now)) > row.event_ends_on) clean.event_current = false;
  }
  for (const key of ['first_seen_at', 'observed_at']) if (typeof row[key] === 'string' && Number.isFinite(Date.parse(row[key]))) clean[key] = row[key];
  if (Array.isArray(row.provenance)) clean.provenance = row.provenance.slice(0, 32).flatMap(reference => {
    if (!source(reference?.source_page) || !source(reference?.document_url)) return [];
    const item = { source_page: reference.source_page, document_url: reference.document_url };
    for (const key of ['checked_at', 'method', 'path', 'name']) if (typeof reference[key] === 'string' && reference[key].length <= 2000) item[key] = reference[key];
    if (reference.discovery && typeof reference.discovery === 'object') item.discovery = Object.fromEntries(
      ['event_label', 'event_belt_label', 'event_target_path'].filter(key => typeof reference.discovery[key] === 'string' && reference.discovery[key].length <= 2000)
        .map(key => [key, reference.discovery[key]]));
    return [item];
  });
  for (const key of ['name_en', 'description', 'zh', 'category']) if (typeof row[key] === 'string' && row[key].length <= 4000) clean[key] = row[key];
  if (typeof row.source_updated === 'string' && Number.isFinite(Date.parse(row.source_updated.replace(' ', 'T')))) clean.source_updated = row.source_updated;
  for (const key of ['width', 'height', 'duration']) if (Number.isFinite(row[key]) && row[key] > 0 && row[key] <= 100000) clean[key] = row[key];
  const variants = (Array.isArray(row.variants) ? row.variants : []).filter(variant => assets[variant?.src]?.asset?.type === 'video' &&
    Number.isFinite(variant.width) && variant.width > 0 && Number.isFinite(variant.height) && variant.height > 0)
    .slice(0, 8).map(variant => ({src: variant.src, width: variant.width, height: variant.height,
      type: variant.src.endsWith('.webm') ? 'video/webm' : 'video/mp4'}));
  if (variants.length) clean.variants = variants;
  return clean;
}

export function readRuntimeHeroCatalog(root, options = {}) {
  const empty = { videos: { explore: [], fleet: [] }, assets: {}, files: {} };
  const base = heroMediaDirectory({ root, ...options });
  if (!base) return empty;
  try {
    directory(path.dirname(base)); directory(base); directory(path.join(base, 'files'));
    const manifest = path.join(base, 'catalog.json');
    regular(manifest, maximumCatalog);
    const value = JSON.parse(fs.readFileSync(manifest, 'utf8').replace(/^\uFEFF/, ''));
    const now = Number(options.now ?? Date.now());
    if (!Number.isFinite(now) || value.schema !== 1 || !value.videos || !value.assets || typeof value.checked_at !== 'string' ||
        !Number.isFinite(Date.parse(value.checked_at)) || Date.parse(value.checked_at) > now + 60000 ||
        Object.keys(value.assets).length > 1000) return empty;
    const verified = {};
    for (const [pathname, row] of Object.entries(value.assets)) {
      const asset = checkedAsset(base, pathname, row);
      if (asset) verified[pathname] = asset;
    }
    const output = { checked_at: value.checked_at, videos: {}, assets: {}, files: {} };
    for (const pool of pools) {
      const seen = new Set();
      output.videos[pool] = (Array.isArray(value.videos[pool]) ? value.videos[pool] : []).slice(0, 500)
        .map(row => verifiedHeroVideo(row, verified, {now})).filter(row => row && !seen.has(row.id) && seen.add(row.id));
      for (const row of output.videos[pool]) for (const pathname of [row.src, row.poster, ...(row.variants || []).map(variant => variant.src)]) {
        output.assets[pathname] = verified[pathname].asset;
        output.files[pathname] = verified[pathname].file;
      }
    }
    return output;
  } catch { return empty; }
}

export const heroVideoKey = row => officialMediaKey(row.source_url) || row.src || row.id;

export function mergeHeroCatalog(seed, runtime) {
  const merged = { ...seed, videos: { ...seed.videos }, assets: { ...seed.assets } };
  const permitted = row => [row.src, row.poster, ...(row.variants || []).map(variant => variant.src)]
    .every(pathname => !seed.assets?.[pathname] || (seed.assets[pathname].source_url === runtime.assets[pathname]?.source_url && seed.assets[pathname].type === runtime.assets[pathname]?.type));
  const referenced = new Set();
  for (const pool of pools) {
    const previous = Array.isArray(seed.videos?.[pool]) ? seed.videos[pool] : [];
    const ids = new Set(previous.map(row => row.id)), keys = new Set(previous.map(heroVideoKey));
    const additions = (runtime.videos?.[pool] || []).filter(row => permitted(row) && !ids.has(row.id) && !keys.has(heroVideoKey(row)));
    merged.videos[pool] = [...additions, ...previous];
    for (const row of additions) for (const pathname of [row.src, row.poster, ...(row.variants || []).map(variant => variant.src)]) referenced.add(pathname);
  }
  for (const pathname of referenced) if (!seed.assets?.[pathname]) merged.assets[pathname] = runtime.assets[pathname];
  // Keep all manual photographs, labels, playback settings and older video records intact.
  return merged;
}

export function readHeroCatalog(root, options = {}) {
  const seed = JSON.parse(fs.readFileSync(path.join(root, 'public', 'posters.json'), 'utf8').replace(/^\uFEFF/, ''));
  const merged = mergeHeroCatalog(seed, readRuntimeHeroCatalog(root, options));
  const phase = wikiEventCadence(Number(options.now ?? Date.now())).phase;
  return {...merged,hero_playback:{mode:['opening','event'].includes(phase)?'recent-first':'shuffle',phase}};
}

export function runtimeHeroFile(root, pathname, options = {}) {
  const runtime = readRuntimeHeroCatalog(root, options);
  if (options.asset && (runtime.assets[pathname]?.source_url !== options.asset.source_url || runtime.assets[pathname]?.type !== options.asset.type)) return null;
  return runtime.files[pathname] || null;
}

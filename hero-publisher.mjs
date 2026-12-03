import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { heroAssetMetadata, heroVideoKey, verifiedHeroVideo, verifyHeroAssetBuffer } from './hero-runtime.mjs';

const hash = data => createHash('sha256').update(data).digest('hex');
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const catalogLimit = 8 * 1024 * 1024;
const poolNames = ['explore', 'fleet'];
const canonical = value => value && typeof value === 'object'
  ? Array.isArray(value) ? value.map(canonical)
    : Object.fromEntries(Object.keys(value).sort().filter(key => value[key] !== undefined).map(key => [key, canonical(value[key])])) : value;
const stable = value => JSON.stringify(canonical(value));

export class HeroPublishError extends Error {
  constructor(code, details = {}) { super(code); this.code = code; Object.assign(this, details); }
}
async function safeDirectory(file) {
  await fs.mkdir(file, { recursive: true });
  const stat = await fs.lstat(file);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new HeroPublishError('HERO_UNSAFE_DIRECTORY');
}
async function snapshot(file, maximum = catalogLimit) {
  try {
    const stat = await fs.lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > maximum) throw new HeroPublishError('HERO_UNSAFE_FILE');
    const bytes = await fs.readFile(file);
    return { bytes, digest: hash(bytes) };
  } catch (error) { if (error.code === 'ENOENT') return { bytes: null, digest: null }; throw error; }
}
async function durableWrite(file, data) {
  const handle = await fs.open(file, 'wx', 0o640);
  try { await handle.writeFile(data); await handle.sync(); } finally { await handle.close(); }
}
async function atomicWrite(file, data) {
  const temporary = file + '.partial-' + randomUUID();
  try { await durableWrite(temporary, data); await fs.rename(temporary, file); }
  finally { await fs.rm(temporary, { force: true }); }
}
async function acquire(directory) {
  const file = path.join(directory, 'publish.lock'), token = randomUUID();
  for (let attempt = 0; attempt < 2; attempt++) {
    try { await durableWrite(file, json({ token, pid: process.pid, started_at: new Date().toISOString() }));
      return async () => {
        try { const value = JSON.parse((await snapshot(file, 4096)).bytes); if (value.token === token) await fs.unlink(file); } catch { /* Preserve another publisher's lock. */ }
      };
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      let owner;
      try { owner = JSON.parse((await snapshot(file, 4096)).bytes); } catch { throw new HeroPublishError('HERO_PUBLISH_BUSY'); }
      if (!Number.isSafeInteger(owner.pid) || owner.pid <= 0) throw new HeroPublishError('HERO_PUBLISH_BUSY');
      try { process.kill(owner.pid, 0); throw new HeroPublishError('HERO_PUBLISH_BUSY'); }
      catch (error) { if (error.code !== 'ESRCH') throw new HeroPublishError('HERO_PUBLISH_BUSY'); }
      // Only a process proven absent may leave a recoverable abandoned lock.
      const current = JSON.parse((await snapshot(file, 4096)).bytes);
      if (current.token !== owner.token) throw new HeroPublishError('HERO_PUBLISH_BUSY');
      await fs.unlink(file);
    }
  }
  throw new HeroPublishError('HERO_PUBLISH_BUSY');
}
function parseCatalog(bytes, checkedAt) {
  if (!bytes) return { schema: 1, checked_at: checkedAt, videos: { explore: [], fleet: [] }, assets: {} };
  let value;
  try { value = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')); } catch { throw new HeroPublishError('HERO_INVALID_CATALOG'); }
  if (value.schema !== 1 || !value.assets || Array.isArray(value.assets) || !value.videos ||
      poolNames.some(pool => !Array.isArray(value.videos[pool]))) throw new HeroPublishError('HERO_INVALID_CATALOG');
  return value;
}
async function backup(directory, before) {
  if (!before.bytes) return null;
  const name = 'catalog-' + before.digest + '.json', file = path.join(directory, 'backups', name);
  const previous = await snapshot(file);
  if (previous.bytes && previous.digest !== before.digest) throw new HeroPublishError('HERO_BACKUP_CONFLICT');
  if (!previous.bytes) await durableWrite(file, before.bytes);
  return name;
}
async function archiveJournal(directory, journal) {
  await atomicWrite(path.join(directory, 'transactions', journal.id + '.json'), json(journal));
  await fs.unlink(path.join(directory, 'publish-journal.json'));
}
async function rollback(directory, journal) {
  const manifest = path.join(directory, 'catalog.json'), current = await snapshot(manifest);
  if (current.digest !== journal.next_hash) return false;
  if (journal.previous_hash === null) await fs.unlink(manifest);
  else {
    if (!/^catalog-[a-f0-9]{64}\.json$/.test(journal.backup || '')) throw new HeroPublishError('HERO_INVALID_JOURNAL');
    const previous = await snapshot(path.join(directory, 'backups', journal.backup));
    if (!previous.bytes || previous.digest !== journal.previous_hash) throw new HeroPublishError('HERO_INVALID_BACKUP');
    // A final comparison protects edits performed while the backup was being read.
    if ((await snapshot(manifest)).digest !== journal.next_hash) return false;
    await atomicWrite(manifest, previous.bytes);
  }
  return true;
}
async function recover(directory) {
  const pending = await snapshot(path.join(directory, 'publish-journal.json'), 32768);
  if (!pending.bytes) return null;
  let journal;
  try { journal = JSON.parse(pending.bytes); } catch { throw new HeroPublishError('HERO_INVALID_JOURNAL'); }
  if (!/^[a-f0-9-]{36}$/.test(journal.id || '') || !/^[a-f0-9]{64}$/.test(journal.next_hash || '') ||
      !(journal.previous_hash === null || /^[a-f0-9]{64}$/.test(journal.previous_hash || ''))) throw new HeroPublishError('HERO_INVALID_JOURNAL');
  if (journal.phase === 'verified') { await archiveJournal(directory, journal); return 'verified_preserved'; }
  const current = await snapshot(path.join(directory, 'catalog.json'));
  if (current.digest === journal.previous_hash) {
    journal.phase = 'recovered_before_switch'; await archiveJournal(directory, journal); return journal.phase;
  }
  if (!await rollback(directory, journal)) throw new HeroPublishError('HERO_RECOVERY_MANUAL_CONFLICT');
  journal.phase = 'recovered_rollback'; await archiveJournal(directory, journal); return journal.phase;
}
async function installAsset(directory, pathname, metadata, data) {
  const file = path.join(directory, 'files', metadata.file);
  const previous = await snapshot(file, metadata.type === 'video' ? 75_000_000 : 15_000_000);
  if (previous.bytes) {
    if (!verifyHeroAssetBuffer(pathname, metadata, previous.bytes)) throw new HeroPublishError('HERO_ASSET_FILE_CONFLICT');
    return;
  }
  const temporary = file + '.partial-' + randomUUID();
  try {
    await durableWrite(temporary, data);
    // Linking is atomic and cannot replace a file created by a concurrent writer.
    try { await fs.link(temporary, file); }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      const current = await snapshot(file, metadata.type === 'video' ? 75_000_000 : 15_000_000);
      if (!current.bytes || !verifyHeroAssetBuffer(pathname, metadata, current.bytes)) throw new HeroPublishError('HERO_ASSET_FILE_CONFLICT');
    }
  } finally { await fs.rm(temporary, { force: true }); }
}

/** Publish only fully verified video/poster pairs; old media are never deleted. */
export async function publishHeroCatalog({ directory, additions, checkedAt, verify } = {}) {
  if (!path.isAbsolute(directory || '') || !Array.isArray(additions) || additions.length > 6 ||
      typeof verify !== 'function' || typeof checkedAt !== 'string' || !Number.isFinite(Date.parse(checkedAt)) ||
      Date.parse(checkedAt) > Date.now() + 60000) throw new HeroPublishError('HERO_INVALID_PUBLICATION');
  directory = path.resolve(directory);
  await safeDirectory(path.dirname(directory)); await safeDirectory(directory);
  const release = await acquire(directory);
  try {
    for (const name of ['files', 'backups', 'transactions']) await safeDirectory(path.join(directory, name));
    const recovery = await recover(directory), manifest = path.join(directory, 'catalog.json');
    const before = await snapshot(manifest), next = parseCatalog(before.bytes, checkedAt);
    const rejected = [], accepted = [], existing = poolNames.flatMap(pool => next.videos[pool]);
    for (const addition of additions) {
      const video = addition?.video, assets = addition?.assets, files = addition?.files;
      const fail = reason => rejected.push({ id: typeof video?.id === 'string' ? video.id : null, reason });
      if (!assets || !files || typeof assets !== 'object' || typeof files !== 'object' || Array.isArray(assets) || Array.isArray(files) ||
          Object.keys(assets).length > 16 || Object.keys(files).length !== Object.keys(assets).length) { fail('invalid_assets'); continue; }
      const descriptions = Object.fromEntries(Object.entries(assets).map(([pathname, row]) => [pathname, {asset:heroAssetMetadata(pathname, row)}]));
      if (!verifiedHeroVideo(video, descriptions) || Object.entries(assets).some(([pathname, row]) => !verifyHeroAssetBuffer(pathname, row, files[pathname]))) { fail('unverified_video_or_asset'); continue; }
      const collision = existing.find(row => row?.id === video.id || row?.src === video.src || heroVideoKey(row) === heroVideoKey(video));
      if (collision) {
        if (stable(collision) !== stable(video) || Object.entries(assets).some(([pathname, row]) => stable(next.assets[pathname]) !== stable(row))) fail('existing_video_conflict');
        continue;
      }
      if (Object.entries(assets).some(([pathname, row]) => next.assets[pathname] && stable(next.assets[pathname]) !== stable(row))) { fail('existing_asset_conflict'); continue; }
      let conflict = false;
      for (const [pathname, row] of Object.entries(assets)) {
        const current = await snapshot(path.join(directory, 'files', row.file), row.type === 'video' ? 75_000_000 : 15_000_000);
        if (current.bytes && !verifyHeroAssetBuffer(pathname, row, current.bytes)) { conflict = true; break; }
      }
      if (conflict) { fail('existing_file_conflict'); continue; }
      for (const [pathname, row] of Object.entries(assets)) await installAsset(directory, pathname, row, files[pathname]);
      Object.assign(next.assets, assets); accepted.push(video); existing.push(video);
    }
    if (!accepted.length) return { status: 'unchanged', added: 0, rejected, recovery, catalog: next, catalog_sha256: before.digest };
    for (const pool of poolNames) next.videos[pool] = [...accepted, ...next.videos[pool]];
    next.checked_at = checkedAt;
    const bytes = json(next);
    if (bytes.length > catalogLimit || Object.keys(next.assets).length > 1000 || poolNames.some(pool => next.videos[pool].length > 500)) throw new HeroPublishError('HERO_CATALOG_LIMIT');
    const journal = { id: randomUUID(), phase: 'prepared', checked_at: checkedAt, previous_hash: before.digest,
      next_hash: hash(bytes), backup: await backup(directory, before), added: accepted.map(row => row.id) };
    await atomicWrite(path.join(directory, 'publish-journal.json'), json(journal));
    if ((await snapshot(manifest)).digest !== before.digest) {
      journal.phase = 'conflict_before_switch'; await archiveJournal(directory, journal); throw new HeroPublishError('HERO_CATALOG_CHANGED');
    }
    await atomicWrite(manifest, bytes);
    try {
      if (await verify(structuredClone(next)) === false) throw new HeroPublishError('HERO_READBACK_FAILED');
    } catch (error) {
      const restored = await rollback(directory, journal);
      journal.phase = restored ? 'readback_failed_rollback' : 'readback_failed_manual_conflict';
      await archiveJournal(directory, journal);
      throw new HeroPublishError('HERO_READBACK_FAILED', { restored, manualConflict: !restored, cause: error });
    }
    if ((await snapshot(manifest)).digest !== journal.next_hash) {
      journal.phase = 'manual_change_after_readback'; await archiveJournal(directory, journal); throw new HeroPublishError('HERO_CATALOG_CHANGED');
    }
    journal.phase = 'verified'; await atomicWrite(path.join(directory, 'publish-journal.json'), json(journal));
    await archiveJournal(directory, journal);
    return { status: 'published', added: accepted.length, rejected, recovery, catalog: next, catalog_sha256: journal.next_hash,
      backup: journal.backup, transaction: journal.id };
  } finally { await release(); }
}

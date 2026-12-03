import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {isOffline} from './offline.mjs';

const rootDirectory = path.dirname(fileURLToPath(import.meta.url));
const origin = 'https://api.star-citizen.wiki';
const day = 24 * 60 * 60 * 1000;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const liveBuild = /^\d+\.\d+\.\d+-LIVE\.\d+$/;
const list = value => Array.isArray(value) ? value : [];
const numeric = value => Number.isFinite(value) ? value : null;

function sourceLink(value, prefix, version) {
  try {
    const url = new URL(value);
    if (url.origin === origin && url.pathname.startsWith(prefix) && !url.username && !url.password) {
      url.search = '';
      url.searchParams.set('version', version);
      return url.href;
    }
  } catch {}
  return null;
}

export function missionSourceUrl(id, version) {
  if (!uuid.test(id) || !liveBuild.test(version)) throw Error('Invalid mission UUID or LIVE build');
  return origin + '/api/missions/' + id + '?version=' + version;
}

export function normalizeMissionResponse(response, id, version, checkedAt) {
  const sourceUrl = missionSourceUrl(id, version);
  const data = response?.data;
  const resource = response?.meta?.resource;
  if (data?.uuid !== id || (data.version ?? data.game_version ?? resource?.version) !== version ||
      (resource?.version && resource.version !== version) || (resource?.uuid && resource.uuid !== id) ||
      typeof data.title !== 'string' || !data.title.trim()) {
    throw Error('Mission identity, LIVE build, or detail fields did not match');
  }
  const groups = list(data.reward_groups).length ? data.reward_groups : [{group_index:0, items:data.reward_items}];
  const rewardGroups = groups.map((group, index) => ({
    group_index: Number.isSafeInteger(group.group_index) ? group.group_index : index,
    weight: numeric(group.weight),
    owner_only: group.award_only_to_mission_owner ?? null,
    items: list(group.items).filter(item => uuid.test(item.uuid)).map(item => ({
      uuid: item.uuid, name: item.name, amount: numeric(item.amount), send_to_home: item.send_to_home ?? null,
      source_url: sourceLink(item.web_url, '/items/', version)
    }))
  })).filter(group => group.items.length);
  const blueprintPools = list(data.blueprints).map(pool => ({
    uuid: pool.pool_uuid, chance: numeric(pool.drop_chance),
    ids: [...new Set(list(pool.items).map(item => {
      const link = sourceLink(item.blueprint_link, '/api/blueprints/', version);
      const id = link && new URL(link).pathname.split('/').at(-1);
      return uuid.test(id) ? id : null;
    }).filter(Boolean))]
  })).filter(pool => pool.ids.length);
  const prerequisites = list(data.prerequisite_groups).map(group => ({
    count: numeric(group.required_count),
    missions: list(group.missions).filter(row => uuid.test(row.uuid)).map(row => ({
      id: row.uuid, title: row.title, source_url: sourceLink(row.web_url, '/missions/', version)
    })),
    required_tags: list(group.required_tags).map(tag => tag.name).filter(Boolean),
    excluded_tags: list(group.excluded_tags).map(tag => tag.name).filter(Boolean)
  }));
  return {
    id, version, checked_at: checkedAt, source_url: sourceUrl,
    web_url: sourceLink(data.web_url, '/missions/', version) || sourceUrl,
    title: data.title, type: data.mission_type, mission_giver: data.mission_giver,
    description: typeof data.description === 'string' ? data.description.replace(/<\/?EM\d+>/gi, '').trim() : null,
    systems: list(data.star_systems).filter(name => typeof name === 'string'),
    once_only: data.once_only ?? null,
    extracted_status: data.not_for_release ? 'not_for_release' : data.work_in_progress ? 'work_in_progress' :
      data.released === true ? 'released' : null,
    standing: data.min_standing?.name ? {name:data.min_standing.name, min:numeric(data.min_standing.min_reputation)} : null,
    reputation: list(data.reputation_gained).filter(row => Number.isFinite(row.amount)).map(row => ({
      scope: row.scope, amount: row.amount, faction: row.faction
    })),
    currency_reward: {min:numeric(data.reward_min), max:numeric(data.reward_max), currency:data.reward_currency ?? null},
    prerequisites, reward_groups: rewardGroups, blueprint_pools: blueprintPools
  };
}

async function readJson(file) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  return null;
}

export async function refreshWikiMissions({
  root=rootDirectory, stateDir=process.env.DSA_WIKI_STATE_DIR, fetcher=fetch, now=Date.now, force=false, limit=6, ids=[]
}={}) {
  if (isOffline(root)) return {status:'offline'};
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 12 || ids.length > limit) throw Error('Invalid batch limit');
  const releases = await readJson(path.join(root, 'sources/releases/catalog.json'));
  const confirmed = releases?.entries?.find(entry =>
    entry.version === releases.current && entry.state === 'released' && liveBuild.test(entry.build) &&
    /^https:\/\/robertsspaceindustries\.com\//.test(entry.source_url || ''));
  if (!confirmed) return {status:'no_confirmed_live'};
  const version = confirmed.build;
  const bundledDir = path.join(root, 'sources/wiki-missions');
  const dir = stateDir ? path.join(stateDir, 'missions') : bundledDir;
  await fs.mkdir(dir, {recursive:true});
  const snapshotName = version + '.json';
  const snapshotPath = path.join(dir, snapshotName);
  const lockPath = path.join(dir, '.refresh.lock');
  let lock;
  try { lock = await fs.open(lockPath, 'wx'); }
  catch (error) { if (error.code === 'EEXIST') return {status:'running'}; throw error; }
  const stagedPath = snapshotPath + '.tmp';
  try {
    const previous = await readJson(snapshotPath) ||
      (stateDir && await readJson(path.join(bundledDir, snapshotName))) ||
      {schema:1, version, records:{}, pending:{}};
    if (previous.schema !== 1 || previous.version !== version) throw Error('Cached mission snapshot has an unexpected build');
    const checked = now();
    const checkedAt = new Date(checked).toISOString();
    if ((previous.retry_at && checked < Date.parse(previous.retry_at)) ||
        (!force && previous.checked_at && checked < Date.parse(previous.checked_at) + day)) return {status:'not_due', version};
    const db = new DatabaseSync(path.join(root, 'storage/library.sqlite'), {readOnly:true});
    let candidates;
    try {
      candidates = db.prepare(`SELECT id FROM reward_tasks WHERE json_extract(payload,'$.version') = ?
        AND (json_extract(payload,'$.summary_only') = 1 OR json_type(payload,'$.wiki_details') = 'object') ORDER BY id`).all(version).map(row => row.id);
    } finally { db.close(); }
    if (ids.some(id => !candidates.includes(id))) throw Error('Requested mission is outside the pinned local task index');
    const lastCheck = id => Date.parse(previous.records[id]?.checked_at || previous.pending[id]?.checked_at) || 0;
    const selected = ids.length ? [...new Set(ids)] : candidates.sort((a,b) => lastCheck(a)-lastCheck(b)).slice(0, limit);
    if (!selected.length) return {status:'no_local_candidates', version};
    const records = {...previous.records};
    const pending = {...previous.pending};
    const save = async data => {
      await fs.writeFile(stagedPath, JSON.stringify(data, null, 2) + '\n');
      await fs.rename(stagedPath, snapshotPath);
    };
    let accepted = 0;
    let active;
    try {
      for (const id of selected) {
        active = id;
        const url = missionSourceUrl(id, version);
        const response = await fetcher(url, {signal:AbortSignal.timeout(28000), redirect:'error',
          headers:{'Accept':'application/json','User-Agent':'DSA-Archive/1.0 mission data update'}});
        if (response.status === 404) {
          pending[id] = {status:'missing', checked_at:checkedAt, source_url:url};
          continue;
        }
        if (!response.ok) {
          const retry = response.headers.get('retry-after');
          const delay = retry && /^\d+$/.test(retry) ? checked + Number(retry) * 1000 : Date.parse(retry);
          throw Object.assign(Error('Wiki API HTTP ' + response.status), {retryAt: Math.max(checked + day, delay || 0)});
        }
        records[id] = normalizeMissionResponse(await response.json(), id, version, checkedAt);
        delete pending[id];
        accepted++;
      }
    } catch (error) {
      const next = {...previous, checked_at:checkedAt, status:'retry_pending',
        retry_at:new Date(error.retryAt || checked + day).toISOString(),
        last_attempt:{id:active, reason:error.message}};
      await save(next);
      return {status:next.status, version, accepted:0, retry_at:next.retry_at, last_attempt:next.last_attempt};
    }
    const next = {schema:1, version, checked_at:checkedAt, last_success_at:checkedAt, status:'ready', records, pending};
    await save(next);
    return {status:'ready', version, accepted, total:Object.keys(records).length, pending:Object.keys(pending).length};
  } finally {
    await fs.rm(stagedPath, {force:true});
    await lock.close();
    await fs.rm(lockPath, {force:true});
  }
}

async function applyCache(root) {
  const {applyWikiMissionDetails} = await import('./build-task-rewards.mjs');
  return applyWikiMissionDetails(root);
}

export function startWikiMissionRefresh({root=rootDirectory, stateDir=process.env.DSA_WIKI_STATE_DIR}={}) {
  if (isOffline(root)) return () => {};
  const run = async () => {
    try {
      const result = await refreshWikiMissions({root,stateDir});
      if (!stateDir && ['ready','not_due'].includes(result.status)) await applyCache(root);
    } catch (error) {
      console.error('Wiki mission update:', error.message);
    }
  };
  const timer = setInterval(run, day);
  timer.unref();
  void run();
  return () => clearInterval(timer);
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const stateDir = process.env.DSA_WIKI_STATE_DIR;
  if (stateDir && args.some(arg => arg === '--apply-cache' || arg === '--write-db')) {
    throw Error('Mission database writes are disabled with DSA_WIKI_STATE_DIR');
  }
  const result = args.includes('--apply-cache') ? {status:'cache_applied', changes:await applyCache(rootDirectory)} :
    await refreshWikiMissions({stateDir,force:args.includes('--force'),
      ids:args.filter(arg => arg.startsWith('--id=')).map(arg => arg.slice(5)),
      limit:Number(args.find(arg => arg.startsWith('--limit='))?.slice(8) || 6)});
  if (args.includes('--write-db') && ['ready','not_due'].includes(result.status)) result.changes = await applyCache(rootDirectory);
  console.log(JSON.stringify(result));
}

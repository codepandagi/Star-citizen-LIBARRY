import {mkdir, open, readFile, rename, rm, stat, writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {isOffline} from './offline.mjs';

const WIKI = 'https://api.star-citizen.wiki';
const CACHE_DIRECTORY = 'sources/wiki-refresh';
const SIX_HOURS = 6 * 60 * 60 * 1000;
const BUILD = /^\d+\.\d+\.\d+-LIVE\.\d+$/;
const UUID = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const COLLECTIONS = {
  vehicle: {path:'vehicles', fields:['dimension','mass_hull','cargo_capacity','cargo_grids','shield_hp','health','speed','ports','components']},
  item: {path:'items', fields:['type','sub_type','size','grade','mass','health','damage','power','cooling','ports','specification','specifications','weapon','armor']},
  mission: {path:'missions', fields:['mission_giver','star_systems','reward_min','reward_max','reward_currency','reputation_gained','has_blueprints','has_prerequisites','released']},
  blueprint: {path:'blueprints', fields:['output_item_uuid','craft_time_seconds','is_available_by_default','ingredients','unlocking_missions_count']},
};
const MAX_ROWS = 300;

function buildOrder(build) {
  return Number(build.slice(build.lastIndexOf('.') + 1));
}

async function json(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw error;
  }
}

function cacheDirectories(root, stateDirectory) {
  const packaged = resolve(root, CACHE_DIRECTORY);
  const writable = stateDirectory && !isOffline(root) ? resolve(root, stateDirectory) : packaged;
  return {packaged, writable};
}

async function readCache(cache, relative, fallback) {
  const saved = await json(join(cache.writable, relative));
  if (saved !== undefined || cache.writable === cache.packaged) return saved ?? fallback;
  return json(join(cache.packaged, relative), fallback);
}

async function atomicJson(path, payload) {
  await mkdir(dirname(path), {recursive:true});
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(payload) + '\n', {flag:'wx'});
    await rename(temporary, path);
  } finally {
    await rm(temporary, {force:true});
  }
}

function isOfficialLive(entry) {
  if (entry.state !== 'released' || !BUILD.test(entry.build)) return false;
  try {
    const source = new URL(entry.source_url);
    return source.protocol === 'https:' && source.hostname === 'robertsspaceindustries.com';
  } catch {
    return false;
  }
}

async function officialBuild(root) {
  const catalog = await json(join(root, 'sources/releases/catalog.json'));
  const entry = catalog?.entries?.find(row => row.version === catalog.current && isOfficialLive(row));
  if (!entry) throw Error('official_live_unknown');
  return entry.build;
}

class WikiRequestError extends Error {
  constructor(reason, retryAfterMs = 0, context = null) {
    super(reason);
    this.retryAfterMs = retryAfterMs;
    this.context = context;
  }
}

function retryAfter(value, now) {
  if (!value) return 0;
  const parsed = /^\d+$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now();
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function wikiClient(fetcher, now) {
  return async function request(url) {
    let response;
    try {
      response = await fetcher(url.href, {
        signal:AbortSignal.timeout(30000),
        redirect:'error',
        headers:{Accept:'application/json', 'User-Agent':'DSA Encyclopedia version checks'},
      });
    } catch {
      throw new WikiRequestError('upstream_unreachable');
    }
    if (!response.ok) {
      const reason = response.status === 429 ? 'upstream_rate_limited' : `upstream_http_${response.status}`;
      throw new WikiRequestError(reason, retryAfter(response.headers.get('Retry-After'), now));
    }
    try {
      return await response.json();
    } catch {
      throw new WikiRequestError('upstream_invalid_json');
    }
  };
}

function apiUrl(endpoint, parameters = {}) {
  const url = new URL(`/api/${endpoint}`, WIKI);
  for (const [key,value] of Object.entries(parameters)) url.searchParams.set(key, value);
  return url;
}

export function wikiNextPageUrl(next, first, expectedPage, {currentPage} = {}) {
  let pageParameters;
  const trustedCurrent = Number.isSafeInteger(currentPage) && currentPage >= 1 &&
    currentPage < 600 && currentPage + 1 === expectedPage;
  const invalid = (reason, scope = null) => {
    // Preserve only bounded, expected request identifiers. Never retain an untrusted
    // next URL: it can contain credentials, arbitrary queries, or another origin.
    const context = {operation:'pagination',endpoint:first.pathname,
      expectedPage,reason};
    if (['version','filter[channel]','filter[grouped]','page[size]'].includes(scope)) context.scope = scope;
    if (['duplicate_page','page_sequence'].includes(reason) && pageParameters?.length) {
      context.pageParameters = pageParameters;
      if (trustedCurrent) context.currentPage = currentPage;
    }
    throw new WikiRequestError('invalid_next_page',0,context);
  };
  if (typeof next !== 'string' || !URL.canParse(next, first)) invalid('invalid_link');
  const link = new URL(next, first);
  const page = String(expectedPage);
  const canonicalNumbers = link.searchParams.getAll('page[number]');
  const legacyNumbers = link.searchParams.getAll('page');
  const numbers = [...canonicalNumbers,...legacyNumbers];
  if (link.username || link.password) invalid('credentials');
  if (link.origin !== first.origin) invalid('origin');
  if (link.pathname !== first.pathname) invalid('endpoint');
  // Diagnostics retain only two known keys and bounded canonical numeric values.
  // Do not retain arbitrary query keys, values, credentials, or the source link.
  pageParameters = [['page[number]',canonicalNumbers],['page',legacyNumbers]].flatMap(([key,values])=>
    values.length > 0 && values.length <= 8 && values.every(value=>/^[1-9]\d{0,2}$/.test(value) && Number(value)<=600)
      ? [{key,values:values.map(Number)}] : []);
  // Compatibility hypothesis: a paginator can retain the current page and append
  // the next one. Only a response whose metadata was already validated may use
  // this narrowly ordered same-key pattern; standalone ambiguous links fail closed.
  const retainedCurrent = values => trustedCurrent && values.length === 2 &&
    values[0] === String(currentPage) && values[1] === page;
  if ([canonicalNumbers,legacyNumbers].some(values=>new Set(values).size > 1 && !retainedCurrent(values))) invalid('duplicate_page');
  if (!numbers.length) invalid('missing_page');
  if ([canonicalNumbers,legacyNumbers].some(values=>!values.every(number=>number === page) && !retainedCurrent(values))) invalid('page_sequence');
  for (const [key,value] of first.searchParams) {
    // The first request may explicitly identify page one; pagination is the only
    // mutable request parameter, and its aliases were already checked above.
    if (key === 'page[number]' || key === 'page') continue;
    const supplied = link.searchParams.getAll(key);
    if (supplied.some(suppliedValue=>suppliedValue !== value)) {
      invalid('scope_conflict',key);
    }
  }
  // Some pagination links omit the original query. Keep the first request's scope.
  const url = new URL(first);
  url.searchParams.delete('page');
  url.searchParams.set('page[number]',page);
  return url;
}

async function collectPages(request, first, identity, wait = delay) {
  let url = first, total, lastPage;
  const rows = [], ids = new Set();
  for (let page = 1; url; page++) {
    const body = await request(url);
    const meta = body?.meta, data = body?.data;
    if (!Array.isArray(data) || !meta || meta.current_page !== page
      || !Number.isSafeInteger(meta.total) || meta.total < 0 || meta.total > 100000
      || !Number.isSafeInteger(meta.last_page) || meta.last_page < page || meta.last_page > 600) {
      throw new WikiRequestError('incomplete_pagination');
    }
    if (page === 1) {
      total = meta.total;
      lastPage = meta.last_page;
    }
    if (meta.total !== total || meta.last_page !== lastPage || (page < lastPage && !data.length)) {
      throw new WikiRequestError('inconsistent_pagination');
    }
    for (const row of data) {
      const key = identity(row);
      if (!key || ids.has(key)) throw new WikiRequestError('invalid_or_duplicate_identity');
      ids.add(key);
      rows.push(row);
    }
    if (rows.length > total) throw new WikiRequestError('inconsistent_pagination');
    const next = body.links?.next;
    if (Boolean(next) !== (page < lastPage)) throw new WikiRequestError('incomplete_pagination');
    url = next ? wikiNextPageUrl(next, first, page + 1, {currentPage:page}) : null;
    if (url) await wait(300);
  }
  if (rows.length !== total) throw new WikiRequestError('incomplete_pagination');
  return rows;
}

function safeWikiUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === WIKI && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function comparable(value) {
  if (Array.isArray(value)) return value.map(comparable).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  if (value && typeof value === 'object') {
    const ignored = new Set(['version','game_version','link','web_url','updated_at']);
    return Object.fromEntries(Object.keys(value).sort().filter(key=>!ignored.has(key)).map(key=>[key,comparable(value[key])]));
  }
  return value;
}

function normalizeEntity(row, build, fields) {
  if ((row.version || row.game_version) !== build || (row.version && row.game_version && row.game_version !== build)) {
    throw new WikiRequestError('mismatched_build');
  }
  const id = row.uuid.toLowerCase();
  const fieldsFound = Object.fromEntries(fields.filter(key=>row[key] != null).map(key=>[key,comparable(row[key])]));
  return {id,name:row.name || row.title || row.output_name || row.key || id,url:safeWikiUrl(row.web_url),fields:fieldsFound};
}

async function collectSnapshot({request, cache, build, now, wait}) {
  const relative = join('snapshots', `${build}.json`);
  const cached = await readCache(cache, relative);
  if (cached?.schema === 1 && cached.build === build && Object.keys(COLLECTIONS).every(kind=>Array.isArray(cached.collections?.[kind]))) {
    return cached;
  }
  const collections = {}, sources = {};
  for (const [kind,collection] of Object.entries(COLLECTIONS)) {
    const url = apiUrl(collection.path, {version:build, 'page[size]':kind === 'vehicle' ? 30 : 100});
    if (kind === 'mission') url.searchParams.set('filter[grouped]', 'false');
    sources[kind] = url.href;
    const rows = await collectPages(request, url, row=>UUID.test(row?.uuid) ? row.uuid.toLowerCase() : null, wait);
    collections[kind] = rows.map(row=>normalizeEntity(row, build, collection.fields));
    await wait(300);
  }
  const snapshot = {schema:1,build,capturedAt:new Date(now()).toISOString(),sources,collections};
  await atomicJson(join(cache.writable, relative), snapshot);
  return snapshot;
}

export function compareWikiSnapshots(before, after) {
  const rows = [];
  const counts = {added:0,changed:0,pending:0};
  function record(kind, status, entity, changes = [], reason = null) {
    counts[status]++;
    if (rows.length < MAX_ROWS) rows.push({kind,status,id:entity.id,name:entity.name,url:entity.url,changes,reason});
  }
  for (const kind of Object.keys(COLLECTIONS)) {
    const previous = new Map(before.collections[kind].map(row=>[row.id,row]));
    const next = new Map(after.collections[kind].map(row=>[row.id,row]));
    const previousNames = new Set([...previous.values()].map(row=>row.name));
    for (const entity of next.values()) {
      const old = previous.get(entity.id);
      if (!old) {
        const conflict = previousNames.has(entity.name);
        record(kind, conflict ? 'pending' : 'added', entity, [], conflict ? 'identity_changed' : null);
        continue;
      }
      const missing = Object.keys(old.fields).filter(key=>!(key in entity.fields));
      const changes = Object.entries(entity.fields).flatMap(([key,value])=> {
        const previous = old.fields[key];
        return JSON.stringify(previous) === JSON.stringify(value) ? [] : [{key,before:previous ?? null,after:value}];
      });
      if (missing.length) record(kind,'pending',entity,[...changes,...missing.map(key=>({key,before:old.fields[key],after:null}))],'field_missing');
      else if (changes.length) record(kind,'changed',entity,changes);
    }
    for (const entity of previous.values()) {
      if (!next.has(entity.id)) record(kind,'pending',entity,[],'entity_missing');
    }
  }
  return {fromBuild:before.build,toBuild:after.build,counts,rows,truncated:Object.values(counts).reduce((a,b)=>a+b,0)>rows.length};
}

async function fetchChangelog(request, toBuild, fromBuild, wait) {
  const endpoint = `game-versions/${toBuild}/changelog`;
  let data;
  try {
    ({data} = await request(apiUrl(endpoint)));
  } catch (error) {
    if (error.message === 'upstream_http_404') return {fromBuild:null,toBuild,url:apiUrl(endpoint).href,unavailable:true};
    throw error;
  }
  if (!data || data.to_version?.code !== toBuild || !BUILD.test(data.from_version?.code)) {
    throw new WikiRequestError('mismatched_changelog');
  }
  const result = {fromBuild:data.from_version.code,toBuild,summary:data.summary,url:apiUrl(endpoint).href};
  if (!fromBuild || fromBuild !== result.fromBuild) return result;
  const changes = await collectPages(request, apiUrl(`${endpoint}/changes`, {'page[size]':100}), row=>JSON.stringify(row), wait);
  return {...result,count:changes.length};
}

function refreshDue(state, current, intervalMs, force) {
  const retry = Date.parse(state.retryAt);
  if (Number.isFinite(retry)) return current >= retry;
  return force || !state.checkedAt || current - Date.parse(state.checkedAt) >= intervalMs(current);
}

async function lockFile(directory) {
  const path = join(directory, 'refresh.lock');
  await mkdir(directory, {recursive:true});
  try {
    const lock = await open(path,'wx');
    return async ()=>{
      await lock.close();
      await rm(path,{force:true});
    };
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    // A terminated collector may leave its lock behind. Recovery happens after
    // its maximum request window rather than letting a second collector overlap.
    const age = Date.now() - (await stat(path)).mtimeMs;
    if (age > 24 * 60 * 60 * 1000) {
      await rm(path,{force:true});
      return lockFile(directory);
    }
    return null;
  }
}

export async function refreshWikiVersions({
  root = process.cwd(), stateDirectory = process.env.DSA_WIKI_STATE_DIR, fetcher = fetch,
  now = Date.now, intervalMs = ()=>SIX_HOURS, force = false, wait = delay,
} = {}) {
  if (isOffline(root)) return {status:'offline'};
  const cache = cacheDirectories(root, stateDirectory);
  const statePath = join(cache.writable, 'state.json');
  const firstState = await readCache(cache, 'state.json', {});
  if (!refreshDue(firstState, now(), intervalMs, force)) return {status:'skipped', retryAt:firstState.retryAt};
  const release = await lockFile(cache.writable);
  if (!release) return {status:'busy'};
  try {
    const previous = await readCache(cache, 'state.json', {});
    if (!refreshDue(previous, now(), intervalMs, force)) return {status:'skipped', retryAt:previous.retryAt};
    const checkedAt = new Date(now()).toISOString();
    try {
      const confirmedBuild = await officialBuild(root);
      const request = wikiClient(fetcher, now);
      const liveUrl = apiUrl('game-versions', {'filter[channel]':'live','page[size]':100});
      const live = await collectPages(request, liveUrl, row=>row?.channel === 'live' && BUILD.test(row.code) && Number.isFinite(Date.parse(row.released_at)) ? row.code : null, wait);
      if (!live.length) throw new WikiRequestError('no_live_builds');
      const candidates = live.filter(row=>buildOrder(row.code)>buildOrder(confirmedBuild))
        .sort((a,b)=>buildOrder(b.code)-buildOrder(a.code))
        .map(row=>({build:row.code,channel:row.channel,releasedAt:row.released_at}));
      let comparison = previous.comparison;
      let wikiChangelog = previous.wikiChangelog;
      const baseline = previous.baselineBuild || confirmedBuild;
      const confirmedAvailable = live.some(row=>row.code === confirmedBuild);
      let baselineBuild = baseline;
      let status = candidates.length ? 'candidate' : 'current';
      if (!confirmedAvailable) {
        status = candidates.length ? 'candidate' : 'not_available';
      } else if (buildOrder(confirmedBuild) > buildOrder(baseline)) {
        if (!live.some(row=>row.code === baseline)) throw new WikiRequestError('baseline_unavailable');
        wikiChangelog = await fetchChangelog(request, confirmedBuild, baseline, wait);
        const before = await collectSnapshot({request,cache,build:baseline,now,wait});
        const after = await collectSnapshot({request,cache,build:confirmedBuild,now,wait});
        comparison = compareWikiSnapshots(before, after);
        baselineBuild = confirmedBuild;
        status = 'updated';
      } else if (comparison?.toBuild === confirmedBuild) {
        status = 'updated';
      } else if (!wikiChangelog || wikiChangelog.toBuild !== confirmedBuild) {
        wikiChangelog = await fetchChangelog(request, confirmedBuild, null, wait);
      }
      const state = {schema:1,status,checkedAt,successfulAt:new Date(now()).toISOString(),confirmedBuild,baselineBuild,
        candidates,comparison,wikiChangelog,source:liveUrl.href};
      await atomicJson(statePath,state);
      return state;
    } catch (error) {
      const attempts = (previous.attempts || 0) + 1;
      const backoff = Math.min(SIX_HOURS, 60000 * 2 ** Math.min(attempts - 1, 10));
      const retryAt = new Date(now()+Math.max(backoff,error.retryAfterMs || 0)).toISOString();
      const errorReason = error instanceof WikiRequestError || error.message === 'official_live_unknown' ? error.message : 'sync_failed';
      const stale = {...previous,schema:1,status:'stale',checkedAt,attempts,retryAt,errorReason,
        errorContext:error instanceof WikiRequestError ? error.context : null};
      await atomicJson(statePath,stale);
      return stale;
    }
  } finally {
    await release();
  }
}

function sampleDiff() {
  const id = '97648869-5fa5-42da-b804-4d9314289539';
  const vehicle = {id,name:'Avenger Stalker',url:`${WIKI}/vehicles/${id}?version=4.9.0-LIVE.12232306`};
  const empty = {blueprint:[]};
  const from = {build:'4.10.1-LIVE.12650677',collections:{...empty,item:[],
    vehicle:[{...vehicle,fields:{cargo_capacity:0,shield_hp:100}}],
    mission:[{id:'00000000-0000-0000-0000-000000000001',name:'示例任务',url:null,fields:{reward_min:1000}}],
  }};
  const to = {build:'4.10.2-LIVE.12881860',collections:{...empty,mission:[],
    vehicle:[{...vehicle,fields:{cargo_capacity:2,shield_hp:120}}],
    item:[{id:'00000000-0000-0000-0000-000000000002',name:'示例装备',url:null,fields:{mass:2}}],
  }};
  return {status:'sample',...compareWikiSnapshots(from,to)};
}

export async function readWikiVersionDiff(root, build, {sample = false, stateDirectory = process.env.DSA_WIKI_STATE_DIR} = {}) {
  if (sample && (!build || BUILD.test(build))) return sampleDiff();
  const state = await readCache(cacheDirectories(root, stateDirectory), 'state.json', {});
  const comparison = state.comparison;
  const selected = build || state.confirmedBuild;
  const matches = comparison?.toBuild && selected === comparison.toBuild;
  const differentBuild = state.confirmedBuild && selected !== state.confirmedBuild && !matches;
  const status = differentBuild && state.status !== 'stale' ? 'not_available' : state.status || 'not_checked';
  return {
    status,checkedAt:state.checkedAt,successfulAt:state.successfulAt,retryAt:state.retryAt,errorReason:state.errorReason,
    errorContext:state.errorContext ?? null,
    fromBuild:matches ? comparison.fromBuild : null,toBuild:selected || null,
    rows:matches ? comparison.rows : [],counts:matches ? comparison.counts : {added:0,changed:0,pending:0},
    truncated:matches ? comparison.truncated : false,candidates:state.candidates || [],
    wikiChangelog:state.wikiChangelog?.toBuild === selected ? state.wikiChangelog : null,source:state.source,
  };
}

export function startWikiVersionRefresh({
  root = process.cwd(), stateDirectory = process.env.DSA_WIKI_STATE_DIR, intervalMs = ()=>SIX_HOURS, logger = console,
} = {}) {
  let timer, stopped = false;
  if (isOffline(root)) return ()=>{};
  async function tick() {
    try {
      await refreshWikiVersions({root,stateDirectory,intervalMs});
    } catch (error) {
      logger.warn('Wiki version refresh failed:', error.message);
    } finally {
      if (!stopped) {
        // Re-evaluate the desired interval frequently so a forthcoming event
        // can advance the next check without restarting the server.
        timer = setTimeout(tick,60000);
        timer.unref?.();
      }
    }
  }
  timer = setTimeout(tick,1000);
  timer.unref?.();
  return ()=>{stopped = true;clearTimeout(timer);};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = await refreshWikiVersions({force:process.argv.includes('--force')});
  console.log(JSON.stringify({status:result.status,confirmedBuild:result.confirmedBuild,candidates:result.candidates,
    checkedAt:result.checkedAt,successfulAt:result.successfulAt,retryAt:result.retryAt,errorReason:result.errorReason},null,2));
  if (result.status === 'stale') process.exitCode = 1;
}

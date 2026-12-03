import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createProductionWiki } from './wiki-production.mjs';

const build = '4.10.3-LIVE.13165946';
const timestamp = Date.parse('2026-11-17T01:00:00+08:00');
const at = value => new Date(value).toISOString();
const noCalls = () => assert.fail('upstream must not be contacted');
const run = mode => ({ mode, signal: AbortSignal.timeout(3000) });

const versionWorker = [
  'import fs from "node:fs/promises"; import path from "node:path";',
  'export async function refreshWikiVersions({stateDirectory, force, intervalMs, fetcher, now}) {',
  'if(force||intervalMs()!==21600000) throw Error("cadence");',
  'const response=await fetcher("https://api.star-citizen.wiki/api/game-versions", {signal:AbortSignal.timeout(500)});',
  'const checkedAt=new Date(now()).toISOString();',
  'const next=response.ok ? {schema:1,status:"candidate",checkedAt,successfulAt:checkedAt,candidates:[{build:"5.0.0-LIVE.2"}]} :',
  '{schema:1,status:"stale",checkedAt,retryAt:new Date(now()+21600000).toISOString(),errorReason:response.status===429?"upstream_rate_limited":"upstream_http_403"};',
  'await fs.writeFile(path.join(stateDirectory,"state.json"), JSON.stringify(next)); return next; }'
].join('\n');

const missionWorker = [
  'import fs from "node:fs/promises"; import path from "node:path";',
  'export async function refreshWikiMissions({root,stateDir,force,limit,fetcher,now}) {',
  'if(force||limit!==6||!root) throw Error("cadence");',
  'const response=await fetcher("https://api.star-citizen.wiki/api/missions/mission-id?version=' + build + '", {signal:AbortSignal.timeout(500)});',
  'if(!response.ok) throw Error("test expected success");',
  'const dir=path.join(stateDir,"missions"); await fs.mkdir(dir,{recursive:true});',
  'const checked_at=new Date(now()).toISOString(); const version="' + build + '";',
  'await fs.writeFile(path.join(dir,version+".json"), JSON.stringify({schema:1,version,checked_at,last_success_at:checked_at,records:{"mission-id":{title:"Mission",checked_at}}}));',
  'return {status:"ready",version,accepted:1}; }'
].join('\n');

async function fixture(t) {
  const temp = path.resolve(os.tmpdir());
  const directory = await fs.mkdtemp(path.join(temp, 'dsa-wiki-production-test-'));
  t.after(async () => {
    assert.equal(path.dirname(directory), temp);
    await fs.rm(directory, { recursive: true, force: true });
  });
  const config = { projectRoot: path.join(directory, 'release'), stateDirectory: path.join(directory, 'ops'),
    productionWiki: { enabled: true, stateDirectory: path.join(directory, 'wiki'), verifyLegacyStopped: false } };
  const shared = config.productionWiki.stateDirectory;
  const missionPath = path.join(shared, 'missions', build + '.json');
  const versionPath = path.join(shared, 'state.json');
  const sources = path.join(config.projectRoot, 'sources', 'releases');
  await Promise.all([fs.mkdir(sources, { recursive: true }), fs.mkdir(path.dirname(missionPath), {recursive:true})]);
  await Promise.all([
    fs.writeFile(path.join(sources, 'catalog.json'), JSON.stringify({ current:'4.10.3', entries:[{ version:'4.10.3',
      state:'released', build, source_url:'https://robertsspaceindustries.com/en/comm-link/Patch-Notes/21429-Alpha' }] })),
    fs.writeFile(path.join(config.projectRoot, 'wiki-version-refresh.mjs'), versionWorker),
    fs.writeFile(path.join(config.projectRoot, 'wiki-mission-refresh.mjs'), missionWorker)
  ]);
  const save = (filename, doc) => fs.writeFile(filename, JSON.stringify(doc));
  return { config, versionPath, missionPath, shared, save };
}

test('preview, disabled states and either worker backoff make no requests', async t => {
  const f = await fixture(t);
  const deps = { now: () => timestamp, fetcher:noCalls };
  const { wikiVersion, wikiMissions } = createProductionWiki(f.config, deps);
  assert.equal((await wikiVersion(run('preview'))).status, 'pending');
  await f.save(f.versionPath, { schema:1, status:'current', checkedAt:at(timestamp-7*3600_000), successfulAt:at(timestamp-7*3600_000) });
  assert.equal((await wikiVersion(run('preview'))).status, 'unchanged');
  assert.equal((await createProductionWiki({ ...f.config, productionWiki:null }, deps).wikiVersion(run('apply'))).status, 'pending');
  assert.equal((await createProductionWiki({ ...f.config, productionWiki:{ enabled:true, stateDirectory:f.config.projectRoot } }, deps)
    .wikiVersion(run('apply'))).status, 'failed');
  await f.save(f.missionPath, { schema:1, version:build, checked_at:at(timestamp-2*3600_000), last_success_at:at(timestamp-26*3600_000),
    retry_at:at(timestamp+8*3600_000), last_attempt:{reason:'Wiki API HTTP 429'} });
  const version = await wikiVersion(run('apply'));
  assert.equal(version.status, 'backoff');
  assert.equal(version.metrics.retryAt, at(timestamp+8*3600_000));
  assert.equal(version.metrics.retryReason, 'Wiki API HTTP 429');
  assert.equal((await wikiMissions(run('apply'))).status, 'backoff');
});

test('independent Wiki errors retain their own reason and deadline without a request', async t => {
  const f = await fixture(t);
  await f.save(f.versionPath, { schema: 1, errorReason: 'invalid_next_page', retryAt: at(timestamp + 3600_000) });
  await f.save(f.missionPath, { schema: 1, version: build, retry_at: at(timestamp + 7200_000),
    last_attempt: { reason: 'fetch failed' } });
  const { wikiVersion, wikiMissions } = createProductionWiki(f.config, { now: () => timestamp, fetcher: noCalls });
  const version = await wikiVersion(run('apply'));
  const missions = await wikiMissions(run('apply'));
  assert.equal(version.metrics.retryReason, 'invalid_next_page');
  assert.equal(version.metrics.retryAt, at(timestamp + 3600_000));
  assert.equal(missions.metrics.retryReason, 'fetch failed');
  assert.equal(missions.metrics.retryAt, at(timestamp + 7200_000));
});

test('only pinned reused workers update their original cache paths and enforce freshness', async t => {
  const f = await fixture(t);
  const calls = [];
  const { wikiVersion, wikiMissions } = createProductionWiki(f.config, { now: () => timestamp,
    fetcher:(url, {signal, redirect}) => { calls.push(url.pathname); assert.ok(signal); assert.equal(redirect,'error'); return Response.json({}); } });
  assert.equal((await wikiVersion(run('apply'))).status, 'changed');
  const missions = await wikiMissions(run('apply'));
  assert.equal(missions.status, 'changed', JSON.stringify(missions));
  assert.equal(missions.online, false);
  assert.equal(missions.changes[0].entry, 'mission-id');
  assert.equal(missions.metrics.successfulAt, at(timestamp));
  assert.equal((await wikiVersion(run('apply'))).status, 'unchanged');
  assert.equal((await wikiMissions(run('apply'))).status, 'unchanged');
  assert.deepEqual(calls, ['/api/game-versions','/api/missions/mission-id']);
  assert.equal(JSON.parse(await fs.readFile(f.missionPath,'utf8')).version, build);
  await assert.rejects(fs.stat(f.config.stateDirectory), { code:'ENOENT' });
});

test('HTTP 429 persists a shared gate and awaits the longer retained retry', async t => {
  const f = await fixture(t);
  let calls = 0, clock = timestamp;
  const { wikiVersion, wikiMissions } = createProductionWiki(f.config, { now: () => clock,
    fetcher:() => { calls++; return new Response(null, {status:429, headers:{'Retry-After':'36000'}}); } });
  assert.equal((await wikiVersion(run('apply'))).status, 'failed');
  clock += 3600_000;
  assert.equal((await wikiMissions(run('apply'))).status, 'backoff');
  assert.equal(calls,1);
  const gate = JSON.parse(await fs.readFile(path.join(f.shared,'.dsa-ops-wiki-backoff.json'),'utf8'));
  assert.equal(gate.status,429);
  assert.equal(gate.retryAt,at(timestamp+10*3600_000));
});

test('cancellation aborts the in-progress fetch and issues no second request', async t => {
  const f = await fixture(t);
  let started;
  const fetching = new Promise(res => { started = res; });
  const adapter = createProductionWiki(f.config, { now: () => timestamp, fetcher:(_url,{signal}) => new Promise((resolve,reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), {once:true});
    started();
  }) });
  const controller = new AbortController();
  const action=adapter.wikiVersion({mode:'apply',signal:controller.signal});
  await fetching;
  controller.abort();
  await assert.rejects(action,{name:'AbortError'});
  await assert.rejects(fs.stat(f.versionPath),{code:'ENOENT'});
});

test('cached pagination diagnostics explain scope or page sequence while respecting backoff with no requests', async t => {
  const f = await fixture(t);
  const adapter = createProductionWiki(f.config, { now: () => timestamp, fetcher: noCalls });
  const cases = [
    [{ operation:'pagination', endpoint:'/api/items', expectedPage:8, reason:'scope_conflict', scope:'version' }, /核验范围（固定构建）/],
    [{ operation:'pagination', endpoint:'/api/game-versions', expectedPage:2, reason:'page_sequence' }, /页码与预期页序不符/],
  ];
  for (const [errorContext, expected] of cases) {
    await f.save(f.versionPath, { schema:1, errorReason:'invalid_next_page', retryAt:at(timestamp+3600_000),
      successfulAt:at(timestamp-10*3600_000), errorContext });
    const result = await adapter.wikiVersion(run('apply'));
    assert.equal(result.status,'backoff');
    assert.equal(result.metrics.retryReason,'invalid_next_page');
    assert.equal(result.metrics.successfulAt,at(timestamp-10*3600_000));
    assert.deepEqual(result.metrics.errorContext,errorContext);
    assert.equal(result.verification[0].status,'backoff');
    assert.match(result.verification[0].detail,expected);
    assert.match(result.verification[0].detail,new RegExp('预期第 '+errorContext.expectedPage+' 页'));
    assert.match(result.verification[0].detail,/退避结束后的正常轮次确认/);
  }
});

test('pagination diagnostics expose only allowed fields and discard untrusted URLs or malformed enums', async t => {
  const f = await fixture(t);
  const adapter = createProductionWiki(f.config, { now: () => timestamp, fetcher: noCalls });
  const good = { operation:'pagination', endpoint:'/api/game-versions', expectedPage:2, reason:'origin' };
  await f.save(f.versionPath, { schema:1, errorReason:'invalid_next_page', retryAt:at(timestamp+3600_000),
    errorContext:{...good,rawNext:'https://private.invalid/?token=secret-value',scope:'token=secret-value',password:'secret-value'} });
  const safe = await adapter.wikiVersion(run('apply'));
  assert.deepEqual(safe.metrics.errorContext,good);
  assert.doesNotMatch(JSON.stringify(safe),/private\.invalid|secret-value|password/);
  for (const errorContext of [
    {...good,endpoint:'https://private.invalid/api/game-versions?token=secret-value'},
    {...good,endpoint:'/api/game-versions?token=secret-value'},
    {...good,endpoint:'/api/../../private'},
    {...good,endpoint:'/api/game-versions/5.0.0-PTU.1/changelog/changes'},
    {...good,expectedPage:'2'}, {...good,expectedPage:0}, {...good,expectedPage:601},
    {...good,reason:'secret-value'}, {...good,reason:['origin']},
    {...good,reason:'scope_conflict',scope:'authorization'},
  ]) {
    await f.save(f.versionPath, { schema:1, errorReason:'invalid_next_page', retryAt:at(timestamp+3600_000),errorContext });
    const skipped = await adapter.wikiVersion(run('apply'));
    assert.equal(skipped.status,'backoff');
    assert.equal(Object.hasOwn(skipped.metrics,'errorContext'),false);
    assert.doesNotMatch(JSON.stringify(skipped),/private\.invalid|secret-value|authorization|PTU|分页诊断/);
  }
});

test('new pagination failures pass safe diagnostics while successful collection clears earlier context', async t => {
  const f = await fixture(t);
  const errorContext = { operation:'pagination', endpoint:'/api/game-versions/'+build+'/changelog/changes',
    expectedPage:3,reason:'scope_conflict',scope:'page[size]',currentPage:2,
    pageParameters:[{key:'page[number]',values:[2,3]}] };
  const collected = { schema:1,status:'stale',checkedAt:at(timestamp),retryAt:at(timestamp+3600_000),
    errorReason:'invalid_next_page',errorContext:{...errorContext,rawNext:'https://private.invalid?token=secret-value'} };
  await fs.writeFile(path.join(f.config.projectRoot,'wiki-version-refresh.mjs'),
    'export async function refreshWikiVersions(){return '+JSON.stringify(collected)+';}');
  const failed = await createProductionWiki(f.config, { now:()=>timestamp,fetcher:noCalls }).wikiVersion(run('apply'));
  assert.equal(failed.status,'failed');
  assert.deepEqual(failed.metrics.errorContext,errorContext);
  assert.match(failed.verification[0].detail,/核验范围（每页数量）/);
  assert.doesNotMatch(JSON.stringify(failed),/private\.invalid|secret-value|rawNext/);

  const second = await fixture(t);
  await second.save(second.versionPath,{schema:1,status:'stale',errorReason:'invalid_next_page',errorContext,
    checkedAt:at(timestamp-7*3600_000),successfulAt:at(timestamp-8*3600_000),retryAt:at(timestamp-1)});
  const success = await createProductionWiki(second.config,{now:()=>timestamp,fetcher:()=>Response.json({})}).wikiVersion(run('apply'));
  assert.equal(success.status,'changed');
  assert.equal(Object.hasOwn(success.metrics,'errorContext'),false);
  assert.doesNotMatch(success.verification[0].detail,/分页诊断/);
});

test('numeric page sequences explain the retained-current failure without requests or a recovery claim', async t=>{
  const f=await fixture(t);
  const context={operation:'pagination',endpoint:'/api/game-versions/'+build+'/changelog/changes',
    expectedPage:3,currentPage:2,reason:'duplicate_page',
    pageParameters:[{key:'page[number]',values:[2,3]},{key:'page',values:[3]}]};
  await f.save(f.versionPath,{schema:1,errorReason:'invalid_next_page',errorContext:context,
    successfulAt:at(timestamp-8*3600_000),retryAt:at(timestamp+3600_000)});
  const result=await createProductionWiki(f.config,{now:()=>timestamp,fetcher:noCalls}).wikiVersion(run('apply'));
  assert.equal(result.status,'backoff');
  assert.deepEqual(result.metrics.errorContext,context);
  assert.match(result.verification[0].detail,/已校验当前第 2 页/);
  assert.match(result.verification[0].detail,/page\[number\]=\[2,3\]，page=\[3\]/);
  assert.match(result.verification[0].detail,/退避结束后的正常轮次确认/);
  assert.doesNotMatch(result.verification[0].detail,/已恢复|核验通过/);
  assert.equal(result.metrics.successfulAt,at(timestamp-8*3600_000));
});

test('page diagnostics strip extra fields and reject dirty parameter shapes, keys, counts and values',async t=>{
  const f=await fixture(t);
  const adapter=createProductionWiki(f.config,{now:()=>timestamp,fetcher:noCalls});
  const base={operation:'pagination',endpoint:'/api/game-versions',expectedPage:3,reason:'duplicate_page'};
  const safe={...base,currentPage:2,pageParameters:[{key:'page',values:[2,3]}]};
  await f.save(f.versionPath,{schema:1,errorReason:'invalid_next_page',retryAt:at(timestamp+3600_000),
    errorContext:{...safe,rawNext:'https://private.invalid?token=secret-value',
      pageParameters:[{key:'page',values:[2,3],sourceUrl:'https://private.invalid?token=secret-value'}]}});
  const accepted=await adapter.wikiVersion(run('apply'));
  assert.deepEqual(accepted.metrics.errorContext,safe);
  assert.doesNotMatch(JSON.stringify(accepted),/private\.invalid|secret-value/);
  assert.doesNotMatch(JSON.stringify(accepted.metrics.errorContext),/sourceUrl/);
  for(const pageParameters of [
    {page:[2,3]},[],[{key:'authorization',values:[2,3]}],
    [{key:'page',values:[2,3]},{key:'page',values:[2,3]}],
    [{key:'page',values:[2,3]},{key:'page[number]',values:[3]},{key:'page',values:[3]}],
    [{key:'page',values:[]}],[{key:'page',values:Array(9).fill(2)}],
    [{key:'page',values:['2','3']}],[{key:'page',values:[2,'secret-value']}],
    [{key:'page',values:[0,3]}],[{key:'page',values:[2,601]}],
    [{key:'page',values:[2,3.5]}],[{key:'page',values:[null,3]}],
  ]){
    await f.save(f.versionPath,{schema:1,errorReason:'invalid_next_page',retryAt:at(timestamp+3600_000),
      errorContext:{...base,pageParameters}});
    const result=await adapter.wikiVersion(run('apply'));
    assert.deepEqual(result.metrics.errorContext,base);
    assert.doesNotMatch(JSON.stringify(result),/secret-value|authorization|页码参数 page/);
  }
  for(const currentPage of ['2',0,3,600,2.5,null]){
    await f.save(f.versionPath,{schema:1,errorReason:'invalid_next_page',retryAt:at(timestamp+3600_000),
      errorContext:{...base,currentPage}});
    const result=await adapter.wikiVersion(run('apply'));
    assert.deepEqual(result.metrics.errorContext,base);
    assert.doesNotMatch(result.verification[0].detail,/已校验当前第/);
  }
});

test('non-pagination failures retain original handling even when their cache contains pagination-shaped data', async t => {
  const f = await fixture(t);
  await f.save(f.versionPath,{schema:1,errorReason:'upstream_rate_limited',retryAt:at(timestamp+3600_000),
    errorContext:{operation:'pagination',endpoint:'/api/game-versions',expectedPage:2,reason:'page_sequence'} });
  const result = await createProductionWiki(f.config,{now:()=>timestamp,fetcher:noCalls}).wikiVersion(run('apply'));
  assert.equal(result.status,'backoff');
  assert.equal(result.metrics.retryReason,'upstream_rate_limited');
  assert.equal(Object.hasOwn(result.metrics,'errorContext'),false);
  assert.doesNotMatch(result.verification[0].detail,/分页诊断/);
});


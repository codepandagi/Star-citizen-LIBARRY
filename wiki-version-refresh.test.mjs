import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {join, resolve, sep} from 'node:path';
import test from 'node:test';
import {readWikiVersionDiff, refreshWikiVersions, wikiNextPageUrl} from './wiki-version-refresh.mjs';

const OLD = '4.10.2-LIVE.12881860';
const NEXT = '4.10.3-LIVE.13200000';
const VEHICLE_ID = '3e4de942-5611-4f88-a151-89fb6bf6cd26';
const SECOND_VEHICLE_ID = '7aee5ee0-83ec-466a-8472-70cf5c06e410';
const ITEM_ID = '5fab5c62-0f8e-4d59-b30c-55e459d99a29';
const RELEASES = [
  {code:NEXT,channel:'live',released_at:'2026-11-13T00:00:00Z'},
  {code:OLD,channel:'live',released_at:'2026-10-09T00:00:00Z'},
];

async function workspace(t) {
  const base = resolve('work');
  await mkdir(base,{recursive:true});
  const root = await mkdtemp(join(base,'dsa-wiki-version-'));
  t.after(async()=>{
    assert(root.startsWith(base + sep) && root !== base);
    await rm(root,{recursive:true,force:true});
  });
  await mkdir(join(root,'sources/releases'),{recursive:true});
  return root;
}

async function catalog(root, build = OLD) {
  const version = build.split('-')[0];
  await writeFile(join(root,'sources/releases/catalog.json'),JSON.stringify({
    current:version,entries:[{version,build,state:'released',source_url:'https://robertsspaceindustries.com/comm-link/Patch-Notes/example'}],
  }));
}

function page(data) {
  return Response.json({data,links:{next:null},meta:{total:data.length,current_page:1,last_page:1}});
}

function twoPages(url, records, next) {
  const current_page = Number(url.searchParams.get('page[number]') ?? 1);
  return Response.json({data:[records[current_page - 1]],links:{next:current_page === 1 ? next : null},
    meta:{total:records.length,current_page,last_page:records.length}});
}

function fixture(options = {}) {
  const requests = [];
  const fetcher = async href=>{
    const url = new URL(href);
    requests.push(url);
    if (options.limited) return Response.json({}, {status:429,headers:{'Retry-After':'90'}});
    if (url.pathname === '/api/game-versions') {
      if (options.versionNext) return twoPages(url, RELEASES, options.versionNext);
      return page(options.versions ?? RELEASES);
    }
    if (url.pathname.endsWith('/changelog/changes')) return page([]);
    if (url.pathname.endsWith('/changelog')) {
      const code = url.pathname.split('/')[3];
      return Response.json({data:{from_version:{code:code===NEXT?OLD:'4.9.0-LIVE.12232306'},to_version:{code},summary:[]}});
    }
    const build = url.searchParams.get('version');
    assert(BUILD_FIXTURE.has(build));
    if (url.pathname === '/api/vehicles') {
      const record = {uuid:VEHICLE_ID,version:options.wrongBuild && build===NEXT?OLD:build,
        name:'Avenger Stalker',cargo_capacity:build===NEXT?2:0};
      if (options.incomplete && build===NEXT) {
        return Response.json({data:[record],links:{next:null},meta:{total:2,current_page:1,last_page:2}});
      }
      if (options.vehicleNext) {
        const second = {...record,uuid:SECOND_VEHICLE_ID,name:'Second vehicle'};
        return twoPages(url,[record,second],options.vehicleNext);
      }
      return page([record]);
    }
    if (url.pathname === '/api/items') return page(build===OLD?[{uuid:ITEM_ID,version:build,name:'Example item',mass:3}]:[]);
    if (url.pathname === '/api/missions') assert.equal(url.searchParams.get('filter[grouped]'),'false');
    return page([]);
  };
  return {requests,fetcher};
}

const BUILD_FIXTURE = new Set([OLD,NEXT]);
const noWait = async()=>{};

test('unconfirmed newer Wiki build stays a candidate until the DSA RSI catalog confirms it',async t=>{
  const root = await workspace(t);
  await catalog(root);
  const mock = fixture();
  const first = await refreshWikiVersions({root,fetcher:mock.fetcher,wait:noWait});
  assert.equal(first.status,'candidate');
  assert.equal(first.confirmedBuild,OLD);
  assert.deepEqual(first.candidates.map(row=>row.build),[NEXT]);
  assert.equal((await readWikiVersionDiff(root,NEXT)).status,'not_available');
  assert(!mock.requests.some(url=>url.pathname === '/api/vehicles'));

  await catalog(root,NEXT);
  const second = await refreshWikiVersions({root,fetcher:mock.fetcher,force:true,wait:noWait});
  assert.equal(second.status,'updated');
  const preview = await readWikiVersionDiff(root,NEXT);
  assert.equal(preview.fromBuild,OLD);
  assert.equal(preview.toBuild,NEXT);
  assert.deepEqual(preview.counts,{added:0,changed:1,pending:1});
  assert.equal(preview.wikiChangelog.count,0);
  assert.deepEqual(preview.rows[0].changes,[{key:'cargo_capacity',before:0,after:2}]);
  assert.equal(preview.rows[1].reason,'entity_missing');
  const saved = JSON.parse(await readFile(join(root,'sources/wiki-refresh/snapshots',NEXT+'.json'),'utf8'));
  assert.equal(saved.collections.vehicle[0].id,VEHICLE_ID);
});

test('pagination links may use legacy page and omit query scope; requests retain canonical build and filters',async t=>{
  const root = await workspace(t);
  await catalog(root);
  await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait});
  await catalog(root,NEXT);
  const mock = fixture({versionNext:'?page=2&extra=ignored',vehicleNext:'/api/vehicles?page%5Bnumber%5D=2'});
  const refreshed = await refreshWikiVersions({root,fetcher:mock.fetcher,force:true,wait:noWait});
  assert.equal(refreshed.status,'updated');
  assert.equal(refreshed.confirmedBuild,NEXT);
  assert.deepEqual(mock.requests.filter(url=>url.searchParams.get('page[number]') === '2').map(url=>[
    url.pathname, Object.fromEntries(url.searchParams),
  ]), [
    ['/api/game-versions', {'filter[channel]':'live','page[size]':'100','page[number]':'2'}],
    ['/api/vehicles', {version:OLD,'page[size]':'30','page[number]':'2'}],
    ['/api/vehicles', {version:NEXT,'page[size]':'30','page[number]':'2'}],
  ]);
  const nextSnapshot = JSON.parse(await readFile(join(root,'sources/wiki-refresh/snapshots',NEXT+'.json'),'utf8'));
  assert.deepEqual(nextSnapshot.collections.vehicle.map(vehicle=>vehicle.id),[VEHICLE_ID,SECOND_VEHICLE_ID]);
});

test('conflicting pagination links stop at the latest cached snapshot',async t=>{
  const unsafe = [
    ['off-site','https://example.com/api/game-versions?page=2'],
    ['wrong endpoint','/api/vehicles?page=2'],
    ['wrong sequence','?page=3'],
    ['conflicting aliases','?page=2&page%5Bnumber%5D=3'],
    ['conflicting duplicate page number','?page=2&page=3'],
    ['changed filter','?page=2&filter%5Bchannel%5D=ptu'],
    ['changed page size','?page=2&page%5Bsize%5D=30'],
    ['duplicate scope','?page=2&filter%5Bchannel%5D=live&filter%5Bchannel%5D=ptu'],
  ];
  for (const [name,versionNext] of unsafe) {
    await t.test(name, async t=>{
      const root = await workspace(t);
      await catalog(root);
      const success = await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait});
      const mock = fixture({versionNext});
      const failed = await refreshWikiVersions({root,fetcher:mock.fetcher,force:true,wait:noWait});
      assert.equal(failed.status,'stale');
      assert.equal(failed.errorReason,'invalid_next_page');
      assert.equal(failed.successfulAt,success.successfulAt);
      assert.equal(mock.requests.length,1);
    });
  }
});

for (const [fault,reason] of [['wrongBuild','mismatched_build'],['incomplete','incomplete_pagination']]) {
  test(`a ${fault} response preserves the last successful state`,async t=>{
    const root = await workspace(t);
    await catalog(root);
    const success = await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait});
    await catalog(root,NEXT);
    const failed = await refreshWikiVersions({root,fetcher:fixture({[fault]:true}).fetcher,force:true,wait:noWait});
    assert.equal(failed.status,'stale');
    assert.equal(failed.errorReason,reason);
    assert.equal(failed.successfulAt,success.successfulAt);
    assert.equal(failed.confirmedBuild,OLD);
    await assert.rejects(readFile(join(root,'sources/wiki-refresh/snapshots',NEXT+'.json')), {code:'ENOENT'});
  });
}

test('Retry-After guards manual refresh and expiry allows retry before the regular cadence',async t=>{
  const root = await workspace(t);
  await catalog(root);
  let time = Date.parse('2026-11-12T02:00:00Z');
  const now = ()=>time;
  const limited = fixture({limited:true});
  const refresh = options=>refreshWikiVersions({root,now,wait:noWait,...options});
  const result = await refresh({fetcher:limited.fetcher});
  assert.equal(result.errorReason,'upstream_rate_limited');
  assert.equal(Date.parse(result.retryAt)-time,90000);
  assert.equal((await refresh({fetcher:limited.fetcher,force:true})).status,'skipped');
  time += 90000;
  const recovered = await refresh({fetcher:fixture({versions:[RELEASES[1]]}).fetcher});
  assert.equal(recovered.status,'current');
  const sample = await readWikiVersionDiff(root,OLD,{sample:true});
  assert.equal(sample.status,'sample');
  assert.deepEqual(sample.counts,{added:1,changed:1,pending:1});
});

test('a new release reads the packaged cache and writes updates to the shared state directory',async t=>{
  const root = await workspace(t);
  const nextRelease = await workspace(t);
  const stateDirectory = join(root,'persistent');
  const options = {stateDirectory};
  const packaged = join(root,'sources/wiki-refresh');
  const now = () => Date.parse('2026-11-13T01:00:00Z');
  const seed = JSON.stringify({schema:1,status:'current',confirmedBuild:OLD,baselineBuild:OLD});
  await mkdir(join(packaged,'snapshots'),{recursive:true});
  await writeFile(join(packaged,'state.json'),seed);
  await writeFile(join(packaged,'snapshots',OLD+'.json'),JSON.stringify({schema:1,build:OLD,collections:{
    vehicle:[{id:VEHICLE_ID,name:'Avenger Stalker',url:null,fields:{cargo_capacity:0}}],item:[],mission:[],blueprint:[],
  }}));
  await catalog(root,NEXT);
  assert.equal((await readWikiVersionDiff(root,OLD,options)).status,'current');

  const mock = fixture();
  const result = await refreshWikiVersions({root,...options,fetcher:mock.fetcher,now,wait:noWait});
  assert.equal(result.status,'updated');
  assert(!mock.requests.some(url=>url.searchParams.get('version')===OLD));
  assert.equal(await readFile(join(packaged,'state.json'),'utf8'),seed);
  await assert.rejects(readFile(join(packaged,'snapshots',NEXT+'.json')), {code:'ENOENT'});
  await assert.rejects(readFile(join(stateDirectory,'refresh.lock')), {code:'ENOENT'});
  assert.equal(JSON.parse(await readFile(join(stateDirectory,'snapshots',NEXT+'.json'),'utf8')).build,NEXT);

  const preview = await readWikiVersionDiff(nextRelease,NEXT,options);
  assert.equal(preview.status,'updated');
  assert.deepEqual(preview.rows[0].changes,[{key:'cargo_capacity',before:0,after:2}]);
});

test('an explicit first page does not conflict with later canonical or legacy page numbers',()=>{
  for(const initial of ['page%5Bnumber%5D=1','page=1']) {
    const first=new URL(`https://api.star-citizen.wiki/api/missions?version=${OLD}&filter%5Bgrouped%5D=false&page%5Bsize%5D=100&${initial}`);
    for(const next of ['?page=2','?page%5Bnumber%5D=2','?page=2&page%5Bnumber%5D=2']){
      const result=wikiNextPageUrl(next,first,2);
      assert.equal(result.origin,first.origin);
      assert.equal(result.pathname,first.pathname);
      assert.equal(result.searchParams.get('version'),OLD);
      assert.equal(result.searchParams.get('filter[grouped]'),'false');
      assert.equal(result.searchParams.get('page[size]'),'100');
      assert.equal(result.searchParams.get('page[number]'),'2');
      assert.equal(result.searchParams.has('page'),false);
    }
  }
});

test('identical page and scope duplicates normalize to one canonical third-page request',()=>{
  const first=new URL(`https://api.star-citizen.wiki/api/missions?version=${OLD}&filter%5Bgrouped%5D=false&page%5Bsize%5D=100`);
  const links=[
    '?page=3&page=3',
    '?page%5Bnumber%5D=3&page%5Bnumber%5D=3',
    `?page=3&page=3&page%5Bnumber%5D=3&version=${OLD}&version=${OLD}&filter%5Bgrouped%5D=false&filter%5Bgrouped%5D=false&page%5Bsize%5D=100&page%5Bsize%5D=100`,
  ];
  for(const link of links){
    const normalized=wikiNextPageUrl(link,first,3);
    assert.equal(normalized.origin,first.origin);
    assert.equal(normalized.pathname,first.pathname);
    assert.deepEqual([...normalized.searchParams],[
      ['version',OLD],['filter[grouped]','false'],['page[size]','100'],['page[number]','3'],
    ]);
  }
  const versions=new URL('https://api.star-citizen.wiki/api/game-versions?filter%5Bchannel%5D=live&page%5Bsize%5D=100');
  assert.equal(wikiNextPageUrl('?page=3&page=3&filter%5Bchannel%5D=live&filter%5Bchannel%5D=live',versions,3)
    .searchParams.getAll('filter[channel]').length,1);
});

test('third-page normalization still rejects different duplicate values and every changed request scope',()=>{
  const first=new URL(`https://api.star-citizen.wiki/api/missions?version=${OLD}&filter%5Bgrouped%5D=false&page%5Bsize%5D=100`);
  for(const next of [
    '?page=2&page=3',
    '?page%5Bnumber%5D=3&page%5Bnumber%5D=4',
    '?page=3&page%5Bnumber%5D=2',
    '?page=03&page=03',
    `?page=3&version=${OLD}&version=${NEXT}`,
    '?page=3&filter%5Bgrouped%5D=false&filter%5Bgrouped%5D=true',
    '?page=3&page%5Bsize%5D=100&page%5Bsize%5D=30',
    'https://other.invalid/api/missions?page=3&page=3',
    '/api/items?page=3&page=3',
  ])assert.throws(()=>wikiNextPageUrl(next,first,3),{message:'invalid_next_page'});
});

test('full collection reaches the third page after identical duplicates without bypassing an existing retry',async t=>{
  const root=await workspace(t);
  await catalog(root);
  let time=Date.parse('2026-11-20T08:00:00Z');
  const now=()=>time;
  const successful=await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait,now});
  const malformed=fixture({versionNext:'?page=2&page=3'});
  const failed=await refreshWikiVersions({root,fetcher:malformed.fetcher,wait:noWait,now,force:true});
  assert.equal(failed.status,'stale');
  assert.equal(failed.successfulAt,successful.successfulAt);
  const mock=fixture(),requests=[];
  const rows=[...RELEASES,{code:'4.10.1-LIVE.12650677',channel:'live',released_at:'2026-10-01T00:00:00Z'}];
  const fetcher=async href=>{
    const url=new URL(href);
    requests.push(url);
    if(url.pathname!=='/api/game-versions')return mock.fetcher(href);
    const current=Number(url.searchParams.get('page[number]')||1);
    const next=current<3?`?page%5Bnumber%5D=${current+1}&page%5Bnumber%5D=${current+1}&filter%5Bchannel%5D=live&filter%5Bchannel%5D=live&page%5Bsize%5D=100&page%5Bsize%5D=100`:null;
    return Response.json({data:[rows[current-1]],links:{next},meta:{total:3,current_page:current,last_page:3}});
  };
  assert.equal((await refreshWikiVersions({root,fetcher,wait:noWait,now})).status,'skipped');
  assert.equal(requests.length,0,'normalization must not bypass retained retry expiry');
  time=Date.parse(failed.retryAt);
  const recovered=await refreshWikiVersions({root,fetcher,wait:noWait,now});
  assert.equal(recovered.status,'candidate');
  assert.equal(recovered.successfulAt,new Date(time).toISOString());
  assert.equal(Object.hasOwn(recovered,'errorContext'),false);
  const pages=requests.filter(url=>url.pathname==='/api/game-versions');
  assert.deepEqual(pages.map(url=>url.searchParams.get('page[number]')||'1'),['1','2','3']);
  for(const request of pages.slice(1)){
    assert.equal(request.searchParams.getAll('page[number]').length,1);
    assert.deepEqual(request.searchParams.getAll('filter[channel]'),['live']);
    assert.deepEqual(request.searchParams.getAll('page[size]'),['100']);
  }
});

test('pagination errors keep a precise safe reason without reflecting rejected addresses or secrets',()=>{
  const first=new URL(`https://api.star-citizen.wiki/api/vehicles?version=${OLD}&page%5Bsize%5D=30`);
  const cases=[
    ['https://user:secret-token@api.star-citizen.wiki/api/vehicles?page=2','credentials'],
    ['https://other.invalid/api/vehicles?page=2&access_token=secret-token','origin'],
    ['/api/items?page=2','endpoint'],
    ['?page=2&page=3','duplicate_page'],
    ['?access_token=secret-token','missing_page'],
    ['?page=3','page_sequence'],
    ['?page=2&version=untrusted-secret-token','scope_conflict'],
  ];
  for(const [next,reason] of cases){
    assert.throws(()=>wikiNextPageUrl(next,first,2),error=>{
      assert.equal(error.message,'invalid_next_page');
      assert.equal(error.context.operation,'pagination');
      assert.equal(error.context.endpoint,'/api/vehicles');
      assert.equal(error.context.expectedPage,2);
      assert.equal(error.context.reason,reason);
      if(reason==='scope_conflict')assert.equal(error.context.scope,'version');
      assert.doesNotMatch(JSON.stringify(error.context),/secret-token|other\.invalid|access_token/);
      return true;
    });
  }
});

test('a failed page records bounded diagnostics, preserves good data and still observes retry expiry',async t=>{
  const root=await workspace(t);
  await catalog(root);
  let time=Date.parse('2026-11-20T08:00:00Z');
  const now=()=>time;
  const success=await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait,now});
  const mock=fixture({versionNext:'https://other.invalid/api/game-versions?page=2&token=do-not-save'});
  const failed=await refreshWikiVersions({root,fetcher:mock.fetcher,wait:noWait,now,force:true});
  assert.equal(failed.status,'stale');
  assert.equal(failed.successfulAt,success.successfulAt);
  assert.equal(failed.confirmedBuild,success.confirmedBuild);
  assert.deepEqual(failed.errorContext,{operation:'pagination',endpoint:'/api/game-versions',expectedPage:2,reason:'origin'});
  assert.equal((await readWikiVersionDiff(root,OLD)).errorContext.reason,'origin');
  assert.doesNotMatch(await readFile(join(root,'sources/wiki-refresh/state.json'),'utf8'),/other\.invalid|do-not-save|token=/);
  const calls=mock.requests.length;
  assert.equal((await refreshWikiVersions({root,fetcher:mock.fetcher,wait:noWait,now,force:true})).status,'skipped');
  assert.equal(mock.requests.length,calls);
  time=Date.parse(failed.retryAt);
  const recovered=await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait,now});
  assert.notEqual(recovered.status,'stale');
  assert.equal(Object.hasOwn(recovered,'errorContext'),false);
  assert.equal((await readWikiVersionDiff(root,OLD)).errorContext,null);
});

test('only validated consecutive-page metadata permits a retained current page followed by the next page',()=>{
  const first=new URL(`https://api.star-citizen.wiki/api/game-versions/${NEXT}/changelog/changes?page%5Bsize%5D=100`);
  for(const key of ['page','page[number]']){
    const encoded=encodeURIComponent(key);
    const next=`?${encoded}=2&${encoded}=3`;
    assert.throws(()=>wikiNextPageUrl(next,first,3),{message:'invalid_next_page'});
    const normalized=wikiNextPageUrl(next,first,3,{currentPage:2});
    assert.equal(normalized.pathname,first.pathname);
    assert.deepEqual([...normalized.searchParams],[['page[size]','100'],['page[number]','3']]);
    for(const context of [{currentPage:1},{currentPage:'2'},{currentPage:3},{}]){
      assert.throws(()=>wikiNextPageUrl(next,first,3,context),{message:'invalid_next_page'});
    }
  }
  for(const next of [
    '?page=3&page=2', '?page=1&page=3', '?page=2&page=4',
    '?page=2&page=2&page=3', '?page=02&page=3', '?page=2&page%5Bnumber%5D=3',
    '?page%5Bnumber%5D=2&page%5Bnumber%5D=3&page=2',
    '?page=2&page=3&page%5Bsize%5D=10',
    `/api/items?page=2&page=3`,
    `https://other.invalid${first.pathname}?page=2&page=3`,
    `https://user:password@api.star-citizen.wiki${first.pathname}?page=2&page=3`,
  ])assert.throws(()=>wikiNextPageUrl(next,first,3,{currentPage:2}),{message:'invalid_next_page'});
});

test('three complete changelog pages recover after retry expiry when the upstream retains the current page',async t=>{
  // This is the narrow compatibility hypothesis, not evidence of an observed
  // production response. It reproduces the failing endpoint and third-page form.
  for(const key of ['page','page[number]'])await t.test(key,async t=>{
    const root=await workspace(t);
    await catalog(root);
    let time=Date.parse('2026-11-23T00:00:00Z');
    const now=()=>time;
    const first=await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait,now});
    const failed=await refreshWikiVersions({root,fetcher:fixture({versionNext:'?page=2&page=3'}).fetcher,
      wait:noWait,now,force:true});
    assert.equal(failed.status,'stale');
    assert.equal(failed.successfulAt,first.successfulAt);
    await catalog(root,NEXT);
    const mock=fixture(),requests=[],changes=[{id:'first'},{id:'second'},{id:'third'}];
    const fetcher=async href=>{
      const url=new URL(href);requests.push(url);
      if(!url.pathname.endsWith('/changelog/changes'))return mock.fetcher(href);
      const current=Number(url.searchParams.get('page[number]')||1),encoded=encodeURIComponent(key);
      const next=current===1?`?${encoded}=2`:
        current===2?`?${encoded}=2&${encoded}=3`:null;
      return Response.json({data:[changes[current-1]],links:{next},
        meta:{total:3,current_page:current,last_page:3}});
    };
    assert.equal((await refreshWikiVersions({root,fetcher,wait:noWait,now,force:true})).status,'skipped');
    assert.equal(requests.length,0,'even the compatibility path must preserve the current retry window');
    time=Date.parse(failed.retryAt);
    const recovered=await refreshWikiVersions({root,fetcher,wait:noWait,now});
    assert.equal(recovered.status,'updated');
    assert.equal(recovered.wikiChangelog.count,3);
    assert.equal(recovered.baselineBuild,NEXT);
    assert.equal(recovered.successfulAt,new Date(time).toISOString());
    assert.equal(Object.hasOwn(recovered,'errorContext'),false);
    const pages=requests.filter(url=>url.pathname.endsWith('/changelog/changes'));
    assert.deepEqual(pages.map(url=>url.searchParams.get('page[number]')||'1'),['1','2','3']);
    for(const request of pages.slice(1)){
      assert.deepEqual(request.searchParams.getAll('page[number]'),[String(pages.indexOf(request)+1)]);
      assert.equal(request.searchParams.has('page'),false);
      assert.deepEqual(request.searchParams.getAll('page[size]'),['100']);
    }
  });
});

test('compatible links cannot turn repeated data, wrong page metadata or changing totals into success',async t=>{
  for(const fault of ['duplicate_identity','wrong_page','changed_total','short_count'])await t.test(fault,async t=>{
    const root=await workspace(t);await catalog(root);
    const previous=await refreshWikiVersions({root,fetcher:fixture().fetcher,wait:noWait});
    await catalog(root,NEXT);
    const mock=fixture(),requests=[];
    const fetcher=async href=>{
      const url=new URL(href);requests.push(url);
      if(!url.pathname.endsWith('/changelog/changes'))return mock.fetcher(href);
      const current=Number(url.searchParams.get('page[number]')||1);
      return Response.json({data:fault==='short_count'&&current===3?[]:[{id:fault==='duplicate_identity'&&current===3?'change-2':`change-${current}`}],
        links:{next:current<3?`?page=${current}&page=${current+1}`:null},
        meta:{current_page:fault==='wrong_page'&&current===3?2:current,
          total:fault==='changed_total'&&current===3?4:3,last_page:3}});
    };
    const failed=await refreshWikiVersions({root,fetcher,wait:noWait,force:true});
    assert.equal(failed.status,'stale');
    assert.equal(failed.successfulAt,previous.successfulAt);
    assert.equal(failed.baselineBuild,previous.baselineBuild);
    assert.equal(failed.wikiChangelog?.count,previous.wikiChangelog?.count);
    assert.equal(requests.filter(url=>url.pathname.endsWith('/changelog/changes')).length,3);
    await assert.rejects(readFile(join(root,'sources/wiki-refresh/snapshots',NEXT+'.json')),{code:'ENOENT'});
  });
});

test('page diagnostics retain only bounded numeric values of known page keys',()=>{
  const first=new URL('https://api.star-citizen.wiki/api/game-versions?page%5Bsize%5D=100');
  assert.throws(()=>wikiNextPageUrl('?page=1&page=3&token=do-not-save',first,3,{currentPage:2}),error=>{
    assert.deepEqual(error.context.pageParameters,[{key:'page',values:[1,3]}]);
    assert.equal(error.context.currentPage,2);
    assert.doesNotMatch(JSON.stringify(error.context),/token|do-not-save/);
    return true;
  });
  for(const next of [
    '?page=secret-token&page=3', '?page=0&page=3', '?page=601&page=3',
    '?page=03&page=3', '?page='+Array(9).fill('2').join('&page=')+'&page=3',
  ])assert.throws(()=>wikiNextPageUrl(next,first,3,{currentPage:2}),error=>{
    assert.equal(error.context.pageParameters,undefined);
    assert.doesNotMatch(JSON.stringify(error.context),/secret-token|601|\b03\b/);
    return true;
  });
});

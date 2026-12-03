import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {collectOfficialHeroMedia,createOfficialHeroRefresh,mediaCadence} from './official-hero-refresh.mjs';
import {publishHeroCatalog} from './hero-publisher.mjs';
import {makeJPEG,makeMP4} from './hero-media-inspection-fixtures.mjs';

const main='https://robertsspaceindustries.com',cdn='https://media.robertsspaceindustries.com';
const sha=value=>createHash('sha256').update(value).digest('hex');
const at=Date.parse('2026-11-21T04:00:00Z'),hour=3600000;
const mp4=makeMP4({width:1920,height:1080,duration:14});
const jpeg=makeJPEG({width:1920,height:1080});
const noWait=async()=>{};
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const put=async(file,value)=>{await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,JSON.stringify(value));};
const decode=value=>value.replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,'&');
const bodyUrl=html=>new URL(JSON.parse(decode(html.match(/data-platform-client-props="([^"]+)"/)[1])).routerParams.props.content.htmlUrl,main).href;
async function cachedDocument(name){
 try{return await fs.readFile(new URL(name,import.meta.url),'utf8');}
 catch(error){if(error.code!=='ENOENT')throw error;return fs.readFile(new URL('fixtures/'+name,import.meta.url),'utf8');}
}

async function fixture(t,{event=true,cached=true,instant=at}={}){
 const directory=await fs.mkdtemp(path.join(tmpdir(),'dsa-hero-refresh-'));
 t.after(async()=>{assert.equal(path.dirname(directory),path.resolve(tmpdir()));await fs.rm(directory,{recursive:true,force:true});});
 const projectRoot=path.join(directory,'project'),stateDirectory=path.join(directory,'state'),publishDirectory=path.join(directory,'published');
 await Promise.all([fs.mkdir(path.join(projectRoot,'public'),{recursive:true}),fs.mkdir(stateDirectory),fs.mkdir(publishDirectory)]);
 const old={id:'rsi-1',name:'Manual older recording',type:'video',src:'/hero-media/rsi-1.mp4',poster:'/hero-media/rsi-1.jpg',source_url:cdn+'/legacyasset123/mp4_1920.mp4',source_page:main+'/en/',homepage_current:false};
 const seed={videos:{explore:[old],fleet:[old]},pools:{explore:[{src:'/photography/manual.webp',credit:'Manual credit'}],fleet:[]},manual_label:'keep this'};
 await put(path.join(projectRoot,'public/posters.json'),seed);
 await put(path.join(projectRoot,'media-refresh.config.json'),{enabled:true,interval_hours:168});
 const config={enabled:true,publishDirectory,verifyOrigin:'http://127.0.0.1:8089',max_document_requests:cached?1:4,max_new_videos:6,
  event_sources:event?[{url:main+'/en/iae2956#/schedule/Mirai',starts_on:'2026-11-13',ends_on:'2026-11-27'}]:[]};
 const documents=new Map();
 for(const [shellName,bodyName,url] of [['home.html','home-body.html',main+'/en/'],['iae.html','iae-body.html',main+'/en/iae2956']]){
  const html=await cachedDocument(shellName);
  documents.set(url,html);documents.set(bodyUrl(html),await cachedDocument(bodyName));
 }
 const checkedAt=new Date(instant-hour).toISOString();
 await put(path.join(stateDirectory,'rsi-source-state.json'),{robots:'User-agent: *\nDisallow: /media/\n',robotsAt:checkedAt,retryAt:null});
 await put(path.join(stateDirectory,'hero-source-state.json'),{hosts:{[cdn]:{robots:'User-agent: *\nAllow: /\n',robotsAt:checkedAt}}});
 if(cached)for(const [url,html]of documents)await put(path.join(stateDirectory,'official-event-cache',sha(url)+'.json'),{url,html,checkedAt,htmlSha256:sha(html)});
 const calls=[];
 const fetcher=async(input,init={})=>{
  const url=new URL(input);calls.push({url,init});
  if(url.origin==='http://127.0.0.1:8089'){
   const catalog=await read(path.join(publishDirectory,'catalog.json'));
   if(url.pathname==='/posters.json')return Response.json({videos:catalog.videos});
   const metadata=catalog.assets[url.pathname];assert.ok(metadata,'only catalog-listed assets may be verified');
   assert.equal(init.headers.Range,'bytes=0-31');
   const bytes=await fs.readFile(path.join(publishDirectory,'files',metadata.file));
   return new Response(bytes.subarray(0,32),{status:206,headers:{'content-range':`bytes 0-31/${bytes.length}`}});
  }
  if(documents.has(url.href))return new Response(documents.get(url.href),{headers:{'content-type':'text/html'}});
  if(url.origin===cdn&&url.pathname.endsWith('.mp4'))return new Response(mp4,{headers:{'content-type':'video/mp4'}});
  if((url.origin===main||url.origin===cdn)&&/\.(jpg|jpeg|png|webp)$/.test(url.pathname))return new Response(jpeg,{headers:{'content-type':'image/jpeg'}});
  throw new Error('unexpected mock request '+url.href);
 };
 return {directory,projectRoot,stateDirectory,publishDirectory,config,documents,calls,fetcher,seed,old,checkedAt,instant,
  settings:{projectRoot,stateDirectory,heroMedia:config}};
}
const collect=(f,extra={})=>collectOfficialHeroMedia({...f,now:()=>f.instant,sleep:noWait,...extra});
const context=()=>({mode:'apply',plan:{id:10},signal:AbortSignal.timeout(30000)});

test('BJT event calendar uses 12-hour checks and the quiet period uses 168 hours',()=>{
 const event_sources=[{url:main+'/en/event',starts_on:'2026-11-21',ends_on:'2026-11-22'}];
 assert.equal(mediaCadence({event_sources},Date.parse('2026-11-20T16:00:00Z')).hours,12);
 assert.equal(mediaCadence({event_sources},Date.parse('2026-11-22T16:00:00Z')).hours,168);
 assert.equal(mediaCadence({event_sources:[{...event_sources[0],url:'https://untrusted.invalid'}]},at).hours,168);
 assert.equal(mediaCadence({event_sources:[{...event_sources[0],starts_on:'2026-02-30'}]},at).events.length,0);
});

test('real cached home and event documents yield three current exhibitor and three newest homepage pairs',async t=>{
 const f=await fixture(t),before=await fs.readFile(path.join(f.projectRoot,'public/posters.json'));
 const result=await collect(f);
 assert.equal(result.additions.length,6);
 assert.equal(result.metrics.documentRequests,0);
 assert.equal(result.metrics.robotsRequests,0);
 assert.equal(result.metrics.cacheHits,4);
 assert.equal(result.metrics.assetRequests,12);
 assert.ok(f.calls.every(call=>call.url.origin===cdn||call.url.pathname.startsWith('/i/')));
 const events=result.additions.filter(row=>row.video.event_current),home=result.additions.filter(row=>row.video.homepage_current);
 assert.equal(events.length,3);assert.equal(home.length,3);
 assert.deepEqual(events.map(row=>row.video.discovery.event_belt_label),['NOV 21-22','NOV 20-21','NOV 19-20']);
 assert.deepEqual(home.map(row=>row.video.name),['Intergalactic Aerospace Expo 2956','Drake Marauder','Anvil Liberator']);
 assert.ok(events.every(row=>row.video.source_updated===null&&row.video.event_ends_on==='2026-11-27'));
 for(const row of result.additions){
  assert.equal(row.video.verified,true);assert.equal(row.video.first_seen_at,new Date(at).toISOString());
  assert.deepEqual([row.video.width,row.video.height,row.video.duration],[1920,1080,14]);
  for(const [pathname,asset] of Object.entries(row.assets))assert.equal(sha(row.files[pathname]),asset.sha256);
 }
 assert.deepEqual(await fs.readFile(path.join(f.projectRoot,'public/posters.json')),before);
});

test('current exhibitor choices move with the date rather than a fixed manufacturer',async t=>{
 const f=await fixture(t,{instant:Date.parse('2026-11-22T04:00:00Z')});
 const result=await collect(f);
 assert.deepEqual(result.additions.filter(row=>row.video.event_current).map(row=>row.video.discovery.event_belt_label),['NOV 22-23','NOV 21-22','NOV 20-21']);
});

test('legacy event caches without hash fields are reused and a conflicting hash is never trusted',async t=>{
 const f=await fixture(t);
 for(const [url,html]of f.documents)await put(path.join(f.stateDirectory,'official-event-cache',sha(url)+'.json'),{url,html,checkedAt:f.checkedAt});
 await fs.mkdir(path.join(f.stateDirectory,'hero-source-cache'));
 await put(path.join(f.stateDirectory,'hero-source-cache',sha(main+'/en/')+'.json'),{url:main+'/en/',html:'corrupted',checkedAt:f.checkedAt,sha256:'0'.repeat(64)});
 const result=await collect(f);
 assert.equal(result.metrics.cacheHits,4);assert.equal(result.metrics.documentRequests,0);assert.equal(result.additions.length,6);
});

test('bounded document fetching uses the source metadata and preserves manual seed content',async t=>{
 const f=await fixture(t,{cached:false});
 const result=await collect(f);
 assert.equal(result.metrics.documentRequests,4);assert.equal(result.additions.length,6);
 assert.equal(f.calls.filter(call=>f.documents.has(call.url.href)).length,4);
 assert.deepEqual(await read(path.join(f.projectRoot,'public/posters.json')),f.seed);
 const limited=await fixture(t,{cached:false});limited.config.max_document_requests=1;
 const incomplete=await collect(limited);
 assert.equal(incomplete.metrics.documentRequests,1);assert.equal(incomplete.additions.length,0);assert.ok(incomplete.pending.length);
});

test('main-source refusal stops further main requests and persists the shared gate without changing old media',async t=>{
 const f=await fixture(t,{cached:false});let calls=0;
 const refused=async()=>{calls++;return new Response(null,{status:403});};
 const first=await collect(f,{fetcher:refused});
 assert.equal(calls,1);assert.equal(first.additions.length,0);
 const gate=await read(path.join(f.stateDirectory,'rsi-source-state.json'));
 assert.ok(Date.parse(gate.retryAt)>=at+24*hour);
 await collect(f,{fetcher:async()=>assert.fail('refused source must remain stopped')});
 assert.deepEqual(await read(path.join(f.projectRoot,'public/posters.json')),f.seed);
});

test('existing activity backoff and robots denial prevent new requests for their source',async t=>{
 const f=await fixture(t,{cached:false});
 await put(path.join(f.stateDirectory,'activity-source-state.json'),{hosts:{[main]:{retryAt:new Date(at+hour).toISOString()}}});
 const result=await collect(f,{fetcher:async()=>assert.fail('activity gate must be respected')});
 assert.equal(result.additions.length,0);assert.equal(result.metrics.documentRequests,0);assert.ok(result.metrics.retryAt);
 const denied=await fixture(t);
 await put(path.join(denied.stateDirectory,'hero-source-state.json'),{hosts:{[cdn]:{robots:'User-agent: *\nDisallow: /\n',robotsAt:denied.checkedAt}}});
 const none=await collect(denied,{fetcher:async()=>assert.fail('robots denied assets must not be requested')});
 assert.equal(none.additions.length,0);assert.equal(none.metrics.assetRequests,0);
});

test('binary-content-type challenge pages and HTTP 412 stop the CDN immediately',async t=>{
 for(const type of ['challenge','status']){
  const f=await fixture(t);let calls=0;
  const fetcher=async()=>{calls++;return type==='status'?new Response(null,{status:412}):new Response('<title>Access denied</title>',{headers:{'content-type':'application/octet-stream'}});};
  const result=await collect(f,{fetcher});
  assert.equal(calls,1);assert.equal(result.additions.length,0);assert.ok(result.metrics.retryAt);
  assert.ok(Date.parse((await read(path.join(f.stateDirectory,'hero-source-state.json'))).hosts[cdn].retryAt)>=at+24*hour);
 }
});

test('small posters, unsupported or truncated videos remain pending and never replace older media',async t=>{
 for(const bad of ['small-poster','tiny-video','truncated-video']){
  const f=await fixture(t);
  const fetcher=async(url,init)=>{
   const address=new URL(url);
   if(address.pathname.endsWith('.mp4'))return new Response(bad==='tiny-video'?makeMP4({width:320,height:180,duration:14}):bad==='truncated-video'?mp4.subarray(0,mp4.length-4):mp4);
   return new Response(bad==='small-poster'?makeJPEG({width:165,height:165}):jpeg);
  };
  const result=await collect(f,{fetcher});
  assert.equal(result.additions.length,0);assert.ok(result.pending.length);
  assert.deepEqual(await read(path.join(f.projectRoot,'public/posters.json')),f.seed);
 }
});

test('actual publication reports only accepted pairs and exact maintenance receipts, then reuses the due check',async t=>{
 const f=await fixture(t);
 const adapter=createOfficialHeroRefresh(f.settings,{fetcher:f.fetcher,now:()=>at,sleep:noWait});
 const result=await adapter(context());
 assert.equal(result.status,'changed');assert.equal(result.online,true);assert.equal(result.metrics.added,6);
 assert.equal(result.changes.length,6);assert.ok(result.publications[0].changes.every(row=>row.field==='页面维护修复'));
 const catalog=await read(path.join(f.publishDirectory,'catalog.json'));
 assert.equal(catalog.videos.explore.length,6);
 assert.deepEqual(await read(path.join(f.projectRoot,'public/posters.json')),f.seed);
 const count=f.calls.length,next=await adapter(context());
 assert.equal(next.status,'unchanged');assert.equal(f.calls.length,count);assert.equal(next.publications,undefined);
 assert.equal(next.metrics.nextRunAt,new Date(at+12*hour).toISOString());
});

test('partial publisher rejection announces five verified additions and never the rejected candidate',async t=>{
 const f=await fixture(t);let rejectedId;
 const adapter=createOfficialHeroRefresh(f.settings,{fetcher:f.fetcher,now:()=>at,sleep:noWait,publish:async args=>{
  rejectedId=args.additions[0].video.id;args.additions[0].assets[args.additions[0].video.src].sha256='0'.repeat(64);
  return publishHeroCatalog(args);
 }});
 const result=await adapter(context());
 assert.equal(result.status,'changed');assert.equal(result.metrics.added,5);assert.equal(result.changes.length,5);
 assert.ok(result.changes.every(row=>row.after.id!==rejectedId));assert.equal(result.publications[0].changes.length,5);
 assert.ok(result.verification.some(row=>row.item===rejectedId&&row.status==='pending'));
});

test('all rejected pairs and empty discovery cannot be reported as a successful content change',async t=>{
 const f=await fixture(t);
 const adapter=createOfficialHeroRefresh(f.settings,{fetcher:f.fetcher,now:()=>at,sleep:noWait,publish:async args=>{
  for(const addition of args.additions)addition.assets[addition.video.src].sha256='0'.repeat(64);
  return publishHeroCatalog(args);
 }});
 const result=await adapter(context());
 assert.equal(result.status,'pending');assert.equal(result.online,false);assert.equal(result.metrics.added,0);
 assert.deepEqual(result.changes,[]);assert.deepEqual(result.publications,[]);
 await assert.rejects(fs.stat(path.join(f.publishDirectory,'catalog.json')),{code:'ENOENT'});
 const empty=await fixture(t,{event:false,cached:false});
 empty.config.max_document_requests=1;
 const blank=createOfficialHeroRefresh(empty.settings,{fetcher:async()=>new Response('<main>No video data</main>'),now:()=>at,sleep:noWait});
 const outcome=await blank(context());
 assert.equal(outcome.status,'pending');assert.equal(outcome.online,false);assert.ok(outcome.verification.length);
});

test('preview and a malformed prior check never suppress the next normal due run',async t=>{
 const f=await fixture(t);
 const adapter=createOfficialHeroRefresh(f.settings,{fetcher:f.fetcher,now:()=>at,sleep:noWait});
 assert.equal((await adapter({mode:'preview'})).status,'deferred');assert.equal(f.calls.length,0);
 await put(path.join(f.stateDirectory,'hero-refresh-status.json'),{checked_at:'invalid'});
 assert.equal((await adapter(context())).metrics.added,6);
});

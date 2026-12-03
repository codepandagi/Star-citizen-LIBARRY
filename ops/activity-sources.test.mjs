import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createActivitySourceCheck, activityDocument } from './activity-sources.mjs';
const at='2026-11-20T10:00:00.000Z', instant=Date.parse(at);
const primary='https://robertsspaceindustries.com';
const schedule=primary+'/en/comm-link/transmission/21386-Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule';
const shell='<title>IAE 2956 manufacturer schedule</title>';
const body='<h1>IAE 2956</h1><p>MISC November 19 16:00 UTC. Official manufacturer schedule covers the confirmed exhibitors and their dates. Store purchases and rewards have independent deadlines.</p>';
async function fixture(t){const stateDirectory=await mkdtemp(join(tmpdir(),'dsa-cross-sources-'));t.after(()=>rm(stateDirectory,{recursive:true,force:true}));
  return {stateDirectory,activityVerification:{enabled:true,maxRequests:6}};}
const response=value=>new Response(value,{headers:{'Content-Type':'text/html'}});
test('official documents retain identity and body hash without inferring dates or prices',()=>{
  const doc=activityDocument(shell,body,schedule,at,'manufacturer-schedule');
  assert.equal(doc.edition,'IAE2956');assert.equal(doc.articleId,'21386');assert.match(doc.bodySha256,/^[a-f0-9]{64}$/);
  assert.equal(doc.startsAt,undefined);assert.equal(doc.price,undefined);
  assert.throws(()=>activityDocument('<title>IAE 2955</title>',body.replaceAll('2956','2955'),schedule,at,'manufacturer-schedule'));
  assert.throws(()=>activityDocument(shell,shell+'<nav>'+('Official navigation links '.repeat(50))+'</nav><footer>'+('Copyright links '.repeat(50))+'</footer>',schedule,at,'manufacturer-schedule'));
});
test('each host observes robots, verified content is cached and no source exceeds the round budget',async t=>{
  const config=await fixture(t),calls=[];
  const fetcher=async url=>{calls.push(url.href);return response(url.pathname==='/robots.txt'?'User-agent: *\nAllow: /':shell+body);};
  const collect=createActivitySourceCheck(config,{now:()=>instant,fetcher,sleep:async()=>{}});
  const first=await collect({});assert.equal(first.documents,2);assert.equal(first.requests,4);
  const second=await collect({});assert.equal(second.requests,0);assert.equal(calls.length,4);
  assert.ok(second.verification.every(row=>row.status==='verified'));
});
test('a refusal blocks that origin, preserves evidence, and does not try alternate paths on it',async t=>{
  const config=await fixture(t),calls=[];
  const doc=activityDocument(shell,body,schedule,'2026-11-19T01:00:00.000Z','manufacturer-schedule');
  await writeFile(join(config.stateDirectory,'activity-source-evidence.json'),JSON.stringify({schema:1,documents:[doc]}));
  const fetcher=async url=>{calls.push(url.href);
    if(url.origin===primary)return new Response('blocked',{status:429,headers:{'Retry-After':'172800'}});
    return response(url.pathname==='/robots.txt'?'User-agent: *\nAllow: /':shell+body);};
  const result=await createActivitySourceCheck(config,{now:()=>instant,fetcher,sleep:async()=>{}})({});
  assert.equal(calls.filter(url=>url.startsWith(primary+'/')).length,1);
  assert.ok(result.verification.some(row=>row.status==='backoff'));
  const saved=JSON.parse(await readFile(join(config.stateDirectory,'activity-source-evidence.json'),'utf8'));
  assert.equal(saved.documents.find(row=>row.sourceUrl===schedule).bodySha256,doc.bodySha256);
  const gate=JSON.parse(await readFile(join(config.stateDirectory,'rsi-source-state.json'),'utf8'));
  assert.equal(gate.retryAt,new Date(instant+172800000).toISOString());
});
test('shared RSI backoff and robots disallow never lead to source requests',async t=>{
  const config=await fixture(t),calls=[];
  await writeFile(join(config.stateDirectory,'rsi-source-state.json'),JSON.stringify({retryAt:'2026-11-21T10:00:00.000Z'}));
  const collect=createActivitySourceCheck(config,{now:()=>instant,sleep:async()=>{},fetcher:async url=>{
    calls.push(url.href);return response('User-agent: *\nDisallow: /');}});
  const result=await collect({});assert.equal(result.requests,1);assert.equal(calls[0],'https://support.robertsspaceindustries.com/robots.txt');
  assert.ok(result.verification.some(row=>row.status==='backoff'));
});
test('off-host embedded content, stale news and maximum request count cannot escape the source allowlist',async t=>{
  const config=await fixture(t);config.activityVerification.maxRequests=2;
  await writeFile(join(config.stateDirectory,'rsi-news-candidate.json'),JSON.stringify({fetched_at:'2026-11-01T00:00:00.000Z',items:[{id:1,title:'IAE 2956',url:'https://evil.test/'}]}));
  const props=JSON.stringify({routerParams:{props:{content:{htmlUrl:'https://evil.test/private'}}}}).replaceAll('"','&quot;');
  const calls=[];
  const result=await createActivitySourceCheck(config,{now:()=>instant,sleep:async()=>{},fetcher:async url=>{
    calls.push(url.href);return response(url.pathname==='/robots.txt'?'User-agent: *\nAllow: /':shell+'<div data-platform-client-props="'+props+'"></div>');}})({});
  assert.equal(result.requests,2);assert.ok(calls.every(url=>!url.includes('evil.test')));
  assert.equal(result.documents,0);
});
test('cancellation and disabled configuration do not create background fetching',async t=>{
  const config=await fixture(t);let calls=0;
  assert.equal((await createActivitySourceCheck({...config,activityVerification:{enabled:false}},{fetcher:()=>{calls++;}})({})).requests,0);
  const controller=new AbortController();controller.abort(new Error('cancelled'));
  await assert.rejects(createActivitySourceCheck(config,{fetcher:()=>{calls++;}})({signal:controller.signal}),/cancelled/);
  assert.equal(calls,0);
});

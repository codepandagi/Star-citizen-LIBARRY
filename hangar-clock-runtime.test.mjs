import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createHangarClockRuntime,readLiveHangarClock} from './hangar-clock-runtime.mjs';
import {hangarPhase,hangarServerOffset} from './public/hangar-clock.js';

const origin='https://exectimer.com',minute=60_000,initial=Date.parse('2026-11-23T01:00:00Z');
const clock={adminSettings:{powerUpDuration:24,powerDownDuration:12,cooldownDuration:5.005833333333333},
  startTime:1791910178233,isRunning:true,lastUpdateTime:1791915938233,lastUpdateTimeString:'2026-10-13T18:25:38.233Z'};
const rules='User-agent: *\nAllow: /\n\nUser-agent: Baiduspider\nDisallow: /timer-state.json\n';
const noRequests=()=>assert.fail('no upstream request should be made');
async function fixture(t,{seed=clock}={}){
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'dsa-hangar-live-'));
  t.after(async()=>{assert.equal(path.dirname(directory),path.resolve(os.tmpdir()));await fs.rm(directory,{recursive:true,force:true});});
  const root=path.join(directory,'release'),stateDirectory=path.join(directory,'shared');
  await fs.mkdir(path.join(root,'sources/community'),{recursive:true});await fs.mkdir(stateDirectory);
  if(seed)await fs.writeFile(path.join(root,'sources/community/hangar-state.json'),JSON.stringify(seed));
  let time=initial;
  return {root,stateDirectory,now:()=>time,advance:ms=>{time+=ms;},setTime:value=>{time=value;}};
}
function source({robots=rules,handler=null}={}){
  const calls=[];
  return {calls,fetcher:async(input,options)=>{
    const url=new URL(input),request={path:url.pathname,headers:new Headers(options.headers)};
    assert.equal(url.origin,origin);assert.equal(options.redirect,'error');assert(options.signal instanceof AbortSignal);calls.push(request);
    const response=await handler?.(request,calls.length);if(response)return response;
    if(url.pathname==='/robots.txt')return new Response(robots,{headers:{'Content-Type':'text/plain',ETag:'"rules-1"'}});
    assert.equal(url.pathname,'/timer-state.json');return Response.json(clock,{headers:{ETag:'"clock-1"'}});
  }};
}

test('a real verification time is independent of source calibration and preserves fractional-minute precision',async t=>{
  const f=await fixture(t),upstream=source(),value=await createHangarClockRuntime({...f,...upstream}).get();
  assert.equal(value.mode,'live');assert.equal(value.stale,false);assert.equal(value.source,origin+'/');
  assert.equal(value.fetched_at,new Date(initial).toISOString());assert.notEqual(value.fetched_at,clock.lastUpdateTimeString);
  assert.deepEqual(value.data,clock);assert.equal(value.data.adminSettings.cooldownDuration*minute,300350);
  assert.deepEqual(upstream.calls.map(call=>call.path),['/robots.txt','/timer-state.json']);
  const saved=JSON.parse(await fs.readFile(path.join(f.stateDirectory,'hangar-clock/state.json'),'utf8'));
  assert.equal(saved.snapshot.api.data.startTime,clock.startTime);assert.equal(saved.snapshot.verified_at,value.fetched_at);
});

test('parallel visitors share one verification and the minute TTL reuses the result',async t=>{
  const f=await fixture(t),upstream=source(),runtime=createHangarClockRuntime({...f,...upstream});
  const results=await Promise.all(Array.from({length:20},()=>runtime.get()));
  assert.equal(upstream.calls.length,2);assert(results.every(row=>row.mode==='live'));
  f.advance(minute-1);await runtime.get();assert.equal(upstream.calls.length,2);
  f.advance(1);await runtime.get();assert.equal(upstream.calls.length,3);
  assert.equal(upstream.calls.at(-1).headers.get('If-None-Match'),'"clock-1"');
});

test('restart reuses the verified cache and a 304 is a new genuine source check',async t=>{
  const f=await fixture(t),upstream=source();const first=await createHangarClockRuntime({...f,...upstream}).get();
  assert.equal((await createHangarClockRuntime({...f,fetcher:noRequests}).get()).fetched_at,first.fetched_at);
  f.advance(minute);const calls=[];
  const refreshed=await createHangarClockRuntime({...f,fetcher:async(url,options)=>{
    calls.push(url);assert.equal(url,origin+'/timer-state.json');assert.equal(new Headers(options.headers).get('If-None-Match'),'"clock-1"');
    return new Response(null,{status:304});
  }}).get();
  assert.equal(calls.length,1);assert.equal(refreshed.mode,'live');assert.equal(refreshed.fetched_at,new Date(initial+minute).toISOString());
  assert.deepEqual(refreshed.data,clock);
});

test('source failure preserves the successful clock and timestamp, labels cache, and recovers after backoff',async t=>{
  const f=await fixture(t),upstream=source();const first=await createHangarClockRuntime({...f,...upstream}).get();f.advance(minute);
  let attempts=0;
  const runtime=createHangarClockRuntime({...f,fetcher:async()=>{attempts++;throw Error('private-network-detail');}});
  const failed=await runtime.get();assert.equal(failed.mode,'cached');assert.equal(failed.stale,true);
  assert.equal(failed.fetched_at,first.fetched_at);assert.deepEqual(failed.data,clock);assert.equal(failed.error.code,'NETWORK');
  assert.doesNotMatch(JSON.stringify(failed),/private-network-detail/);await runtime.get();assert.equal(attempts,1);
  f.setTime(Date.parse(failed.retry_at));const restored=await createHangarClockRuntime({...f,...upstream}).get();
  assert.equal(restored.mode,'live');assert.equal(restored.error,null);assert.notEqual(restored.fetched_at,first.fetched_at);
});

test('an offline seed remains cached historical evidence after failure and never receives a fake fetch time',async t=>{
  const f=await fixture(t);const result=await createHangarClockRuntime({...f,fetcher:async()=>{throw Error('offline');}}).get();
  assert.equal(result.mode,'cached');assert.equal(result.fetched_at,null);assert.equal(result.last_success_at,null);
  assert.equal(result.data.lastUpdateTimeString,clock.lastUpdateTimeString);
});

test('robots grouping does not apply Baiduspider exclusions to DSA, but a real DSA exclusion stops before JSON',async t=>{
  const f=await fixture(t),upstream=source({robots:'User-agent: *\nDisallow: /timer-state.json\n'});
  const result=await createHangarClockRuntime({...f,...upstream}).get();
  assert.equal(result.error.code,'ROBOTS_DISALLOWED');assert.equal(upstream.calls.length,1);
  assert.equal(result.fetched_at,null);assert.equal(result.mode,'cached');
});

for(const status of [403,412,429])test('HTTP '+status+' stops the source and persists Retry-After across restarts',async t=>{
  const f=await fixture(t),upstream=source({handler:request=>request.path==='/timer-state.json'?new Response(null,{status,headers:{'Retry-After':'7200'}}):null});
  const result=await createHangarClockRuntime({...f,...upstream}).get();
  assert.equal(result.error.code,'REFUSED');assert.equal(Date.parse(result.retry_at)-initial,7200_000);assert.equal(upstream.calls.length,2);
  await createHangarClockRuntime({...f,fetcher:noRequests}).get();
});

test('HTML human verification is stopped without replacing the existing successful clock',async t=>{
  const f=await fixture(t);await createHangarClockRuntime({...f,...source()}).get();f.advance(minute);
  const result=await createHangarClockRuntime({...f,...source({handler:request=>request.path==='/timer-state.json'?
    new Response('<title>Just a moment</title> captcha-container',{headers:{'Content-Type':'text/html'}}):null})}).get();
  assert.equal(result.mode,'cached');assert.equal(result.error.code,'REFUSED');assert.equal(result.fetched_at,new Date(initial).toISOString());
});

test('missing settings, future starts, contradictory calibration and invalid durations cannot become current',async t=>{
  for(const bad of [{...clock,adminSettings:{}},{...clock,startTime:initial+1},{...clock,lastUpdateTimeString:'2026-10-13T18:25:39.233Z'},
    {...clock,adminSettings:{...clock.adminSettings,cooldownDuration:0}}])await t.test(JSON.stringify(bad.adminSettings),async t=>{
      const f=await fixture(t);const result=await createHangarClockRuntime({...f,...source({handler:request=>request.path==='/timer-state.json'?Response.json(bad):null})}).get();
      assert.equal(result.mode,'cached');assert.equal(result.error.code,'INVALID');assert.equal(result.fetched_at,null);assert.deepEqual(result.data,clock);
    });
});

test('unconfigured or overlapping cache paths do not perform network requests',async t=>{
  const f=await fixture(t);
  for(const config of [{root:f.root},{root:f.root,stateDirectory:path.join(f.root,'sources')},{root:f.root,stateDirectory:'relative'}]){
    const result=await createHangarClockRuntime({...config,fetcher:noRequests}).get();assert.equal(result.error.code,'CONFIGURATION');
  }
});

test('a failed cache write cannot advertise newly fetched data as live or advance the verified timestamp',async t=>{
  const f=await fixture(t),upstream=source(),runtime=createHangarClockRuntime({...f,...upstream});const first=await runtime.get();
  const file=path.join(f.stateDirectory,'hangar-clock/state.json');await fs.unlink(file);await fs.mkdir(file);f.advance(minute);
  const result=await runtime.get();assert.equal(result.mode,'cached');assert.equal(result.error.code,'CACHE_WRITE');assert.equal(result.fetched_at,first.fetched_at);
});

test('community cycle precision and decrementing open LEDs match the source formula',()=>{
  const start=clock.startTime,power=24*minute,down=12*minute,cool=clock.adminSettings.cooldownDuration*minute;
  assert.equal(hangarPhase(clock,start+5*power).leds,5);
  assert.equal(hangarPhase(clock,start+5*power+down).leds,4);
  assert.equal(hangarPhase(clock,start+5*power+4*down).leds,1);
  assert.equal(hangarPhase(clock,start+5*power+5*down).phase,'cooldown');
  assert.equal(hangarPhase(clock,start+185*minute).phase,'cooldown');
  assert.equal(hangarPhase(clock,start+5*power+5*down+cool).phase,'charging');
  assert.equal(hangarPhase(clock,start+5*power).anchor,clock.lastUpdateTimeString);
});

test('RTT calibration excludes server processing time and rejects invalid client samples',()=>{
  const iso=time=>new Date(time).toISOString();
  assert.equal(hangarServerOffset(iso(102050),1000,2100,iso(101050)),100000);
  assert.equal(hangarServerOffset(iso(101050),1000,1100),100000);
  assert.equal(hangarServerOffset('bad',1000,1100),0);
  assert.equal(hangarServerOffset(iso(101050),1100,1000),0);
  assert.equal(hangarServerOffset(iso(101050),0,40000),0);
});

test('the live opt-in wrapper is disabled without its explicit flag',async()=>{
  const prior=process.env.DSA_HANGAR_LIVE;delete process.env.DSA_HANGAR_LIVE;
  try{assert.equal(await readLiveHangarClock({root:path.resolve('missing-fixture')}),null);}finally{if(prior!==undefined)process.env.DSA_HANGAR_LIVE=prior;}
});

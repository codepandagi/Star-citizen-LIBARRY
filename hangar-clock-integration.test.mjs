import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {operationsApi} from './operations-api.mjs';

test('offline website opts only hangar into the independent live source while status and news remain offline',async t=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'dsa-hangar-api-'));
  t.after(async()=>{assert.equal(path.dirname(directory),path.resolve(os.tmpdir()));await fs.rm(directory,{recursive:true,force:true});});
  const root=path.join(directory,'release'),shared=path.join(directory,'shared');await fs.mkdir(root);await fs.mkdir(shared);
  const keys=['DSA_OFFLINE','DSA_HANGAR_LIVE','DSA_OFFICIAL_STATUS_LIVE','DSA_WIKI_STATE_DIR'];
  const prior=Object.fromEntries(keys.map(key=>[key,process.env[key]])),originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;for(const key of keys){if(prior[key]===undefined)delete process.env[key];else process.env[key]=prior[key];}});
  process.env.DSA_OFFLINE='1';process.env.DSA_HANGAR_LIVE='1';delete process.env.DSA_OFFICIAL_STATUS_LIVE;process.env.DSA_WIKI_STATE_DIR=shared;
  const clock={isRunning:true,startTime:Date.now()-60000,lastUpdateTimeString:'2026-10-13T18:25:38.233Z',lastUpdateTime:1791915938233,
    adminSettings:{powerUpDuration:24,powerDownDuration:12,cooldownDuration:5.005833333333333}},calls=[];
  globalThis.fetch=async(url,options)=>{
    const target=new URL(url);calls.push(target.href);assert.equal(target.origin,'https://exectimer.com');assert.equal(options.redirect,'error');
    if(target.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /\nUser-agent: Baiduspider\nDisallow: /timer-state.json');
    assert.equal(target.pathname,'/timer-state.json');return Response.json(clock);
  };
  const result=await operationsApi(root,true);
  assert.equal(result.hangar.mode,'live');assert.equal(result.hangar.stale,false);assert.deepEqual(result.hangar.clock,clock);
  assert.equal(result.hangar.data.phase,'charging');assert(result.server_received_at);assert(result.server_time);
  assert.notEqual(result.hangar.fetched_at,clock.lastUpdateTimeString);
  await operationsApi(root,'status');await operationsApi(root,'news');const combined=await operationsApi(root);
  assert.deepEqual(combined.hangar.clock,clock);assert.equal(calls.length,2);
  delete process.env.DSA_HANGAR_LIVE;
  const disabled=await operationsApi(root,true);assert.equal(disabled.hangar.stale,true);assert.equal(calls.length,2);
});

test('an enabled hangar without an absolute shared state directory does not access the network',async t=>{
  const keys=['DSA_HANGAR_LIVE','DSA_WIKI_STATE_DIR'],prior=Object.fromEntries(keys.map(key=>[key,process.env[key]])),originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;for(const key of keys){if(prior[key]===undefined)delete process.env[key];else process.env[key]=prior[key];}});
  process.env.DSA_HANGAR_LIVE='1';delete process.env.DSA_WIKI_STATE_DIR;globalThis.fetch=()=>assert.fail('no network without configured cache');
  const result=await operationsApi(path.resolve('no-config-root'),true);
  assert.equal(result.hangar.mode,'unavailable');assert.equal(result.hangar.clock,null);assert.equal(result.hangar.error.code,'CONFIGURATION');
});

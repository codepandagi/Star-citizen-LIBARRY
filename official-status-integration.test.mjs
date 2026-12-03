import assert from 'node:assert/strict';
import { mkdtemp, mkdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { operationsApi } from './operations-api.mjs';
import { summarizeStatus } from './public/official-status.js';

const names = ['Platform','Persistent Universe','Arena Commander'];
const data = {summaryStatus:'operational',buildDate:'2026-11-12',systems:names.map(name=>({name,status:'operational',unresolvedIssues:[]}))};
const html = '<div class="summary" data-status="operational"></div>'+names.map(name=>'<div class="component">'+name+'<span class="component-status" data-status="operational"></span></div>').join('');

test('offline site opts only official status into live retrieval; news and hangar remain independent',async t=>{
  const directory=await mkdtemp(path.join(os.tmpdir(),'dsa-live-status-api-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const root=path.join(directory,'release'),state=path.join(directory,'shared');
  await Promise.all([mkdir(root),mkdir(state)]);
  const envNames=['DSA_OFFLINE','DSA_OFFICIAL_STATUS_LIVE','DSA_WIKI_STATE_DIR'];
  const previous=Object.fromEntries(envNames.map(key=>[key,process.env[key]])), originalFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=originalFetch;for(const key of envNames){if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key];}});
  process.env.DSA_OFFLINE='1';process.env.DSA_OFFICIAL_STATUS_LIVE='1';process.env.DSA_WIKI_STATE_DIR=state;
  const calls=[];
  globalThis.fetch=async (url,options)=>{
    const target=new URL(url);calls.push(target.href);
    assert.equal(target.origin,'https://status.robertsspaceindustries.com');
    assert.equal(options.redirect,'error');
    if(target.pathname==='/robots.txt')return new Response('User-agent: *\nDisallow:\n');
    if(target.pathname==='/index.json')return Response.json(data);
    assert.equal(target.pathname,'/');return new Response(html);
  };
  const result=await operationsApi(root,'status');
  assert.equal(result.status.mode,'live');assert.equal(result.status.stale,false);
  assert.equal(summarizeStatus(result.status.data,result.status.stale).tone,'ok');
  assert.ok(result.status.checked_at);assert.notEqual(result.status.fetched_at,'2026-11-12');
  assert.equal(calls.length,3);
  await operationsApi(root,true);await operationsApi(root,'news');await operationsApi(root);
  assert.equal(calls.length,3,'reading the other homepage sections does not add collectors or repeat the cached status');
  process.env.DSA_OFFICIAL_STATUS_LIVE='0';
  const disabled=await operationsApi(root,'status');
  assert.equal(disabled.status.stale,true);assert.notEqual(disabled.status.mode,'live');
  assert.equal(calls.length,3,'disabled offline status returns its legacy fallback without network access');
});


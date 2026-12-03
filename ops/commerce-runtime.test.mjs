import assert from 'node:assert/strict';
import { mkdtemp,mkdir,readFile,rm,writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import test from 'node:test';
import { createCommerceCheck,runtimeDirectoryEvidence } from './commerce-check.mjs';
const directory='https://robertsspaceindustries.com/en/pledge/ships',endpoint='https://robertsspaceindustries.com/graphql';
const at='2026-11-20T09:00:00.000Z',now=Date.parse('2026-11-20T09:05:00.000Z');
const raw=()=>({source_url:directory,endpoint,query_name:'GetShipList',checked_at:at,
 ships:[{id:'109',name:'Prospector',msrp:17500,purchasable:true,productionStatus:'flight-ready'},
  {id:'329',name:'Marauder',msrp:15000,purchasable:true,productionStatus:'flight-ready'}]});
test('runtime evidence requires exact official scope, unique models, integer cents and a fresh actual time',()=>{
 const value=raw(),read={state:'read',data:value,sha256:'a'.repeat(64)};
 const accepted=runtimeDirectoryEvidence(read,now,86400000);
 assert.equal(accepted.data.snapshots[0].ships[0].msrp,175);
 for(const changed of [{source_url:'https://evil.test'},{endpoint:'https://evil.test'},{query_name:'Other'},
  {checked_at:'2026-11-21T09:00:00.000Z'},{checked_at:'2026-11-01T09:00:00.000Z'},
  {ships:[...value.ships,value.ships[0]]},{ships:[{...value.ships[0],msrp:'17500'}]}]){
  assert.equal(runtimeDirectoryEvidence({...read,data:{...value,...changed}},now,86400000),null);
 }
});
test('fresh raw shared directory supersedes stale history only after full model and page timestamp readback',async t=>{
 const root=await mkdtemp(join(tmpdir(),'dsa-runtime-directory-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const put=async(file,data)=>{await mkdir(dirname(file),{recursive:true});await writeFile(file,JSON.stringify(data));};
 const history=join(root,'project/public/official-price-history.json');
 await put(history,{currency:'USD',snapshots:[{source_url:directory,checked_at:'2026-11-17T09:00:00.000Z',ships:[{id:'109',name:'Prospector',msrp:155}]}]});
 const before=await readFile(history),snapshot=join(root,'shared/official-ships.json');await put(snapshot,raw());
 const config={projectRoot:join(root,'project'),stateDirectory:join(root,'state'),publicOrigin:'http://127.0.0.1:8089',commerce:{publishSnapshot:snapshot}};
 const responses=[];
 const make=bad=>createCommerceCheck(config,{now:()=>now,fetcher:async url=>{
  responses.push(url.pathname+url.search);
  if(url.pathname==='/api/ccu/catalog')return Response.json({ships:raw().ships.map((ship,index)=>({...ship,msrp:ship.msrp/100,
   official_checked_at:bad&&index===1?'2026-11-01T00:00:00.000Z':at}))});
  return Response.json({officialOffers:[]});
 }});
 const result=await make(false)({});
 assert.equal(result.metrics.price.state,'verified');assert.equal(result.metrics.price.catalogCents,17500);
 assert.equal(result.metrics.price.evidenceChannel,'runtime-raw-directory');assert.equal(result.metrics.store.stale,false);
 assert.equal(result.verification.find(row=>row.item==='整船目录价').status,'verified');
 assert.equal(result.verification.find(row=>row.item==='勘探者目录价变更').status,'verified');
 const conflict=await make(true)({});
 assert.equal(conflict.verification.find(row=>row.item==='整船目录价').status,'pending');
 assert.equal(conflict.status,'pending');
 assert.deepEqual(await readFile(history),before,'manual historical source is never overwritten');
 assert.ok(!responses.includes('/official-price-history.json'),'do not read an older static snapshot as if it were the new live catalog');
});

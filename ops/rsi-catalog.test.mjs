import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {test} from 'node:test';
import {createRsiCatalog} from './rsi-catalog.mjs';

const directory='https://robertsspaceindustries.com/en/pledge/ships';
const endpoint='https://robertsspaceindustries.com/graphql';
const checked='2026-11-17T16:05:00.000Z';
const ship=(id,name='Ship '+id)=>({id:String(id),name,msrp:id*100,purchasable:true,productionStatus:'flight-ready'});
const before={checked_at:'2026-11-17T09:00:00Z',source_url:directory,endpoint,ships:[ship(1)]};

async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'dsa-rsi-catalog-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const projectRoot=join(root,'project'),stateDirectory=join(root,'state'),published=join(root,'published');
 await Promise.all([mkdir(join(projectRoot,'sources'),{recursive:true}),mkdir(stateDirectory),mkdir(published)]);
 await writeFile(join(projectRoot,'sources/official-ships-observations.json'),JSON.stringify(before));
 const file=join(published,'official-ships.json');
 const config={projectRoot,stateDirectory,publicOrigin:'http://127.0.0.1:8080',commerce:{catalogEnabled:true,publishSnapshot:file}};
 const scenario={rows:[...Array.from({length:30},(_,i)=>ship(i+1)),ship(31,'Marauder')],refuse:false,match:true,duplicate:false};
 const calls=[];
 const fetcher=async(url,init={})=>{
  const parsed=new URL(url);calls.push(parsed.pathname);
  if(parsed.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /');
  if(parsed.pathname==='/graphql'){
   assert.match(JSON.parse(init.body).query,/resources\s*\{\s*\.\.\. on RSIShip/,'GraphQL resource union requires an RSIShip fragment');
   if(scenario.refuse)return new Response('blocked',{status:429,headers:{'Retry-After':'172800'}});
   const page=JSON.parse(init.body).variables.query.page;
   const resources=page===1?scenario.rows.slice(0,30):scenario.duplicate?[scenario.rows[0]]:scenario.rows.slice(30);
   return Response.json({data:{store:{search:{totalCount:scenario.rows.length,count:resources.length,resources}}}});
  }
  if(parsed.pathname==='/api/ccu/catalog'){
   const value=JSON.parse(await readFile(file,'utf8'));
   return Response.json({ships:value.ships.map(row=>({id:row.id,name:row.name,msrp:row.msrp/100,
    msrp_checked_at:scenario.match?value.checked_at:'old'}))});
  }
  throw Error('Unexpected fixture URL');
 };
 return {config,file,scenario,calls,run:createRsiCatalog(config,{fetcher,now:()=>Date.parse(checked),pause:async()=>{}})};
}

test('collects complete paged new ship data and publishes only after real catalogue readback',async t=>{
 const f=await fixture(t);
 const preview=await f.run({mode:'preview'});
 assert.equal(preview.status,'changed');assert.equal(preview.metrics.models,31);assert.equal(preview.online,false);
 await assert.rejects(readFile(f.file),{code:'ENOENT'});
 const applied=await f.run({mode:'apply'});
 assert.equal(applied.status,'changed');assert.equal(applied.online,true);
 assert(applied.changes.some(row=>row.entry==='Marauder'&&row.field==='新增官方船型'));
 assert.deepEqual(f.calls,['/robots.txt','/graphql','/graphql','/api/ccu/catalog']);
 const repeated=await f.run({mode:'apply'});assert.equal(repeated.status,'unchanged');
 assert.equal(JSON.parse(await readFile(f.file,'utf8')).ships.length,31);
});

test('incomplete duplicate pages retain old file, refusal shares stop and retry-after',async t=>{
 const f=await fixture(t);await writeFile(f.file,JSON.stringify(before));f.scenario.duplicate=true;
 const invalid=await f.run({mode:'apply'});assert.equal(invalid.status,'failed');
 assert.deepEqual(JSON.parse(await readFile(f.file,'utf8')),before);
 const q=await fixture(t);await writeFile(q.file,JSON.stringify(before));q.scenario.refuse=true;
 const refused=await q.run({mode:'apply'});assert.equal(refused.status,'deferred');
 const retry=await q.run({mode:'apply'});assert.equal(retry.status,'backoff');
 assert.equal(Date.parse(retry.metrics.retryAt),Date.parse(checked)+172800000);
 assert.deepEqual(q.calls,['/robots.txt','/graphql']);
 assert.equal(JSON.parse(await readFile(join(q.config.stateDirectory,'rsi-source-state.json'),'utf8')).lastIssue,'拒绝、限流或人机验证');
});

test('failed page readback restores the complete baseline and an existing source refusal stops all requests',async t=>{
 const f=await fixture(t);await writeFile(f.file,JSON.stringify(before));f.scenario.match=false;
 const rollback=await f.run({mode:'apply'});assert.equal(rollback.status,'restored');assert.equal(rollback.online,false);
 assert.deepEqual(JSON.parse(await readFile(f.file,'utf8')),before);
 const q=await fixture(t);
 await writeFile(join(q.config.stateDirectory,'rsi-news-state.json'),JSON.stringify({lastIssue:'拒绝、限流或人机验证',retryAt:'2026-11-18T16:00:00Z'}));
 assert.equal((await q.run({mode:'apply'})).status,'backoff');assert.equal(q.calls.length,0);
});

test('future dated cached candidates never overwrite a newer verified baseline without a fresh source check',async t=>{
 const f=await fixture(t);
 const future={...before,checked_at:'2026-11-19T00:00:00Z',ships:[ship(99,'Unverified future model')]};
 await writeFile(join(f.config.stateDirectory,'rsi-catalog-candidate.json'),JSON.stringify(future));
 await writeFile(f.file,JSON.stringify(before));
 const result=await f.run({mode:'apply'});
 assert.equal(result.status,'changed');assert.equal(result.online,true);
 assert.equal(JSON.parse(await readFile(f.file,'utf8')).checked_at,checked);
 assert.deepEqual(f.calls,['/robots.txt','/graphql','/graphql','/api/ccu/catalog']);
});

test('a legitimate unknown MSRP and production status preserve unknown values without blocking priced catalogue models',async t=>{
 const f=await fixture(t);f.scenario.rows[30]={...ship(31,'Unknown concept'),msrp:null,productionStatus:null};
 const result=await f.run({mode:'apply'});assert.equal(result.status,'changed');assert.equal(result.online,true);
 const value=JSON.parse(await readFile(f.file,'utf8'));
 assert.equal(value.ships[30].msrp,null);assert.equal(value.ships[30].productionStatus,null);
});

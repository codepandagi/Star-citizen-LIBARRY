import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publicUpdateEntries } from './public-updates.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function waitFor(read){
 let error;
 for(let attempt=0;attempt<100;attempt++){
  try{const value=await read();if(value)return value;}catch(value){error=value;}
  await sleep(30);
 }
 throw error||new Error('Test service did not produce a completed run');
}
async function fixture(t,enabled){
 const directory=await mkdtemp(join(tmpdir(),'dsa-hero-ops-'));
 const source=join(directory,'service'),projectRoot=join(directory,'project'),stateDirectory=join(directory,'private');
 await Promise.all([source,projectRoot,stateDirectory].map(dir=>mkdir(dir)));
 for(const name of await readdir(here))if(name.endsWith('.mjs')&&!name.endsWith('.test.mjs'))await copyFile(join(here,name),join(source,name));
 await rm(join(source,'official-hero-refresh.mjs'),{force:true});
 if(enabled)await writeFile(join(source,'official-hero-refresh.mjs'),`
  import {writeFile} from 'node:fs/promises';
  import {join} from 'node:path';
  export function createOfficialHeroRefresh(config){
   return async context=>{
    await writeFile(join(config.stateDirectory,'hero-call.json'),JSON.stringify({config,mode:context.mode,planId:context.plan.id}));
    return {status:'unchanged',summary:'Official media collector invoked',online:false,
     metrics:{lastSuccessAt:new Date().toISOString()}};
   };
  }
 `);
 const listener=createServer();
 await new Promise(resolve=>listener.listen(0,'127.0.0.1',resolve));
 const port=listener.address().port;
 await new Promise(resolve=>listener.close(resolve));
 const token='a'.repeat(48),configFile=join(directory,'config.json');
 const config={projectRoot,stateDirectory,port,scheduleEnabled:false,requireOnline:false,
  incrementalSteps:[],maintenanceSteps:['media'],heroMedia:{enabled,
   publishDirectory:join(directory,'published'),verifyOrigin:'http://127.0.0.1:8089'}};
 await writeFile(configFile,JSON.stringify(config));
 const child=spawn(process.execPath,[join(source,'ops.mjs'),'--config',configFile,'server'],{
  cwd:source,env:{...process.env,DSA_OPS_TOKEN:token},stdio:['ignore','pipe','pipe']});
 let output='';
 child.stdout.on('data',chunk=>{output+=chunk;});
 child.stderr.on('data',chunk=>{output+=chunk;});
 t.after(async()=>{
  child.kill('SIGTERM');
  await waitFor(()=>child.exitCode!==null||child.signalCode!==null).catch(()=>child.kill());
  assert.equal(dirname(directory),resolve(tmpdir()));
  await rm(directory,{recursive:true,force:true});
 });
 async function request(endpoint,body){
  if(child.exitCode!==null)throw new Error(output);
  const response=await fetch(`http://127.0.0.1:${port}${endpoint}`,{
   headers:{authorization:`Bearer ${token}`,...(body?{'content-type':'application/json'}:{})},
   method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(2000)});
  assert.equal(response.status,200,output);
  return response.json();
 }
 await waitFor(()=>request('/api/summary'));
 return {request,stateDirectory};
}

test('existing media action invokes the enabled collector with the real run and preserves the three maintenance slots',async t=>{
 const {request,stateDirectory}=await fixture(t,true);
 const summary=await request('/api/summary');
 assert.deepEqual(summary.schedule.maintenance,['01:00','09:00','17:00']);
 assert.equal(summary.kinds.filter(kind=>kind==='media').length,1);
 const action=await request('/api/action',{action:'preview',kind:'media'});
 const id=action.run.id;
 const detail=await waitFor(async()=>{const result=await request(`/api/runs/${id}`);return result.finishedAt?result:null;});
 assert.equal(detail.steps.find(step=>step.key==='media').summary,'Official media collector invoked');
 const received=JSON.parse(await readFile(join(stateDirectory,'hero-call.json'),'utf8'));
 assert.equal(received.mode,'preview');
 assert.equal(received.planId,id);
 assert.equal(received.config.token,undefined);
 assert.equal(received.config.heroMedia.verifyOrigin,'http://127.0.0.1:8089');
});

test('disabled collector keeps legacy media checks and starts without the new collector module',async t=>{
 const {request,stateDirectory}=await fixture(t,false);
 const action=await request('/api/action',{action:'preview',kind:'media'});
 const detail=await waitFor(async()=>{const result=await request(`/api/runs/${action.run.id}`);return result.finishedAt?result:null;});
 const media=detail.steps.find(step=>step.key==='media');
 assert.equal(media.status,'deferred');
 assert.match(media.summary,/RSI/);
 await assert.rejects(readFile(join(stateDirectory,'hero-call.json')),error=>error.code==='ENOENT');
});

test('media recent-update entries require the exact verified publication receipt and apply mode',()=>{
 const receipt={category:'maintenance',status:'changed',online:true,
  metrics:{published:true,pageReadback:'verified'},
  changes:[{entry:'Official hero media',field:'页面维护修复',before:8,after:10}]};
 const context={mode:'apply',plan:{id:42}},result={status:'changed',online:true,publications:[receipt]};
 const input={key:'media',context,result};
 assert.equal(publicUpdateEntries(input,new Date('2026-11-21T00:00:00Z')).length,1);
 for(const replacement of [
  {category:'maintenance',status:'changed',online:true,changes:receipt.changes},
  {...receipt,metrics:{published:true,pageReadback:'failed'}},
  {...receipt,status:'unchanged'},
  {...receipt,online:false},
  {...receipt,changes:[{entry:'No change',field:'页面维护修复',before:8,after:8}]}
 ])assert.deepEqual(publicUpdateEntries({...input,result:{...result,publications:[replacement]}}),[]);
 assert.deepEqual(publicUpdateEntries({...input,context:{...context,mode:'preview'}}),[]);
 assert.deepEqual(publicUpdateEntries({...input,result:{status:'changed',online:true}}),[]);
});

import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {createWbRefreshService} from './wb-refresh.mjs';

const DATA_FILES=Object.freeze(['sources/wb-history.json','sources/ccu-official-review.json','public/maintenance-log.json']);
const DELIVERY_STATUSES=new Set(['delivered','unchanged','invalid','conflict','busy','failed','rollback_failed','missing_config','disabled','stopped','running','idle']);
const EXIT_STATUS={0:new Set(['delivered','unchanged']),2:new Set(['invalid']),3:new Set(['conflict']),4:new Set(['busy']),5:new Set(['failed']),6:new Set(['rollback_failed'])};
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const json=value=>JSON.stringify(value,null,2)+'\n';
const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value))?new Date(value).toISOString():null;
const count=value=>Number.isFinite(Number(value))?Math.max(0,Math.trunc(Number(value))):0;
const label=value=>typeof value==='string'&&/^[a-z][a-z0-9_-]{0,63}$/i.test(value)?value:'unknown';
const publicSource=value=>{try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||!(u.hostname==='robertsspaceindustries.com'&&/^\/(?:en\/)?comm-link(?:\/|$)/.test(u.pathname)||u.hostname==='testsquadron.com'&&u.pathname.startsWith('/threads/')))return null;u.search='';u.hash='';return u.href;}catch{return null;}};
async function readJson(file,fallback){try{const stat=await fs.stat(file);if(stat.size>1024*1024)throw Error('local_status_too_large');return JSON.parse(await fs.readFile(file,'utf8'));}catch(error){if(error.code==='ENOENT'&&fallback!==undefined)return structuredClone(fallback);throw error;}}
async function atomicJson(file,value){await fs.mkdir(path.dirname(file),{recursive:true});const temporary=file+'.tmp-'+randomUUID();await fs.writeFile(temporary,json(value));try{await fs.rename(temporary,file);}finally{await fs.rm(temporary,{force:true});}}
async function isDisabled(root,env){if(env.DSA_OFFLINE==='1'||await fs.access(path.join(root,'OFFLINE')).then(()=>true,()=>false))return 'offline_disabled';if(env.DSA_WB_REFRESH==='0')return 'environment_disabled';try{if((await readJson(path.join(root,'wb-refresh.config.json'),{})).enabled!==true)return 'configuration_disabled';}catch{return 'configuration_disabled';}return null;}

export function sanitizeWbRefreshStatus({collector={},delivery={},running=false,disabled=null}={}){
 return {
  enabled:!disabled,running:Boolean(running&&!disabled),status:disabled||label(collector.status||'not_started'),
  last_started_at:date(collector.started_at),last_completed_at:date(collector.completed_at),
  cadence_ms:count(collector.cadence_ms),cadence_timezone:typeof collector.cadence_timezone==='string'&&/^[A-Za-z_]+(?:\/[A-Za-z_+-]+)*$/.test(collector.cadence_timezone)?collector.cadence_timezone:'UTC',
  requests:count(collector.requests),added:count(collector.added),pending_candidates:count(collector.pending?.length),discovered_articles:count(collector.discoveries?.length),
  sources:(Array.isArray(collector.sources)?collector.sources:[]).slice(0,20).map(source=>({id:label(source.id),url:publicSource(source.url),status:label(source.status),http_status:Number.isInteger(source.http_status)?source.http_status:null,retry_at:date(source.retry_at),exact_pairs:count(source.exact_pairs)})),
  delivery:{status:DELIVERY_STATUSES.has(delivery.status)?delivery.status:'idle',last_attempt_at:date(delivery.last_attempt_at),last_completed_at:date(delivery.last_completed_at),requires_attention:delivery.requires_attention===true,pending_changes:delivery.pending_changes===true,mirrors_updated:count(delivery.mirrors_updated),files_updated:count(delivery.files_updated),exit_code:Number.isInteger(delivery.exit_code)?delivery.exit_code:null}
 };
}

/** Read-only public metadata. It never starts collection or a delivery helper. */
export async function readWbRefreshStatus(root,{env=process.env,runtime=null}={}){
 if(runtime)return runtime.status();
 const disabled=await isDisabled(root,env);
 let collector={},state={};
 try{collector=await readJson(path.join(root,'sources/wb-refresh-status.json'),{});}catch{collector={status:'failed'};}
 try{state=await readJson(path.join(root,'storage/wb-refresh-runtime.local.json'),{});}catch{state={delivery:{status:'invalid',requires_attention:true}};}
 return sanitizeWbRefreshStatus({collector,delivery:state.delivery,running:false,disabled});
}

/**
 * Only the primary server entry point creates/starts this runtime. The callback
 * invokes one fixed local helper and private config; no request value is input.
 */
export function createWbRefreshRuntime({root,serviceFactory=createWbRefreshService,spawnImpl=spawn,env=process.env,now=Date.now}={}){
 if(!root||!path.isAbsolute(root))throw Error('A trusted absolute site root is required');
 root=path.resolve(root);
 const configFile=path.join(root,'wb-refresh-mirrors.local.json'),helper=path.join(root,'wb-refresh-delivery.py'),stateFile=path.join(root,'storage/wb-refresh-runtime.local.json'),diagnosticFile=path.join(root,'storage/wb-refresh-delivery-last.private.json');
 let service=null,started=false,startPromise=null,stopPromise=null,queue=Promise.resolve(),state=null,collector={};
 async function loadState(){if(!state)try{state=await readJson(stateFile,{schema:1,delivery:{status:'idle'}});}catch{state={schema:1,delivery:{status:'invalid',requires_attention:true}};}return state;}
 async function save(){await atomicJson(stateFile,state);}
 async function deliveryConfig(){
  const bytes=await fs.readFile(configFile);if(bytes.length>1024*1024)throw Error('invalid_private_config');
  const config=JSON.parse(bytes.toString('utf8'));
  if(!config||typeof config!=='object'||Array.isArray(config)||typeof config.root!=='string'||!path.isAbsolute(config.root)||path.resolve(config.root)!==root)throw Error('invalid_private_config_root');
  const python=config.python??'python';
  if(typeof python!=='string'||!python||/[\0\r\n]/.test(python)||python!=='python'&&!path.isAbsolute(python))throw Error('invalid_private_python');
  await fs.access(helper);
  return {python,fingerprint:sha(bytes)};
 }
 async function invokeHelper(python){
  return new Promise(resolve=>{
   let output='',stderr='',overflow=false,settled=false,child;
   const finish=result=>{if(settled)return;settled=true;resolve(result);};
   try{child=spawnImpl(python,[helper,'--config',configFile],{cwd:root,windowsHide:true,shell:false,stdio:['ignore','pipe','pipe'],env:{...env,PYTHONIOENCODING:'utf-8'}});}catch(error){finish({status:'failed',exit_code:null,private_error:String(error.message||error)});return;}
   const collect=key=>chunk=>{const value=String(chunk);if(Buffer.byteLength(output)+Buffer.byteLength(stderr)+Buffer.byteLength(value)>1024*1024){overflow=true;return;}if(key==='stdout')output+=value;else stderr+=value;};
   child.stdout?.on('data',collect('stdout'));child.stderr?.on('data',collect('stderr'));
   child.once('error',error=>finish({status:'failed',exit_code:null,private_error:String(error.message||error)}));
   child.once('close',(code,signal)=>{
    let result=null;try{result=JSON.parse(output.trim());}catch{}
    const valid=!overflow&&result&&typeof result==='object'&&EXIT_STATUS[code]?.has(result.status);
    finish(valid?{...result,exit_code:code,private_stderr:stderr}:{status:'failed',exit_code:Number.isInteger(code)?code:null,private_error:overflow?'helper_output_limit':'helper_exit_or_output_mismatch',private_signal:signal||null,private_stdout:output,private_stderr:stderr});
   });
  });
 }
 async function deliver(event){
  await loadState();const disabled=await isDisabled(root,env);
  if(disabled){state.delivery={...state.delivery,status:'disabled',pending_changes:true};await save();return state.delivery;}
  if(!event||!Array.isArray(event.files)||event.files.length!==DATA_FILES.length||event.files.some(file=>!DATA_FILES.includes(file))||new Set(event.files).size!==DATA_FILES.length){state.delivery={...state.delivery,status:'invalid',requires_attention:true,pending_changes:true};await save();return state.delivery;}
  let config;
  try{config=await deliveryConfig();}catch(error){state.delivery={...state.delivery,status:error.code==='ENOENT'?'missing_config':'invalid',last_attempt_at:new Date(now()).toISOString(),requires_attention:true,pending_changes:true};await atomicJson(diagnosticFile,{checked_at:new Date(now()).toISOString(),status:state.delivery.status,private_error:String(error.message||error)});await save();return state.delivery;}
  if(state.delivery?.requires_attention&&state.delivery.config_fingerprint===config.fingerprint){state.delivery.pending_changes=true;await save();return state.delivery;}
  state.delivery={status:'running',last_attempt_at:new Date(now()).toISOString(),requires_attention:false,pending_changes:true,config_fingerprint:config.fingerprint};await save();
  const result=await invokeHelper(config.python);
  await atomicJson(diagnosticFile,{checked_at:new Date(now()).toISOString(),...result});
  const success=result.status==='delivered'||result.status==='unchanged';
  // The helper replaces its private baseline config after successful delivery.
  let fingerprint=config.fingerprint;if(success)try{fingerprint=sha(await fs.readFile(configFile));}catch{}
  state.delivery={status:result.status,last_attempt_at:state.delivery.last_attempt_at,last_completed_at:new Date(now()).toISOString(),requires_attention:!success,pending_changes:!success,mirrors_updated:count(result.mirrors_updated),files_updated:count(result.files_updated),exit_code:result.exit_code,config_fingerprint:fingerprint};await save();return state.delivery;
 }
 const onDataChanged=event=>{const job=queue.then(()=>deliver(event)).catch(async error=>{await loadState();state.delivery={...state.delivery,status:'failed',requires_attention:true,pending_changes:true};try{await atomicJson(diagnosticFile,{checked_at:new Date(now()).toISOString(),status:'failed',private_error:String(error.message||error)});await save();}catch{}return state.delivery;});queue=job;return job;};
 async function onStatus(report){collector=report||{};await loadState();state.collector_status=label(collector.status||'unknown');state.collector_checked_at=new Date(now()).toISOString();try{await save();}catch{}}
 const runtime={
  async start(){if(started)return runtime;if(startPromise)return startPromise;if(stopPromise){await stopPromise;stopPromise=null;}startPromise=(async()=>{await loadState();const disabled=await isDisabled(root,env);if(disabled)return runtime;service=serviceFactory({root,onDataChanged,onStatus});service.start();started=true;return runtime;})();try{return await startPromise;}finally{startPromise=null;}},
  async stop(){if(stopPromise)return stopPromise;stopPromise=(async()=>{if(startPromise)await startPromise;await service?.stop();await queue;started=false;service=null;})();return stopPromise;},
  async status(){await loadState();let report=collector;if(!report.status)try{report=await readJson(path.join(root,'sources/wb-refresh-status.json'),{});}catch{report={status:'failed'};}return sanitizeWbRefreshStatus({collector:report,delivery:state.delivery,running:started,disabled:await isDisabled(root,env)});}
 };
 return runtime;
}

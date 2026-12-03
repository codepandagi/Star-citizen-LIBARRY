import { randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const origin='https://exectimer.com', apiPath='/timer-state.json', product='DSAHangar';
const minute=60_000, hour=60*minute, day=24*hour, maximum=128*1024;
const messages={CONFIGURATION:'社区计时缓存尚未正确配置。',CACHE_WRITE:'社区计时缓存暂时无法保存，沿用已有记录。',
  NETWORK:'暂时无法连接社区计时源。',HTTP:'社区计时源暂时不可用。',REFUSED:'社区计时源拒绝访问或要求验证，已暂停请求。',
  ROBOTS_DISALLOWED:'来源访问规则不允许读取计时，已暂停请求。',INVALID:'社区计时格式未通过核验，沿用已有记录。'};
const challenge= /cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const epoch=value=>typeof value==='string' && /Z$/.test(value)?Date.parse(value):NaN;
const validTime=(value,now)=>Number.isFinite(epoch(value))&&epoch(value)<=now;
const iso=value=>Number.isFinite(value)?new Date(value).toISOString():null;
class ClockError extends Error{constructor(code,retryMs=0,stopped=false){super(messages[code]);this.code=code;this.retryMs=retryMs;this.stopped=stopped;}}
const inside=(base,location)=>{const part=path.relative(base,location);return !part||part!=='..'&&!part.startsWith('..'+path.sep)&&!path.isAbsolute(part);};
function cleanClock(value,current){
  if(!value||typeof value.isRunning!=='boolean'||!value.adminSettings||
    value.isRunning&&(!Number.isSafeInteger(value.startTime)||value.startTime<0||value.startTime>current))throw new ClockError('INVALID');
  const settings={};
  for(const key of ['powerUpDuration','powerDownDuration','cooldownDuration']){
    const duration=value.adminSettings[key],maximum=key==='cooldownDuration'?121:60;
    if(typeof duration!=='number'||!Number.isFinite(duration)||duration<1||duration>maximum||key==='cooldownDuration'&&duration===121)throw new ClockError('INVALID');
    settings[key]=duration;
  }
  const startTime=Number.isSafeInteger(value.startTime)&&value.startTime>=0&&value.startTime<=current?value.startTime:null;
  const lastUpdateTime=Number.isSafeInteger(value.lastUpdateTime)&&value.lastUpdateTime>=0&&value.lastUpdateTime<=current?value.lastUpdateTime:null;
  const text=validTime(value.lastUpdateTimeString,current)?value.lastUpdateTimeString:null;
  if(value.lastUpdateTimeString!=null&&!text||value.lastUpdateTime!=null&&lastUpdateTime===null||text&&lastUpdateTime!==null&&epoch(text)!==lastUpdateTime)throw new ClockError('INVALID');
  return {isRunning:value.isRunning,startTime,adminSettings:settings,lastUpdateTime,
    lastUpdateTimeString:text||iso(lastUpdateTime)};
}
function robotsAllows(text,target){
  const groups=[];let group;
  for(const raw of text.split(/\r?\n/)){
    const row=raw.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/),field=row?.[1].toLowerCase();
    if(field==='user-agent'){
      if(!group||group.rules.length)groups.push(group={agents:[],rules:[]});
      if(row[2])group.agents.push(row[2].toLowerCase());
    }else if(group&&['allow','disallow'].includes(field)&&row[2].startsWith('/'))group.rules.push({allow:field==='allow',pattern:row[2]});
  }
  const specificity=group=>Math.max(0,...group.agents.filter(agent=>agent!=='*'&&product.toLowerCase().startsWith(agent)).map(agent=>agent.length));
  const longest=Math.max(0,...groups.map(specificity));
  const rules=groups.filter(group=>longest?specificity(group)===longest:group.agents.includes('*')).flatMap(group=>group.rules);
  return rules.filter(rule=>{
    const end=rule.pattern.endsWith('$'),value=end?rule.pattern.slice(0,-1):rule.pattern;
    const escaped=value.split('*').map(part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('.*');
    return new RegExp('^'+escaped+(end?'$':'')).test(target);
  }).sort((a,b)=>b.pattern.length-a.pattern.length||Number(b.allow)-Number(a.allow))[0]?.allow??true;
}
async function readJSON(file){
  const info=await lstat(file);
  if(!info.isFile()||info.isSymbolicLink()||info.size>maximum)throw new ClockError('INVALID');
  return JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));
}
async function atomic(file,state){
  const existing=await lstat(file).catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
  if(existing&&(!existing.isFile()||existing.isSymbolicLink()))throw new ClockError('CACHE_WRITE');
  const temp=file+'.'+randomUUID()+'.tmp';
  try{const content=JSON.stringify(state);if(Buffer.byteLength(content)>maximum)throw new ClockError('CACHE_WRITE');
    await writeFile(temp,content,{flag:'wx',mode:0o640});await rename(temp,file);
  }finally{await unlink(temp).catch(()=>{});}
}
function validators(prior){
  const headers={};
  if(typeof prior?.etag==='string'&&prior.etag.length<256&&!/[\r\n]/.test(prior.etag))headers['If-None-Match']=prior.etag;
  if(typeof prior?.modified==='string'&&prior.modified.length<128&&!/[\r\n]/.test(prior.modified))headers['If-Modified-Since']=prior.modified;
  return headers;
}
function retryAfter(value,current){
  const duration=/^\d+$/.test(value||'')?Number(value)*1000:Date.parse(value)-current;
  return Number.isSafeInteger(duration)&&duration<=365*day?Math.max(0,duration):0;
}
export function createHangarClockRuntime({root,stateDirectory,fetcher=fetch,now=Date.now}={}){
  let state={schema:1},seed=null,loaded=false,pending=null,file;
  async function initialize(){
    if(loaded)return;
    if(!path.isAbsolute(root||'')||!path.isAbsolute(stateDirectory||''))throw new ClockError('CONFIGURATION');
    const release=await realpath(root),base=await realpath(stateDirectory);
    if(path.relative(path.resolve(stateDirectory),base)!==''||inside(release,base)||inside(base,release))throw new ClockError('CONFIGURATION');
    const baseInfo=await lstat(base);if(!baseInfo.isDirectory()||baseInfo.isSymbolicLink())throw new ClockError('CONFIGURATION');
    const directory=path.join(base,'hangar-clock');
    await mkdir(directory,{recursive:true,mode:0o750});
    const info=await lstat(directory);if(!info.isDirectory()||info.isSymbolicLink())throw new ClockError('CONFIGURATION');
    file=path.join(directory,'state.json');
    const existing=await lstat(file).catch(error=>{if(error.code!=='ENOENT')throw error;return null;});
    if(existing&&(!existing.isFile()||existing.isSymbolicLink()))throw new ClockError('CONFIGURATION');
    try{const value=await readJSON(file);if(value.schema===1)state=value;}catch{/* Invalid data is not fresh evidence. */}
    try{seed=cleanClock(await readJSON(path.join(root,'sources/community/hangar-state.json')),+now());}catch{/* A seed is optional and never considered live. */}
    loaded=true;
  }
  function snapshot(current){
    const saved=state.snapshot;
    if(!saved||!validTime(saved.verified_at,current))return null;
    try{return {...saved,data:cleanClock(saved.api?.data,current)};}catch{return null;}
  }
  function envelope(current){
    const saved=snapshot(current),success=saved?.verified_at||null;
    const fresh=Boolean(saved&&!state.last_error&&current-epoch(success)<minute);
    const code=Object.hasOwn(messages,state.last_error)?state.last_error:null;
    return {data:structuredClone(saved?.data||seed),stale:!fresh,mode:fresh?'live':saved||seed?'cached':'unavailable',
      fetched_at:success,checked_at:validTime(state.last_attempt_at,current)?state.last_attempt_at:null,
      last_success_at:success,last_attempt_at:validTime(state.last_attempt_at,current)?state.last_attempt_at:null,
      retry_at:epoch(state.retry_at)>current?state.retry_at:null,error:code?{code,message:messages[code]}:null,
      source:origin+'/',source_api:origin+apiPath};
  }
  async function body(response){
    const chunks=[];let size=0;
    for await(const bytes of response.body||[]){size+=bytes.byteLength;if(size>maximum)throw new ClockError('INVALID');chunks.push(bytes);}
    return Buffer.concat(chunks).toString('utf8');
  }
  async function check(){
    const current=+now();
    try{await initialize();}catch{return {data:null,stale:true,mode:'unavailable',fetched_at:null,checked_at:null,
      last_success_at:null,last_attempt_at:null,retry_at:null,error:{code:'CONFIGURATION',message:messages.CONFIGURATION},source:origin+'/'};}
    const saved=snapshot(current);
    if(epoch(state.retry_at)>current||saved&&!state.last_error&&current-epoch(saved.verified_at)<minute)return envelope(current);
    const checkedAt=iso(current),signal=AbortSignal.timeout(8000);let robots=state.robots;
    const request=async(route,prior,kind)=>{
      let response;
      try{response=await fetcher(origin+route,{redirect:'error',signal,headers:{'User-Agent':product+'/1.0 (scdsa.wiki)',
        Accept:kind==='robots'?'text/plain':'application/json',...validators(prior)}});}catch{throw new ClockError('NETWORK');}
      const retryMs=retryAfter(response.headers.get('Retry-After'),current);
      if([401,403,412,429].includes(response.status)||response.headers.has('cf-mitigated')){
        await response.body?.cancel().catch(()=>{});throw new ClockError('REFUSED',retryMs,true);
      }
      if(response.status===304){await response.body?.cancel().catch(()=>{});if(!prior)throw new ClockError('INVALID');return prior;}
      if(kind==='robots'&&response.status===404)return {text:'',checked_at:checkedAt};
      if(!response.ok){await response.body?.cancel().catch(()=>{});throw new ClockError('HTTP',retryMs);}
      const text=await body(response);if(challenge.test(text))throw new ClockError('REFUSED',retryMs,true);
      const responseValidators={etag:response.headers.get('ETag'),modified:response.headers.get('Last-Modified')};
      if(kind==='robots')return {...responseValidators,text,checked_at:checkedAt};
      if(!/application\/json/i.test(response.headers.get('Content-Type')||''))throw new ClockError('INVALID');
      try{return {...responseValidators,data:cleanClock(JSON.parse(text),+now())};}catch{throw new ClockError('INVALID');}
    };
    try{
      if(typeof robots?.text!=='string'||robots.text.length>maximum||!validTime(robots.checked_at,current)||current-epoch(robots.checked_at)>=day){
        robots={...await request('/robots.txt',robots,'robots'),checked_at:checkedAt};
      }
      if(!robotsAllows(robots.text,apiPath))throw new ClockError('ROBOTS_DISALLOWED',day,true);
      const api=await request(apiPath,saved?.api,'api'),success=iso(+now());
      const next={schema:1,robots,last_attempt_at:checkedAt,last_success_at:success,last_error:null,retry_at:null,failures:0,
        snapshot:{api,verified_at:success}};
      try{await atomic(file,next);}catch{throw new ClockError('CACHE_WRITE');}
      state=next;
    }catch(failure){
      const error=failure instanceof ClockError?failure:new ClockError('INVALID');
      const failures=Math.min(100,Math.max(0,Number.isSafeInteger(state.failures)?state.failures:0)+1);
      const backoff=Math.max(error.retryMs,error.stopped?hour:Math.min(15*minute,minute*2**Math.min(10,failures-1)));
      state={...state,schema:1,robots,last_attempt_at:checkedAt,last_error:error.code,failures,retry_at:iso(+now()+backoff)};
      await atomic(file,state).catch(()=>{});
    }
    return envelope(+now());
  }
  return {get(){if(pending)return pending;pending=check().finally(()=>{pending=null;});return pending;}};
}
const runtimes=new Map();
export async function readLiveHangarClock({root}){
  if(process.env.DSA_HANGAR_LIVE!=='1')return null;
  const stateDirectory=process.env.DSA_WIKI_STATE_DIR,key=root+'\n'+stateDirectory;
  if(!runtimes.has(key))runtimes.set(key,createHangarClockRuntime({root,stateDirectory}));
  return runtimes.get(key).get();
}

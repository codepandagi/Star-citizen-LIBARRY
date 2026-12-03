import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {setTimeout as pause} from 'node:timers/promises';
import {robotsAllows} from './rsi-news.mjs';
import {discoverOfficialMedia,officialMediaKey} from './official-media-discovery.mjs';
import {publishHeroCatalog} from './hero-publisher.mjs';
import {inspectHeroMedia} from './hero-media-inspection.mjs';

const main='https://robertsspaceindustries.com',cdn='https://media.robertsspaceindustries.com',hour=3600000;
const digest=x=>createHash('sha256').update(x).digest('hex');
const challenge=/cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const decode=x=>x.replace(/&quot;/g,'"').replace(/&#039;|&#39;|&apos;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
async function json(file){try{const info=await fs.lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size>16*1024*1024)throw Error('来源缓存类型或大小无效');return JSON.parse((await fs.readFile(file,'utf8')).replace(/^\uFEFF/,''))}catch(e){if(e.code==='ENOENT')return null;throw e}}
async function save(file,value){const temp=file+'.'+randomUUID()+'.tmp';try{await fs.writeFile(temp,JSON.stringify(value),{flag:'wx',mode:0o600});await fs.rename(temp,file)}finally{await fs.unlink(temp).catch(()=>{})}}
async function limitedBody(response,maximum){const chunks=[];let bytes=0;try{for await(const part of response.body||[]){bytes+=part.byteLength;if(bytes>maximum)throw Error('来源超出读取上限');chunks.push(part)}return Buffer.concat(chunks)}finally{await response.body?.cancel().catch(()=>{})}}
const key=v=>officialMediaKey(v?.source_url)||v?.src||v?.id;
const rows=value=>Array.isArray(value)?value:value&&typeof value==='object'?Object.values(value).filter(Array.isArray).flat():[];
const positiveLimit=(value,fallback,maximum)=>Number.isSafeInteger(Number(value))&&Number(value)>0?Math.min(maximum,Number(value)):fallback;
const fresh=(value,instant,maximum)=>Number.isFinite(Date.parse(value))&&instant>=Date.parse(value)&&instant-Date.parse(value)<maximum;
const signalFor=(signal,ms)=>AbortSignal.any([signal,AbortSignal.timeout(ms)].filter(Boolean));
async function safeDirectory(directory){await fs.mkdir(directory,{recursive:true,mode:0o700});const info=await fs.lstat(directory);if(!info.isDirectory()||info.isSymbolicLink())throw Error('来源状态目录不能是链接');}
function cachedHtml(cache,url,instant){
 if(cache?.url!==url||!fresh(cache.checkedAt,instant,6*hour)||typeof cache.html!=='string'||Buffer.byteLength(cache.html)>4*1024*1024||challenge.test(cache.html))return null;
 const hashes=[cache.sha256,cache.htmlSha256,cache.bodySha256,cache.body_sha256].filter(value=>value!==undefined);
 if(hashes.some(value=>value!==digest(cache.html)))return null;
 // The existing official-event cache predates hash fields; retain its URL/time/size checks.
 return cache.html;
}
export function mediaCadence(config,instant){
 const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(instant));
 const validDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 const events=(Array.isArray(config.event_sources)?config.event_sources:[]).filter(e=>{
  try{const url=new URL(e?.url);return e.enabled!==false&&url.origin===main&&!url.username&&!url.password&&
   validDay(e.starts_on)&&validDay(e.ends_on)&&e.starts_on<=e.ends_on&&e.starts_on<=day&&e.ends_on>=day;}catch{return false;}
 }).slice(0,4);
 return {events,hours:events.length?12:168};
}

export async function collectOfficialHeroMedia({projectRoot,stateDirectory,config,fetcher=fetch,now=Date.now,sleep=pause,inspect=inspectHeroMedia,signal=new AbortController().signal,progress}={}){
 const instant=+now(),checkedAt=new Date(instant).toISOString();
 if(!path.isAbsolute(projectRoot||'')||!path.isAbsolute(stateDirectory||'')||!path.isAbsolute(config?.publishDirectory||''))throw Error('轮播项目、状态和发布目录须为绝对路径');
 await safeDirectory(stateDirectory);await safeDirectory(path.join(stateDirectory,'hero-source-cache'));
 const seed=await json(path.join(projectRoot,'public','posters.json'));
 if(!seed||!seed.videos||typeof seed.videos!=='object')throw Error('已有轮播清单无效，保留原资料');
 const runtime=await json(path.join(config.publishDirectory,'catalog.json'));
 const existing=[...rows(seed.videos),...rows(runtime?.videos)].filter(row=>row&&typeof row==='object');
 const controlFile=path.join(stateDirectory,'hero-source-state.json'),control=await json(controlFile)||{hosts:{}};control.hosts??={};
 const sharedFile=path.join(stateDirectory,'rsi-source-state.json'),shared=await json(sharedFile)||{};
 const newsGate=await json(path.join(stateDirectory,'rsi-news-state.json'))||{};
 const stateBackoff=Math.max(Date.parse(shared.retryAt)||0,newsGate.lastIssue==='拒绝、限流或人机验证'?Date.parse(newsGate.retryAt)||0:0);
 const activityGate=await json(path.join(stateDirectory,'activity-source-state.json'))||{};
 const maxDocuments=positiveLimit(config.max_document_requests,8,12),maxAssetRequests=12;
 let documentRequests=0,assetRequests=0,robotsRequests=0,cacheHits=0,lastRequest=0;
 const blocked=new Set(),pending=[],sources=[],assetCache=new Map();
 async function request(url,kind,maximum){
  const address=new URL(url),host=control.hosts[address.origin]||{};
  if(![main,cdn].includes(address.origin)||address.username||address.password)throw Error('非许可官方来源');
  signal.throwIfAborted();
  const until=Math.max(Date.parse(host.retryAt)||0,Date.parse(activityGate.hosts?.[address.origin]?.retryAt)||0,
   Date.parse(activityGate.attempts?.[address.href]?.retryAt)||0,address.origin===main?stateBackoff:0);
  if(blocked.has(address.origin)||until>instant)throw Error('来源退避至 '+new Date(until||instant+24*hour).toISOString());
  if(kind==='document'&&documentRequests>=maxDocuments||kind==='asset'&&assetRequests>=maxAssetRequests||kind==='robots'&&robotsRequests>=2)throw Error('本轮请求限额已用完');
  if(lastRequest)await sleep(Math.max(0,1000-(Date.now()-lastRequest)),undefined,{signal});
  if(kind==='document')documentRequests++;else if(kind==='asset')assetRequests++;else robotsRequests++;
  lastRequest=Date.now();progress?.('核对官网轮播 '+(kind==='asset'?'视频或封面':address.pathname));
  const r=await fetcher(address,{redirect:'manual',signal:AbortSignal.any([signal,AbortSignal.timeout(kind==='asset'?60000:25000)]),headers:{'User-Agent':'DSAOperations/0.3 (scdsa.wiki)'}});
  async function deny(){
   blocked.add(address.origin);const retry=r.headers.get('retry-after')||'';
   const seconds=/^\d+$/.test(retry)?Number(retry):null;
   const duration=seconds===null?Math.max(0,(Date.parse(retry)||0)-instant):Number.isSafeInteger(seconds)&&seconds<=31536000?seconds*1000:0;
   control.hosts[address.origin]={...host,retryAt:new Date(instant+Math.max(24*hour,duration)).toISOString()};
   await save(controlFile,control);
   if(address.origin===main){const latest=await json(sharedFile)||{};await save(sharedFile,{...latest,retryAt:control.hosts[address.origin].retryAt,lastIssue:'拒绝、限流或人机验证'})}
  }
  if([401,403,412,429].includes(r.status)||r.headers.get('cf-mitigated')){await deny();await r.body?.cancel();throw Error('来源拒绝、限流或人机验证，已停止该来源')}
  if(kind==='robots'&&r.status===404){await r.body?.cancel();return Buffer.from('')}
  if(!r.ok){await r.body?.cancel();throw Error('来源 HTTP '+r.status)}
  if(Number(r.headers.get('content-length'))>maximum){await r.body?.cancel();throw Error('来源素材超过大小限制')}
  const bytes=await limitedBody(r,maximum);
  if(challenge.test(bytes.toString('utf8',0,Math.min(bytes.length,300000)))){await deny();throw Error('来源人机验证，已停止该来源')}
  return bytes;
 }
 async function allowed(url){
  const u=new URL(url);let host=control.hosts[u.origin]||{};
  let robots=u.origin===main&&fresh(shared.robotsAt,instant,24*hour)?shared.robots:fresh(host.robotsAt,instant,24*hour)?host.robots:undefined;
  if(typeof robots!=='string'){
   robots=(await request(u.origin+'/robots.txt','robots',256000)).toString('utf8');
   host=control.hosts[u.origin]={...host,robots,robotsAt:checkedAt};await save(controlFile,control);
  }
  if(!robotsAllows(robots,u.pathname+u.search))throw Error('robots 未允许该素材路径');
 }
 async function document(url){
  const u=new URL(url);u.hash='';if(u.origin!==main)throw Error('页面不是官方主站');
  const file=path.join(stateDirectory,'hero-source-cache',digest(u.href)+'.json');
  let cache=await json(file),html=cachedHtml(cache,u.href,instant);
  if(html===null){const sharedCache=await json(path.join(stateDirectory,'official-event-cache',digest(u.href)+'.json'));const sharedHtml=cachedHtml(sharedCache,u.href,instant);if(sharedHtml!==null){cache=sharedCache;html=sharedHtml;}}
  if(html!==null)cacheHits++;
  else {await allowed(u.href);html=(await request(u.href,'document',4*1024*1024)).toString('utf8');cache={url:u.href,html,checkedAt,sha256:digest(html)};await save(file,cache)}
  return {url:u.href,html,checked_at:cache.checkedAt};
 }
 const cadence=mediaCadence(config,instant),plans=[main+'/en/',...cadence.events.map(e=>e.url)];
 const documents=[],seen=new Set();
 async function visit(url){
  const canonical=new URL(url);canonical.hash='';if(seen.has(canonical.href))return;seen.add(canonical.href);
  try{
   const shell=await document(url);documents.push(shell);
   const attr=shell.html.match(/data-platform-client-props="([^"]+)"/)?.[1];
   if(attr){const cfg=JSON.parse(decode(attr)),location=cfg.routerParams?.props?.content?.htmlUrl;
    if(location){const u=new URL(location,main);if(u.origin!==main||!u.pathname.startsWith('/alexandria/html/'))throw Error('官网正文入口未通过核验');const body=await document(u.href);documents.push({...body,url,content_url:u.href})}}
  }catch(e){signal.throwIfAborted();pending.push({source:url,reason:e.message})}
 }
 for(const url of plans)await visit(url);
 let discovered=discoverOfficialMedia(documents);
 const links=(discovered.discovered_links||[]).map(x=>typeof x==='string'?x:x.url).filter(Boolean);
 for(const url of links){if(documentRequests>=maxDocuments-1||seen.size>=4)break;try{const u=new URL(url);if(u.origin===main&&/^\/en\/(?:comm-link\/transmission\/\d+-|pledge\/ships\/)/.test(u.pathname))await visit(u.href)}catch{}}
 discovered=discoverOfficialMedia(documents);
 for(const source of discovered.sources||[])sources.push(source);
 pending.push(...(discovered.pending||[]));
 const known=new Set(existing.map(key));
 const candidates=discovered.videos.filter(v=>!known.has(key(v)));
 const eventRank=v=>{
  const match=v.discovery?.event_belt_label?.match(/^([A-Z]{3})\s+(\d+)(?:-(\d+))?$/i);
  if(!match)return -10000;
  const month=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].indexOf(match[1].toUpperCase());
  const date=new Date(instant),start=Date.UTC(date.getUTCFullYear(),month,+match[2]),end=Date.UTC(date.getUTCFullYear(),month,+(match[3]||match[2])+1);
  return instant>=start&&instant<end?10000+start/hour:instant>=end?start/hour:-100000;
 };
 const events=candidates.filter(v=>v.discovery?.event_target_path).sort((a,b)=>eventRank(b)-eventRank(a));
 const homepage=candidates.filter(v=>!v.discovery?.event_target_path).sort((a,b)=>(Date.parse(b.source_updated)||0)-(Date.parse(a.source_updated)||0));
 const limit=positiveLimit(config.max_new_videos,6,6),selected=[];
 for(let i=0;selected.length<limit&&(i<events.length||i<homepage.length);i++){
  if(events[i])selected.push(events[i]);if(selected.length<limit&&homepage[i])selected.push(homepage[i]);
 }
 const additions=[];
 for(const item of selected){
  const files={},assets={};let videoMetadata;
  try{
   for(const [pathname,url,type] of [[item.src,item.source_url,'video'],[item.poster,item.poster_source,'image']]){
    let bytes=assetCache.get(url);if(!bytes){await allowed(url);bytes=await request(url,'asset',type==='video'?75000000:15000000);assetCache.set(url,bytes);}
    const valid=type==='video'?bytes.toString('ascii',4,8)==='ftyp'||bytes.subarray(0,4).toString('hex')==='1a45dfa3':bytes.subarray(0,3).toString('hex')==='ffd8ff'||bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'||bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
    if(!valid)throw Error('素材格式未通过校验');
    const dimensions=await inspect(pathname,bytes,type);if(type==='video')videoMetadata=dimensions;
    files[pathname]=bytes;assets[pathname]={source_url:url,type,file:path.basename(pathname),bytes:bytes.length,sha256:digest(bytes)};
   }
   const eventSource=item.discovery?.event_target_path&&cadence.events.find(event=>new URL(event.url).pathname===new URL(item.source_page).pathname);
   additions.push({video:{...item,...videoMetadata,event_current:Boolean(item.discovery?.event_target_path),...(eventSource?{event_ends_on:eventSource.ends_on}:{}),homepage_current:!item.discovery?.event_target_path,verified:true,verification:{status:'verified',checked_at:checkedAt},first_seen_at:checkedAt},files,assets});known.add(key(item));
  }catch(e){signal.throwIfAborted();pending.push({source:item.source_page,video:item.name,reason:e.message})}
 }
 await save(controlFile,control);
 const retryAt=Math.max(...Object.values(control.hosts).map(host=>Date.parse(host.retryAt)||0),stateBackoff,
  ...Object.values(activityGate.hosts||{}).filter(host=>host&&typeof host==='object').map(host=>Date.parse(host.retryAt)||0),0);
 return {checkedAt,additions,sources,pending,cadenceHours:cadence.hours,retained:new Set(existing.map(key)).size,metrics:{discovered:discovered.videos.length,downloaded:additions.length,documentRequests,assetRequests,robotsRequests,cacheHits,...(retryAt>instant?{retryAt:new Date(retryAt).toISOString()}:{})}};
}

export function createOfficialHeroRefresh(settings,{fetcher=fetch,now=Date.now,sleep=pause,publish=publishHeroCatalog,inspect=inspectHeroMedia}={}){
 return async (context={})=>{
  const options=settings.heroMedia||{};
  if(options.enabled!==true)return {status:'deferred',summary:'官网轮播自动采集尚未启用。',online:false};
  if(!path.isAbsolute(settings.projectRoot||'')||!path.isAbsolute(settings.stateDirectory||''))throw Error('轮播项目与独立状态目录须为绝对路径');
  const root=path.resolve(settings.projectRoot),state=path.resolve(settings.stateDirectory);
  const config={...await json(path.join(root,'media-refresh.config.json')),...options};
  if(!path.isAbsolute(config.publishDirectory||'')||!/^https?:\/\/(?:127\.0\.0\.1|scdsa\.wiki)(?::\d+)?\/?$/.test(config.verifyOrigin||''))throw Error('轮播发布目录或核验地址未配置');
  await safeDirectory(state);
  const statusFile=path.join(state,'hero-refresh-status.json'),prior=await json(statusFile)||{};
  const instant=+now(),cadence=mediaCadence(config,instant),age=instant-Date.parse(prior.checked_at),due=!Number.isFinite(age)||age<0||age>=cadence.hours*hour;
  if(!due)return {status:'unchanged',summary:'轮播核验周期内，保留已发布素材，未重复采集。',online:false,metrics:{nextRunAt:new Date(Date.parse(prior.checked_at)+cadence.hours*hour).toISOString(),videoCount:prior.videoCount||0,lastSuccessAt:prior.checked_at}};
  if(context.mode!=='apply')return {status:'deferred',summary:'官网轮播仅在正式执行步骤下载及发布，预览未联网。',online:false};
  const signal=signalFor(context.signal,4*60*1000);
  const result=await collectOfficialHeroMedia({projectRoot:root,stateDirectory:state,config,fetcher,now,sleep,inspect,signal,progress:context.progress});
  const expected=result.additions.map(x=>x.video);
  const matches=(manifest,video)=>['explore','fleet'].every(pool=>Array.isArray(manifest?.videos?.[pool])&&manifest.videos[pool].some(item=>item.id===video.id&&item.src===video.src&&item.poster===video.poster));
  const verify=async catalog=>{
   // The publisher can reject an individual addition. Verify only pairs present
   // in its proposed catalog; rejected candidates must not cause a false claim.
   const accepted=expected.filter(video=>matches(catalog,video));
   if(!accepted.length)return false;
   const r=await fetcher(new URL('/posters.json',config.verifyOrigin),{redirect:'error',signal:signalFor(signal,10000)});
   if(!r.ok){await r.body?.cancel();return false;}const manifest=JSON.parse((await limitedBody(r,8*1024*1024)).toString('utf8'));
   if(!accepted.every(video=>matches(manifest,video)))return false;
   for(const item of accepted)for(const pathname of [item.src,item.poster]){
    const check=await fetcher(new URL(pathname,config.verifyOrigin),{headers:{Range:'bytes=0-31'},redirect:'error',signal:signalFor(signal,10000)});
    if(check.status!==206||!/^bytes 0-31\/\d+$/.test(check.headers.get('content-range')||'')){await check.body?.cancel();return false}
    if((await limitedBody(check,32)).length!==32)return false;
   }return true;
  };
  const publication=expected.length?await publish({directory:config.publishDirectory,additions:result.additions,checkedAt:result.checkedAt,verify}):null;
  const rejected=Array.isArray(publication?.rejected)?publication.rejected:[];
  for(const row of rejected)result.pending.push({source:expected.find(video=>video.id===row.id)?.source_page||main+'/en/',video:row.id,reason:'发布器保留已有资料：'+String(row.reason).slice(0,160)});
  const rejectedIds=new Set(rejected.map(row=>row.id));
  const published=publication?.status==='published'&&Number.isSafeInteger(publication.added)&&publication.added>0?
   expected.filter(video=>!rejectedIds.has(video.id)&&matches(publication.catalog,video)):[];
  if(publication?.added>0&&published.length!==publication.added)throw Error('轮播发布收据与实际新增清单不一致，不能认定发布成功');
  const changes=published.map(v=>({entry:v.name,field:'首页轮播视频',before:null,after:{id:v.id,source:v.source_page},source:v.source_page}));
  const success=result.metrics.documentRequests+result.metrics.cacheHits>0&&result.sources.length>0&&result.metrics.discovered>0&&!result.metrics.retryAt;
  if(!success&&!result.pending.length)result.pending.push({source:main+'/en/',reason:'本轮未取得可核对的官方视频与封面资料，保留已有内容。'});
  const status={schema:1,checked_at:success?result.checkedAt:prior.checked_at||null,attempted_at:result.checkedAt,videoCount:result.retained+published.length,pending:result.pending,sources:result.sources,metrics:result.metrics};
  await save(statusFile,status);
  return {status:published.length?'changed':result.metrics.retryAt&&!success?'backoff':result.pending.length?'pending':'unchanged',summary:`官网与活动页发现 ${result.metrics.discovered} 段视频，已发布 ${published.length} 段新视频及对应封面，历史素材保留。`,source:main+'/en/',checkedAt:result.checkedAt,online:published.length>0,changes,
   metrics:{...result.metrics,pending:result.pending.length,published:published.length>0,added:published.length,videoCount:status.videoCount,pageReadback:published.length?'verified':'unchanged',lastSuccessAt:status.checked_at,nextRunAt:success?new Date(Date.parse(result.checkedAt)+cadence.hours*hour).toISOString():null},
   verification:result.pending.map(p=>({item:p.video||'官网视频来源',sourceUrl:p.source,sourceName:'RSI 官方轮播与活动页面',checkedAt:result.checkedAt,status:'pending',detail:p.reason})),
   publications:published.length?[{category:'maintenance',status:'changed',online:true,changes:changes.map(change=>({...change,field:'页面维护修复'})),metrics:{published:true,pageReadback:'verified'}}]:[]};
 };
}

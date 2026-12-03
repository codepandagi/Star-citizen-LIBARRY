import {createHash,randomUUID} from 'node:crypto';
import {chmod,lstat,mkdir,readFile,realpath,rename,unlink,writeFile} from 'node:fs/promises';
import {dirname,isAbsolute,join,relative,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {robotsAllows} from './rsi-news.mjs';
import {devTrackerThreads,spectrumArticle} from './rsi-event-content.mjs';

const origin='https://robertsspaceindustries.com',tracker=origin+'/en/community/devtracker';
const hour=3600000,maxFile=16*1024*1024,maxResponse=4*1024*1024;
const sha=value=>value?createHash('sha256').update(value).digest('hex'):null;
const parse=value=>value?JSON.parse(value.toString('utf8').replace(/^\uFEFF/,'')):null;
const challenge=/cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const within=(root,file)=>{const part=relative(root,file);return !isAbsolute(part)&&part!=='..'&&!part.startsWith('..'+(process.platform==='win32'?'\\':'/'));};
async function bytes(file){try{const info=await lstat(file);if(!info.isFile()||info.isSymbolicLink()||info.size>maxFile)throw Error('版本缓存路径或大小无效');return await readFile(file);}catch(error){if(error.code==='ENOENT')return null;throw error;}}
async function atomic(file,value,mode=0o600){const tmp=file+'.'+randomUUID()+'.tmp';try{await writeFile(tmp,value,{flag:'wx',mode,flush:true});await chmod(tmp,mode);await rename(tmp,file);}finally{await unlink(tmp).catch(()=>{});}}
async function body(response){const reader=response.body.getReader(),parts=[];let size=0;try{while(true){const part=await reader.read();if(part.done)return Buffer.concat(parts).toString('utf8');size+=part.value.length;if(size>maxResponse)throw Error('官方版本响应过大');parts.push(part.value);}}finally{await reader.cancel().catch(()=>{});}}
function sourceUrl(value){try{const url=new URL(value);return url.origin===origin&&!url.username&&!url.password&&!url.search&&!url.hash&&
 /^\/spectrum\/community\/SC\/forum\/190048\/thread\/[a-z0-9-]+(?:\/\d+)?\/?$/i.test(url.pathname)&&/patch-notes|release-notes/i.test(url.pathname)?url.href:null;}catch{return null;}}
function timestamp(value){return typeof value==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN;}

// The shared candidate is evidence, not an instruction to publish. Recheck its
// author, title, source, exact build and body digest before using it.
export function verifiedOfficialVersion(row,observed){
 if(!row||!sourceUrl(row.sourceUrl)||typeof row.title!=='string'||!/Star Citizen\s+Alpha.*(?:Patch|Release)\s+Notes/i.test(row.title)||/Feedback/i.test(row.title)||
  !/-CIG$/i.test(row.author||'')||typeof row.body!=='string'||row.body.length<100||row.body.length>200000||
  !Number.isFinite(timestamp(row.publishedAt))||timestamp(row.publishedAt)>observed||!Number.isFinite(timestamp(row.checkedAt))||timestamp(row.checkedAt)>observed||
  row.modifiedAt!=null&&(!Number.isFinite(timestamp(row.modifiedAt))||timestamp(row.modifiedAt)>observed||timestamp(row.modifiedAt)<timestamp(row.publishedAt))||
  sha(Buffer.from(row.body))!==row.bodySha256)return null;
 const builds=[...new Set(row.body.match(/\b\d+\.\d+\.\d+-(?:LIVE|EPTU|PTU)\.\d+\b/g)||[])];
 if(builds.length!==1||row.build!==builds[0])return null;
 const parts=row.build.match(/^(\d+\.\d+\.\d+)-(LIVE|EPTU|PTU)\.(\d+)$/);
 if(!parts||row.channel!==parts[2]||!row.title.includes(parts[3])||!new RegExp('\\b'+parts[2]+'\\b').test(row.title))return null;
 return {...row,sourceUrl:sourceUrl(row.sourceUrl)};
}
export function officialPtuEntry(row,observed){
 const valid=verifiedOfficialVersion(row,observed);if(!valid||valid.channel!=='PTU')throw Error('官方 PTU 正文尚未完成唯一核验');
 const [,fullVersion,,build]=valid.build.match(/^(\d+\.\d+\.\d+)-(PTU)\.(\d+)$/),version=fullVersion.replace(/\.0$/,'');
 const wave=valid.title.match(/\[Wave\s+(\d+)\]/i)?.[1],date=new Date(valid.publishedAt).toISOString().slice(0,10);
 const summary='已核对 CIG 作者、PTU 构建号和官方发布时间。这是测试服内容，不能视作 LIVE 实装。以下保留官方英文正文，中文逐段翻译尚待审校。';
 return {id:'alpha-'+version.replaceAll('.','-')+'-ptu-'+build,version,channel:'PTU',build,state:'testing',date,announced_at:date,
  label:'PTU 测试'+(wave?' · Wave '+wave:''),label_en:'PTU testing'+(wave?' · Wave '+wave:''),
  title:'Alpha '+version+' PTU · 构建 '+build,title_en:valid.title,
  source_title:'RSI Spectrum · CIG Patch Notes',source_url:valid.sourceUrl,
  checked_at:valid.checkedAt,source_checked_at:valid.checkedAt,published_at:valid.publishedAt,modified_at:valid.modifiedAt,
  author:valid.author,managed_by:'officialVersions',body_sha256:valid.bodySha256,
  sections:[{title:'官方核验摘要',title_en:'Official verification summary',body:summary,
    body_en:'Verified CIG author, PTU build and publication time. This is a test build, not a LIVE release. Official English patch notes are retained; reviewed Chinese translation is pending.'},
   {title:'官方英文原文（中文翻译待审校）',title_en:'Official patch notes',body:valid.body,body_en:valid.body}]};
}
const changesFor=entries=>entries.map(row=>({entry:'Star Citizen Alpha '+row.version+' PTU '+row.build,field:'官方PTU版本',before:null,
 after:{id:row.id,build:row.build,channel:row.channel,state:row.state},source:row.source_url}));
const exact=(a,b)=>a?.id===b.id&&a.build===b.build&&a.channel===b.channel&&a.state===b.state&&a.version===b.version&&a.source_url===b.source_url;
const threadIdentity=value=>sourceUrl(value)?new URL(value).pathname.replace(/\/\d+\/?$/,'').replace(/\/$/,''):null;
function retainManualSeed(entry,candidate){
 return entry?.managed_by!=='officialVersions'&&typeof entry?.id==='string'&&/^[a-z0-9-]+$/.test(entry.id)&&
  entry.channel==='PTU'&&entry.state==='testing'&&String(entry.build)===candidate.build&&entry.version===candidate.version&&
  sourceUrl(entry.source_url)&&threadIdentity(entry.source_url)===threadIdentity(candidate.source_url);
}

export function createOfficialVersions(config,{fetcher=fetch,now=Date.now,pause=sleep}={}){
 return async function collect(context={}){
  const options=config.officialVersions;
  const outcome=(status,summary,extra={})=>({status,summary,source:'RSI DevTracker 与 CIG 补丁正文',online:false,...extra});
  if(options?.enabled!==true)return outcome('skipped','独立官方版本核验未启用。');
  const observed=now(),checkedAt=new Date(observed).toISOString(),signal=context.signal||new AbortController().signal;
  signal.throwIfAborted();
  const project=await realpath(resolve(config.projectRoot)),root=await realpath(resolve(config.stateDirectory));
  const target=options.publishSnapshot,targetRoot=typeof target==='string'?await realpath(dirname(target)):null;
  if(!target||!isAbsolute(target)||relative(resolve(target),join(targetRoot,'official-releases.json'))!==''||within(project,targetRoot)||within(root,targetRoot))throw Error('官方版本发布位置无效');
  if(!['preview','apply'].includes(context.mode))throw Error('官方版本执行模式无效');
  const stateFile=join(root,'official-versions-state.json'),candidateFile=join(root,'official-versions-candidate.json');
  const gateFile=join(root,'rsi-source-state.json'),cacheRoot=join(root,'official-event-cache'),backupRoot=join(root,'official-version-backups');
  await mkdir(cacheRoot,{recursive:true,mode:0o700});
  const state=parse(await bytes(stateFile))||{},gate=parse(await bytes(gateFile))||{};
  const save=values=>atomic(stateFile,JSON.stringify(Object.assign(state,values)));
  const originUrl=new URL(options.verifyOrigin||config.publicOrigin);
  if(originUrl.protocol!=='https:'&&!(originUrl.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(originUrl.hostname))||originUrl.username||originUrl.password||originUrl.search||originUrl.hash)throw Error('正式版本回读地址无效');
  const verify=async (expected,{requireBodyHash=true}={})=>{
   for(const entry of expected){
    const response=await fetcher(new URL('/api/changes/'+encodeURIComponent(entry.id),originUrl),{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
    if(!response.ok)return false;const served=JSON.parse(await body(response));
    if(!exact(served,entry)||requireBodyHash&&served.body_sha256!==entry.body_sha256)return false;
   }
   return true;
  };
  const done=(pending,message)=>{
   const receipt={category:'officialVersions',status:'changed',online:true,
    metrics:{published:true,pageReadback:'verified'},changes:pending.changes};
   return outcome(pending.waiting?.length?'pending':'changed',message,{online:true,changes:pending.changes,pending:pending.waiting||[],
    metrics:{...pending.metrics,lastSuccessAt:checkedAt,published:true,pageReadback:'verified'},publications:[receipt],publicationReceipt:receipt,
    checked:[...pending.expected.map(row=>row.id),...(pending.retainedManual||[]).map(row=>row.id)],retainedManual:pending.retainedManual||[],
    verification:[...pending.expected.map(entry=>({item:entry.title,sourceName:'RSI CIG 补丁正文',sourceUrl:entry.source_url,checkedAt,
     method:'核对官方作者、唯一 PTU 构建、正文哈希和发布时间；按准确 ID、构建、环境和来源回读正式接口。',status:'verified',detail:'已发布至正式版本接口；英文原文保留，中文翻译待审校。'})),...(pending.retainedVerification||[])]});
  };
  const recover=async pending=>{
   if(pending.file!==target||!/^[a-f0-9]{64}$/.test(pending.after)||pending.before!==null&&!/^[a-f0-9]{64}$/.test(pending.before)||
    !Array.isArray(pending.expected)||!pending.expected.length||pending.expected.some(row=>row.state!=='testing'||row.channel!=='PTU'||!sourceUrl(row.source_url)))throw Error('版本待核写入记录无效');
   const current=sha(await bytes(target));
   if(current===pending.before){await save({pending:null});return null;}
   if(current!==pending.after)return outcome('failed','版本发布后发现后续修改，已保留现值与写入记录，需核对冲突。');
   let passed=false;try{passed=await verify(pending.expected);}catch{}
   if(passed){await save({pending:null,lastSuccessAt:checkedAt});return done(pending,'官方 PTU 新版本已发布并逐项正式读回。');}
   if(sha(await bytes(target))!==pending.after)return outcome('failed','版本回读期间存在后续修改，已保留现值。');
   if(pending.before){const old=await bytes(join(backupRoot,pending.before+'.json'));if(sha(old)!==pending.before)throw Error('版本回滚备份校验失败');await atomic(target,old,0o644);}else await unlink(target);
   await save({pending:null});return outcome('restored','版本未通过正式回读，已恢复先前内容。',{metrics:{pageReadback:'failed',published:false}});
  };
  if(state.pending){if(context.mode==='preview')return outcome('pending','上轮版本写入待核，预览不修改正式内容。');const prior=await recover(state.pending);if(prior)return prior;}
  const news=parse(await bytes(join(root,'rsi-news-state.json')))||{};
  const until=Math.max(Date.parse(state.retryAt)||0,Date.parse(gate.retryAt)||0,
   news.lastIssue==='拒绝、限流或人机验证'?Date.parse(news.retryAt)||0:0);
  if(until>observed)return outcome('backoff','RSI 来源仍处于退避，保留现有版本，不重复请求。',{metrics:{retryAt:new Date(until).toISOString()}});
  let requests=0,blocked=false,retryHeader,robots=gate.robots;
  const request=async url=>{
   signal.throwIfAborted();if(blocked)throw Error('RSI 来源本轮已停止');if(++requests>5)throw Error('官方版本本轮请求预算已用完');
   if(requests>1)await pause(1000,undefined,{signal});
   const response=await fetcher(url,{redirect:'manual',headers:{'User-Agent':'DSAOperations/0.3 (scdsa.wiki)'},signal:AbortSignal.any([signal,AbortSignal.timeout(16000)])});
   retryHeader=response.headers.get('Retry-After');const html=await body(response);
   blocked=[401,403,412,429].includes(response.status)||Boolean(response.headers.get('cf-mitigated'))||challenge.test(html);
   if(blocked||!response.ok)throw Error('RSI HTTP '+response.status);return html;
  };
  const cached=async url=>{
   const filename=join(cacheRoot,sha(Buffer.from(url))+'.json'),prior=parse(await bytes(filename));
   if(prior?.url===url&&typeof prior.html==='string'&&observed-Date.parse(prior.checkedAt)>=0&&observed-Date.parse(prior.checkedAt)<6*hour)return {html:prior.html,checkedAt:prior.checkedAt};
   if(!robotsAllows(robots,new URL(url).pathname))throw Error('官方版本路径被 robots 禁止');
   const html=await request(url);await atomic(filename,JSON.stringify({url,checkedAt,html}));return {html,checkedAt};
  };
  const legacy=parse(await bytes(join(root,'official-version-candidate.json')))||{};
  const own=parse(await bytes(candidateFile))||{};
  const oldRows=[...(own.entries||[]),...(legacy.entries||[])];
  // Previously verified historical PTU notes remain publishable evidence. Their
  // original source check times remain unchanged, even when not in today's top 3.
  const historical=new Map();
  for(const row of oldRows){const valid=verifiedOfficialVersion(row,observed);if(valid?.channel!=='PTU')continue;
   const key=valid.build+'|'+valid.sourceUrl,prior=historical.get(key);
   if(!prior||timestamp(valid.checkedAt)>timestamp(prior.checkedAt))historical.set(key,valid);}
  let evidence=[...historical.values()],waiting=[];
  try{
   if(typeof robots!=='string'||!(observed-Date.parse(gate.robotsAt)>=0&&observed-Date.parse(gate.robotsAt)<24*hour)){
    robots=await request(origin+'/robots.txt');await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,retryAt:null}));
   }
   context.progress?.('核对官方 DevTracker 与准确 CIG 补丁正文，独立于 Wiki 和活动 FAQ。');
   const index=await cached(tracker);
   const threads=devTrackerThreads(index.html).filter(row=>sourceUrl(row.url)&&!/Feedback/i.test(row.title)).slice(0,3);
   if(!threads.length)waiting.push('官方追踪未提供可核验的补丁日志链接。');
   for(const thread of threads){
    if(blocked)break;
    try{
     // Reuse independently verified saved bodies while fresh; retain the original
     // checkedAt and digest rather than claiming a new upstream body request.
     const previous=oldRows.find(row=>row.sourceUrl===thread.url&&verifiedOfficialVersion(row,observed)&&observed-timestamp(row.checkedAt)<6*hour);
     let row=previous;
     if(!row){const page=await cached(thread.url),article=spectrumArticle(page.html,thread.url,observed);
      const builds=[...new Set(article.body.match(/\b\d+\.\d+\.\d+-(?:LIVE|EPTU|PTU)\.\d+\b/g)||[])];
      row={...article,build:builds.length===1?builds[0]:null,channel:builds.length===1?builds[0].match(/-(LIVE|EPTU|PTU)\./)[1]:null,
       checkedAt:page.checkedAt,bodySha256:sha(Buffer.from(article.body))};}
     const verified=verifiedOfficialVersion(row,observed);
     if(!verified)throw Error('补丁作者、标题、构建或正文校验未通过');
     if(verified.channel!=='PTU'){waiting.push(verified.build+' 暂不自动发布：LIVE 晋升或 EPTU 需要独立审核。');continue;}
     const index=evidence.findIndex(row=>row.build===verified.build&&row.sourceUrl===verified.sourceUrl);
     if(index<0)evidence.push(verified);else evidence[index]=verified;
    }catch(error){waiting.push('官方补丁正文待核：'+String(error.message).slice(0,120));}
   }
   await atomic(candidateFile,JSON.stringify({schema:1,checkedAt,sourceUrl:tracker,entries:evidence,pending:waiting}));
   if(blocked)throw Error('RSI 来源本轮拒绝或限流');
   await save({retryAt:null,lastCheckedAt:checkedAt});
  }catch(error){
   if(signal.aborted)throw signal.reason;
   const delay=/^\d+$/.test(retryHeader||'')?+retryHeader*1000:(Date.parse(retryHeader)||0)-observed;
   const retryAt=new Date(observed+Math.max(blocked?24*hour:15*60000,delay)).toISOString();
   await save({retryAt,lastIssue:blocked?'拒绝、限流或人机验证':'官方版本结构待核'});
   if(blocked)await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,retryAt,lastIssue:'拒绝、限流或人机验证'}));
   return outcome(blocked?'backoff':'failed',blocked?'RSI 拒绝、限流或返回验证，已停止来源。':'官方版本核验未完成，保留原版本历史。',
    {failed:[String(error.message).slice(0,160)],metrics:{retryAt,requests}});
  }
  const oldBytes=await bytes(target),overlay=parse(oldBytes)||{schema:1,entries:[]};
  if(overlay.schema!==1||!Array.isArray(overlay.entries)||new Set(overlay.entries.map(row=>row.id)).size!==overlay.entries.length)throw Error('共享版本基线无效，保留现值');
  const seed=parse(await bytes(join(project,'sources/releases/catalog.json')))||{};
  if(!Array.isArray(seed.entries))throw Error('发行包版本历史缺失，停止发布');
  const fresh=[],known=[],manual=[];
  const sameRecord=(old,entry)=>old.id===entry.id||old.channel===entry.channel&&String(old.build)===entry.build;
  for(const row of evidence){const entry=officialPtuEntry(row,observed),seedMatches=seed.entries.filter(old=>sameRecord(old,entry)),matches=overlay.entries.filter(old=>sameRecord(old,entry));
   if(seedMatches.length===1&&retainManualSeed(seedMatches[0],entry)){
    // The seed is the reviewed manual baseline. A comment/post URL suffix is
    // not a new patch note, and absence of a generated digest is not a conflict.
    if(!manual.some(old=>old.id===seedMatches[0].id))manual.push(seedMatches[0]);
    if(matches.some(old=>!exact(old,entry)||old.body_sha256!==entry.body_sha256))waiting.push(entry.id+' 与已有运行时版本记录冲突，未覆盖。');
   }else if(seedMatches.length){waiting.push(entry.id+' 与现有人工版本记录冲突，未覆盖。');}
   else if(matches.length){if(matches.every(old=>exact(old,entry)&&old.body_sha256===entry.body_sha256))known.push(entry);else waiting.push(entry.id+' 与已有运行时版本记录冲突，未覆盖。');}
   else if(!fresh.some(old=>old.id===entry.id))fresh.push(entry);
  }
  const retainedManual=manual.map(({id,build,channel,state,version,source_url})=>({id,build,channel,state,version,source_url}));
  const manualVerified=manual.length?await verify(manual,{requireBodyHash:false}).catch(()=>false):true;
  if(!manualVerified)waiting.push('已保留的人工 PTU 记录未通过原 ID、构建、环境和来源读回，未覆盖。');
  const retainedVerification=manual.map(entry=>({item:entry.title||entry.id,sourceName:'正式站既有人工版本记录',sourceUrl:entry.source_url,checkedAt,
   method:'按原人工记录的 ID、版本、PTU 构建、环境和来源回读，不要求生成器正文哈希。',status:manualVerified?'verified':'pending',
   detail:'保留原人工标题与正文；未用新抓取原文覆盖或声称已更新人工译文。'}));
  const metrics={checkedAt,lastSuccessAt:state.lastSuccessAt||null,sourceCheckedAt:evidence.map(row=>row.checkedAt),requests,checked:evidence.length,pending:waiting.length,
   retainedManual:retainedManual.map(row=>row.id),retainedManualVerified:manualVerified};
  if(!fresh.length){const knownVerified=known.length?await verify(known).catch(()=>false):true,online=(known.length+manual.length)>0&&knownVerified&&manualVerified;
   return outcome(waiting.length||known.length&&!online?'pending':'unchanged',waiting.length?'部分官方版本仍待核，已有历史保留。':'官方版本核验完成，未发现未发布的 PTU 构建。',
    {pending:waiting,online,checked:[...known.map(row=>row.id),...retainedManual.map(row=>row.id)],retainedManual,verification:retainedVerification,
     metrics:{...metrics,pageReadback:online?'verified':known.length+manual.length?'failed':'not_applicable'}});}
  const changes=changesFor(fresh);
  if(context.mode==='preview')return outcome('changed','已核对官方 PTU 候选；预览未发布。',{changes,pending:waiting,metrics});
  const content=Buffer.from(JSON.stringify({...overlay,schema:1,checked_at:checkedAt,entries:[...overlay.entries,...fresh]})+'\n');
  if(content.length>maxFile)throw Error('共享版本文件超过大小限制，保留原历史');
  if(oldBytes){await mkdir(backupRoot,{recursive:true,mode:0o700});await writeFile(join(backupRoot,sha(oldBytes)+'.json'),oldBytes,{flag:'wx',mode:0o600,flush:true}).catch(error=>{if(error.code!=='EEXIST')throw error;});}
  if(sha(await bytes(target))!==sha(oldBytes))return outcome('failed','版本发布前存在其他修改，已保留现值。');
  const pending={file:target,before:sha(oldBytes),after:sha(content),expected:fresh,changes,metrics,waiting,retainedManual,retainedVerification};
  signal.throwIfAborted();await save({pending});await atomic(target,content,0o644);
  return await recover(pending)||outcome('failed','本轮版本写入未完成，已有内容保留。');
 };
}

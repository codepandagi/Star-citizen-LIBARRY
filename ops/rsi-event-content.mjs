import {createHash,randomUUID} from 'node:crypto';
import {chmod,lstat,mkdir,readFile,realpath,rename,unlink,writeFile} from 'node:fs/promises';
import {dirname,isAbsolute,join,relative,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {robotsAllows} from './rsi-news.mjs';

const origin='https://robertsspaceindustries.com';
const faqUrl=origin+'/spectrum/community/SC/forum/1/thread/iae-2956-faq-choose-your-adventure/575984';
const trackerUrl=origin+'/en/community/devtracker';
const marauderUrl=origin+'/en/comm-link/transmission/21345-Drake-Marauder';
const limit=4*1024*1024,hour=3_600_000;
const sha=value=>value?createHash('sha256').update(value).digest('hex'):null;
const parse=value=>value?JSON.parse(value.toString('utf8').replace(/^\uFEFF/,'')):null;
const challenge=/cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
const text=value=>String(value||'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>')
 .replace(/&#(?:x([a-f0-9]+)|(\d+));/gi,(_,hex,decimal)=>{const code=parseInt(hex||decimal,hex?16:10);return code<=0x10ffff?String.fromCodePoint(code):'';});
const normalized=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
const inside=(root,file)=>{const part=relative(root,file);return !isAbsolute(part)&&part!=='..'&&!part.startsWith('..'+(process.platform==='win32'?'\\':'/'));};
async function bytes(file){try{const info=await lstat(file);if(!info.isFile()||info.size>limit)throw Error('官方活动缓存类型或大小无效');return await readFile(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
async function atomic(file,value,mode=0o640){const temporary=file+'.'+randomUUID()+'.tmp';try{await writeFile(temporary,value,{flag:'wx',mode,flush:true});if(mode===0o644)await chmod(temporary,mode);await rename(temporary,file);}finally{await unlink(temporary).catch(()=>{});}}
async function responseBody(response){const reader=response.body.getReader(),chunks=[];let size=0;try{while(true){const part=await reader.read();if(part.done)return Buffer.concat(chunks).toString('utf8');size+=part.value.length;if(size>limit)throw Error('官方活动响应过大');chunks.push(part.value);}}finally{await reader.cancel().catch(()=>{});}}
function threadKey(value){try{const url=new URL(value);if(url.origin!==origin)return null;return url.pathname.match(/^\/spectrum\/community\/SC\/forum\/\d+\/thread\/[^/]+/)?.[0]||null;}catch{return null;}}

export function spectrumArticle(html,url,observed){
 const candidates=[];
 const visit=value=>{if(Array.isArray(value)){value.forEach(visit);return;}if(!value||typeof value!=='object')return;
  if(value['@type']==='DiscussionForumPosting')candidates.push(value);if(value['@graph'])visit(value['@graph']);};
 for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
  if(!/\btype\s*=\s*["']application\/ld\+json["']/i.test(match[1]))continue;
  try{visit(JSON.parse(match[2]));}catch{}
 }
 const rows=candidates.filter(row=>threadKey(row.url)===threadKey(url)&&typeof row.articleBody==='string'&&row.articleBody.length>100&&
  row.articleBody.length<200000&&/-CIG$/i.test(row.author?.identifier||'')&&Number.isFinite(Date.parse(row.datePublished))&&
  Date.parse(row.datePublished)<=observed&&(!row.dateModified||Number.isFinite(Date.parse(row.dateModified))&&Date.parse(row.dateModified)<=observed));
 if(rows.length!==1)throw Error('未取得唯一且已核作者的官方 Spectrum 正文');
 return {title:rows[0].name,body:rows[0].articleBody,publishedAt:rows[0].datePublished,modifiedAt:rows[0].dateModified||null,
  author:rows[0].author.identifier,sourceUrl:url};
}

export function faqStockNotes(article,catalogue,checkedAt){
 if(!/IAE\s+2956/i.test(article.title)||!Array.isArray(catalogue?.ships))throw Error('FAQ 或官方型号目录不匹配');
 const section=article.body.split('Will there be quantity stock-limited ships?')[1]?.split("Is there anything else that's new this IAE?")[0];
 if(!section||!/one per account/i.test(section))throw Error('FAQ 缺少明确的限量整船规则');
 const waves=[...section.matchAll(/Wave\s+(\d+)\s*-\s*(\d{2}):(\d{2})\s+UTC/gi)];
 if(waves.length!==6||waves.some((row,i)=>+row[1]!==i+1||+row[2]>23||+row[3]>59))throw Error('FAQ 限量波次格式变化，保留旧排期');
 const year=new Date(article.publishedAt).getUTCFullYear();
 const starts=[...section.matchAll(/Starting on\s+([A-Z][a-z]+)\s+(\d{1,2})\s*\([^\n)]*\)\s*:\s*([^\r\n]+)/g)];
 if(!starts.length||starts.length>20)throw Error('FAQ 缺少可核对的具体销售日期');
 const ships={};
 for(const start of starts){
  const month=months.indexOf(start[1]),day=+start[2],date=Date.UTC(year,month,day);
  if(month<0||new Date(date).getUTCDate()!==day||Math.abs(date-Date.parse(article.publishedAt))>180*24*hour)throw Error('FAQ 日期不明确');
  const models=start[3].split(/,\s*/).map(label=>{
   const name=normalized(label),matches=catalogue.ships.filter(row=>normalized(row.name)===name||name.endsWith(' '+normalized(row.name)));
   if(matches.length!==1)throw Error('FAQ 型号无法唯一匹配：'+label);return matches[0];
  });
  const ids=models.map(row=>String(row.id));
  let prior=-1,offset=0;
  const events=waves.map((wave,index)=>{
   const minutes=+wave[2]*60+(+wave[3]);if(minutes<=prior)offset+=24*60;prior=minutes;
   return {title:'IAE 2956 限量整船补货 · 第 '+(index+1)+' 波',title_en:'IAE 2956 limited whole-ship restock · Wave '+(index+1),
    starts_at:new Date(date+(minutes+offset)*60_000).toISOString(),source_url:article.sourceUrl,checked_at:checkedAt,model_ids:ids,
    note:'每款每账号限购一艘；此为整船补货排期，库存、WB 与升级购买项分别以商店为准。',
    note_en:'One of each per account. This is a whole-ship restock schedule; verify stock, Warbond and upgrade options separately.'};
  });
  for(const model of models){const id=String(model.id);if(ships[id])throw Error('FAQ 存在重复型号排期');ships[id]={name:model.name,
   source_url:article.sourceUrl,checked_at:checkedAt,sale_events:events};}
 }
 return {ships};
}

export function devTrackerThreads(html){
 const rows=new Map();
 for(const link of html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi)){
  let url;try{url=new URL(text(link[1]),origin);}catch{continue;}
  if(!threadKey(url.href))continue;
  const title=text(link[2].replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
  if(!/(?:patch notes|release notes|\b(?:PTU|EPTU|LIVE)\b)/i.test(title+' '+url.pathname))continue;
  const key=threadKey(url.href);if(!rows.has(key))rows.set(key,{title,url:url.href});
 }
 // Some official pages embed the same public links inside JSON rather than anchors.
 for(const match of html.matchAll(/(?:https?:\/\/robertsspaceindustries\.com)?\/spectrum\/community\/SC\/forum\/\d+\/thread\/[a-z0-9-]*(?:patch-notes|release-notes)[a-z0-9-]*(?:\/\d+)?/gi)){
  const url=new URL(match[0],origin).href,key=threadKey(url);if(!rows.has(key))rows.set(key,{title:new URL(url).pathname.split('/').at(-1),url});
 }
 return [...rows.values()].slice(0,20);
}

export function alexandriaLocation(shell){
 const attribute=shell.match(/\bdata-platform-client-props\s*=\s*"([^"]+)"/i)?.[1];
 if(!attribute)throw Error('官方文章缺少已知公开正文入口');
 const data=JSON.parse(text(attribute)),value=data.routerParams?.props?.content?.htmlUrl;
 const url=new URL(value,origin);
 if(url.origin!==origin||!url.pathname.startsWith('/alexandria/html/')||url.username||url.password||url.search)throw Error('官方文章正文入口不在允许范围');
 return url.href;
}

export function marauderFields(html){
 const labels=['LENGTH','WIDTH','HEIGHT','GUNS','MISSILES','SHIELDS'],values=new Map(labels.map(key=>[key,new Set()]));
 const visit=value=>{if(Array.isArray(value)){value.forEach(visit);return;}if(!value||typeof value!=='object')return;
  if(values.has(value.label)&&typeof value.value==='string')values.get(value.label).add(text(value.value).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim());
  Object.values(value).forEach(visit);};
 for(const match of html.matchAll(/\s:[a-z-]+\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)){
  try{visit(JSON.parse(text(match[1]||match[2])));}catch{}
 }
 const body=text(html),facts={model:'Marauder',medium_fighter:/medium\s+fighter/i.test(body),fly_now:/FLY NOW/.test(body),technical:{}};
 if(!/Marauder/i.test(body)||!facts.medium_fighter||!facts.fly_now)throw Error('Marauder 正文缺少型号、中型战斗机或 FLY NOW 的明确文本');
 for(const [label,items] of values){if(items.size!==1||![...items][0])throw Error('Marauder 技术标签缺失或存在多个值：'+label);facts.technical[label]=[...items][0];}
 return facts;
}

export function marauderSummary(facts){
 if(facts.model!=='Marauder'||facts.medium_fighter!==true||facts.fly_now!==true)throw Error('新船身份与销售文本未核对');
 const dimensions=['LENGTH','WIDTH','HEIGHT'].map(key=>{const value=facts.technical[key].match(/^(\d+(?:\.\d+)?)m$/i)?.[1];
  if(!value||+value<=0||+value>10000)throw Error('新船尺寸格式尚不支持');return value;});
 const guns=facts.technical.GUNS.match(/^(\d+)x\s+S(\d+)\s*\(Swappable\)$/i),shields=facts.technical.SHIELDS.match(/^(\d+)x\s+S(\d+)$/i);
 if(!guns||!shields||+guns[1]<1||+guns[1]>100||+shields[1]<1||+shields[1]>100||+guns[2]<1||+guns[2]>20||+shields[2]<1||+shields[2]>20||!facts.technical.MISSILES)throw Error('新船武器或护盾规格格式尚不支持');
 return {zh:'官网最新核验显示，Marauder 为中型战斗机，页面标记 FLY NOW。官网规格为长 '+dimensions[0]+' 米、宽 '+dimensions[1]+' 米、高 '+dimensions[2]+
  ' 米，配有 '+guns[1]+' 个可更换的 S'+guns[2]+' 武器挂点和 '+shields[1]+' 面 S'+shields[2]+' 护盾。导弹配置保留官方原文“'+facts.technical.MISSILES+'”。',
  en:'Latest official-page verification identifies Marauder as a medium fighter. The page says FLY NOW. Listed dimensions are '+dimensions[0]+' m long, '+dimensions[1]+
  ' m wide and '+dimensions[2]+' m high. It has '+guns[1]+' swappable S'+guns[2]+' weapon mounts and '+shields[1]+' S'+shields[2]+
  ' shields. The official missile configuration is “'+facts.technical.MISSILES+'”.'};
}
function generatedDescription(previous,priorGenerated,next){
 const original=typeof previous==='string'?previous:'';
 const base=priorGenerated&&original.endsWith(priorGenerated)?original.slice(0,-priorGenerated.length).replace(/\n\n$/,''):original;
 return base?base+'\n\n'+next:next;
}
const semantic=value=>JSON.stringify(value, (key,item)=>key==='checked_at'?undefined:item);
const eventsSignature=events=>JSON.stringify((events||[]).map(event=>Object.fromEntries(
 ['title','title_en','note','note_en','starts_at','source_url','checked_at','model_ids'].map(key=>[key,event[key]??null]))));

export function createOfficialEventContent(config,{fetcher=fetch,now=Date.now,pause=sleep}={}){
 return async function collect(context={}){
  const options=config.officialEvents;if(options?.enabled!==true)return null;
  const observed=now(),checkedAt=new Date(observed).toISOString(),signal=context.signal||new AbortController().signal;
  const project=await realpath(resolve(config.projectRoot)),stateRoot=await realpath(resolve(config.stateDirectory));
  const target=options.publishSnapshot,targetRoot=await realpath(dirname(target||''));
  if(!isAbsolute(target)||relative(resolve(target),join(targetRoot,'official-ship-notes.json'))!==''||inside(project,targetRoot)||inside(stateRoot,targetRoot))throw Error('官方排期发布位置无效');
  const stateFile=join(stateRoot,'rsi-event-content-state.json'),gateFile=join(stateRoot,'rsi-source-state.json');
  const cacheRoot=join(stateRoot,'official-event-cache'),backupRoot=join(stateRoot,'event-content-backups');
  await mkdir(cacheRoot,{recursive:true,mode:0o700});
  const state=parse(await bytes(stateFile))||{},gate=parse(await bytes(gateFile))||{},news=parse(await bytes(join(stateRoot,'rsi-news-state.json')))||{};
  const save=values=>atomic(stateFile,JSON.stringify(Object.assign(state,values)));
  const result=(status,summary,extra={})=>({status,summary,source:'RSI 官方 FAQ、DevTracker 与 CIG 版本正文',online:false,...extra});
  const verification=(status,detail,url=faqUrl,item='官方限量整船排期')=>({item,sourceName:'RSI 官方正文',sourceUrl:url,
   method:'核对官方 CIG 作者、正文、明确 UTC 波次、销售日期和唯一官方型号；写入后核对公开接口。',status,detail,checkedAt});
  const readback=async expected=>{
   const base=new URL(config.publicOrigin);if(base.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||base.username||base.password)throw Error('排期仅回读本机正式接口');
   const response=await fetcher(new URL('/api/ccu/catalog?scope=ships',base),{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
   if(!response.ok)return false;const value=JSON.parse(await responseBody(response));if(!Array.isArray(value.ships))return false;
   const map=new Map(value.ships.map(row=>[String(row.id),row]));
   return Object.entries(expected.ships).every(([id,note])=>{const item=map.get(id)?.official_content;
    return normalized(map.get(id)?.name)===normalized(note.name)&&item?.checked_at===note.checked_at&&
     eventsSignature(item.sale_events)===eventsSignature(note.sale_events)&&
     ['description_zh','description_en'].every(key=>note[key]==null||item[key]===note[key]);});
  };
  const settle=async pending=>{
   const current=await bytes(target);if(pending.file!==target||!/^[a-f0-9]{64}$/.test(pending.after)||pending.before!==null&&!/^[a-f0-9]{64}$/.test(pending.before))throw Error('排期待核记录无效');
   if(sha(current)===pending.before){await save({pending:null});return null;}
   if(sha(current)!==pending.after)return result('failed','排期发布后存在其他修改，已保留现值。');
   let passed=false;try{passed=await readback(pending.expected);}catch{}
   if(passed){await save({pending:null,lastSuccessAt:checkedAt});return result('changed','官方排期与结构化舰船内容已更新，逐型号页面回读通过。',{
    online:true,changes:pending.changes,checked:pending.checked,verification:[verification('verified','正文排期与正式接口逐项一致。')],
    metrics:{lastSuccessAt:checkedAt,checkedAt,published:true,models:Object.keys(pending.expected.ships).length}});}
   if(sha(await bytes(target))!==pending.after)return result('failed','排期回读时存在其他修改，已保留现值。');
   if(pending.before){const old=await bytes(join(backupRoot,pending.before+'.json'));if(sha(old)!==pending.before)throw Error('排期备份校验失败');await atomic(target,old,0o644);}else await unlink(target);
   await save({pending:null});return result('restored','排期未通过页面回读，已恢复之前记录。',{verification:[verification('failed','正式接口与本轮排期不一致。')]});
  };
  if(state.pending){if(context.mode==='preview')return result('deferred','排期上轮发布待核，正式执行先核对现值。');const prior=await settle(state.pending);if(prior)return prior;}
  const until=Math.max(Date.parse(gate.retryAt)||0,Date.parse(state.retryAt)||0,news.lastIssue==='拒绝、限流或人机验证'?Date.parse(news.retryAt)||0:0);
  if(until>observed)return result('backoff','RSI 来源处于退避，保留已有排期与版本证据。',{retryable:false,metrics:{retryAt:new Date(until).toISOString(),lastSuccessAt:state.lastSuccessAt||null},verification:[verification('backoff','遵守现有来源退避。')]});
  let requests=0,blocked=false,retryHeader=null,robots=gate.robots;
  const request=async url=>{
   signal.throwIfAborted();if(blocked)throw Error('该来源已停止');if(++requests>8)throw Error('本轮官方正文请求上限');
   if(requests>1)await pause(1000,undefined,{signal});
   const response=await fetcher(url,{redirect:'manual',headers:{'User-Agent':'DSAOperations/0.3 (scdsa.wiki)'},signal:AbortSignal.any([signal,AbortSignal.timeout(16000)])});
   retryHeader=response.headers.get('Retry-After');const html=await responseBody(response);
   blocked=[401,403,429].includes(response.status)||Boolean(response.headers.get('cf-mitigated'))||challenge.test(html);
   if(blocked||!response.ok)throw Error('RSI HTTP '+response.status);return html;
  };
  const cached=async url=>{
   if(!robotsAllows(robots,new URL(url).pathname))throw Error('该官方路径未获访问规则允许');
   const file=join(cacheRoot,sha(Buffer.from(url))+'.json'),prior=parse(await bytes(file));
   const age=observed-Date.parse(prior?.checkedAt);if(age>=0&&age<5*60_000&&prior.url===url&&typeof prior.html==='string')return prior.html;
   const html=await request(url);await atomic(file,JSON.stringify({url,checkedAt,html}));return html;
  };
  let expected,article,versionEvidence=[],versionPending=[],structuredEvidence=[],structuredUpdates={};
  try{
   if(typeof robots!=='string'||!(observed-Date.parse(gate.robotsAt)>=0&&observed-Date.parse(gate.robotsAt)<24*hour)){
    robots=await request(origin+'/robots.txt');await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,retryAt:null}));
   }
   context.progress?.('核对官方活动 FAQ 的正文与限量整船波次');
   article=spectrumArticle(await cached(faqUrl),faqUrl,observed);
   const directory=parse(await bytes(join(dirname(target),'official-ships.json')))||parse(await bytes(join(project,'sources/official-ships-observations.json')));
   expected=faqStockNotes(article,directory,checkedAt);
   try{
    const threads=devTrackerThreads(await cached(trackerUrl));
    if(!threads.length)versionPending.push('DevTracker 未提供可解析的公开版本链接，保留已有版本记录。');
    for(const thread of threads.slice(0,3)){
     try{
     const official=spectrumArticle(await cached(thread.url),thread.url,observed);
     const builds=[...new Set(official.body.match(/\b\d+\.\d+\.\d+-(?:LIVE|EPTU|PTU)\.\d+\b/g)||[])];
     if(builds.length!==1){versionPending.push('官方版本正文构建号不唯一：'+thread.url);continue;}
     const build=builds[0];versionEvidence.push({title:official.title,sourceUrl:thread.url,build,
      channel:build.match(/-(LIVE|EPTU|PTU)\./)[1],publishedAt:official.publishedAt,modifiedAt:official.modifiedAt,
      author:official.author,checkedAt,bodySha256:sha(Buffer.from(official.body)),body:official.body,applied:false});
     }catch(error){versionPending.push('版本正文待核：'+String(error.message).slice(0,140));if(blocked)break;}
    }
   }catch(error){versionPending.push('版本发现待核：'+String(error.message).slice(0,160));}
   const registryFile=join(stateRoot,'official-source-registry.json'),priorRegistry=parse(await bytes(registryFile))||{sources:[]};
   const registry=new Map((priorRegistry.sources||[]).map(row=>[row.source_url,row]));
   for(const [source_url,kind] of [[faqUrl,'official-event-faq'],[trackerUrl,'official-devtracker'],[origin+'/graphql','official-ship-directory']]){
    registry.set(source_url,{...registry.get(source_url),source_url,kind,enabled:true,last_checked_at:checkedAt,
     ...(source_url===faqUrl?{last_success_at:checkedAt,body_sha256:sha(Buffer.from(article.body)),status:'verified'}:{})});
   }
   try{
    if(blocked)throw Error('该来源已停止');
    const shell=await cached(marauderUrl),content_url=alexandriaLocation(shell),body=await cached(content_url),facts=marauderFields(body);
    const field_sha256=sha(Buffer.from(JSON.stringify(facts))),prior=registry.get(marauderUrl);
    let baseline=prior?.field_sha256;
    if(!baseline){try{const seedBody=await bytes(join(project,'sources/official-discovery-20261118/marauder.html'));
     if(seedBody)baseline=sha(Buffer.from(JSON.stringify(marauderFields(seedBody.toString('utf8')))));}catch{}}
    const changed=Boolean(baseline&&baseline!==field_sha256);
    let autoUpdated=false,unsupported=false;
    if(changed||prior?.managed_summary===true){
     try{
      const summary=marauderSummary(facts);
      const directory=parse(await bytes(join(dirname(target),'official-ships.json')))||parse(await bytes(join(project,'sources/official-ships-observations.json')));
      const matches=directory?.ships?.filter(row=>String(row.id)==='329'&&row.name==='Marauder');
      if(matches?.length!==1)throw Error('新船 ID 329 与官方目录不匹配');
      const liveNotes=parse(await bytes(target)),seedNotes=parse(await bytes(join(project,'sources/official-ship-notes.json')));
      const seeded=seedNotes?.ships?.['329'],runtime=liveNotes?.ships?.['329'];
      const old=Date.parse(seeded?.checked_at)>Date.parse(runtime?.checked_at)?{...runtime,...seeded}:{...seeded,...runtime};
      if(old.name&&old.name!=='Marauder')throw Error('新船中文说明存在型号冲突');
      structuredUpdates['329']={...old,name:'Marauder',source_url:marauderUrl,checked_at:checkedAt,sale_events:old.sale_events||[],
       description_zh:generatedDescription(old.description_zh,old.generated_description_zh,summary.zh),
       description_en:generatedDescription(old.description_en,old.generated_description_en,summary.en),
       generated_description_zh:summary.zh,generated_description_en:summary.en};
      autoUpdated=true;
     }catch(error){unsupported=true;versionPending.push('Marauder 字段虽已取得，自动说明格式待核：'+String(error.message).slice(0,100));}
    }
    const record={source_url:marauderUrl,content_url,kind:'official-new-ship-article',enabled:true,model_id:'329',
     first_seen_at:prior?.first_seen_at||checkedAt,last_checked_at:checkedAt,last_success_at:checkedAt,status:'verified',
     body_sha256:sha(Buffer.from(body)),field_sha256,facts,requires_review:unsupported||(!autoUpdated&&prior?.requires_review===true),
     structured_update_verified:autoUpdated,
     managed_summary:autoUpdated||prior?.managed_summary===true,
     ...(changed?{previous_field_sha256:baseline,changed_at:checkedAt}:{})};
    registry.set(marauderUrl,record);structuredEvidence.push(record);
    if(record.requires_review)versionPending.push('Marauder 官方销售页正文或技术字段有变更，保留现有页面说明并待审核差异。');
   }catch(error){
    const prior=registry.get(marauderUrl)||{};
    registry.set(marauderUrl,{...prior,source_url:marauderUrl,kind:'official-new-ship-article',enabled:true,model_id:'329',
     last_checked_at:checkedAt,status:'pending',pending_reason:String(error.message).slice(0,180)});
    versionPending.push('Marauder 官方文章复核待核：'+String(error.message).slice(0,140));
   }
   await atomic(registryFile,JSON.stringify({schema:1,checked_at:checkedAt,sources:[...registry.values()]}));
   if(blocked){const value=/^\d+$/.test(retryHeader||'')?+retryHeader*1000:(Date.parse(retryHeader)||0)-observed;
    await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,lastIssue:'拒绝、限流或人机验证',retryAt:new Date(observed+Math.max(24*hour,value)).toISOString()}));}
   const versionFile=join(stateRoot,'official-version-candidate.json'),priorVersions=parse(await bytes(versionFile));
   const versionMap=new Map((priorVersions?.entries||[]).map(row=>[row.build+'|'+row.sourceUrl,row]));
   if(versionEvidence.length){
    try{
     const base=new URL(config.publicOrigin);
     if(base.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||base.username||base.password)throw Error('版本回读必须使用本机接口');
     const response=await fetcher(new URL('/api/changes?limit=100',base),{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])});
     if(!response.ok)throw Error('版本页面 HTTP '+response.status);
     const served=JSON.parse(await responseBody(response));
     for(const row of versionEvidence){
      const parts=row.build.match(/^(\d+\.\d+\.\d+)-(LIVE|EPTU|PTU)\.(\d+)$/);
      const matches=(served.data||[]).filter(item=>item.channel===parts[2]&&String(item.build)===parts[3]&&
       threadKey(item.source_url)===threadKey(row.sourceUrl)&&
       (parts[2]==='LIVE'?item.state==='released':item.state==='testing'));
      row.applied=matches.length===1;row.page_verified_at=checkedAt;
      if(row.applied)row.page_record_id=matches[0].id;
     }
    }catch(error){versionPending.push('版本页面回读待核：'+String(error.message).slice(0,140));}
   }
   versionEvidence.forEach(row=>versionMap.set(row.build+'|'+row.sourceUrl,row));
   await atomic(versionFile,JSON.stringify({checkedAt,sourceUrl:trackerUrl,entries:[...versionMap.values()].sort((a,b)=>Date.parse(b.publishedAt)-Date.parse(a.publishedAt)).slice(0,50),pending:versionPending}));
   await save({retryAt:null,lastIssue:null,lastCheckedAt:checkedAt,faqBodySha256:sha(Buffer.from(article.body)),versionBuilds:versionEvidence.map(row=>row.build)});
  }catch(error){
   if(signal.aborted)throw signal.reason;const value=/^\d+$/.test(retryHeader||'')?+retryHeader*1000:(Date.parse(retryHeader)||0)-observed;
   const retryAt=new Date(observed+Math.max(blocked?24*hour:15*60_000,value)).toISOString();
   await save({retryAt,lastIssue:blocked?'拒绝、限流或人机验证':'官方正文或排期结构待核'});
   if(blocked)await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,retryAt,lastIssue:'拒绝、限流或人机验证'}));
   return result(blocked?'deferred':'pending','官方排期或正文仍待核验，保留已有内容。',{retryable:false,pending:[String(error.message).slice(0,180)],metrics:{retryAt,requests,lastSuccessAt:state.lastSuccessAt||null},verification:[verification('pending','需要在退避结束后核对官方正文。')]});
  }
  const liveBytes=await bytes(target),live=parse(liveBytes),seed=parse(await bytes(join(project,'sources/official-ship-notes.json')))||{ships:{}};
  const merged={ships:{...seed.ships,...live?.ships}},changes=[],checked=[];
  Object.assign(expected.ships,structuredUpdates);
  for(const [id,note] of Object.entries(expected.ships)){
   const prior=merged.ships[id];
   if(prior&&normalized(prior.name)!==normalized(note.name))throw Error('排期与人工型号名称冲突，保留现值');
   const changed=semantic(prior?.sale_events||[])!==semantic(note.sale_events)||['description_zh','description_en'].some(key=>note[key]!=null&&note[key]!==prior?.[key]);
   if(changed){changes.push({entry:note.name,field:id==='329'?'官方新船技术字段与双语说明':'官方限量整船波次',
    before:id==='329'?{zh:prior?.description_zh,en:prior?.description_en}:prior?.sale_events||null,
    after:id==='329'?{zh:note.description_zh,en:note.description_en}:note.sale_events,source:note.source_url});
    merged.ships[id]={...prior,...note};}
   else expected.ships[id]=prior;
   checked.push({id:(id==='329'?'official-article-':'limited-sale-')+id,title:note.name+(id==='329'?' · 官网技术说明':' · IAE 2956 限量整船'),
    source:note.source_url,status:'verified',startsAt:note.sale_events[0]?.starts_at||null,checkedAt});
  }
  const stockModels=Object.values(expected.ships).filter(note=>note.sale_events?.length===6).length;
  const proof=[verification('verified','已核对 '+stockModels+' 个型号的明确销售日期和六波 UTC 时间。'),
   ...structuredEvidence.map(row=>verification(row.requires_review?'pending':'verified',row.requires_review?'已核对来源正文，技术字段与上次不同，保留页面原值并进入待审差异。':'已核对中型战斗机、FLY NOW 和六项技术标签，正文及字段哈希已归档。',row.source_url,'Marauder 官方销售页正文')),
   ...versionEvidence.map(row=>verification('verified','已从 CIG 官方正文核对构建 '+row.build+(row.applied?'；正式版本页面已按相同环境、构建与来源展示。':'；版本页面展示尚未确认。')+' 不据此替换游戏内数据或晋升环境。',row.sourceUrl,row.title))];
  const metrics={checkedAt,lastSuccessAt:checkedAt,requests,models:stockModels,structuredDescriptionUpdates:Object.keys(structuredUpdates).length,versionBuilds:versionEvidence.map(row=>row.build),
   structuredEvidence:structuredEvidence.map(({source_url,content_url,model_id,last_checked_at,last_success_at,status,body_sha256,field_sha256,requires_review})=>
    ({source_url,content_url,model_id,last_checked_at,last_success_at,status,body_sha256,field_sha256,requires_review}))};
  if(context.mode==='preview')return result(changes.length?'changed':'unchanged','官方排期与版本正文核对完成，预览未发布。',{changes,checked,verification:proof,metrics,pending:versionPending});
  if(!changes.length){if(liveBytes)await chmod(target,0o644);const passed=await readback(expected);return result(passed?'unchanged':'pending',passed?'官方排期与正式接口一致。':'官方排期接口仍待核对。',{checked,verification:[...proof,verification(passed?'verified':'pending','核对现有排期的页面回读。')],metrics,pending:versionPending});}
  await mkdir(backupRoot,{recursive:true,mode:0o700});const before=sha(liveBytes),data=Buffer.from(JSON.stringify(merged));
  if(before)await writeFile(join(backupRoot,before+'.json'),liveBytes,{flag:'wx',mode:0o600}).catch(e=>{if(e.code!=='EEXIST')throw e;});
  if(sha(await bytes(target))!==before)throw Error('排期写入前出现人工修改，保留现值');
  const pending={file:target,before,after:sha(data),expected,changes,checked};await save({pending});await atomic(target,data,0o644);
  const applied=await settle(pending);return {...applied,metrics:{...applied.metrics,...metrics},pending:versionPending,verification:[...applied.verification,...proof.slice(1)]};
 };
}

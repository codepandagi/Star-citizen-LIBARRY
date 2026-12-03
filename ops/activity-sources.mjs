import { createHash, randomUUID } from 'node:crypto';
import { lstat, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
import { robotsAllows } from './rsi-news.mjs';
import { alexandriaLocation } from './rsi-event-content.mjs';

const hour=3_600_000, maximum=4*1024*1024;
const primary='https://robertsspaceindustries.com';
const schedule=primary+'/en/comm-link/transmission/21386-Intergalactic-Aerospace-Expo-2956-Free-Fly-And-Manufacturer-Schedule';
const guide='https://support.robertsspaceindustries.com/hc/en-us/articles/360056530134-Welcome-to-the-Intergalactic-Aerospace-Expo-2956';
const article=/^https:\/\/robertsspaceindustries\.com\/en\/comm-link\/(?:transmission|engineering)\/(\d+)-[A-Za-z0-9-]+$/;
const challenge=/cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const digest=value=>createHash('sha256').update(value).digest('hex');
const decode=value=>value.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&nbsp;/g,' ')
  .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&#(?:x([a-f0-9]+)|(\d+));/gi,(_,h,d)=>{
    const n=parseInt(h||d,h?16:10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';
  });

export function activityDocument(shell, content, sourceUrl, checkedAt, kind) {
  const title=decode(shell.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g,' ')||'').replace(/\s+/g,' ').trim();
  const jsonText=[];
  const visit=(value,depth=0)=>{
    if(depth>12||jsonText.length>2000)return;
    if(typeof value==='string'&&value.length<2000&&value.length>2)jsonText.push(value);
    else if(Array.isArray(value))value.forEach(row=>visit(row,depth+1));
    else if(value&&typeof value==='object')Object.values(value).forEach(row=>visit(row,depth+1));
  };
  for(const match of content.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)){
    if(/application\/(?:ld\+)?json/i.test(match[1])){try{visit(JSON.parse(match[2]));}catch{}}
  }
  const meaningful=content.replace(/<(head|header|footer|nav|form)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ');
  const main=meaningful.match(/<(?:main|article)\b[^>]*>([\s\S]*?)<\/(?:main|article)\s*>/i)?.[1]||meaningful;
  const visible=main.replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,' ')
    .replace(/<\/(?:p|div|li|h[1-6]|tr|section)>|<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,' ');
  const body=decode(visible+'\n'+jsonText.join('\n')).split('\n').map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
  if(body.length<160||body.length>200000||!title||title.length>300||!/(?:IAE\s*2956|Intergalactic Aerospace Expo\s*2956)/i.test(title+'\n'+body))throw Error('同届活动正文身份或长度未核实');
  if(kind==='new-ships-qa'&&(body.match(/[?？]/g)||[]).length<2&&!/\bQuestion\s*[:：]/i.test(body))throw Error('问答正文尚未取得可核对的问题段落');
  return {sourceUrl,kind,edition:'IAE2956',checkedAt,bodySha256:digest(body),title,body,
    ...(sourceUrl.match(article)?{articleId:sourceUrl.match(article)[1]}:{})};
}

async function read(file){
  try{const stat=await lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>maximum)throw Error('证据缓存类型或大小无效');return JSON.parse((await readFile(file,'utf8')).replace(/^\uFEFF/,''));}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
}
async function save(file,value){
  const temporary=file+'.'+randomUUID()+'.tmp';
  try{await writeFile(temporary,JSON.stringify(value),{flag:'wx',mode:0o600});await rename(temporary,file);}
  finally{await unlink(temporary).catch(()=>{});}
}
async function responseText(response){
  const chunks=[];let size=0;
  for await(const part of response.body||[]){size+=part.byteLength;if(size>maximum)throw Error('正文响应过大');chunks.push(part);}
  return Buffer.concat(chunks).toString('utf8');
}
const validAt=(value,now)=>typeof value==='string'&&Number.isFinite(Date.parse(value))&&Date.parse(value)<=now;

export function createActivitySourceCheck(config,{fetcher=fetch,now=Date.now,sleep=pause}={}){
  return async context=>{
    if(config.activityVerification?.enabled!==true)return {requests:0,verification:[],enabled:false};
    const state=config.stateDirectory;
    if(!isAbsolute(state||''))throw Error('活动交叉核验需要独立绝对状态目录');
    await mkdir(state,{recursive:true,mode:0o700});
    const observed=+now(),checkedAt=new Date(observed).toISOString(),signal=context.signal||new AbortController().signal;
    const file=join(state,'activity-source-evidence.json'),controlFile=join(state,'activity-source-state.json');
    const prior=await read(file)||{documents:[]},control=await read(controlFile)||{cursor:0,hosts:{},attempts:{}};
    control.hosts??={};control.attempts??={};
    const evidence=new Map((prior.documents||[]).filter(row=>row&&typeof row.sourceUrl==='string').map(row=>[row.sourceUrl,row]));
    const shared=await read(join(state,'rsi-source-state.json'))||{},newsGate=await read(join(state,'rsi-news-state.json'))||{};
    const index=await read(join(state,'rsi-news-candidate.json'));
    const recent=validAt(index?.fetched_at,observed)&&observed-Date.parse(index.fetched_at)<24*hour;
    const candidates=recent&&Array.isArray(index.items)?index.items.filter(row=>article.test(row?.url||'')
      &&String(row.id)===row.url.match(article)[1]&&/IAE\s*2956/i.test(row.title||'')).map(row=>({url:row.url,
        kind:/\bQ\s*&\s*A\b|New Ships/i.test(row.title)?'new-ships-qa':'manufacturer-announcement'})):[];
    const offset=(control.cursor||0)%Math.max(1,candidates.length);
    const rotated=[...candidates.slice(offset),...candidates.slice(0,offset)];
    const unresolvedInformation=candidates.filter(row=>row.kind==='new-ships-qa'&&!evidence.has(row.url));
    const plans=[{url:schedule,kind:'manufacturer-schedule'},{url:guide,kind:'official-support-guide'},...unresolvedInformation,...rotated];
    const budget=Math.max(1,Math.min(6,Number(config.activityVerification.maxRequests)||6));
    let requests=0,visited=0;const verification=[],blocked=new Set(),seen=new Set();
    const issue=(sourceUrl,status,detail)=>verification.push({item:'活动交叉来源正文',sourceName:'官方公告、总排期与支持指南',
      sourceUrl,method:'核对同届正文、来源身份及缓存，保留每个来源的独立退避。',status,detail,checkedAt});
    const request=async url=>{
      signal.throwIfAborted();const address=new URL(url);
      if(blocked.has(address.origin)||requests>=budget)throw Object.assign(Error('本轮来源已停止或请求限额已用完'),{limited:true});
      if(requests)await sleep(1000,undefined,{signal});requests++;
      const response=await fetcher(address,{redirect:'manual',headers:{'User-Agent':'DSAOperations/0.3 (scdsa.wiki)'},
        signal:AbortSignal.any([signal,AbortSignal.timeout(14000)])});
      const deny=async()=>{
        blocked.add(address.origin);const retry=response.headers.get('Retry-After')||'';
        const seconds=/^\d+$/.test(retry)?+retry*1000:Math.max(0,(Date.parse(retry)||0)-observed);
        control.hosts[address.origin]={...(control.hosts[address.origin]||{}),retryAt:new Date(observed+Math.max(24*hour,seconds)).toISOString()};
        if(address.origin===primary)await save(join(state,'rsi-source-state.json'),{...shared,retryAt:control.hosts[address.origin].retryAt,lastIssue:'拒绝、限流或人机验证'});
      };
      if([401,403,429].includes(response.status)||response.headers.get('cf-mitigated')){
        await deny();await response.body?.cancel();throw Error('来源拒绝、限流或人机验证，停止该来源');
      }
      const html=await responseText(response);
      if(challenge.test(html)){
        await deny();throw Error('来源拒绝、限流或人机验证，停止该来源');
      }
      if(!response.ok)throw Error('来源 HTTP '+response.status);
      return html;
    };
    for(const plan of plans){
      if(seen.has(plan.url))continue;seen.add(plan.url);
      const existing=evidence.get(plan.url),age=observed-Date.parse(existing?.checkedAt);
      if(age>=0&&age<6*hour&&existing.bodySha256===digest(existing.body||'')){issue(plan.url,'verified','复用六小时内已核正文，未重复请求。');continue;}
      const address=new URL(plan.url),host=control.hosts[address.origin]||{};
      const sharedUntil=address.origin===primary?Math.max(Date.parse(shared.retryAt)||0,
        newsGate.lastIssue==='拒绝、限流或人机验证'?Date.parse(newsGate.retryAt)||0:0):0;
      const until=Math.max(sharedUntil,Date.parse(host.retryAt)||0,Date.parse(control.attempts[plan.url]?.retryAt)||0);
      if(until>observed){issue(plan.url,'backoff','该来源等待至 '+new Date(until).toISOString()+'，保留既有证据。');continue;}
      if(requests>=budget)break;
      try{
        let robots=address.origin===primary&&typeof shared.robots==='string'&&observed-Date.parse(shared.robotsAt)<24*hour?shared.robots:host.robots;
        if(typeof robots!=='string'||address.origin!==primary&&!(observed-Date.parse(host.robotsAt)<24*hour)){
          robots=await request(address.origin+'/robots.txt');control.hosts[address.origin]={...host,robots,robotsAt:checkedAt};
        }
        if(!robotsAllows(robots,address.pathname)){issue(plan.url,'pending','访问规则未允许此路径，未请求正文。');continue;}
        const cacheName=join(state,'official-event-cache',digest(plan.url)+'.json'),cache=await read(cacheName);
        let shell=cache?.url===plan.url&&validAt(cache.checkedAt,observed)&&observed-Date.parse(cache.checkedAt)<6*hour?cache.html:null;
        if(typeof shell!=='string')shell=await request(plan.url);
        let content=shell,contentUrl;
        if(/data-platform-client-props/i.test(shell)){
          contentUrl=alexandriaLocation(shell);
          if(!robotsAllows(robots,new URL(contentUrl).pathname))throw Error('访问规则未允许此正文入口');
          const bodyCache=await read(join(state,'official-event-cache',digest(contentUrl)+'.json'));
          content=bodyCache?.url===contentUrl&&validAt(bodyCache.checkedAt,observed)&&observed-Date.parse(bodyCache.checkedAt)<6*hour?bodyCache.html:await request(contentUrl);
        }
        const document=activityDocument(shell,content,plan.url,checkedAt,plan.kind);
        if(contentUrl)document.contentUrl=contentUrl;
        evidence.set(plan.url,document);control.attempts[plan.url]={checkedAt,retryAt:null};
        issue(plan.url,'verified','已取得同届官方正文；具体日期及范围由交叉核验单独判断。');
      }catch(error){
        signal.throwIfAborted();control.attempts[plan.url]={checkedAt,retryAt:new Date(observed+15*60_000).toISOString()};
        issue(plan.url,blocked.has(address.origin)?'backoff':'pending',error.limited?'本轮限额已到，后续轮次继续核验。':String(error.message).slice(0,150));
      }
      if(candidates.some(row=>row.url===plan.url))visited++;
    }
    control.cursor=candidates.length?(offset+Math.max(1,visited))%candidates.length:0;
    const documents=[...evidence.values()].slice(-100);
    while(Buffer.byteLength(JSON.stringify(documents))>maximum-1000)documents.shift();
    await save(file,{schema:1,checkedAt,documents});await save(controlFile,control);
    return {requests,verification,enabled:true,documents:evidence.size};
  };
}

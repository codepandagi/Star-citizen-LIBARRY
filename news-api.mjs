import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {decodeNewsText,newsArticlePattern,parseNews,parseNewsDate,verifiedNewsDate} from './operations-core.mjs';
import {refreshRetryAfter,wikiEventCadence} from './wiki-event-cadence.mjs';

const officialUrl='https://robertsspaceindustries.com';
const source=officialUrl+'/api/hub/getCommlinkItems';
const pending=new Map(),failures=new Map(),recent=new Map();
const read=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}catch{return null;}};
const offline=root=>process.env.DSA_OFFLINE==='1'||fs.existsSync(path.join(root,'OFFLINE'));
const unavailable={unavailable:true,error:'官网读取暂不可用，离线缓存中尚无此页。'};
const challenge=/<title>\s*(?:just a moment|attention required|access denied)|cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human/i;

function save(file,entry){
 const temporary=file+'.'+randomUUID()+'.tmp';
 try{
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(temporary,JSON.stringify(entry));
  fs.renameSync(temporary,file);
 }catch{
  try{fs.unlinkSync(temporary);}catch{}
 }
}

function newer(values){
 return values.filter(Boolean).sort((a,b)=>(Date.parse(b.fetched_at)||0)-(Date.parse(a.fetched_at)||0))[0];
}

function hasArticleBody(entry){
 if(!entry?.title?.trim()||!Array.isArray(entry.blocks))return false;
 const paragraphs=entry.blocks.filter(block=>block?.type==='paragraph'&&typeof block.text==='string')
  .map(block=>block.text.trim()).filter(text=>text.length>=45&&!/^Duis aute irure|^Lorem ipsum/i.test(text));
 return paragraphs.some(text=>text.length>=140)||paragraphs.reduce((length,text)=>length+text.length,0)>=160;
}

function normalizedPage(entry,page){
 if(!Array.isArray(entry?.items))return null;
 const seen=new Set();
 const items=entry.items.flatMap(item=>{
  const id=typeof item?.article==='string'?item.article.match(newsArticlePattern)?.[1]:null;
  if(!id||!item.title||seen.has(id))return [];
  seen.add(id);
  return [{...item,id,url:officialUrl+'/en/comm-link'+item.article,published_at:verifiedNewsDate(item.published_at)}];
 });
 return items.length?{...entry,page,items}:null;
}

function cachedPage(root,page,file,archive){
 const snapshots=[recent.get(file),read(file)];
 if(file!==archive)snapshots.push(read(archive));
 const chosen=newer(snapshots.map(snapshot=>normalizedPage(snapshot,page)));
 if(chosen||page!==1)return chosen;
 const items=parseNews(read(path.join(root,'sources/community/rsi-news-items.txt'))?.data,{limit:Infinity});
 return items.length?{page,items,has_more:items.length>=10,fetched_at:null,stale:true}:null;
}

async function upstream(url,options={}){
 const response=await fetch(url,{signal:AbortSignal.timeout(7000),redirect:'manual',...options});
 const blocked=response.status===403||response.status===429||Boolean(response.headers?.get('cf-mitigated'));
 if(blocked||!response.ok)throw Object.assign(Error('Official source unavailable'),{blocked,retry:response.headers?.get('Retry-After')});
 if(response.url&&new URL(response.url).origin!==officialUrl)throw Object.assign(Error('Official source redirected'),{blocked:true});
 return response;
}

async function htmlFrom(url){
 const html=await (await upstream(url)).text();
 if(challenge.test(html))throw Object.assign(Error('Official source challenge'),{blocked:true});
 return html;
}

async function fetchPage(page){
 const response=await upstream(source,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page,search:'',channel:'',series:'',sort:'publish_new'})});
 if(response.headers?.get('Content-Type')?.includes('text/html')){
  if(challenge.test(await response.text()))throw Object.assign(Error('Official source challenge'),{blocked:true});
  throw Error('Unexpected official content');
 }
 const data=await response.json();
 if(typeof data?.data==='string'&&challenge.test(data.data))throw Object.assign(Error('Official source challenge'),{blocked:true});
 const items=data?.success===1?parseNews(data.data,{limit:Infinity}):[];
 if(!items.length)throw Error('Empty or invalid official news index');
 return {page,items,has_more:items.length>=10};
}

async function fetchArticle(article){
 const url=officialUrl+'/en/comm-link'+article;
 let html=await htmlFrom(url);
 const title=decodeNewsText(html.match(/<meta property="og:title" content="([^"]*)"/)?.[1]||html.match(/<title>(.*?)<\/title>/s)?.[1]);
 const published_at=parseNewsDate(html);
 const props=html.match(/data-platform-client-props="([^"]+)"/)?.[1];
 let content;
 if(props){
  try{content=JSON.parse(props.replace(/&quot;/g,'"').replace(/&amp;/g,'&')).routerParams?.props?.content;}catch{}
 }
 if(content?.htmlUrl?.startsWith(officialUrl+'/alexandria/html/'))html=await htmlFrom(content.htmlUrl);
 else if(content?.html)html=content.html;
 if(!title)throw Error('Missing official article title');
 html=html.replace(/<(script|style|nav|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,'');
 const blocks=[];
 for(const [,tag,body] of html.matchAll(/<(h[1-4]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi)){
  const text=decodeNewsText(body);
  if(text.length>1&&!blocks.some(block=>block.text===text))blocks.push({type:tag.toLowerCase().startsWith('h')?'heading':'paragraph',text});
 }
 return {id:article.match(newsArticlePattern)[1],title,url,blocks:blocks.slice(0,400),article,published_at};
}

export async function newsApi(root,params){
 const page=Math.max(1,Math.min(5000,Math.floor(Number(params.get('page'))||1)));
 const article=params.get('article')||'';
 if(article&&!newsArticlePattern.test(article))return {error:'无效文章标识'};
 const seed=path.join(root,'sources','official-news');
 const directory=process.env.DSA_WIKI_STATE_DIR?path.join(process.env.DSA_WIKI_STATE_DIR,'news'):seed;
 const filename=article?'article-'+article.split('/').pop()+'.json':'page-'+page+'.json';
 const file=path.join(directory,filename),archive=path.join(seed,filename);
 const articleSnapshots=name=>{
  const stored=path.join(directory,name);
  return [recent.get(stored),read(stored),directory===seed?null:read(path.join(seed,name))];
 };
 const snapshots=article?articleSnapshots(filename):[];
 const old=article?newer(snapshots.filter(hasArticleBody))||newer(snapshots):cachedPage(root,page,file,archive);
 const withPublicationDates=entry=>{
  if(!article){
   return {...entry,items:entry.items.map(item=>{
    const name='article-'+item.article.split('/').pop()+'.json';
    const saved=articleSnapshots(name);
    const detail=newer(saved.filter(row=>verifiedNewsDate(row?.published_at)));
    const published_at=verifiedNewsDate(detail?.published_at)||item.published_at;
    return {...item,published_at,body_available:item.type!=='video'&&saved.some(hasArticleBody)};
   })};
  }
  const id=article.match(newsArticlePattern)[1],name='page-'+page+'.json';
  const index=cachedPage(root,page,path.join(directory,name),path.join(seed,name));
  const summary=index?.items.find(item=>item.id===id);
  return {...entry,id,article,title:entry.title||summary?.title||null,url:officialUrl+'/en/comm-link'+article,
   published_at:verifiedNewsDate(entry.published_at)||summary?.published_at||null,
   body_available:summary?.type!=='video'&&hasArticleBody(entry)};
 };
 const now=Date.now(),ttl=wikiEventCadence(now).newsMs;
 const fallback=backoff=>withPublicationDates(old?{...old,stale:true,...backoff}:
  {page,items:[],blocks:[],stale:true,...unavailable,...backoff});
 if(offline(root))return fallback();
 if(old&&!old.stale&&now-Date.parse(old.fetched_at)<ttl)return withPublicationDates(old);
 const sourceKey=path.join(directory,'comm-link');
 const retryFile=path.join(directory,'comm-link-retry.json');
 const sourceFailure=failures.get(sourceKey)||read(retryFile);
 const retry=Math.max(sourceFailure?.retryAt||0,failures.get(file)?.retryAt||0);
 if(now<retry)return fallback({retry_at:new Date(retry).toISOString()});
 if(pending.has(file))return pending.get(file);

 const job=(async()=>{
  try{
   const result=article?await fetchArticle(article):await fetchPage(page);
   if(article&&hasArticleBody(old)&&!hasArticleBody(result))throw Error('Missing readable official article body');
   const cached={...result,fetched_at:new Date().toISOString(),stale:false};
   failures.delete(file);
   const latestFailure=failures.get(sourceKey)||read(retryFile);
   if(latestFailure?.retryAt<=Date.now()){
    failures.delete(sourceKey);
    try{fs.unlinkSync(retryFile);}catch{}
   }
   recent.set(file,cached);
   save(file,cached);
   return withPublicationDates(cached);
  }catch(error){
   const key=error?.blocked?sourceKey:file;
   const attempts=((error?.blocked?sourceFailure:failures.get(key))?.attempts||0)+1;
   const time=Date.now(),delay=Math.min(3_600_000,ttl*2**Math.min(attempts,8));
   const retryAt=time+Math.max(error?.blocked?3_600_000:delay,refreshRetryAfter(error?.retry,time));
   const failure={attempts,retryAt};
   failures.set(key,failure);
   if(error?.blocked)save(retryFile,failure);
   return fallback({retry_at:new Date(retryAt).toISOString()});
  }
 })().finally(()=>pending.delete(file));
 pending.set(file,job);
 return job;
}

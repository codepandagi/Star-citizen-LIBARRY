import {hangarPhase} from './public/hangar-clock.js';
export {hangarPhase};

export const newsArticlePattern=/^\/[a-z-]+\/(\d+)-[A-Za-z0-9-]+$/i;

export function decodeNewsText(value){
 return String(value??'').replace(/<[^>]*>/g,' ').replace(/&quot;/g,'"').replace(/&#039;|&apos;/g,"'")
  .replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
}

export function verifiedNewsDate(value){
 const text=String(value??'').trim();
 if(/^\d{4}-\d{2}-\d{2}$/.test(text)){
  const parsed=Date.parse(text);
  return Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===text?text:null;
 }
 const epoch=/^(?:\d{10}|\d{13})$/.test(text)?Number(text)*(text.length===10?1000:1):NaN;
 const date=Number.isFinite(epoch)?epoch:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)?Date.parse(text):NaN;
 return Number.isFinite(date)?new Date(date).toISOString():null;
}

function attr(tag,name){
 return tag.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*["\']([^"\']*)["\']','i'))?.[1];
}

export function parseNewsDate(html){
 for(const [tag] of html.matchAll(/<meta\b[^>]*>/gi)){
  if(/^(?:article:published_time|datePublished)$/i.test(attr(tag,'(?:property|name|itemprop)')||'')){
   const published=verifiedNewsDate(attr(tag,'content'));
   if(published)return published;
  }
 }
 return null;
}

export function parseNews(html,{limit=5}={}){
 const items=[],seen=new Set();
 for(const [,attributes,body] of String(html??'').matchAll(/<a\b([^>]*class="[^"]*content-block2[^"]*"[^>]*)>([\s\S]*?)<\/a>/gi)){
  const href=attr(attributes,'href')||'';
  const article=href.startsWith('/comm-link/')?href.slice('/comm-link'.length):'';
  const id=article.match(newsArticlePattern)?.[1];
  const title=decodeNewsText(body.match(/<div class="title[^"]*">([\s\S]*?)<\/div>/i)?.[1]);
  if(!id||!title||seen.has(id))continue;
  seen.add(id);
  const posted=body.match(/<div class="time_ago"[^>]*>[\s\S]*?<\/div>/i)?.[0]||'';
  const relative=decodeNewsText(posted.match(/<span class="value">([\s\S]*?)<\/span>/i)?.[1]);
  const published_at=verifiedNewsDate(attr(attributes,'data-published-at'))
   ||verifiedNewsDate(attr(posted.match(/<time\b[^>]*>/i)?.[0]||'','datetime'));
  const image=body.match(/background-image:url\('([^']+)'\)/i)?.[1];
  items.push({id,article,title,url:'https://robertsspaceindustries.com/en'+href,published_at,
   relative_label:relative||null,image:/^https:\/\/media\.robertsspaceindustries\.com\//i.test(image||'')?image:null,
   type:/class="type video"/i.test(body)?'video':'post'});
  if(items.length>=limit)break;
 }
 return items;
}

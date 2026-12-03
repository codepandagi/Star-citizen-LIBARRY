import {rankedSearch} from './search-model.js';

const sourceLanguage=value=>/[\u3400-\u9fff]/.test(value)?' lang="zh-CN"':'';
const e=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const localizedTitle=(title,english)=>english?title:title
 .replace('Roadmap Roundup','路线图更新摘要')
 .replace('This Week in Star Citizen','本周星际公民动态')
 .replace('Monthly Report','月度报告')
 .replace('Q&A:','开发问答：')
 .replace('Inside Star Citizen','走进星际公民')
 .replace('Star Citizen Live','星际公民直播');

const rsiOrigin='https://robertsspaceindustries.com';
const articlePath=/^\/[a-z-]+\/\d+-[A-Za-z0-9-]+$/i;

function sourceArticle(article){
 return articlePath.test(String(article||''))?rsiOrigin+'/en/comm-link'+article:null;
}

export function officialNewsLink(item,page=1){
 const source=sourceArticle(item.article);
 if(!source)return {href:'/news',external:false};
 if(item.body_available===true){
  const params=new URLSearchParams({article:item.article});
  if(page>1)params.set('page',String(page));
  return {href:'/news?'+params,external:false};
 }
 return {href:source,external:true};
}

export function officialNewsCover(image){
 return /^(?:https:\/\/media\.robertsspaceindustries\.com\/|\/offline-assets\/[a-f0-9]{24}\.(?:jpg|jpeg|png|webp|gif|avif)$)/i.test(image||'')?image:null;
}

const beijingTimeZone='Asia/Shanghai';
const beijingCalendar=new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:beijingTimeZone});
const dateOnly=/^\d{4}-\d{2}-\d{2}$/;

function beijingCalendarDay(time){
 const {year,month,day}=Object.fromEntries(beijingCalendar.formatToParts(time).map(({type,value})=>[type,value]));
 return Date.parse(year+'-'+month+'-'+day);
}

export function officialNewsDate(value, english, relative = false) {
 if(!value)return '';
 const time=Date.parse(value);
 if(!Number.isFinite(time))return '';
 const hasDateOnly=dateOnly.test(value);
 if(hasDateOnly&&new Date(time).toISOString().slice(0,10)!==value)return '';
 if(relative){
  const publicationDay=hasDateOnly?time:beijingCalendarDay(time);
  const days=(beijingCalendarDay(Date.now())-publicationDay)/86400000;
  if(days>=0&&days<7)return new Intl.RelativeTimeFormat(english?'en':'zh-CN',{numeric:'auto'}).format(days===0?0:-days,'day');
 }
 return new Intl.DateTimeFormat(english?'en-US':'zh-CN',{year:'numeric',month:'short',day:'numeric',timeZone:beijingTimeZone}).format(time);
}

export function communityRows(catalog,videos){
 const seen=new Set();
 return catalog.creators.filter(creator=>creator.authorized_updates)
  .flatMap(creator=>(videos.accounts[creator.mid]?.latest||[]).map(video=>({...video,author:creator.name,mid:creator.mid})))
  .filter(video=>!seen.has(video.bvid)&&seen.add(video.bvid))
  .sort((a,b)=>posted(b,videos.checked_at)-posted(a,videos.checked_at));
}

export function posted(video,checked){
 const timestamp=video.published_at??video.pubdate;
 if(typeof timestamp==='number'||/^\d+$/.test(timestamp??'')){
  const number=Number(timestamp);
  return number<1e12?number*1000:number;
 }
 const label=video.published_label||'';
 for(const value of [timestamp,label]){
  const parsed=Date.parse(value);
  if(Number.isFinite(parsed))return parsed;
 }
 const date=new Date(checked),n=Number(label.match(/[\d.]+/)?.[0]||0);
 if(!Number.isFinite(+date))return 0;
 if(/分钟前/.test(label))return +date-n*60000;
 if(/小时前/.test(label))return +date-n*3600000;
 if(/天前/.test(label))return +date-n*86400000;
 if(/昨天/.test(label))return +date-86400000;
 const match=label.match(/(?:(\d{4})年)?(\d+)月(\d+)日/);
 return match?Date.UTC(Number(match[1]||date.getUTCFullYear()),+match[2]-1,+match[3]):0;
}

export async function renderNews(community=false){
 const english=document.documentElement.lang==='en';
 const t=(zh,en)=>english?en:zh;
 const app=document.querySelector('#app'),params=new URLSearchParams(location.search);
 const page=Math.max(1,Number(params.get('page'))||1),article=params.get('article');
 const original=sourceArticle(article);
 const heading=community?t('社区消息','Community News'):t('官方更新与新闻','Official News and Updates');
 const stamp=value=>e(value?.slice(0,10)||t('未取得','Unavailable'));
 const publicationDate=new Intl.DateTimeFormat(english?'en-US':'zh-CN',{dateStyle:'medium',timeZone:'Asia/Shanghai'});
 document.title=heading+' · '+t('DSA 档案馆','DSA Encyclopedia');
 app.innerHTML=`<div class="container news-archive" data-no-translate>
  <section class="news-masthead">
   <p class="eyebrow">${community?'COMMUNITY SIGNALS':'OFFICIAL COMM-LINK'}</p>
   <h1>${heading}</h1>
   <p>${community?t('七位授权创作者的星际公民投稿 · 最新发布优先','Star Citizen posts from seven participating creators, newest first.'):t('浏览 RSI 官方公告、活动与版本消息。','Browse official RSI announcements, events, and game updates.')}</p>
   <nav><a href="/news">${t('官方新闻','Official News')}</a><a href="/community-news">${t('社区消息','Community News')}</a><a href="/creators">${t('星河灯塔','Creator Directory')}</a></nav>
  </section>
  <div id="news-body" aria-live="polite">${t('正在读取…','Loading…')}</div>
 </div>`;
 const body=document.querySelector('#news-body');
 try{
  if(community){
   const [catalog,videos]=await Promise.all([fetch('/creators/catalog.json').then(r=>r.json()),fetch('/creators/videos.json').then(r=>r.json())]);
   const rows=communityRows(catalog,videos);
   body.innerHTML=`<form class="news-filters">
    <label>${t('搜索投稿','Search posts')}<input type="search" id="news-search" placeholder="${t('视频标题 / 创作者','Video title or creator')}"></label>
    <label>${t('授权创作者','Participating creators')}<select id="news-author"><option value="">${t('全部','All creators')}</option>${catalog.creators.filter(creator=>creator.authorized_updates).map(creator=>`<option value="${e(creator.mid)}"${sourceLanguage(creator.name)}>${e(creator.name)}</option>`).join('')}</select></label>
    <span>${t('最新发布 ↓ · 记录于','Newest first ↓ · Checked')} ${stamp(videos.checked_at)}</span>
   </form><p class="muted">${t('发布时间、播放量为采集时记录。点击卡片观看 B 站原视频；社区观点独立于舰队事务。','View counts reflect the last check. Select a video to watch it on Bilibili. The posts reflect the creators’ own views.')}</p><div class="news-catalog-grid"></div>`;
   const search=body.querySelector('#news-search'),author=body.querySelector('#news-author');
   function draw(){
    const query=search.value.trim().toLowerCase(),mid=author.value;
    const found=rankedSearch(rows.filter(video=>!mid||video.mid===mid).map(video=>({...video,aliases:[video.author]})),query);
    body.querySelector('.news-catalog-grid').innerHTML=found.map(video=>{
     const date=posted(video,videos.checked_at);
     const publication=date?publicationDate.format(date):t('发布日期待核','Publication date unavailable');
     const plays=Number.isFinite(video.plays)?new Intl.NumberFormat(english?'en-US':'zh-CN').format(video.plays):null;
     const count=plays===null?'':t(plays+' 次播放',plays+(video.plays===1?' view':' views'))+' · ';
     return `<a class="news-tile" href="${e(video.url)}" target="_blank" rel="noopener noreferrer"><img src="${e(video.cover||'/news-fallback.jpg')}" alt="" loading="lazy"><small><span${sourceLanguage(video.author)}>${e(video.author)}</span> · ${publication}</small><h3${sourceLanguage(video.title)}>${e(video.title)}</h3><span>${count}${t('B 站原视频 ↗','Watch on Bilibili ↗')}</span></a>`;
    }).join('')||`<p>${t('没有匹配的投稿。','No posts match your search.')}</p>`;
   }
   search.oninput=draw;
   author.onchange=draw;
   body.querySelector('form').onsubmit=event=>event.preventDefault();
   draw();
   return;
  }

  if(article&&!original){location.replace('/news?page='+page);return;}
  const query=new URLSearchParams({page:String(page)});
  if(article)query.set('article',article);
  const response=await fetch('/api/news-archive?'+query);
  if(!response.ok)throw Error('Official news request failed');
  const data=await response.json();
  const cacheLabel=data.stale?' · '+t('更新暂不可用，显示上次成功记录','Refresh unavailable. Showing the last successful snapshot.'):'';
  if(article){
   if(!data.body_available){location.replace(original);return;}
   const title=localizedTitle(data.title,english);
   body.innerHTML=`<article class="news-reader">
    <a href="/news?page=${page}">${t('← 返回官方新闻','← Back to official news')}</a>
    <h2>${e(title)}</h2>
    <p class="muted">${t('来源：RSI / Cloud Imperium Games','Source: RSI / Cloud Imperium Games')} · ${stamp(data.fetched_at)}${cacheLabel}</p>
    <div lang="en">${data.blocks.map(block=>`<${block.type==='heading'?'h3':'p'}>${e(block.text)}</${block.type==='heading'?'h3':'p'}>`).join('')}</div>
    <a class="button" href="${e(original)}" target="_blank" rel="noopener noreferrer">${t('查看 RSI 原文 ↗','Read on RSI ↗')}</a>
   </article>`;
   return;
  }
  body.innerHTML=`<div class="news-filters">
   <label>${t('筛选本页标题','Filter titles on this page')}<input id="news-search" type="search" placeholder="${t('输入关键词','Enter a keyword')}"></label>
   <span>${t('官网索引第 '+page+' 页','Official index, page '+page)} · ${stamp(data.fetched_at)}${cacheLabel}</span>
  </div><div class="news-catalog-grid"></div>
  <nav class="news-pagination">
   ${page>1?`<a class="button" href="/news?page=${page-1}">${t('上一页','Previous page')}</a>`:''}
   <span>${t('第 '+page+' 页','Page '+page)}</span>
   ${data.has_more?`<a class="button" href="/news?page=${page+1}">${t('更早消息 →','Older posts →')}</a>`:''}
  </nav><p class="muted">${t('在线按页读取官网完整新闻索引；离线仅显示已缓存页面。商品、路线图与游戏资料仍可从对应百科栏目查询。','The full RSI news index is available online. Offline access is limited to cached pages.')}</p>`;
  const search=body.querySelector('#news-search');
  function draw(){
   const query=search.value.toLowerCase();
   const items=rankedSearch((data.items||[]).map(item=>({...item,zh:localizedTitle(item.title,english)})),query);
   body.querySelector('.news-catalog-grid').innerHTML=items.map(item=>{
    const {href,external}=officialNewsLink(item,page),cover=officialNewsCover(item.image);
    const published=officialNewsDate(item.published_at,english,true);
    return `<a class="news-tile${cover?'':' news-coverless'}" href="${e(href)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${cover?`<img class="official-story-cover" src="${e(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:''}<small>${t('RSI 官方','Official RSI')}${published?' · '+e(published):''}</small><h3>${e(item.zh)}</h3><span>${external?t('查看 RSI 原文 ↗','Read on RSI ↗'):t('站内阅读 →','Read on DSA →')}</span></a>`;
   }).join('')||`<p>${data.error?t('新闻暂不可用。','Official news is temporarily unavailable.'):t('没有匹配的消息。','No posts match your search.')}</p>`;
  }
  search.oninput=draw;
  draw();
 }catch{
  if(!community&&original){location.replace(original);return;}
  body.textContent=community?t('社区投稿暂不可用。','Community posts are temporarily unavailable.'):t('新闻暂不可用。','Official news is temporarily unavailable.');
 }
}


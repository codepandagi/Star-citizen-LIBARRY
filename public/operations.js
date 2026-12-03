import {communityRows,officialNewsDate,officialNewsLink,officialNewsCover,posted} from './news.js';
import {installHangarOverview} from '/hangar-overview.js';
const newsTitle=s=>String(s||'').replace(/^Roadmap Roundup - (.*)$/,'路线图更新摘要 · $1').replace(/^This Week in Star Citizen - (.*)$/,'本周星际公民动态 · $1').replace(/^Day of the Vara 2956.*$/,'2956 瓦拉之日：勿惊沉睡者').replace(/October /g,'10 月 ').replace(/September /g,'9 月 ').replace(/, 2026/g,' · 2026');
import {presentStatus,summarizeStatus} from '/official-status.js';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const official={map:'/starmap',news:'/news',status:'https://status.robertsspaceindustries.com/'};
const serviceNames={Platform:['平台服务','Platform Services'],'Persistent Universe':['持续宇宙','Persistent Universe'],'Arena Commander':['竞技指挥官','Arena Commander']};
const statusNames={operational:'Operational',degraded:'Degraded Service',degraded_performance:'Degraded Performance',partial:'Partial Outage',partial_outage:'Partial Outage',major:'Major Outage',major_outage:'Major Outage',outage:'Outage',maintenance:'Under Maintenance',under_maintenance:'Under Maintenance'};
const date=(v,english)=>{const d=new Date(v);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat(english?'en-US':'zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Shanghai'}).format(d)+(english?' Beijing time':' 北京时间'):(english?'unavailable':'未取得');};
export async function installOperations(){
 const english=document.documentElement.lang==='en',text=(zh,en)=>english?en:zh;
 const statusLabel=entry=>english?(statusNames[entry.key]||'Status unknown'):entry.label;
 const serviceLabel=name=>serviceNames[name]?.[Number(english)]||name;
 const section=document.createElement('section');
 section.className='official-hub container';
 section.dataset.noTranslate='';
 section.setAttribute('aria-label',text('官方星图、新闻与服务状态','Official starmap, news, and service status'));
 section.innerHTML=`<div class="official-section-heading"><div><p class="eyebrow">CONNECTED TO THE VERSE</p><h2>${text('出发前，与宇宙同步。','Before departure, in sync with the universe.')}</h2></div><button id="official-refresh" type="button">${text('刷新动态','Refresh news')}</button></div>
 <div class="official-top-grid"><a class="official-starmap" href="${official.map}"><div class="starmap-orbits" aria-hidden="true"><i></i><i></i><i></i><b>✧</b></div><span class="official-tag">RSI / ARK STARMAP</span><h3>${text('让下一站，有迹可循。','Chart your next destination.')}</h3><p>${text('打开站内中文 3D 星图','Explore the interactive 3D starmap.')}<br>${text('探索星系、行星与航线。','Browse star systems, planets, and travel routes.')}</p><strong>${text('进入中文星图','Open Starmap')} →</strong></a>
 <div class="official-status-panel"><div class="official-panel-heading"><div><p class="eyebrow">RSI SERVICE STATUS</p><h3>${text('RSI 服务状态','RSI Service Status')}</h3></div><a href="${official.status}" target="_blank" rel="noopener noreferrer">${text('官方状态页','Official status page')} ↗</a></div><p id="official-status-summary" class="official-status-summary unknown" role="status">${text('正在读取官方状态…','Loading official status…')}</p><div id="official-services" class="official-services">${Object.keys(serviceNames).map(name=>`<a href="${official.status}" target="_blank" rel="noopener noreferrer"><span>${serviceLabel(name)}</span><small>${name}</small><b class="unknown">${text('正在读取','Loading')}</b></a>`).join('')}</div></div></div>
 <div class="official-news-heading"><div><p class="eyebrow">OFFICIAL COMM-LINK</p><h3>${text("官方更新与新闻","Official news and updates")}</h3></div><a href="${official.news}">${text("全部官方新闻 →","All official news →")}</a></div><div id="official-news" class="official-news-grid"><p class="official-news-placeholder" role="status">${text("正在读取官方最新动态…","Loading official news…")}</p></div>`;
 document.querySelector('.archive-directory').after(section);
 const grid=section.querySelector('.official-top-grid'),left=document.createElement('div'),hangar=document.createElement('section');
 left.className='official-left-column';
 hangar.className='official-hangar-panel';
 grid.prepend(left);
 left.append(section.querySelector('.official-starmap'),section.querySelector('.official-status-panel'));
 grid.append(hangar);
 installHangarOverview(hangar);
 const newsroom=document.createElement('section');newsroom.className='archive-newsroom container';newsroom.setAttribute('aria-labelledby','archive-news-title');newsroom.dataset.noTranslate='';newsroom.innerHTML=`<div class="section-heading"><div><p class="eyebrow">02 / THE VERSE TODAY</p><h2 id="archive-news-title">${text("星际动态","Around the Verse")}</h2></div><span>${text("官方发布与社区传播，分别标注来源。","Official announcements and community posts are identified by source.")}</span></div><div class="archive-news-columns"><section class="archive-official-news"></section><section class="archive-community-news"><div class="official-news-heading"><h3>${text("社区消息","Community news")}</h3><a href="/community-news">${text("全部社区消息 →","All community news →")}</a></div><div id="community-news" class="official-news-grid"><p class="muted" role="status">${text("正在读取社区投稿…","Loading community posts…")}</p></div><p class="official-sync">${text("来自 B 站创作者公开投稿；与舰队活动及招募无关。投稿为采集时快照。","Public Bilibili posts from community creators.")}</p></section></div>`;(document.querySelector('.creators-home-entry')||document.querySelector('.atlas-ships')).after(newsroom);for(const node of [...section.querySelectorAll('.official-news-heading,#official-news')])newsroom.querySelector('.archive-official-news').append(node);
 // Keep status queries scoped, while news has its own independent section.
 async function communityNews(){const target=newsroom.querySelector('#community-news');try{const [catalog,videos]=await Promise.all([fetch('/creators/catalog.json').then(r=>r.json()),fetch('/creators/videos.json').then(r=>r.json())]);const unique=communityRows(catalog,videos).slice(0,3).map(v=>({...v,publication:posted(v,videos.checked_at)}));target.innerHTML=unique.length?unique.map(v=>'<a class="official-news-card community-news-card" href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer"><div class="official-news-image"><img class="news-cover" src="'+esc(v.cover||'/news-fallback.jpg')+'" alt="" loading="lazy" referrerpolicy="no-referrer"></div><div class="official-news-copy"><small data-no-translate>'+esc(v.author)+' · '+esc(officialNewsDate(v.publication?new Date(v.publication).toISOString():null,english)||text('发布日期未取得','Date unavailable'))+'</small><h4 data-no-translate>'+esc(v.title)+'</h4><span>'+text('观看 B 站原视频 ↗','Watch on Bilibili ↗')+'</span></div></a>').join(''):'<p class="muted">'+text('暂无可核对投稿。','No verified posts are available. ')+'<a href="/creators">'+text('查看社区创作者 →','Browse community creators →')+'</a></p>';}catch{target.innerHTML='<p class="muted">'+text('社区投稿暂不可用。','Community posts are unavailable. ')+'<a href="/creators">'+text('查看星河灯塔 →','Open the Creator Directory →')+'</a></p>';}}void communityNews();
 const $=s=>section.querySelector(s)||newsroom.querySelector(s);let status=null,news=null,busyStatus=false,busyNews=false;
 function drawStatus(){
  const summary=summarizeStatus(status?.data,status?.stale);
  const summaryNode=$('#official-status-summary');
  summaryNode.textContent=statusLabel(summary);
  summaryNode.className='official-status-summary '+summary.tone;
  const systems=status?.data?.systems;
  $('#official-services').innerHTML=systems?.length?systems.map(system=>{
   const present=presentStatus(system.announcement_status||system.status);
   const issues=Array.isArray(system.unresolvedIssues)?system.unresolvedIssues.length:0;
   const label=status.stale?text('状态未知','Status unknown'):statusLabel(present);
   return `<a href="${official.status}" target="_blank" rel="noopener noreferrer"><span>${esc(serviceLabel(system.name))}</span><small>${esc(system.name)}</small><b class="${status.stale?'unknown':present.tone}">${label}</b>${issues?`<em>${issues} ${text('项未解决事件',issues===1?'unresolved incident':'unresolved incidents')} ↗</em>`:''}</a>`;
  }).join(''):`<p class="muted">${text('暂未取得服务明细，请前往官方状态页查看。','Service details are unavailable. Check the official status page for updates.')}</p>`;
 }
 function drawNews(){
  const items=news?.data||[],target=$('#official-news');
  target.innerHTML=items.length?items.slice(0,3).map(item=>{
   const {href,external}=officialNewsLink(item),cover=officialNewsCover(item.image);
   const published=officialNewsDate(item.published_at,english,true);
   return `<a class="official-news-card${cover?'':' news-coverless'}" href="${esc(href)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${cover?`<div class="official-news-image"><img class="official-story-cover" src="${esc(cover)}" alt="" loading="lazy" referrerpolicy="no-referrer"></div>`:''}<div class="official-news-copy"><small>${item.type==='video'?text('官方视频','Official video'):text('官方动态','Official news')}${published?' · '+esc(published):''}</small><h4 data-no-translate>${esc(english?item.title:newsTitle(item.title))}</h4><span>${external?text('查看 RSI 原文 ↗','Read on RSI ↗'):text('站内阅读 →','Read on DSA →')}</span></div></a>`;
  }).join(''):`<p class="official-news-placeholder">${text('暂未取得新闻。','No official news is available. ')}<a href="${official.news}">${text('查看官方新闻归档 →','Browse the official news archive →')}</a></p>`;
  if(items.length&&news.stale)target.insertAdjacentHTML('beforeend',`<p class="official-sync" role="status">${text('显示上次成功读取的新闻。','Showing the last successful news snapshot.')} ${esc(date(news.fetched_at,english))}</p>`);
 }
 async function load(which){const isStatus=which==='status';if(isStatus?busyStatus:busyNews)return;if(isStatus)busyStatus=true;else busyNews=true;$('#official-refresh').disabled=true;try{const r=await fetch('/api/official/'+which,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error();const d=await r.json();if(isStatus)status=d.status;else news=d.news;}catch{if(isStatus)status={...status,stale:true};else news={...news,stale:true};}finally{if(isStatus){busyStatus=false;drawStatus();}else{busyNews=false;drawNews();}$('#official-refresh').disabled=busyStatus||busyNews;}}
 const refresh=()=>{load('status');load('news');};$('#official-refresh').onclick=refresh;refresh();const statusTimer=setInterval(()=>{if(!document.hidden)load('status');},60000),newsTimer=setInterval(()=>{if(!document.hidden)load('news');},600000);const onVisible=()=>{if(!document.hidden)refresh();};document.addEventListener('visibilitychange',onVisible);window.addEventListener('pagehide',event=>{if(event.persisted)return;clearInterval(statusTimer);clearInterval(newsTimer);document.removeEventListener('visibilitychange',onVisible);},{once:true});
}

import {augmentWorldReading} from '/world-reading.js';
import {renderTaskRewards,renderTaskPage,installAcquisition} from '/task-rewards.js';
import {installAppearance} from '/appearance.js';
import {installSearchUI,renderSearchSuggestions} from '/search-ui.js';
import {installCCUMarket} from './ccu-market.js';
import {openPane} from './ccu-workbench.js';
import {userPlannerQuotes} from './fleet-user-wb.js';
import {installSecondaryMarket} from '/secondary-market.js';
import {renderVersionArchive} from '/version-archive.js';
import {installRSISync} from '/rsi-sync.js';import {installCCUSearch} from '/ccu-search.js';
import {installInventory} from '/inventory-ui.js';
import {installBilingual} from '/bilingual.js';
import {renderGuides,installSourcePolicy,installGuideEntry,SHIP_FITTING_URL} from '/guides.js';
import {installBrand} from '/brand.js';
import {renderCreators,installCreatorsEntry} from '/creators.js';
import {renderWikelo} from '/wikelo.js';
import {installVisualShell} from '/photography.js';
import {installOfflineUI} from '/offline-ui.js';
import {installChineseUI,terms,tr,compactNumber} from '/localization.js';
import {finalizeEntry} from '/entry-compact.js';
import {renderReleases} from '/releases.js';
import {renderCommunity,augmentCommunity} from '/community.js';
import {installOperations} from '/operations.js';
import {augmentShip,renderWikeloShip,shipPriceChangeNotice,shipOfficialSaleNote} from '/ships.js';
import {renderCosmetics,augmentCosmetics} from '/cosmetics.js';
import {augmentEquipment} from '/equipment.js';
import {renderIndustry,augmentItem} from '/industry.js';
import {saleMeta,installSalesFilters,readCustomSales,renderSalesTable} from '/sales-ui.js';
import {enhanceHome,renderFleet} from '/fleet.js';
const bilingualReady=installBilingual();
if(location.pathname==='/ccu')void bilingualReady.catch(()=>{});
else await bilingualReady;
installBrand();installSearchUI();installAppearance();
installSourcePolicy();
const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isEnglish=()=>document.documentElement.lang==='en';
const ui=(zh,en)=>isEnglish()?en:zh;
const catalogCount=count=>ui(count.toLocaleString()+' 条资料',count.toLocaleString()+(count===1?' record':' records'));
const money=v=>v==null?ui('未收录','Not recorded'):new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(v);
const names={ships:'飞船与载具',items:'装备与物品',cosmetics:'涂装与皮肤',worlds:'宇宙笔记',changes:'版本路线图',versions:'版本索引',community:'社区补充',rewards:'任务奖励',quality:'数据与来源'};
const stateLabel=v=>((isEnglish()?{'flight-ready':'Flight ready','in-concept':'In concept',Tentative:'Tentative'}:{'flight-ready':'可飞行','in-concept':'概念阶段',Tentative:'暂定'})[v]||v||ui('未标注','Unknown'));
const safe=v=>typeof v==='string'&&/^(?:https:\/\/|\/(?:offline-assets\/|offline-placeholder\.svg))/.test(v)?esc(v):'';
const image=(x)=>`<div class="image">${safe(x.thumbnail)?`<img src="${safe(x.thumbnail)}" alt="${esc(x.name||x.n)}" loading="lazy" referrerpolicy="no-referrer">`:''}<span class="image-fallback">${esc((x.name||x.n||'DSA').slice(0,24))}<small>STAR CITIZEN / ARCHIVE</small></span></div>`;
document.addEventListener('error',e=>{if(e.target.tagName!=='IMG')return;if(e.target.classList.contains('official-story-cover')){e.target.closest('.news-tile,.official-news-card')?.classList.add('news-coverless');(e.target.closest('.official-news-image')||e.target).remove();return;}if(e.target.classList.contains('news-cover')&&!e.target.src.endsWith('/news-fallback.jpg')){e.target.src='/news-fallback.jpg';return;}e.target.style.display='none';},true);
async function api(url,options){const r=await fetch(url,options),d=await r.json();if(!r.ok)throw Error(d.error||'资料服务暂不可用');return d;}
const shipFlags=x=>x.pyam_variant?'<div class="ship-card-flags pyam-flags"><span class="badge">焰联行政机库版</span><span class="badge">'+(x.configuration==='Military'?'军用配置':'隐形配置')+'</span></div><small class="ship-card-last-sale">游戏内行政机库获取 · 非官网购买</small>':x.wikelo_variant?'<div class="ship-card-flags wikelo-flags"><span class="badge">维克洛兑换版</span><span class="badge">任务兑换获取</span></div><small class="ship-card-last-sale">与原厂型号独立收录 · 无官网整船售价</small>':`<div class="ship-card-flags"><span class="badge">${x.status==='flight-ready'?ui('可飞行','Flight ready'):x.status==='in-concept'?ui('尚不可飞行','Not flight ready'):ui('飞行状态未确认','Flight status unknown')}</span>${x.status==='in-concept'?'<span class="badge concept-badge">'+ui('概念船','Concept ship')+'</span>':''}<span class="badge">${x.sale_snapshot?.purchasable===true?ui('官网快照：可购买','RSI snapshot: offered'):x.sale_snapshot?.purchasable===false?ui('官网快照：未开放','RSI snapshot: not offered'):ui('官网销售待核','RSI sale unverified')}</span></div><small class="ship-card-last-sale">${ui('官网目录核验','RSI catalog checked')} ${esc(x.sale_snapshot?.date||ui('未核对','unavailable'))}${x.sale_snapshot?.purchasable===false&&x.last_purchasable_record_at?ui(' · 上次可购记录 ',' · Last recorded sale ')+esc(x.last_purchasable_record_at):''}</small>${x.price_change?`<small class="ship-card-last-sale ship-price-notice">${document.documentElement.lang==='en'?'Announced':'已公告'} · ${esc(x.price_change.event_start_date.slice(5).replace('-','/'))} ${document.documentElement.lang==='en'?'MISC Day':'武藏厂商日'} ${money(x.price_change.announced_msrp)}</small>`:''}`;
function purchaseCardNote(record){
 if(!record.auec_shops)return '';
 if(record.auec_live_version){
  const price=Number(record.auec_live_min).toLocaleString(isEnglish()?'en-US':'zh-CN');
  const label=ui('游戏内购买 · '+price+' aUEC 起','In-game purchase · From '+price+' aUEC');
  return `<span class="auec-card-note">${label}<small>LIVE ${esc(record.auec_live_version)} · ${ui('详情查看商店','See shops in details')}</small></span>`;
 }
 return `<span class="auec-card-note">${ui('aUEC 收录价 · '+compactNumber(record.auec_min)+' 起','From '+Number(record.auec_min).toLocaleString('en-US')+' aUEC')} <small>${ui(record.auec_shops+' 处商店 · 详情查看地区',record.auec_shops+(record.auec_shops===1?' recorded shop':' recorded shops'))}</small></span>`;
}
function cardTitle(value){
 const text=String(value??''),parts=text.split(/\s*[·•]\s*|\s+[-–—]\s+/).filter(Boolean);
 const protect=text=>esc(text).replace(/\bMk\s+(?:I{1,3}|IV|V|VI|VII)\b/gi,m=>'<span class="model-token">'+m+'</span>');
 return parts.map((part,i)=>'<span class="'+(i?'card-title-variant':'card-title-main')+'">'+protect(part)+'</span>').join('');
}
const card=(x,k)=>`<a class="card" href="${x.entry_url||'/entry/'+encodeURIComponent(x.permalink)}">${image(x)}<div class="card-body"><p class="eyebrow">${esc(x.manufacturer||x.mfr||x.cat||names[k])}</p><h3>${cardTitle(isEnglish()?(x.name||x.n||x.zh):(x.zh||x.name||x.n))}</h3><p class="english">${esc(isEnglish()?(x.role||x.sub||''):(x.zh?(x.name||x.n):x.role||x.sub||''))}</p>${k==='ships'?shipFlags(x):''}${k==='ships'&&!x.wikelo_variant&&!x.pyam_variant?'<span class="ship-edition-label">'+ui('原厂型号','Factory model')+'</span>':''}${k==='versions'?'<span class="badge">'+(x.current?'当前正式版':x.channel==='PTU'?'PTU 测试版 · '+esc(x.build):x.renamed_to?'已更名为 '+esc(x.renamed_to):x.released||x.status==='Released'?'已发布':'开发计划')+'</span>':''}${k==='items'&&x.craftable===true?`<span class="badge wb">可制造 · ${x.recipe_count||0} 条配方</span>`:''}${purchaseCardNote(x)}${k==='ships'?shipOfficialSaleNote(x,isEnglish(),true):''}<div class="card-tail"><span>${esc(k==='ships'?(x.pyam_variant?'焰联行政机库':x.wikelo_variant?'维克洛合约奖励':stateLabel(x.status)):x.cat||x.version||'查阅词条')}</span><strong>${k==='ships'?(x.pyam_variant?'机库获取 →':x.wikelo_variant?'查看兑换 →':money(x.rsi_msrp==null?null:x.rsi_msrp/100)):'详情 ↗'}</strong></div></div></a>`;
function homePortals(en){
 const topics=[
  ['/library?kind=ships',en?'Ships & Vehicles':'飞船与载具',en?'Models, loadouts, and how to get them':'船型、配置与获取途径'],
  ['/library?kind=items',en?'Equipment & Items':'装备与物品',en?'Stats, uses, and where to find them':'参数、用途与获取来源'],
  [SHIP_FITTING_URL,en?'Ship Loadouts':'飞船装配',en?'Configure ships on SPViewer':'在 SPViewer 配置飞船','fitting'],
  ['/ccu',en?'CCU / WB Planner':'CCU / WB 规划',en?'Official prices and upgrade routes':'官网标价与升级路线','upgrade'],
  ['/industry',en?'Workshop & Mining':'制造与矿物',en?'Crafting recipes, material quality, and refining':'制造配方、材料品质与精炼'],
  ['/sandbox',en?'Scale Sandbox':'尺寸沙盒',en?'Compare ships, vehicles, and cargo containers':'飞船、载具与货箱对比'],
  ['/guides',en?'Game Guides':'玩法攻略',en?'Missions, events, and exploration':'任务、活动与探索指南'],
  ['/subscriptions',en?'Subscription Gift Calendar':'订阅礼物时间窗',en?'Monthly gifts and eligibility dates':'每月礼物与领取资格推算'],
 ];
 return topics.map(([href,title,description,tool])=>`
  <a class="portal${tool?' atlas-tool-link atlas-tool-'+tool:''}" href="${href}"${tool==='fitting'?' id="ship-fitting" target="_blank" rel="noopener noreferrer"':''}>
   <div><h3>${title}</h3><p>${description}</p></div>
   <b aria-hidden="true">${tool==='upgrade'?'→':'↗'}</b>
  </a>`).join('');
}
function maintenanceEntry(entry,english){
 if(typeof entry?.date!=='string'||typeof entry.title!=='string'||!Array.isArray(entry.changes))return null;
 if(!english)return entry;
 if(typeof entry.title_en!=='string'||!entry.title_en.trim()||
    !Array.isArray(entry.changes_en)||entry.changes_en.length!==entry.changes.length||
    entry.changes_en.some(change=>typeof change!=='string'||!change.trim()))return null;
 return {
  date:entry.date,published_at:entry.published_at,title:entry.title_en,changes:entry.changes_en,
  sources:entry.sources_en||[],
  pending:entry.pending_en||[]
 };
}
function maintenanceTimestamp(entry){
 const published=typeof entry.published_at==='string'?Date.parse(entry.published_at):NaN;
 const value=Number.isFinite(published)?published:Date.parse(entry.date+'T00:00:00+08:00');
 return Number.isFinite(value)?value:0;
}
function maintenanceTime(entry,english){
 const value=typeof entry.published_at==='string'?Date.parse(entry.published_at):NaN;
 if(!Number.isFinite(value))return {datetime:entry.date,label:entry.date};
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{
  timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
 }).formatToParts(value).map(part=>[part.type,part.value]));
 return {datetime:entry.published_at,label:`${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} ${english?'Beijing time':'北京时间'}`};
}
function maintenanceChanges(changes){
 return '<ul>'+changes.map(change=>'<li>'+esc(change)+'</li>').join('')+'</ul>';
}
function installHomeUpdates(){
 const en=document.documentElement.lang==='en';
 const directory=document.querySelector('.archive-directory');
 directory.insertAdjacentHTML('afterend',`<section class="atlas-home-updates" data-no-translate aria-labelledby="home-updates-heading">
   <div class="atlas-home-panel-heading">
    <h2 id="home-updates-heading">${en?'Latest Updates':'最新更新'}</h2>
    <a href="/library?kind=quality">${en?'Full update history →':'完整更新记录 →'}</a>
   </div>
   <div id="home-updates-list"><p>${en?'Loading updates…':'正在读取更新记录…'}</p></div>
  </section>`);
 const list=document.querySelector('#home-updates-list');
 const unavailable=en?'Updates are temporarily unavailable.':'暂时无法读取更新记录。';
 void api('/maintenance-log.json').then(entries=>{
  const all=entries.map(entry=>maintenanceEntry(entry,false)).filter(Boolean)
   .sort((a,b)=>maintenanceTimestamp(b)-maintenanceTimestamp(a)).slice(0,3);
  const recent=all.map(entry=>maintenanceEntry(entry,en)).filter(Boolean);
  const missing=all.length-recent.length;
  if(!all.length){list.textContent=en?'No updates yet.':'暂无更新记录。';return;}
  list.innerHTML=recent.map(entry=>{const time=maintenanceTime(entry,en);return `<article class="atlas-home-update">
   <time datetime="${esc(time.datetime)}">${esc(time.label)}</time>
   <h3>${esc(entry.title)}</h3>
   ${maintenanceChanges(entry.changes.slice(0,3))}
  </article>`;}).join('');
  if(missing)list.insertAdjacentHTML('beforeend','<p><a href="/library?kind=quality#maintenance-chinese">Read updates available in Chinese →</a></p>');
 }).catch(()=>{list.textContent=unavailable;});
}
function maintenanceHistory(entries,english){
 const article=(entry,language)=>{const time=maintenanceTime(entry,language==='en');return `<article lang="${language}">
  <h3><time datetime="${esc(time.datetime)}">${esc(time.label)}</time> · ${esc(entry.title)}</h3>
  ${maintenanceChanges(entry.changes)}
  ${entry.sources?.length?'<h4>'+(language==='en'?'Sources and verification':'来源与核查范围')+'</h4><ul>'+entry.sources.map(source=>
   '<li><a data-source-evidence target="_blank" rel="noopener noreferrer" href="'+esc(source.url)+'">'+esc(source.name)+'</a>'+
   (source.scope?' · '+esc(source.scope):'')+'</li>'
  ).join('')+'</ul>':''}
  ${entry.pending?.length?'<h4>'+(language==='en'?'Pending verification':'待核实')+'</h4>'+maintenanceChanges(entry.pending):''}
 </article>`;};
 const chinese=entries.map(entry=>maintenanceEntry(entry,false)).filter(Boolean)
  .sort((a,b)=>maintenanceTimestamp(b)-maintenanceTimestamp(a));
 const translated=chinese.map(entry=>maintenanceEntry(entry,true)).filter(Boolean);
 const cards=(english?translated:chinese).map(entry=>article(entry,english?'en':'zh-CN')).join('');
 const archive=english&&translated.length<chinese.length?`
  <details id="maintenance-chinese"${location.hash==='#maintenance-chinese'?' open':''}>
   <summary>Complete archive in Chinese</summary>
   ${chinese.map(entry=>article(entry,'zh-CN')).join('')}
  </details>`:'';
 return '<section class="panel" data-no-translate><h2>'+(english?'Full update history':'全站更新记录')+'</h2>'+cards+archive+'</section>';
}
function installSiteFeedback(){
 const en=document.documentElement.lang==='en';
 document.querySelector('.dossier-community-note').insertAdjacentHTML('afterend',`
  <section class="atlas-site-feedback" aria-labelledby="site-feedback-heading">
   <h2 id="site-feedback-heading">${en?'Feedback and Contact':'意见与问题反馈'}</h2>
   <p>${en?'Suggestions, corrections, and bug reports are welcome.':'有任何建议、意见或遇到问题，欢迎告诉我们。'}</p>
   <div class="atlas-site-contact">
    <a class="button primary" href="https://docs.qq.com/sheet/DSFdzUG9HTURHVGtx?tab=BB08J2" target="_blank" rel="noopener noreferrer">${en?'Open feedback sheet ↗':'填写在线反馈表 ↗'}</a>
    <a class="button" href="mailto:Youngx2x2@163.com" aria-label="${en?'Email':'邮件联系'} Youngx2x2@163.com">Youngx2x2@163.com</a>
   </div>
  </section>`);
}
const notice='';
const path=location.pathname,view=path.startsWith('/tasks/')?'library':path==='/loaners'?'loaners':path==='/news'||path==='/community-news'?'news':path==='/acknowledgements'?'acknowledgements':path==='/guides'?'guides':path==='/subscriptions'?'subscriptions':path==='/creators'?'creators':path==='/wikelo'?'wikelo':path==='/starmap'?'starmap':path==='/sandbox'?'sandbox':path.startsWith('/industry')?'industry':path==='/fleet'?'fleet':path==='/ccu'?'ccu':path.startsWith('/updates/')||path.startsWith('/library')||path.startsWith('/entry/')?'library':'home';document.body.dataset.view=view;void installVisualShell(view);document.body.dataset.collection=new URLSearchParams(location.search).get('kind')||'';document.querySelector(`[data-nav="${view}"]`)?.classList.add('active');document.querySelector(`[data-nav="${view}"]`)?.setAttribute('aria-current','page');
async function home(){const homeEnglish=document.documentElement.lang==='en';const [s,r]=await Promise.all([api('/api/stats'),api('/api/ships?limit=100')]);$('#app').innerHTML=`<section class="hero atlas-cover"><img class="hero-bg" src="/photography/photo-356.webp" alt=""><div class="atlas-cover-copy"><p class="atlas-overline">STAR CITIZEN / ENCYCLOPEDIA</p><h1 class="atlas-title"><span>星际公民</span><span>百科</span></h1><p class="atlas-cover-deck">飞船、装备、任务与实用工具，一站查询。</p><div class="atlas-cover-meta"><span>${s.counts.ships} 船型档案</span><i></i><span>${s.counts.items.toLocaleString()} 装备条目</span><i></i><span>资料 · 制造 · 航行</span></div></div></section><div class="container atlas-home"><section class="archive-directory section" id="archive-directory" data-no-translate><div class="section-heading"><div><p class="eyebrow">${homeEnglish?'QUICK LINKS':'ARCHIVE / 常用入口'}</p><h2>${homeEnglish?'Your way into the verse.':'从这里，进入宇宙。'}</h2></div><a href="/library?kind=changes">${homeEnglish?'Version Roadmap':'版本路线图'} →</a></div><div class="portal-grid atlas-topics">${homePortals(homeEnglish)}</div><div class="atlas-index-foot"><a href="/library?kind=worlds">${homeEnglish?'Universe Notes':'宇宙笔记'} →</a><a href="/wikelo">${homeEnglish?'Wikelo Trades':'维克洛兑换'} →</a><a href="/library?kind=cosmetics">${homeEnglish?'Paints & Cosmetics':'涂装与外观'} →</a></div></section><section class="section atlas-ships"><div class="section-heading"><div><p class="eyebrow">VEHICLE FILES</p><h2>飞船档案选读</h2></div><a href="/library?kind=ships">全部飞船 →</a></div><div class="grid" id="ship-feature-slides"></div></section>${notice}</div>`;let featured=0;const pool=r.data.filter(x=>!x.wikelo_variant&&!x.pyam_variant),slides=$('#ship-feature-slides');function drawFeatured(){slides.innerHTML=Array.from({length:Math.min(3,pool.length)},(_,i)=>pool[(featured+i)%pool.length]).map(x=>card(x,'ships')).join('');}drawFeatured();void Promise.all(Array.from({length:Math.max(0,r.pages-1)},(_,i)=>api('/api/ships?limit=100&page='+(i+2)))).then(pages=>{pool.push(...pages.flatMap(p=>p.data).filter(x=>!x.wikelo_variant&&!x.pyam_variant));}).catch(()=>{});const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let transitionTimer;const carouselTimer=setInterval(()=>{if(document.hidden||$('.atlas-ships').matches(':hover')||$('.atlas-ships').contains(document.activeElement))return;slides.classList.add('is-transitioning');transitionTimer=setTimeout(()=>{featured=(featured+3)%pool.length;drawFeatured();requestAnimationFrame(()=>requestAnimationFrame(()=>slides.classList.remove('is-transitioning')));},reduced?0:650);},11000);addEventListener('pagehide',()=>{clearInterval(carouselTimer);clearTimeout(transitionTimer);},{once:true});}

let kind='ships',page=1,pages=1,timer,controller,request=0;const keys=['q','category','manufacturer','status','version','sort','missing','craftable','cosmetics','auec','item_type','item_subtype','reward_range','acquisition_type','item_scope'];
async function library(){const p=new URLSearchParams(location.search);kind=names[p.get('kind')]?p.get('kind'):'ships';page=1;if(kind==='rewards')return renderTaskRewards();if(kind==='changes')return renderReleases(names);if(kind==='community')return renderCommunity(names);if(kind==='cosmetics')return renderCosmetics(names);$('#app').innerHTML=`<div class="container"><div class="page-heading"><p class="eyebrow">THE KNOWLEDGE BASE</p><h1>${names[kind]}</h1><p>从概览到细节，找到你需要的那条信息。</p></div><div class="library-tabs">${Object.entries(names).map(([k,n])=>`<a href="/library?kind=${k}" class="${k===kind?'active':''}">${n}</a>`).join('')}</div>${notice}<section class="section"><div class="section-heading"><h2>${names[kind]}</h2><span id="count"></span></div><div id="quality"></div><form id="filters"><label class="search">搜索词条<input id="q" type="search" placeholder="中文名、英文名、厂商或关键词"></label>${['category','manufacturer','status','version'].map(k=>`<label>${({category:'分类',manufacturer:'厂商',status:'状态',version:'版本'}[k])}<select id="${k}"><option value="">全部</option></select></label>`).join('')}<label>排序<select id="sort"><option value="name">名称 A–Z</option><option value="price">价格从低到高</option><option value="price_desc">价格从高到低</option></select></label><label>中文状态<select id="missing"><option value="">全部</option><option value="zh">待补中文名</option></select></label><button id="reset" type="button">重置</button></form><p id="message" role="status"></p><div class="grid" id="cards"></div><div class="library-stream-status" id="pager" role="status"><span id="page"></span></div><div id="library-stream-end" aria-hidden="true"></div></section></div>`;
if(kind==='ships')$('#filters').insertAdjacentHTML('beforebegin','<div class="ship-catalog-note"><div><strong>官方舰船目录</strong><p>也许想了解的未来概念船</p></div><a href="/library?kind=ships&status=in-concept">浏览概念型号 →</a></div>');if(kind==='items')$('#filters').insertAdjacentHTML('beforebegin','<div class="cosmetics-callout"><div><strong>让外观，自成一册。</strong><p>飞船涂装、FPS 武器、手环、工具与护甲外观已单独整理。</p></div><a href="/library?kind=cosmetics">浏览涂装与皮肤 ↗</a></div>');$('#filters').insertAdjacentHTML('beforeend','<label>物品范围<select id="cosmetics"><option value="exclude">装备物品（不含外观）</option><option value="include">包含外观的完整资料</option></select></label>');$('#filters').insertAdjacentHTML('beforeend','<label>制造筛选<select id="craftable"><option value="">全部物品</option><option value="1">仅可制造</option><option value="0">不可制造</option></select></label>');$('#filters').insertAdjacentHTML('beforeend','<label>游戏币购买<select id="auec"><option value="">全部记录</option><option value="1">有 aUEC 购买记录</option></select></label>');$('#filters').insertAdjacentHTML('beforeend','<input type="hidden" id="reward_range" value="'+(kind==='items'?'exclude':'')+'">');if(kind==='items')$('#filters').insertAdjacentHTML('beforeend','<label>目录范围<select id="item_scope"><option value="player">玩家装备与物品</option><option value="technical">船内技术部件</option><option value="all">全部技术资料</option></select></label><label>获取途径<select id="acquisition_type"><option value="">全部途径</option><option value="purchase">游戏币购买</option><option value="site_loot">争夺区 / 设施搜刮</option><option value="npc_loot">NPC 掉落</option><option value="contract_loot">任务中搜刮</option><option value="harvest">生物采收</option><option value="mining">采矿 / 激光洞穴</option><option value="exchange">维克洛兑换</option></select></label><label>物品大类<select id="item_type"><option value="">全部大类</option></select></label><label>细分类别<select id="item_subtype"><option value="">全部类型</option></select></label><a class="button" href="/library?kind=rewards">任务奖励独立收录 →</a>');else for(const key of ['item_type','item_subtype','acquisition_type','item_scope'])$('#filters').insertAdjacentHTML('beforeend','<input type="hidden" id="'+key+'">');if(kind==='quality'){$('#filters').hidden=true;$('#pager').hidden=true;const s=await api('/api/stats');$('#quality').innerHTML=`<div class="panel"><h3>资料有出处，译名有口径。</h3><p>快照：${s.dataset_date} · 精确匹配新增 ${s.new_item_translations} 个中文物品名。</p><table><tr><th>资料</th><th>条数</th><th>中文名</th></tr>${Object.entries(s.coverage).map(([k,v])=>`<tr><td>${names[k]}</td><td>${v.total}</td><td>${['ships','items'].includes(k)?v.translated+' / '+v.total:'—'}</td></tr>`).join('')}</table><h3>来源口径</h3><p>中文名包含本地语言资源精确匹配与本站术语译名；本次补充 741 项机器辅助中文名称或类型说明，专有型号保留原文。中英界面使用本地词典，英文描述优先采用原始游戏资料。没有原文中文简介时，提供基于已收录字段的中文概述，不冒充官方逐句翻译。</p><p>RSI：飞船身份、原价与缩略图；star-citizen.wiki：游戏技术参数和物品资料。原 ccugame_data 文件为第三方商品报价，不能视为官方 CCU / WB 售价。</p><p>版本路线图仅展示已核实的近期补丁与官方计划。宇宙笔记是待核验社区资料。本站未实时抓取价格，空缺数据不补造。</p></div>`;const revisions=await api('/maintenance-log.json');
 $('#quality').insertAdjacentHTML('afterbegin',maintenanceHistory(revisions,document.documentElement.lang==='en'));
 return;}
for(const k of keys)if(p.get(k)){const el=$('#'+k);if(el.tagName==='SELECT'&&!['sort','missing','craftable','cosmetics','auec','item_scope'].includes(k))el.add(new Option(p.get(k),p.get(k)));el.value=p.get(k);}$('#filters').onsubmit=e=>e.preventDefault();for(const k of keys)$('#'+k).addEventListener(k==='q'?'input':'change',()=>{clearTimeout(timer);page=1;timer=setTimeout(loadLibrary,k==='q'?250:0);});$('#reset').onclick=()=>{for(const k of keys)$('#'+k).value=k==='sort'?'name':k==='cosmetics'?'exclude':k==='item_scope'&&kind==='items'?'player':k==='reward_range'&&kind==='items'?'exclude':'';page=1;loadLibrary();};await loadLibrary();const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)&&page<pages&&!libraryBusy)loadLibrary(true);},{rootMargin:'800px'});observer.observe($('#library-stream-end'));addEventListener('pagehide',()=>observer.disconnect(),{once:true});}
let libraryBusy=false;
async function loadLibrary(append=false){if(append&&libraryBusy)return;const ticket=++request;controller?.abort();controller=new AbortController();libraryBusy=true;if(!append)page=1;const p=new URLSearchParams({kind,page:append?page+1:1,limit:100});for(const k of keys)if($('#'+k).value)p.set(k,$('#'+k).value);const address=new URLSearchParams(p);address.delete('page');address.delete('limit');history.replaceState(null,'','/library?'+address);$('#message').textContent=append?'继续加载资料…':'正在查阅资料…';try{const r=await api('/api/'+kind+'?'+p,{signal:controller.signal});if(ticket!==request)return;page=r.page;pages=r.pages;for(const k of ['category','manufacturer','status','version']){const el=$('#'+k),v=el.value;el.innerHTML='<option value="">全部</option>'+r.facets[k].map(x=>`<option value="${esc(x.value)}">${esc(k==='status'?stateLabel(x.value):tr(x.value))} (${x.count})</option>`).join('');el.value=v;el.parentElement.hidden=!r.facets[k].length;}if(kind==='items'){for(const [key,values]of [['item_type',r.item_types],['item_subtype',r.item_subtypes]]){const el=$('#'+key),v=el.value;el.innerHTML='<option value="">全部</option>'+(values||[]).map(x=>'<option value="'+esc(x.value)+'">'+esc(x.label)+' ('+x.count+')</option>').join('');el.value=v;}$('#category').parentElement.hidden=true;}$('#auec').parentElement.hidden=!['ships','items'].includes(kind);$('#craftable').parentElement.hidden=kind!=='items';$('#cosmetics').parentElement.hidden=kind!=='items';$('#sort').parentElement.hidden=kind!=='ships';$('#missing').parentElement.hidden=!['ships','items'].includes(kind);if(!append)$('#cards').replaceChildren();$('#cards').insertAdjacentHTML('beforeend',r.data.map(x=>card(x,kind)).join(''));$('#count').textContent=catalogCount(r.total);$('#page').textContent=page<pages?ui('下滑继续加载 · 已展示 ','Scroll for more · Showing ')+$('#cards').children.length+' / '+r.total:ui('已展示全部 '+r.total+' 条资料','Showing all '+catalogCount(r.total));const message=$('#message');if(r.total)message.textContent='';else if(!renderSearchSuggestions(message,$('#q'),r.suggestions,{prefix:'你是不是要找：'}))message.textContent='没有匹配记录，请调整分类或改用模糊检索。';}catch(e){if(e.name!=='AbortError')$('#message').textContent='加载失败：'+e.message;}finally{if(ticket===request)libraryBusy=false;}}

const labels={class:"类别",magazine_type:"弹匣类型",magazine_size:"弹匣容量",effective_range:"有效射程 / m",pellets_per_shot:"每发弹丸数",rof:"射速 / RPM",rpm:"射速 / RPM",damages:"伤害分项",modes:"射击模式",mode:"模式",localised:"模式名称",ammo_per_shot:"每次弹药消耗",damage_per_second:"每秒伤害",heat_per_shot:"单发热量",wear_per_shot:"单发磨损",fire_mode:"射击模式",dps_total:"总 DPS",alpha_total:"单发总伤害",dps:"每秒伤害",alpha:"单发伤害",spread:"散布",ads_spread:"瞄准散布",initial_capacity:"初始容量",lifetime:"存在时间 / 秒",impact_damage:"命中伤害",impact_damage_map:"命中伤害分项",damage_drop_min_distance:"伤害衰减起点 / m",damage_drop_per_meter:"每米衰减",damage_drop_min_damage:"最低伤害",penetration:"穿透",max_penetration_thickness:"最大穿透厚度",base_distance:"基础距离",near_radius:"近端半径",far_radius:"远端半径",angle:"角度",crew_stations:'工作站',ejection_seats:'弹射座椅',escape_pods:'逃生舱',jump_seats:'乘员座位',beds:'床位',medical_beds:'医疗床位',operation:'操作人数',zero_to_scm:'0 至 SCM / 秒',zero_to_max:'0 至最大速度 / 秒',scm_to_zero:'SCM 制动 / 秒',max_to_zero:'最高速制动 / 秒',pitch_boosted:'加力俯仰',yaw_boosted:'加力偏航',roll_boosted:'加力滚转',acceleration:'加速度',vtol:'垂直起降',face_type:'护盾形态',minimum:'最小值',maximum:'最大值',signal_infrared:'红外倍率',signal_electromagnetic:'电磁倍率',signal_cross_section:'截面倍率',signal_multiplier:'信号倍率',damage_multiplier:'伤害倍率',damage_physical:'实弹伤害倍率',damage_energy:'能量伤害倍率',damage_distortion:'畸变伤害倍率',damage_thermal:'热伤害倍率',damage_biochemical:'生化伤害倍率',damage_stun:'眩晕伤害倍率',quantum_speed:'量子速度 / m/s',quantum_spool_time:'量子预热 / 秒',quantum_fuel_capacity:'量子燃料容量',quantum_range:'量子航程 / m',personal_weapon:'个人武器性能',vehicle_weapon:'舰载武器性能',quantum_drive:'量子引擎',power_plant:'发电机',cooler:'冷却器',fuel_tank:'燃料箱',fuel_intake:'燃料收集',missile:'导弹',bomb:'炸弹',mining_laser:'采矿激光',mining_module:'采矿组件',tractor_beam:'牵引光束',durability:'耐久',temperature:'温度限制',resource_network:'资源消耗',manufacturer:'制造商',mfr:'制造商',name:'名称',type:'类型',role:'定位',career:'用途',status:'状态',size_cn:'尺寸',size:'尺寸',crew_min:'最少船员',crew_max:'最多船员',cargo:'货舱 / SCU',mass:'质量 / kg',length:'长度 / m',shield_hp:'护盾 / HP',scm_speed:'SCM 速度 / m/s',pilot_dps:'驾驶员 DPS',health:'生命值',max_speed:'最大速度 / m/s',cat:'分类',sub:'内部分类',grade:'等级',version:'数据版本',game_version:'游戏版本',source_updated:'来源更新时间',source:'来源',dataset_date:'快照日期',width:'宽度 / m',height:'高度 / m',beam:'宽度 / m',min:'最少',max:'最多',hp:'生命值',regeneration:'恢复速率',regeneration_time:'恢复时间',physical:'实弹',energy:'能量',distortion:'畸变',thermal:'热能',biochemical:'生化',stun:'眩晕',capacity:'容量',speed:'速度',scm:'SCM',boost_forward:'前向加力',boost_backward:'后向加力',pitch:'俯仰',yaw:'偏航',roll:'滚转',volume:'体积',volume_converted:'换算体积',volume_converted_unit:'体积单位',damage:'伤害',damage_per_shot:'单发伤害',fire_rate:'射速',range:'射程',ammo:'弹药',ammunition:'弹药',amount:'数量',count:'数量',armor:'装甲',shield:'护盾',quantum:'量子系统',power:'能源',cooling:'散热',fuel:'燃料',dimension:'尺寸',weapon:'武器',weapon_modifier:'武器修正',resistance:'抗性',absorption:'吸收',ports:'接口',turrets:'炮塔',weaponry:'武器系统',class_name:'内部标识',classification:'内部分类',is_craftable:'可制造',is_lootable:'可拾取',position:'装备位置',rarity:'稀有度',updated_at:'源更新时间',description_data:'特性说明',shops:'商店记录',uex_prices:'游戏商店报价',loaner:'替代船记录',seating:'座位与床位',crew:'船员',agility:'机动性',emission:'信号特征',afterburner:'加力系统',propulsion:'推进系统',inventory_containers:'储物空间',interactions:'交互方式',variants:'衍生型号',title:'名称',value:'数值',unit:'单位',released:'来源标记已发布',scheduled_at:'计划时间',card_count:'路线图卡片数',clothing:'服装',food:'食物',medical:'医疗'};
function spec(v,d=0){if(v==null||v==='')return '<span class="muted">未收录</span>';if(typeof v==='boolean')return v?'是':'否';if(typeof v!=='object')return esc(typeof v==='number'?compactNumber(v):tr(v));const entries=Array.isArray(v)?v.map((v,i)=>[String(i+1),v]):Object.entries(v).filter(([k,value])=>!['uuid','link','class_name','entity_tag_map'].includes(k)&&(d===0||value!=null));if(!entries.length)return '<span class="muted">暂无记录</span>';if(d>5)return '<span class="muted">详见原始来源</span>';return `<dl class="spec">${entries.map(([k,v])=>`<dt>${esc(labels[k]||terms[k]||'其他规格')}</dt><dd>${spec(v,d+1)}</dd>`).join('')}</dl>`;}
let entryRecord;
async function entry(){const x=await api('/api/entry/'+path.slice(7)),raw=x.raw||{},k=x.n?'items':x.rsi_msrp!==undefined?'ships':x.body?'worlds':x.version?'changes':'versions';entryRecord=x;if(x.wikelo_variant){await renderWikeloShip(x);return;}if(x.card_count!==undefined){await renderVersionArchive(x);return;}document.title=(x.zh||x.name||x.n)+' · DSA 百科';const candidates=k==='ships'?['dimension','crew','seating','speed','agility','shield','armor','weaponry','turrets','quantum','fuel','power','cooling','emission','inventory_containers']:['personal_weapon','vehicle_weapon','quantum_drive','power_plant','cooler','fuel_tank','fuel_intake','missile','bomb','mining_laser','mining_module','tractor_beam','durability','temperature','resource_network','dimension','weapon','weapon_modifier','armor','shield','quantum','power','cooling','fuel','ammo','ammunition','damage','clothing','food','medical','description_data','variants'];const groups=candidates.filter(k=>raw[k]!=null&&(!Array.isArray(raw[k])||raw[k].length));const general=['status','manufacturer','mfr','type','role','career','cat','sub','size_cn','size','grade','crew_min','crew_max','cargo','mass','length','beam','height','shield_hp','scm_speed','pilot_dps','version','game_version','released','scheduled_at','card_count'].filter(k=>x[k]!=null);const localDescription=path.slice(7)==='constellation-mk-v-centaurus-d7f22de307'?"制造商：RSI（罗伯茨太空工业）。定位：中型货运 / 炮艇。星座 Mk V 半人马座面向新一代重新设计了 RSI 经典的多用途多人飞船。新外观保留了上一代星座的设计特征，并利用增大的船体提供更宽敞的船员餐厅和货舱。更大的炮塔与导弹挂架增强了防御能力；更新的附属战机对接舱适配 RSI Skylark。这些改变使 Mk V 成为适合各种冒险的现代化飞船。":null;const desc=localDescription||raw.description?.zh_CN||raw.game_description?.zh_CN||x.desc||x.body||raw.description?.en_EN||raw.game_description?.en_EN||'该资料暂未收录简介，以下为已取得的技术数据。';$('#app').innerHTML=`<div class="container"><div class="breadcrumbs"><a href="/">首页</a> / <a href="/library?kind=${k}">${names[k]}</a> / ${esc(x.name||x.n)}</div><div class="entry-heading"><p class="eyebrow">${esc(x.cat||x.manufacturer||names[k])} / ENCYCLOPEDIA</p><h1>${esc(x.zh||x.name||x.n)}</h1><p>${esc(isEnglish()?(x.role||x.sub||''):(x.zh?(x.name||x.n):x.role||x.sub||''))}</p></div><div class="wiki-layout"><aside class="toc"><strong>本页目录</strong><a href="#overview">概述</a><a href="#specifications">基本参数</a>${groups.map(k=>`<a href="#${k}">${labels[k]||terms[k]||'其他规格'}</a>`).join('')}${k==='ships'&&!x.pyam_variant?'<a href="#prices">价格与升级</a>':''}<a href="#sources">资料来源</a></aside><article><section id="overview"><h2>概述</h2><p class="prose">${esc(typeof desc==='string'?desc:'暂无简介')}</p>${k==='ships'&&x.status==='in-concept'?'<p class="concept-detail-note">概念阶段：以下官网参数属于规划信息，可能随开发调整。没有游戏内实装数据时，不提供组件配置或制造/获取结论。</p>':''}${k==='changes'?'<p class="inline-note">路线图规划记录，不等于补丁说明。</p>':''}${k==='worlds'?'<p class="inline-note">社区笔记，尚未独立核验。</p>':''}</section><section id="specifications"><h2>基本参数</h2>${spec(Object.fromEntries(general.map(k=>[k,x[k]])))}</section>${groups.map(k=>`<section id="${k}"><h2>${labels[k]||terms[k]||'其他规格'}</h2>${spec(raw[k])}</section>`).join('')}${k==='ships'&&!x.pyam_variant?`<section id="prices"><h2>价格与升级</h2><div class="price-pair"><div><span>RSI 原价 / MSRP</span><strong>${money(x.rsi_msrp==null?null:x.rsi_msrp/100)}</strong></div><div><span>WB 报价</span><strong>未收录</strong></div></div><a class="button primary" href="/ccu?view=planner&target=${encodeURIComponent(x.name)}">以此船作为升级目标 ↗</a><h3>第三方整船商品快照</h3>${x.offers?.length?`<div class="table-wrap"><table><tr><th>商品</th><th>类型</th><th>保险</th><th>报价</th></tr>${x.offers.map(o=>`<tr><td>${esc(o.title)}</td><td>${o.is_oc?'OC 原始概念':o.is_ccued?'已升级整船':'整船商品'}</td><td>${esc(o.insurance)}</td><td>${money(o.price)}</td></tr>`).join('')}</table></div>`:'<p>没有收录此型号的整船商品。</p>'}<p class="muted">整船商品与 CCU 升级包分别计价，WB 信息未明确标记时不作推断。</p></section>`:''}<section id="sources"><h2>资料来源与版本</h2>${spec({source:x.source,dataset_date:x.dataset_date,game_version:raw.version||x.game_version||null,updated_at:raw.updated_at||x.source_updated||null})}<p>${safe(x.source_url)?`<a href="${safe(x.source_url)}" target="_blank" rel="noopener noreferrer">打开原始来源 ↗</a>`:''}</p><p class="muted">数值采用历史快照，空缺字段不补造，英文资料保留原文。</p></section></article><aside class="infobox">${image(x)}<div><p class="eyebrow">${esc(names[k])}</p><h2>${esc(x.zh||x.name||x.n)}</h2><p>${esc(x.name||x.n)}</p>${spec(Object.fromEntries(general.slice(0,7).map(k=>[k,x[k]])))}<p class="muted">图片来源：${esc(x.image_source||'未收录')}</p><button id="copy-link">复制词条链接</button></div></aside></div></div>`;if(k==='ships'){augmentShip(x);const{augmentLoaners}=await import('/loaners.js');await augmentLoaners(x);}if(k==='worlds')augmentWorldReading(x);$('#copy-link').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('#copy-link').textContent='链接已复制';}catch{$('#copy-link').textContent='请从地址栏复制链接';}};}
let catalog,custom=[],lastPlan=null,quotePage=1,quotesLoaded=false,quoteRequest=null;
function shipOptions(selected){return catalog.ships.filter(x=>x.msrp>0).sort((a,b)=>a.msrp-b.msrp||a.name.localeCompare(b.name)).map(x=>`<option value="${x.id}" ${x.id===selected?'selected':''}>${esc(x.name)}${x.zh?' · '+esc(x.zh):''} · ${money(x.msrp)}</option>`).join('');}
let marketDesk;
async function ccu(){
 const initialPlannerQuery=location.search;catalog=await api('/api/ccu/catalog?scope=ships');const targetName=new URLSearchParams(location.search).get('target'),from=catalog.ships.find(x=>x.name==='Avenger Titan')||catalog.ships[0],to=catalog.ships.find(x=>x.name===(targetName||'C1 Spirit'))||catalog.ships.at(-1);try{custom=JSON.parse(localStorage.getItem('dsa-quotes')||'[]');if(!Array.isArray(custom))custom=[];}catch{custom=[];}
$('#app').innerHTML=`<div class="container">${notice}<div class="ccu-tabs"><button class="active" data-tab="planner">升级规划器</button><button data-tab="quotes">CCU 报价查询</button><button data-tab="wb">我的 WB / CCU 报价</button></div><section id="planner" class="ccu-tab"><div class="planner-layout"><form class="panel planner-input" id="plan-form"><p class="eyebrow">01 / SET YOUR DESTINATION</p><h2>选择升级目标</h2><label>起始飞船<select id="from">${shipOptions(from.id)}</select></label><div id="from-preview"></div><label>目标飞船<select id="to">${shipOptions(to.id)}</select></label><div id="to-preview"></div><div class="field-row"><label>起始船实际已花费 / USD<input id="base-cost" type="number" min="0" max="100000" step="0.01" required value="${from.msrp}"></label><input id="tax" type="hidden" value="0"></div><label class="check"><input id="market" type="checkbox" checked> 纳入第三方 CCU 快照报价</label><p class="muted">起始船填入已支付成本；税率仅计入尚未持有的待购升级包。所有金额均为 USD。</p><button class="primary" type="submit">计算最低报价路线 →</button><p id="plan-error" role="status"></p></form><div><div class="summary-grid" id="summary">${['目标船原价','实际花费（估算）','总计节省'].map(n=>`<div class="panel"><span>${n}</span><strong>—</strong></div>`).join('')}</div><section class="panel route-panel"><div class="section-heading"><div><p class="eyebrow">02 / YOUR UPGRADE PATH</p><h2>逐级升级明细</h2></div><button id="export" disabled>导出方案</button></div><div id="route"><div class="empty">选择起点和终点，计算你的升级方案。<br><small>只连接已收录报价，不虚构可购买路径。</small></div></div></section><div class="panel subtle"><h3>计算口径</h3><p>实际花费 = 起始船实际已花费 + 已持有升级包历史成本 + 待购升级报价 + 待购税额。总计节省 = 目标船 RSI 原价 − 实际花费；负数表示高于原价。</p><p>第三方快照报价可在 CCU 报价查询中读取；未说明 WB 属性的升级商品单独标为未知。录入报价仅存于当前浏览器。最低路线仅相对于启用报价集合，不承诺实时可买。</p><p><a target="_blank" rel="noopener" href="https://support.robertsspaceindustries.com/hc/en-us/articles/115010056848-Ship-Upgrades-CCUs">RSI 升级规则 ↗</a> · <a target="_blank" rel="noopener" href="https://support.robertsspaceindustries.com/hc/en-us/articles/360043504053-What-is-a-Warbond-Pledge">WB 新资金规则 ↗</a></p></div></div></div></section><section id="quotes" class="ccu-tab" hidden><div class="panel"><div class="section-heading"><h2>CCU 升级商品查询</h2><span>第三方历史报价 / USD</span></div><div class="field-row"><label>起始型号<select id="quote-from"><option value="">全部起点</option>${shipOptions('')}</select></label><label>目标型号<select id="quote-to"><option value="">全部终点</option>${shipOptions('')}</select></label><label>搜索型号<input id="quote-q" type="search" placeholder="中文 / 英文飞船名"></label></div><div id="quote-results"></div></div></section><section id="wb" class="ccu-tab" hidden><section class="hangar-block hangar-quotes" data-no-translate><h3 class="hangar-block-title"><svg class="hangar-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/></svg><span>${isEnglish()?'My quotes':'我的报价'}</span> <small id="custom-count"></small><button type="button" class="hangar-add-toggle" data-quote-toggle aria-expanded="false" aria-controls="custom-form"><svg class="hangar-plus" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${isEnglish()?'Add a quote':'添加报价'}</button><button id="clear-quotes" type="button">${isEnglish()?'Clear':'清空'}</button></h3><form id="custom-form" class="hangar-form hangar-entry" hidden><label>起始飞船<select id="custom-from">${shipOptions(from.id)}</select></label><label>目标飞船<select id="custom-to">${shipOptions(to.id)}</select></label><div class="field-row"><label>报价类型<select id="custom-type"><option value="WB">WB · 新资金</option><option value="CCU">普通 CCU</option></select></label><label>升级包价格 / USD<input id="custom-price" type="number" step="0.01" min="0" max="100000" required></label></div><label>来源 / 备注<input id="custom-note" maxlength="200" placeholder="已持有升级包 / 活动日期"></label><button class="primary" type="submit">保存到我的报价 +</button><p id="custom-error" role="status"></p></form><div id="custom-list"></div></section></section></div>`;
const inventoryControl=installInventory(catalog,invalidate);installRSISync(catalog,inventoryControl);installSalesFilters(catalog,()=>{quotePage=1;renderQuotes();});
let browserPlanner;
function getBrowserPlanner(){
 return browserPlanner??=import('/ccu-engine/client.js').then(({createBrowserPlanner})=>createBrowserPlanner(catalog)).catch(error=>{
  browserPlanner=undefined;
  throw error;
 });
}
const officialSite=location.origin==='https://scdsa.wiki';
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));document.querySelectorAll('.ccu-tab').forEach(x=>x.hidden=x.id!==b.dataset.tab);if(b.dataset.tab==='quotes')void loadQuotes();});function preview(id){const x=catalog.ships.find(s=>s.id===$('#'+id).value);$('#'+id+'-preview').innerHTML=`<div class="ship-preview">${image(x)}<div><strong>${esc(x.zh||x.name)}</strong><span>原价 ${money(x.msrp)} · WB 未收录</span>${shipPriceChangeNotice(x.price_change)}<span class="ship-sale-tag">${esc(x.sale_metadata?.label||'发售周期待核实')}</span>${['limited','quantity_limited'].includes(x.sale_metadata?.cadence)?'<span class="ship-last-sale">上次发售：'+esc(x.sale_metadata?.last_sale_at||'暂无可靠日期记录')+'</span>':''}<a href="/entry/${x.permalink}">查看飞船档案 ↗</a></div></div>`;}
for(const id of ['from','to']){$('#'+id).onchange=()=>{preview(id);if(id==='from')$('#base-cost').value=catalog.ships.find(s=>s.id===$('#from').value).msrp;invalidate();};preview(id);}for(const id of ['base-cost','tax','market','current-sale-only'])$('#'+id).addEventListener('input',invalidate);
$('#plan-form').onsubmit=async e=>{
 e.preventDefault();
 $('#plan-error').textContent='正在计算…';
 try{
  const input={from:$('#from').value,to:$('#to').value,baseCost:Number($('#base-cost').value),tax:0,includeMarket:$('#market').checked,currentSaleOnly:$('#current-sale-only').checked,...inventoryControl.getPlanInput(),custom:custom.filter(row=>userPlannerQuotes(catalog,[row]).length>0)};
  lastPlan=officialSite?await (await getBrowserPlanner()).single(input)
   :await api('/api/ccu/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
  renderPlan(lastPlan);$('#plan-error').textContent='';
 }catch(e){invalidate();$('#plan-error').textContent=e.message;}
};
$('#export').onclick=()=>{if(!lastPlan?.found)return;const url=URL.createObjectURL(new Blob([JSON.stringify({snapshot:catalog.date,notice:'规划估算，非实时成交报价',...lastPlan},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='DSA-CCU-plan.json';a.click();URL.revokeObjectURL(url);};
$('#custom-form').onsubmit=e=>{e.preventDefault();const x={from:$('#custom-from').value,to:$('#custom-to').value,type:$('#custom-type').value,price:Number($('#custom-price').value),note:$('#custom-note').value,...readCustomSales()},a=catalog.ships.find(s=>s.id===x.from),b=catalog.ships.find(s=>s.id===x.to);if(!(b.msrp>a.msrp))return $('#custom-error').textContent='目标原价必须高于起始原价';if(x.type==='WB'&&x.price>b.msrp-a.msrp)return $('#custom-error').textContent='WB 报价不能高于标准升级差额';if(custom.length>=100)return $('#custom-error').textContent='最多保存 100 条';custom.push(x);saveCustom();renderQuotes();$('#custom-error').textContent='已保存，请返回规划器重算。';};$('#wb [data-quote-toggle]')?.addEventListener('click',event=>{const form=$('#custom-form');form.hidden=!form.hidden;event.currentTarget.setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.querySelector('select,input')?.focus();});$('#clear-quotes').onclick=()=>{custom=[];saveCustom();};$('#custom-list').onclick=e=>{const b=e.target.closest('[data-remove]');if(b){custom.splice(Number(b.dataset.remove),1);saveCustom();}};for(const id of ['quote-from','quote-to','quote-q'])$('#'+id).addEventListener('input',()=>{quotePage=1;renderQuotes();});renderCustom();installCCUSearch(catalog);
// 「保存到我的报价」on the market overview hands over a quote built from the left-container price draft.
window.addEventListener('dsa-ccu-save-quote',event=>{const {quote,done}=event.detail||{};try{if(!quote)throw Error('报价内容不完整');if(custom.length>=100)throw Error('最多保存 100 条报价');custom.push(quote);saveCustom();done?.({ok:true});}catch(error){done?.({ok:false,error:error.message});}});
// The right container loads the offer table when its small tab is first opened.
window.addEventListener('dsa-ccu-load-quotes',()=>{if(!quotesLoaded)void loadQuotes();});
const fleetModule=import('/fleet-planner-ui.js');
const selectionEvents=['dsa-ccu-pair','dsa-select-start'];
let pendingSelection;
const deferSelection=event=>{pendingSelection=event;};
for(const event of selectionEvents)window.addEventListener(event,deferSelection);
try{
 marketDesk=installCCUMarket(catalog,inventoryControl);
 const {installFleetPlanner}=await fleetModule;
 installFleetPlanner(catalog,inventoryControl,initialPlannerQuery,{
  getCustomQuotes:()=>custom,
  requestPlan:officialSite?async body=>(await getBrowserPlanner()).fleet(body):undefined
 });
}finally{
 for(const event of selectionEvents)window.removeEventListener(event,deferSelection);
}
if(pendingSelection)window.dispatchEvent(new CustomEvent(pendingSelection.type,{detail:pendingSelection.detail}));
}
function invalidate(){lastPlan=null;$('#export').disabled=true;$('#route').innerHTML='<div class="empty">配置已更新，请重新计算升级路线。</div>';$('#summary').querySelectorAll('strong').forEach(x=>x.textContent='—');}
function renderPlan(r){$('#export').disabled=!r.found;if(!r.found){$('#summary').querySelectorAll('strong').forEach(x=>x.textContent='—');$('#route').innerHTML=`<div class="empty">${esc(r.message)}</div>`;return;}$('#summary').innerHTML=`<div class="panel"><span>目标船原价 / MSRP</span><strong>${money(r.original)}</strong><small>RSI 历史原价</small></div><div class="panel"><span>实际花费 / 估算</span><strong>${money(r.total)}</strong><small>含起始船成本 · 税前价格</small></div><div class="panel highlight"><span>${r.saving>=0?'总计节省':'超出原价'}</span><strong>${money(Math.abs(r.saving))}</strong><small>${r.savingPercent.toFixed(2)}% · 相对目标原价</small></div>`;$('#route').innerHTML=`<div class="route-start"><span class="step-number">起</span><div><strong>${esc(r.steps[0].fromShip.name)}</strong><p>起始船已花费 ${money(r.baseCost)}</p></div></div>${r.steps.map((s,i)=>`<div class="route-step"><span class="step-number">${i+1}</span>${image(s.toShip)}<div>${s.owned?'<span class="badge">已持有 · 无需再次支付</span>':s.standardEstimate?'<span class="badge">标准差额估算 · 可售性未确认</span>':saleMeta(s)}<h3>${esc(s.fromShip.name)} → ${esc(s.toShip.name)}</h3><p>${esc(s.toShip.zh)} · 目标原价 ${money(s.toShip.msrp)}</p><p class="muted">${esc(s.source)} · ${esc(s.note||s.availability||'')}${s.product_path?`<br>商品标识：${esc(s.product_path)}`:''}</p></div><div class="step-price"><strong>${money(s.price)}</strong><small>${s.owned?'历史成本':s.standardEstimate?'规划估算':'待购报价'}</small><small>新增支付 ${money(s.additionalCost??s.price)}</small><small>标准差额 ${money(s.standard)}</small><small>本级${s.saving>=0?'节省':'溢价'} ${money(Math.abs(s.saving))}</small></div></div>`).join('')}<div class="cost-breakdown">${[['起始船成本',r.baseCost],['升级费用合计',r.upgradeCost],['已识别 WB 新资金（税前，未知属性未计）',r.wbCash],['已持有升级包历史成本',r.ownedCost||0],['还需支付（税前）',r.additionalCash??r.upgradeCost],['实际花费估算',r.total]].map(([n,v])=>`<div><span>${n}</span><b>${money(v)}</b></div>`).join('')}</div><p class="inline-note">${r.excludedUnknownCosts?`有 ${r.excludedUnknownCosts} 条库存缺少历史成本，已排除；`:""}${r.unknownPricingSteps?`有 ${r.unknownPricingSteps} 级 WB 属性未知，WB 新资金统计不完整。`:''}${r.includesUserQuotes?'包含用户报价；':''}标准差额用于规划衔接，不代表当前可购买；勾选仅官网已核实在售时不使用估算衔接。总成本含已投入成本，不计税款，可能高于目标原价，请同时比较直接购买。</p>`;}
function saveCustom(){try{localStorage.setItem('dsa-quotes',JSON.stringify(custom));}catch{$('#custom-error').textContent='浏览器无法保存，当前页面内仍可使用。';}renderCustom();renderQuotes();invalidate();window.dispatchEvent(new Event('dsa-ccu-quotes-changed'));}
function renderCustom(){$('#custom-count').textContent=isEnglish()?custom.length+(custom.length===1?' entry':' entries'):custom.length+' 条';$('#custom-list').innerHTML=custom.length?custom.map((x,i)=>{const a=catalog.ships.find(s=>s.id===x.from),b=catalog.ships.find(s=>s.id===x.to);return `<div class="custom-quote">${saleMeta(x)}<strong>${esc(a?.name||x.from)} → ${esc(b?.name||x.to)}</strong><p>${money(x.price)} · ${esc(x.note||'未填写备注')}</p><button data-remove="${i}" aria-label="删除报价 ${i+1}">移除</button></div>`;}).join(''):'<div class="empty">'+(isEnglish()?'No personal quotes yet.':'尚无个人报价。')+'</div>';}
function loadQuotes(){
 if(quotesLoaded||quoteRequest)return quoteRequest;
 const target=$('#quote-results');
 target.innerHTML='<p role="status">正在读取 CCU 报价…</p>';
 quoteRequest=api('/api/ccu/catalog?scope=offers').then(data=>{
  if(!Array.isArray(data.offers))throw Error('报价资料格式不正确');
  catalog.offers=data.offers;
  quotesLoaded=true;
  renderQuotes();
 }).catch(error=>{
  quotesLoaded=false;
  target.innerHTML='<p role="alert">'+esc(error.message||'报价暂不可用')+'</p><button type="button">重试报价</button>';
  target.querySelector('button').onclick=loadQuotes;
 }).finally(()=>{quoteRequest=null;});
 return quoteRequest;
}
function renderQuotes(){
 if(!quotesLoaded)return;
 quotePage=renderSalesTable(catalog,custom,quotePage,p=>{quotePage=p;renderQuotes();},(from,to,offer)=>{
  if(offer && marketDesk?.useOffer(offer))return;
  openPane('planner');
  const calculate=$('#fleet-calculate');
  if(calculate){
   window.dispatchEvent(new CustomEvent('dsa-ccu-pair',{detail:{from,to}}));
   calculate.click();
   return;
  }
  for(const [id,value] of [['from',from],['to',to]]){
   $('#'+id).value=value;
   $('#'+id).dispatchEvent(new Event('change'));
  }
  $('#plan-form').requestSubmit();
 });
}

try{if(view==='loaners'){const{renderLoaners}=await import('/loaners.js');await renderLoaners();}else if(view==='news'){const{renderNews}=await import('/news.js');await renderNews(path==='/community-news');}else if(view==='acknowledgements')await renderCreators(true);else if(view==='starmap'){const {renderStarmap}=await import('/starmap.js');await renderStarmap();}else if(view==='guides')await renderGuides();else if(view==='subscriptions'){const stylesheet=document.createElement('link');stylesheet.rel='stylesheet';stylesheet.href='/subscription.css';document.head.append(stylesheet);const {renderSubscription}=await import('/subscription.js');await renderSubscription();}else if(view==='creators')await renderCreators();else if(view==='wikelo')await renderWikelo();else if(path.startsWith('/tasks/'))await renderTaskPage(decodeURIComponent(path.slice(7)));else if(view==='home'){await home();await enhanceHome();await installCreatorsEntry();await installOperations();installHomeUpdates();installGuideEntry();if(location.hash==='#ship-fitting')document.getElementById('ship-fitting')?.scrollIntoView({block:'center',behavior:'instant'});}else if(view==='fleet'){await renderFleet();installSiteFeedback();}else if(path.startsWith('/updates/'))await renderReleases(names,path.slice(9));else if(path.startsWith('/entry/')){await entry();if(entryRecord?.card_count===undefined&&!entryRecord?.wikelo_variant){await augmentItem(path.slice(7));if(!entryRecord?.pyam_variant)await augmentEquipment(path.slice(7));await augmentCosmetics(path.slice(7));await augmentCommunity('entry',path.slice(7));if(entryRecord?.rsi_msrp===undefined&&!entryRecord?.body)await installAcquisition(path.slice(7),document.querySelector('.wiki-layout article'));finalizeEntry(entryRecord);}}else if(view==='industry')await renderIndustry();else if(view==='sandbox'){const {renderSandbox}=await import('/sandbox.js');await renderSandbox();}else if(view==='ccu')await ccu();else await library();}catch(e){$('#app').innerHTML=`<div class="container empty"><h1>暂时无法读取资料</h1><p>${esc(e.message)}</p><a class="button primary" href="/">返回首页</a></div>`;}

if(view==='library'||view==='industry'||path.startsWith('/updates/')){
 const query=new URLSearchParams(location.search);
 const hasDetail=path.startsWith('/updates/');
 const rawBuild=hasDetail?document.querySelector('.release-build')?.textContent.trim():null;
 const ptu=rawBuild?.match(/^PTU · (\d+)$/);
 const version=path.match(/^\/updates\/alpha-(\d+)-(\d+)(?:-(\d+))?-ptu-/);
 const build=ptu&&version?`${version[1]}.${version[2]}.${version[3]||'0'}-PTU.${ptu[1]}`:rawBuild;
 const directory=hasDetail||['changes','versions'].includes(query.get('kind'))?'versions':
  view==='industry'?(path==='/industry'&&(!query.get('kind')||query.get('kind')==='recipe')?'blueprints':null):query.get('kind')==='rewards'?'missions':
  path==='/library'&&['ships','items'].includes(kind)?kind:null;
 if(directory&&(!hasDetail||build)){const {installGameContent}=await import('/game-content.js');await installGameContent(directory,document.querySelector('#app .container,#app .fusion-page'),{build});}
}
installChineseUI();

installOfflineUI();

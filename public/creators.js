import {rankedSearch} from './search-model.js';
const sourceLanguage=value=>/[\u3400-\u9fff]/.test(value)?' lang="zh-CN"':'';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function filterCreators(creators,{group='',query=''}={}){return rankedSearch(creators.filter(c=>!group||c.group===group).map(c=>({...c,summary:[c.position,c.description,...c.tags].join(' ')})),query);}
export function verifiedVideoOwner(video,mid){
 if(!video||!/^\d+$/.test(String(mid))||!/^BV\w{10}$/.test(video.bvid||'')||
    video.owner_verified!==true||String(video.owner_uid)!==String(mid)||!Number.isFinite(Date.parse(video.owner_checked_at)))return false;
 const detail=`https://www.bilibili.com/video/${video.bvid}/`;
 return video.owner_evidence===`https://api.bilibili.com/x/web-interface/view?bvid=${video.bvid}`||
  ([detail,`https://www.bilibili.com/zh-Hans/video/${video.bvid}/`].includes(video.owner_evidence)&&
   video.url===detail&&video.owner_profile===`https://space.bilibili.com/${mid}`);
}
export function creatorVideoList(account,order='latest'){return (account?.[order]||[]).filter((video,i,all)=>verifiedVideoOwner(video,account.mid)&&all.findIndex(v=>v.bvid===video.bvid)===i).slice(0,5);}
export function videoBlock(c,account,order,english=false){
 const t=(zh,en)=>english?en:zh;
 const videos=creatorVideoList(account,order);
 const metadata=[account?.collection_scope&&(!english?account.collection_scope:'Verified collection'),account?.checked_at&&t('原列表采集于 ','List checked on ')+account.checked_at.slice(0,10),account?.owner_checked_at&&t('归属核验 ','Ownership verified on ')+account.owner_checked_at.slice(0,10)].filter(Boolean);
 const formatter=new Intl.NumberFormat(english?'en-US':'zh-CN',{notation:'compact'});
 return `<section class="creator-videos"><div class="creator-videos-heading"><span>${t('星际公民 / 42中队 · 相关投稿','Star Citizen and Squadron 42 posts')}</span><nav aria-label="${e(c.name)} ${t('视频排序','video sorting')}"><button type="button" data-mid="${c.mid}" data-video-order="popular" aria-pressed="${order==='popular'}" class="${order==='popular'?'active':''}">${t('最多播放','Most viewed')}</button><button type="button" data-mid="${c.mid}" data-video-order="latest" aria-pressed="${order==='latest'}" class="${order==='latest'?'active':''}">${t('最新发布','Newest')}</button></nav><small>${e(metadata.join(' · '))}</small></div><div class="creator-video-grid">${videos.length?videos.map(v=>`<a class="creator-video" href="${e(v.url)}" target="_blank" rel="noopener noreferrer"><span class="creator-video-cover"><img src="${e(v.cover)}" alt="" loading="lazy" decoding="async" width="320" height="180"><span class="creator-video-overlay"><span>▷ ${e(english&&Number.isFinite(v.plays)?formatter.format(v.plays):v.play_label||'—')}</span>${v.duration?'<span>'+e(v.duration)+'</span>':''}</span></span><strong data-no-translate${sourceLanguage(v.title)}>${e(v.title)}</strong><small>${e(v.published_label||t('主页记录','From Bilibili'))}</small></a>`).join(''):`<p class="creator-video-empty">${t('公开列表暂未返回可核对视频，请前往 B 站主页查看。','No verified videos are available. See the creator’s Bilibili profile.')}</p>`}</div>${videos.length>0&&videos.length<5?`<p class="creator-video-empty">${t('收录相关投稿 '+videos.length+' 条。',videos.length+(videos.length===1?' post listed.':' posts listed.'))}</p>`:''}</section>`;
}
const englishProfiles={
 "442942": [
  "PTU reports and patch news",
  "Covers test builds, patch changes, and development news, alongside guides and longer translations.",
  "Patch News",
  "PTU",
  "Gameplay Guides"
 ],
 "15222528": [
  "Getting started and gameplay guides",
  "Covers basic controls, flight, and common activities for new players learning the game.",
  "Getting Started",
  "Basic Controls",
  "Gameplay Guides"
 ],
 "27976358": [
  "Star Citizen weekly roundup and development analysis",
  "Covers the creator’s weekly roundup, development news, and patch changes.",
  "Weekly Roundup",
  "Development News",
  "Patch Analysis"
 ],
 "57234212": [
  "In-game photography and filmmaking",
  "Explores the verse through photography and guides to composition and in-game cinematography.",
  "In-Game Photography",
  "Filmmaking Guides",
  "Scenery"
 ],
 "340911986": [
  "Ship guides and impressions",
  "Introduces ship features, interior layouts, and how each model feels to fly or use.",
  "Ship Guides",
  "Interior Tours",
  "First Impressions"
 ],
 "356352781": [
  "Lore and background stories",
  "Explores the characters, history, and setting of Star Citizen.",
  "Lore",
  "History",
  "Stories"
 ],
 "3461580127734560": [
  "Patch and community news",
  "Covers patch news, roadmap changes, community updates, and illustrated gameplay guides.",
  "Patch News",
  "Roadmap",
  "Community News"
 ],
 "3707023877212604": [
  "Official CIG releases and Squadron 42",
  "CIG’s official Bilibili videos and project updates.",
  "Official Posts",
  "Squadron 42",
  "Star Citizen"
 ]
};
const englishLinks={'B 站主页':'Bilibili profile','B站主页':'Bilibili profile','B 站直播间':'Bilibili livestream','图文作品集':'Portfolio','影记摄影网站':'Photography site','RSI 官网':'RSI website'};
function creatorContent(c,english){
 const localized=english?englishProfiles[c.mid]:null;
 return localized?{position:localized[0],description:localized[1],tags:localized.slice(2)}:c;
}
function card(c,account,order,english){
 const t=(zh,en)=>english?en:zh;
 const content=creatorContent(c,english);
 return `<article class="creator-card" data-creator="${c.mid}"><div class="creator-introduction"><div class="creator-card-heading"><a href="${e(c.home)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img src="${c.avatar}" alt="" width="80" height="80" loading="lazy" decoding="async"></a><div><p class="creator-position">${e(content.position)}</p><h3 data-no-translate${sourceLanguage(c.name)}><a href="${e(c.home)}" target="_blank" rel="noopener noreferrer">${e(c.name)} ↗</a></h3><span class="creator-platform">${c.official?t('CIG 官方认证','Official CIG account'):t('Bilibili · 玩家创作者','Bilibili · Community creator')}</span></div></div><div class="creator-profile-copy"><p class="creator-description">${e(content.description)}</p><div class="creator-tags">${content.tags.map(tag=>'<span>'+e(tag)+'</span>').join('')}</div></div><div class="creator-platform-links">${c.links.map(link=>'<a href="'+e(link.url)+'" target="_blank" rel="noopener noreferrer">'+e(englishLinks[link.label]&&english?englishLinks[link.label]:link.label)+' ↗</a>').join('')}</div></div>${(c.authorized_updates||c.official_video_display)?videoBlock(c,account,order,english):''}</article>`;
}
export async function installCreatorsEntry(){
 const anchor=document.querySelector('.atlas-ships');
 if(!anchor)return;
 const english=document.documentElement.lang==='en',t=(zh,en)=>english?en:zh;
 const section=document.createElement('a');
 section.className='creators-home-entry';
 section.href='/creators';
 section.dataset.noTranslate='';
 section.innerHTML=`<span class="creators-entry-icon" aria-hidden="true">✦</span><div><p class="eyebrow">${t('B 站创作者导航 / 星河灯塔','BILIBILI CREATOR DIRECTORY')}</p><h2>${t('星河浩瀚，循光而行。','Find your guides to the verse.')}</h2><p>${t('从版本消息到第一次起飞，找到适合自己的那一束光。','Discover creators covering patch news, new-player guides, and more.')}</p></div><span>${t('寻找你的灯塔 ↗','Browse creators →')}</span>`;
 anchor.after(section);
}

export async function renderCreators(creditsOnly=false){
 const english=document.documentElement.lang==='en',t=(zh,en)=>english?en:zh;
 const response=await fetch('/creators/catalog.json');if(!response.ok)throw Error(t('创作者资料暂不可用','The creator directory is temporarily unavailable.'));const catalog=await response.json(),videoResponse=await fetch('/creators/videos.json'),videoCatalog=videoResponse.ok?await videoResponse.json():{accounts:{}},app=document.querySelector('#app'),params=new URLSearchParams(location.search);
 const defaultOrder=params.get('order')==='popular'?'popular':'latest',videoOrders=new Map();
 let group='',query=(params.get('q')||'').slice(0,100);
 app.dataset.noTranslate='';
 document.title=t('星河灯塔 · B站创作者导航 · DSA 档案馆','Creator Directory · DSA Encyclopedia');
 app.innerHTML=`<section class="creators-hero"><div class="creators-hero-image"><img src="${catalog.hero.image}" alt="${t("影记作品 Star_Citizen_00300：逆光高塔剪影","Star_Citizen_00300 by Lapernum, a tower silhouetted against the light")}" width="1080" height="1920" decoding="async" fetchpriority="high"></div><div class="creators-hero-copy"><p class="eyebrow">${t("BILIBILI / 星际公民创作者导航","BILIBILI / STAR CITIZEN CREATORS")}</p><h1>${t("星河浩瀚，","The verse is vast.")}<br><span>${t("循光而行。","Find your bearings.")}</span></h1><p class="creators-hero-verse">${t("愿每一位初来者，都能找到照亮航程的灯塔。","Find creators who can help you get started in the verse.")}</p><p class="creators-hero-description">${t("本页面仅收录国内 Bilibili 平台相关社区内容。","This directory covers the Star Citizen community on Bilibili.")}${english?'':'<br>暂无收录其它平台内容的计划。'}</p><div class="actions"><a class="button primary" href="#creator-directory">${t("寻找你的方向 ↓","Browse creators ↓")}</a></div></div><a class="creators-hero-credit" href="${catalog.hero.url}" target="_blank" rel="noopener noreferrer">${t("背景摄影 · Bilibili 拉邦那Lapernum / 欣赏原作 ↗","Background photography by Lapernum · View original ↗")}</a></section><div class="container creators-directory" id="creator-directory"><div class="creators-directory-intro"><div><p class="eyebrow">${t("每一束光，都有自己的方向","CREATOR DIRECTORY")}</p><h2>${t("你想先了解什么？","What would you like to explore?")}</h2></div><p>${t("按内容定位寻找创作者，直接前往他们的平台主页。","Find creators by topic and visit their Bilibili profiles.")}</p></div><aside class="creator-independence" role="note"><strong>${t("社区内容导航 · 独立于舰队事务","Community directory · Independent of the DSA fleet")}</strong><p>${t("星河灯塔仅整理国内 B 站公开的星际公民资讯与创作，方便玩家查找社区内容。收录账号、视频或素材不表示创作者为 DSA 舰队代言、推荐或背书；创作者不因被收录而与舰队产生隶属、合作或招募关系。舰队活动、公会事务和招募由舰队独立负责，与本页创作者及其视频无关。","The directory helps players find public Star Citizen posts on Bilibili. Listing an account, video, or image does not imply endorsement, membership, partnership, or recruitment. The DSA fleet manages its own activities and recruitment independently of the creators listed here.")}</p></aside><form class="creators-search"><label for="creator-search">${t("搜索创作者或内容方向","Search by creator or topic")}</label><div><input id="creator-search" type="search" maxlength="100" value="${e(query)}" placeholder="${t("例如：Anicat、版本、入门、摄影","Example: Anicat, patches, beginners, photography")}" autocomplete="off"><button type="reset">${t("重置","Reset")}</button></div></form><p class="creator-video-guide">${t("每位创作者最多展示 5 条相关投稿，可分别按最多播放或最新发布浏览。","Each creator has up to five posts. Sort by most viewed or newest.")}</p><p class="creators-results" aria-live="polite"></p><div class="creators-groups"></div><div class="creators-editor-note"><h2>${t("循光，也保留自己的航向。","Find a perspective that suits you.")}</h2><p>${t("不同创作者提供不同的视角。结合游戏版本与自己的玩法，找到适合你的内容与节奏。","Creators cover different play styles and game versions.")}</p><p class="muted">${t("定位由本站按公开内容整理；头像与名称来自各平台公开主页。主页资料核对于 ","DSA categorized the creators from their public posts. Names and avatars are from their public profiles, checked on ")}${e(catalog.checked_date)}。</p><details><summary>${t("收录与资料来源","Directory sources")}</summary><div>${catalog.creators.map(c=>`<p><a href="${e(c.home)}" target="_blank" rel="noopener noreferrer">${e(c.name)}${t(" · B 站主页 ↗"," · Bilibili profile ↗")}</a>${c.evidence_url?` · <a href="${e(c.evidence_url)}" target="_blank" rel="noopener noreferrer">${t("内容依据 ↗","Source post ↗")}</a>`:''}</p>`).join('')}</div></details><section class="creators-credits" aria-labelledby="creator-thanks"><p class="eyebrow">ACKNOWLEDGEMENTS / SOURCES</p><h2 id="creator-thanks">${t("致敬每一束照亮星河的光","Acknowledgements and Sources")}</h2><p class="creator-independence">${t("星河灯塔仅整理国内 B 站公开的星际公民资讯与创作，方便玩家查找社区内容。收录账号、视频或素材不表示创作者为 DSA 舰队代言、推荐或背书；创作者不因被收录而与舰队产生隶属、合作或招募关系。舰队活动、公会事务和招募由舰队独立负责，与本页创作者及其视频无关。","The directory helps players find public Star Citizen posts on Bilibili. Listing an account, video, or image does not imply endorsement, membership, partnership, or recruitment. The DSA fleet manages its own activities and recruitment independently of the creators listed here.")}</p><p>${t("感谢持续分享消息、经验、影像与故事的创作者，也感谢维护开放资料和社区工具的贡献者。","Thank you to the creators who share news, guides, images, and stories, and to the contributors who maintain open data and community tools.")}</p><div class="creators-credit-grid"><div><h3>${t("致敬鸣谢","With thanks")}</h3><p><a href="https://scm.flowcld.com/" target="_blank" rel="noopener noreferrer">${t("SCM 团队","SCM Team")}</a> · ${catalog.creators.map(c=>'<a data-no-translate href="'+e(c.home)+'" target="_blank" rel="noopener noreferrer">'+e(c.name)+'</a>').join(' · ')}</p></div></div><section class="creators-source-register"><h3>${t("全部资料来源与使用范围","Sources and Usage")}</h3><p>${t("本页头像、账号名称、视频标题、封面、发布时间和播放量来自各创作者的 Bilibili 公开主页与视频页面；每条视频卡片可回到对应原作。播放量和投稿记录为采集时快照。","Names, avatars, titles, thumbnails, publication dates, and view counts come from public profiles and videos on Bilibili. Each video links to the original. View counts and post lists reflect the last check.")}</p><ul><li>${t("官方设定、商品与版本消息：","Official lore, store items, and patch news: ")}<a href="https://robertsspaceindustries.com/" target="_blank" rel="noopener noreferrer">RSI / Cloud Imperium Games</a>、<a href="https://starcitizen.com/" target="_blank" rel="noopener noreferrer">Star Citizen</a>。</li><li>${t("游戏条目与制造数据：","Game entries and crafting data: ")}<a href="https://starcitizen.tools/" target="_blank" rel="noopener noreferrer">Star Citizen Wiki</a>、<a href="https://api.star-citizen.wiki/" target="_blank" rel="noopener noreferrer">Star Citizen Wiki API</a>。</li><li>${t("社区消息、攻略与数据工具：保留各条资料的作者、来源和采集日期，详见下方完整来源目录。","Community posts, guides, and data tools retain their authors, sources, and collection dates. See the source list below.")}</li></ul><p><a href="/library?kind=quality">${t("全站数据来源与更新记录 →","Site data sources and update history →")}</a></p><div class="creators-source-list"><p><strong>${t('KITSUNE 泛星际报','Kitsune Interstellar')}</strong> · https://www.kitsuneint.com/<br><small>${t("中文攻略、百科图集、工程与制造导引 · 核对日期 2026-10-23","Chinese guides, reference images, and engineering and crafting guides · Checked 2026-10-23")}</small></p><p><strong>SCMINER</strong> · https://scminer.rocks/<br><small>${t("矿物回波、矿头参考数据 · 核对日期 2026-10-23","Mineral signatures and mining head reference data · Checked 2026-10-23")}</small></p><p><strong>Erkul DPS Calculator</strong> · https://www.erkul.games/<br><small>${t("配装和组件交叉核对 · 核对日期 2026-10-23","Loadout and component cross-checks · Checked 2026-10-23")}</small></p><p><strong>SPViewer</strong> · https://www.spviewer.eu/<br><small>${t("飞船性能比较 · 核对日期 2026-10-23","Ship performance comparisons · Checked 2026-10-23")}</small></p><p><strong>Star Citizen Wiki</strong> · https://starcitizen.tools/<br><small>${t("玩法、矿物与任务百科 · 核对日期 2026-10-23","Gameplay, minerals, and mission reference · Checked 2026-10-23")}</small></p><p><strong>UEX</strong> · https://uexcorp.space/<br><small>${t("物品价格与矿物分布 · 核对日期 2026-10-23","Item prices and mineral distribution · Checked 2026-10-23")}</small></p><p><strong>${t("SCM 社区工具","SCM Community Tools")}</strong> · https://scm.flowcld.com/<br><small>${t("中文蓝图、品质与制造工具 · 核对日期 2026-10-23","Chinese-language blueprint, material quality, and crafting tools · Checked 2026-10-23")}</small></p><p><strong>ExecTimer</strong> · https://exectimer.com/<br><small>${t("行政机库社区计时 · 核对日期 2026-10-23","Community Executive Hangar timer · Checked 2026-10-23")}</small></p><p><strong>${t('CCU Game / CitizensHub / 玩乐社 WB 查询','CCU Game / CitizensHub / 玩乐社 WB Tracker')}</strong>${t(" · CCU 库存同步与规划交互参考。"," · CCU inventory sync and planner reference.")}</p><p><strong>RSI Status / ARK Starmap</strong>${t(" · 服务状态、星图与官方新闻入口。"," · Service status, starmap, and official news.")}</p><p><strong>${t("Lapernum 摄影网站","Lapernum Photography")}</strong>${t(" · 页面背景与摄影素材；授权范围见上方说明。"," · Page backgrounds and photography, used according to the permissions stated above.")}</p></div></section><aside class="creator-disclaimer-final creator-rights-unified" role="note"><h3>${t('致敬鸣谢、授权与创作者独立声明','Credits, Permissions, and Creator Independence')}</h3><p class="creator-unified-roster"><a data-no-translate href="https://scm.flowcld.com/" target="_blank" rel="noopener noreferrer">${t("SCM 团队","SCM Team")}</a> · <a data-no-translate href="https://space.bilibili.com/27976358" target="_blank" rel="noopener noreferrer">Anicat</a> · <a data-no-translate href="https://space.bilibili.com/3461580127734560" target="_blank" rel="noopener noreferrer">Kitsune泛星际报</a> · <a data-no-translate href="https://space.bilibili.com/57234212" target="_blank" rel="noopener noreferrer">拉邦那Lapernum</a> · <a data-no-translate href="https://space.bilibili.com/15222528" target="_blank" rel="noopener noreferrer">星际公民熊猫羽</a> · <a data-no-translate href="https://space.bilibili.com/340911986" target="_blank" rel="noopener noreferrer">UniKhan-嘻游-星际公民</a> · <a data-no-translate href="https://space.bilibili.com/3707023877212604" target="_blank" rel="noopener noreferrer">CIG云帝国游戏</a> · <a data-no-translate href="https://space.bilibili.com/356352781" target="_blank" rel="noopener noreferrer">星际公民神奈川</a> · <a data-no-translate href="https://space.bilibili.com/442942" target="_blank" rel="noopener noreferrer">卡扎克斯</a></p><p>${t("鸣谢名单与授权名单分别记录：SCM 为数据工具来源，CIG 为官方公开内容来源，不据此宣称获得额外授权。","SCM is credited for its data tools. CIG is credited for its public official content. These credits carry no additional permissions.")}</p><p>${t("本站已获得 Anicat、Kitsune泛星际报、拉邦那Lapernum、UniKhan、星际公民神奈川、卡扎克斯、星际公民熊猫羽授权。社区投稿更新限定于这七位创作者，另展示 CIG 官方公开投稿；摄影素材按拉邦那Lapernum 的授权范围使用。","Updates feature posts from the seven creators who gave permission, listed above, and public official posts from CIG. DSA uses Lapernum’s photography within the permissions granted.")}</p><p>${t("授权情况依据网站维护者于 2026-10-25 的确认记录。作品著作权归原作者所有；未在名单中的账号不采集或展示视频。","The site maintainer confirmed permissions on 2026-10-25. Each work remains the property of its copyright holder. Only the accounts covered above are eligible for video listings.")}</p><a href="https://lapernum.site/" target="_blank" rel="noopener noreferrer">${t("摄影原作与来源 ↗","Photography and Original Sources ↗")}</a><div class="creator-rights-divider"></div><h4>${t("创作者独立声明","Creator Independence")}</h4><p>${t("本页仅作社区内容导航。收录不代表任何创作者为 DSA 舰队代言、推荐或背书。","This directory helps visitors discover community content. Creators do not endorse the DSA fleet by appearing here.")}</p><p>${t("拉邦那Lapernum 及其他收录创作者与 DSA 舰队无隶属或合作背书关系。舰队活动、公会事务与招募由 DSA 独立负责，与各位创作者及其视频无关。","Lapernum and the other listed creators are independent of the DSA fleet. DSA manages its own fleet activities, guild affairs, and recruitment.")}</p><small>${t("其他作品的著作权归各自权利人所有。","Copyright for other works remains with their respective holders.")}</small></aside></section></div></div>`;
 const input=app.querySelector('#creator-search'),form=app.querySelector('form'),groups=app.querySelector('.creators-groups');
 function render(){const all=english?catalog.creators.map(c=>({...c,...creatorContent(c,true),aliases:[...(c.aliases||[]),c.position,c.description,...c.tags]})):catalog.creators;const selected=filterCreators(all,{group,query});groups.innerHTML='<div class="creator-cards">'+(selected.length?selected.map(c=>card(c,videoCatalog.accounts[c.mid],videoOrders.get(c.mid)||defaultOrder,english)).join(''):`<div class="empty"><h2>${t('还没有找到这一束光','No matching creators')}</h2><p>${t('试试其他关键词，或重置筛选浏览全部创作者。','Try a different search or reset the filter.')}</p></div>` )+'</div>';app.querySelector('.creators-results').textContent=t(`${selected.length} 位创作者`,`${selected.length} ${selected.length===1?'creator':'creators'}`);app.querySelectorAll('[data-group]').forEach(button=>{const active=button.dataset.group===group;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});const q=new URLSearchParams();if(defaultOrder==='popular')q.set('order','popular');if(group)q.set('group',group);if(query)q.set('q',query);history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash);}
 groups.onclick=event=>{const b=event.target.closest('[data-video-order]');if(!b)return;const c=catalog.creators.find(c=>c.mid===b.dataset.mid);if(!c)return;videoOrders.set(c.mid,b.dataset.videoOrder);const section=b.closest('.creator-videos');section.outerHTML=videoBlock(c,videoCatalog.accounts[c.mid],b.dataset.videoOrder,english);};
 form.onsubmit=event=>event.preventDefault();form.onreset=event=>{event.preventDefault();group='';query='';input.value='';render();};input.oninput=()=>{query=input.value;render();};render();
 const credits=app.querySelector('.creators-credits'),sources=credits.querySelector('.creators-source-register');
 const verse=`<div class="community-verse"><h2>${t('星海本无归途，','The verse offers no way home')}<br>${t('是每一次相遇，让远方有了坐标。','until we meet someone who gives it a place.')}</h2></div>`;
 if(creditsOnly){app.innerHTML=`<div class="container acknowledgement-page"><a href="/creators">${t('← 星河灯塔','← Creator Directory')}</a>${credits.outerHTML}</div>`;const section=app.querySelector('.creators-credits'),register=section.querySelector('.creators-source-register');section.insertAdjacentHTML('beforeend',verse);section.querySelector('.community-verse').insertAdjacentHTML('beforeend',`<a class="verse-photo-credit" href="https://lapernum.site/?targetId=130" target="_blank" rel="noopener noreferrer">${t('摄影 · Bilibili 拉邦那Lapernum ↗','Photograph by Lapernum · View original ↗')}</a>`);section.append(register);section.insertAdjacentHTML('beforeend',`<p class="acknowledgement-colophon">${t('资料由 DSA 全体成员共同搜集与整理。','DSA members collect and maintain the material on this site.')}<br>${t('感谢每一位舰队伙伴的耐心付出，也感谢各位社区创作者持续分享知识、经验与灵感。','Thank you to the fleet members and community creators who share their time, knowledge, and work.')}</p><p class="acknowledgement-contact">${t('本站收录内容仍可能存在空缺，欢迎各位补充资料、指出疏漏。','Suggestions and corrections are welcome.')}<br>${t('请通过邮箱','Email us at')} <a href="mailto:Youngx2x2@163.com" data-no-translate>Youngx2x2@163.com</a>${t(' 与我们联系。','.')}</p>`);document.title=t('致敬鸣谢与资料来源 · DSA 档案馆','Acknowledgements and Sources · DSA Encyclopedia');}
 else{credits.outerHTML=`<section class="creator-credit-entry"><a class="creator-credit-link" href="/acknowledgements">${t('致敬鸣谢 · 授权与资料来源 →','Credits, permissions, and sources →')}</a></section>`;}

}

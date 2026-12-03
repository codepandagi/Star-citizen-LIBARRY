const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={
 released:['正式发布','Live release'],committed:['官方承诺 · 未发布','Committed · Unreleased'],
 tentative:['暂定计划 · 未发布','Tentative · Unreleased'],archived:['路线图存档','Roadmap archive'],
};
const libraryTabs={
 ships:'Ships & Vehicles',items:'Equipment & Items',cosmetics:'Paints & Skins',worlds:'Universe Notes',
 changes:'Version Roadmap',versions:'Version Index',community:'Community Resources',
 rewards:'Mission Rewards',quality:'Data & Sources',
};
const isFuture=x=>x.state==='committed'||x.state==='tentative';
const english=()=>document.documentElement.lang==='en';
async function get(url){const r=await fetch(url);const d=await r.json();if(!r.ok)throw Error(d.error);return d;}
const source=(url,title)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`;

const wikiStatus = {
 not_checked:['等待首次核对。','The first check is pending.'],
 current:['Wiki 资料与本站当前 LIVE 构建一致，暂未发现更新的 LIVE 构建。','Wiki data matches the site’s current LIVE build. No newer LIVE build was found.'],
 candidate:['发现待 RSI 确认的 LIVE 构建。','LIVE builds are awaiting RSI confirmation.'],
 updated:['已取得固定构建的资料差异。','Data changes are available for the pinned builds.'],
 stale:['本次核对未完成，显示最近可用的记录。','The latest check did not finish. Showing the last available data.'],
 not_available:['此版本暂无可核对的资料差异。','Data changes are unavailable for this release.'],
 sample:['以下为受控验收示例，用于查看构建比较和词条跳转。','This controlled sample demonstrates build comparisons and entry links.'],
};
const wikiGroups = {added:['新增','Added'],changed:['变更','Changed'],pending:['待核','Pending review']};
const wikiKinds = {vehicle:['飞船与载具','Vehicles'],item:['装备与物品','Items'],mission:['任务','Missions'],blueprint:['蓝图','Blueprints']};
const wikiPending = {
 identity_changed:['同名条目的 UUID 有变动，待核对身份。','The UUID of a same-named entry changed. Identity review is pending.'],
 entity_missing:['目标构建的清单缺少此条目，待核对。','This entry is missing from the target build list and awaits review.'],
 field_missing:['目标构建未返回部分原有字段，待核对。','Some fields are missing from the target build and await review.'],
};
const wikiFields = {
 name:['名称','Name'],type:['类别','Type'],sub_type:['子类','Subtype'],size:['尺寸等级','Size class'],
 classification:['分类','Classification'],grade:['等级','Grade'],manufacturer:['制造商','Manufacturer'],
 length:['长度','Length'],width:['宽度','Width'],beam:['宽度','Width'],height:['高度','Height'],
 dimensions:['尺寸','Dimensions'],dimension:['尺寸','Dimensions'],mass:['质量','Mass'],mass_hull:['船体质量','Hull mass'],health:['耐久值','Health'],
 cargo:['货舱容量','Cargo capacity'],cargo_capacity:['货舱容量','Cargo capacity'],cargo_grid:['货格','Cargo grid'],
 cargo_grids:['货格','Cargo grids'],crew:['船员','Crew'],min_crew:['最少船员','Minimum crew'],max_crew:['最多船员','Maximum crew'],
 ports:['挂点','Ports'],components:['组件','Components'],hardpoints:['挂点','Hardpoints'],speed:['速度','Speed'],
 scm_speed:['SCM 速度','SCM speed'],max_speed:['最高速度','Maximum speed'],damage:['伤害','Damage'],
 hitpoints:['耐久值','Hit points'],shield_hp:['护盾生命值','Shield HP'],volume:['体积','Volume'],
 power:['能源','Power'],cooling:['散热','Cooling'],armor:['装甲','Armor'],weapon:['武器','Weapon'],
 specification:['规格','Specification'],specifications:['规格','Specifications'],capacity:['容量','Capacity'],
 inventory_containers:['储物空间','Inventory containers'],mission_giver:['任务发布者','Mission giver'],
 star_systems:['关联星系','Star systems'],reward_min:['最低报酬','Minimum reward'],reward_max:['最高报酬','Maximum reward'],
 reward_currency:['报酬币种','Reward currency'],reputation_gained:['获得声望','Reputation gained'],
 has_blueprints:['包含蓝图','Has blueprints'],has_prerequisites:['设有前置条件','Has prerequisites'],released:['资料发布标记','Source release flag'],
 prerequisites:['前置条件','Prerequisites'],reputation:['声望','Reputation'],rewards:['奖励','Rewards'],
 rewards_groups:['奖励组','Reward groups'],reward_groups:['奖励组','Reward groups'],
 output:['产出','Output'],ingredients:['所需材料','Ingredients'],materials:['材料','Materials'],
 output_item_uuid:['产出物品 UUID','Output item UUID'],craft_time_seconds:['制造耗时（秒）','Craft time (seconds)'],
 is_available_by_default:['默认可用','Available by default'],unlocking_missions_count:['解锁任务数量','Unlocking mission count'],
 crafting_time:['制造耗时','Crafting time'],duration:['耗时','Duration'],quantity:['数量','Quantity'],
};
const wikiLabel = (labels,key,en) => labels[key]?.[en?1:0];
const wikiPageSize = 12;

function wikiValue(value,en) {
 if (value == null) return en ? 'No data' : '无数据';
 if (typeof value === 'boolean') return value ? (en?'Yes':'是') : (en?'No':'否');
 if (Array.isArray(value)) return value.length ? value.map(item=>wikiValue(item,en)).join(en?', ':'、') : '[]';
 if (typeof value === 'object') return Object.entries(value)
  .map(([key,item])=>`${wikiLabel(wikiFields,key,en)||key} ${wikiValue(item,en)}`).join(en?', ':'、') || '{}';
 return String(value);
}

function wikiFieldLabel(key,en) {
 return String(key??'').split('.').map(part=>wikiLabel(wikiFields,part,en)||part).join(' / ');
}

function wikiEvidence(url) {
 try {
  const parsed = new URL(url);
  return ['https://api.star-citizen.wiki','https://starcitizen.tools'].includes(parsed.origin) &&
   !parsed.username && !parsed.password ? parsed.href : '';
 } catch {return '';}
}

function wikiChangeRow(row,en,sample) {
 const original = row.name || row.id;
 const exampleName = sample && en ? {'示例任务':'Sample mission','示例装备':'Sample equipment'}[original] : null;
 const name = en ? (exampleName || original) : row.nameZh || original;
 const category = wikiLabel(wikiKinds,row.kind,en) || (en?'Entry':'词条');
 const link = /^\/(?:entry|tasks|industry\/recipe)\/[a-z0-9][a-z0-9_%.-]*$/i.test(row.entryUrl??'') ? row.entryUrl : '';
 const evidence = sample ? '' : wikiEvidence(row.url);
 const changes = Array.isArray(row.changes) ? row.changes : [];
 return `<article class="release-wiki-entry">
  <div class="release-wiki-entry-heading"><div>
   <small>${esc(category)}</small>
   <h4>${link?`<a href="${esc(link)}">${esc(name)} ↗</a>`:esc(name)}</h4>
   ${!en&&name!==original?`<small lang="en">${esc(original)}</small>`:''}
   ${row.id&&(!link||row.status==='pending')?`<small class="release-wiki-uuid"><code>${esc(row.id)}</code></small>`:''}
  </div>${evidence?`<a href="${esc(evidence)}" target="_blank" rel="noopener noreferrer">${en?'Source data ↗':'原始数据 ↗'}</a>`:''}</div>
  ${row.status==='pending'&&wikiLabel(wikiPending,row.reason,en)?`<p class="release-wiki-pending">${wikiLabel(wikiPending,row.reason,en)}</p>`:''}
  ${changes.length?`<table class="release-wiki-fields"><thead><tr>
   <th scope="col">${en?'Field':'字段'}</th><th scope="col">${en?'Previous value':'原值'}</th><th scope="col">${en?'Target value':'新值'}</th>
  </tr></thead><tbody>${changes.map(change=>`<tr><th scope="row">${esc(wikiFieldLabel(change.key,en))}</th>
   <td>${esc(wikiValue(change.before,en))}</td><td>${esc(wikiValue(change.after,en))}</td></tr>`).join('')}</tbody></table>`:''}
 </article>`;
}

function wikiTime(value,en) {
 if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) return '';
 const formatted = new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{
  timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',
 }).format(new Date(value));
 return `<time datetime="${esc(value)}">${esc(formatted)}</time>`;
}

async function showWikiVersionDiff(section,release,detail) {
 if (!section || !release?.build) return;
 const en = english();
 const isLocal = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
 const useSample = detail && isLocal && new URLSearchParams(location.search).get('wiki') === 'sample';
 const query = new URLSearchParams({version:release.build});
 if (useSample) query.set('sample','1');
 const target = section.querySelector('[data-wiki-content]');
 try {
  const data = await get('/api/wiki/version-diff?' + query);
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const groups = Object.entries(wikiGroups).map(([key,labels])=>({
   key,label:labels[en?1:0],rows:rows.filter(row=>row.status===key),
  })).filter(group=>group.rows.length);
  const checked = wikiTime(data.checkedAt,en);
  const successful = wikiTime(data.successfulAt,en);
  const candidates = data.status==='not_available'||!Array.isArray(data.candidates)
   ? [] : data.candidates.filter(candidate=>candidate?.build);
  const status = wikiLabel(wikiStatus,data.status,en) || wikiLabel(wikiStatus,'not_available',en);
  const upstream = data.wikiChangelog;
  const baseline = data.fromBuild || upstream?.fromBuild;
  const baselineLabel = data.fromBuild ? (en?'Baseline build':'基准构建') : (en?'Wiki comparison baseline':'Wiki 比较基准');
  const upstreamUrl = upstream?.unavailable ? '' : wikiEvidence(upstream?.url);
  const builds = detail && data.toBuild
   ? `<dl class="release-wiki-builds">
     ${baseline?`<div><dt>${baselineLabel}</dt><dd><code>${esc(baseline)}</code></dd></div>`:''}
     <div><dt>${en?'Target build':'目标构建'}</dt><dd><code>${esc(data.toBuild)}</code></dd></div></dl>`
   : '';
  const total = Object.values(data.counts||{}).reduce((count,value)=>count+(Number.isInteger(value)?value:0),0);
  target.innerHTML = `<p class="release-wiki-status">${status}</p>
   ${candidates.length?`<p class="release-wiki-candidates">${en?'LIVE candidates':'待确认的 LIVE 构建'}
     ${candidates.map(candidate=>`<code>${esc(candidate.build)}</code>`).join(' ')}</p>`:''}
   ${builds}
   ${detail&&!data.fromBuild&&upstream?.unavailable?`<p class="release-wiki-status">${en?'Wiki has no comparison record for this build.':'Wiki 暂无该构建的对比记录。'}</p>`:''}
   ${detail&&!data.fromBuild&&Array.isArray(upstream?.summary)&&upstream.summary.length===0
    ?`<p class="release-wiki-status">${en?'Wiki returned no change entries for this build pair.':'Wiki 未返回这组构建的变动条目。'}</p>`:''}
   ${detail&&data.truncated?`<p class="release-wiki-status">${en?`Showing ${rows.length} of ${total} entries.`:`显示 ${rows.length} 条，共 ${total} 条记录。`}</p>`:''}
   ${detail?groups.map((group,index)=>`<details class="release-wiki-group" data-wiki-group="${group.key}" ${index===0?'open':''}>
    <summary>${group.label} <span>${group.rows.length}</span></summary><div data-wiki-rows></div></details>`).join(''):''}
   <div class="release-wiki-meta">
    ${checked?`<span>${en?'Last check':'最近核对'} ${checked} ${en?'Beijing time':'北京时间'}</span>`:''}
    ${successful&&data.status==='stale'?`<span>${en?'Last successful check':'最近成功核对'} ${successful}</span>`:''}
    <a href="https://api.star-citizen.wiki/developers" target="_blank" rel="noopener noreferrer">Star Citizen Wiki API ↗</a>
    ${detail&&upstreamUrl?`<a href="${esc(upstreamUrl)}" target="_blank" rel="noopener noreferrer">${en?'Wiki changelog ↗':'Wiki 上游变更记录 ↗'}</a>`:''}
    ${detail && isLocal?`<a href="/updates/${esc(release.id)}${useSample?'':'?wiki=sample'}">${useSample?(en?'Back to checked data':'返回实测记录'):(en?'Open controlled sample':'查看验收示例')} →</a>`:''}
    ${!detail?`<a href="/updates/${esc(release.id)}#wiki-version-diff">${en?'View build data':'查看构建资料'} →</a>`:''}
   </div>`;
  if (!detail) return;
  for (const group of groups) {
   const details = target.querySelector(`[data-wiki-group="${group.key}"]`);
   const content = details.querySelector('[data-wiki-rows]');
   const pageCount = Math.ceil(group.rows.length/wikiPageSize);
   let page = 1;
   function drawPage() {
    const start = (page-1)*wikiPageSize;
    content.innerHTML = group.rows.slice(start,start+wikiPageSize).map(row=>wikiChangeRow(row,en,data.status==='sample')).join('')+
     (pageCount>1?`<div class="release-wiki-pagination"><button data-wiki-step="-1" ${page===1?'disabled':''}>${en?'Previous':'上一页'}</button>
       <span>${page} / ${pageCount}</span><button data-wiki-step="1" ${page===pageCount?'disabled':''}>${en?'Next':'下一页'}</button></div>`:'');
   }
   details.addEventListener('toggle',()=>{if(details.open&&!content.hasChildNodes())drawPage();});
   details.addEventListener('click',event=>{
    const step = event.target.closest('button[data-wiki-step]');
    if (!step) return;
    page += Number(step.dataset.wikiStep);
    drawPage();
    details.querySelector('summary').focus();
   });
   if (details.open) drawPage();
  }
 } catch {
  target.textContent = en ? 'Build data is temporarily unavailable.' : '构建资料暂时无法读取。';
 }
}

function wikiVersionPanel(release,detail) {
 if (!release || release.state!=='released' || !release.build) return '';
 const en = english();
 return `<section id="wiki-version-diff" class="release-wiki" aria-labelledby="wiki-version-heading">
  <h2 id="wiki-version-heading">${detail?(en?'Build data changes':'本版本资料变动'):(en?'Wiki build checks':'Wiki 构建核对')}</h2>
  <div data-wiki-content><p>${en?'Loading build data…':'正在读取构建资料…'}</p></div>
 </section>`;
}
function card(x,current,detail=false){
 const future=isFuture(x),testing=x.state==='testing',archived=x.state==='archived',en=english(),title=en&&x.title_en?x.title_en:x.title;
 const cutoff=testing?Date.parse(x.test_window_ends_at):NaN;
 const pastWindow=Number.isFinite(cutoff)&&cutoff<=Date.now();
 const badge=testing?(pastWindow?(en?'Archived PTU test':'PTU 测试归档'):(en?'PTU test':'PTU 测试')):labels[x.state]?.[en?1:0]||'';
 const announcementZone=x.announcement_timezone==='Asia/Shanghai'?(en?' (Beijing time)':'（北京时间）'):(en?' (date as published)':'（官方公告日期）');
 const date=testing?(en?'Test announcement ':'测试公告 ')+esc(x.announced_at)+announcementZone:x.date?(en?'Released ':'发布 ')+esc(x.date):x.announced_at?(en?'Announced ':'公告 ')+esc(x.announced_at):(en?'Release date unverified':'发布日期未单独核验');
 const windowEnd=Number.isFinite(cutoff)?new Intl.DateTimeFormat(en?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(cutoff):'';
 const windowNote=testing?`<p class="release-caution">${windowEnd?(en?'Scheduled test end ':'计划测试截止 ')+esc(windowEnd)+(en?' Beijing time':' 北京时间'):(en?'Test end time unconfirmed.':'测试结束时间未核实。')}</p>`:'';
 const scope=testing?(en?x.source_scope_en:x.source_scope):'';
 return `<article class="release-card ${future?'is-future':!testing&&x.version===current?'is-current':''}" id="${esc(x.id)}"><div class="release-rail"><span>${future?'NEXT':archived?'ARCHIVE':esc(x.version)+(testing?' PTU':'')}</span><small>${esc(en&&x.label_en?x.label_en:x.label)}</small></div><div class="release-body"><div class="release-meta"><span class="release-badge">${badge}</span><span>${date}</span></div><h2>${detail?esc(title):`<a href="/updates/${esc(x.id)}">${esc(title)} ↗</a>`}</h2>${archived?`<p class="release-caution"><a href="/updates/${esc(x.released_in)}">${en?'View live patch notes':'查看正式补丁'} →</a></p>`:future?`<p class="release-caution">${en?'The patch version and release date are pending. Plans may change.':'具体补丁号与上线日期未公布 · 计划可能调整'}</p>`:`<p class="release-build">${testing?'PTU · ':''}${esc(x.build)}</p>`}${windowNote}<div class="release-sections">${x.sections.map(s=>`<div><h3>${esc(en&&s.title_en?s.title_en:s.title)}</h3><p>${esc(en&&s.body_en?s.body_en:s.body)}</p></div>`).join('')}</div>${scope?`<p class="release-caution">${esc(scope)}</p>`:''}<div class="release-source">${!detail?'<a class="button" href="/updates/'+esc(x.id)+'">'+(en?'Read update':'站内阅读 · 中 / EN')+' →</a>':''}<span>${en?'Official sources':'可选：官方原文'}</span>${source(x.source_url,en?(x.source_title_en||x.source_title):x.source_title)}${(x.sources||[]).map(s=>source(s.url,en?(s.title_en||s.title):s.title)).join('')}</div></div></article>`;
}
export async function renderReleases(names,id){
 const en=english();
 const r=await get('/api/changes');
 const selected=id?await get('/api/changes/'+encodeURIComponent(id)):null;
 const wikiRelease=selected||r.data.find(entry=>entry.state==='released'&&entry.version===r.current);
 const roadmap=en?'Version Roadmap':'版本路线图';
 const heading=selected?(en?'Release Details':'版本更新详情'):roadmap;
 document.title=heading+(en?' · DSA Archive':' · DSA 档案馆');
 const checked=new Date(r.checked_at).toLocaleString(en?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai'});
 const overview=`<section class="release-overview">
  <div><p class="eyebrow">CURRENT LIVE</p><strong>Alpha ${esc(r.current)}</strong>
  <p>${en?'Verified against the RSI Development Center and live patch notes':'以 RSI 开发中心与正式补丁说明交叉核验'}</p></div>
  <div><span>${en?'Versions covered':'展示范围'}</span>
  <p>${en?'Current live release, two prior minor releases, and the previous major content release':'正式版 · 之前两个小版本 · 上一内容大版本'}<br><b>${r.versions.map(esc).join(' / ')}</b></p></div>
  <a href="${esc(r.current_source)}" target="_blank" rel="noopener noreferrer">${en?'Open RSI Development Center':'打开官方开发中心'} ↗</a>
 </section>`;
 const toolbar=`<div class="release-toolbar"><div role="group" aria-label="${en?'Update type':'更新类型'}">
  <button class="active" data-release-state="">${en?'All updates':'全部更新'}</button>
  <button data-release-state="released">${en?'Live patch notes':'已发布日志'}</button>
  <button data-release-state="testing">${en?'PTU tests':'PTU 测试'}</button>
  <button data-release-state="future">${en?'Future plans':'未来计划'}</button>
 </div><label>${en?'Search updates':'搜索更新'}
  <input id="release-search" type="search" placeholder="${en?'Version, feature, or keyword':'版本号、玩法或关键词'}">
 </label></div>`;
 const detail=selected?`<p><a href="/library?kind=changes">← ${en?'Back to Version Roadmap':'返回版本路线图'}</a></p>${card(selected,r.current,true)}`:overview;
 const footnote=en
  ? `Live release last verified ${checked} Beijing time. Use the language switch to read the summaries in Chinese or English. Follow the official links for full patch notes.`
  : `正式版核验时间：${checked}（北京时间）。本站提供中英摘要及版本对照，可通过页面右上角切换语言；需完整原始补丁时可选择官方链接。正式补丁、PTU 测试与未来计划分别标注。`;
 document.querySelector('#app').innerHTML=`<div class="container releases"><div class="page-heading">
  <p class="eyebrow">RELEASE LOG / VERIFIED SOURCES</p><h1>${heading}</h1>
  <p>${en?'See the current live version, recent patches, PTU tests, and future plans.':'查看当前正式版、近期补丁、PTU 测试与未来计划。'}</p></div>
  <div class="library-tabs">${Object.entries(names).map(([key,name])=>`<a href="/library?kind=${key}" class="${key==='changes'?'active':''}">${esc(en?(libraryTabs[key]||name):name)}</a>`).join('')}</div>
  ${detail}${wikiVersionPanel(wikiRelease,Boolean(selected))}${selected?'':toolbar+'<div id="release-results" aria-live="polite"></div>'}
  <p class="release-footnote">${footnote}</p></div>`;
 const wikiPanel=document.querySelector('#wiki-version-diff');
 void showWikiVersionDiff(wikiPanel,wikiRelease,Boolean(selected));
 if(selected){
  if(wikiPanel&&location.hash==='#wiki-version-diff')wikiPanel.scrollIntoView();
  return;
 }
 const params=new URLSearchParams(location.search);
 let state=params.get('state')||'',query=params.get('q')||'';
 const input=document.querySelector('#release-search');
 input.value=query;
 const buttons=document.querySelectorAll('[data-release-state]');
 function draw(){
  const data=r.data.filter(x=>(!state||(state==='future'?isFuture(x):x.state===state))&&JSON.stringify(x).toLowerCase().includes(query.toLowerCase()));
  const count=en?`${data.length} ${data.length===1?'update':'updates'} · By version and release status`:`${data.length} 份更新记录 · 按版本与交付状态排列`;
  const noResults=en?'No matching updates. Try another keyword or update type.':'没有匹配更新，请调整关键词或切换更新类型。';
  document.querySelector('#release-results').innerHTML=`<p class="release-result-count">${count}</p>`+
   (data.length?data.map(x=>card(x,r.current)).join(''):`<div class="panel empty">${noResults}</div>`);
  const address=new URLSearchParams({kind:'changes'});
  if(state)address.set('state',state);
  if(query)address.set('q',query);
  history.replaceState(null,'','/library?'+address);
 }
 buttons.forEach(button=>{
  button.classList.toggle('active',button.dataset.releaseState===state);
  button.onclick=()=>{
   state=button.dataset.releaseState;
   buttons.forEach(item=>item.classList.toggle('active',item===button));
   draw();
  };
 });
 input.oninput=()=>{query=input.value;draw();};
 draw();
}

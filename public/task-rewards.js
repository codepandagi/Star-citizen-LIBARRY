import {rankedSearch} from './search-model.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const english=()=>document.documentElement.lang==='en';
const ui=(zh,en)=>english()?en:zh;
const rewardMethod=key=>english()?({exchange:'Trade reward',mission_reward:'Mission reward',guaranteed:'Recorded unlock',chance:'Reward pool',site_loot:'Contested zones / facility loot',npc_loot:'NPC loot',reputation_reward:'Reputation reward',loot:'Loot',contract_loot:'Loot during a contract',harvest:'Harvesting',mining:'Mining',currency_issue:'Token source'})[key]:methodLabel[key];
const methodLabel={exchange:'任务兑换',mission_reward:'任务结算奖励',guaranteed:'固定解锁记录',chance:'奖励池记录',site_loot:'争夺区 / 设施搜刮',npc_loot:'NPC 掉落',reputation_reward:'声望奖励',loot:'拾取',contract_loot:'任务过程中搜刮',harvest:'生物采收',mining:'采矿',currency_issue:'凭证来源'};
async function api(url){const r=await fetch(url),d=await r.json();if(!r.ok||d.error)throw Object.assign(Error(d.error||'资料读取失败'),{status:r.status});return d;}
const taskName=t=>english()?'<span class="task-name-en" data-no-translate>'+e(t?.title_en||t?.title||'Title unavailable')+'</span>':'<span class="task-name-zh" data-no-translate>'+e(t?.zh||'任务标题待补齐')+'</span><small class="task-name-en" data-no-translate>'+e(t?.title_en||t?.title||'原文标题未收录')+'</small>';
const taskLink=(t,id,compact=false)=>'<a class="task-source-link" href="/tasks/'+e(id)+'">'+taskName(t)+'<span class="task-link-action">'+(compact?ui('查看任务 →','View mission →'):ui('查看任务与奖励 →','View mission and rewards →'))+'</span></a>';
const compactBlueprintOpen=new WeakMap();
const blueprintRequests=new WeakMap();
export async function installBlueprintAcquisition(recipe,target,{compact=false,inline=false}={}){
 if(!recipe||!target)return;
 if(inline)target.querySelector(':scope > .blueprint-acquisition-inline')?.remove();
 const content=target.firstElementChild;
 const request={};
 blueprintRequests.set(target,request);
 target.dataset.acquisitionRecipe=recipe;
 const current=()=>target.isConnected&&target.dataset.acquisitionRecipe===recipe&&
  target.firstElementChild===content&&blueprintRequests.get(target)===request;
 let data,missing;
 try{
  data=await api('/api/blueprints/'+encodeURIComponent(recipe));
 }catch(error){
  if(!inline)return;
  missing=error.status===404?'当前快照未收录这张蓝图的任务资料。':'任务产出资料暂时无法读取。';
 }
 if(!current())return;
 target.querySelector(':scope > .blueprint-acquisition')?.remove();
 const section=document.createElement(inline?'section':'details');
 section.className='blueprint-acquisition'+(compact?' blueprint-acquisition-compact':'')+(inline?' blueprint-acquisition-inline':'');
 const records=data?.acquisition||[];
 const title=compact||inline?(records.length?'<small>'+records.length+' 条任务</small>':''):(records.length?' · 任务奖励':'');
 const intro=!compact&&!inline&&records.length?'<p class="muted">'+records.length+' 条任务来源，点击任务卡片查看全部奖励。中文为本站辅助译名，英文原名可在游戏内对照。</p>':'';
 const list=records.length?'<div class="acquisition-task-list">'+records.map(x=>'<div>'+taskLink(x.task,x.task_id,compact)+'<small>'+e(x.task?.type_zh||x.task?.type||x.note?.reward_scope||'任务')+' · '+e(methodLabel[x.drop_type])+'</small><span>'+e(x.note?.reward_scope||'')+(x.note?.chance!=null?ui(' · 源奖励字段 ',' · Recorded reward field ')+(x.note.chance*100).toFixed(1)+'%':'')+'</span></div>').join('')+'</div>':
  '<p>'+(missing||(data?.available_by_default?'默认可用蓝图。':inline?'当前快照未收录任务产出关系。':'当前快照未收录任务产出关系；不据此推断不可获得。'))+'</p>';
 const source=!data||data.unavailable?'':compact?
  '<small class="blueprint-acquisition-source">Star Citizen Wiki 游戏数据 · '+e(data.version||'')+' · 任务是否开放须在游戏内核对。'+(records.length?'中文为本站辅助译名。':'')+'</small>':
  '<small>来源：Star Citizen Wiki 游戏数据 · '+e(data.version||'')+'；任务是否当前开放须在游戏内核对。</small>';
 if(inline){
  section.innerHTML='<h4 class="blueprint-acquisition-title">任务产出'+title+'</h4>'+list+source;
 }else{
  let open=compactBlueprintOpen.get(target)===true;
  if(!compact){
   try{open=sessionStorage.getItem('dsa-blueprint-acquisition-collapsed')!=='1';}
   catch{open=true;}
  }
  section.open=open;
  section.innerHTML='<summary><span class="blueprint-acquisition-title">蓝图产出途径'+title+'</span><span class="blueprint-acquisition-toggle" aria-hidden="true"><span class="when-open">收起</span><span class="when-closed">展开</span></span></summary>'+intro+list+source;
  section.addEventListener('toggle',()=>{
   if(!section.isConnected)return;
   if(compact)compactBlueprintOpen.set(target,section.open);
   else try{sessionStorage.setItem('dsa-blueprint-acquisition-collapsed',section.open?'0':'1');}catch{}
  });
 }
 target.append(section);
}
export async function renderTaskRewards(){const p=new URLSearchParams(location.search);let mode=p.get('mode')||'items';document.querySelector('#app').innerHTML='<div class="container task-rewards-page"><div class="page-heading"><p class="eyebrow">MISSIONS / BLUEPRINTS / ACQUISITION</p><h1>任务奖励</h1><p>从物品追溯任务，也从任务寻找下一张蓝图。</p></div><nav class="library-tabs"><a href="/library?kind=items">装备与物品</a><button data-reward-mode="items">实物与兑换奖励</button><button data-reward-mode="blueprints">任务蓝图</button><button data-reward-mode="tasks">任务档案</button></nav><form class="reward-search"><label>搜索名称、任务或类型<input id="reward-q" type="search" placeholder="中文 / English"></label></form><p id="reward-count" role="status"></p><div id="reward-results" class="reward-grid"></div></div>';const [items,blueprints,tasks]=await Promise.all([api('/api/item-task-rewards'),api('/api/blueprints'),api('/api/tasks')]);const draw=()=>{const q=document.querySelector('#reward-q').value,source=mode==='tasks'?tasks.data:mode==='blueprints'?blueprints.data:items.data;const rows=rankedSearch(source.map(x=>({...x,title:x.title||x.name,summary:x.acquisition?.map(v=>v.task?.title||v.label).join(' ')})),q);document.querySelector('#reward-count').textContent=rows.length+' 条资料 · 多来源全部保留 · 实物奖励与蓝图解锁分别列出';document.querySelectorAll('[data-reward-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.rewardMode===mode);b.setAttribute('aria-pressed',String(b.dataset.rewardMode===mode));});document.querySelector('#reward-results').innerHTML=rows.map(x=>mode==='tasks'?'<article class="reward-card">'+taskLink(x,x.id)+'<p>'+e(x.type_zh||x.type||'任务')+'</p><small>'+(x.summary_only?'蓝图索引摘要 · 当前接取状态未核实':'已收录任务与奖励记录')+'</small></article>':mode==='blueprints'?'<article class="reward-card"><span class="badge">任务奖励 · 蓝图解锁</span><h3>'+e(x.zh||x.name)+'</h3><p>'+x.task_count+' 个任务来源</p><a href="/industry/recipe/'+e(x.recipe_id)+'">配方与全部产出途径 →</a></article>':'<article class="reward-card">'+(x.thumbnail?'<img src="'+e(x.thumbnail)+'" alt="" loading="lazy">':'')+'<h3>'+(x.slug?'<a href="/entry/'+e(x.slug)+'">'+e(x.zh||x.name)+'</a>':e(x.zh||x.name))+'</h3><span class="badge">'+(x.acquisition.every(a=>a.drop_type==='exchange')?'任务兑换奖励':'任务奖励')+'</span><ul>'+x.acquisition.map(a=>'<li>'+(a.task_id?taskLink(a.task,a.task_id):'<a href="'+e(a.task?.source_url||a.source_url)+'" target="_blank" rel="noopener">'+e(a.task?.title||a.label)+'</a>')+'<small>'+e(rewardMethod(a.drop_type)||a.drop_type)+(a.amount!=null?' × '+a.amount:'')+'</small></li>').join('')+'</ul></article>').join('')||'<p class="empty">没有精确记录；请查看搜索框下的近似候选，或改用模糊检索。</p>';const params=new URLSearchParams({kind:'rewards',mode});if(q)params.set('q',q);history.replaceState(null,'','/library?'+params);};document.querySelector('#reward-q').value=p.get('q')||'';document.querySelector('.reward-search').onsubmit=ev=>ev.preventDefault();document.querySelector('#reward-q').oninput=draw;document.querySelectorAll('[data-reward-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.rewardMode;draw();});draw();}
const missionTypeNames={Mercenary:'佣兵',Investigation:'调查',Hauling:'货运',Bounty:'赏金',Delivery:'递送',Salvage:'回收',Mining:'采矿',Patrol:'巡逻',Search:'搜索'};
const missionGiverNames={'Citizens for Prosperity':'繁荣公民','Citizens For Prosperity':'繁荣公民','Hockrow Agency':'霍克罗调查机构','Cornerstone Developments':'基石开发公司'};
const systemNames={Stanton:'斯坦顿',Pyro:'派罗',Nyx:'尼克斯'};
const standingNames={Neutral:'中立','Jr. Contractor':'初级承包人',Contractor:'承包人','Sr. Contractor':'高级承包人','Veteran Contractor':'资深承包人','Head Contractor':'首席承包人','Elite Contractor':'精英承包人'};
const extractionStatus={released:'已发布',not_for_release:'未发布',work_in_progress:'开发中'};
const reputationNames={FactionReputation:'阵营声望',Affinity:'好感度'};

function renderWikiDetails(details){
 const summary=ui(details.summary_zh,details.summary_en);
 const standing=details.standing;
 const currency=details.currency_reward;
 const formatAmount=n=>n.toLocaleString(ui('zh-CN','en-US'));
 const currencyValue=currency.min===null?currency.max:currency.max===null||currency.min===currency.max?
  currency.min:formatAmount(currency.min)+'–'+formatAmount(currency.max);
 const facts=[
  [ui('发布者','Contractor'),details.giver&&ui(missionGiverNames[details.giver]||details.giver,details.giver)],
  [ui('星系','System'),details.systems.map(system=>ui(systemNames[system]||system,system)).join(ui('、',', '))],
  [ui('源数据发布标记','Game data status'),ui(extractionStatus[details.extracted_status],({released:'Released',not_for_release:'Unreleased',work_in_progress:'In development'})[details.extracted_status])],
  [ui('声望门槛','Required reputation'),standing&&(ui(standingNames[standing.name]||standing.name,standing.name)+(standing.min===null?'':' · '+formatAmount(standing.min)))],
  [ui('货币奖励','Currency reward'),currencyValue===null?null:(typeof currencyValue==='number'?formatAmount(currencyValue):currencyValue)+(currency.currency?' '+currency.currency:'')]
 ].filter(([,value])=>value);
 const prerequisiteGroups=details.prerequisites.filter(group=>group.missions.length||group.required_tags.length||group.excluded_tags.length);
 return `<section class="task-wiki-details">
  <h2>${ui('任务资料','Mission Details')}</h2>
  ${summary?`<p class="prose">${e(summary)}</p>`:''}
  ${facts.length?`<ul>${facts.map(([name,value])=>`<li><strong>${e(name)}</strong> · ${e(value)}</li>`).join('')}</ul>`:''}
  ${details.reputation.length?`<h3>${ui('声望奖励','Reputation reward')}</h3><ul>${details.reputation.map(row=>
   `<li>${e(ui(missionGiverNames[row.faction]||row.faction,row.faction)||'')}${row.faction?' · ':''}${e(ui(reputationNames[row.scope]||row.scope||'声望',row.scope==='Affinity'?'Affinity':'Faction reputation'))} ${row.amount>=0?'+':''}${e(formatAmount(row.amount))}</li>`).join('')}</ul>`:''}
  ${prerequisiteGroups.length?`<h3>${ui('前置任务与条件','Prerequisites')}</h3>${prerequisiteGroups.map(group=>`<div class="task-prerequisite-group">
    ${group.count!==null?`<p>源条件至少要求满足 ${e(group.count)} 个任务标签。</p>`:''}
    ${group.missions.length?`<ul>${group.missions.map(row=>{
     const label=e(ui(row.title_zh||row.title||'任务',row.title||'Mission'));
     const href=row.local?'/tasks/'+encodeURIComponent(row.id):row.source_url;
     return `<li>${href?`<a href="${e(href)}"${row.local?'':' target="_blank" rel="noopener"'}>${label}</a>`:label}</li>`;
    }).join('')}</ul>`:''}
    ${!group.missions.length&&group.required_tags.length?`<p>任务标签 · ${e(group.required_tags.join('、'))}</p>`:''}
    ${group.excluded_tags.length?`<p>排除标签 · ${e(group.excluded_tags.join('、'))}</p>`:''}
   </div>`).join('')}`:''}
  <p class="muted">${ui('接取状态以游戏内任务列表为准。','Check the in-game Contract Manager for availability.')}</p>
  <p><a href="${e(details.source_url)}" target="_blank" rel="noopener">${ui('Star Citizen Wiki API 任务详情','Star Citizen Wiki API mission data')} ↗</a></p>
 </section>`;
}

export async function renderTaskPage(id){
 const task=await api('/api/tasks/'+encodeURIComponent(id));
 const details=task.wiki_details;
 if(details&&id==='4c391efe-5591-404b-8da9-45a32c6e483a')details.summary_en='Raid the Shattered Blade base at QV Logistics Station in Nyx and eliminate the designated target.';
 const title=ui(task.zh||task.title,task.title_en||task.title);
 document.title=title+ui(' · 任务档案 · DSA',' · Mission Directory · DSA');
 const taskType=english()?(details?.type||task.type||'Mission'):details?(missionTypeNames[details.type]||details.type||'任务'):(task.type_zh||task.type||'任务');
 const body=details?renderWikiDetails(details):task.summary_only?
  '<p class="inline-note">已收录蓝图索引摘要。任务接取状态、报酬与地点待核实。</p>':
  `<p class="prose">${e(task.description||'')}</p>`;
 const blueprints=task.blueprints.map(row=>{
  const blueprint=row.blueprint;
  return `<article class="reward-card">
   <span class="badge">${e(rewardMethod(row.drop_type)||row.drop_type)}</span>
   <h3>${e(ui(blueprint?.zh||blueprint?.name,blueprint?.name))}</h3>
   <p>${e(row.note.reward_scope||'')}${row.note.chance!=null?ui(' · 源奖励字段 ',' · Recorded reward field ')+(row.note.chance*100).toFixed(1)+'%':''}</p>
   ${blueprint?.recipe_id?`<a href="/industry/recipe/${e(blueprint.recipe_id)}">${ui('制造配方与其它任务来源','Crafting recipe and other mission sources')} →</a>`:''}
  </article>`;
 }).join('');
 const unresolved=task.unresolved_blueprint_ids||[];
 const items=task.items.map(row=>{
  const name=e(row.zh||row.name);
  const group=row.group_index==null?'':` · 奖励组 ${e(row.group_index+1)}`;
  return `<article class="reward-card">
   <span class="badge">${e(rewardMethod(row.drop_type)||row.drop_type)}${group}</span>
   <h3>${row.slug?`<a href="/entry/${e(row.slug)}">${name}</a>`:name}</h3>
   ${row.zh&&row.name&&row.zh!==row.name?`<small data-no-translate>${e(row.name)}</small>`:''}
   <p>数量 ${e(row.amount??'未提供')}${row.owner_only?' · 仅任务所有者领取':''}${row.send_to_home?' · 发往玩家的主要居住地':''}</p>
  </article>`;
 }).join('');
 document.querySelector('#app').innerHTML=`<div class="container task-page">
  <div class="breadcrumbs"><a href="/library?kind=rewards&mode=tasks">任务奖励 / 任务档案</a></div>
  <div class="page-heading">
   <p class="eyebrow">MISSION DOSSIER</p><h1 data-no-translate>${e(title)}</h1>
   ${english()?'':`<p class="task-original-title" data-no-translate>${e(task.title_en||task.title)}</p><p class="muted">中文为本站辅助译名，游戏中可按英文原名核对。</p>`}
   <p>${e(taskType)} · ${e(task.version||'')}</p>
  </div>
  ${body}
  ${task.source_url?`<p><a href="${e(task.source_url)}" target="_blank" rel="noopener">${ui('任务原始出处','Original mission record')} ↗</a></p>`:''}
  <section>${english()?'<h2>Blueprint rewards ·':'<h2>可产出蓝图 ·'} ${task.blueprints.length}</h2><div class="reward-grid">${blueprints}</div>
   ${unresolved.length?`<details class="inline-note"><summary>${ui('待核实蓝图','Unresolved blueprint references')} · ${unresolved.length}</summary><p>${ui('本构建的奖励池有这些蓝图标识，对应物品名称尚未核实。','This build lists these blueprint IDs in its reward pools. The corresponding items still need verification.')}</p><ul>${unresolved.map(value=>`<li><code>${e(value)}</code></li>`).join('')}</ul></details>`:''}
  </section>
  <section>${english()?'<h2>Item and trade rewards ·':'<h2>实物与兑换奖励 ·'} ${task.items.length}</h2><div class="reward-grid">${items}</div></section>
 </div>`;
}

export async function installAcquisition(slug,target,{includePurchases=true,title='游戏内来源与获取方式'}={}){
 if(!slug||!target)return;
 target.dataset.acquisitionSlug=slug;
 try{
  const data=await api('/api/acquisition?slug='+encodeURIComponent(slug));
  if(!target.isConnected||target.dataset.acquisitionSlug!==slug)return;
  const methods=data.methods||[];
  const purchaseCount=includePurchases?data.purchases?.length||0:0;
  target.querySelector('.item-acquisition')?.remove();
  if(!methods.length&&!purchaseCount&&!data.lootable)return;
  const section=document.createElement('section');
  section.id='in-game-acquisition';
  section.className='item-acquisition';
  section.innerHTML='<h3>'+e(title)+'</h3><div class="acquisition-task-list">'+
   methods.map(m=>'<div><span class="badge">'+e(methodLabel[m.type]||m.type)+'</span><strong>'+
    (m.task_id?'<a href="/tasks/'+e(m.task_id)+'">'+e(m.label)+'</a>':e(m.label))+
    '</strong><p>'+e(m.note||'')+'</p><a href="'+e(m.source_url)+'" target="_blank" rel="noopener">核对来源 ↗</a></div>').join('')+
   (purchaseCount?'<div><span class="badge">游戏币购买</span><p>已收录 '+purchaseCount+' 处购买记录，价格与地区详见购买栏。</p></div>':'')+
   (data.lootable&&!methods.some(m=>['loot','harvest','contract_loot'].includes(m.type))?
    '<div><span class="badge">可拾取标志</span><p>游戏数据标记为可拾取；具体地点与掉落率尚未核实，不作为任务奖励。</p></div>':'')+'</div>';
  const dest=target.querySelector('#acquisition')||target;
  dest.insertBefore(section,dest.querySelector('.acquisition-methods')||null);
  if(methods.some(m=>['site_loot','npc_loot','loot','contract_loot'].includes(m.type))){
   const generic=dest.querySelector('.acquisition-methods>div:nth-child(2) p');
   if(generic)generic.textContent='已核实的具体地点与获取条件见上方来源记录；来源版本与当前游戏可能存在差异。';
  }
 }catch{}
}

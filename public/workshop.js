import {componentGrade,componentTier} from './equipment-labels.js';
import {installAcquisition} from '/task-rewards.js';
import {applyQuality} from './crafting-model.js';
import {tr} from './localization.js';
import {renderCrafting} from './crafting.js';import {renderPurchases,augmentExchanges} from './purchases.js';import {saveSnapshot} from './snapshot.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={components:'飞船组件',shipweapons:'舰载武器与挂架',fps:'FPS 武器与配件',armor:'护甲与背包',tools:'工具与作业',clothing:'服装',supplies:'弹药与补给',cosmetics:'涂装与外观',other:'其他物品'};
async function api(url){const r=await fetch(url),d=await r.json();if(!r.ok)throw Error(d.error||'资料读取失败');return d;}
const fmt=(n,unit='')=>n==null?'未提供':new Intl.NumberFormat('zh-CN',{maximumFractionDigits:3}).format(unit==='m/s'?n/1000:unit==='kg'&&Math.abs(n)>=1000?n/1000:n)+' '+(unit==='m/s'?'km/s':unit==='kg'&&Math.abs(n)>=1000?'吨':unit);
const equipmentClassOrder='军隐工民竞';
const equipmentClass=item=>componentTier(item).match(/^[军隐工民竞]/)?.[0]||'';
const equipmentGrade=item=>componentGrade(item.component_grade??item.grade);
function compareEquipment(a,b){
 const rank=item=>equipmentClass(item)?equipmentClassOrder.indexOf(equipmentClass(item)):equipmentClassOrder.length;
 return (a.size??Infinity)-(b.size??Infinity)||rank(a)-rank(b)||(equipmentGrade(a)||'Z').localeCompare(equipmentGrade(b)||'Z')||a.name.localeCompare(b.name);
}

function pickerMarkup(kind,label,placeholder){
 const id='fusion-'+kind;
 return `<div class="fusion-picker" id="${id}-picker">
  <div class="fusion-picker-field">
   <input id="${id}-q" type="search" role="combobox" aria-label="${e(label)}" aria-expanded="false" aria-controls="${id}-list" aria-autocomplete="list" autocomplete="off" placeholder="${e(placeholder)}" disabled>
   <button type="button" id="${id}-toggle" class="fusion-picker-toggle" aria-label="${e(label)}" aria-expanded="false" aria-controls="${id}-list" tabindex="-1" disabled><span aria-hidden="true"></span></button>
  </div>
  <div id="${id}-list" class="fusion-picker-list" role="listbox" aria-label="${e(label)}" hidden></div>
 </div>`;
}

function connectPicker(kind,{rows,key,label,optionTitle,choose}){
 const id='fusion-'+kind,root=document.getElementById(id+'-picker');
 const input=root.querySelector('input'),toggle=root.querySelector('.fusion-picker-toggle'),list=root.querySelector('[role=listbox]');
 let selected='',selectedText='',options=[],active=-1,ticket=0,timer;
 function close(){
  clearTimeout(timer);++ticket;
  list.hidden=true;
  input.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-expanded','false');
  input.removeAttribute('aria-activedescendant');
  input.value=selectedText;
 }
 function setActive(index){
  options[active]?.removeAttribute('data-active');
  active=index;
  const option=options[index];
  if(!option){input.removeAttribute('aria-activedescendant');return;}
  option.dataset.active='';
  input.setAttribute('aria-activedescendant',option.id);
  option.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
 }
 function select(row){
  selected=row?key(row):'';
  selectedText=row?label(row):'';
  close();
 }
 function open(query='',wait=0){
  if(input.disabled)return;
  clearTimeout(timer);
  const request=++ticket;
  list.hidden=false;
  input.setAttribute('aria-expanded','true');
  toggle.setAttribute('aria-expanded','true');
  options=[];active=-1;
  input.removeAttribute('aria-activedescendant');
  list.textContent=query?'正在查找…':'';
  async function draw(){
   try{
    const matches=await rows(query);
    if(request!==ticket)return;
    list.innerHTML=matches.map((row,i)=>`<button type="button" id="${id}-option-${i}" role="option" tabindex="-1" aria-selected="${key(row)===selected}" data-${kind}="${e(key(row))}"${optionTitle?` title="${e(optionTitle(row))}"`:''}><span>${e(label(row))}</span></button>`).join('');
    options=[...list.querySelectorAll('[role=option]')];
    if(!options.length){list.textContent='无匹配项';return;}
    options.forEach((option,i)=>option.onclick=()=>{const row=matches[i];select(row);void choose(row);});
    if(!query)setActive(options.findIndex(option=>option.getAttribute('aria-selected')==='true'));
   }catch{
    if(request===ticket)list.textContent='候选暂时无法读取';
   }
  }
  if(wait)timer=setTimeout(draw,wait);else void draw();
 }
 input.onfocus=()=>input.select();
 input.onclick=()=>{if(list.hidden){input.select();open();}};
 input.oninput=event=>{if(!event.isComposing)open(input.value.trim(),140);};
 input.onkeydown=event=>{
  if(event.isComposing)return;
  if(event.key==='Enter'&&!list.hidden){event.preventDefault();(options[active]??options[0])?.click();return;}
  if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
  event.preventDefault();
  if(list.hidden){open();return;}
  if(options.length)setActive(active<0?(event.key==='ArrowDown'?0:options.length-1):Math.max(0,Math.min(options.length-1,active+(event.key==='ArrowDown'?1:-1))));
 };
 toggle.onclick=()=>{if(list.hidden)open();else close();};
 list.onmousedown=event=>{if(event.target.closest('[role=option]'))event.preventDefault();};
 root.addEventListener('keydown',event=>{if(event.key==='Escape'&&!event.isComposing&&!list.hidden){event.preventDefault();close();}});
 root.addEventListener('focusout',event=>{if(!root.contains(event.relatedTarget))close();});
 return {select,enable(enabled){input.disabled=toggle.disabled=!enabled;if(!enabled)close();}};
}

export async function renderWorkshop(){
 const params=new URLSearchParams(location.search);
 const requestedCategory=params.get('primary');
 const hasCategory=Object.hasOwn(labels,requestedCategory);
 if(requestedCategory==='ship'||(!hasCategory&&(params.has('ship')||params.has('slot')))){
  location.replace('/#ship-fitting');
  return;
 }

 let primary=hasCategory?requestedCategory:'components';
 let secondary=params.get('secondary')||'',tertiary=params.get('tertiary')||'';
 let itemSlug=params.get('item')||'',chosenRecipe=params.get('recipe')||'',linkedQuery=params.get('q')||'';
 let view=params.get('tab')==='craft'?'craft':'info',page=1,firstItem=true;
 let currentRows=[],currentItem=null,qualityState={},qualityItem=null;
 let catalogTicket=0,itemTicket=0,detailTicket=0;
 const text=(zh,en)=>document.documentElement.lang==='en'?en:zh;
 const title=text('装备与制造工作台','Equipment Workshop');
 document.title=title+' · DSA';
 document.querySelector('#app').innerHTML=`
  <div class="fusion-page">
   <header class="fusion-heading">
    <div><p class="eyebrow">${text('购买 / 制造','Purchasing / Crafting')}</p><h1>${title}</h1></div>
    <a class="fusion-wikelo-shortcut" href="/wikelo">${text('维克洛兑换','Wikelo Trades')}</a>
   </header>
   <nav class="fusion-resource-nav" aria-label="${text('矿物与精炼资料','Mining and refining resources')}">
    <a href="/industry?kind=material">${text('材料与矿物','Materials and minerals')}</a>
    <a href="/industry?kind=location">${text('矿物分布','Mineral locations')}</a>
    <a href="/industry?kind=refining">${text('精炼站与方式','Refineries and methods')}</a>
   </nav>
   <nav class="fusion-primary" aria-label="一级分类">${Object.entries(labels).map(([id,name])=>`<button type="button" data-primary="${id}">${name}</button>`).join('')}</nav>
   <div class="fusion-workspace" data-mode="item">
    <section class="fusion-catalog fusion-panel">
     <div class="fusion-candidate-heading"><label class="fusion-panel-title" id="fusion-catalog-title" for="fusion-item-q"></label><p id="fusion-count" role="status"></p></div>
     <form id="fusion-filter">
      <label><span id="fusion-secondary-name">类型</span><select name="secondary"><option value="">全部类型</option></select></label>
      <label id="fusion-tertiary-label"><span id="fusion-tertiary-name">类型</span><select name="tertiary"><option value="">全部规格</option></select></label>
      ${pickerMarkup('item',text('搜索或选择装备','Search or select equipment'),text('搜索装备 / 制造产物','Search equipment or products'))}
     </form>
    </section>
    <section class="fusion-equipment-column">
     <section class="fusion-setup fusion-panel"><div class="fusion-item-actions"></div></section>
     <div id="fusion-craft-center" class="fusion-craft-center fusion-panel"></div>
    </section>
    <section class="fusion-details fusion-panel" id="fusion-results-panel" data-snapshot-area>
     <div class="fusion-detail-toolbar" data-snapshot-ignore>
      <div class="fusion-toolbar-actions">
       <button type="button" id="fusion-export">导出 PNG 快照</button>
       <details class="fusion-export-options"><summary>${text('导出选项','Export Options')}</summary><div class="fusion-export-fields">
        <label>范围<select id="fusion-export-scope" aria-label="截图范围"><option value="workspace">整个工作区</option><option value="details">仅资料详情</option></select></label>
        <label>保存方式<select id="fusion-save-method" aria-label="保存方式"><option value="download">直接下载 PNG</option><option value="choose">选择保存位置</option></select></label>
       </div></details>
      </div>
      <span id="fusion-export-status" role="status"></span>
     </div>
     <section class="fusion-item-resources fusion-panel" hidden>
      <details class="fusion-reference" open><summary>${text('所选装备详情','Selected Item Details')}</summary><div id="fusion-item-detail" class="snapshot-expand"></div></details>
      <section class="fusion-acquisition-section">
       <h3>${text('获取方式','Acquisition')}</h3>
       <details class="fusion-acquisition"><summary>${text('AUEC 购买与任务产出','aUEC Purchases and Mission Rewards')}</summary><div id="fusion-acquisition-content"></div></details>
      </section>
     </section>
    </section>
   </div>
  </div>`;
 const $=selector=>document.querySelector(selector);
 const form=$('#fusion-filter'),craftCenter=$('#fusion-craft-center');
 const resources=$('.fusion-item-resources'),acquisition=$('#fusion-acquisition-content');
 const categoryButtons=[...document.querySelectorAll('.fusion-primary [data-primary]')];
 const isShipEquipment=()=>['components','shipweapons'].includes(primary);

 function sync(){
  const query=new URLSearchParams({kind:'recipe',primary,craftable:'1'});
  if(secondary)query.set('secondary',secondary);
  if(tertiary)query.set('tertiary',tertiary);
  if(itemSlug)query.set('item',itemSlug);
  query.set('tab',view);
  if(chosenRecipe)query.set('recipe',chosenRecipe);
  history.replaceState(null,'','/industry?'+query);
 }

 function showCategory(){
  $('#fusion-tertiary-name').textContent=isShipEquipment()?'尺寸':'类型';
  form.elements.secondary.closest('label').hidden=primary==='shipweapons';
  for(const button of categoryButtons){
   const active=button.dataset.primary===primary;
   button.classList.toggle('active',active);
   button.setAttribute('aria-pressed',String(active));
  }
  $('#fusion-catalog-title').textContent=labels[primary];
 }

 function catalogParams(query=''){
  return new URLSearchParams({primary,secondary:primary==='shipweapons'?'':secondary,tertiary,q:query,craftable:'1',page,limit:15000});
 }

 const itemLabel=item=>[
  item.size!=null?'S'+item.size:'',
  [equipmentClass(item),equipmentGrade(item)].filter(Boolean).join(' '),
  item.name+(item.zh&&item.zh!==item.name?' / '+item.zh:'')
 ].filter(Boolean).join(' · ');
 const itemPicker=connectPicker('item',{
  rows:async query=>query?(await api('/api/workshop/catalog?'+catalogParams(query))).data:currentRows,
  key:item=>item.slug,label:itemLabel,choose:item=>item.slug!==itemSlug?selectItem(item.slug):null
 });

 async function load({allowDirectItem=false,linkedItem}={}){
  const ticket=++catalogTicket;
  itemPicker.enable(false);
  const response=await api('/api/workshop/catalog?'+catalogParams());
  if(ticket!==catalogTicket)return;
  currentRows=isShipEquipment()?[...response.data].sort(compareEquipment):response.data;
  page=response.page;
  form.elements.secondary.innerHTML='<option value="">全部类型</option>'+response.secondaries.map(x=>`<option value="${e(x.id)}">${e(x.label)} (${x.count})</option>`).join('');
  form.elements.secondary.value=secondary;
  form.elements.tertiary.innerHTML='<option value="">'+(isShipEquipment()?'全部尺寸':'全部类型')+'</option>'+response.tertiaries.map(x=>`<option value="${e(x.id)}">${e(x.label)} (${x.count})</option>`).join('');
  form.elements.tertiary.value=tertiary;
  $('#fusion-tertiary-label').hidden=!response.tertiaries.length;
  $('#fusion-count').textContent=response.total+' 条候选';
  let chosen=currentRows.find(item=>item.slug===itemSlug);
  let detail=linkedItem;
  if(!chosen&&allowDirectItem&&itemSlug){
   try{
    detail??=await api('/api/workshop/item/'+encodeURIComponent(itemSlug));
    chosen=detail;
   }catch{}
   if(ticket!==catalogTicket)return;
  }
  if(!chosen&&linkedQuery){
   const matches=await api('/api/workshop/catalog?'+catalogParams(linkedQuery));
   if(ticket!==catalogTicket)return;
   chosen=matches.data[0];
  }
  linkedQuery='';
  chosen??=response.data[0];
  itemPicker.select(chosen);
  itemPicker.enable(!!chosen);
  if(chosen){
   if(currentItem?.slug!==chosen.slug)await selectItem(chosen.slug,detail);
  }else{
   ++itemTicket;
   itemSlug='';currentItem=null;chosenRecipe='';
   resources.hidden=true;
   craftCenter.hidden=false;
   craftCenter.innerHTML='<p class="empty">此分类暂无匹配物品。</p>';
   $('.fusion-item-actions').innerHTML='';
   $('#fusion-item-detail').innerHTML='<div class="empty">选择其他类型查看资料。</div>';
  }
  if(ticket===catalogTicket)sync();
 }

 async function selectItem(slug,detail){
  const ticket=++itemTicket;
  const requestedRecipe=firstItem?chosenRecipe:'';
  if(!firstItem)view='info';
  firstItem=false;
  itemSlug=slug;
  resources.hidden=true;
  acquisition.replaceChildren();
  $('#fusion-item-detail').innerHTML='<p>正在读取物品…</p>';
  const item=detail?.slug===slug?detail:await api('/api/workshop/item/'+encodeURIComponent(slug));
  if(ticket!==itemTicket)return;
  currentItem={...currentRows.find(row=>row.slug===slug),...item};
  qualityState={};
  qualityItem=null;
  chosenRecipe=item.recipes.some(recipe=>recipe.id===requestedRecipe)?requestedRecipe:(item.recipes[0]?.id||'');
  $('.fusion-item-actions').innerHTML=`<div><h2>${e(item.zh||item.name)}</h2><small>${e(item.name)}${componentTier(item)?' · '+e(componentTier(item)):''}</small>${item.recipes.length>1?`<label class="fusion-recipe-picker">制造配方<select id="fusion-recipe-selector">${item.recipes.map((recipe,index)=>`<option value="${e(recipe.id)}" ${recipe.id===chosenRecipe?'selected':''}>配方 ${index+1} · ${e(item.zh||recipe.name)}</option>`).join('')}</select></label>`:''}</div><div data-snapshot-ignore><a href="/entry/${encodeURIComponent(slug)}">独立档案 ↗</a></div>`;
  $('#fusion-recipe-selector')?.addEventListener('change',event=>{
   chosenRecipe=event.target.value;
   view='craft';
   void showItem();
   sync();
  });
  await showItem();
  if(ticket===itemTicket)sync();
 }

 async function showItem(){
  if(!currentItem)return;
  const item=currentItem,selectionTicket=itemTicket,renderTicket=++detailTicket,target=$('#fusion-item-detail');
  const valid=()=>selectionTicket===itemTicket&&renderTicket===detailTicket;
  const cells=[],seen=new Set();
  const names={mass:'质量 / kg',size:'规格',max_health:'护盾容量 / HP',regen_rate:'每秒恢复 / HP',regen_time:'恢复耗时 / 秒',health:'实体耐久 / HP',repairable:'可维修',salvageable:'可回收'};
  function add(key,value){
   if(value==null||typeof value==='object'||/uuid|class_name|internal/i.test(key)||['max_shield_health','max_shield_regen','lifetime','max_lifetime'].includes(key))return;
   const name=names[key]||tr(key);
   const identity=name+'|'+value;
   if(seen.has(identity))return;
   seen.add(identity);
   cells.push('<div><small>'+e(name)+'</small><strong>'+e(value===true?'是':value===false?'否':tr(value))+'</strong></div>');
  }
  for(const [key,value] of Object.entries(item.profile)){
   if(value==null)continue;
   if(typeof value!=='object')add(key,value);
   else for(const [field,amount] of Object.entries(value))add(field,amount);
  }
  const weapon=item.profile.vehicle_weapon,missile=item.profile.missile;
  const metrics=weapon?[
   ['持续伤害',weapon.damage?.sustained_60s,'DPS'],['爆发伤害',weapon.damage?.burst,'DPS'],
   ['单发伤害',weapon.damage?.alpha_total??weapon.damage_per_shot,'HP'],['射速',weapon.rpm,'RPM'],
   ['射程',weapon.range,'m'],['弹药容量',weapon.capacity,'发']
  ]:missile?[
   ['爆炸伤害',missile.damage_total,'HP'],['追踪信号',missile.signature_type,''],
   ['最小锁定距离',missile.lock_range_min,'m'],['最大锁定距离',missile.lock_range_max,'m'],
   ['锁定时间',missile.lock_time,'s'],['飞行速度',missile.speed,'m/s'],
   ['飞行距离',missile.flight?.range,'m'],['爆炸半径',missile.explosion_radius_max,'m']
  ]:[];
  for(const [name,value,unit] of metrics){
   if(value==null)continue;
   const amount=typeof value==='number'?new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2,notation:Math.abs(value)>=10000?'compact':'standard'}).format(value):tr(value);
   cells.unshift('<div><small>'+e(name)+'</small><strong>'+e(amount)+' '+unit+'</strong></div>');
  }
  target.innerHTML='<div class="fusion-craft-status">'+(item.recipes.length?'可制造':'不可制造')+'</div><div class="fusion-item-overview">'+(item.thumbnail?'<img src="'+e(item.thumbnail)+'" alt="'+e(item.name)+'">':'')+'<details><summary>物品介绍</summary><p>'+e(item.description)+'</p></details></div><details class="fusion-base-details"><summary>基础属性 · 未强化</summary><div class="fusion-item-stats">'+cells.join('')+'</div></details><div id="fusion-quality-summary"></div>';
  craftCenter.hidden=!item.recipes.length;
  craftCenter.innerHTML=item.recipes.length?'<p class="empty">正在整理制造材料与品质…</p>':'';
  resources.hidden=false;
  acquisition.innerHTML='<div id="fusion-purchases" class="fusion-purchase-details"></div><div id="fusion-blueprint-sources"></div><div class="fusion-other-sources"></div>';
  const blueprintTarget=$('#fusion-blueprint-sources'),otherSources=$('.fusion-other-sources');
  const sourceRequests=Promise.all([
   renderPurchases(item.slug,$('#fusion-purchases')),
   installAcquisition(item.slug,otherSources,{includePurchases:false,title:'其他来源'}),
   augmentExchanges(item.uuid,otherSources)
  ]);
  if(item.recipes.length){
   const data=await api('/api/industry/node/'+encodeURIComponent(chosenRecipe||item.recipes[0].id));
   if(!valid())return;
   if(data.product&&item.thumbnail)data.product.thumbnail=item.thumbnail;
   const existingQuality=qualityItem?.recipeId===data.node.id?qualityItem:null;
   await renderCrafting(data,craftCenter,{
    embedded:true,blueprintTarget,initialCount:1,qualityState,selectedAspectKeys:existingQuality?.selectedAspectKeys,
    reload:()=>showItem(),
    onQuality:(factors,state,selection)=>{
     if(!valid()||!target.isConnected)return;
     qualityState=state;
     qualityItem={...applyQuality(item,factors),recipeId:data.node.id,selectedAspectKeys:selection?.keys};
     const out=$('#fusion-quality-summary');
     out.innerHTML='<h3>制造后属性 · 实时预览</h3><table class="fusion-quality-table"><thead><tr><th>属性</th><th>基础</th><th>品质增减</th></tr></thead><tbody>'+
      qualityItem.quality.changes.filter(value=>!value.path.endsWith('max_shield_health')).map(value=>'<tr><td>'+e(tr(value.key))+'</td><td>'+fmt(value.base)+
       '</td><td class="insight-quality-delta" data-direction="'+(value.value>value.base?'up':'down')+'">'+(value.value>value.base?'+':'−')+fmt(Math.abs(value.value-value.base))+'</td></tr>').join('')+
      '</tbody></table>'+(!qualityItem.quality.changes.length?'<p>当前品质与基础参数一致。</p>':'')+
      '<small>依据 Wiki 配方分段曲线，同属性倍率相乘。</small>'+
      (qualityItem.quality.unmapped.length?'<p>仅展示倍率，尚未映射成品字段：'+qualityItem.quality.unmapped.map(key=>e(tr(key))+' ×'+fmt(factors[key])).join('、')+'</p>':'');
    }
   });
  }
  await sourceRequests;
 }

 for(const button of categoryButtons){
  button.onclick=async()=>{
   if(primary===button.dataset.primary)return;
   ++itemTicket;
   primary=button.dataset.primary;
   secondary='';tertiary='';page=1;itemSlug='';currentItem=null;
   showCategory();
   await load();
  };
 }
 form.onsubmit=event=>event.preventDefault();
 form.elements.secondary.onchange=()=>{
  secondary=form.elements.secondary.value;tertiary='';page=1;
  void load();
 };
 form.elements.tertiary.onchange=()=>{
  tertiary=form.elements.tertiary.value;page=1;
  void load();
 };
 $('#fusion-export').onclick=async()=>{
  const button=$('#fusion-export'),status=$('#fusion-export-status');
  button.disabled=true;
  status.textContent='正在生成快照…';
  try{
   const target=$('#fusion-export-scope').value==='details'?$('.fusion-details'):$('.fusion-page');
   const name='DSA-'+(currentItem?.name||'装备')+'-'+new Date().toISOString().slice(0,10);
   const result=await saveSnapshot(target,name,{chooseLocation:$('#fusion-save-method').value==='choose'});
   status.textContent=result.cancelled?'已取消保存':result.saved?'PNG 已保存':'已下载 PNG；也可通过浏览器下载设置选择位置';
   if(result.preview){
    const link=document.createElement('a');
    link.href=result.preview;
    link.target='_blank';
    link.rel='noopener';
    link.textContent='预览 / 图片另存为 ↗';
    link.className='fusion-export-preview';
    status.append(document.createElement('br'),document.createTextNode(result.width+' × '+result.height+' px · '+(result.bytes/1048576).toFixed(2)+' MB · '+result.type),document.createElement('br'),link);
   }
  }catch(error){
   status.textContent='导出失败：'+error.message;
  }finally{
   button.disabled=false;
  }
 };

 let linkedItem;
 const recipeLink=params.get('selected')||(!itemSlug?chosenRecipe:'');
 if(recipeLink.startsWith('recipe-')){
  try{
   const data=await api('/api/industry/node/'+encodeURIComponent(recipeLink)+'?detail=base');
   if(catalogTicket)return;
   if(data.node.output?.slug){
    linkedItem=await api('/api/workshop/item/'+encodeURIComponent(data.node.output.slug));
    if(catalogTicket)return;
    if(!hasCategory&&linkedItem.profile.personal_weapon)primary='fps';
    if(!hasCategory&&/^Char_Armor/.test(linkedItem.type||''))primary='armor';
    itemSlug=linkedItem.slug;
    chosenRecipe=recipeLink;
    view='craft';
   }
  }catch{}
 }
 if(catalogTicket)return;
 showCategory();
 await load({allowDirectItem:!!itemSlug,linkedItem});
}

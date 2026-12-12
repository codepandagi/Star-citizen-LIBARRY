import {importInventory} from './inventory-model.js';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Exact SKU alias: CIG upgrade_api SKU 18854 belongs to Sabre Firebird (MSRP 185).
// Preserve the subscriber SKU in notes; never strip arbitrary edition suffixes.
export const rsiSkuAliases={
 'Sabre Firebird Imperator Subscribers Edition':'Sabre Firebird',
 'Constellation Phoenix':'Constellation Mk IV Phoenix',
 'Constellation Mk IV Phoenix Emerald':'Constellation Phoenix Emerald',
 'RSI Constellation Mk IV Phoenix Emerald':'Constellation Phoenix Emerald',
 'Constellation Phoenix Emerald Edition':'Constellation Phoenix Emerald'
};
const skuKey=name=>String(name??'').trim().replace(/\s+/g,' ').toLowerCase();
const skuAliases=new Map(Object.entries(rsiSkuAliases).map(([name,target])=>[skuKey(name),target]));
const upgradePrefix=/^(?:Ship\s+)?Upgrades?\s*[-–—:]\s*/i;
const upgradeType=/\s+(?:[-–—]\s*)?\(?(Warbond(?:\s+Edition)?|WB|Standard\s+Edition)\)?\s*$/i;
const pledgeItems=row=>(row.items||[]).filter(item=>typeof item?.name==='string'&&item.name.trim())
 .map(item=>({name:item.name.trim(),kind:typeof item.kind==='string'?item.kind.trim():''}));
const isShip=item=>/\b(?:ship|vehicle)s?\b/i.test(item.kind)&&!/\b(?:paint|upgrade|skin|livery|insurance)\b/i.test(item.kind);
const isInsurance=item=>/\binsurance\b/i.test(item.kind||item.name);
// A pledge title is not a safe model fallback: applied upgrades can leave the
// original purchase title unchanged. Missing ship contents must remain unknown.
function isShipPledgeTitle(title,catalog){
 title=title.trim();
 if(/^(?:Standalone\s+(?:Ships?|Vehicles?)|(?:Ship|Vehicle)\s+Package)\b/i.test(title))return true;
 const name=title.replace(/^Standalone(?:\s*[-:]\s*|\s+)/i,'').trim();
 return name!==title&&catalog.ships.some(ship=>ship.name===name);
}
function verifiedBuybackQuote(row){
 const quote=row.buyback_quote;
 if(!quote||quote.source_kind!=='rsi_buyback_detail'||!Number.isFinite(quote.amount)||quote.amount<0||quote.amount>100000||
    typeof quote.currency!=='string'||!/^[A-Z]{3}$/.test(quote.currency)||
    !['before_tax','tax_included','unknown'].includes(quote.tax_basis)||!Number.isFinite(Date.parse(quote.checked_at)))return null;
 let url;
 try{url=new URL(quote.source_url);}catch{return null;}
 const pledge=url.pathname.match(/^\/(?:en\/)?pledge\/buyback\/(\d+)\/?$/)?.[1];
 if(url.origin!=='https://robertsspaceindustries.com'||pledge!==row.id||url.username||url.password)return null;
 return {amount:quote.amount,currency:quote.currency,tax_basis:quote.tax_basis,source_kind:quote.source_kind,source_url:url.origin+url.pathname,checked_at:quote.checked_at};
}
const buybackPlanningPrice=quote=>quote?.currency==='USD'&&quote.tax_basis==='before_tax'?quote.amount:null;
const buybackReference=(row,quote)=>quote?.currency==='USD'?quote.amount:Number.isFinite(row.pledge)&&row.pledge>=0?row.pledge:null;

export function explicitRSIInsurance(row,{highestItem=false}={}){
 const terms=new Set();
 const pattern=/\bLTI\b|\blife[\s-]*time\s+insurance\b|\b(\d{1,4})\s*[-–—]?\s*(months?|years?)\s+insurance\b|\binsurance\s*[:\-–—]?\s*(\d{1,4})\s*[-–—]?\s*(months?|years?)\b/gi;
 function collect(text){
  if(typeof text!=='string')return;
  for(const match of text.matchAll(pattern)){
   if(/^(?:LTI|life)/i.test(match[0]))terms.add('LTI');
   else{
    const count=Number(match[1]||match[3]),unit=match[2]||match[4];
    if(count>0)terms.add(count*(/^year/i.test(unit)?12:1)+'月');
   }
  }
 }
 for(const item of row.items||[]){
  const text=[item?.name,item?.kind].filter(value=>typeof value==='string').join(' ');
  if(!highestItem||/\binsurance\b/i.test(text))collect(text);
 }
 // RSI can retain both the original and applied-upgrade insurance in My Hangar.
 if(highestItem&&terms.size){
  if(terms.has('LTI'))return 'LTI';
  return Math.max(...Array.from(terms,term=>parseInt(term,10)))+'月';
 }
 collect(row.title);
 return terms.size===1?[...terms][0]:null;
}

export function matchRSISnapshot(snapshot,catalog){
 if(snapshot?.schema!==1||snapshot.source!=='RSI My Hangar'||snapshot.complete!==true||!Array.isArray(snapshot.rows)||snapshot.rows.length>10000||!Number.isFinite(Date.parse(snapshot.checked_at))||!/^[a-f0-9]{64}$/.test(snapshot.account_hash||''))throw Error('不是完整的 RSI 机库快照');
 if(snapshot.bay==='all'){
  if(!Array.isArray(snapshot.bays)||snapshot.bays.length!==2||!['hangar','buyback'].every(b=>snapshot.bays.includes(b))||snapshot.rows.some(r=>!r||!['hangar','buyback'].includes(r.bay)))throw Error('机库与回购尚未全部读取');
  const bays=['hangar','buyback'].map(bay=>({...matchRSISnapshot({...snapshot,bay,bays:undefined,rows:snapshot.rows.filter(row=>row.bay===bay)},catalog),bay}));
  return {
   bays,accepted:bays.flatMap(bay=>bay.accepted),fleet:bays.flatMap(bay=>bay.fleet),
   issues:bays.flatMap(bay=>bay.issues),unmatched:bays.flatMap(bay=>bay.unmatched),
   unclassifiedBuybacks:bays.flatMap(bay=>bay.unclassifiedBuybacks),
   unclassifiedBuybackRows:bays.flatMap(bay=>bay.unclassifiedBuybackRows),
   checked_at:snapshot.checked_at,account_hash:snapshot.account_hash
  };
 }
 if(snapshot.bay!==undefined&&!['hangar','buyback'].includes(snapshot.bay))throw Error('无法识别的 RSI 资产分类');
 const ids=new Set();
 for(const row of snapshot.rows){
  if(!row||typeof row.id!=='string'||!row.id.trim()||typeof row.title!=='string'||!row.title.trim()||(row.items!==undefined&&!Array.isArray(row.items)))throw Error('RSI 条目不完整，原库存未覆盖');
  if(ids.has(row.id))throw Error('RSI 条目重复，原库存未覆盖');
  ids.add(row.id);
 }
 const isBuyback=snapshot.bay==='buyback';
 const input=[],unmatched=[],contentIssues=[],hangarOther=new Map();
 const unclassifiedCards=new Map(),quotes=new Map(),insurances=new Map(),pledges=new Map();
 const names=new Map();
 for(const ship of catalog.ships){
  const key=skuKey(ship.name);
  names.set(key,names.has(key)?null:ship);
 }
 const resolve=name=>names.get(skuKey(name))?.name||names.get(skuKey(skuAliases.get(skuKey(name))))?.name||name;
 for(const [sourceIndex,row] of snapshot.rows.entries()){
  const isBuybackCard=isBuyback&&row.layout==='buyback-card';
  const quote=isBuyback?verifiedBuybackQuote(row):null;
  const price=isBuyback?buybackPlanningPrice(quote):row.pledge;
  const reference=isBuyback?buybackReference(row,quote):row.pledge;
  const add=(entry,insurance=explicitRSIInsurance(row))=>{
   input.push({...entry,insurance});
   insurances.set(entry.id,insurance);
   pledges.set(entry.id,row);
   if(quote)quotes.set(entry.id,quote);
  };
  const title=row.title.trim();
  const itemDetails=pledgeItems(row);
  const remember=(items,reason='',review_kind=null)=>hangarOther.set(row.id,{id:row.id,title:row.title,items,reason,review_kind});
  const upgradeTitle=title.replace(upgradePrefix,'');
  const explicitType=upgradeTitle.match(upgradeType);
  const upgrade=upgradeTitle===title?null:upgradeTitle.replace(upgradeType,'').match(/^(.+?)\s+(?:to|→|->)\s+(.+)$/i);
  const costbasis=isBuyback?(quote?'RSI 回购详情报价':''):'RSI 机库金额 · 用户确认的实际累计成本';
  if(upgrade){
   const from=resolve(upgrade[1]),to=resolve(upgrade[2]);
   const aliased=from!==upgrade[1]||to!==upgrade[2];
   add({
    id:row.id,from,to,price,referencevalue:reference,
    referencekind:isBuyback?'RSI 回购页面金额':'RSI 机库融船参考价值',costbasis,
    type:/^(?:Warbond|WB)/i.test(explicitType?.[1]||'')?'WB':explicitType?'CCU':'UNKNOWN',
    quantity:1,note:'RSI 机库同步 · '+snapshot.checked_at+(aliased?' · 原始 SKU：'+row.title:'')
   });
   if(!isBuyback){
    const extras=itemDetails.filter(item=>!isInsurance(item)&&!/^\s*(?:ship\s+)?upgrades?\s*$/i.test(item.kind)&&!upgradePrefix.test(item.name));
    if(extras.length)remember(extras);
   }
   continue;
  }
  if(upgradeTitle!==title){
   if(isBuyback)unclassifiedCards.set(row.id,row);
   else{unmatched.push(row.title);remember(itemDetails,'升级方向待核对','upgrade');}
   continue;
  }
  const ships=itemDetails.filter(isShip);
  if(!ships.length&&isBuybackCard){
   // A buy-back card describes the original pledge. Only an explicit,
   // unique standalone model is enough to classify a card without items.
   const modelName=row.title.trim().match(/^Standalone\s+(?:Ships?|Vehicles?)\s*[-–—]\s*(.+)$/i)?.[1].trim();
   const models=modelName?catalog.ships.filter(ship=>ship.name===resolve(modelName)):[];
   if(models.length===1)ships.push({name:models[0].name});
   else unclassifiedCards.set(row.id,row);
  }else if(!ships.length&&isShipPledgeTitle(row.title,catalog)){
   const reason='船体礼包未读取到船体内容';
   contentIssues.push({row:sourceIndex+1,pledge_id:row.id,reason:reason+'：'+row.title});
   if(!isBuyback)remember(itemDetails,reason,'ship');
  }
  if(!isBuyback&&!hangarOther.has(row.id)){
   const extras=itemDetails.filter(item=>!isShip(item)&&!isInsurance(item));
   if(!ships.length||extras.length)remember(extras);
  }
  if(!ships.length){
   if(isBuyback)unclassifiedCards.set(row.id,row);
   continue;
  }
  const insurance=explicitRSIInsurance(row,{highestItem:!isBuyback&&ships.length===1});
  for(const [index,item] of ships.entries())add({
   id:row.id+':'+index,name:resolve(item.name),type:'ship',quantity:1,
   price:ships.length===1?price:null,costbasis,bundlecount:ships.length,
   referencevalue:reference,referencekind:isBuyback?'RSI 回购页面金额':ships.length===1?'叠船后实际累计成本':'多船礼包整体实际成本',
   pledgetitle:row.title
  },insurance);
 }
 const result=importInventory(JSON.stringify(input),catalog,{ownedDirections:!isBuyback}),issues=[];
 for(const issue of result.issues){
  const entry=input[issue.row-1],pledge=pledges.get(entry?.id);
  if(isBuyback&&pledge)unclassifiedCards.set(pledge.id,pledge);
  else{
   issues.push({...issue,pledge_id:pledge?.id,from:entry?.from,to:entry?.to});
   if(pledge)hangarOther.set(pledge.id,{id:pledge.id,title:pledge.title,items:pledgeItems(pledge),reason:issue.reason,
    review_kind:entry.type==='ship'?'ship':'upgrade'});
  }
 }
 const isClassified=entry=>!unclassifiedCards.has(pledges.get(entry.id)?.id);
 const attachMetadata=entry=>({...entry,pledge_title:pledges.get(entry.id)?.title||entry.pledge_title,
  insurance:insurances.get(entry.id)??null,...(quotes.has(entry.id)?{buyback_quote:quotes.get(entry.id)}:{})});
 const unclassifiedBuybackRows=[...unclassifiedCards.values()].map(row=>{
  const quote=verifiedBuybackQuote(row);
  return {id:row.id,title:row.title,price:buybackPlanningPrice(quote),reference_value:buybackReference(row,quote),buyback_quote:quote};
 });
 return {
  ...result,accepted:result.accepted.filter(isClassified).map(attachMetadata),fleet:result.fleet.filter(isClassified).map(attachMetadata),
  issues:[...issues,...contentIssues],unmatched,hangarOther:[...hangarOther.values()],
  unclassifiedBuybacks:unclassifiedBuybackRows.map(row=>row.title),unclassifiedBuybackRows,
  observed_pledge_ids:[...ids],checked_at:snapshot.checked_at,account_hash:snapshot.account_hash
 };
}
const LOCAL_DSA_ORIGIN='http://127.0.0.1:8080';
const HOSTED_DSA_ORIGIN='http://39.96.114.134:8089';
const OFFICIAL_DSA_ORIGIN='https://scdsa.wiki';
const EXTENSION_REQUEST='DSA_RSI_EXTENSION_V2_REQUEST';
const EXTENSION_RESPONSE='DSA_RSI_EXTENSION_V2';
const messageText=(message,fallback)=>typeof message==='string'&&message.trim()?message.trim().slice(0,500):fallback;
const requestId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');

const extensionMessages={
 '正在连接 RSI 机库…':'Connecting to RSI My Hangar…',
 '正在读取 RSI 机库与回购…':'Reading RSI hangar and buybacks…',
 '请在同一浏览器中手动打开已登录的 RSI My Hangar 标签，再点同步。原库存已保留。':'Open My Hangar in the same browser profile, sign in, and scan again. Your inventory was kept.',
 '请手动刷新已打开的 RSI My Hangar 标签，再点同步。原库存已保留。':'Refresh the open My Hangar tab and scan again. Your inventory was kept.',
 '请在 RSI My Hangar 登录，保留该标签后再点击同步。原库存已保留。':'Sign in to RSI My Hangar, leave the tab open, and scan again. Your inventory was kept.',
 'RSI 机库标签未能开始读取，请在已打开的机库刷新后重试。原库存已保留。':'The scan could not start. Refresh My Hangar and try again. Your inventory was kept.',
 'RSI 机库标签已关闭，原库存已保留。':'My Hangar was closed. Your inventory was kept.',
 'RSI 机库标签已刷新或离开，请返回机库后重试。原库存已保留。':'My Hangar was refreshed or left during sync. Return to it and try again. Your inventory was kept.',
 'RSI 未返回完整的机库与回购。原库存已保留。':'RSI returned an incomplete hangar and buyback list. Your inventory was kept.',
 '扩展连接已中断。请在扩展管理页重新加载 DSA RSI 只读机库同步，再刷新本页和 RSI My Hangar。原库存已保留。':'The extension disconnected. Reload it and refresh this page and My Hangar. Your inventory was kept.',
 '扩展连接已断开，请重试。原库存已保留。':'The extension disconnected. Try again. Your inventory was kept.',
 '同步等待超时，请重新连接。原库存已保留。':'Sync timed out. Reconnect and try again. Your inventory was kept.'
};

function englishSyncMessage(message,fallback){
 if(Object.hasOwn(extensionMessages,message))return extensionMessages[message];
 const page=message.match(/^(机库|回购)已读取 (\d+) 条 · 第 (\d+) 页$/);
 if(page)return `${page[1]==='机库'?'Hangar':'Buybacks'} · ${page[2]} entries read · Page ${page[3]}`;
 const quotes=message.match(/^正在读取回购页面报价 · (\d+) 条$/);
 if(quotes)return `Reading buyback quotes · ${quotes[1]} entries`;
 return message&&!/[\u3400-\u9fff]/.test(message)?message:fallback;
}

export function installRSISync(catalog,inventory){
 const host=document.querySelector('#wb');
 if(!host)return;
 const english=document.documentElement?.lang==='en';
 const t=(zh,en)=>english?en:zh;
 const syncMessage=(message,zh,en)=>english?englishSyncMessage(messageText(message,''),en):messageText(message,zh);
 const origin=location.origin;
 const ccuPath=/^\/ccu\/?$/.test(location.pathname);
 const hosted=origin===HOSTED_DSA_ORIGIN&&location.pathname==='/ccu';
 const official=origin===OFFICIAL_DSA_ORIGIN&&ccuPath;
 const extension=location.protocol==='chrome-extension:'&&location.pathname==='/inventory.html';
 const supported=hosted||official||extension||origin===LOCAL_DSA_ORIGIN&&ccuPath;
 const action=hosted?t('打开 RSI 库存同步','Open RSI Inventory Sync'):t('识别并同步','Scan and sync');
 // The sync is one folded bar of the hangar page; its main button sits in the page title next to the export
 // button (user's reference, 2026-12-10). Where that page is not present the bar carries the button itself.
 const slot=host.querySelector?.('[data-hangar-sync]'),actionSlot=host.querySelector?.('[data-hangar-sync-action]');
 const startButton=`<button type="button" class="button primary" id="rsi-sync-start">${action}</button>`;
 const checking=t('正在检测 RSI 同步扩展…','Checking for the RSI Sync extension…'),unavailable=t('此访问地址未启用 RSI 同步。','RSI sync is unavailable at this address.');
 const bar=`<details class="hangar-bar hangar-sync" id="rsi-sync-box"><summary><span>${t('同步 RSI 全部资产','Sync RSI Inventory')} / ${t('安装或更新扩展','Install or update the extension')}</span><small class="hangar-brief" id="rsi-sync-brief">${supported?checking:unavailable}</small></summary><div class="hangar-bar-body">
   ${supported?`<p>${t('完整读取机库与回购后，自动分类船体、升级包和回购记录。资产保存在当前浏览器。','Sync ships, upgrades, and buyback entries from RSI. Your inventory is saved in this browser.')}</p>
<p>${hosted?t('在同一个桌面 Edge 或 Chrome 中安装扩展，点击下方按钮打开库存工作区。同步和库存规划在扩展页完成。','Install the extension in desktop Edge or Chrome, then open Inventory Sync below to scan your hangar and plan upgrades.'):t('在同一个桌面 Edge 或 Chrome 中，登录 RSI 并保持 My Hangar 标签页打开，再点击「识别并同步」。','Sign in to RSI in the same desktop Edge or Chrome profile. Leave My Hangar open, then select Scan and sync.')}</p>
   <div class="actions">${actionSlot?'':startButton}
<button type="button" class="button" id="rsi-sync-cancel" hidden>${t('取消同步','Cancel sync')}</button>
${extension?`<a class="button" href="https://robertsspaceindustries.com/en/account/pledges" target="_blank" rel="noopener noreferrer">${t('打开 RSI My Hangar','Open RSI My Hangar')}</a>`:`<a class="button" href="/rsi-bridge.zip" download>${t('下载 RSI 同步扩展','Download RSI Sync Extension')}</a>`}</div>}
${extension?'':`<details><summary>${t('安装或更新扩展','Install or update the extension')}</summary><p>${t('解压下载的文件。在 <code>edge://extensions</code> 或 <code>chrome://extensions</code> 启用开发人员模式，选择「加载解压缩的扩展」，选中含 <code>manifest.json</code> 的目录。更新时覆盖原扩展目录并点「重新加载」，然后刷新 DSA 和 My Hangar 标签。','Unzip the download. Open <code>edge://extensions</code> or <code>chrome://extensions</code>, enable Developer mode, select Load unpacked, and choose the folder containing <code>manifest.json</code>. To update, replace the existing extension files, select Reload, then refresh both DSA and My Hangar.')}</p></details>`}
${official?`<details><summary>${t('RSI 提示「规划页未确认保存」','RSI says the planner did not confirm the save')}</summary><p>${t('这是旧同步书签的提示。请在同一个浏览器配置中打开','This message comes from the old sync bookmarklet. In the same browser profile, open')} <a href="https://scdsa.wiki/ccu?tab=wb">${t('CCU / WB 查询 → 我的 WB / CCU 报价','CCU / WB Planner → My WB / CCU Quotes')}</a>${t('，保留已登录的 RSI My Hangar 标签，再点击「识别并同步」。显示「库存已保存」后即可切换到「升级规划器」。','. Keep the signed-in My Hangar tab open and select Scan and sync. Once your inventory is saved, you can switch to Upgrade Planner.')}</p></details>`:''}
   <p id="rsi-sync-status" role="status">${checking}</p>`:`<p>${unavailable}</p>`}
   <div id="rsi-sync-preview"></div>
 </div></details>`;
 if(slot){slot.innerHTML=bar;if(actionSlot)actionSlot.innerHTML=startButton;}else host.insertAdjacentHTML('afterbegin',bar);

 if(new URLSearchParams(location.search).get('tab')==='wb')queueMicrotask(()=>document.querySelector('[data-tab="wb"]')?.click());
 if(!supported)return;
 const status=document.querySelector('#rsi-sync-status');
 const preview=document.querySelector('#rsi-sync-preview');
 const start=document.querySelector('#rsi-sync-start');
 const cancel=document.querySelector('#rsi-sync-cancel');
 // The folded bar shows the first clause of the status on its title; the whole message is inside it.
 const brief=document.querySelector('#rsi-sync-brief');
 const show=message=>{status.textContent=message;brief.textContent=String(message||'').split(/。| · /)[0].replace(/\.\s.*$/,'').trim();};
 const helloId=requestId();
 const post=(type,id)=>window.postMessage({channel:EXTENSION_REQUEST,type,requestId:id},origin);
 const updateRequired=t('请更新 RSI 同步扩展至 2.3.7 或更新版本。下载并覆盖原目录，在扩展管理页点「重新加载」，再刷新本页和 RSI My Hangar。','Update RSI Sync to version 2.3.7 or later. Replace the extension files, reload it in your browser’s extension manager, then refresh this page and My Hangar.');
 const missing=english?(extension
  ?'The extension is not responding. Reload DSA RSI Sync in your browser’s extension manager, then refresh this page.'
  :`RSI Sync was not detected. Enable the extension in your browser’s extension manager, then refresh this page.`):extension?'扩展后台未响应。请在扩展管理页重新加载 DSA RSI 只读机库同步，再刷新此页。'
  :`未检测到 RSI 同步扩展。请在当前浏览器的扩展管理页确认 DSA RSI 只读机库同步已启用且无报错，再刷新此页。`;
 let active=null,ready=false,needsUpdate=false,discoveryTimer;

 function finish(message){
  clearTimeout(active?.timer);
  active=null;
  start.disabled=false;
  cancel.hidden=true;
  show(message);
 }

 function applySnapshot(snapshot){
  if(snapshot?.bay!=='all')return t('读取结果未包含完整的机库与回购。原库存已保留。','The scan returned an incomplete hangar and buyback list. Your inventory was kept.');
  let pending;
  try{
   pending=matchRSISnapshot(snapshot,catalog);
   const saved=inventory.replaceFromRSI({...pending,bay:'all'});
   const count=saved?.hangarOther?.filter(row=>row.reason).length??0;
   if(count){
    preview.innerHTML=`<p><a href="#inventory-review-section">${t(`填写待核对条目（${count}）`,`Review unmatched entries (${count})`)}</a></p>`;
    preview.querySelector('a').onclick=()=>{document.querySelector('#inventory-review-section').open=true;};
   }
  }catch(error){
   return syncMessage(error?.message,'未能处理 RSI 扫描结果。原库存已保留。','The RSI scan could not be saved. Your inventory was kept.');
  }
  window.dispatchEvent(new CustomEvent('dsa-hangar-synced',{detail:{bay:'all'}}));
  const hangar=pending.bays.find(bay=>bay.bay==='hangar');
  const buyback=pending.bays.find(bay=>bay.bay==='buyback');
  const buybackCount=buyback.observed_pledge_ids.length;
  if(english)return `Sync complete. Inventory saved · ${hangar.accepted.length} upgrade entries · ${hangar.fleet.length} ship entries · ${buybackCount} buyback entries · ${pending.checked_at.slice(0,10)}`;
  return `自动同步完成，库存已保存 · 机库 ${hangar.accepted.length} 条升级包、${hangar.fleet.length} 条船体 · 回购 ${buybackCount} 条 · ${pending.checked_at.slice(0,10)}`;
 }

 function onMessage(event){
  if(event.source!==window||event.origin!==origin||event.data?.channel!==EXTENSION_RESPONSE)return;
  const {type,requestId:id,message,snapshot,error}=event.data;
  if(type==='READY'&&id===helloId){
   if(event.data.supportsToolbarSync!==true){
    if(!ready){
     needsUpdate=true;
     if(!active)show(updateRequired);
    }
    return;
   }
   clearTimeout(discoveryTimer);
   needsUpdate=false;
   if(!ready&&!active)show(hosted?t('已连接 RSI 同步扩展。可打开库存工作区。','RSI Sync is connected. You can open the inventory workspace.'):t('已连接 RSI 同步扩展。请保持已登录的 My Hangar 标签页打开。','RSI Sync is connected. Leave the signed-in My Hangar tab open.'));
   ready=true;
   return;
  }
  if(!active||id!==active.id)return;
  if(hosted){
   if(type==='OPENED')finish(t('已打开 RSI 库存工作区。','RSI inventory workspace opened.'));
   if(type==='RESULT'&&typeof error==='string')finish(syncMessage(error,'库存工作区未能打开，请更新扩展后重试。','Could not open the inventory workspace. Update the extension and try again.'));
   return;
  }
  if(type==='PROGRESS'){
   ready=true;
   // Older extensions report this before My Hangar has acknowledged the request.
   if(message!=='正在连接 RSI 机库…'){
    clearTimeout(active.timer);
    active.timer=setTimeout(()=>{
     post('CANCEL',id);
     finish(t('同步超时，请重试。原库存已保留。','Sync timed out. Try again. Your inventory was kept.'));
    },15*60*1000);
   }
   show(syncMessage(message,'正在读取 RSI 机库和回购…','Reading RSI hangar and buybacks…'));
  }else if(type==='RESULT'){
   finish(snapshot?applySnapshot(snapshot):syncMessage(error,'RSI 同步失败。原库存已保留。','RSI sync failed. Your inventory was kept.'));
  }
 }
 window.addEventListener('message',onMessage);

 function discover(attempt=0){
  if(ready)return;
  post('HELLO',helloId);
  if(attempt<4)discoveryTimer=setTimeout(()=>discover(attempt+1),700);
  else if(!active)show(needsUpdate?updateRequired:missing);
 }
 discover();

 start.onclick=event=>{
  if(active||event?.isTrusted===false)return;
  preview.replaceChildren();
  const box=document.querySelector('#rsi-sync-box');
  if(box)box.open=true;
  if(needsUpdate&&!ready){
   show(updateRequired);
   return;
  }
  const id=requestId();
  active={id,timer:setTimeout(()=>{
   if(!hosted)post('CANCEL',id);
   const timeout=hosted?t('打开库存工作区超时，请刷新此页后再试。','Opening the inventory workspace timed out. Refresh this page and try again.')
    :t('连接 RSI 机库超时。请刷新已登录的 RSI My Hangar 标签，再点识别并同步。原库存已保留。','Connection to My Hangar timed out. Refresh the signed-in RSI tab and scan again. Your inventory was kept.');
   finish(ready?timeout:needsUpdate?updateRequired:missing);
  },10000)};
  start.disabled=true;
  cancel.hidden=hosted;
  show(hosted?t('正在打开库存工作区…','Opening the inventory workspace…'):t('正在连接 RSI 同步扩展…','Connecting to the RSI Sync extension…'));
  if(!ready)post('HELLO',helloId);
  post(hosted?'OPEN':'SYNC',id);
 };
 cancel.onclick=()=>{
  if(!active)return;
  post('CANCEL',active.id);
  finish(t('已取消同步。原库存已保留。','Sync cancelled. Your inventory was kept.'));
 };
 window.addEventListener('pagehide',event=>{
  if(event.persisted)return;
  clearTimeout(discoveryTimer);
  clearTimeout(active?.timer);
  window.removeEventListener('message',onMessage);
 },{once:true});
}

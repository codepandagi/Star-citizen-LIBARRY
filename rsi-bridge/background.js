const VERSION=chrome.runtime.getManifest().version;
const DSA_ORIGIN='http://127.0.0.1:8080';
const OFFICIAL_DSA_ORIGIN='https://scdsa.wiki';
const PUBLIC_DSA_ORIGIN='http://39.96.114.134:8089';
const RSI_ORIGIN='https://robertsspaceindustries.com';
const INVENTORY_PAGE=chrome.runtime.getURL('inventory.html');
const INVENTORY_PORT='DSA_RSI_INVENTORY';
const PENDING='dsa-rsi-pending';
const LIFETIME=15*60*1000;
const dsaPath=/^\/ccu\/?$/;
const rsiPath=/^\/(?:en\/)?account\/pledges\/?$/;
const nonce=value=>typeof value==='string'&&/^[a-f0-9]{32}$/.test(value);

function matches(url,origin,path){
 try{const parsed=new URL(url);return parsed.origin===origin&&!parsed.username&&!parsed.password&&path.test(parsed.pathname);}
 catch{return false;}
}
const dsa=url=>matches(url,DSA_ORIGIN,dsaPath)||matches(url,OFFICIAL_DSA_ORIGIN,dsaPath);
const publicDSA=url=>matches(url,PUBLIC_DSA_ORIGIN,/^\/ccu$/);
const rsi=url=>matches(url,RSI_ORIGIN,rsiPath);
function inventory(url){
 try{
  const parsed=new URL(url);
  parsed.search='';
  parsed.hash='';
  return parsed.href===INVENTORY_PAGE;
 }catch{return false;}
}
function validSender(sender){
 return sender.id===chrome.runtime.id&&sender.frameId===0&&Number.isInteger(sender.tab?.id)&&!sender.tab.incognito&&
  typeof sender.documentId==='string'&&(!sender.documentLifecycle||sender.documentLifecycle==='active');
}

let queue=Promise.resolve();
const inventoryPorts=new Map();
function serialize(action){
 const result=queue.then(action);
 queue=result.catch(()=>{});
 return result;
}
const save=session=>chrome.storage.session.set({[PENDING]:session});
const clear=()=>chrome.storage.session.remove(PENDING);
async function getPending(){
 const session=(await chrome.storage.session.get(PENDING))[PENDING];
 if(!session||session.expires>Date.now())return session;
 await cancel(session);
}
async function sendToDSA(session,type,fields={}){
 try{
  const message={type,requestId:session.requestId,...fields};
  if(session.destination==='inventory'){
   const entry=inventoryPorts.get(session.dsaDocument);
   if(entry?.tabId!==session.dsaTab)return false;
   entry.port.postMessage(message);
   return true;
  }
  const result=await chrome.tabs.sendMessage(session.dsaTab,message,{documentId:session.dsaDocument});
  return result?.ok===true;
 }catch{return false;}
}
async function cancel(session){
 await clear();
 if(session.rsiDocument)await chrome.tabs.sendMessage(session.rsiTab,{type:'DSA_STOP_HANGAR',requestId:session.requestId},{documentId:session.rsiDocument}).catch(()=>{});
}

async function cancelRequester(requestId,sender,destination){
 const session=await getPending();
 if(session?.dsaTab===sender.tab.id&&session.dsaDocument===sender.documentId&&session.destination===destination&&session.requestId===requestId)await cancel(session);
 return {ok:true};
}

async function start(message,sender,destination){
 if(!nonce(message.requestId))throw Error('同步请求无效。');
 if(destination==='inventory'&&inventoryPorts.get(sender.documentId)?.tabId!==sender.tab.id)throw Error('扩展库存页连接未就绪，请刷新后重试。');
 const previous=await getPending();
 if(previous){
  const sameDocument=previous.dsaTab===sender.tab.id&&previous.dsaDocument===sender.documentId&&previous.destination===destination;
  if(sameDocument&&previous.requestId===message.requestId)return {ok:true};
  if(previous.dsaTab!==sender.tab.id||sameDocument)throw Error('另一项同步正在进行，请等待完成。');
  await cancel(previous);
 }
 const tabs=(await chrome.tabs.query({url:[RSI_ORIGIN+'/account/pledges*',RSI_ORIGIN+'/en/account/pledges*']}))
  .filter(tab=>Number.isInteger(tab.id)&&!tab.incognito&&rsi(tab.url));
 const tab=tabs.find(candidate=>candidate.windowId===sender.tab.windowId)||tabs[0];
 if(!tab)throw Error('请在同一浏览器中手动打开已登录的 RSI My Hangar 标签，再点同步。原库存已保留。');
 const session={requestId:message.requestId,dsaTab:sender.tab.id,dsaDocument:sender.documentId,destination,rsiTab:tab.id,rsiDocument:null,expires:Date.now()+LIFETIME};
 await save(session);
 try{
  const response=await chrome.tabs.sendMessage(tab.id,{type:'DSA_CHECK_READY',requestId:session.requestId},{frameId:0});
  if(!response?.ok||response.requestId!==session.requestId)throw Error();
 }catch{
  await clear();
  throw Error('请手动刷新已打开的 RSI My Hangar 标签，再点同步。原库存已保留。');
 }
 return {ok:true};
}

async function openInventory(windowId,params){
 const target=new URL(INVENTORY_PAGE);
 target.searchParams.set('tab','wb');
 for(const key of ['from','to']){
  const values=params?.getAll(key)||[];
  if(values.length===1&&/^\d{1,12}$/.test(values[0]))target.searchParams.set(key,values[0]);
 }
 await chrome.tabs.create({windowId,url:target.href});
 return {ok:true};
}

async function fromRSI(message,sender){
 const session=await getPending();
 if(!session||session.rsiTab!==sender.tab.id||session.requestId!==message.requestId)return {ignored:true};
 if(message.type==='RSI_READY'){
  if(session.rsiDocument===sender.documentId)return {ok:true};
  if(session.rsiDocument)return {ignored:true};
  session.rsiDocument=sender.documentId;
  await save(session);
  if(!await sendToDSA(session,'DSA_PROGRESS',{message:'正在读取 RSI 机库与回购…'})){
   await clear();
   return {ignored:true};
  }
  try{
   const response=await chrome.tabs.sendMessage(session.rsiTab,{type:'DSA_READ_HANGAR',requestId:session.requestId},{documentId:session.rsiDocument});
   if(!response?.ok)throw Error();
  }catch{
   await cancel(session);
   await sendToDSA(session,'DSA_RESULT',{error:'RSI 机库标签未能开始读取，请在已打开的机库刷新后重试。原库存已保留。'});
  }
  return {ok:true};
 }
 if(session.rsiDocument!==sender.documentId)return {ignored:true};
 if(message.type==='RSI_PROGRESS'){
  if(!await sendToDSA(session,'DSA_PROGRESS',{message:String(message.message||'').slice(0,500)}))await cancel(session);
  return {ok:true};
 }
 if(message.type==='RSI_LOGIN_REQUIRED'){
  await clear();
  await sendToDSA(session,'DSA_RESULT',{error:'请在 RSI My Hangar 登录，保留该标签后再点击同步。原库存已保留。'});
  return {ok:true};
 }
 if(message.type==='RSI_RESULT'){
  await clear();
  const {snapshot}=message;
  const bays=['hangar','buyback'];
  const valid=snapshot?.schema===1&&snapshot.complete===true&&snapshot.bay==='all'&&snapshot.source==='RSI My Hangar'&&
   /^[a-f0-9]{64}$/.test(snapshot.account_hash||'')&&Number.isFinite(Date.parse(snapshot.checked_at))&&
   Array.isArray(snapshot.bays)&&snapshot.bays.length===2&&bays.every(bay=>snapshot.bays.includes(bay))&&
   Array.isArray(snapshot.rows)&&snapshot.rows.length<=10000&&snapshot.rows.every(row=>row&&bays.includes(row.bay));
  await sendToDSA(session,'DSA_RESULT',valid?{snapshot}:{error:String(message.error||'RSI 未返回完整的机库与回购。原库存已保留。').slice(0,500)});
  return {ok:true};
 }
 return {ignored:true};
}

chrome.runtime.onMessage.addListener((message,sender,reply)=>{
 serialize(async()=>{
  if(!validSender(sender)||!message)return {ignored:true};
  if(publicDSA(sender.url)){
   if(message.type==='DSA_HELLO')return {version:VERSION};
   if(message.type==='DSA_OPEN'&&nonce(message.requestId))return openInventory(sender.tab.windowId,new URL(sender.url).searchParams);
   return {ignored:true};
  }
  if(dsa(sender.url)){
   if(message.type==='DSA_HELLO')return {version:VERSION};
   if(message.type==='DSA_START')return start(message,sender,'local');
   if(message.type==='DSA_CANCEL')return cancelRequester(message.requestId,sender,'local');
  }
  if(inventory(sender.url)&&message.type==='DSA_HELLO')return {version:VERSION};
  if(rsi(sender.url))return fromRSI(message,sender);
  return {ignored:true};
 }).then(reply,error=>reply({error:String(error.message||'无法启动同步。').slice(0,500)}));
 return true;
});

chrome.runtime.onConnect.addListener(port=>{
 const sender=port.sender;
 if(port.name!==INVENTORY_PORT||!sender||!validSender(sender)||!inventory(sender.url)){
  port.disconnect();
  return;
 }
 const {documentId,tab}=sender;
 const entry={port,tabId:tab.id};
 inventoryPorts.set(documentId,entry);
 port.onMessage.addListener(message=>{
  if(!['DSA_START','DSA_CANCEL'].includes(message?.type)||!nonce(message.requestId))return;
  void serialize(async()=>{
   if(inventoryPorts.get(documentId)!==entry)return;
   try{
    if(message.type==='DSA_START')await start(message,sender,'inventory');
    else await cancelRequester(message.requestId,sender,'inventory');
   }
   catch(error){
    if(inventoryPorts.get(documentId)===entry)port.postMessage({type:'DSA_RESULT',requestId:message.requestId,error:String(error.message||'无法启动同步。').slice(0,500)});
   }
  }).catch(()=>{});
 });
 port.onDisconnect.addListener(()=>{
  if(inventoryPorts.get(documentId)!==entry)return;
  inventoryPorts.delete(documentId);
  void serialize(async()=>{
   const session=await getPending();
   if(session?.destination==='inventory'&&session.dsaDocument===documentId&&session.dsaTab===tab.id)await cancel(session);
  }).catch(()=>{});
 });
});

chrome.action.onClicked.addListener(tab=>{
 if(!tab.incognito)return openInventory(tab.windowId);
});

chrome.runtime.onInstalled.addListener(()=>{
 // Older versions cached raw inventory in the extension. Site inventory is separate.
 void chrome.storage.local.remove('snapshot').catch(()=>{});
});

function disconnected(tabId,error){
 void serialize(async()=>{
  const session=await getPending();
  if(!session||(session.dsaTab!==tabId&&session.rsiTab!==tabId))return;
  await cancel(session);
  if(session.rsiTab===tabId)await sendToDSA(session,'DSA_RESULT',{error});
 }).catch(()=>{});
}

chrome.tabs.onRemoved.addListener(tabId=>disconnected(tabId,'RSI 机库标签已关闭，原库存已保留。'));
chrome.tabs.onUpdated.addListener((tabId,change)=>{
 if(change.status==='loading')disconnected(tabId,'RSI 机库标签已刷新或离开，请返回机库后重试。原库存已保留。');
});

import {lstat,open} from 'node:fs/promises';
import {homedir} from 'node:os';
import path from 'node:path';
import {setTimeout as wait} from 'node:timers/promises';
import {RSI_BOOKMARK_VERSION,scanRSIAssets} from './public/rsi-bookmark.js';

const origin='https://robertsspaceindustries.com';
const localOrigin='http://127.0.0.1:8080';
const lifetime=15*60*1000;
const approvalLifetime=90000;
const maximumFrame=24*1024*1024;
const browsers={
 edge:{name:'Edge',vendor:'Microsoft'},
 chrome:{name:'Chrome',vendor:'Google'}
};

async function readMarker(marker){
 const bytes=Buffer.alloc(257);
 let length;
 try{
  const entry=await lstat(marker);
  if(!entry.isFile()||entry.isSymbolicLink()||entry.size>=bytes.length)return null;
  const file=await open(marker,'r');
  try{({bytesRead:length}=await file.read(bytes,0,bytes.length,0));}
  finally{await file.close();}
 }catch{return null;}
 const match=/^([1-9][0-9]{0,4})\r?\n(\/devtools\/browser(?:\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})?)(?:\r?\n)?$/i.exec(bytes.subarray(0,length).toString('utf8'));
 return length<bytes.length&&match&&Number(match[1])<=65535&&match[0].length===length?match.slice(1):null;
}

async function probeEndpoint(port,socketPath,signal,probe){
 for(const host of ['127.0.0.1','[::1]']){
  signal.throwIfAborted();
  let response;
  try{response=await probe(`http://${host}:${port}/json/version`,{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(2500)])});}
  catch{continue;}
  await response.body?.cancel().catch(()=>{});
  // The browser's per-connection approval mode disables HTTP discovery.
  return response.status===404?`ws://${host}:${port}${socketPath}`:null;
 }
 signal.throwIfAborted();
 return null;
}

async function approvalEndpoint(browser,signal,{localAppData,fetch:probe=fetch}={}){
 const roots=localAppData===undefined?[process.env.LOCALAPPDATA,path.join(homedir(),'AppData','Local')]:[localAppData];
 const paths=[...new Set(roots.filter(root=>root&&path.isAbsolute(root)).map(root=>path.resolve(root)))].flatMap(root=>
  ['', ' Beta', ' Dev', ' SxS'].map(suffix=>path.join(root,browser.vendor,browser.name+suffix,'User Data','DevToolsActivePort')));
 const markers=(await Promise.all(paths.map(readMarker))).filter(Boolean);
 const candidates=new Map(markers.map(([port,socketPath])=>[port+socketPath,[port,socketPath]]));
 const endpoints=(await Promise.all([...candidates.values()].map(([port,socketPath])=>probeEndpoint(port,socketPath,signal,probe)))).filter(Boolean);
 if(endpoints.length===1)return endpoints[0];
 if(endpoints.length>1)throw Error(`检测到多个 ${browser.name} 实例可授权，无法确定本次使用的实例。原库存已保留。`);
 throw Object.assign(Error(`当前 ${browser.name} 没有可授权的连接，DSA 无法读取已打开的 RSI 页面。原库存已保留。`),{
  code:'RSI_BROWSER_AUTHORIZATION_UNAVAILABLE'
 });
}

function waitForApproval(socket,signal,browser){
 if(socket.readyState===1)return Promise.resolve();
 const rejected=()=>Error(`未获得 ${browser.name} 的授权，原库存已保留。重试时请在浏览器弹窗中点击允许。`);
 if(socket.readyState!==0)return Promise.reject(rejected());
 return new Promise((resolve,reject)=>{
  function finish(error){
   clearTimeout(timer);
   socket.removeEventListener('open',opened);
   socket.removeEventListener('error',failed);
   socket.removeEventListener('close',failed);
   signal.removeEventListener('abort',abort);
   if(error)reject(error);else resolve();
  }
  const opened=()=>finish();
  const failed=()=>finish(rejected());
  const abort=()=>finish(signal.reason);
  const timer=setTimeout(()=>finish(rejected()),approvalLifetime);
  socket.addEventListener('open',opened,{once:true});
  socket.addEventListener('error',failed,{once:true});
  socket.addEventListener('close',failed,{once:true});
  signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted)abort();
 });
}

function socketClient(socket,signal){
 let nextId=0,failed;
 const pending=new Map();
 function fail(){
  failed??=Error('浏览器同步连接已断开。原库存已保留。');
  for(const request of pending.values())request.finish(failed);
 }
 socket.addEventListener('error',fail,{once:true});
 socket.addEventListener('close',fail,{once:true});
 socket.addEventListener('message',({data})=>{
  if(failed)return;
  if(typeof data!=='string'||Buffer.byteLength(data)>maximumFrame){fail();return;}
  let message;
  try{message=JSON.parse(data);}
  catch{fail();return;}
  if(!message||typeof message!=='object'){fail();return;}
  const request=pending.get(message.id);
  if(!request||request.sessionId!==message.sessionId)return;
  if(message.error){
   const details=message.error.message||'';
   const error=Error(/session with given id not found|target closed/i.test(details)?'RSI 同步标签页已关闭。原库存已保留。':'浏览器同步命令未完成。');
   error.contextChanged=/context|navigat|frame was detached/i.test(details);
   request.finish(error);
  }else request.finish(null,message.result);
 });

 function send(method,params={},sessionId,{timeout=15000,cancellation=signal}={}){
  if(failed||socket.readyState!==1)return Promise.reject(failed||Error('浏览器同步连接已断开。'));
  if(cancellation?.aborted)return Promise.reject(cancellation.reason);
  const id=++nextId;
  return new Promise((resolve,reject)=>{
   function finish(error,result){
    if(!pending.delete(id))return;
    clearTimeout(timer);
    cancellation?.removeEventListener('abort',abort);
    if(error)reject(error);else resolve(result);
   }
   const abort=()=>finish(cancellation.reason);
   const timer=setTimeout(()=>finish(Error('浏览器同步响应超时。')),timeout);
   pending.set(id,{sessionId,finish});
   cancellation?.addEventListener('abort',abort,{once:true});
   try{
    socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
   }catch{finish(Error('浏览器同步连接已断开。'));}
  });
 }
 return {send};
}

function rsiPage(value){
 try{const url=new URL(value);return url.origin===origin?url:null;}
 catch{return null;}
}

function eligibleRSIPage(value){
 const page=rsiPage(value);
 return !!page&&!/(?:^|\/)(?:login|log-in|signin|sign-in|connect|authenticate|logout|signout)(?:\/|$)/i.test(page.pathname);
}

function verifiedSnapshot(value){
 const categories=['hangar','buyback'];
 if(value?.schema!==1||value.bookmark_version!==RSI_BOOKMARK_VERSION||value.source!=='RSI My Hangar'||value.bay!=='all'||value.complete!==true||
    !/^[a-f0-9]{64}$/.test(value.account_hash||'')||!Number.isFinite(Date.parse(value.checked_at))||
    !Array.isArray(value.bays)||value.bays.length!==2||!categories.every(bay=>value.bays.includes(bay))||
    !Array.isArray(value.rows)||value.rows.length>10000||value.rows.some(row=>!row||!categories.includes(row.bay)||typeof row.id!=='string'||!row.id.trim()||typeof row.title!=='string'||!row.title.trim())){
  throw Error('RSI 未返回完整机库与回购，原库存已保留。');
 }
 return value;
}

const scanExpression=`(async()=>{
 const cancellation=new AbortController();
 globalThis.__dsaLocalRSICancel=()=>cancellation.abort();
 const signal=AbortSignal.any([cancellation.signal,AbortSignal.timeout(${lifetime})]);
 try{return {snapshot:await (${scanRSIAssets.toString()})(()=>{},${RSI_BOOKMARK_VERSION},signal,true)};}
 catch(error){return {code:error?.code,message:String(error?.message||'RSI 读取失败。').slice(0,500)};}
 finally{delete globalThis.__dsaLocalRSICancel;}
})()`;

function isSourcePage(value,marker){
 try{
  const url=new URL(value);
  return url.origin===localOrigin&&/^\/ccu\/?$/.test(url.pathname)&&url.hash===marker;
 }catch{return false;}
}

async function findRSITab(cdp,browser,source,signal,onStatus){
 const marker='#rsi-source='+source;
 let waiting=false;
 while(!signal.aborted){
  const {targetInfos}=await cdp.send('Target.getTargets');
  const matches=targetInfos.filter(target=>target.type==='page'&&isSourcePage(target.url,marker));
  if(matches.length!==1)throw Error('未能确认发起同步的浏览器标签，请在当前标签重新同步。原库存已保留。');
  const tab=matches[0];
  const candidates=targetInfos.filter(target=>target.type==='page'&&rsiPage(target.url)&&
   (!tab.browserContextId||!target.browserContextId||tab.browserContextId===target.browserContextId));
  if(candidates.length){
   const {windowId}=await cdp.send('Browser.getWindowForTarget',{targetId:tab.targetId});
   const windows=await Promise.all(candidates.map(async target=>{
    const info=await cdp.send('Browser.getWindowForTarget',{targetId:target.targetId});
    return {target,windowId:info.windowId};
   }));
   const inWindow=candidate=>Number.isInteger(windowId)&&candidate.windowId===windowId;
   const allowed=windows.filter(candidate=>inWindow(candidate)||
    (tab.browserContextId&&candidate.target.browserContextId===tab.browserContextId));
   const ready=allowed.filter(candidate=>eligibleRSIPage(candidate.target.url));
   const selected=ready.find(inWindow)||ready[0]||allowed.find(inWindow)||allowed[0];
   if(selected)return selected.target.targetId;
  }
  if(!waiting){
   waiting=true;
   onStatus('waiting',`正在等待同一 ${browser.name} 浏览器配置中打开的 RSI 官网，请登录并保留该标签页。`);
  }
  await wait(1000,undefined,{signal});
 }
 throw signal.reason;
}

async function readFromTarget(cdp,browser,signal,onStatus,source){
 const targetId=await findRSITab(cdp,browser,source,signal,onStatus);
 const {sessionId}=await cdp.send('Target.attachToTarget',{targetId,flatten:true});
 let triedLoader,retryAfter=0,displayState,displayMessage;
 const update=(state,message)=>{
  if(displayState!==state||displayMessage!==message){displayState=state;displayMessage=message;onStatus(state,message);}
 };
 const waiting=()=>update('waiting',`请在已打开的 RSI 官网标签页完成登录，登录后自动同步。`);
 waiting();
 while(!signal.aborted){
  const tree=await cdp.send('Page.getFrameTree',{},sessionId);
  const frame=tree.frameTree?.frame;
  if(eligibleRSIPage(frame?.url)&&(triedLoader!==frame.loaderId||retryAfter&&Date.now()>=retryAfter)){
   triedLoader=frame.loaderId;
   retryAfter=0;
   let executionContextId;
   try{
    ({executionContextId}=await cdp.send('Page.createIsolatedWorld',{frameId:frame.id,worldName:'dsa-rsi-local-sync'},sessionId));
    update('reading','正在只读扫描 RSI 机库和回购，请保持 RSI 标签页打开。');
    const result=await cdp.send('Runtime.evaluate',{
     expression:scanExpression,contextId:executionContextId,awaitPromise:true,returnByValue:true,silent:true
    },sessionId,{timeout:lifetime});
    const outcome=result.result?.value;
    if(outcome?.snapshot)return verifiedSnapshot(outcome.snapshot);
    if(outcome?.code!=='RSI_LOGIN_REQUIRED')throw Error(outcome?.message||'无法读取 RSI 机库与回购。');
    waiting();
    retryAfter=Date.now()+15000;
   }catch(error){
    if(signal.aborted&&executionContextId!==undefined){
     try{await cdp.send('Runtime.evaluate',{expression:'globalThis.__dsaLocalRSICancel?.()',contextId:executionContextId,silent:true},sessionId,{timeout:750,cancellation:null});}catch{}
    }
    if(!error.contextChanged)throw error;
    waiting();
   }
  }else waiting();
  await wait(1000,undefined,{signal});
 }
 throw signal.reason;
}

/** Connect after browser approval and use an existing RSI tab in the initiating browser profile. */
export async function readLocalRSIAssets({signal,onStatus=()=>{},source,browser:browserKey}={},dependencies={}){
 const timeout=AbortSignal.timeout(lifetime);
 const cancellation=signal?AbortSignal.any([signal,timeout]):timeout;
 cancellation.throwIfAborted();
 if(!/^[a-f0-9]{64}$/.test(source||''))throw Error('发起同步的标签标记无效。');
 if(!Object.hasOwn(browsers,browserKey))throw Error('未能识别当前的 Edge 或 Chrome。');
 const browser=browsers[browserKey];
 let socket;
 try{
  const endpoint=await approvalEndpoint(browser,cancellation,dependencies);
  cancellation.throwIfAborted();
  onStatus('waiting',`请在当前 ${browser.name} 的浏览器弹窗中允许本次连接。`);
  socket=(dependencies.openSocket??(url=>new WebSocket(url)))(endpoint);
  await waitForApproval(socket,cancellation,browser);
  return await readFromTarget(socketClient(socket,cancellation),browser,cancellation,onStatus,source);
 }catch(error){
  if(timeout.aborted)throw Error('等待 RSI 同步超过 15 分钟，原库存已保留。');
  if(signal?.aborted)throw Error('已取消本地同步，原库存已保留。');
  throw error;
 }finally{if(socket?.readyState<2)socket.close();}
}

(() => {
 const directOrigins=new Set(['http://127.0.0.1:8080','https://scdsa.wiki']);
 const publicOrigin='http://39.96.114.134:8089';
 const packagedURL=new URL(chrome.runtime.getURL('inventory.html'));
 const packagedPath=()=>location.protocol===packagedURL.protocol&&location.host===packagedURL.host&&location.pathname===packagedURL.pathname;
 const packaged=packagedPath(),publicPage=location.origin===publicOrigin;
 const origin=packaged?packagedURL.protocol+'//'+packagedURL.host:location.origin;
 const atPage=()=>window.top===window&&(packaged?packagedPath():
  location.origin===origin&&(publicPage?location.pathname==='/ccu':directOrigins.has(origin)&&/^\/ccu\/?$/.test(location.pathname)));
 const version=chrome.runtime.getManifest().version;
 if(!atPage())return;
 let clickedUntil=0, activeRequest=null, opening=false, timer, heartbeat, port;
 const send=(type,requestId,fields={})=>window.postMessage({channel:'DSA_RSI_EXTENSION_V2',type,requestId,version,...fields},origin);
 // Edge can throw synchronously when an open page still has the previous extension context.
 const sendRuntime=async message=>chrome.runtime.sendMessage(message);
 function runtimeError(error){
  const message=String(error?.message||'');
  return /context invalidated|receiving end does not exist|message (?:port|channel) closed/i.test(message)
   ?'扩展连接已中断。请在扩展管理页重新加载 DSA RSI 只读机库同步，再刷新本页和 RSI My Hangar。原库存已保留。'
   :message;
 }
 function finish(){clearTimeout(timer);if(packaged)clearInterval(heartbeat);activeRequest=null;}
 function cancel(){
  if(!activeRequest)return;
  const requestId=activeRequest;
  finish();
  const message={type:'DSA_CANCEL',requestId};
  if(packaged){try{port?.postMessage(message);}catch{}}
  else void sendRuntime(message).catch(()=>{});
  return requestId;
 }

 document.addEventListener('click',event=>{
  if(atPage()&&event.isTrusted&&event.target?.closest?.('button#rsi-sync-start'))clickedUntil=Date.now()+3000;
 },true);

 function fail(requestId,error){
  if(activeRequest!==requestId)return;
  finish();
  if(atPage())send('RESULT',requestId,{error:String(error||'扩展暂不可用，请刷新页面后重试。').slice(0,500)});
 }

 function receive(message){
  const requestId=activeRequest;
  if(!atPage()||!requestId||message?.requestId!==requestId)return false;
  if(message.type==='DSA_PROGRESS')send('PROGRESS',requestId,{message:message.message});
  else if(message.type==='DSA_RESULT'){
   finish();
   send('RESULT',requestId,message.snapshot?{snapshot:message.snapshot}:{error:message.error});
  }else return false;
  return true;
 }

 function startPackaged(requestId){
  if(!port){
   const connection=chrome.runtime.connect({name:'DSA_RSI_INVENTORY'});
   port=connection;
   connection.onMessage.addListener(receive);
   connection.onDisconnect.addListener(()=>{
    if(port!==connection)return;
    port=null;
    if(activeRequest)fail(activeRequest,'扩展连接已断开，请重试。原库存已保留。');
   });
  }
  const connection=port;
  connection.postMessage({type:'DSA_START',requestId});
  heartbeat=setInterval(()=>{
   try{connection.postMessage({type:'DSA_PING'});}catch{fail(requestId,'扩展连接已断开，请重试。原库存已保留。');}
  },20000);
 }

 window.addEventListener('message',event=>{
  if(!atPage()||event.source!==window||event.origin!==origin||event.data?.channel!=='DSA_RSI_EXTENSION_V2_REQUEST')return;
  const {type,requestId}=event.data;
  if(typeof requestId!=='string'||!/^[a-f0-9]{32}$/.test(requestId))return;
  if(type==='HELLO'){
   void sendRuntime({type:'DSA_HELLO'}).then(result=>{
    if(result?.version===version&&atPage())send('READY',requestId,{supportsToolbarSync:true});
   }).catch(()=>{});
   return;
  }
  if(type==='CANCEL'){
   if(activeRequest===requestId)cancel();
   return;
  }
  if(type!==(publicPage?'OPEN':'SYNC')||Date.now()>clickedUntil)return;
  clickedUntil=0;
  if(publicPage){
   if(opening)return;
   opening=true;
   void sendRuntime({type:'DSA_OPEN',requestId}).then(result=>{
    if(!result?.ok)throw Error(result?.error||'未能打开扩展库存页，请重试。');
    if(atPage())send('OPENED',requestId);
   }).catch(error=>{
    if(atPage())send('RESULT',requestId,{error:(runtimeError(error)||'未能打开扩展库存页，请重试。').slice(0,500)});
   }).finally(()=>{opening=false;});
   return;
  }
  if(activeRequest){
   if(activeRequest===requestId)return;
   send('RESULT',requestId,{error:'同步正在进行，请等待完成。'});
   return;
  }
  activeRequest=requestId;
  timer=setTimeout(()=>{if(cancel())send('RESULT',requestId,{error:'同步等待超时，请重新连接。原库存已保留。'});},15*60*1000);
  if(packaged){
   try{startPackaged(requestId);}catch(error){fail(requestId,runtimeError(error));}
   return;
  }
  void sendRuntime({type:'DSA_START',requestId}).then(result=>{
   if(!result?.ok)fail(requestId,result?.error);
  }).catch(error=>fail(requestId,runtimeError(error)));
 });

 if(!packaged&&!publicPage)chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id===chrome.runtime.id&&!sender.tab&&receive(message))reply({ok:true});
 });
 window.addEventListener('pagehide',()=>{cancel();port?.disconnect();port=null;});
})();

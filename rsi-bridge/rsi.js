(() => {
 if(location.origin!=='https://robertsspaceindustries.com'||!/^\/(?:en\/)?account\/pledges\/?$/.test(location.pathname)||window.top!==window)return;
 let reading=null,queued=null;
 async function send(message){
  try{await chrome.runtime.sendMessage(message);}catch{/* The tab may retain a retired extension context after reload. */}
 }
 async function read(requestId){
  if(reading){if(requestId!==reading.requestId)queued=requestId;return;}
  const controller=new AbortController();
  reading={requestId,controller};
  const timer=setTimeout(()=>controller.abort(),15*60*1000);
  try{
   const snapshot=await scanDSARSIAssets(message=>{void send({type:'RSI_PROGRESS',requestId,message});},DSA_RSI_SCANNER_VERSION,controller.signal);
   if(!controller.signal.aborted)await send({type:'RSI_RESULT',requestId,snapshot});
  }catch(error){
   if(controller.signal.aborted)return;
   const type=error?.code==='RSI_LOGIN_REQUIRED'?'RSI_LOGIN_REQUIRED':'RSI_RESULT';
   await send({type,requestId,error:String(error?.message||'RSI 读取失败，原库存已保留。').slice(0,500)});
  }finally{
   clearTimeout(timer);
   reading=null;
   if(queued){const next=queued;queued=null;void read(next);}
  }
 }
 chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(sender.id!==chrome.runtime.id||sender.tab||typeof message?.requestId!=='string'||!/^[a-f0-9]{32}$/.test(message.requestId))return;
  if(message.type==='DSA_CHECK_READY'){
   reply({ok:true,requestId:message.requestId});
   void send({type:'RSI_READY',requestId:message.requestId});
  }
  if(message.type==='DSA_STOP_HANGAR'){
   if(queued===message.requestId)queued=null;
   if(reading?.requestId===message.requestId)reading.controller.abort();
   reply({ok:true});
  }
  if(message.type==='DSA_READ_HANGAR'){
   reply({ok:true});
   void read(message.requestId);
  }
 });
 window.addEventListener('pagehide',()=>{queued=null;reading?.controller.abort();});
})();

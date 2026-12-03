import {randomBytes} from 'node:crypto';

const path='/api/rsi/local-sync';
const localHost='127.0.0.1:8080';
const localOrigin='http://'+localHost;
const scanLifetime=15*60*1000;
const resultLifetime=90*1000;
const missing='同步任务已结束或不存在，请重新发起。';
const cancelled='已取消同步。原库存已保留。';

function allowed(req){
 const {headers,socket,method}=req;
 return socket.remoteAddress==='127.0.0.1'&&headers.host===localHost&&
  headers['sec-fetch-site']==='same-origin'&&headers['x-dsa-rsi-sync']==='1'&&
  (!headers.origin&&method==='GET'||headers.origin===localOrigin)&&
  !['forwarded','x-forwarded-for','x-forwarded-host','x-forwarded-proto','x-real-ip'].some(name=>name in headers);
}

function requestBrowser(headers){
 const brands=headers['sec-ch-ua'];
 if(typeof brands==='string'&&brands){
  if(/"Microsoft Edge"\s*;/.test(brands))return 'edge';
  if(/"Google Chrome"\s*;/.test(brands))return 'chrome';
  return null;
 }
 const agent=headers['user-agent']||'';
 if(/\bEdg\//.test(agent))return 'edge';
 if(/\b(?:OPR|Opera|Vivaldi|SamsungBrowser|YaBrowser|HeadlessChrome)\//i.test(agent))return null;
 return /\bChrome\//.test(agent)?'chrome':null;
}

function completeSnapshot(snapshot){
 return snapshot?.schema===1&&snapshot.source==='RSI My Hangar'&&snapshot.complete===true&&snapshot.bay==='all'&&
  Array.isArray(snapshot.bays)&&snapshot.bays.length===2&&['hangar','buyback'].every(bay=>snapshot.bays.includes(bay))&&
  /^[a-f0-9]{64}$/.test(snapshot.account_hash||'')&&Number.isFinite(Date.parse(snapshot.checked_at))&&
  Array.isArray(snapshot.rows)&&snapshot.rows.length<=10000&&snapshot.rows.every(row=>snapshot.bays.includes(row?.bay))&&
  Buffer.byteLength(JSON.stringify(snapshot))<=8*1024*1024;
}

export function createRSILocalSync(readAssets){
 let job=null;
 function finish(current,state,message,{snapshot,code}={}){
  clearTimeout(current.deadline);
  clearTimeout(current.expiry);
  Object.assign(current,{state,message,snapshot,code});
  current.expiry=setTimeout(()=>{
   current.snapshot=undefined;
   current.expired=true;
   if(job===current&&!current.active)job=null;
  },resultLifetime).unref();
 }
 function start(browser,source){
  const current={id:randomBytes(32).toString('hex'),state:'waiting',
   message:'正在连接你已打开的浏览器…',active:true,controller:new AbortController()};
  job=current;
  const {signal}=current.controller;
  current.deadline=setTimeout(()=>{
   current.controller.abort();
   finish(current,'error','同步超时。原库存已保留。');
  },scanLifetime).unref();
  const onStatus=(state,message)=>{
   if(!signal.aborted&&['waiting','reading'].includes(state)){
    current.state=state;
    current.message=String(message||'').slice(0,400);
   }
  };
  void Promise.resolve().then(()=>readAssets({signal,onStatus,source,browser})).then(snapshot=>{
   if(signal.aborted)return;
   if(!completeSnapshot(snapshot))throw Error('RSI 未返回完整的机库与回购。原库存已保留。');
   finish(current,'complete','已读取全部机库与回购，正在核对库存…',{snapshot});
  }).catch(error=>{
   if(signal.aborted)return;
   const message=typeof error?.message==='string'&&/[\u3400-\u9fff]/.test(error.message)?error.message.slice(0,400):'RSI 同步失败，请重新发起。原库存已保留。';
   const code=error?.code==='RSI_BROWSER_AUTHORIZATION_UNAVAILABLE'?error.code:undefined;
   finish(current,'error',message,{code});
  }).finally(()=>{
   current.active=false;
   if(job===current&&current.expired)job=null;
  });
  return current;
 }

 function handle(req,u,sendJson){
  const reply=(code,body)=>sendJson(code,JSON.stringify(body));
  if(!allowed(req))return reply(404,{error:'页面不存在'});
  const isStart=req.method==='POST'&&u.pathname===path;
  const isCancel=req.method==='POST'&&u.pathname===path+'/cancel';
  if(req.method==='POST'&&headersHaveBody(req.headers))return reply(400,{error:'同步接口无需提交数据。'});
  if(isStart){
   const source=u.searchParams.get('source');
   if(!source||!/^[a-f0-9]{64}$/.test(source))return reply(400,{error:'未能确认发起同步的标签页，请重新同步。'});
   const browser=requestBrowser(req.headers);
   if(!browser)return reply(400,{error:'无法识别当前浏览器，请用已登录 RSI 的 Edge 或 Chrome 打开本页。'});
   if(job?.active)return reply(409,{error:'已有一项同步正在进行，请等待完成。'});
   clearTimeout(job?.expiry);
   const {id,state,message}=start(browser,source);
   return reply(202,{id,state,message});
  }
  const id=u.searchParams.get('id');
  if(!isCancel&&(req.method!=='GET'||u.pathname!==path))return reply(405,{error:'同步操作不受支持。'});
  if(!id||job?.id!==id||job.expired)return reply(404,{error:missing});
  if(isCancel){
   job.controller.abort();
   finish(job,'error',cancelled);
   return reply(200,{state:'error',message:cancelled});
  }
  const {state,message,snapshot,code}=job;
  if(state==='complete'){
   clearTimeout(job.expiry);
   job=null;
  }
  return reply(200,{state,message,snapshot,code});
 }

 function close(){
  job?.controller.abort();
  clearTimeout(job?.deadline);
  clearTimeout(job?.expiry);
  job=null;
 }
 return {handle,close};
}

function headersHaveBody(headers){
 return !!headers['transfer-encoding']||(headers['content-length']!==undefined&&headers['content-length']!=='0');
}

import {spawn} from 'node:child_process';
import net from 'node:net';
import path from 'node:path';

const retryDelays=[2000,5000,10000,30000,60000];
const problems={
 NETWORK:{code:'CONNECTION_LOST',message:'连接暂时不可用，后台会自动重连。'},
 AUTH:{code:'SSH_AUTH',message:'服务器未接受连接密钥，请核对本机连接配置后重新启动后台。'},
 HOST_KEY:{code:'SSH_HOST_KEY',message:'服务器身份校验未通过，请核对服务器身份后重新启动后台。'},
 TOKEN:{code:'MANAGEMENT_AUTH',message:'服务器拒绝管理连接，请核对本机管理凭据。'},
 OCCUPIED:{code:'UNEXPECTED_LOCAL_SERVICE',message:'本机连接端口未返回有效运维服务，已保留占用进程，请核对后重启后台。'},
 EXECUTABLE:{code:'SSH_UNAVAILABLE',message:'无法启动系统连接程序，请检查系统 OpenSSH 和本机连接配置。'},
};
const cleanString=value=>typeof value==='string'&&value.length>0&&value.length<=4096&&!/[\r\n\0]/.test(value);
const validPort=value=>Number.isInteger(value)&&value>=1&&value<=65535;

export function loadSshTunnelConfig(value,{remoteUrl,configDir=process.cwd()}={}){
 if(value==null||value.enabled===false)return null;
 if(!value||typeof value!=='object'||Array.isArray(value)||value.enabled!==true)throw Error('自动连接配置须明确启用或停用。');
 let url;try{url=new URL(remoteUrl);}catch{throw Error('自动连接须使用有效的本机管理地址。');}
 if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname)||url.username||url.password||url.search||url.hash||url.pathname!=='/')throw Error('自动连接只支持本机回环管理地址。');
 const localPort=Number(url.port||80),remotePort=Number(value.remotePort??8092),sshPort=Number(value.sshPort??22);
 if(!validPort(localPort)||localPort<1024||!validPort(remotePort)||!validPort(sshPort)||value.localPort!==undefined&&Number(value.localPort)!==localPort)throw Error('自动连接端口与本机管理地址不一致。');
 const host=value.host,username=value.username??value.user;
 if(!cleanString(host)||!host.match(/^[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/)||!cleanString(username)||!username.match(/^[A-Za-z_][A-Za-z0-9_.-]*$/))throw Error('自动连接的服务器或账号格式无效。');
 if(value.remoteHost!==undefined&&value.remoteHost!=='127.0.0.1')throw Error('自动连接的远端管理接口须位于服务器回环地址。');
 if(!cleanString(value.identityFile))throw Error('自动连接须指定已有的连接密钥文件。');
 const identityFile=path.resolve(configDir,value.identityFile);
 const executable=value.executable??(process.platform==='win32'?path.join(process.env.SystemRoot||'C:\Windows','System32','OpenSSH','ssh.exe'):'ssh');
 if(!cleanString(executable))throw Error('系统连接程序路径无效。');
 return {enabled:true,host,username,identityFile,localPort,remotePort,sshPort,executable};
}

function localPortOpen(port){
 return new Promise(resolve=>{
  const socket=net.connect({host:'127.0.0.1',port});let finished=false;
  const finish=value=>{if(finished)return;finished=true;socket.destroy();resolve(value);};
  socket.once('connect',()=>finish(true));socket.once('error',()=>finish(false));socket.setTimeout(800,()=>finish(false));
 });
}
function classify(stderr){
 if(/host key verification failed|remote host identification has changed|no .* host key is known|offending .* key/i.test(stderr))return 'HOST_KEY';
 if(/permission denied|authentication failed|no supported authentication|sign_and_send_pubkey/i.test(stderr))return 'AUTH';
 return 'NETWORK';
}

export function createSshTunnel(config,{
 remoteUrl,token,fetchImpl=globalThis.fetch,spawnImpl=spawn,probePortImpl=localPortOpen,
 now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,onConnected=()=>{},onDisconnected=()=>{},
 monitorMilliseconds=15000,readyPollMilliseconds=500,readyTimeoutMilliseconds=20000,stableMilliseconds=60000,
}={}){
 if(!config?.enabled)throw Error('自动连接未启用。');
 const endpoint=new URL('/api/summary',remoteUrl);
 let running=false,timer=null,checking=null,revision=0,child=null,childStarted=0,failures=0;
 let announced=false,healthySince=null,pendingFailure=null;
 let view={state:'stopped',attempt:0,nextRetryAt:null,lastConnectedAt:null,lastError:null};
 const timestamp=()=>new Date(now()).toISOString();
 const notify=callback=>{try{Promise.resolve(callback()).catch(()=>{});}catch{}};
 function lost(){healthySince=null;if(announced){announced=false;notify(onDisconnected);}}
 function cancelTimer(){if(timer!==null){clearTimer(timer);timer=null;}}
 function schedule(delay,retry=false){
  cancelTimer();if(!running||view.state==='blocked')return;
  view.nextRetryAt=retry?new Date(now()+delay).toISOString():null;
  timer=setTimer(()=>{timer=null;view.nextRetryAt=null;void check();},delay);timer?.unref?.();
 }
 function blocked(reason){
  lost();cancelTimer();view={...view,state:'blocked',nextRetryAt:null,lastError:{...problems[reason]}};
 }
 function retry(reason='NETWORK'){
  if(!running||view.state==='blocked')return;
  lost();failures++;view={...view,state:'retrying',lastError:{...problems[reason]}};
  schedule(retryDelays[Math.min(failures-1,retryDelays.length-1)],true);
 }
 function dropOwned(reason){
  if(!child){reason==='TOKEN'||reason==='OCCUPIED'?blocked(reason):retry(reason);return;}
  if(pendingFailure)return;
  pendingFailure=reason;lost();view={...view,state:reason==='TOKEN'||reason==='OCCUPIED'?'blocked':'retrying',nextRetryAt:null,lastError:{...problems[reason]}};
  try{child.kill();}catch{}
 }
 function connected(){
  const at=now();if(healthySince===null)healthySince=at;
  if(at-healthySince>=stableMilliseconds)failures=0;
  view={...view,state:'connected',nextRetryAt:null,lastError:null};
  if(!announced){announced=true;view.lastConnectedAt=timestamp();notify(onConnected);}
  schedule(monitorMilliseconds);
 }
 function launch(){
  if(child||!running)return;
  const args=['-N','-T','-p',String(config.sshPort),'-i',config.identityFile,
   '-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','IdentitiesOnly=yes',
   '-o','ExitOnForwardFailure=yes','-o','ConnectTimeout=8','-o','ConnectionAttempts=1',
   '-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2','-o','TCPKeepAlive=yes',
   '-L',`127.0.0.1:${config.localPort}:127.0.0.1:${config.remotePort}`,`${config.username}@${config.host}`];
  view={...view,state:'connecting',attempt:view.attempt+1,nextRetryAt:null};
  let process;
  try{process=spawnImpl(config.executable,args,{shell:false,windowsHide:true,stdio:['ignore','ignore','pipe']});}
  catch{blocked('EXECUTABLE');return;}
  child=process;childStarted=now();revision++;pendingFailure=null;
  let stderr='',finished=false;
  process.stderr?.on('data',data=>{stderr=(stderr+String(data)).slice(-8192);});
  const exited=(error)=>{
   if(finished)return;finished=true;
   if(child!==process)return;
   child=null;revision++;const reason=pendingFailure||(error?.code==='ENOENT'?'EXECUTABLE':classify(stderr));pendingFailure=null;
   if(!running)return;
   if(['HOST_KEY','AUTH','TOKEN','OCCUPIED','EXECUTABLE'].includes(reason))blocked(reason);else retry(reason);
  };
  process.once('error',exited);process.once('exit',()=>exited());
  schedule(readyPollMilliseconds);
 }
 async function authenticate(){
  let response;
  try{
   response=await fetchImpl(endpoint,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},
    redirect:'error',signal:AbortSignal.timeout(3500)});
  }catch{return 'NETWORK';}
  if(response.status===401||response.status===403){await response.body?.cancel?.();return 'TOKEN';}
  if(!response.ok){await response.body?.cancel?.();return 'NETWORK';}
  try{
   const data=await response.json();
   return data&&typeof data==='object'&&!Array.isArray(data)&&typeof data.scheduleEnabled==='boolean'&&typeof data.paused==='boolean'?'OK':'OCCUPIED';
  }catch{return 'OCCUPIED';}
 }
 async function check(){
  if(!running||view.state==='blocked')return;
  if(checking){schedule(readyPollMilliseconds,view.state==='retrying');return;}
  const atRevision=revision;
  const task=(async()=>{
   let open=false;try{open=await probePortImpl(config.localPort);}catch{}
   if(!running||revision!==atRevision)return;
   if(open){
    const result=await authenticate();
    if(!running||revision!==atRevision)return;
    if(result==='OK'){connected();return;}
    if(result==='TOKEN'||result==='OCCUPIED'){child?dropOwned(result):blocked(result);return;}
    if(child&&view.state==='connecting'&&now()-childStarted<readyTimeoutMilliseconds){schedule(readyPollMilliseconds);return;}
    child?dropOwned('NETWORK'):retry('NETWORK');return;
   }
   if(child){
    if(view.state==='connecting'&&now()-childStarted<readyTimeoutMilliseconds)schedule(readyPollMilliseconds);
    else dropOwned('NETWORK');
    return;
   }
   if(announced){retry();return;}
   launch();
  })();
  checking=task;
  try{await task;}catch{if(running&&revision===atRevision)retry();}
  finally{if(checking===task)checking=null;}
 }
 return {
  start(){if(running)return;running=true;revision++;view={...view,state:'connecting',nextRetryAt:null,lastError:null};schedule(0);},
  wake(){if(!running||view.state==='blocked'||checking)return;if(view.state==='retrying'&&view.nextRetryAt&&Date.parse(view.nextRetryAt)>now())return;schedule(0);},
  stop(){if(!running)return;running=false;revision++;cancelTimer();announced=false;healthySince=null;pendingFailure=null;
   const owned=child;child=null;view={...view,state:'stopped',nextRetryAt:null};try{owned?.kill();}catch{}},
  status(){return {...view,lastError:view.lastError?{...view.lastError}:null};},
 };
}

import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {test} from 'node:test';
import path from 'node:path';
import {loadSshTunnelConfig,createSshTunnel} from './ssh-tunnel.mjs';

const remoteUrl=new URL('http://127.0.0.1:18092');
const identityFile=path.resolve('test-private-key-never-log');
const config=loadSshTunnelConfig({enabled:true,host:'39.96.114.134',username:'root',identityFile},{remoteUrl});
const drain=async()=>{for(let n=0;n<4;n++)await new Promise(resolve=>setImmediate(resolve));};

function fixture({bound=false,reply='valid',probe,spawnError,delayedFetch}={}){
 let clock=Date.parse('2026-11-20T00:00:00Z'),connected=0,disconnected=0,nextTimer=0;
 const timers=new Map(),children=[],requests=[],spawns=[];
 const env={bound,reply};
 const setTimer=(fn,delay)=>{const id={id:++nextTimer,unref(){}};timers.set(id,{at:clock+delay,fn});return id;};
 const clearTimer=id=>timers.delete(id);
 const spawnImpl=(executable,args,options)=>{
  if(spawnError)throw spawnError;
  const child=new EventEmitter();child.stderr=new EventEmitter();child.kills=0;child.exitCode=null;child.signalCode=null;
  child.finish=(stderr='')=>{if(child.exitCode!==null)return;env.bound=false;child.stderr.emit('data',stderr);child.exitCode=255;child.emit('exit',255,null);};
  child.kill=()=>{child.kills++;queueMicrotask(()=>child.finish());return true;};
  children.push(child);spawns.push({executable,args,options});return child;
 };
 const fetchImpl=async(url,options)=>{
  requests.push({url:String(url),...options});
  if(delayedFetch)return delayedFetch(url,options);
  if(env.reply==='network')throw Error('raw private-key-path secret-token must never appear');
  if(env.reply==='auth')return new Response('',{status:401});
  if(env.reply==='forbidden')return new Response('',{status:403});
  if(env.reply==='other')return Response.json({product:'different service'});
  if(env.reply==='invalid')return new Response('not json');
  return Response.json({scheduleEnabled:true,paused:false});
 };
 const tunnel=createSshTunnel(config,{remoteUrl,token:'secret-token-must-not-leak',
  fetchImpl,spawnImpl,probePortImpl:probe??(async()=>env.bound),now:()=>clock,setTimer,clearTimer,
  onConnected:()=>{connected++;},onDisconnected:()=>{disconnected++;}});
 async function advance(milliseconds){
  const end=clock+milliseconds;
  for(let iteration=0;iteration<2000;iteration++){
   const entry=[...timers].filter(([,task])=>task.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];
   if(!entry){clock=end;await drain();return;}
   clock=entry[1].at;timers.delete(entry[0]);entry[1].fn();await drain();
  }
  throw Error('Too many timer iterations');
 }
 return {tunnel,env,children,requests,spawns,timers,advance,clock:()=>clock,connected:()=>connected,disconnected:()=>disconnected};
}

test('configuration is opt-in, constrained to matching loopback forwarding, and contains no copied credential fields',()=>{
 assert.equal(loadSshTunnelConfig(null),null);assert.equal(loadSshTunnelConfig({enabled:false}),null);
 assert.equal(config.localPort,18092);assert.equal(config.remotePort,8092);assert.equal(config.sshPort,22);
 assert.equal(config.identityFile,identityFile);assert.equal(config.username,'root');
 const input={enabled:true,host:'39.96.114.134',username:'root',identityFile,token:'never-copy'};
 assert(!Object.hasOwn(loadSshTunnelConfig(input,{remoteUrl}),'token'));
 for(const url of ['https://example.test','http://192.0.2.1:18092','http://127.0.0.1:18092/admin','http://u:p@127.0.0.1:18092','http://127.0.0.1:18092/?token=x']){
  assert.throws(()=>loadSshTunnelConfig(input,{remoteUrl:url}));
 }
 for(const change of [{host:'-oProxyCommand=bad'},{username:'root@bad'},{identityFile:'bad\nfile'},{sshPort:0},{remotePort:65536},{localPort:8092},{remoteHost:'0.0.0.0'},{executable:'bad\0path'}]){
  assert.throws(()=>loadSshTunnelConfig({...input,...change},{remoteUrl}));
 }
 assert.throws(()=>loadSshTunnelConfig({}, {remoteUrl}));
});

test('an authenticated existing tunnel is reused and stopping never kills an outside process',async()=>{
 const f=fixture({bound:true});f.tunnel.start();f.tunnel.start();await f.advance(0);
 assert.equal(f.tunnel.status().state,'connected');assert.equal(f.spawns.length,0);assert.equal(f.connected(),1);
 assert(f.requests.every(request=>request.method==='GET'&&request.url==='http://127.0.0.1:18092/api/summary'));
 assert.equal(f.requests[0].headers.Authorization,'Bearer secret-token-must-not-leak');
 assert.doesNotMatch(JSON.stringify(f.tunnel.status()),/secret-token|39\.96|root|private-key/);
 f.tunnel.stop();const before=f.requests.length;await f.advance(120000);
 assert.equal(f.requests.length,before);assert.equal(f.timers.size,0);assert.equal(f.tunnel.status().state,'stopped');
});

test('one hidden SSH owns the forward, survives repeated wakeups while starting, and reconnects after exit',async()=>{
 const f=fixture();f.tunnel.start();await f.advance(0);
 assert.equal(f.children.length,1);assert.equal(f.tunnel.status().state,'connecting');
 const {args,options}=f.spawns[0];
 assert.equal(options.windowsHide,true);assert.equal(options.shell,false);assert.deepEqual(options.stdio,['ignore','ignore','pipe']);
 for(const arg of ['-N','-T','BatchMode=yes','StrictHostKeyChecking=yes','IdentitiesOnly=yes','ExitOnForwardFailure=yes','ServerAliveInterval=15','ServerAliveCountMax=2','127.0.0.1:18092:127.0.0.1:8092','root@39.96.114.134'])assert(args.includes(arg),arg);
 for(let n=0;n<3;n++){f.tunnel.wake();await f.advance(400);}
 assert.equal(f.children.length,1);
 f.env.bound=true;await f.advance(500);assert.equal(f.connected(),1);
 f.children[0].finish('Connection reset while using private-key-path and secret-token');
 assert.equal(f.disconnected(),1);assert.equal(f.tunnel.status().state,'retrying');
 assert.equal(Date.parse(f.tunnel.status().nextRetryAt)-f.clock(),2000);
 assert.equal(f.timers.size,1);
 for(let n=0;n<3;n++)f.tunnel.wake();
 await f.advance(1999);assert.equal(f.children.length,1);
 await f.advance(1);assert.equal(f.children.length,2);
 f.env.bound=true;await f.advance(500);assert.equal(f.connected(),2);
 assert.equal(f.tunnel.status().state,'connected');
 f.tunnel.stop();await drain();assert.equal(f.children[0].kills,0);assert.equal(f.children[1].kills,1);
 assert.equal(f.timers.size,0);
});

test('rapid flaps preserve increasing delay and a healthy interval resets it',async()=>{
 const f=fixture();f.tunnel.start();await f.advance(0);
 f.children[0].finish();assert.equal(Date.parse(f.tunnel.status().nextRetryAt)-f.clock(),2000);
 await f.advance(2000);f.env.bound=true;await f.advance(500);assert.equal(f.connected(),1);
 f.children[1].finish();assert.equal(Date.parse(f.tunnel.status().nextRetryAt)-f.clock(),5000);
 await f.advance(5000);f.env.bound=true;await f.advance(500);
 await f.advance(60000);f.children[2].finish();
 assert.equal(Date.parse(f.tunnel.status().nextRetryAt)-f.clock(),2000);
 f.tunnel.stop();
});

test('failed attempts cap their delay at one minute and emit no queued duplicate starts',async()=>{
 const f=fixture();f.tunnel.start();await f.advance(0);
 for(const delay of [2000,5000,10000,30000,60000,60000]){
  f.children.at(-1).finish();assert.equal(f.timers.size,1);
  assert.equal(Date.parse(f.tunnel.status().nextRetryAt)-f.clock(),delay);
  const before=f.children.length;for(let n=0;n<10;n++)f.tunnel.wake();
  await f.advance(delay);assert.equal(f.children.length,before+1);
 }
 f.tunnel.stop();await drain();assert.equal(f.timers.size,0);
});

test('server and client authentication failures block retries without leaking raw SSH output or killing a reused connection',async()=>{
 for(const [reply,code] of [['auth','MANAGEMENT_AUTH'],['forbidden','MANAGEMENT_AUTH'],['other','UNEXPECTED_LOCAL_SERVICE'],['invalid','UNEXPECTED_LOCAL_SERVICE']]){
  const f=fixture({bound:true,reply});f.tunnel.start();await f.advance(0);
  assert.equal(f.tunnel.status().state,'blocked');assert.equal(f.tunnel.status().lastError.code,code);assert.equal(f.spawns.length,0);
  f.tunnel.wake();await f.advance(300000);assert.equal(f.requests.length,1);assert.equal(f.timers.size,0);f.tunnel.stop();
 }
 for(const [stderr,code] of [['Permission denied (publickey): private-key-path secret-token','SSH_AUTH'],['Host key verification failed for private-key-path secret-token','SSH_HOST_KEY']]){
  const f=fixture();f.tunnel.start();await f.advance(0);f.children[0].finish(stderr);
  assert.equal(f.tunnel.status().state,'blocked');assert.equal(f.tunnel.status().lastError.code,code);
  assert.doesNotMatch(JSON.stringify(f.tunnel.status()),/private-key-path|secret-token|Permission denied/);
  f.tunnel.wake();await f.advance(120000);assert.equal(f.children.length,1);assert.equal(f.timers.size,0);f.tunnel.stop();
 }
});

test('external forwarding loss transitions offline and replaces it with a newly owned forward only after delay',async()=>{
 const f=fixture({bound:true});f.tunnel.start();await f.advance(0);f.env.bound=false;
 await f.advance(15000);assert.equal(f.disconnected(),1);assert.equal(f.tunnel.status().state,'retrying');assert.equal(f.spawns.length,0);
 await f.advance(2000);assert.equal(f.spawns.length,1);f.env.bound=true;await f.advance(500);
 assert.equal(f.connected(),2);f.tunnel.stop();await drain();assert.equal(f.children[0].kills,1);
});

test('a listening but broken owned connection becomes read-only and recovers without replaying requests',async()=>{
 const f=fixture();f.tunnel.start();await f.advance(0);f.env.bound=true;await f.advance(500);
 assert.equal(f.connected(),1);f.env.reply='network';
 await f.advance(15000);assert.equal(f.disconnected(),1);assert.equal(f.children[0].kills,1);
 assert.equal(f.tunnel.status().state,'retrying');assert.equal(f.timers.size,1);
 assert.doesNotMatch(JSON.stringify(f.tunnel.status()),/secret-token|private-key-path/);
 await f.advance(2000);assert.equal(f.children.length,2);
 f.env.reply='valid';f.env.bound=true;await f.advance(500);assert.equal(f.connected(),2);
 assert(f.requests.every(request=>request.method==='GET'));
 f.tunnel.stop();await drain();
});

test('an unready owned SSH is not duplicated and is retired before another attempt',async()=>{
 const f=fixture();f.tunnel.start();await f.advance(0);await f.advance(20000);
 assert.equal(f.children.length,1);assert.equal(f.children[0].kills,1);assert.equal(f.tunnel.status().state,'retrying');
 await f.advance(2000);assert.equal(f.children.length,2);
 f.children[1].emit('error',Object.assign(Error('raw executable private-key-path'),{code:'ENOENT'}));f.children[1].emit('exit',255);
 assert.equal(f.tunnel.status().state,'blocked');assert.equal(f.tunnel.status().lastError.code,'SSH_UNAVAILABLE');assert.equal(f.timers.size,0);
 f.tunnel.stop();
});

test('stopping during a port probe or HTTP check prevents late reconnect callbacks',async()=>{
 let resolveProbe;
 const f=fixture({probe:()=>new Promise(resolve=>{resolveProbe=resolve;})});f.tunnel.start();await f.advance(0);
 f.tunnel.stop();resolveProbe(true);await drain();assert.equal(f.requests.length,0);assert.equal(f.connected(),0);assert.equal(f.timers.size,0);
 let resolveHttp;
 const h=fixture({bound:true,delayedFetch:()=>new Promise(resolve=>{resolveHttp=resolve;})});h.tunnel.start();await h.advance(0);
 assert.equal(h.requests.length,1);h.tunnel.stop();resolveHttp(Response.json({scheduleEnabled:true,paused:false}));await drain();
 assert.equal(h.connected(),0);assert.equal(h.spawns.length,0);assert.equal(h.timers.size,0);assert.equal(h.tunnel.status().state,'stopped');
 const g=fixture({spawnError:Error('private executable path secret-token')});g.tunnel.start();await g.advance(0);
 assert.equal(g.tunnel.status().state,'blocked');assert.equal(g.tunnel.status().lastError.code,'SSH_UNAVAILABLE');assert.doesNotMatch(JSON.stringify(g.tunnel.status()),/secret-token|private executable/);g.tunnel.stop();
});

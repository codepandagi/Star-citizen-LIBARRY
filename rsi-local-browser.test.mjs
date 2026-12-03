import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {after,test} from 'node:test';
import {readLocalRSIAssets} from './rsi-local-browser.mjs';
import {RSI_BOOKMARK_VERSION} from './public/rsi-bookmark.js';

const hangar='https://robertsspaceindustries.com/en/account/pledges';
const source='a'.repeat(64);
const edge={source,browser:'edge'};
const sourceURL='http://127.0.0.1:8080/ccu?tab=wb&from=154#rsi-source='+source;
const sourceTab={type:'page',targetId:'dsa-source-tab',url:sourceURL,browserContextId:'ordinary-profile'};
const rsiTab={type:'page',targetId:'own-rsi-tab',url:'https://robertsspaceindustries.com/en/',browserContextId:'ordinary-profile'};
const otherTab={...rsiTab,targetId:'unrelated',url:hangar,browserContextId:'other-profile'};
const otherWindow={...rsiTab,targetId:'other-window'};
const staleLogin={...rsiTab,targetId:'stale-login',url:'https://robertsspaceindustries.com/en/connect'};
const lookalike={...rsiTab,targetId:'lookalike',url:'https://robertsspaceindustries.com.invalid/en/'};
const browserPath='/devtools/browser/40000000-0000-4000-8000-000000000001';
const port=9134;
const fixtureParent=path.resolve(os.tmpdir());
const fixtureRoot=await mkdtemp(path.join(fixtureParent,'dsa-rsi-endpoint-test-'));
after(async()=>{
 if(path.dirname(fixtureRoot)===fixtureParent&&path.basename(fixtureRoot).startsWith('dsa-rsi-endpoint-test-'))
  await rm(fixtureRoot,{recursive:true,force:true});
});

async function profileMarker(name,text=`${port}\n${browserPath}`,browser='edge',suffix=''){
 const localAppData=path.join(fixtureRoot,name);
 const root=path.join(localAppData,...(browser==='chrome'?['Google','Chrome'+suffix]:['Microsoft','Edge'+suffix]),'User Data');
 await mkdir(root,{recursive:true});
 await writeFile(path.join(root,'DevToolsActivePort'),text);
 return localAppData;
}

const localAppData=await profileMarker('ordinary-edge');
const snapshot={schema:1,bookmark_version:RSI_BOOKMARK_VERSION,source:'RSI My Hangar',bay:'all',bays:['hangar','buyback'],complete:true,
 account_hash:'a'.repeat(64),checked_at:'2026-11-08T06:00:00Z',rows:[{bay:'hangar',id:'1',title:'Ship'},{bay:'buyback',id:'2',title:'Upgrade'}]};

function mockBrowser(handle=()=>{},{
 readyState=1,host='127.0.0.1',socketPath=browserPath,targets=()=>[otherTab,sourceTab,rsiTab],windows={},debugPort=port
}={}){
 const calls=[],socket=new EventTarget();
 let discoveries=0;
 socket.readyState=readyState;
 socket.close=()=>{socket.readyState=3;socket.dispatchEvent(new Event('close'));};
 socket.send=payload=>{
  const call=JSON.parse(payload);
  calls.push(call);
  const {method,id,sessionId}=call;
  let result;
  if(method==='Target.getTargets')result={targetInfos:targets(++discoveries)};
  else if(method==='Browser.getWindowForTarget')result={windowId:windows[call.params.targetId]??42};
  else if(method==='Target.attachToTarget')result={sessionId:'own-rsi-session'};
  else if(method==='Page.createIsolatedWorld')result={executionContextId:7};
  else result=handle(call);
  if(result!==undefined||method==='Target.detachFromTarget')
   socket.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({id,sessionId,result:result??{}})}));
 };
 return {calls,socket,dependencies:{
  localAppData,
  fetch:async (url,{redirect})=>{
   assert.equal(url,`http://${host}:${debugPort}/json/version`);
   assert.equal(redirect,'error');
   return new Response(null,{status:404});
  },
  openSocket:url=>{
   assert.equal(url,`ws://${host}:${debugPort}${socketPath}`);
   return socket;
  }
 }};
}

const frame=(url,loaderId)=>({frameTree:{frame:{id:'own-frame',url,loaderId}}});
const modifyingCommands=['Browser.close','Page.navigate','Target.activateTarget','Target.closeTarget','Target.createTarget'];

test('复用同窗口的 RSI 官网标签，略过登录表单并自动读取机库和回购',async t=>{
 t.mock.timers.enable({apis:['Date']});
 let navigation=0,evaluations=0;
 const statuses=[];
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree'){
   assert.equal(call.sessionId,'own-rsi-session');
   navigation++;
   if(navigation===1)return frame('https://robertsspaceindustries.com/en/connect','login');
   if(navigation===4){
    assert.equal(evaluations,1);
    t.mock.timers.tick(16000);
   }
   return frame(rsiTab.url,'home');
  }
  if(call.method==='Runtime.evaluate'){
   assert.ok(navigation>=2,'登录表单尚未离开时不应读取');
   assert.equal(call.params.contextId,7);
   assert.match(call.params.expression,/DSAAccountIdentity/);
   assert.doesNotMatch(call.params.expression,/document\.cookie/);
   evaluations++;
   return {result:{value:evaluations===1?{code:'RSI_LOGIN_REQUIRED'}:{snapshot}}};
  }
 },{targets:()=>[otherTab,sourceTab,staleLogin,otherWindow,lookalike,rsiTab],windows:{[otherWindow.targetId]:43}});
 assert.deepEqual(await readLocalRSIAssets({...edge,onStatus:(...args)=>statuses.push(args)},mock.dependencies),snapshot);
 assert.equal(statuses[0][0],'waiting');
 assert.equal(statuses.at(-1)[0],'reading');
 assert.equal(evaluations,2);
 assert.deepEqual(mock.calls.filter(call=>call.method==='Target.attachToTarget').map(call=>call.params),[
  {targetId:rsiTab.targetId,flatten:true}
 ]);
 assert.ok(mock.calls.filter(call=>call.method==='Page.createIsolatedWorld').every(call=>
  call.params.frameId==='own-frame'&&!call.params.grantUniveralAccess));
 assert.equal(mock.calls.some(call=>modifyingCommands.includes(call.method)),false);
 assert.equal(mock.socket.readyState,3);
});

test('取消尝试中止隔离环境的读取，浏览器断开后保留原库存',async()=>{
 const cancel=new AbortController();
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'hangar-1');
  if(call.method==='Runtime.evaluate'){
   if(call.params.expression==='globalThis.__dsaLocalRSICancel?.()')return {result:{type:'undefined'}};
   cancel.abort();
  }
 });
 await assert.rejects(readLocalRSIAssets({...edge,signal:cancel.signal},mock.dependencies),/已取消本地同步/);
 assert.equal(mock.calls.at(-1).params.expression,'globalThis.__dsaLocalRSICancel?.()');
 assert.equal(mock.socket.readyState,3);

 const closed=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'hangar-1');
  if(call.method==='Runtime.evaluate')setImmediate(()=>closed.socket.close());
 });
 await assert.rejects(readLocalRSIAssets(edge,closed.dependencies),/浏览器同步连接已断开/);
 assert.equal(closed.calls.at(-1).method,'Runtime.evaluate');
});

test('机库或回购任一结果缺失时拒绝覆盖原库存',async()=>{
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'hangar-1');
  if(call.method==='Runtime.evaluate')return {result:{value:{snapshot:{...snapshot,bays:['hangar']}}}};
 });
 await assert.rejects(readLocalRSIAssets(edge,mock.dependencies),/未返回完整机库与回购/);
 assert.equal(mock.socket.readyState,3);
});

test('来源标记必须在唯一的本地 CCU 标签，匹配失败不会读取 RSI',async()=>{
 await assert.rejects(readLocalRSIAssets({...edge,source:'invalid'},
  {fetch:()=>assert.fail('无效标记不应连接浏览器')}),/来源|标签|标记/);
 for(const sourceTabs of [
  [{...sourceTab,url:sourceURL.replace('127.0.0.1','localhost')}],
  [sourceTab,{...sourceTab,targetId:'duplicate-source-tab'}],
  [{...sourceTab,url:sourceURL.replace('/ccu?','/shop?')}]
 ]){
  const mock=mockBrowser(undefined,{targets:()=>[rsiTab,...sourceTabs]});
  await assert.rejects(readLocalRSIAssets(edge,mock.dependencies),/来源|窗口|标签/);
  assert.equal(mock.calls.some(call=>call.method==='Target.attachToTarget'||modifyingCommands.includes(call.method)),false);
 }
});

test('只找到其他配置或无法核对的窗口时等待，已知同配置的 RSI 出现后读取',async()=>{
 const unproven={...otherWindow,targetId:'unproven',browserContextId:undefined};
 const statuses=[];
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'signed-in');
  if(call.method==='Runtime.evaluate')return {result:{value:{snapshot}}};
 },{
  targets(count){
   const found=[sourceTab,otherTab,lookalike,unproven];
   if(count===1)return found;
   assert.equal(mock.calls.some(call=>call.method==='Target.attachToTarget'),false);
   return [...found,otherWindow];
  },
  windows:{[otherWindow.targetId]:43,[unproven.targetId]:44}
 });
 assert.deepEqual(await readLocalRSIAssets({...edge,onStatus:(...args)=>statuses.push(args)},mock.dependencies),snapshot);
 assert.ok(statuses.some(([state,message])=>state==='waiting'&&message.includes('RSI')));
 assert.deepEqual(mock.calls.filter(call=>call.method==='Target.attachToTarget').map(call=>call.params.targetId),[otherWindow.targetId]);
 assert.equal(mock.calls.some(call=>call.method==='Browser.getWindowForTarget'&&call.params.targetId===otherTab.targetId),false);
 assert.equal(mock.calls.some(call=>modifyingCommands.includes(call.method)),false);
});

test('只从指定 Edge 或 Chrome 配置读取严格的端口标记，拒绝远端地址及不合格式记录',async()=>{
 const noNetwork={fetch:()=>assert.fail('不应连接任何地址'),openSocket:()=>assert.fail('不应打开连接')};
 for(const [index,marker] of [
  `65536\n${browserPath}`,`${port}\nws://10.0.0.7${browserPath}`,`${port}\n${browserPath}?token=x`,`${port}\n${browserPath}\nextra`,
  `${port}\n/devtools/page/40000000-0000-4000-8000-000000000001`
 ].entries()){
  const localAppData=await profileMarker('invalid-'+index,marker);
  await assert.rejects(readLocalRSIAssets(edge,{...noNetwork,localAppData}),/连接地址无效|没有可授权的连接/);
 }
 const absent=path.join(fixtureRoot,'absent');
 const oversized=await profileMarker('oversized','x'.repeat(257));
 for(const localAppData of [absent,oversized])await assert.rejects(readLocalRSIAssets(edge,{...noNetwork,localAppData}),/当前 Edge 没有可授权的连接/);
 const chromeRoot=await profileMarker('ordinary-chrome',`${port}\r\n/devtools/browser\r\n`,'chrome');
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'signed-in');
  if(call.method==='Runtime.evaluate')return {result:{value:{snapshot}}};
 },{socketPath:'/devtools/browser'});
 assert.deepEqual(await readLocalRSIAssets({source,browser:'chrome'},{...mock.dependencies,localAppData:chromeRoot}),snapshot);
 await assert.rejects(readLocalRSIAssets({source,browser:'safari'},{...noNetwork,localAppData:chromeRoot}),/Edge 或 Chrome/);
});

test('已知 Beta 数据目录可接入，多个活动浏览器端点时避免猜测',async()=>{
 const betaPort=9135;
 const browserRoot=await profileMarker('edge-channels',`${betaPort}\n${browserPath}`,'edge',' Beta');
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'signed-in');
  if(call.method==='Runtime.evaluate')return {result:{value:{snapshot}}};
 },{debugPort:betaPort});
 assert.deepEqual(await readLocalRSIAssets(edge,{...mock.dependencies,localAppData:browserRoot}),snapshot);
 await profileMarker('edge-channels');
 const probed=[];
 await assert.rejects(readLocalRSIAssets(edge,{
  localAppData:browserRoot,
  fetch:async url=>{probed.push(new URL(url).port);return new Response(null,{status:404});},
  openSocket:()=>assert.fail('不应连接无法区分的浏览器')
 }),/多个|无法区分/);
 assert.deepEqual(probed.sort(),[String(port),String(betaPort)]);
});

test('命令行调试接口不打开 WebSocket，用户拒绝浏览器授权时无 CDP 调用',async()=>{
 await assert.rejects(readLocalRSIAssets(edge,{localAppData,fetch:async()=>new Response(null,{status:200}),
  openSocket:()=>assert.fail('不应连接无确认模式的接口')}),/没有可授权的连接.*原库存已保留/);
 const connected=Promise.withResolvers();
 const mock=mockBrowser(()=>assert.fail('批准前不应发送 CDP 命令'),{readyState:0});
 const task=readLocalRSIAssets(edge,{...mock.dependencies,openSocket:url=>{
  connected.resolve();
  return mock.dependencies.openSocket(url);
 }});
 await connected.promise;
 assert.deepEqual(mock.calls,[]);
 mock.socket.dispatchEvent(new Event('error'));
 await assert.rejects(task,/未获得 Edge 的授权.*点击允许/);
 assert.equal(mock.socket.readyState,3);
});

test('浏览器可以退回 IPv6 本地监听，批准后才发送命令',async()=>{
 const probed=[],pending=Promise.withResolvers();
 const mock=mockBrowser(call=>{
  if(call.method==='Page.getFrameTree')return frame(hangar,'signed-in');
  if(call.method==='Runtime.evaluate')return {result:{value:{snapshot}}};
 },{readyState:0,host:'[::1]'});
 const task=readLocalRSIAssets(edge,{...mock.dependencies,fetch:async (url,options)=>{
  probed.push(url);
  if(url.startsWith('http://127.0.0.1:'))throw Error('IPv4 listener unavailable');
  return mock.dependencies.fetch(url,options);
 },openSocket:url=>{
  pending.resolve();
  return mock.dependencies.openSocket(url);
 }});
 await pending.promise;
 assert.deepEqual(probed,[`http://127.0.0.1:${port}/json/version`,`http://[::1]:${port}/json/version`]);
 assert.deepEqual(mock.calls,[]);
 mock.socket.readyState=1;
 mock.socket.dispatchEvent(new Event('open'));
 assert.deepEqual(await task,snapshot);
 assert.equal(mock.socket.readyState,3);
});

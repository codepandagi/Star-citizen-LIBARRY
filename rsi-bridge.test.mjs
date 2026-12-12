import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {RSI_BOOKMARK_VERSION,scanRSIAssets} from './public/rsi-bookmark.js';

const read=name=>fs.readFileSync('rsi-bridge/'+name,'utf8');
const version=JSON.parse(read('manifest.json')).version;
const dsaOrigin='http://127.0.0.1:8080';
const publicOrigin='http://39.96.114.134:8089';
const officialOrigin='https://scdsa.wiki';
const rsiOrigin='https://robertsspaceindustries.com';
const extensionId='mock-rsi-extension';
const extensionOrigin='chrome-extension://'+extensionId;
const requestId='a'.repeat(32);
const sender=(id,documentId,url,frameId=0)=>({id:extensionId,frameId,tab:{id,windowId:3},documentId,url});
const dsa=sender(10,'dsa-original',dsaOrigin+'/ccu?from=3');
const server=sender(11,'dsa-public',publicOrigin+'/ccu?from=154&to=226');
const packaged=sender(30,'dsa-packaged',extensionOrigin+'/inventory.html?tab=wb');
const rsi=sender(20,'rsi-original',rsiOrigin+'/en/account/pledges');
const completeSnapshot={schema:1,source:'RSI My Hangar',complete:true,bay:'all',bays:['hangar','buyback'],
 account_hash:'c'.repeat(64),checked_at:'2026-11-09T00:00:00Z',rows:[]};

function mockWorker({tabs=[{...rsi.tab,url:rsi.url}],oldContentScript=false}={}){
 const ephemeral={},sent=[],created=[],activated=[],storedLocal=[];
 let listener,installed,removed,updated,connected,toolbarClick;
 const chrome={runtime:{id:extensionId,getManifest:()=>({version}),getURL:file=>extensionOrigin+'/'+file,onMessage:{addListener(fn){listener=fn;}},
  onConnect:{addListener(fn){connected=fn;}},onInstalled:{addListener(fn){installed=fn;}}},
  action:{onClicked:{addListener(fn){toolbarClick=fn;}}},
  storage:{session:{async get(key){return {[key]:structuredClone(ephemeral[key])};},async set(payload){Object.assign(ephemeral,structuredClone(payload));},async remove(key){delete ephemeral[key];}},local:{async remove(key){storedLocal.push(key);}}},
  tabs:{onRemoved:{addListener(fn){removed=fn;}},onUpdated:{addListener(fn){updated=fn;}},async query(){return tabs;},
   async create(opts){created.push(structuredClone(opts));return {id:30};},async update(...args){activated.push(args);},async sendMessage(id,message,target){
   sent.push({id,message:structuredClone(message),target:structuredClone(target)});
   if(message.type==='DSA_CHECK_READY')return oldContentScript?{ok:true}:{ok:true,requestId:message.requestId};
   return {ok:true};
  }}};
 vm.runInContext(read('background.js'),vm.createContext({URL,chrome}));
 const attach=from=>{
  const posted=[];
  let message,disconnect;
  const port={name:'DSA_RSI_INVENTORY',sender:from,closed:false,postMessage(body){posted.push(structuredClone(body));},
   onMessage:{addListener(fn){message=fn;}},onDisconnect:{addListener(fn){disconnect=fn;}},disconnect(){this.closed=true;disconnect?.();}};
  connected(port);
  return {posted,send:body=>message?.(body),disconnect:()=>port.disconnect(),get closed(){return port.closed;}};
 };
 return {ask:(from,message)=>new Promise(resolve=>listener(message,from,result=>resolve(structuredClone(result)))),toolbarClick,attach,installed,removed,updated,ephemeral,sent,created,activated,storedLocal};
}

test('扩展权限仅限指定的 DSA CCU 页面和 RSI，扫描器与共享源码一致',()=>{
 const manifest=JSON.parse(read('manifest.json'));
 assert.equal(manifest.version,'2.5.7');
 assert.equal(manifest.manifest_version,3);
 assert.equal(manifest.incognito,'not_allowed');
 assert.deepEqual(manifest.host_permissions,[rsiOrigin+'/*',dsaOrigin+'/*',officialOrigin+'/*']);
 assert.deepEqual(manifest.permissions,['storage']);
 assert.deepEqual(manifest.content_scripts[0].js,['scanner.js','rsi.js']);
 assert.deepEqual(manifest.content_scripts[0].matches,[rsiOrigin+'/account/pledges*',rsiOrigin+'/en/account/pledges*']);
 assert.deepEqual(manifest.content_scripts[1].matches,[dsaOrigin+'/ccu*',officialOrigin+'/ccu*',publicOrigin+'/ccu',publicOrigin+'/ccu?*']);
 assert.equal(manifest.web_accessible_resources,undefined);
 assert.equal(read('scanner.js'),`// Generated from public/rsi-bookmark.js by build-scanner.mjs.\nconst DSA_RSI_SCANNER_VERSION=${RSI_BOOKMARK_VERSION};\nconst scanDSARSIAssets=${scanRSIAssets.toString()};\n`);
});

test('桥接只允许确切本地页面、主框架和扩展发件人，请求不得传给其它标签或旧文档',async()=>{
 const bridge=mockWorker();
 assert.deepEqual(await bridge.ask(dsa,{type:'DSA_HELLO'}),{version});
 for(const from of [
  sender(10,'bad',dsaOrigin+'/entry/ship'),sender(10,'bad','http://127.0.0.1:8081/ccu'),
  sender(10,'bad','http://39.96.114.134:8089/ccu'),sender(10,'bad',dsaOrigin+'/ccu',1),
  {...dsa,id:'foreign-extension'},{...dsa,tab:{...dsa.tab,incognito:true}},{...dsa,documentLifecycle:'prerender'},
 ])assert.deepEqual(await bridge.ask(from,{type:'DSA_START',requestId}),{ignored:true});
 assert.equal(bridge.sent.length,0);
 assert.match((await bridge.ask(dsa,{type:'DSA_START',requestId:'malformed'})).error,/无效/);
 assert.deepEqual(await bridge.ask(dsa,{type:'DSA_START',requestId}),{ok:true});
 assert.deepEqual(await bridge.ask(dsa,{type:'DSA_START',requestId}),{ok:true});
 assert.match((await bridge.ask(sender(11,'another-dsa',dsa.url),{type:'DSA_START',requestId:'b'.repeat(32)})).error,/正在进行/);
 assert.equal(bridge.sent.filter(x=>x.message.type==='DSA_CHECK_READY').length,1);
 assert.deepEqual(await bridge.ask({...rsi,tab:{id:25}},{type:'RSI_READY',requestId}),{ignored:true});
 assert.deepEqual(await bridge.ask(rsi,{type:'RSI_READY',requestId:'b'.repeat(32)}),{ignored:true});
 await bridge.ask(rsi,{type:'RSI_READY',requestId});
 assert.deepEqual(bridge.sent.at(-1),{id:20,message:{type:'DSA_READ_HANGAR',requestId},target:{documentId:'rsi-original'}});
 assert.deepEqual(await bridge.ask(rsi,{type:'RSI_RESULT',requestId:'c'.repeat(32)}),{ignored:true});
 const returned={...rsi,documentId:'rsi-replaced'};
 const snapshot=completeSnapshot;
 assert.deepEqual(await bridge.ask(returned,{type:'RSI_READY',requestId}),{ignored:true});
 assert.deepEqual(await bridge.ask(returned,{type:'RSI_RESULT',requestId,snapshot}),{ignored:true});
 await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot});
 assert.deepEqual(bridge.sent.at(-1),{id:10,message:{type:'DSA_RESULT',requestId,snapshot},target:{documentId:'dsa-original'}});
 assert.deepEqual(bridge.ephemeral,{});
 assert.deepEqual(await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot}),{ignored:true});
 bridge.installed();
 assert.deepEqual(bridge.storedLocal,['snapshot']);
});

test('正式域名在发起同步的 HTTPS 标签页接收机库，旧 IP 和仿冒地址均不能接收',async()=>{
 const bridge=mockWorker();
 const official=sender(12,'official-ccu',officialOrigin+'/ccu?tab=wb&from=154');
 const direct={type:'DSA_START',requestId};
 assert.deepEqual(await bridge.ask(official,{type:'DSA_HELLO'}),{version});
 for(const url of ['http://scdsa.wiki/ccu','https://scdsa.wiki:444/ccu','https://scdsa.wiki.evil.test/ccu',officialOrigin+'/ccu-other',server.url]){
  assert.deepEqual(await bridge.ask({...official,url},direct),{ignored:true});
 }
 assert.deepEqual(await bridge.ask(official,{type:'DSA_OPEN',requestId}),{ignored:true});
 assert.deepEqual(await bridge.ask(official,direct),{ok:true});
 await bridge.ask(rsi,{type:'RSI_READY',requestId});
 await bridge.ask(server,{type:'DSA_CANCEL',requestId});
 await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot:completeSnapshot});
 assert.deepEqual(bridge.sent.at(-1),{id:12,message:{type:'DSA_RESULT',requestId,snapshot:completeSnapshot},target:{documentId:'official-ccu'}});
 assert.deepEqual(bridge.created,[]);
});

test('公网规划器仅能打开扩展内置页，转交安全型号参数且没有库存数据返回',async()=>{
 const bridge=mockWorker();
 assert.deepEqual(await bridge.ask(server,{type:'DSA_HELLO'}),{version});
 for(const from of [dsa,packaged,{...server,url:publicOrigin+'/ccu-other'},{...server,url:publicOrigin+'/ccu/'},
  {...server,url:'http://39.96.114.134:8090/ccu'},{...server,url:'http://39.96.114.134.evil.test:8089/ccu'},{...server,frameId:1}]){
  assert.deepEqual(await bridge.ask(from,{type:'DSA_OPEN',requestId}),{ignored:true});
 }
 assert.deepEqual(await bridge.ask(server,{type:'DSA_OPEN',requestId:'bad'}),{ignored:true});
 assert.deepEqual(await bridge.ask(server,{type:'DSA_START',requestId}),{ignored:true});
 assert.deepEqual(await bridge.ask(server,{type:'DSA_CANCEL',requestId}),{ignored:true});
 assert.equal(bridge.attach(server).closed,true);
 assert.deepEqual(await bridge.ask(server,{type:'DSA_OPEN',requestId}),{ok:true});
 const malformed={...server,url:publicOrigin+'/ccu?from=154&from=312&to=226%26secret&next=https://example.test#private'};
 assert.deepEqual(await bridge.ask(malformed,{type:'DSA_OPEN',requestId}),{ok:true});
 assert.deepEqual(bridge.created,[
  {windowId:3,url:extensionOrigin+'/inventory.html?tab=wb&from=154&to=226'},
  {windowId:3,url:extensionOrigin+'/inventory.html?tab=wb'}
 ]);
 assert.deepEqual(bridge.sent,[]);
 assert.deepEqual(bridge.ephemeral,{});
});

test('工具栏打开独立库存页，扫描仍需在页内点击',async()=>{
 const bridge=mockWorker();
 await bridge.toolbarClick({windowId:5,incognito:true});
 await bridge.toolbarClick({windowId:6,url:'https://example.test/?from=1&to=2'});
 assert.deepEqual(bridge.created,[{windowId:6,url:extensionOrigin+'/inventory.html?tab=wb'}]);
 assert.deepEqual(bridge.sent,[]);
 assert.deepEqual(bridge.ephemeral,{});
});

test('内置页通过同一私有端口发起和接收，其他内置页和公网页不能接收或取消',async()=>{
 const bridge=mockWorker(),receiver=bridge.attach(packaged);
 const other=bridge.attach(sender(31,'other-private',packaged.url));
 const start={type:'DSA_START',requestId},cancel={type:'DSA_CANCEL',requestId};
 assert.equal(receiver.closed,false);
 assert.equal(bridge.attach({...packaged,url:extensionOrigin+'/not-inventory.html'}).closed,true);
 assert.deepEqual(await bridge.ask(packaged,start),{ignored:true});
 receiver.send(start);
 await bridge.ask(packaged,{type:'DSA_HELLO'});
 await bridge.ask(rsi,{type:'RSI_READY',requestId});
 other.send(cancel);
 assert.deepEqual(await bridge.ask(server,cancel),{ignored:true});
 await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot:completeSnapshot});
 assert.equal(receiver.posted[0].type,'DSA_PROGRESS');
 assert.deepEqual(receiver.posted[1],{type:'DSA_RESULT',requestId,snapshot:completeSnapshot});
 assert.deepEqual(other.posted,[]);
 assert(bridge.sent.every(entry=>entry.id===rsi.tab.id));
 assert.deepEqual(bridge.ephemeral,{});

 receiver.send(start);
 await bridge.ask(packaged,{type:'DSA_HELLO'});
 await bridge.ask(rsi,{type:'RSI_READY',requestId});
 receiver.disconnect();
 await bridge.ask(packaged,{type:'DSA_HELLO'});
 assert.equal(bridge.sent.at(-1).message.type,'DSA_STOP_HANGAR');
 assert.deepEqual(await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot:completeSnapshot}),{ignored:true});
});

test('只连接已打开的常规机库标签，缺失或首次安装时提示用户手动操作',async()=>{
 const unusable=[{...rsi.tab,url:rsiOrigin+'/en/account/buy-back-pledges'},{...rsi.tab,url:rsi.url,incognito:true}];
 for(const [options,reason] of [[{tabs:unusable},/手动打开/],[{oldContentScript:true},/手动刷新/]]){
  const bridge=mockWorker(options);
  assert.match((await bridge.ask(dsa,{type:'DSA_START',requestId})).error,reason);
  assert.deepEqual(bridge.ephemeral,{});
  assert.deepEqual(bridge.created,[]);
  assert.deepEqual(bridge.activated,[]);
  assert.deepEqual(await bridge.ask(rsi,{type:'RSI_READY',requestId}),{ignored:true});
 }
 const otherWindow={...rsi.tab,id:21,windowId:4,url:rsi.url};
 for(const [tabs,expectedId] of [[[otherWindow],21],[[otherWindow,{...rsi.tab,url:rsi.url}],20]]){
  const bridge=mockWorker({tabs});
  assert.deepEqual(await bridge.ask(dsa,{type:'DSA_START',requestId}),{ok:true});
  assert.deepEqual(bridge.sent[0],{id:expectedId,message:{type:'DSA_CHECK_READY',requestId},target:{frameId:0}});
 }
});

test('拒绝不完整快照，登录失效不激活或新开标签，刷新与取消都中止对应会话',async()=>{
 const bridge=mockWorker();
 async function start(){
  assert.deepEqual(await bridge.ask(dsa,{type:'DSA_START',requestId}),{ok:true});
  await bridge.ask(rsi,{type:'RSI_READY',requestId});
 }
 await start();
 await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot:{...completeSnapshot,bays:['hangar']}});
 assert.match(bridge.sent.at(-1).message.error,/完整/);
 assert.equal(bridge.sent.at(-1).message.snapshot,undefined);
 await start();
 await bridge.ask(rsi,{type:'RSI_LOGIN_REQUIRED',requestId});
 assert.match(bridge.sent.at(-1).message.error,/登录.*再点击同步/);
 assert.deepEqual(bridge.created,[]);
 assert.deepEqual(bridge.activated,[]);
 assert.deepEqual(bridge.ephemeral,{});
 await start();
 bridge.updated(rsi.tab.id,{status:'loading'});
 await bridge.ask(dsa,{type:'DSA_HELLO'});
 assert.match(bridge.sent.at(-1).message.error,/刷新或离开/);
 assert.deepEqual(bridge.ephemeral,{});
 await start();
 await bridge.ask(dsa,{type:'DSA_CANCEL',requestId});
 assert.deepEqual(bridge.ephemeral,{});
 assert.deepEqual(bridge.sent.at(-1),{id:20,message:{type:'DSA_STOP_HANGAR',requestId},target:{documentId:'rsi-original'}});
 assert.deepEqual(await bridge.ask(rsi,{type:'RSI_RESULT',requestId,snapshot:completeSnapshot}),{ignored:true});
});

test('RSI 页面只在扩展指令后读，撤销时中止扫描并且不回传资产',async()=>{
 const calls=[];
 const window={addEventListener(){}};window.top=window;
 let listener,scanSignal;
 const chrome={runtime:{id:extensionId,onMessage:{addListener(fn){listener=fn;}},async sendMessage(message){calls.push(structuredClone(message));}}};
 const scanDSARSIAssets=(_,version,signal)=>{
  assert.equal(version,RSI_BOOKMARK_VERSION);scanSignal=signal;
  return new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}));
 };
 vm.runInContext(read('rsi.js'),vm.createContext({window,location:new URL(rsi.url),chrome,AbortController,scanDSARSIAssets,
  DSA_RSI_SCANNER_VERSION:RSI_BOOKMARK_VERSION,setTimeout,clearTimeout}));
 assert.deepEqual(calls,[]);
 assert.equal(scanSignal,undefined);
 listener({type:'DSA_CHECK_READY',requestId},{id:extensionId},()=>{});
 assert.deepEqual(calls,[{type:'RSI_READY',requestId}]);
 assert.equal(scanSignal,undefined);
 listener({type:'DSA_READ_HANGAR',requestId},{id:extensionId,tab:{id:99}},()=>{});
 assert.equal(scanSignal,undefined);
 listener({type:'DSA_READ_HANGAR',requestId},{id:extensionId},()=>{});
 assert.equal(scanSignal.aborted,false);
 listener({type:'DSA_STOP_HANGAR',requestId},{id:extensionId},()=>{});
 assert.equal(scanSignal.aborted,true);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls,[{type:'RSI_READY',requestId}]);
});

test('DSA 页面握手不启动扫描，跨源、伪点击与错误 nonce 不能转发',async()=>{
 const events={},runtime=[],posts=[];
 const window={addEventListener(type,fn){events[type]=fn;},postMessage(message,origin){posts.push({message:structuredClone(message),origin});}};
 window.top=window;
 let extension;
 const document={addEventListener(type,fn,capture){assert.equal(capture,true);events[type]=fn;}};
 const chrome={runtime:{id:extensionId,getManifest:()=>({version}),getURL:file=>extensionOrigin+'/'+file,onMessage:{addListener(fn){extension=fn;}},async sendMessage(message){runtime.push(structuredClone(message));return message.type==='DSA_HELLO'?{version}:{ok:true};}}};
 vm.runInContext(read('dsa.js'),vm.createContext({URL,window,document,location:new URL(dsa.url),chrome,setTimeout:()=>1,clearTimeout:()=>{}}));
 const channel='DSA_RSI_EXTENSION_V2_REQUEST';
 const pageMessage=(type,override={})=>events.message({origin:dsaOrigin,source:window,data:{channel,type,requestId},...override});
 // The actual button can be docked outside #wb, or clicked via a child icon.
 const click=(isTrusted,onSyncButton=true)=>events.click({isTrusted,target:{closest:selector=>onSyncButton&&selector==='button#rsi-sync-start'?{}:null}});
 pageMessage('HELLO');await new Promise(resolve=>setImmediate(resolve));
 assert.equal(posts.at(-1).message.type,'READY');
 assert.equal(posts.at(-1).message.supportsToolbarSync,true);
 assert.equal(posts.at(-1).message.channel,'DSA_RSI_EXTENSION_V2');
 click(false);pageMessage('SYNC');
 click(true,false);pageMessage('SYNC');
 click(true);pageMessage('SYNC',{origin:'https://example.test'});
 pageMessage('SYNC',{data:{channel:'DSA_RSI_EXTENSION_REQUEST',type:'SYNC',requestId}});
 assert.deepEqual(runtime,[{type:'DSA_HELLO'}]);
 pageMessage('SYNC');
 assert.deepEqual(runtime.at(-1),{type:'DSA_START',requestId});
 assert.equal(posts.at(-1).message.type,'READY','Do not emit scan progress before RSI acknowledges readiness');
 extension({type:'DSA_PROGRESS',requestId,message:'正在读取 RSI 机库与回购…'},{id:extensionId},()=>{});
 assert.equal(posts.at(-1).message.type,'PROGRESS');
 pageMessage('SYNC');
 assert.equal(runtime.filter(m=>m.type==='DSA_START').length,1);
 extension({type:'DSA_RESULT',requestId:'b'.repeat(32),snapshot:{rows:['foreign']}},{id:extensionId},()=>{});
 extension({type:'DSA_RESULT',requestId,snapshot:{rows:['foreign']}},{id:'foreign'},()=>{});
 assert.equal(posts.at(-1).message.type,'PROGRESS');
 extension({type:'DSA_RESULT',requestId,snapshot:{rows:[]}},{id:extensionId},()=>{});
 assert.equal(posts.at(-1).message.type,'RESULT');
 assert.deepEqual(posts.at(-1).message.snapshot,{rows:[]});
 click(true);pageMessage('SYNC');
 pageMessage('CANCEL',{data:{channel,type:'CANCEL',requestId:'b'.repeat(32)}});
 assert.equal(runtime.at(-1).type,'DSA_START');
 pageMessage('CANCEL');
 assert.deepEqual(runtime.at(-1),{type:'DSA_CANCEL',requestId});
 extension({type:'DSA_RESULT',requestId,snapshot:{rows:[]}},{id:extensionId},()=>{});
 assert.equal(posts.filter(({message})=>message.type==='RESULT').length,1);
});

test('Edge 扩展上下文失效时握手和取消保持安静，用户发起同步会收到恢复提示',async()=>{
 const events={},runtime=[],posts=[];
 const window={
  addEventListener(type,fn){events[type]=fn;},
  postMessage(message,origin){posts.push({message:structuredClone(message),origin});}
 };
 window.top=window;
 const document={addEventListener(type,fn){events[type]=fn;}};
 let failType='DSA_HELLO',receive;
 const chrome={runtime:{
  id:extensionId,getManifest:()=>({version}),getURL:file=>extensionOrigin+'/'+file,
  onMessage:{addListener(fn){receive=fn;}},
  sendMessage(message){
   runtime.push(structuredClone(message));
   if(message.type===failType)throw Error('Extension context invalidated.');
   return Promise.resolve(message.type==='DSA_HELLO'?{version}:{ok:true});
  }
 }};
 vm.runInContext(read('dsa.js'),vm.createContext({URL,window,document,location:new URL(dsa.url),chrome,setTimeout:()=>1,clearTimeout:()=>{}}));
 const send=type=>events.message({origin:dsaOrigin,source:window,data:{channel:'DSA_RSI_EXTENSION_V2_REQUEST',type,requestId}});
 const click=()=>events.click({isTrusted:true,target:{closest:()=>true}});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));

 assert.doesNotThrow(()=>send('HELLO'));
 await settle();
 assert.deepEqual(posts,[]);
 assert.deepEqual(runtime,[{type:'DSA_HELLO'}]);

 failType='DSA_START';
 click();
 assert.doesNotThrow(()=>send('SYNC'));
 await settle();
 const error=posts.at(-1).message;
 assert.equal(error.type,'RESULT');
 assert.equal(error.requestId,requestId);
 assert.match(error.error,/扩展|刷新|重新加载/);

 failType='DSA_CANCEL';
 click();
 send('SYNC');
 await settle();
 const count=posts.length;
 assert.doesNotThrow(()=>send('CANCEL'));
 await settle();
 assert.deepEqual(runtime.at(-1),{type:'DSA_CANCEL',requestId});
 receive({type:'DSA_RESULT',requestId,snapshot:{rows:[]}},{id:extensionId},()=>{});
 assert.equal(posts.length,count);
});

test('公网网页只有真实点击能打开内置页，没有扫描及接收库存的监听',async()=>{
 const events={},runtime=[],posts=[];
 const window={addEventListener(type,fn){events[type]=fn;},postMessage(message,origin){posts.push({message:structuredClone(message),origin});}};
 window.top=window;
 const document={addEventListener(type,fn){events[type]=fn;}};
 const chrome={runtime:{id:extensionId,getManifest:()=>({version}),getURL:file=>extensionOrigin+'/'+file,
  onMessage:{addListener(){assert.fail('公网不应监听快照');}},
  connect(){assert.fail('公网不应连接库存端口');},
  async sendMessage(message){runtime.push(structuredClone(message));return message.type==='DSA_HELLO'?{version}:{ok:true};}}};
 vm.runInContext(read('dsa.js'),vm.createContext({URL,window,document,location:new URL(server.url),chrome}));
 const send=(type,origin=publicOrigin)=>events.message({source:window,origin,data:{channel:'DSA_RSI_EXTENSION_V2_REQUEST',type,requestId}});
 const click=isTrusted=>events.click({isTrusted,target:{closest:()=>true}});
 send('HELLO');
 send('OPEN');
 click(false);send('OPEN');
 click(true);send('SYNC');
 send('OPEN','https://example.test');
 assert.deepEqual(runtime,[{type:'DSA_HELLO'}]);
 send('OPEN');
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(runtime,[{type:'DSA_HELLO'},{type:'DSA_OPEN',requestId}]);
 assert.deepEqual(posts.map(({message,origin})=>[message.type,origin]),[['READY',publicOrigin],['OPENED',publicOrigin]]);
 assert(posts.every(({message})=>!('snapshot'in message)&&message.version===version));
});

test('内置页用到的模块，静态 import 只能指向同样打进包里的文件',()=>{
 // 2026-12-10：机库页静态引用了没打包的 /ccu 工作台，内置页整页打不开；规划器引用的 fleet-canvas.js 同样漏在包外。
 const build=fs.readFileSync('rsi-bridge/build-package.mjs','utf8');
 const list=name=>[...build.match(new RegExp('const '+name+'=\\[([^\\]]*)\\]'))[1].matchAll(/'([^']+)'/g)].map(([,file])=>file);
 const shipped=new Set([...list('publicModules'),...list('bridgeFiles')]);
 for(const file of list('publicModules')){
  const source=fs.readFileSync(path.join('public',file),'utf8');
  for(const [,spec] of source.matchAll(/^import\s+(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)){
   assert.ok(shipped.has(spec.replace(/^\.\//,'')),file+' 引用了没有打包的 '+spec);
  }
 }
 for(const file of fs.readdirSync('rsi-bridge').filter(name=>/\.(js|html)$/.test(name))){
  const source=fs.readFileSync(path.join('rsi-bridge',file),'utf8');
  for(const [,spec] of source.matchAll(/^import\s+(?:[^'"]*?\sfrom\s+)?['"]\.\/public\/([^'"]+)['"]/gm)){
   assert.ok(shipped.has(spec),'内置页引用了没有打包的 public/'+spec);
  }
 }
});
test('提供下载的 ZIP 内含当前桥接代码、扫描器、内置页及其依赖',()=>{
 execFileSync(process.platform==='win32'?'python':'python3',['-c',`
from pathlib import Path
from zipfile import ZipFile
with ZipFile('public/rsi-bridge.zip') as archive:
    assert archive.testzip() is None
    import json
    ships=json.loads(archive.read('data/catalog.json'))['ships']
    history={row['id']: row for row in json.loads(archive.read('data/history.json'))}
    prices=json.loads(archive.read('data/snapshot.json'))
    assert {row['id'] for row in prices} == set(history) == {ship['id'] for ship in ships}
    thumbs={ship['thumbnail'].lstrip('/') for ship in ships if ship.get('thumbnail')}
    assert thumbs and thumbs == {name for name in archive.namelist() if name.startswith('offline-assets/')}
    for thumb in thumbs:
        assert archive.read(thumb) == (Path('public') / thumb).read_bytes(), thumb
    for row in prices:
        recent=next((r for r in history[row['id']]['rows'] if r['warbond'] is not None), {})
        assert row['warbond']==recent.get('warbond') and row['date']==recent.get('date')
    assert b'class="workspace-tabs"' not in archive.read('inventory.html')
    for path in Path('rsi-bridge').iterdir():
        if path.suffix in {'.js', '.html', '.css', '.json', '.md'}:
            assert archive.read(path.name).decode().splitlines() == path.read_text(encoding='utf-8').splitlines(), path.name
    assert archive.read('ccu-market.css') == Path('public/ccu-market.css').read_bytes()
    for name in ['public/rsi-sync.js', 'public/inventory-ui.js', 'public/fleet-canvas.js', 'public/ccu-market.js', 'public/ccu-ticket-desk.js', 'public/ccu-chain.js', 'public/ccu-stock-plan.js', 'public/ccu-chain-view.js', 'public/ccu-ship-snapshot.js', 'public/ccu-ship-art.js', 'public/ccu-workbench.js']:
        assert archive.read(name).decode().splitlines() == Path(name).read_text(encoding='utf-8').splitlines(), name
`]);
});
test('no creator video is attributed to multiple accounts',()=>{const d=JSON.parse(fs.readFileSync('public/creators/videos.json')),seen=new Map();for(const [mid,a]of Object.entries(d.accounts))for(const k of ['latest','popular'])for(const v of a[k]){assert(!seen.has(v.bvid)||seen.get(v.bvid)===mid);seen.set(v.bvid,mid);}});

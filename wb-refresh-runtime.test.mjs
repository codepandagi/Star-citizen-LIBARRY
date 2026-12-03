import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createWbRefreshRuntime,readWbRefreshStatus,sanitizeWbRefreshStatus} from './wb-refresh-runtime.mjs';
import {createServer} from './server.mjs';

const FILES=['sources/wb-history.json','sources/ccu-official-review.json','public/maintenance-log.json'];
const event={added:1,files:FILES};
async function setup(){
 const base=fileURLToPath(new URL('./work/wb-runtime-tests/',import.meta.url));await fs.mkdir(base,{recursive:true});const root=await fs.mkdtemp(path.join(base,'runtime-'));
 await fs.mkdir(path.join(root,'sources'));await fs.writeFile(path.join(root,'wb-refresh.config.json'),JSON.stringify({enabled:true}));await fs.writeFile(path.join(root,'wb-refresh-delivery.py'),'# fixed trusted helper fixture\n');
 await fs.writeFile(path.join(root,'wb-refresh-mirrors.local.json'),JSON.stringify({root,python:path.join(root,'python.exe'),private_marker:'DO-NOT-EXPOSE',destinations:['F:/private/mirror']}));
 return {root,cleanup:()=>{assert(path.resolve(root).startsWith(path.resolve(base)+path.sep));return fs.rm(root,{recursive:true,force:true});}};
}
function harness(root,{env={},autoResult=null}={}){
 let callbacks,starts=0,stops=0;const children=[],calls=[];
 const runtime=createWbRefreshRuntime({root,env,serviceFactory:options=>{callbacks=options;return {start(){starts++;},async stop(){stops++;}};},spawnImpl:(command,args,options)=>{
  const child=new EventEmitter();child.stdout=new PassThrough();child.stderr=new PassThrough();children.push(child);calls.push({command,args,options});
  if(autoResult)setImmediate(()=>{child.stdout.write(JSON.stringify(autoResult.body));child.emit('close',autoResult.code??0,null);});return child;
 }});
 return {runtime,children,calls,get callbacks(){return callbacks;},get starts(){return starts;},get stops(){return stops;}};
}
async function until(predicate){for(let n=0;n<100;n++){if(predicate())return;await new Promise(resolve=>setTimeout(resolve,5));}throw Error('fixture wait timed out');}
function finish(child,result,code=0){child.stdout.write(JSON.stringify(result));child.emit('close',code,null);}

test('构造运行时或读取状态不启动采集；只有显式主入口start启动一次',async()=>{
 const base=await setup(),h=harness(base.root);
 try{assert.equal(h.starts,0);assert.equal((await h.runtime.status()).running,false);assert.equal(h.starts,0);await Promise.all([h.runtime.start(),h.runtime.start()]);assert.equal(h.starts,1);assert.equal((await h.runtime.status()).running,true);await h.runtime.stop();assert.equal(h.stops,1);}finally{await h.runtime.stop();await base.cleanup();}
});
test('环境禁用、离线标记和关闭配置均不创建后台服务或子进程',async()=>{
 for(const mode of ['env','offline','config']){
  const base=await setup();if(mode==='offline')await fs.writeFile(path.join(base.root,'OFFLINE'),'1');if(mode==='config')await fs.writeFile(path.join(base.root,'wb-refresh.config.json'),'{}');
  const h=harness(base.root,{env:mode==='env'?{DSA_WB_REFRESH:'0'}:{}});
  try{await h.runtime.start();const status=await h.runtime.status();assert.equal(status.enabled,false);assert.equal(status.running,false);assert.equal(h.starts,0);assert.equal(h.calls.length,0);}finally{await h.runtime.stop();await base.cleanup();}
 }
});
test('数据成功回调调用固定helper/私有配置且windowsHide，不拼接shell命令',async()=>{
 const base=await setup(),h=harness(base.root,{autoResult:{body:{status:'delivered',mirrors_updated:2,files_updated:6,manifest:'F:/private/backups/manifest.json'},code:0}});
 try{await h.runtime.start();await h.callbacks.onDataChanged(event);assert.equal(h.calls.length,1);const call=h.calls[0];assert.equal(call.command,path.join(base.root,'python.exe'));assert.deepEqual(call.args,[path.join(base.root,'wb-refresh-delivery.py'),'--config',path.join(base.root,'wb-refresh-mirrors.local.json')]);assert.equal(call.options.windowsHide,true);assert.equal(call.options.shell,false);assert.equal(call.options.cwd,base.root);const status=await h.runtime.status();assert.equal(status.delivery.status,'delivered');assert.equal(status.delivery.mirrors_updated,2);assert.equal(status.delivery.pending_changes,false);assert(!JSON.stringify(status).includes('private'));assert(!JSON.stringify(status).includes(base.root));}finally{await h.runtime.stop();await base.cleanup();}
});
test('多个数据回调串行交付，停止等待已开始的交付安全完成',async()=>{
 const base=await setup(),h=harness(base.root);
 try{await h.runtime.start();const first=h.callbacks.onDataChanged(event),second=h.callbacks.onDataChanged(event);await until(()=>h.children.length===1);assert.equal(h.calls.length,1);finish(h.children[0],{status:'unchanged'});await first;await until(()=>h.children.length===2);let stopped=false;const stop=h.runtime.stop().then(()=>{stopped=true;});await new Promise(resolve=>setTimeout(resolve,10));assert.equal(stopped,false);finish(h.children[1],{status:'delivered'});await second;await stop;assert.equal(stopped,true);}finally{await h.runtime.stop();await base.cleanup();}
});
test('冲突按退出码记录并暂停自动交付，私有配置变更后才允许重试',async()=>{
 const base=await setup(),h=harness(base.root,{autoResult:{body:{status:'conflict',details:[{path:'F:/private/manual.json'}],error:'F:/secret conflict'},code:3}});
 try{await h.runtime.start();await h.callbacks.onDataChanged(event);let status=await h.runtime.status();assert.equal(status.delivery.status,'conflict');assert.equal(status.delivery.requires_attention,true);assert.equal(status.delivery.exit_code,3);await h.callbacks.onDataChanged(event);assert.equal(h.calls.length,1);status=await readWbRefreshStatus(base.root);assert.equal(status.delivery.status,'conflict');assert(!JSON.stringify(status).includes('secret'));await fs.appendFile(path.join(base.root,'wb-refresh-mirrors.local.json'),'\n');await h.callbacks.onDataChanged(event);assert.equal(h.calls.length,2);}finally{await h.runtime.stop();await base.cleanup();}
});
test('无私有配置、来源root不符及非固定文件回调不会执行helper',async()=>{
 for(const mode of ['missing','wrong-root','other-file']){
  const base=await setup();if(mode==='missing')await fs.rm(path.join(base.root,'wb-refresh-mirrors.local.json'));if(mode==='wrong-root')await fs.writeFile(path.join(base.root,'wb-refresh-mirrors.local.json'),JSON.stringify({root:path.dirname(base.root)}));const h=harness(base.root);
  try{await h.runtime.start();await h.callbacks.onDataChanged(mode==='other-file'?{files:['private-inventory.json']}:event);assert.equal(h.calls.length,0);assert.equal((await h.runtime.status()).delivery.requires_attention,true);}finally{await h.runtime.stop();await base.cleanup();}
 }
});
test('helper退出状态不匹配、无法启动或回滚失败均不虚报同步成功',async()=>{
 for(const response of [{body:{status:'delivered',manifest:'F:/private'},code:3},{body:{status:'rollback_failed',details:['C:/private']},code:6}]){
  const base=await setup(),h=harness(base.root,{autoResult:response});try{await h.runtime.start();await h.callbacks.onDataChanged(event);const status=await h.runtime.status();assert.equal(status.delivery.requires_attention,true);assert.equal(status.delivery.pending_changes,true);assert.notEqual(status.delivery.status,'delivered');assert(!JSON.stringify(status).includes('private'));}finally{await h.runtime.stop();await base.cleanup();}
 }
 const base=await setup(),h=harness(base.root);try{await h.runtime.start();const result=h.callbacks.onDataChanged(event);await until(()=>h.children.length===1);h.children[0].emit('error',Error('ENOENT C:/private/python.exe'));await result;assert.equal((await h.runtime.status()).delivery.status,'failed');}finally{await h.runtime.stop();await base.cleanup();}
});
test('公开状态严格白名单，不泄漏本地路径、异常详情、令牌和helper输出',()=>{
 const status=sanitizeWbRefreshStatus({collector:{status:'complete',requests:3,added:0,callback_error:'F:/private/path',discoveries:[{private:'x'}],sources:[{id:'rsi',url:'https://robertsspaceindustries.com/en/comm-link/rss?token=SECRET',status:'received',reason:'C:/private'},{id:'bad',url:'file:///C:/secret',status:'C:/secret'}]},delivery:{status:'conflict',manifest:'F:/secret',config_fingerprint:'secret',private_error:'secret',requires_attention:true},running:true});
 const text=JSON.stringify(status);assert(!/SECRET|private|secret|file:|C:\//.test(text));assert.equal(status.sources[1].url,null);assert.equal(status.sources[0].url,'https://robertsspaceindustries.com/en/comm-link/rss');assert.equal(status.discovered_articles,1);
});
test('createServer仅提供只读状态，查询参数不触发后台且POST被拒绝',async()=>{
 let reads=0,starts=0;const server=createServer(undefined,{wbRefreshRuntime:{start(){starts++;},async status(){reads++;return {running:false,status:'status_only'};}}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{const url='http://127.0.0.1:'+server.address().port+'/api/ccu/wb-refresh?run=1&python=evil';const response=await fetch(url);assert.equal(response.status,200);assert.deepEqual(await response.json(),{running:false,status:'status_only'});assert.equal(reads,1);assert.equal(starts,0);assert.equal((await fetch(url,{method:'POST',body:'{}'})).status,405);assert.equal(reads,1);assert.equal(starts,0);}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

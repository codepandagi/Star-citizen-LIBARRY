import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {Writable} from 'node:stream';
import {finished} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {sandboxAsset} from './sandbox-assets.mjs';

const workRoot=path.resolve(fileURLToPath(new URL('./work/',import.meta.url)));
function smallGLB(marker){
 const json=Buffer.from(JSON.stringify({asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],extras:{marker}}));
 const padded=Buffer.alloc(Math.ceil(json.length/4)*4,0x20);json.copy(padded);
 const bytes=Buffer.alloc(20+padded.length);bytes.write('glTF',0,'ascii');bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);bytes.writeUInt32LE(padded.length,12);bytes.writeUInt32LE(0x4e4f534a,16);padded.copy(bytes,20);return bytes;
}
async function fixture(run){
 fs.mkdirSync(workRoot,{recursive:true});const root=fs.mkdtempSync(path.join(workRoot,'sandbox-asset-route-test-'));
 const bytes=smallGLB('Bengal historical public-display fixture'),digest=createHash('sha256').update(bytes).digest('hex');
 const historical={id:'bengal-length',name:'Bengal',model_url:'/models/bengal.glb',model_sha256:digest,remote_model:null};
 const alias={...historical,id:'bengal-history-alias',name:'Bengal historical alias'};
 const legacy={id:'legacy-id',name:'Legacy metadata without a content hash',model_url:'/models/legacy.glb',remote_model:null};
 const ships=[historical,alias,legacy];const modelRoot=path.join(root,'public/models');fs.mkdirSync(modelRoot,{recursive:true});
 fs.writeFileSync(path.join(modelRoot,'bengal.glb'),bytes);fs.writeFileSync(path.join(modelRoot,'legacy.glb'),smallGLB('legacy fixture'));
 // A real but unregistered filename must not bypass the catalog allowlist.
 fs.writeFileSync(path.join(modelRoot,'bengal-length.glb'),smallGLB('wrong id-derived filename'));
 const catalogFile=path.join(root,'public/sandbox-catalog.json');const writeCatalog=list=>fs.writeFileSync(catalogFile,JSON.stringify({ships:list}));writeCatalog(ships);
 fs.writeFileSync(path.join(root,'OFFLINE'),'fixture only\n');
 const priorFetch=globalThis.fetch;let fetchCalls=0,fetcher=()=>{throw Error('Network is forbidden in sandbox route fixtures');};
 globalThis.fetch=async(...args)=>{fetchCalls++;return fetcher(...args);};
 try{return await run({root,bytes,digest,ships,historical,alias,legacy,writeCatalog,fetchCalls:()=>fetchCalls,mockFetch:fn=>{fetcher=fn;}});}
 finally{globalThis.fetch=priorFetch;const resolved=path.resolve(root);assert.equal(path.dirname(resolved),workRoot);assert(path.basename(resolved).startsWith('sandbox-asset-route-test-'));fs.rmSync(resolved,{recursive:true,force:true});}
}
async function request(root,pathname,{method='GET',headers={},publicCacheDirectory}={}){
 const chunks=[];const res=new Writable({write(chunk,_encoding,callback){chunks.push(Buffer.from(chunk));callback();}});
 res.req={method,headers};res.writeHead=(status,values)=>{res.statusCode=status;res.headers=Object.fromEntries(Object.entries(values||{}).map(([key,value])=>[key.toLowerCase(),value]));return res;};
 const handled=await sandboxAsset(root,new URL(pathname,'http://fixture.invalid'),res,{publicCacheDirectory});
 if(handled)await finished(res);else res.destroy();
 return {handled,status:res.statusCode,headers:res.headers||{},body:Buffer.concat(chunks)};
}

test('Bengal历史目录ID与文件名不同，按model_url提供正确GLB且不回退到ID文件',()=>fixture(async f=>{
 assert.notEqual(f.historical.model_url,'/models/'+f.historical.id+'.glb');
 const r=await request(f.root,f.historical.model_url);assert.equal(r.handled,true);assert.equal(r.status,200);assert.deepEqual(r.body,f.bytes);assert.equal(r.body.toString('ascii',0,4),'glTF');assert.equal(r.headers['content-type'],'model/gltf-binary');assert.equal(r.headers['content-length'],f.bytes.length);assert.equal(r.headers['x-content-type-options'],'nosniff');
 const wrong=await request(f.root,'/models/bengal-length.glb');assert.equal(wrong.handled,false);assert.equal(wrong.body.length,0);assert.equal(f.fetchCalls(),0);
}));

test('不同目录别名共享model_url时共用同一外形和ETag，不依赖首个记录的ID',()=>fixture(async f=>{
 const first=await request(f.root,f.historical.model_url);f.writeCatalog([f.alias,f.legacy]);const aliasFirst=await request(f.root,f.alias.model_url);
 assert.equal(first.status,200);assert.equal(aliasFirst.status,200);assert.deepEqual(first.body,aliasFirst.body);assert.equal(first.headers.etag,aliasFirst.headers.etag);assert.equal(aliasFirst.headers.etag,'"'+f.digest+'"');assert.equal(f.fetchCalls(),0);
}));

test('HEAD返回模型长度及缓存身份而没有GLB正文，条件HEAD也可返回304',()=>fixture(async f=>{
 const get=await request(f.root,'/models/bengal.glb');const head=await request(f.root,'/models/bengal.glb',{method:'HEAD'});
 assert.equal(head.status,200);assert.equal(head.body.length,0);assert.equal(head.headers['content-length'],get.body.length);assert.equal(head.headers.etag,get.headers.etag);assert.equal(head.headers['content-type'],get.headers['content-type']);
 const unchanged=await request(f.root,'/models/bengal.glb',{method:'HEAD',headers:{'if-none-match':head.headers.etag}});assert.equal(unchanged.status,304);assert.equal(unchanged.body.length,0);assert.equal(unchanged.headers.etag,head.headers.etag);assert.equal(f.fetchCalls(),0);
}));

test('准确ETag命中返回无正文304，旧身份必须返回当前模型；无SHA元资料仍有稳定条件缓存',()=>fixture(async f=>{
 const get=await request(f.root,'/models/bengal.glb');const same=await request(f.root,'/models/bengal.glb',{headers:{'if-none-match':get.headers.etag}});assert.equal(same.status,304);assert.equal(same.body.length,0);assert.equal(same.headers.etag,get.headers.etag);
 const stale=await request(f.root,'/models/bengal.glb',{headers:{'if-none-match':'"old-model-version"'}});assert.equal(stale.status,200);assert.deepEqual(stale.body,f.bytes);
 const legacy=await request(f.root,f.legacy.model_url);assert.match(legacy.headers.etag,/^"[a-f0-9]+-[a-f0-9]+"$/);const legacy304=await request(f.root,f.legacy.model_url,{headers:{'if-none-match':legacy.headers.etag}});assert.equal(legacy304.status,304);assert.equal(legacy304.body.length,0);assert.equal(f.fetchCalls(),0);
}));

test('版本参数仅与当前SHA准确一致才immutable，旧版本或无版本请求必须重新验证',()=>fixture(async f=>{
 const exact=await request(f.root,'/models/bengal.glb?dsa-model-version='+f.digest);assert.equal(exact.status,200);assert.equal(exact.headers['cache-control'],'public,max-age=31536000,immutable');assert.deepEqual(exact.body,f.bytes);
 for(const query of ['', '?dsa-model-version=stale', '?dsa-model-version=', '?dsa-model-version='+f.digest.toUpperCase()]){
  const r=await request(f.root,'/models/bengal.glb'+query);assert.equal(r.status,200);assert.equal(r.headers['cache-control'],'public,max-age=0,must-revalidate');assert(!r.headers['cache-control'].includes('immutable'));
 }
 const head=await request(f.root,'/models/bengal.glb?dsa-model-version='+f.digest,{method:'HEAD'});assert.equal(head.body.length,0);assert.equal(head.headers['cache-control'],'public,max-age=31536000,immutable');assert.equal(f.fetchCalls(),0);
}));

test('拒绝未注册、目录穿越、编码分隔符和非GLB路径，现存额外文件不能绕过白名单',()=>fixture(async f=>{
 for(const pathname of ['/models/unregistered.glb','/models/bengal-length.glb','/models/.glb','/models/Bengal.glb','/models/bengal.GLB','/models/bengal.glb/extra','/models/%2e%2e%2fserver.glb','/models/..%5cserver.glb','/models/bengal%2f..%2fserver.glb','/models/%00bengal.glb','/models/../server.mjs','/vendor/server.mjs','/unrelated/models/bengal.glb']){
  const r=await request(f.root,pathname);assert.equal(r.handled,false,pathname);assert.equal(r.body.length,0,pathname);
 }
 assert.equal(f.fetchCalls(),0);
}));

test('离线注册模型丢失时返回明确404，不能触发远程抓取或错误提供其它模型',()=>fixture(async f=>{
 f.writeCatalog([...f.ships,{id:'missing-historical-id',name:'Missing fixture',model_url:'/models/missing.glb',remote_model:'https://huggingface.co/datasets/scsh/sc-ships/resolve/main/missing.glb'}]);
 const r=await request(f.root,'/models/missing.glb');assert.equal(r.handled,true);assert.equal(r.status,404);assert.equal(r.headers['x-dsa-model-state'],'offline');assert.match(r.body.toString(),/离线包使用尺寸参考模型/);assert.equal(f.fetchCalls(),0);
}));

function coldModel(f){
 fs.unlinkSync(path.join(f.root,'OFFLINE'));
 const modelPath='Cold Ship/model.glb',url='/models/cold.glb';
 const remote_model='https://huggingface.co/datasets/scsh/sc-ships/resolve/main/Cold%20Ship/model.glb';
 f.writeCatalog([...f.ships,{id:'cold',model_url:url,remote_model,model_bytes:f.bytes.length}]);
 fs.mkdirSync(path.join(f.root,'sources'));
 fs.writeFileSync(path.join(f.root,'sources/ship-model-tree.json'),JSON.stringify([{path:modelPath,lfs:{oid:f.digest,size:f.bytes.length}}]));
 return {url,remote_model,file:path.join(f.root,'public/models/cold.glb')};
}

test('冷模型HEAD不触发下载，并发GET共享经上游LFS哈希核验的镜像下载',()=>fixture(async f=>{
 const cold=coldModel(f),seen=[];
 f.mockFetch((source,options)=>{
  assert.equal(options.redirect,'manual');seen.push(new URL(source).hostname);
  if(seen.length===1)return new Response(null,{status:302,headers:{location:'https://cas-bridge.xethub.hf.co/model'}});
  return new Response(f.bytes);
 });
 const head=await request(f.root,cold.url,{method:'HEAD'});
 assert.equal(head.status,202);assert.equal(head.headers['x-dsa-model-state'],'uncached');assert.equal(head.body.length,0);assert.equal(f.fetchCalls(),0);
 const pair=await Promise.all([request(f.root,cold.url),request(f.root,cold.url)]);
 assert.deepEqual(seen,['hf-mirror.com','cas-bridge.xethub.hf.co']);
 for(const r of pair){assert.equal(r.status,200);assert.deepEqual(r.body,f.bytes);}
 assert.deepEqual(fs.readFileSync(cold.file),f.bytes);
 assert.equal((await request(f.root,cold.url,{method:'HEAD'})).status,200);
}));

test('镜像返回同大小错误GLB时拒绝使用，原站相同LFS内容才写入缓存',()=>fixture(async f=>{
 const cold=coldModel(f),incorrect=Buffer.from(f.bytes);incorrect[incorrect.length-4]^=1;
 f.mockFetch(source=>new Response(source===cold.remote_model?f.bytes:incorrect));
 const r=await request(f.root,cold.url);
 assert.equal(r.status,200);assert.equal(f.fetchCalls(),2);assert.deepEqual(r.body,f.bytes);assert.deepEqual(fs.readFileSync(cold.file),f.bytes);
}));

test('公网站点冷模型回退立即返回 202，只向独立目录写入经哈希核验的文件',()=>fixture(async f=>{
 const cold=coldModel(f),fallback='/api/sandbox-models/cold.glb';
 const publicCacheDirectory=path.join(f.root,'private-cache');
 assert.equal((await request(f.root,fallback)).headers['x-dsa-model-state'],'offline');
 let finishDownload;
 f.mockFetch(()=>new Promise(resolve=>{finishDownload=()=>resolve(new Response(f.bytes));}));
 const [first,second]=await Promise.all([1,2].map(()=>request(f.root,fallback,{publicCacheDirectory})));
 for(const pending of [first,second]){
  assert.equal(pending.status,202);
  assert.equal(pending.headers['x-dsa-model-state'],'pending');
  assert.equal(pending.headers['cache-control'],'no-store');
 }
 assert.equal(f.fetchCalls(),1);
 finishDownload();
 let cached;
 for(let attempt=0;attempt<50;attempt++){
  cached=await request(f.root,fallback,{publicCacheDirectory});
  if(cached.status===200)break;
  await new Promise(resolve=>setTimeout(resolve,10));
 }
 assert.equal(cached.status,200);
 assert.deepEqual(cached.body,f.bytes);
 assert.equal(cached.headers.etag,'"'+f.digest+'"');
 assert(!fs.existsSync(cold.file));
 assert(fs.existsSync(path.join(publicCacheDirectory,f.digest+'.glb')));
 fs.writeFileSync(path.join(f.root,'OFFLINE'),'offline bundle');
 assert.equal((await request(f.root,fallback,{publicCacheDirectory})).headers['x-dsa-model-state'],'offline');
}));

test('外部模型源失败为短时可重试503，阻止重定向内网且不写坏缓存',()=>fixture(async f=>{
 const cold=coldModel(f);
 f.mockFetch(source=>{
  if(source===cold.remote_model)throw Error('Connection timeout');
  assert.equal(new URL(source).hostname,'hf-mirror.com');
  return new Response(null,{status:302,headers:{location:'http://127.0.0.1/private'}});
 });
 for(let i=0;i<2;i++){
  const r=await request(f.root,cold.url);
  assert.equal(r.status,503);assert.equal(r.headers['x-dsa-model-state'],'upstream');assert(Number(r.headers['retry-after'])>0);assert.match(r.body.toString(),/稍后重试/);
 }
 assert.equal(f.fetchCalls(),2);assert(!fs.existsSync(cold.file));assert(!fs.existsSync(cold.file+'.tmp'));
}));

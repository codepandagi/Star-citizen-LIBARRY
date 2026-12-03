import {createHash} from 'node:crypto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {createServer} from './server.mjs';
import {createPublicModelCache} from './public/sandbox-model-cache.js';
import {overlaps,within,pack,sanitizeScene,regularCapacity} from './public/sandbox-math.js';
test('旋转包围盒相交与贴边不重叠',()=>{const a={x:0,y:0,z:0,dim:{width:2,length:4,height:2},rotation:0};assert(overlaps(a,{...a,x:1}));assert(!overlaps(a,{...a,x:2}));assert(!overlaps(a,{...a,y:2}));assert(overlaps(a,{...a,rotation:90}));});
test('旋转后超界与高度均被检查',()=>{const o={x:0,y:0,z:0,rotation:0,dim:{width:2,length:4,height:2}},area={width:2,length:4,height:2};assert(within(o,area));assert(!within({...o,rotation:90},area));assert(!within({...o,y:1},area));});
test('标准货箱铺放考虑容量、已有对象和旋转',()=>{const dim={width:1.25,length:1.25,height:1.25},area={width:5,length:5,height:5};const r=pack(dim,area,[],200,64,1);assert.equal(r.length,64);assert(r.every(x=>within(x,area)));for(let i=0;i<r.length;i++)assert(r.every((x,j)=>i===j||!overlaps(x,r[i])));assert.equal(pack(dim,area,[r[0]],200,64,1).length,63);});
test('方案导入拒绝未知模型、无效尺寸与过量对象',()=>{const c=[{id:'ship',kind:'ship'}],base={schema:1,host:'ship',objects:[]};assert.equal(sanitizeScene(base,c).host,'ship');assert.throws(()=>sanitizeScene({...base,objects:[{def:'no',x:0,y:0,z:0,rotation:0}]},c));assert.throws(()=>sanitizeScene({...base,area:{width:-1,length:1,height:1}},c));assert.throws(()=>sanitizeScene({...base,objects:Array(201).fill({})},c));});
test('目录模型均有完整尺寸，源货格重复标识未累加',()=>{const c=JSON.parse(fs.readFileSync('public/sandbox-catalog.json'));assert.equal(new Set(c.ships.map(x=>x.id)).size,c.ships.length);assert(c.ships.every(x=>[x.dim.width,x.dim.length,x.dim.height].every(v=>v>0)));assert.equal(c.boxes.find(x=>x.id==='cargo-32').dim.length,10);assert.equal(c.ships.find(x=>x.name==='Carrack').grids.filter(g=>g.width===5&&g.length===5&&g.height===5).length,1);});
test('沙盒导入忽略型号首尾空格但不混用不同代际或变体，并保留人工模型覆写',()=>{
 const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-sandbox-model-identity-'));
 try{
  for(const dir of ['sources/official-models','storage','public','raw'])fs.mkdirSync(path.join(fixture,dir),{recursive:true});
  const names=['F7C-M Super Hornet Mk II','Ballista','Lynx','C8X Pisces Expedition','A1 Spirit','Ares Inferno'];
  const tree=names.map((name,i)=>({path:(i===2?'  '+name+' ':name)+'/model.glb',size:100+i}));
  tree.push({path:'Ursa/model.glb',size:500},{path:'Galaxy/model.glb',size:600});
  fs.writeFileSync(path.join(fixture,'sources/ship-model-tree.json'),JSON.stringify(tree));
  fs.writeFileSync(path.join(fixture,'sources/official-models/catalog-overrides.json'),JSON.stringify([{id:'galaxy',model_url:'/models/verified-galaxy.glb',model_source:'reviewed exact variant'}]));
  fs.writeFileSync(path.join(fixture,'raw/vehicles_all.json'),'[]');
  const db=new DatabaseSync(path.join(fixture,'storage/library.sqlite'));db.exec('CREATE TABLE details (slug TEXT, kind TEXT, payload TEXT)');
  try{for(const name of [...names.map(n=>' '+n+' '),'F7C-M Super Hornet','Ursa Medivac','Galaxy'])db.prepare('INSERT INTO details VALUES (?,?,?)').run(name.trim().toLowerCase().replaceAll(' ','-'),'ships',JSON.stringify({name,raw:{dimension:{width:10,length:20,height:5}}}));}finally{db.close();}
  execFileSync(process.execPath,[path.resolve('sandbox-import.mjs'),fixture],{cwd:fixture,encoding:'utf8'});
  const result=JSON.parse(fs.readFileSync(path.join(fixture,'public/sandbox-catalog.json')));
  for(const [i,name] of names.entries()){
   const ship=result.ships.find(s=>s.name.trim()===name);assert.equal(ship.model_url,'/models/'+ship.id+'.glb',name);
   assert.equal(ship.remote_model,'https://huggingface.co/datasets/scsh/sc-ships/resolve/main/'+tree[i].path.split('/').map(encodeURIComponent).join('/'),name);
  }
  for(const name of ['F7C-M Super Hornet','Ursa Medivac'])assert.equal(result.ships.find(s=>s.name===name).model_url,null,name);
  assert.equal(result.ships.find(s=>s.name==='Galaxy').model_url,'/models/verified-galaxy.glb');
 }finally{fs.rmSync(fixture,{recursive:true,force:true});}
});
test('沙盒页面、模块及模型白名单访问',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;try{assert.equal((await fetch(base+'/sandbox')).status,200);const module=await fetch(base+'/vendor/GLTFLoader.js');assert.equal(module.status,200);assert.match(module.headers.get('content-type'),/javascript/);assert.equal((await fetch(base+'/models/not-a-ship.glb')).status,404);assert.equal((await fetch(base+'/vendor/server.mjs')).status,404);const c=await (await fetch(base+'/sandbox-catalog.json')).json();assert(c.ships.length>200);}finally{await new Promise(r=>server.close(r));}});

test('孟加拉公开精模和本地Draco解码资源可离线访问，保持严格vendor白名单',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 try{
  for(const pathname of ['/vendor/DRACOLoader.js','/vendor/draco/draco_wasm_wrapper.js','/vendor/draco/draco_decoder.js']){
   const r=await fetch(base+pathname);assert.equal(r.status,200,pathname);assert.match(r.headers.get('content-type'),/javascript/);assert((await r.text()).length>1000);
  }
  const wasm=await fetch(base+'/vendor/draco/draco_decoder.wasm');assert.equal(wasm.status,200);assert.equal(wasm.headers.get('content-type'),'application/wasm');assert.deepEqual([...new Uint8Array(await wasm.arrayBuffer()).slice(0,4)],[0,97,115,109]);
  assert(Number(wasm.headers.get('content-length'))>100000);assert.equal(wasm.headers.get('x-content-type-options'),'nosniff');
  const model=await fetch(base+'/models/bengal-detailed.glb');assert.equal(model.status,200);const bytes=new Uint8Array(await model.arrayBuffer());assert.equal(bytes.byteLength,10716360);assert.equal(new TextDecoder().decode(bytes.slice(0,4)),'glTF');
  for(const pathname of ['/vendor/draco/private.js','/vendor/draco/../../server.mjs','/vendor/draco/%2e%2e%2fserver.mjs','/vendor/draco_decoder.wasm'])assert.equal((await fetch(base+pathname)).status,404,pathname);
 }finally{await new Promise(r=>server.close(r));}
});

test('真实HTTP模型与本地Draco资源支持无正文HEAD，vendor白名单不放开POST或PUT',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 try{
  for(const [pathname,mime] of [['/vendor/DRACOLoader.js','text/javascript'],['/vendor/draco/draco_wasm_wrapper.js','text/javascript'],['/vendor/draco/draco_decoder.js','text/javascript'],['/vendor/draco/draco_decoder.wasm','application/wasm'],['/vendor/DRACO-LICENSE.txt','text/plain'],['/models/bengal-detailed.glb','model/gltf-binary']]){
   const response=await fetch(base+pathname,{method:'HEAD'});assert.equal(response.status,200,pathname);assert(response.headers.get('content-type').startsWith(mime),pathname);assert.equal(Number(response.headers.get('content-length')),fs.statSync('public'+pathname).size,pathname);assert.equal(response.headers.get('x-content-type-options'),'nosniff',pathname);assert.equal((await response.arrayBuffer()).byteLength,0,pathname);
  }
  for(const pathname of ['/vendor/draco/private.js','/vendor/draco/%2e%2e%2fserver.mjs','/vendor/draco_decoder.wasm','/vendor/server.mjs']){const response=await fetch(base+pathname,{method:'HEAD'});assert.equal(response.status,404,pathname);assert.equal((await response.arrayBuffer()).byteLength,0,pathname);}
  for(const method of ['POST','PUT'])for(const pathname of ['/vendor/draco/draco_decoder.wasm','/vendor/DRACOLoader.js','/models/bengal-detailed.glb']){const response=await fetch(base+pathname,{method,body:'must not mutate or stream assets'});assert.equal(response.status,405,method+' '+pathname);await response.arrayBuffer();}
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});

test('新版公开模型保持精确型号、可飞状态、尺寸来源及缓存身份，旧解放者素材归档保留',async()=>{
 const catalog=JSON.parse(fs.readFileSync('public/sandbox-catalog.json')),review=JSON.parse(fs.readFileSync('sources/sandbox-models-20261114/review.json'));
 const oldReview=JSON.parse(fs.readFileSync('sources/liberator-user-model-review-20261105.json'));
 const old=fs.readFileSync(oldReview.output.path);assert.equal(createHash('sha256').update(old).digest('hex'),oldReview.output.sha256);
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 const expected={galaxy:[119.79,62.49,20.79],liberator:[123.39,68.78,24.21],skylark:[6.82,6.1,2.71],m80:[31.92,17.59,5.07]};
 try{for(const [id,dimensions] of Object.entries(expected)){
  const ship=catalog.ships.find(s=>s.id===id),evidence=review.models.find(s=>s.id===id);assert.equal(ship.production_status,'flight-ready');assert.deepEqual([ship.dim.length,ship.dim.width,ship.dim.height],dimensions);
  assert.equal(ship.model_status,'public-detailed-exterior');assert.equal(ship.model_game_version,null);assert.equal(ship.remote_model,null);assert.match(ship.dimension_source,/非碰撞/);assert.match(ship.model_source,/公开模型/);
  assert.equal(ship.model_sha256,evidence.output.sha256);assert.equal(sanitizeScene({schema:1,host:id,objects:[]},catalog.ships).host,id);
  const cache=createPublicModelCache({origin:base,cacheStorage:null});
  try{const asset=await cache.load(ship);assert.equal(asset.sha256,ship.model_sha256);assert.equal(asset.buffer.byteLength,ship.model_bytes);
   const bytes=Buffer.from(asset.buffer),glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));assert(!glb.buffers.some(x=>x.uri)&&!glb.images?.length);
   assert.equal(glb.asset.extras.sourceSha256,evidence.source.sha256);assert.equal(glb.meshes.reduce((n,m)=>n+m.primitives.reduce((v,p)=>v+glb.accessors[p.indices].count/3,0),0),ship.model_triangles);
   assert(ship.model_triangles<500000);assert(evidence.output.geometry.every(g=>g.boundsDeltaMeters<.01));
   const head=await fetch(base+ship.model_url+'?dsa-model-version='+ship.model_sha256,{method:'HEAD'});assert.equal(head.status,200);assert.equal(head.headers.get('content-type'),'model/gltf-binary');assert.equal(head.headers.get('etag'),'"'+ship.model_sha256+'"');assert.match(head.headers.get('cache-control'),/immutable/);
  }finally{cache.dispose();}
 }
 assert.notEqual(catalog.ships.find(s=>s.id==='liberator').model_url,catalog.ships.find(s=>s.id==='valkyrie-liberator-edition').model_url);
 assert.equal(catalog.ships.find(s=>s.id==='liberator').permalink,'liberator-20c9f67a25');
 }finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
});

test('空容量及时返回，整齐排布数量独立于渲染上限',()=>{const dim={width:1.25,length:1.25,height:1.25},area={width:10,length:18.75,height:5,scu:480,max_box_scu:32};assert.equal(regularCapacity(dim,area,1),480);assert.equal(pack(dim,area,[],200,0,1).length,0);assert.equal(regularCapacity({width:2.5,length:10,height:2.5},{...area,max_box_scu:16},32),0);});
import {sandboxPolicy,availableInstances,instancePosition,axisPosition,collisionIds} from './public/sandbox-runtime.js';
test('本地沙盒不设固定对象与船体上限，公开域名采用部署配置',()=>{for(const host of ['localhost','127.0.0.1','[::1]']){const p=sandboxPolicy(host);assert.equal(p.maxObjects,Infinity);assert.equal(p.maxShips,Infinity);assert.equal(availableInstances(p,Array(500).fill({def:{kind:'ship'}}),0,true),Infinity);}const p=sandboxPolicy('dsa.example',{publicMaxObjects:50,publicMaxShips:8});assert.equal(availableInstances(p,Array(8).fill({def:{kind:'ship'}}),0,true),0);assert.equal(sandboxPolicy('dsa.example',{publicMaxObjects:0}).maxObjects,Infinity);});
test('XYZ 轴仅移动指定轴，吸附与地面限制生效，批量实例坐标相互独立',()=>{const start={x:1,y:2,z:3};assert.deepEqual(axisPosition(start,'x',4),{x:5,y:2,z:3});assert.deepEqual(axisPosition(start,'y',-20),{x:1,y:0,z:3});assert.deepEqual(axisPosition(start,'z',1.1,1.25),{x:1,y:2,z:3.75});assert.deepEqual(start,{x:1,y:2,z:3});const def={dim:{width:2,length:3,height:1}},rows=Array.from({length:40},(_,i)=>instancePosition(def,i,40));assert.equal(new Set(rows.map(x=>x.x+','+x.y+','+x.z)).size,40);rows[0].x=100;assert.equal(rows[1].x,3);});
test('碰撞粗筛保持旋转与高度精度，与逐对精确检测一致',()=>{const objects=Array.from({length:90},(_,i)=>({id:i,x:(i*7)%29-14,z:(i*11)%31-15,y:i%4,rotation:(i*37)%180,dim:{width:1+i%3,length:2+i%5,height:1+i%2}})),expected=new Set();for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++)if(overlaps(objects[i],objects[j])){expected.add(i);expected.add(j);}assert.deepEqual(collisionIds(objects),expected);});
test('本地恢复支持超过旧 200 对象限制，公开部署仍拒绝超额场景',()=>{const catalog=[{id:'ship',kind:'ship'}],data={schema:1,host:'ship',objects:Array.from({length:250},(_,i)=>({def:'ship',x:i,y:0,z:0,rotation:0}))};assert.equal(sanitizeScene(data,catalog,{maxObjects:Infinity,maxShips:Infinity}).objects.length,250);assert.throws(()=>sanitizeScene(data,catalog,{maxObjects:200,maxShips:12}));});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createServer} from './server.mjs';

test('本地公开模型与vendor白名单允许安全HEAD，ETag重验证和其余方法门禁保持',async()=>{
 const root=path.dirname(fileURLToPath(import.meta.url)),catalog=JSON.parse(fs.readFileSync(path.join(root,'public/sandbox-catalog.json'),'utf8'));
 const model=catalog.ships.find(ship=>/^\/models\/[a-z0-9-]+\.glb$/.test(ship.model_url||'')&&fs.existsSync(path.join(root,'public',ship.model_url)));
 assert(model,'Regression fixture requires an existing local public GLB; never download for this test');
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 try{
  const response=await fetch(base+model.model_url,{method:'HEAD'});assert.equal(response.status,200);assert.equal(response.headers.get('content-type'),'model/gltf-binary');assert.equal(Number(response.headers.get('content-length')),fs.statSync(path.join(root,'public',model.model_url)).size);assert.equal((await response.arrayBuffer()).byteLength,0);assert(response.headers.get('etag'));
  const cached=await fetch(base+model.model_url,{method:'HEAD',headers:{'If-None-Match':response.headers.get('etag')}});assert.equal(cached.status,304);assert.equal((await cached.arrayBuffer()).byteLength,0);
  const vendor=await fetch(base+'/vendor/three.module.js',{method:'HEAD'});assert.equal(vendor.status,200);assert.match(vendor.headers.get('content-type'),/^text\/javascript/);assert.equal(vendor.headers.get('x-content-type-options'),'nosniff');assert.equal(Number(vendor.headers.get('content-length')),fs.statSync(path.join(root,'public/vendor/three.module.js')).size);assert.equal((await vendor.arrayBuffer()).byteLength,0);
  for(const pathname of ['/vendor/server.mjs','/vendor/draco/private.js','/vendor/draco/%2e%2e%2fserver.mjs','/models/unknown-safe-model.glb']){const missing=await fetch(base+pathname,{method:'HEAD'});assert.equal(missing.status,404,pathname);assert.equal((await missing.arrayBuffer()).byteLength,0,pathname);}
  for(const method of ['POST','PUT','DELETE'])for(const pathname of [model.model_url,'/vendor/three.module.js','/vendor/draco/draco_decoder.wasm']){const denied=await fetch(base+pathname,{method});assert.equal(denied.status,405,method+' '+pathname);await denied.arrayBuffer();}
  const unrelatedHead=await fetch(base+'/api/health',{method:'HEAD'});assert.equal(unrelatedHead.status,405);assert.equal((await unrelatedHead.arrayBuffer()).byteLength,0);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});

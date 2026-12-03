import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {selectPhotos,backgroundPhotos} from './public/photography.js';
import {createServer} from './server.mjs';
const catalog=JSON.parse(fs.readFileSync('public/photography/catalog.json'));
test('摄影精选、各页背景和两档资源均可追溯，离线素材体积受控',()=>{
 assert.equal(new Set(catalog.photos.map(p=>p.id)).size,catalog.photos.length);
 let bytes=0;
 for(const p of catalog.photos){assert.match(p.url,/^https:\/\/lapernum\.site\/\?targetId=\d+$/);assert.match(p.name,/^Star_Citizen_\d{5}$/);assert.equal(new URL(p.url).searchParams.get('targetId'),String(p.id));for(const asset of [p.src,p.thumb]){assert.match(asset,/^\/photography\/photo-\d{3}(?:-sm)?\.webp$/);bytes+=fs.statSync('public'+asset).size;}}
 for(const id of Object.values(catalog.scenes))assert(catalog.photos.some(p=>p.id===id&&p.ratio>0));
 assert(catalog.photos.length>=300);assert(bytes<40e6,'完整双档摄影资源应控制在 40 MB 以内');assert(backgroundPhotos(catalog.photos).every(p=>p.width>=1000&&p.ratio>=1.35&&p.ratio<=4.2));assert.match(catalog.author,/拉邦那Lapernum/);
});
test('年份与画幅组合筛选，不补造不存在的作品',()=>{assert(selectPhotos(catalog.photos,{year:'2026',orientation:'portrait'}).every(p=>p.year==='2026'&&p.orientation==='portrait'));assert.equal(selectPhotos(catalog.photos,{year:'2099'}).length,0);assert.equal(selectPhotos(catalog.photos).length,catalog.photos.length);});
test('摄影页面与资源白名单、正确 MIME 和 ETag 条件缓存',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;try{const removed=await fetch(base+'/photography',{redirect:'manual'});assert.equal(removed.status,302);assert.equal(removed.headers.get('location'),'/');const r=await fetch(base+catalog.photos[0].thumb);assert.equal(r.headers.get('content-type'),'image/webp');const tag=r.headers.get('etag');assert(tag);assert.equal((await fetch(base+catalog.photos[0].thumb,{headers:{'If-None-Match':tag}})).status,304);assert.equal((await fetch(base+'/photography/photo-999.webp')).status,404);assert.equal((await fetch(base+'/photography/not-allowed.webp')).status,404);assert.equal((await fetch(base+'/photography.js')).status,200);}finally{await new Promise(r=>s.close(r));}});

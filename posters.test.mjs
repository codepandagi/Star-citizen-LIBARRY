import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {createServer} from './server.mjs';import {mediaAt,mediaSeconds,prioritizedVideoLoop} from './public/hero-flow.js';import {parseRange} from './hero-assets.mjs';
import {importHeroMedia} from './hero-media-import.mjs';
import {refreshPublicMedia} from './refresh-public-media.mjs';
import {syncHeroMedia} from './sync-hero-media.mjs';
test('混播持续环绕且无固定海报数量上限，全部素材都有机会播放',()=>{const images=Array.from({length:513},(_,i)=>({id:'i'+i,type:'image'})),videos=Array.from({length:7},(_,i)=>({id:'v'+i,type:'video'})),seen=new Set();for(let i=0;i<5000;i++)seen.add(mediaAt(i,images,videos,17).id);assert.equal(seen.size,520);assert.equal(mediaAt(0,images,videos).type,'video');assert.equal(mediaAt(1,images,videos).type,'image');assert.equal(mediaAt(2,images,videos).type,'image');assert.equal(mediaAt(3,images,videos).id,'v1');assert.equal(mediaAt(513,images,[]).id,'i0');assert.equal(mediaAt(8,[],videos).id,'v1');assert.equal(mediaAt(0,[],[]),null);assert.equal(mediaSeconds(images[0],{interval_seconds:8}),8);});
test('首页照片来自影记横幅池，保留官方视频与独立播放顺序',()=>{const x=JSON.parse(fs.readFileSync('public/posters.json')),c=JSON.parse(fs.readFileSync('public/photography/catalog.json')),eligible=c.photos.filter(p=>p.width>=1000&&p.ratio>=1.35&&p.ratio<=4.2);assert.equal(x.rotation,'continuous-infinite');for(const name of ['explore','fleet']){assert.equal(x.pools[name].length,eligible.length);assert.equal(new Set(x.pools[name].map(p=>p.id)).size,eligible.length);assert(x.videos[name].length>=6);for(const p of x.pools[name]){assert.match(p.src,/^\/photography\/photo-\d{3}\.webp$/);assert(p.source_url.startsWith('https://lapernum.site/'));assert.equal(p.entry_url,p.source_url);assert(fs.statSync('public'+p.src).size>1000);}for(const v of x.videos[name]){assert(v.source_url.startsWith('https://media.robertsspaceindustries.com/'));assert(v.source_page.startsWith('https://robertsspaceindustries.com/'));assert(fs.statSync('public'+v.src).size>10000);}}assert.notEqual(mediaAt(1,x.pools.explore,x.videos.explore).id,mediaAt(1,x.pools.fleet,x.videos.fleet,17).id);});
test('视频字节范围正确，拒绝错误范围',()=>{assert.deepEqual(parseRange('bytes=0-31',100),{start:0,end:31});assert.deepEqual(parseRange('bytes=80-',100),{start:80,end:99});assert.deepEqual(parseRange('bytes=-10',100),{start:90,end:99});for(const s of ['bytes=100-','bytes=2-1','bytes=0-2,8-9','bytes=-0','invalid'])assert.equal(parseRange(s,100),false);});
test('图片与视频资源仅接受清单路径，正确提供 MP4 Range 播放',async()=>{const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;try{const c=JSON.parse(fs.readFileSync('public/posters.json')),v=c.videos.explore[0],r=await fetch(base+v.src,{headers:{Range:'bytes=0-31'}});assert.equal(r.status,206);assert.match(r.headers.get('content-type'),/^video\/mp4/);assert.equal((await r.arrayBuffer()).byteLength,32);assert.match(r.headers.get('content-range'),/^bytes 0-31\//);assert.equal((await fetch(base+v.src,{headers:{Range:'bytes=999999999-'}})).status,416);assert.equal((await fetch(base+'/hero-media/rsi-999999999.mp4')).status,404);assert.equal((await fetch(base+'/posters/ship-1.sqlite')).status,404);assert.equal((await fetch(base+'/posters.js')).status,200);const playback=await fetch(base+'/hero-playback.js');assert.equal(playback.status,200);assert.match(playback.headers.get('content-type'),/^text\/javascript/);const photo=await fetch(base+c.pools.explore[0].src);assert.equal(photo.status,200);assert.match(photo.headers.get('content-type'),/^image\//);assert((await photo.arrayBuffer()).byteLength>10000);}finally{server.closeAllConnections();await new Promise(r=>server.close(r));}});
test('最新首页视频使用五分之四的播放位置，归档视频仍会完整轮播',()=>{
 const videos=[
  {id:'removed',source_updated:'2026-11-15 16:00:00',homepage_current:false},
  {id:'old',source_updated:'2026-10-02 16:00:00',homepage_current:true},
  {id:'new2',source_updated:'2026-11-12 16:00:00',homepage_current:true},
  {id:'new1',source_updated:'2026-11-13 16:00:00',homepage_current:true},
  {id:'new3',source_updated:'2026-11-11 16:00:00',homepage_current:true}
 ];
 const loop=prioritizedVideoLoop(videos);
 assert.equal(loop[0].id,'new1');
 assert.equal(loop.filter(video=>video.id.startsWith('new')).length,loop.length*4/5);
 assert.deepEqual(new Set(loop.map(video=>video.id)),new Set(videos.map(video=>video.id)));
});

const fixture = t => {
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-hero-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 fs.mkdirSync(path.join(root,'public'),{recursive:true});
 return root;
};
const cdn='https://media.robertsspaceindustries.com/';
const slide=(id,slug)=>({
 heading:'Official video '+id,
 video:{desktop:{id,mp4:cdn+slug+'/mp4_1920.mp4',lastUpdateDate:'2026-11-14 16:00:00'}},
 image:{heapImage:{source:cdn+slug+'/source.jpg'}}
});
const slideshow=slides=>[{componentId:'Slideshow',componentProps:{content:{slides}}}];

test('刷新只缓存新视频，保留旧视频、手工标题、变体和原摄影池',async t=>{
 const root=fixture(t),file=path.join(root,'public/posters.json');
 const archive={id:'rsi-101',source_url:cdn+'archive/mp4_1280.mp4',src:'/hero-media/rsi-101.mp4',zh:'保留翻译',variants:[{src:'/hero-media/rsi-101-1920.webm'}]};
 const retained={...archive,id:'rsi-102',source_url:cdn+'retained/mp4_1280.mp4',src:'/hero-media/rsi-102.mp4'};
 const oldAssets={[archive.src]:{source_url:archive.source_url,type:'video'}};
 const previous={pools:{explore:[{id:'photo-12'}]},videos:{explore:[archive,retained],fleet:[retained,archive]},assets:oldAssets,video_seconds:14};
 fs.writeFileSync(file,JSON.stringify(previous));
 const calls=[];
 const fetchImpl=async (url,options)=>{
  calls.push(String(url));
  assert.equal(options.redirect,'error');
  return new Response(String(url).endsWith('.mp4')?Buffer.from('0000ftyp'):Buffer.from('fixture image'),{headers:{'content-type':'image/jpeg'}});
 };
 const feed=slideshow([slide(102,'retained'),slide(103,'fresh')]);
 const result=await importHeroMedia(feed,{root,fetchImpl});
 assert.equal(result.added,1);
 assert.deepEqual(calls,[cdn+'fresh/mp4_1920.mp4',cdn+'fresh/source.jpg']);
 const next=JSON.parse(fs.readFileSync(file));
 assert.deepEqual(next.pools,previous.pools);
 assert.deepEqual(next.assets[archive.src],oldAssets[archive.src]);
 assert.deepEqual(next.videos.explore[0],{...archive,homepage_current:false});
 assert.deepEqual(next.videos.fleet[0],{...retained,homepage_current:true});
 const fresh=next.videos.explore.at(-1);
 assert(fresh.homepage_current);
 assert(fs.existsSync(path.join(root,'public',fresh.src)));
 assert(fs.existsSync(path.join(root,'public',fresh.poster)));
 await importHeroMedia(feed,{root,fetchImpl});
 assert.equal(calls.length,2);
});

test('定期刷新遇限流保留原目录，未到下个周期不会重试',async t=>{
 const root=fixture(t),file=path.join(root,'public/posters.json'),before='{"videos":{"explore":[]}}';
 fs.writeFileSync(file,before);
 fs.writeFileSync(path.join(root,'media-refresh.config.json'),JSON.stringify({enabled:true,interval_hours:168}));
 let requests=0;
 const blocked=options=>syncHeroMedia({...options,fetchImpl:async ()=>{
  requests++;
  return new Response('',{status:429});
 }});
 const first=await refreshPublicMedia({root,sync:blocked,now:()=>1000000});
 const next=await refreshPublicMedia({root,sync:blocked,now:()=>2000000});
 assert.equal(first.status,'failed_preserved_previous_manifest');
 assert.equal(next.status,'not_due');
 assert.equal(requests,1);
 assert.equal(fs.readFileSync(file,'utf8'),before);
});

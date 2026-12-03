import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createHash, randomUUID } from 'node:crypto';
import { readHeroCatalog, readRuntimeHeroCatalog, heroMediaDirectory } from './hero-runtime.mjs';
import { heroAsset } from './hero-assets.mjs';
import { publishHeroCatalog } from './hero-publisher.mjs';

const checkedAt = '2026-01-01T00:00:00.000Z';
const digest = value => createHash('sha256').update(value).digest('hex');
const asJson = value => JSON.stringify(value, null, 2) + '\n';
function fixture(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'dsa-hero-runtime-'));
  const root = path.join(base, 'site'), stateDirectory = path.join(base, 'state');
  fs.mkdirSync(path.join(root, 'public', 'hero-media'), {recursive:true});
  fs.mkdirSync(stateDirectory);
  const directory = heroMediaDirectory({root, stateDirectory});
  fs.mkdirSync(path.join(directory, 'files'), {recursive:true});
  const old = {id:'rsi-10', type:'video', src:'/hero-media/rsi-10.mp4', poster:'/hero-media/rsi-10.jpg', name:'人工标题',
    source_url:'https://media.robertsspaceindustries.com/archive/mp4_1920.mp4', source_page:'https://robertsspaceindustries.com/en/',
    variants:[{src:'/hero-media/rsi-10-1920.webm',width:1920,height:1080,type:'video/webm'}]};
  const seed = {video_seconds:17, manual:'preserve', pools:{explore:[{id:'photo-01',src:'/photography/photo-001.webp'}], fleet:[]},
    videos:{explore:[old],fleet:[old]}, assets:{[old.src]:{type:'video',source_url:old.source_url}}};
  fs.writeFileSync(path.join(root, 'public', 'posters.json'), asJson(seed));
  fs.writeFileSync(path.join(root, 'public', 'hero-media', 'rsi-10.mp4'), Buffer.from('0000ftypOLD-VIDEO'));
  t.after(() => { assert.equal(path.dirname(base), os.tmpdir()); assert.match(path.basename(base), /^dsa-hero-runtime-/); fs.rmSync(base,{recursive:true,force:true}); });
  return {root,stateDirectory,directory,seed};
}
function addition(id = 900) {
  const name = `rsi-${id}-abcdef012345`, src = `/hero-media/${name}.mp4`, poster = `/hero-media/${name}.jpg`;
  const video = {id:name,type:'video',name:'Official event '+id,src,poster,homepage_current:true,source_updated:checkedAt,
    source_url:`https://media.robertsspaceindustries.com/${id}/mp4_1920.mp4`,poster_source:`https://media.robertsspaceindustries.com/${id}/source.jpg`,
    source_page:'https://robertsspaceindustries.com/en/iae2956#/schedule/Mirai',verified:true,verification:{status:'verified',checked_at:checkedAt}};
  const files = {[src]:Buffer.concat([Buffer.from('0000ftyp'),Buffer.alloc(128, id % 255)]),[poster]:Buffer.from('ffd8ffe000104a4649460001ffd9','hex')};
  const assets = Object.fromEntries(Object.entries(files).map(([pathname,data]) => [pathname,{file:path.posix.basename(pathname),
    source_url:pathname === src ? video.source_url : video.poster_source,type:pathname === src ? 'video':'image',bytes:data.length,sha256:digest(data)}]));
  return {video,assets,files};
}
function install(directory, item) {
  for (const [pathname, data] of Object.entries(item.files)) fs.writeFileSync(path.join(directory, 'files', path.posix.basename(pathname)), data);
  const value = {schema:1,checked_at:checkedAt,videos:{explore:[item.video],fleet:[item.video]},assets:item.assets};
  fs.writeFileSync(path.join(directory,'catalog.json'),asJson(value));
  return structuredClone(value);
}

test('运行时完整核验成对视频先展示，人工照片、旧视频和标签原样保留', t => {
  const f=fixture(t),item=addition(); install(f.directory,item);
  const config=readHeroCatalog(f.root,{stateDirectory:f.stateDirectory});
  assert.equal(config.videos.explore[0].id,item.video.id);
  assert.deepEqual(config.videos.explore[1],f.seed.videos.explore[0]);
  assert.deepEqual(config.pools,f.seed.pools);
  assert.equal(config.video_seconds,17); assert.equal(config.manual,'preserve');
  assert.deepEqual(config.assets[item.video.src],{source_url:item.video.source_url,type:'video'});
  assert.equal(config.videos.explore[0].verification.status,'verified');
  assert.equal(fs.readFileSync(path.join(f.root,'public','posters.json'),'utf8'),asJson(f.seed));
});

test('known activity phases retain video priority; dates outside the activity request equal shuffled viewing',t=>{
  const f=fixture(t);
  for(const [instant,mode,phase] of [
    ['2026-11-10T00:00:00Z','shuffle','regular'],
    ['2026-11-12T00:00:00Z','shuffle','warmup'],
    ['2026-11-13T00:00:00Z','recent-first','opening'],
    ['2026-11-23T00:00:00Z','recent-first','event'],
    ['2026-11-28T00:00:00Z','shuffle','cooldown'],
    ['2026-12-01T00:00:00Z','shuffle','regular'],
  ]){
    const current=readHeroCatalog(f.root,{stateDirectory:f.stateDirectory,now:Date.parse(instant)});
    assert.deepEqual(current.hero_playback,{mode,phase});
    assert.deepEqual(current.pools,f.seed.pools);
    assert.deepEqual(current.videos,f.seed.videos);
  }
});
test('缺封面、同大小篡改、未核验及目录损坏都不替代已可用内容', t => {
  const f=fixture(t),item=addition(); const manifest=install(f.directory,item);
  const read=()=>readHeroCatalog(f.root,{stateDirectory:f.stateDirectory});
  assert.equal(read().videos.explore.length,2);
  const poster=path.join(f.directory,'files',item.assets[item.video.poster].file);
  fs.writeFileSync(poster,Buffer.alloc(item.files[item.video.poster].length));
  assert.deepEqual(read().videos,f.seed.videos);
  fs.writeFileSync(poster,item.files[item.video.poster]);
  fs.unlinkSync(poster); assert.deepEqual(read().videos,f.seed.videos);
  fs.writeFileSync(poster,item.files[item.video.poster]);
  manifest.videos.explore[0].verified=false;
  fs.writeFileSync(path.join(f.directory,'catalog.json'),asJson(manifest));
  assert.deepEqual(read().videos,f.seed.videos);
  fs.writeFileSync(path.join(f.directory,'catalog.json'),'broken');
  assert.deepEqual(read().videos,f.seed.videos);
});
test('外部路径、非官网源、禁用项及与人工素材的路径冲突不进入展示', t => {
  const f=fixture(t),item=addition(); let manifest=install(f.directory,item);
  manifest.assets[item.video.src].file='../private.mp4';
  fs.writeFileSync(path.join(f.directory,'catalog.json'),asJson(manifest));
  assert.equal(readRuntimeHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos.explore.length,0);
  manifest=install(f.directory,item); manifest.videos.explore[0].source_page='https://example.com/';
  fs.writeFileSync(path.join(f.directory,'catalog.json'),asJson(manifest));
  assert.equal(readRuntimeHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos.explore.length,0);
  manifest=install(f.directory,item); manifest.videos.explore[0].disabled=true;
  fs.writeFileSync(path.join(f.directory,'catalog.json'),asJson(manifest));
  assert.equal(readRuntimeHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos.explore.length,0);
  install(f.directory,item); f.seed.assets[item.video.src]={source_url:'https://media.robertsspaceindustries.com/manual.mp4',type:'video'};
  fs.writeFileSync(path.join(f.root,'public','posters.json'),asJson(f.seed));
  assert.deepEqual(readHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos,f.seed.videos);
  assert.equal(heroMediaDirectory({root:f.root,stateDirectory:path.join(f.root,'public')}),null);
  assert.equal(heroMediaDirectory({root:f.root,stateDirectory:'relative'}),null);
});
test('同一个官方视频保留人工标题和既有变体，不重复列入', t => {
  const f=fixture(t),item=addition(); item.video.source_url=f.seed.videos.explore[0].source_url;
  item.assets[item.video.src].source_url=item.video.source_url; install(f.directory,item);
  assert.deepEqual(readHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos,f.seed.videos);
});
test('活动观察日期与出处保留但不编造发布日期，同目录不同文件是不同视频', async t => {
  const f=fixture(t),first=addition(900),second=addition(901);
  first.video.source_url='https://media.robertsspaceindustries.com/shared/teaser.mp4';
  second.video.source_url='https://media.robertsspaceindustries.com/shared/trailer.mp4';
  for(const item of [first,second]){
    item.assets[item.video.src].source_url=item.video.source_url;
    delete item.video.source_updated;item.video.event_current=true;item.video.first_seen_at=checkedAt;item.video.observed_at=checkedAt;
    item.video.provenance=[{source_page:item.video.source_page,document_url:'https://robertsspaceindustries.com/en/iae2956',method:'event-component',checked_at:checkedAt,path:'schedule.Mirai'}];
  }
  const result=await publishHeroCatalog({directory:f.directory,additions:[first,second],checkedAt,verify:()=>true});
  assert.equal(result.added,2);
  const config=readHeroCatalog(f.root,{stateDirectory:f.stateDirectory});
  for(const video of config.videos.explore.slice(0,2)){
    assert.equal(video.source_updated,undefined);assert.equal(video.event_current,true);assert.equal(video.first_seen_at,checkedAt);
    assert.equal(video.observed_at,checkedAt);assert.equal(video.provenance[0].method,'event-component');
  }
});
test('确认的活动结束日按北京时间派生过期状态，不改写原始目录及人工内容', async t => {
  const f=fixture(t),item=addition();
  delete item.video.source_updated;item.video.homepage_current=false;item.video.event_current=true;item.video.event_ends_on='2026-11-27';
  await publishHeroCatalog({directory:f.directory,additions:[item],checkedAt,verify:()=>true});
  const manifest=path.join(f.directory,'catalog.json'),before=fs.readFileSync(manifest);
  const read=now=>readRuntimeHeroCatalog(f.root,{stateDirectory:f.stateDirectory,now:Date.parse(now)}).videos.explore[0];
  assert.equal(read('2026-11-27T15:59:59.999Z').event_current,true);
  const expired=read('2026-11-27T16:00:00.000Z');
  assert.equal(expired.event_current,false);assert.equal(expired.homepage_current,false);
  assert.equal(expired.event_ends_on,'2026-11-27');assert.equal(expired.source_updated,undefined);
  assert.equal(JSON.parse(fs.readFileSync(manifest)).videos.explore[0].event_current,true);
  assert.deepEqual(fs.readFileSync(manifest),before);
  assert.equal(fs.readFileSync(path.join(f.root,'public','posters.json'),'utf8'),asJson(f.seed));
  const merged=readHeroCatalog(f.root,{stateDirectory:f.stateDirectory,now:Date.parse('2026-11-28T00:00:00Z')});
  assert.equal(merged.videos.explore[0].event_current,false);assert.deepEqual(merged.videos.explore[1],f.seed.videos.explore[0]);
});
test('活动结束日期无效则拒绝新增，不以无效日期绕过生命周期校验', async t => {
  const f=fixture(t),item=addition();item.video.event_current=true;item.video.event_ends_on='2026-02-30';
  const result=await publishHeroCatalog({directory:f.directory,additions:[item],checkedAt,verify:()=>true});
  assert.equal(result.status,'unchanged');assert.equal(result.added,0);assert.equal(result.rejected.length,1);
  assert.equal(fs.existsSync(path.join(f.directory,'catalog.json')),false);
});
test('OFFLINE发行包可读共享运行时，HTTP视频Range和HEAD正确且旧片继续可读', async t => {
  const f=fixture(t),item=addition(); install(f.directory,item);
  const previous={state:process.env.DSA_WIKI_STATE_DIR,offline:process.env.DSA_OFFLINE};
  process.env.DSA_WIKI_STATE_DIR=f.stateDirectory; process.env.DSA_OFFLINE='1';
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://localhost');
    if(url.pathname==='/posters.json'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(readHeroCatalog(f.root)));}
    if(!await heroAsset(f.root,req,url,res)){res.writeHead(404);res.end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
    if(previous.state===undefined)delete process.env.DSA_WIKI_STATE_DIR;else process.env.DSA_WIKI_STATE_DIR=previous.state;
    if(previous.offline===undefined)delete process.env.DSA_OFFLINE;else process.env.DSA_OFFLINE=previous.offline;});
  const base='http://127.0.0.1:'+server.address().port;
  let response=await fetch(base+item.video.src,{headers:{Range:'bytes=0-31'}});
  assert.equal(response.status,206);assert.equal(response.headers.get('content-range'),`bytes 0-31/${item.files[item.video.src].length}`);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),item.files[item.video.src].subarray(0,32));
  response=await fetch(base+item.video.src,{headers:{Range:'bytes=-12'}});assert.equal(response.status,206);assert.equal((await response.arrayBuffer()).byteLength,12);
  response=await fetch(base+item.video.src,{method:'HEAD',headers:{Range:'bytes=0-0'}});assert.equal(response.status,206);assert.equal(response.headers.get('content-length'),'1');assert.equal((await response.arrayBuffer()).byteLength,0);
  assert.equal((await fetch(base+item.video.src,{headers:{Range:'bytes=99999-'}})).status,416);
  assert.equal((await fetch(base+item.video.poster)).status,200);
  assert.equal((await fetch(base+'/hero-media/rsi-10.mp4')).status,200);
  assert.equal((await fetch(base+'/hero-media/rsi-999999.mp4')).status,404);
  assert.equal((await fetch(base+item.video.src,{method:'POST'})).status,405);
  response=await fetch(base+'/posters.json');assert.equal(response.headers.get('cache-control'),'no-store');assert.equal((await response.json()).videos.explore[0].id,item.video.id);
});
test('publisher发布成对素材并在同一进程读回，新旧内容保留且幂等不重复', async t => {
  const f=fixture(t),item=addition();let called=0;
  let result=await publishHeroCatalog({directory:f.directory,additions:[item],checkedAt,verify:async expected=>{
    called++; const current=readHeroCatalog(f.root,{stateDirectory:f.stateDirectory});
    assert.equal(current.videos.explore[0].id,expected.videos.explore[0].id); return true;
  }});
  assert.equal(result.status,'published');assert.equal(result.added,1);assert.equal(called,1);
  assert.equal(fs.existsSync(path.join(f.directory,'publish-journal.json')),false);
  const before=fs.readFileSync(path.join(f.directory,'catalog.json'));
  result=await publishHeroCatalog({directory:f.directory,additions:[item],checkedAt,verify:()=>{throw Error('must not re-publish');}});
  assert.equal(result.status,'unchanged');assert.equal(result.rejected.length,0);
  assert.deepEqual(fs.readFileSync(path.join(f.directory,'catalog.json')),before);
});
test('publisher拒绝坏视频和冲突人工修改，但可发布同批其它已核验视频', async t => {
  const f=fixture(t),old=addition(900);let catalog=install(f.directory,old);
  catalog.manual='手动补录';catalog.videos.explore[0].name='手动标题';
  fs.writeFileSync(path.join(f.directory,'catalog.json'),asJson(catalog));
  const invalid=addition(901);invalid.files[invalid.video.poster]=Buffer.from('html');
  const good=addition(902);
  const result=await publishHeroCatalog({directory:f.directory,additions:[old,invalid,good],checkedAt,verify:()=>true});
  assert.equal(result.added,1);assert.equal(result.rejected.length,2);assert.equal(result.catalog.manual,'手动补录');
  assert.equal(result.catalog.videos.explore[1].name,'手动标题');
  assert.equal(result.catalog.videos.explore[0].id,good.video.id);
  assert.equal(fs.readFileSync(path.join(f.directory,'backups',result.backup),'utf8'),asJson(catalog));
});
test('正式读回失败恢复原始目录字节，保留旧片及失败的新素材供追溯', async t => {
  const f=fixture(t),old=addition(900);install(f.directory,old);
  const before=fs.readFileSync(path.join(f.directory,'catalog.json')),next=addition(901);
  await assert.rejects(publishHeroCatalog({directory:f.directory,additions:[next],checkedAt,verify:()=>false}),error=>error.code==='HERO_READBACK_FAILED'&&error.restored===true);
  assert.deepEqual(fs.readFileSync(path.join(f.directory,'catalog.json')),before);
  assert.equal(fs.existsSync(path.join(f.directory,'files',old.assets[old.video.src].file)),true);
  assert.equal(fs.existsSync(path.join(f.directory,'files',next.assets[next.video.src].file)),true);
  assert.equal(readHeroCatalog(f.root,{stateDirectory:f.stateDirectory}).videos.explore[0].id,old.video.id);
});
test('读回期间发生的人工目录更改不会被失败回滚覆盖', async t => {
  const f=fixture(t),old=addition(900);install(f.directory,old);
  let manual;
  await assert.rejects(publishHeroCatalog({directory:f.directory,additions:[addition(901)],checkedAt,verify:expected=>{
    expected.manual='后续人工修订';manual=asJson(expected);fs.writeFileSync(path.join(f.directory,'catalog.json'),manual);return false;
  }}),error=>error.code==='HERO_READBACK_FAILED'&&error.manualConflict===true);
  assert.equal(fs.readFileSync(path.join(f.directory,'catalog.json'),'utf8'),manual);
});
test('中断留下的事务在下轮恢复原目录，使用内容哈希备份并保留事务记录', async t => {
  const f=fixture(t),old=addition(900),previous=install(f.directory,old),before=Buffer.from(asJson(previous));
  const altered={...previous,manual:'unverified-switch'},after=Buffer.from(asJson(altered));
  fs.mkdirSync(path.join(f.directory,'backups'));const backup='catalog-'+digest(before)+'.json';
  fs.writeFileSync(path.join(f.directory,'backups',backup),before);fs.writeFileSync(path.join(f.directory,'catalog.json'),after);
  const id=randomUUID();fs.writeFileSync(path.join(f.directory,'publish-journal.json'),asJson({id,phase:'prepared',previous_hash:digest(before),next_hash:digest(after),backup}));
  const result=await publishHeroCatalog({directory:f.directory,additions:[],checkedAt,verify:()=>true});
  assert.equal(result.recovery,'recovered_rollback');assert.deepEqual(fs.readFileSync(path.join(f.directory,'catalog.json')),before);
  assert.equal(fs.existsSync(path.join(f.directory,'transactions',id+'.json')),true);
});
test('活跃锁不抢占，超过单轮上限及缺核验回调不能发布', async t => {
  const f=fixture(t);fs.writeFileSync(path.join(f.directory,'publish.lock'),asJson({pid:process.pid,token:randomUUID()}));
  await assert.rejects(publishHeroCatalog({directory:f.directory,additions:[addition()],checkedAt,verify:()=>true}),error=>error.code==='HERO_PUBLISH_BUSY');
  fs.unlinkSync(path.join(f.directory,'publish.lock'));
  await assert.rejects(publishHeroCatalog({directory:f.directory,additions:Array.from({length:7},(_,i)=>addition(900+i)),checkedAt,verify:()=>true}),error=>error.code==='HERO_INVALID_PUBLICATION');
  await assert.rejects(publishHeroCatalog({directory:f.directory,additions:[addition()],checkedAt}),error=>error.code==='HERO_INVALID_PUBLICATION');
});

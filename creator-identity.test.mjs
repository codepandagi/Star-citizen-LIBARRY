import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,dirname,join} from 'node:path';
import {refreshCreatorVideos} from './creator-video-refresh.mjs';
import {verifiedVideoOwner,creatorVideoList} from './public/creators.js';
test('视频归属按 UID 和 BV 核验，合作或推荐视频不能凭相关标记放行',()=>{
 const uid='57234212',bvid='BV1a94y1B7mv',v={bvid,sc_verified:true,owner_verified:true,owner_uid:'27976358',owner_checked_at:'2026-11-02T10:45:00Z',owner_evidence:`https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`};
 assert.equal(verifiedVideoOwner(v,uid),false);assert.deepEqual(creatorVideoList({mid:uid,latest:[v]}),[]);
 assert.equal(verifiedVideoOwner({...v,owner_uid:uid},uid),true);
 assert.equal(verifiedVideoOwner({...v,owner_uid:uid,owner_evidence:'https://example.org/claimed-verification'},uid),false);
 assert.equal(verifiedVideoOwner({...v,owner_uid:uid,owner_checked_at:''},uid),false);
 const detail=`https://www.bilibili.com/video/${bvid}/`;
 const page={...v,owner_uid:uid,owner_evidence:detail,url:detail,owner_profile:`https://space.bilibili.com/${uid}`};
 assert.equal(verifiedVideoOwner(page,uid),true);
 assert.equal(verifiedVideoOwner({...page,owner_profile:'https://space.bilibili.com/27976358'},uid),false);
 assert.equal(verifiedVideoOwner({...page,owner_evidence:detail+'?guess=1'},uid),false);
 assert.equal(verifiedVideoOwner({...page,url:'https://www.bilibili.com/video/BV1uG4y1p7Wa/'},uid),false);
 assert.deepEqual(creatorVideoList({mid:uid,latest:[{bvid,sc_verified:true}]}),[]);
});
test('当前展示的每条投稿都有独立核验记录，两个错误归属保持隔离',()=>{
 const videos=JSON.parse(fs.readFileSync('public/creators/videos.json'));
 const audit=JSON.parse(fs.readFileSync('sources/content-review-20261103/video-owner-audit.json'));
 const pinned=new Map(audit.results.map(row=>[row.uid+'/'+row.bvid,row]));
 for(const [mid,account] of Object.entries(videos.accounts)){
  for(const order of ['latest','popular']){
   for(const video of account[order]||[]){
    assert.equal(verifiedVideoOwner(video,mid),true);
    assert.equal(video.sc_verified,true);
    assert.ok(Number.isSafeInteger(video.published_at)&&video.published_at>0);
    const historical=pinned.get(mid+'/'+video.bvid);
    if(historical){
     assert.equal(historical.verified,true);
     assert.equal(video.owner_evidence,historical.url);
     assert.equal(video.published_at,historical.pubdate);
    }else{
     assert.ok(Date.parse(video.owner_checked_at)>Date.parse(audit.checked_at));
     assert.equal(video.metadata_checked_at,video.owner_checked_at);
    }
   }
  }
  const timestamps=(account.latest||[]).map(video=>video.published_at);
  assert.deepEqual(timestamps,[...timestamps].sort((a,b)=>b-a));
 }
 assert(!videos.accounts['57234212'].popular.some(v=>v.bvid==='BV1a94y1B7mv'));
 assert(!videos.accounts['15222528'].popular.some(v=>v.bvid==='BV1uG4y1p7Wa'));
 assert.equal(videos.checked_at,'2026-10-26T16:17:46.401Z');
});

test('七位授权创作者两种排序各五条，BV不重复且封面存在',()=>{const x=JSON.parse(fs.readFileSync('public/creators/videos.json'));const c=JSON.parse(fs.readFileSync('public/creators/catalog.json'));for(const a of c.creators.filter(c=>c.authorized_updates)){for(const key of ['latest','popular']){const v=x.accounts[String(a.mid)][key];assert.equal(v.length,5);assert.equal(new Set(v.map(r=>r.bvid)).size,5);for(const r of v)assert(fs.existsSync('public'+r.cover));}}});

test('三天核验配置默认关闭可选 feed，增量合并用上传者响应时间与 BV 去重',async t=>{
 const defaultConfig=JSON.parse(fs.readFileSync('creator-refresh.config.json'));
 assert.equal(defaultConfig.interval_hours,72);
 assert.equal(defaultConfig.videos_per_creator,5);
 assert.equal(defaultConfig.enabled,false);
 const temp=tmpdir(),root=await mkdtemp(join(temp,'dsa-creator-refresh-'));
 t.after(async()=>{
  assert.equal(dirname(root),temp);
  assert.match(basename(root),/^dsa-creator-refresh-[a-z0-9]+$/i);
  await rm(root,{recursive:true,force:true});
 });
 const write=(name,data)=>writeFile(join(root,name),JSON.stringify(data));
 const mid='442942',feedUrl='https://fixture.invalid/public-feed',cachePath=join(root,'public/creators/videos.json');
 const config={...defaultConfig,enabled:true,feed_url:feedUrl};
 await mkdir(join(root,'public/creators/videos'),{recursive:true});
 await write('creator-refresh.config.json',config);
 await write('public/creators/catalog.json',{creators:[{mid,authorized_updates:true},{mid:'999'}]});
 const candidate=n=>{
  const bvid='BV'+String(n).padStart(10,'0');
  return {bvid,sc_verified:true,title:'测试投稿 '+n,cover:'/creators/videos/'+bvid+'.jpg',
   url:'https://www.bilibili.com/video/'+bvid+'/',published_at:9999999999};
 };
 const historicalTime='2026-11-03T02:55:53.110Z';
 const previous=Array.from({length:5},(_,n)=>{
  const video=candidate(n);
  return {...video,published_at:1700000100-n,plays:100-n,owner_uid:mid,owner_verified:true,owner_checked_at:historicalTime,
   owner_evidence:'https://api.bilibili.com/x/web-interface/view?bvid='+video.bvid};
 });
 await write('public/creators/videos.json',{checked_at:historicalTime,accounts:{[mid]:{mid,latest:previous,popular:previous}}});
 for(const n of [0,5,6,7,8,9])await writeFile(join(root,'public'+candidate(n).cover),Buffer.alloc(1100));
 const calls=[];
 const incoming={checked_at:'2026-11-04T03:05:00.000Z',latest:[0,0,5,6,7,8,9].map(candidate),popular:[candidate(9)]};
 let phase='merge';
 t.mock.method(globalThis,'fetch',async url=>{
  const target=new URL(url);
  calls.push(target.href);
  if(target.href===feedUrl){
   if(phase==='unavailable')return new Response(null,{status:503});
   return Response.json({accounts:phase==='empty'?{}:{[mid]:phase==='merge'?incoming:{latest:[candidate(9)]},999:{latest:[candidate(999)]}}});
  }
  const bvid=target.searchParams.get('bvid');
  const n=Number(bvid.slice(2));
  return Response.json({code:0,data:{bvid,owner:{mid:phase==='mismatch'?'999':mid},
   pubdate:phase==='missing-date'?null:n===9?1700000400:n===0?1700000100:1700000000+n,stat:{view:n===9?400:100-n}}});
 });
 await refreshCreatorVideos(root);
 const bytes=await readFile(cachePath);
 const updated=JSON.parse(bytes);
 const account=updated.accounts[mid];
 assert.deepEqual(account.latest.map(x=>x.bvid),[9,0,1,2,3].map(n=>candidate(n).bvid));
 assert.deepEqual(account.popular.map(x=>x.bvid),[9,0,1,2,3].map(n=>candidate(n).bvid));
 assert.equal(account.latest[0].published_at,1700000400);
 assert.equal(account.latest[0].published_label,'2023-11-15');
 assert.equal(account.latest[0].metadata_checked_at,account.latest[0].owner_checked_at);
 assert.equal(account.checked_at,incoming.checked_at);
 assert.equal(updated.checked_at,historicalTime);
 assert.equal(calls.length,7);
 assert.equal(calls.some(url=>url.includes(candidate(999).bvid)),false);
 for(const [failure,match] of [['unavailable',/503/],['mismatch',/上传者 UID 不匹配/],['missing-date',/发布时间未核实/]]){
  phase=failure;
  await assert.rejects(refreshCreatorVideos(root),match);
  assert.deepEqual(await readFile(cachePath),bytes);
 }
 phase='empty';
 await refreshCreatorVideos(root);
 assert.deepEqual(await readFile(cachePath),bytes);
 await write('creator-refresh.config.json',{...config,enabled:false});
 const count=calls.length;
 await refreshCreatorVideos(root);
 assert.equal(calls.length,count);
 assert.deepEqual(await readFile(cachePath),bytes);
});

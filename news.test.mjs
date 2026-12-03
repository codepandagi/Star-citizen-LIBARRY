import{test}from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import os from'node:os';import path from'node:path';import{newsApi}from'./news-api.mjs';import{createServer}from'./server.mjs';
test('官方新闻完整分页缓存不受首页五条截断，正文独立且拒绝外部地址',async()=>{const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-news-test-'));fs.mkdirSync(path.join(root,'sources/official-news'),{recursive:true});fs.writeFileSync(path.join(root,'OFFLINE'),'1');for(const file of fs.readdirSync('sources/official-news'))if(file.endsWith('.json'))fs.copyFileSync(path.join('sources/official-news',file),path.join(root,'sources/official-news',file));const p=await newsApi(root,new URLSearchParams('page=1'));assert(p.items.length>=10);assert(p.items.every(x=>x.url.startsWith('https://robertsspaceindustries.com/en/comm-link/')));const a=await newsApi(root,new URLSearchParams({article:JSON.parse(fs.readFileSync(path.join(root,'sources/official-news/article-21193-September-2026-Subscriber-Promotions.json'))).article}));assert(a.blocks.length>0);assert(a.blocks.every(b=>!/<script|<iframe|<img/i.test(b.text)));assert((await newsApi(root,new URLSearchParams({article:'https://example.com'}))).error);fs.rmSync(root,{recursive:true,force:true});});
test('社区更新限定七位授权账号，官方公开投稿作为独立展示例外',()=>{const c=JSON.parse(fs.readFileSync('public/creators/catalog.json')),v=JSON.parse(fs.readFileSync('public/creators/videos.json'));const allowed=c.creators.filter(x=>x.authorized_updates);assert.equal(allowed.length,7);assert(Object.keys(v.accounts).every(id=>allowed.some(x=>x.mid===id)||c.creators.some(x=>x.mid===id&&x.official_video_display===true)));const official=c.creators.find(x=>x.official_video_display);assert.equal(official.mid,'3707023877212604');assert.equal(official.authorized_updates,false);});
test('新闻、社区和鸣谢均有独立站内路由，F8A图标本地提供',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));try{for(const p of ['/news','/community-news','/acknowledgements','/news.js','/hangar-f8a.png'])assert.equal((await fetch('http://127.0.0.1:'+s.address().port+p)).status,200,p);}finally{s.closeAllConnections();await new Promise(r=>s.close(r));}});


test('首页与归档复用官方第一页，缓存过期或限流时保留原发布时间和最后成功记录',async()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-news-shared-'));
 const get=globalThis.fetch;
 const oldState=process.env.DSA_WIKI_STATE_DIR;
 const oldOffline=process.env.DSA_OFFLINE;
 process.env.DSA_WIKI_STATE_DIR=path.join(root,'runtime');
 delete process.env.DSA_OFFLINE;
 const {operationsApi}=await import('./operations-api.mjs');
 const card=(id,time)=>
  `<a class="content-block2" href="/comm-link/transmission/${id}-Test-Entry"><div class="title">Test ${id}</div><div class="time_ago"><span class="value">2 days ago</span>${time?'<time datetime="'+time+'"></time>':''}</div></a>`;
 let requests=0;
 globalThis.fetch=async()=>{
  requests++;
  const html=Array.from({length:12},(_,i)=>card(3000+i,i===0?'2026-11-14T16:00:00Z':'')).join('')+card(3000);
  return new Response(JSON.stringify({success:1,data:html}),{headers:{'Content-Type':'application/json'}});
 };
 try{
  const filters=new URLSearchParams('page=1');
  const [home,archive]=await Promise.all([operationsApi(root,'news'),newsApi(root,filters)]);
  assert.equal(requests,1);
  assert.equal(archive.items.length,12);
  assert.deepEqual(home.news.data,archive.items.slice(0,5));
  assert.equal(home.news.fetched_at,archive.fetched_at);
  assert.equal(archive.items[0].published_at,'2026-11-14T16:00:00.000Z');
  assert.equal(archive.items[1].published_at,null);
  assert.equal(archive.items[0].id,'3000');
  const saved=JSON.parse(fs.readFileSync(path.join(root,'runtime','news','page-1.json'),'utf8'));
  assert.deepEqual(saved.items,archive.items.map(({body_available,...item})=>item));
  assert.equal(archive.items[0].body_available,false);
  const detailFile=path.join(root,'runtime','news','article-3001-Test-Entry.json');
  fs.writeFileSync(detailFile,JSON.stringify({title:'Test 3001',fetched_at:archive.fetched_at,published_at:'2026-11-14T17:00:00Z'}));
  const enriched=await newsApi(root,filters);
  assert.equal(enriched.items[1].published_at,'2026-11-14T17:00:00.000Z');
  const now=Date.now;
  Date.now=()=>now()+30*60*1000;
  try{
   globalThis.fetch=async()=>{requests++;return new Response('',{status:429,headers:{'Retry-After':'7200'}});};
   const old=await newsApi(root,filters);
   assert.equal(old.stale,true);
   assert.equal(old.fetched_at,archive.fetched_at);
   assert.deepEqual(old.items,enriched.items);
   assert(Date.parse(old.retry_at)>=Date.now()+7190_000);
   const held=await operationsApi(root,'news');
   assert.deepEqual(held.news.data,enriched.items.slice(0,5));
   assert((await newsApi(root,new URLSearchParams('page=2'))).unavailable);
   assert.equal(requests,2);
   const independent=await import('./news-api.mjs?freshProcess');
   const heldAfterReload=await independent.newsApi(root,filters);
   assert.equal(heldAfterReload.retry_at,old.retry_at);
   assert.deepEqual(heldAfterReload.items,enriched.items);
   assert.equal(requests,2);
  }finally{Date.now=now;}
 }finally{
  globalThis.fetch=get;
  if(oldState===undefined)delete process.env.DSA_WIKI_STATE_DIR;else process.env.DSA_WIKI_STATE_DIR=oldState;
  if(oldOffline===undefined)delete process.env.DSA_OFFLINE;else process.env.DSA_OFFLINE=oldOffline;
  fs.rmSync(root,{recursive:true,force:true});
 }
});

test('只有缓存内有可读正文才推荐站内阅读，空正文保留准确官网文章链接',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-news-reader-'));
 t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const source=path.join(root,'sources','official-news');
 fs.mkdirSync(source,{recursive:true});
 fs.writeFileSync(path.join(root,'OFFLINE'),'1');
 const rows=[
  {article:'/transmission/3100-Readable',title:'Readable announcement',type:'post'},
  {article:'/transmission/3101-Missing',title:'Missing announcement',type:'post'},
  {article:'/transmission/3102-Store',title:'Interactive store',type:'post'},
  {article:'/transmission/3103-Video',title:'Video announcement',type:'video'}
 ];
 const success={type:'paragraph',text:'The event starts on Friday. Pilots can take a shuttle to the new exhibition hall, where the participating manufacturers will rotate their ship displays each day.'};
 const fetched_at='2026-11-15T00:00:00.000Z';
 fs.writeFileSync(path.join(source,'page-1.json'),JSON.stringify({items:rows,fetched_at}));
 for(const [index,blocks] of [[0,[success]],[2,[{type:'paragraph',text:'Customize your pledge with the offers below.'}]],[3,[success]]]){
  const item=rows[index];
  fs.writeFileSync(path.join(source,'article-'+item.article.split('/').pop()+'.json'),JSON.stringify({...item,blocks,fetched_at}));
 }
 const archive=await newsApi(root,new URLSearchParams('page=1'));
 assert.deepEqual(archive.items.map(item=>item.body_available),[true,false,false,false]);
 const {officialNewsLink,officialNewsCover}=await import('./public/news.js');
 assert.equal(officialNewsLink(archive.items[0]).external,false);
 const missing=await newsApi(root,new URLSearchParams({article:rows[1].article}));
 assert.equal(missing.title,rows[1].title);
 assert.equal(missing.body_available,false);
 assert.deepEqual(officialNewsLink(archive.items[1]),{href:missing.url,external:true});
 assert.equal(missing.url,'https://robertsspaceindustries.com/en/comm-link/transmission/3101-Missing');
 assert.equal(officialNewsCover('/offline-placeholder.svg'),null);
 assert.equal(officialNewsCover('/news-fallback.jpg'),null);
});

test('官方新闻相对日期按北京时间跨日，精确日期保留来源粒度',async()=>{
 const {officialNewsDate}=await import('./public/news.js');
 const now=Date.now;
 Date.now=()=>Date.parse('2026-11-14T16:10:00Z');
 try{
  assert.equal(officialNewsDate('2026-11-14T15:50:00Z',false,true),'昨天');
  assert.equal(officialNewsDate('2026-11-14T15:50:00Z',true,true),'yesterday');
  assert.equal(officialNewsDate('2026-11-14T16:01:00Z',true,true),'today');
  assert.equal(officialNewsDate('2026-11-14',false,true),'昨天');
  assert.equal(officialNewsDate('2026-11-15',false,true),'今天');
  assert.equal(officialNewsDate('2026-11-15',true),'Nov 15, 2026');
  assert.equal(officialNewsDate('2026-11-08',true,true),'Nov 8, 2026');
  assert.equal(officialNewsDate('2026-11-16',true,true),'Nov 16, 2026');
  assert.equal(officialNewsDate('2026-11-31',true,true),'');
  assert.equal(officialNewsDate(null,true,true),'');
 }finally{
  Date.now=now;
 }
});

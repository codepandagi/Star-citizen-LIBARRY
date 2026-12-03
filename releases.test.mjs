import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {retainReleases} from './releases-api.mjs';import {createServer} from './server.mjs';
const catalog=JSON.parse(fs.readFileSync('sources/releases/catalog.json','utf8'));
const newPtu=JSON.parse(fs.readFileSync('sources/releases/alpha-5-0-ptu-13215521.json','utf8'));
const currentPtu=JSON.parse(fs.readFileSync('sources/releases/alpha-5-0-ptu-13201184.json','utf8'));
const latestPtu=JSON.parse(fs.readFileSync('sources/releases/alpha-5-0-ptu-13189690.json','utf8'));
const firstPtu=JSON.parse(fs.readFileSync('sources/releases/alpha-5-0-ptu-13119881.json','utf8'));
const ptuRecords=[newPtu,currentPtu,latestPtu,firstPtu];
test('语义版本保留两个近期补丁与上一内容大版本，排除旧版本和非官方来源',()=>{const row=v=>({id:v,version:v,state:'released',source_url:'https://robertsspaceindustries.com/en/patch-notes'});const entries=['4.8.0','4.9.0','4.9.1','4.10.0','4.10.1','4.10.2'].map(row);entries.push({...row('4.10.3'),source_url:'https://example.org/news',state:'tentative'},{...catalog.entries.at(-1),state:'committed'});assert.deepEqual(retainReleases(entries,'4.10.2').map(x=>x.id),['4.10.2','4.10.1','4.10.0','4.9.0',catalog.entries.at(-1).id]);});
test('展示日志与官网存档构建号相符，未来计划不伪造版本号或发布日期',()=>{
 for(const x of catalog.entries){
  assert.equal(new URL(x.source_url).hostname,'robertsspaceindustries.com');
  if(x.state==='released'){
   const id=x.source_url.split('/').at(-1);
   assert(fs.readFileSync('sources/releases/'+id+'.html','utf8').includes(x.build));
  }else if(x.state==='testing'){
   assert.deepEqual(x,ptuRecords.find(record=>record.id===x.id));
   assert.equal(x.channel,'PTU');assert.equal(x.wave,'Wave 1');
   if(x.id===newPtu.id){
    const source=JSON.parse(fs.readFileSync('sources/official-discovery-20261118/ptu-13215521-extracted.json','utf8'));
    assert.equal(x.announced_at,source.datePublished);assert.equal(x.source_modified_at,source.dateModified);
    assert.equal(x.date,source.datePublished.slice(0,10));assert(source.articleBody.includes('5.0.0-PTU.'+x.build));
   }else assert.equal(x.date,null);
   assert(x.sections.every(section=>section.body&&section.body_en));
  }else if(x.state==='archived'){
   assert(catalog.entries.some(row=>row.state==='released'&&row.id===x.released_in));
  }else{
   assert.equal(x.version,null);assert.equal(x.date,null);assert.equal(x.build,null);
   assert(x.sections.some(section=>section.body.includes('未公布')));
  }
 }
 assert.equal(catalog.current,'4.10.3');
 assert.deepEqual(catalog.entries.filter(row=>row.state==='testing'),ptuRecords);
 assert.equal(firstPtu.build,'13119881');
 assert.equal(firstPtu.announced_at,'2026-11-06');
 assert.equal(firstPtu.test_window_ends_at,'2026-11-06T20:00:00Z');
 assert.equal(latestPtu.build,'13189690');
 assert.equal(latestPtu.announced_at,'2026-11-13');
 assert.equal(latestPtu.announcement_timezone,'source');
 assert.equal(latestPtu.test_window_ends_at,null);
 assert.match(latestPtu.source_url,/\/9230254$/);
 assert(latestPtu.sections.some(section=>section.body_en.includes('outside the current Alpha 5.0 release plan')));
 assert.equal(currentPtu.build,'13201184');
 assert.equal(currentPtu.announced_at,null);
 assert.equal(currentPtu.test_window_ends_at,null);
 assert.match(currentPtu.source_url,/\/9237938$/);
 assert.equal(newPtu.build,'13215521');assert.equal(newPtu.test_window_ends_at,null);
 assert.match(newPtu.source_url,/\/9240527$/);
 assert(newPtu.sections.some(section=>section.body.includes('候选修复')&&section.body_en.includes('Potential fixes')));
 assert(newPtu.sections.some(section=>section.body.includes('Assist Ship In Combat')&&section.body_en.includes('temporarily disabled')));
 const live=catalog.entries.find(row=>row.id==='release-4-10-3');
 assert(live.sections.some(section=>/Skarnov.*三种尺寸.*Tailwind.*Palatino.*Corbel/.test(section.body)));
 assert(live.sections.some(section=>/Marauder.*4\.10\.3 LIVE.*7 个可更换 S3/.test(section.body)));
 assert(live.sections.some(section=>/Gatac Hyūn 于 11 月 21 日亮相/.test(section.body)));
 assert(live.sections.some(section=>section.body.includes('海妖私掠者')&&/00:00、04:00、08:00、12:00、16:00、20:00/.test(section.body)&&section.body_en.includes('November 17 at 16:00 and 20:00 UTC')));
 assert(live.sections.some(section=>section.body.includes('11 月 17 日 01:15 部署 4.10.3-LIVE.13165946')));
 assert(live.sections.some(section=>section.body.includes('十字军工业')&&section.body.includes('11 月 17 日 00:00')&&section.body_en.includes('November 16 at 16:00 UTC')));
 assert(live.sections.some(section=>section.body.includes('11 月 18 日德雷克')&&section.body.includes('20 日克鲁格、Mirai 与武藏')));
 assert(live.sources.some(source=>source.title==='CIG · IAE 2956 新闻稿'));
 assert(live.sources.some(source=>new URL(source.url).pathname.endsWith('/44834018455447')));
});
test('更新和版本索引分别标识 LIVE、PTU 与未来计划，详情及旧档案可打开',async()=>{
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port,get=async route=>(await fetch(base+route)).json();
 try{
  const all=await get('/api/changes');assert.equal(all.total,8);assert.equal(all.current,'4.10.3');
  assert.deepEqual(all.versions,['4.10.3','4.10.2','4.10.1','4.9.0']);
  assert.deepEqual((await get('/api/changes?state=testing')).data.map(row=>row.id),ptuRecords.map(row=>row.id));
  assert.equal((await get('/api/changes?state=future')).total,0);
  assert.equal((await get('/api/changes?version=4.8.0')).total,0);
  assert.equal((await get('/api/changes?limit=2&page=999')).page,4);
  assert.equal((await get('/api/changes?q=Intersec')).data[0].id,'release-4-10-3');
  assert.equal((await get('/api/changes/release-4-10-3')).build,'4.10.3-LIVE.13165946');
  assert.equal((await get('/api/changes/release-4-10-0')).build,'4.10.0-LIVE.12519617');
  assert.equal((await get('/api/changes/plan-intersec-2026-10-21')).released_in,'release-4-10-3');
  assert.equal((await get('/api/changes/release-4-10-2')).build,'4.10.2-LIVE.12881860');
  for(const ptu of ptuRecords)assert.equal((await get('/api/changes/'+ptu.id)).build,ptu.build);
  assert.equal((await fetch(base+'/api/changes/1')).status,404);
  assert.equal((await fetch(base+'/updates/release-4-10-2')).status,200);
  for(const ptu of ptuRecords)assert.equal((await fetch(base+'/updates/'+ptu.id)).status,200);
  const versions=await get('/api/versions?limit=100');
  for(const ptu of ptuRecords){
   const indexed=versions.data.find(row=>row.id===ptu.id);
   assert.equal(indexed.entry_url,'/updates/'+ptu.id);assert.equal(indexed.status,'PTU');
   assert.equal(indexed.current,false);assert.equal(indexed.released,false);assert.equal(indexed.build,ptu.build);
  }
  assert.equal(versions.data.find(row=>row.name==='4.11').renamed_to,'5.0');
  assert.deepEqual((await get('/api/versions?status=PTU')).data.map(row=>row.id),ptuRecords.map(row=>row.id));
  assert.equal((await get('/api/stats')).counts.changes,8);
 }finally{await new Promise(resolve=>server.close(resolve));}
});

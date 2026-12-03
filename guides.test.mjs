import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {filterGuides,guideVersionStatus,localSourceURL} from './public/guides.js';import {createServer} from './server.mjs';
const c=JSON.parse(fs.readFileSync('public/guides/catalog.json'));
test('攻略以作者版本标明当前适用性，不把旧资料一律判为失效',()=>{
 assert.equal(guideVersionStatus({version:'4.10'},'4.10.3',false),'当前补丁待复核');
 assert.equal(guideVersionStatus({version:'4.10.2 / 4.10 LIVE'},'4.10.3',true),'Current patch not reviewed');
 assert.equal(guideVersionStatus({version:'4.8'},'4.10.3',false),'来源版本与当前正式服不同');
 assert.equal(guideVersionStatus({version:'来源未标注'},'4.10.3',false),'来源未标注版本');
 assert.equal(guideVersionStatus({version:'5.0.0-PTU.13201184'},'4.10.3',true),'Test-server material');
});
test('授权图集完整保存在本站，出处与版本可追溯',()=>{assert.equal(c.guides.length,18);assert.equal(c.guides.flatMap(g=>g.images).length,45);assert.equal(new Set(c.guides.map(g=>g.id)).size,18);for(const g of c.guides){assert(c.categories[g.category]);assert(g.author&&g.version&&g.checked_at);assert(g.license_url.startsWith('https://www.kitsuneint.com/'));for(const i of g.images){assert(i.width>0&&i.height>0);for(const file of [i.src,i.preview])assert(fs.statSync('public'+file).size>5000);}}assert.equal(c.sources.length,9);assert.equal(c.notes.length,49);});
test('玩法分类与搜索交集、空状态、内部来源链接',()=>{assert(filterGuides(c.guides,{category:'dungeon',q:'玛瑙'}).every(g=>g.category==='dungeon'&&g.title.includes('玛瑙')));assert.equal(filterGuides(c.guides,{q:'不存在的任务'}).length,0);for(const s of c.sources.filter(s=>!['wiki','flow'].includes(s.id))){assert.equal(localSourceURL(s.url),'/guides');}for(const u of ['https://robertsspaceindustries.com/en/','https://starcitizen.tools/Mining','https://space.bilibili.com/57234212','https://lapernum.site/'])assert.equal(localSourceURL(u),null);});
test('攻略页和全部图像白名单可离线访问，拒绝越界文件',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;try{for(const p of ['/guides','/guides?guide=orison-siege','/guides.js','/guides.css','/guides/catalog.json',...c.guides.flatMap(g=>g.images.flatMap(i=>[i.src,i.preview]))]){const r=await fetch(base+p);assert.equal(r.status,200,p);if(p.endsWith('.webp'))assert.equal(r.headers.get('content-type'),'image/webp');await r.arrayBuffer();}for(const p of ['/guides/unknown.webp','/guides/imported.json','/guides/../../storage/library.sqlite'])assert.equal((await fetch(base+p)).status,404,p);}finally{s.closeAllConnections();await new Promise(r=>s.close(r));}});

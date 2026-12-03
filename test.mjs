import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from './server.mjs';
test('资料查询、筛选、详情、边界及静态文件保护',async()=>{
 const server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}`;
 const get=async p=>{const r=await fetch(base+p);return {status:r.status,body:await r.json()};};
 try{
 const stats=await get('/api/stats');assert.equal(stats.body.counts.ships,303);assert.equal(stats.body.counts.items,12617);
 const list=await get('/api/items?limit=5&page=2');assert.equal(list.body.data.length,5);assert.equal(list.body.page,2);
 const ship=await get('/api/ships?q=100i');assert(ship.body.data.some(x=>x.name==='100i'));
 const zh=await get('/api/ships?q='+encodeURIComponent('起源'));assert(zh.body.total>0);
 const category=list.body.data[0].cat;const filtered=await get('/api/items?category='+encodeURIComponent(category));assert(filtered.body.data.every(x=>x.cat===category));
 const detail=await get('/api/items/'+list.body.data[0].record_id);assert.equal(detail.body.slug,list.body.data[0].slug);
 assert.equal((await get('/api/items/999999')).status,404);
 assert.equal((await get('/api/items?q=%27%20OR%201%3D1--')).body.total,0);
 const literal=await get('/api/items?q=%25');assert(literal.body.total<stats.body.counts.items);assert(literal.body.data.every(x=>[x.n,x.zh,x.cat,x.mfr,x.desc].join(' ').includes('%')));
 const invalid=await get('/api/items?page=NaN&limit=100000');assert.equal(invalid.body.limit,100);assert.equal(invalid.body.page,1);
 const beyond=await get('/api/items?page=999999');assert.equal(beyond.body.page,beyond.body.pages);
 assert.equal((await fetch(base+'/storage/library.sqlite')).status,404);
 assert.equal((await fetch(base+'/api/items',{method:'POST'})).status,405);
 assert.equal((await fetch(base+'/')).status,200);
 const cat=await get('/api/ccu/catalog');assert.equal(cat.body.offers.length,5326);
 const entry=await get('/api/entry/'+ship.body.data[0].permalink);assert.equal(entry.body.name,ship.body.data[0].name);assert('raw' in entry.body);
 assert.equal((await fetch(base+'/entry/'+ship.body.data[0].permalink)).status,200);
 const response=await fetch(base+'/api/ccu/plan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({from:cat.body.offers[0].from,to:cat.body.offers[0].to,baseCost:30})});const planned=await response.json();assert(planned.found);assert.equal(Math.round(planned.total*100),Math.round((planned.baseCost+planned.upgradeCost+planned.taxAmount)*100));
 assert.equal((await fetch(base+'/api/ccu/plan',{method:'POST',body:'{"bad":true}'})).status,400);
 }finally{await new Promise(r=>server.close(r));}
});

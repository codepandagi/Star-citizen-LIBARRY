import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {matchRSISnapshot} from './public/rsi-sync.js';import {ownershipStatus} from './public/ownership.js';import {mediaPosition} from './public/hero-flow.js';import {selectPurchases,proximityRank} from './public/purchase-model.js';import {createServer} from './server.mjs';
const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]};
const snapshot={schema:1,source:'RSI My Hangar',complete:true,account_hash:'a'.repeat(64),checked_at:new Date().toISOString(),rows:[{id:'upgrade-a-b',title:'Upgrade - A to B Warbond Edition',pledge:5},{id:'pledge-a-package',title:'A package',items:[{name:'A',kind:'Ship'}]}]};
test('直接 RSI 快照严格匹配升级与包内船体，完整性不合格不覆盖库存',()=>{const r=matchRSISnapshot(snapshot,catalog);assert.equal(r.accepted.length,1);assert.equal(r.accepted[0].type,'WB');assert.equal(r.accepted[0].price,5);assert.match(r.accepted[0].cost_basis,/用户确认/);assert.equal(r.fleet.length,1);assert.throws(()=>matchRSISnapshot({...snapshot,complete:false},catalog));assert.throws(()=>matchRSISnapshot({...snapshot,source:'third-party'},catalog));});
test('未匹配、过期或文件录入库存不能伪称 RSI 核验；未拥有要求完整新快照',()=>{const conn={complete:true,checked_at:new Date().toISOString(),unmatched:0},offer={from:'a',to:'b'};assert.equal(ownershipStatus(offer,[],conn).state,'unowned');assert.equal(ownershipStatus(offer,[],{...conn,unmatched:1}).state,'unknown');assert.equal(ownershipStatus(offer,[],{...conn,checked_at:'2020-01-01'}).state,'unknown');assert.equal(ownershipStatus(offer,[{...offer,quantity:1}],conn).verified,false);assert.equal(ownershipStatus(offer,[{...offer,quantity:1,verification:'rsi_hangar'}],conn).verified,true);});
test('页面间轮播按全站时间轴继续，视频与图片时间点正确',()=>{const c={video_seconds:14,interval_seconds:8};assert.deepEqual(mediaPosition(0,true,true,c),{step:0,offset:0});assert.deepEqual(mediaPosition(17,true,true,c),{step:1,offset:3});assert.deepEqual(mediaPosition(31,true,true,c),{step:3,offset:1});assert.deepEqual(mediaPosition(123,true,false,c),{step:15,offset:3});});
test('距离优先按可靠地区层级排序；价格排序独立，缺失出发地不编造距离',()=>{const rows=[{price:1,system:'A',planet:'X',city:'Other'},{price:20,system:'A',planet:'Y',city:'Here'},{price:5,system:'B'}],origin={system:'A',planet:'Y',city:'Here'};assert.equal(selectPurchases(rows,{sort:'distance',origin})[0].city,'Here');assert.equal(selectPurchases(rows,{sort:'price',origin})[0].price,1);assert.equal(proximityRank(rows[0],null),99);});
test('同步扩展只申请限定源权限，账号查询仅通过同源只读接口',()=>{
 const manifest=JSON.parse(fs.readFileSync('rsi-bridge/manifest.json'));
 assert.deepEqual(manifest.permissions,['storage']);
 assert.deepEqual(manifest.host_permissions,['https://robertsspaceindustries.com/*','http://127.0.0.1:8080/*','https://scdsa.wiki/*']);
 const scripts=manifest.content_scripts.find(entry=>entry.js.includes('rsi.js')).js;
 const source=scripts.map(file=>fs.readFileSync('rsi-bridge/'+file,'utf8')).join('\n');
 assert.doesNotMatch(source,/document\.cookie|chrome\.cookies/);
 const postCalls=source.split('\n').filter(line=>/method:\s*['"]POST['"]/.test(line));
 assert.equal(postCalls.length,1);
 assert.match(postCalls[0],/fetch\('\/graphql',\{method:'POST',credentials:'same-origin'/);
 assert.match(postCalls[0],/query:'query DSAAccountIdentity \{ accountDashboard \{ account \{ nickname \} \} \}'/);
 assert.equal([...source.matchAll(/\bfetch\(/g)].length,[...source.matchAll(/credentials:'same-origin'/g)].length);
});
test('版本接口保留历史卡片，提供同步扩展下载',async()=>{
 const server=createServer();
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 try{
  const res=await fetch(base+'/api/version-archive/4-3-f99b18b9ae');
  assert.equal(res.status,200);
  const data=await res.json();
  assert(data.features.length>0);
  assert(data.features.every(feature=>feature.version_id===data.version.id));
  assert(!('purchases' in data));
  const zip=await fetch(base+'/rsi-bridge.zip');
  assert.equal(zip.status,200);
  assert.equal(zip.headers.get('content-type'),'application/zip');
  assert.deepEqual(Buffer.from(await zip.arrayBuffer()),fs.readFileSync('public/rsi-bridge.zip'));
  assert.equal((await fetch(base+'/rsi-bridge.zip',{method:'HEAD'})).status,200);
  assert.equal((await fetch(base+'/rsi-bookmark.js')).status,404);
 }finally{
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
 }
});

test('订阅者 SKU 只按已核实的精确别名匹配，保留原始版别，不推断 WB',()=>{const c={ships:[{id:'f',name:'Fortune',msrp:175},{id:'s',name:'Sabre Firebird',msrp:185}]};const base={...snapshot,rows:[{id:'upgrade-firebird-subscriber',title:'Upgrade - Fortune to Sabre Firebird Imperator Subscribers Edition',pledge:5}]};const r=matchRSISnapshot(base,c);assert.equal(r.accepted.length,1);assert.equal(r.accepted[0].to,'s');assert.equal(r.accepted[0].type,'UNKNOWN');assert.match(r.accepted[0].note,/Imperator Subscribers Edition/);const other=matchRSISnapshot({...base,rows:[{id:'upgrade-firebird-unverified',title:'Upgrade - Fortune to Sabre Firebird Mystery Edition',pledge:5}]},c);assert.equal(other.accepted.length,0);assert.equal(other.issues.length,1);});

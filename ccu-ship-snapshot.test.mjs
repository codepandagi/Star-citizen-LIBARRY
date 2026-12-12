import test from 'node:test';
import assert from 'node:assert/strict';
import {snapshotPair,snapshotRows,snapshotSandboxUrl} from './public/ccu-ship-snapshot.js';
import {sandboxShipSelection} from './public/sandbox-catalog-model.js';
import {shipArt,upgradeArt} from './public/ccu-ship-art.js';
import {latestShipWarbonds} from './ship-price-history.mjs';

const rows=[
 {id:'r',name:'RAFT',zh:'木筏',msrp:190,warbond:175,manufacturer:'ARGO',sale_metadata:{cadence:'limited',purchasable:false}},
 {id:'n',name:'Nova',zh:'新星',msrp:120,warbond:110,manufacturer:'Tumbril',sale_metadata:{cadence:'permanent',purchasable:true}},
 {id:'h',name:'Historical',msrp:null,warbond:null,manufacturer:'ARGO'},
 {id:'t',name:'Alternative',msrp:190,warbond:null}
];
const ships=new Map(rows.map(row=>[row.id,row]));

test('快照的一艘、两艘和多艘选择驱动同一对起止字段',()=>{
 assert.deepEqual(snapshotPair(['r'],ships),['r','']);
 assert.deepEqual(snapshotPair(['r','n'],ships),['n','r']);
 assert.deepEqual(snapshotPair(['t','r'],ships),['t','r']);
 assert.deepEqual(snapshotPair(['n','r','t'],ships),['','']);
 assert.deepEqual(snapshotPair(['h','r'],ships),['r','h']);
});
test('跳转尺寸沙盒沿用英文船名，保留顺序、特殊字符和同价版别，不传库存与报价',()=>{
 const catalog=new Map([...ships,['v',{id:'v',name:'Model A & B + C',zh:'测试',price:100,quantity:10}]]);
 const url=new URL(snapshotSandboxUrl(['r','t','v','r','unknown'],catalog,'https://scdsa.wiki/ccu?from=r&to=t'));
 assert.equal(url.origin,'https://scdsa.wiki');
 assert.equal(url.pathname,'/sandbox');
 assert.deepEqual([...url.searchParams],[['ship','RAFT'],['ship','Alternative'],['ship','Model A & B + C']]);
 assert.equal(snapshotSandboxUrl(['n'],ships,'http://localhost:8080'),'http://localhost:8080/sandbox?ship=Nova');
});
test('快照多选并排带入尺寸沙盒，跳过缺失型号，按沙盒限制计数，基准船不占对象数',()=>{
 const catalog=[{name:'Terrapin',dim:{width:16.5}},{name:'Terrapin Medic',dim:{width:16.5}},{name:'RAFT',dim:{width:23}}];
 const names=['MOTH','Terrapin','Terrapin Medic','Terrapin ','RAFT'];
 const picked=sandboxShipSelection(catalog,names);
 assert.equal(picked.host,catalog[0]);
 assert.deepEqual(picked.missing,['MOTH']);
 assert.deepEqual(picked.objects.map(o=>o.ship.name),['Terrapin Medic','RAFT']);
 let right=picked.host.dim.width/2;
 for(const {ship,x,z} of picked.objects){
  assert.ok(x-ship.dim.width/2>right);
  assert.equal(z,0);right=x+ship.dim.width/2;
 }
 const limited=sandboxShipSelection(catalog,names,1);
 assert.equal(limited.objects.length,1);
 assert.equal(limited.overflow,1);
 assert.equal(sandboxShipSelection(catalog,['Terrapin Medic']).host,catalog[1]);
 assert.equal(sandboxShipSelection(catalog,['MOTH']).host,undefined);
 assert.equal(sandboxShipSelection(catalog,[]).host,undefined);
});
test('单船表筛选组合、双语搜索和未知价格排序',()=>{
 const ids=options=>snapshotRows(rows,options).map(row=>row.id);
 assert.deepEqual(ids({search:'木筏'}),['r']);
 assert.deepEqual(ids({search:'RAFT',filters:{minMsrp:'190',maxWb:'175',cadence:'limited',purchasable:'no'}}),['r']);
 assert.deepEqual(ids({filters:{maker:'ARGO',wbKnown:'unknown',purchasable:'unknown'}}),['h']);
 assert.deepEqual(ids({filters:{minMsrp:'200'}}),[]);
 assert.deepEqual(ids({sort:'warbond',descending:true}),['r','n','t','h']);
 assert.deepEqual(ids({sort:'msrp',descending:true}).at(-1),'h');
});
test('最近 WB 价取最后一次有记录的单船估值，缺失时留空',()=>{
 assert.deepEqual(latestShipWarbonds([{id:'r',rows:[{date:'2026-12-10',regular:190},{date:'2026-07-01',warbond:175},{date:'2026-02-02',warbond:165}]},{id:'h',rows:[]}]),[
  {id:'r',date:'2026-07-01',warbond:175},{id:'h',date:null,warbond:null}]);
});
test('船体用一幅图，升级保留起点和目标各自的位置与缺图回退',()=>{
 const a={name:'From',thumbnail:'/a.webp'},b={name:'To',thumbnail:'/b.webp'};
 assert.equal(shipArt(a).match(/<img/g).length,1);
 assert.match(upgradeArt(a,b),/is-pair.*\/a\.webp.*\/b\.webp/);
 const absent=upgradeArt(null,b);
 assert.equal(absent.match(/class="ccu-art-tile"/g).length,2);
 assert.equal(absent.match(/<img/g).length,1);
});

import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {modifierValue,plannedQuantity,selectedInputs} from './public/crafting-model.js';import {refineryStationGroups,refineryValue,refineryRank} from './public/refining-model.js';import {materialTranslations,mineralName} from './public/material-names.js';import {catalogApi} from './industry-catalog.mjs';import {industryApi} from './industry-api.mjs';import {createServer} from './server.mjs';
test('品质插值保留增减方向与边界，不伪造非线性规则',()=>{const m={value_range_type:'linear',quality_range:{min:0,max:1000},modifier_range:{at_min_quality:1.2,at_max_quality:.8}};assert.equal(modifierValue(m,500),1);assert.equal(modifierValue(m,-20),1.2);assert.equal(modifierValue(m,2000),.8);assert.equal(modifierValue({...m,value_range_type:'segmented'},500),null);assert.equal(modifierValue({...m,quality_range:{min:0,max:0}},500),null);});
test('备料按所选槽位计算且 SCU 与件数始终分开',()=>{const a=[{input:{name:'Iron',quantity_scu:.03},initial_quality:500},{input:{name:'Hadanite',quantity:1},quality:800},{input:{name:'Beryl',quantity_scu:.06}}];assert.deepEqual(selectedInputs(a,new Set([0,1]),3).map(x=>[x.name,x.value,x.unit,x.quality]),[['Iron',.09,'SCU',500],['Hadanite',3,'件',800]]);assert.equal(plannedQuantity({quantity:1},-1).value,1);assert.equal(plannedQuantity({quantity_scu:2},50000).value,20000);});
test('精炼站修正来源独立，未知不当作零，正负与额外矿种完整保留',()=>{const d=JSON.parse(fs.readFileSync('public/refining-data.json'));assert.equal(d.stations.length,20);assert.equal(d.profiles.length,18);assert.equal(d.methods.length,9);assert.equal(d.minerals.length,22);const a=d.stations.find(s=>s.name==='ARC-L1'),l=d.stations.find(s=>s.name==='Levski');assert.equal(refineryValue(d,a,'QUAR'),11);assert.equal(refineryValue(d,a,'TARA'),-6);assert.equal(refineryValue(d,a,'AGRI'),null);assert.equal(refineryValue(d,l,'PICE','uex'),null);assert.equal(refineryValue(d,l,'PICE','scminer'),10);assert.equal(refineryRank(d,'PICE','uex').length,0);assert.equal(refineryRank(d,'PICE','scminer')[0].station.name,'Levski');assert(d.methods.some(m=>m.cost!==m.wiki.cost));for(const s of d.stations)for(const v of Object.values(s.bonuses))assert(v===null||Number.isFinite(v));});
test('精炼站按所在星系排列，门户目的地不影响归组，矿种排序在组内保留',()=>{
 const data=JSON.parse(fs.readFileSync('public/refining-data.json'));
 const groups=refineryStationGroups(data,{mineral:'QUAR'});
 assert.deepEqual(groups.map(g=>[g.system,g.stations.length]),[['斯坦顿',12],['尼克斯',3],['派罗',5]]);
 assert(groups[1].stations.some(s=>s.id==='pyro-gateway-nyx'));
 assert(groups[2].stations.some(s=>s.id==='nyx-gateway-pyro'));
 for(const {stations} of groups){
  const values=stations.map(s=>refineryValue(data,s,'QUAR')??-Infinity);
  assert.deepEqual(values,[...values].sort((a,b)=>b-a));
 }
 assert.deepEqual(refineryStationGroups(data,{query:'nyx gateway',region:'派罗'}).flatMap(g=>g.stations.map(s=>s.id)),['nyx-gateway-pyro']);
 const extra=[{name:'Unverified'},{name:'Another System',region:'泰拉'}];
 assert.deepEqual(refineryStationGroups({...data,stations:[...extra,...data.stations]}).map(g=>g.system),['斯坦顿','尼克斯','派罗','泰拉','未收录星系']);
});
test('精炼站中文名覆盖 20 站，保留原名和可检索站号',()=>{
 const data=JSON.parse(fs.readFileSync('public/refining-data.json'));
 assert(data.stations.every(s=>/[\p{Script=Han}]/u.test(s.zh)));
 assert.equal(data.stations.find(s=>s.id==='orbituary').zh,'轨道讣闻站');
 assert.equal(data.stations.find(s=>s.id==='checkmate').zh,'死局空间站');
 assert.equal(data.stations.find(s=>s.id==='nyx-gateway-pyro').zh,'尼克斯星门（派罗侧）');
 assert.deepEqual(refineryStationGroups(data,{query:'广袤森林'})[0].stations.map(s=>[s.name,s.zh]),[['ARC-L1','弧-L1 广袤森林站']]);
 assert(data.sources.some(s=>s.name==='星际公民汉化盒子'&&s.scope.includes('12881860')));
});
test('材料汉化可追溯且保留英文、支持中文检索，物品参数按 UUID 关联',async()=>{assert(Object.keys(materialTranslations).length>=98);assert.equal(mineralName('Taranite'),'塔兰导电石');assert.equal(mineralName('Pressurized Ice'),'高压冰');assert.equal(materialTranslations.Taranite.name,'Taranite');assert.equal(mineralName('UnknownMineral'),'UnknownMineral');const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});try{const r=catalogApi(db,new URL('http://x/?kind=material&q='+encodeURIComponent('塔兰')));assert(r.total>0);assert(r.data.every(x=>x.name.startsWith('Taranite')));const data=await industryApi(db,new URL('http://x/api/industry/node/recipe-6180c2b5-0f14-45d7-afbb-49dac80fb317?detail=base'),process.cwd());assert.equal(data.product.raw.personal_weapon.damage.damage_dps,undefined);assert.equal(data.product.raw.personal_weapon.damage.dps_total,159.4);assert.equal(data.product.slug,data.node.output.slug);assert(data.outgoing.some(r=>r.target.zh==='塔兰导电石'));}finally{db.close();}});
test('制造与精炼模块、离线数据和汉化资源由本地白名单提供',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+s.address().port;try{for(const p of ['/industry?kind=refining','/crafting.js','/crafting-model.js','/industry-dense.css','/refining.js','/refining-model.js','/refining-data.json','/material-names.js','/material-language.json']){const r=await fetch(base+p);assert.equal(r.status,200,p);if(p.endsWith('.json'))assert.match(r.headers.get('content-type'),/application\/json/);}const d=await(await fetch(base+'/refining-data.json')).json();assert.equal(d.stations.length,20);}finally{s.closeAllConnections();await new Promise(r=>s.close(r));}});

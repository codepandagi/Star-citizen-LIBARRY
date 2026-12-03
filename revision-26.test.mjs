import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {rankedSearch,searchScore} from './public/search-model.js';
import {taskRewardsApi} from './task-rewards-api.mjs';
import {acquisitionApi} from './acquisition-api.mjs';
import {libraryCatalog,searchSuggestions} from './library-catalog-api.mjs';
import {renderSearchSuggestions} from './public/search-ui.js';
import {purchasesApi} from './purchases-api.mjs';
import {mergeOfficialStatus} from './official-status-source.mjs';
import {summarizeStatus,presentStatus} from './public/official-status.js';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true}),url=p=>new URL('http://test'+p);
test('共用搜索精确、别名、前缀、模糊顺序，真实热度仅用于同分',()=>{const rows=[{name:'Polaris A',views:100},{name:'Another',aliases:['Polaris'],views:5},{name:'Polaris',views:2},{name:'Polaris',views:10},{name:'Polariz'}];assert.deepEqual(rankedSearch(rows,'Polaris').map(x=>x.views),[10,2,5,100,undefined]);assert.equal(searchScore({zh:'北极星',name:'Polaris'},'北极星'),400);assert.equal(searchScore({name:'Polaris'},'"Pola"'),0);assert(rankedSearch([{name:'Polaris'}],'Polariz').length);});
test('渡鸦两类检索建议回填当前搜索框并刷新实际船只列表，不把建议当成详情链接',()=>{
 const doc={createElement:tag=>new TestElement(tag)};
 class TestElement extends EventTarget{constructor(tag){super();this.tag=tag;this.ownerDocument=doc;this.children=[];this.isConnected=true;}append(...children){this.children.push(...children);}replaceChildren(){this.children=[];}focus(options){this.focused=options;}}
 for(const [original,prefix] of [['渡鸦',''],['Sabra Rovin','你是不是要找：']]){
  const params=new URLSearchParams({kind:'ships',q:original,sort:'name',cosmetics:'exclude'}),container=doc.createElement('span'),input=doc.createElement('input'),unrelated=doc.createElement('input');input.value=original;unrelated.value='不相关';
  const fetchList=()=>libraryCatalog(db,url('/api/ships?'+params),process.cwd(),purchasesApi);
  const suggestions=prefix?fetchList():searchSuggestions(db,url('/api/search/suggest?'+params));
  if(prefix)assert.equal(suggestions.total,0);else assert.equal(suggestions.exact_matches,false);
  const target=suggestions.suggestions.find(r=>r.name==='Sabre Raven EX');assert(target?.url?.startsWith('/entry/'));
  let result,events=0;input.addEventListener('input',event=>{assert(event.bubbles);events++;params.set('q',input.value);result=fetchList();});
  assert(renderSearchSuggestions(container,input,suggestions.suggestions,{prefix}));const actions=container.children.at(-1).children,button=actions.find(x=>x.textContent===target.zh);
  assert(button);assert(actions.every(x=>x.tag==='button'&&x.type==='button'&&!x.href));button.dispatchEvent(new Event('click'));
  assert.equal(events,1);assert.equal(input.value,target.zh);assert.equal(unrelated.value,'不相关');assert.deepEqual(input.focused,{preventScroll:true});
  assert.equal(params.get('kind'),'ships');assert.equal(params.get('sort'),'name');assert.equal(params.get('cosmetics'),'exclude');assert.equal(result.data[0].name,'Sabre Raven EX');assert(result.data[0].permalink);
 }
});
test('保留已收录的蓝图任务关联，由同一中间表双向查询，多来源不截断',()=>{assert(db.prepare('SELECT count(*) n FROM blueprint_task').get().n>=8471);assert.equal(db.prepare('SELECT count(*) n FROM blueprint_task b LEFT JOIN reward_tasks t ON t.id=b.task_id WHERE t.id IS NULL').get().n,0);const row=db.prepare('SELECT blueprint_id,count(*) n FROM blueprint_task GROUP BY blueprint_id HAVING count(*)>5 LIMIT 1').get();const bp=taskRewardsApi(db,url('/api/blueprints/'+row.blueprint_id));assert.equal(bp.acquisition.length,row.n);for(const relation of bp.acquisition){const task=taskRewardsApi(db,url('/api/tasks/'+relation.task_id));assert(task.blueprints.some(r=>r.blueprint_id===row.blueprint_id));assert(relation.note.source_url||relation.note.mission_source_url);}});
test('DCHS05具体争夺区获取、NPC与采矿来源不伪装成结算奖励',()=>{const x=acquisitionApi(db,url('/api/acquisition?slug=dchs-05-orbital-positioning-comp-board-93134eb58f'));assert(x.methods.some(x=>x.type==='site_loot'&&/Ruin|废墟/i.test(x.label+' '+x.note)));assert(!x.methods.some(x=>x.type==='mission_reward'));const all=acquisitionApi(db,url('/api/acquisition')).data;assert(all.length>=229);assert(all.some(x=>x.methods.some(m=>m.type==='npc_loot')));assert(all.some(x=>x.methods.some(m=>m.type==='mining')));});
test('资料库任务奖励单独收录、细分类筛选不把蓝图产物当实物奖励',()=>{const original=libraryCatalog(db,url('/api/items?limit=5'),process.cwd(),purchasesApi),filtered=libraryCatalog(db,url('/api/items?limit=100&reward_range=exclude&item_type=components&item_subtype=Shield'),process.cwd(),purchasesApi);assert(filtered.total>0&&filtered.total<original.total);assert(filtered.data.every(x=>x.taxonomy.primary==='components'&&x.taxonomy.secondary==='Shield'));const rewards=taskRewardsApi(db,url('/api/item-task-rewards'));assert(rewards.data.length>=149);assert(rewards.data.every(x=>x.acquisition.length));});
test('状态公告优先于接口码，未知和失败无旧绿灯，官方颜色保留',()=>{const data=mergeOfficialStatus({summaryStatus:'operational',systems:[{name:'Platform',status:'operational'}]},'<div class="summary" data-status="maintenance"></div><div class="component">Platform<span class="component-status" data-status="major">');assert.equal(summarizeStatus(data,false).tone,'maintenance');assert.equal(presentStatus(data.systems[0].announcement_status).tone,'error');assert.equal(summarizeStatus(data,true).label,'状态未知');assert.equal(data.palette.degraded,'#969ae8');assert.equal(data.palette.operational,'#51ae7a');});
test('新增用户与官网模型在本地，标枪为概念且原图片集已替换八页',()=>{const c=JSON.parse(fs.readFileSync('public/sandbox-catalog.json'));for(const id of ['javelin-d499d91ffc','vanduul-mauler','odin','fury','mantis']){const ship=c.ships.find(x=>x.id===id);assert(ship?.model_url,id);const file=fs.readFileSync('public'+ship.model_url);assert.equal(file.toString('ascii',0,4),'glTF');assert.equal(file.readUInt32LE(8),file.length);}assert.equal(c.ships.find(x=>x.id==='javelin-d499d91ffc').production_status,'in-concept');const g=JSON.parse(fs.readFileSync('public/guides/catalog.json')).guides.find(x=>x.id==='banu-checklist');assert.equal(g.images.length,8);assert.match(g.title,/维克洛/);for(const image of g.images){assert(image.caption&&image.page_version);assert(fs.existsSync('public'+image.src));}});

import {shipSaleMetadata,enrichShipSales} from './ccu-prices.mjs';
test('船体发售周期独立于可购买快照，首发与导入日期不能当上次发售',()=>{const permanent=shipSaleMetadata({raw:{curated_data:{pledge_availability:'Always available',sale_date:'2018-04-13'}}});assert.equal(permanent.cadence,'permanent');assert.equal(permanent.last_sale_at,null);const limited=shipSaleMetadata({sale_snapshot:{purchasable:true,date:'2026-10-24'},raw:{curated_data:{pledge_availability:'Time-limited sales',sale_date:'2020-01-01'}}});assert.equal(limited.cadence,'limited');assert.equal(limited.last_sale_at,null);assert.equal(shipSaleMetadata({sale_snapshot:{purchasable:true}}).cadence,'unknown');});
test('CCU目录为常驻与限时型号提供独立来源字段且不影响维克洛数据',()=>{const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});try{const c=JSON.parse(db.prepare("SELECT value FROM ccu WHERE key='catalog'").get().value),r=enrichShipSales(db,c);assert(r.ships.some(x=>x.sale_metadata.cadence==='permanent'));assert(r.ships.some(x=>x.sale_metadata.cadence==='limited'));assert.equal(r.ships.length,c.ships.length);assert(r.ships.filter(x=>x.sale_metadata.cadence==='limited').every(x=>x.sale_metadata.source?.startsWith('https://starcitizen.tools/')));}finally{db.close();}});
test('轮播保留原六个 1080p 视频，新增视频也有各自缓存及封面',()=>{
 const {videos}=JSON.parse(fs.readFileSync('public/posters.json'));
 const original=JSON.parse(fs.readFileSync('sources/home-motion/hd-video-report-2026-10-27.json'));
 const byId=new Map(videos.explore.map(video=>[video.id,video]));
 assert.equal(original.length,6);
 assert.equal(byId.size,videos.explore.length);
 assert.equal(new Set(videos.explore.map(video=>video.src)).size,videos.explore.length);
 for(const record of original){
  const video=byId.get(record.id);
  assert(video,record.id);
  assert(record.tracks.some(([width,height])=>width===1920&&height===1080));
  assert.equal(fs.statSync('public'+video.src).size,record.bytes);
 }
 for(const video of videos.explore){
  assert.match(video.source_url,/^https:\/\/media\.robertsspaceindustries\.com\/[^/]+\/mp4_1920\.mp4$/);
  assert(fs.statSync('public'+video.src).size>0);
  assert(fs.statSync('public'+video.poster).size>0);
 }
});

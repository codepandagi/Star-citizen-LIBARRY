import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createServer} from './server.mjs';
import {addTicket,freshChain,projectChain} from './public/ccu-chain.js';
import {extensionDataFeed} from './ccu-extension-data.mjs';
import {canonical,libraryFiles,libraryRecords,shipRecord} from './public/ccu-library-format.js';
import {currentLibrary,readBundle,savedShipReferences,synchronizeLibrary,workspaceFiles} from './public/ccu-library-sync.js';

const feed='/api/ccu/extension-data';
const thumb=letter=>'/offline-assets/'+letter.repeat(24)+'.webp';
const hash=data=>createHash('sha256').update(data).digest('hex');
const hashJSON=value=>hash(canonical(value));
const emptyReview={checked_at:'2026-12-10',scope:'USD',records:[],historicalOffers:[]};
const oldPriceRow={date:'2018-06-01',regular:50,regular_source:'concept',warbond:45,warbond_source:'concept',changed:0};

function model(id,price,thumbnail=null){
  const ship=shipRecord({id,name:'Model '+id,zh:'型号 '+id,msrp:price,manufacturer:'A',msrp_checked_at:'2026-12-11',upgradeable:true},thumbnail,'甲');
  return {ship,history:{id,name:ship.name,rows:[oldPriceRow]}};
}
function fixture(models,art={},quotes=[]){
  const records=new Map([['directory',{date:'2026-12-11',officialOffers:[],flightMilestones:{}}],['evidence',emptyReview],['market',{data:quotes}]]);
  for(const row of models)records.set('ship:'+row.ship.id,row);
  const index={schema:1,records:Object.fromEntries([...records].map(([key,row])=>[key,hashJSON(row)])),
    images:Object.fromEntries(Object.entries(art).map(([path,bytes])=>[path,hash(bytes)]))};
  index.revision=hashJSON(index);
  return {index,records,images:new Map(),meta:null,art};
}
function memoryStore(){
  let state={meta:null,records:new Map(),images:new Map()};
  return {writes:[],read:async()=>structuredClone(state),async commit(token,meta,records,images){
    assert.equal(token,state.meta?.token??null);
    if(this.fail)throw Error('写入失败');
    for(const [map,delta] of [[state.records,records],[state.images,images]]){
      for(const key of delta.remove)map.delete(key);
      for(const row of delta.write)map.set(row.key,row.value??row);
    }
    this.writes.push({records,images});state.meta=meta;
  }};
}
function publicResponses(next){
  const log=[];
  const request=async(path,options={})=>{
    const url=new URL(path,'https://scdsa.wiki');log.push({path:url.pathname,keys:url.searchParams.get('keys'),options});
    if(url.pathname!==feed)return new Response(next.art[path],{headers:{'Content-Type':'image/webp'}});
    if(!url.searchParams.has('keys'))return options.headers['If-None-Match']==='"'+next.index.revision+'"'?new Response(null,{status:304}):Response.json(next.index);
    return Response.json({revision:next.index.revision,records:Object.fromEntries(url.searchParams.get('keys').split(',').map(key=>[key,next.records.get(key)]))});
  };
  return {request,log};
}

test('逐船添加、改价、下架、换图；私有链条保留旧型号，重复检查只请求清单',async()=>{
  const a=thumb('a'),b=thumb('b'),c=thumb('c'),seed=fixture([model('1',100,a),model('2',150,b)],{[a]:'old A',[b]:'old B'});
  const next=fixture([model('1',110,a),model('3',180,c)],{[a]:'new A',[c]:'new C'},[{price:10}]);
  const store=memoryStore(),source=publicResponses(next);
  const referenced=()=>savedShipReferences({getItem:key=>key==='dsa-ccu-chains-v2'?JSON.stringify({chains:[{relations:[{from:'1',to:'2'}]}]}):null});
  const meta=await synchronizeLibrary({bundle:seed,store,request:source.request,referenced});
  assert.deepEqual(meta.summary,{added:1,modified:1,removed:1,tables:1,images:2,removedImages:1});
  assert.deepEqual(source.log.filter(r=>r.keys).flatMap(r=>r.keys.split(',')).sort(),['market','ship:1','ship:3']);
  assert.deepEqual(source.log.filter(r=>r.path!==feed).map(r=>r.path).sort(),[a,c]);
  const active=await currentLibrary(seed,store),visible=workspaceFiles(active,seed);
  assert.deepEqual(visible.catalog.ships.map(s=>s.id).sort(),['1','3']);
  assert.equal(visible.catalog.archivedShips[0].name,'Model 2');
  assert.equal(visible.catalog.ships.find(s=>s.id==='1').msrp,110);
  assert.equal(visible.market.data[0].price,10);
  assert.equal(await (await fetch(visible.catalog.ships[0].thumbnail)).text(),'new A');
  source.log.length=0;
  const again=await synchronizeLibrary({bundle:seed,store,request:source.request,referenced});
  assert.equal(Object.values(again.summary).reduce((sum,n)=>sum+n),0);
  assert.deepEqual(source.log.map(r=>r.path),[feed]);
  assert.deepEqual(store.writes.at(-1),{records:{remove:[],write:[]},images:{remove:[],write:[]}});
  const back=publicResponses(seed);
  await synchronizeLibrary({bundle:seed,store,request:back.request,referenced});
  assert.equal(back.log.length,1,'restoring known seed rows and pictures uses the package');
  const restored=workspaceFiles(await currentLibrary(seed,store),seed);
  assert.deepEqual(restored.catalog.archivedShips,[]);
  assert.deepEqual((await store.read()).images.size,0);
  assert.equal(restored.catalog.ships.find(s=>s.id==='2').thumbnail,b);
});

test('撤录只影响待购估算，已经持有的船和升级券保留实付价',()=>{
  const ships=new Map([['1',{id:'1',name:'旧型号',msrp:100,archived:true}],['2',{id:'2',name:'新型号',msrp:125}]]);
  const state=freshChain(),fleet=[{ship:'1',price:80,quantity:1}];
  const planned={from:'1',to:'2',type:'CCU',price:25,fromValue:100,toValue:125,owned:false};
  addTicket(state,planned);
  const before=projectChain(state,ships,fleet);
  assert.equal(before.stale,1);assert.equal(before.paid,80);assert.equal(before.pending,null);
  const held=projectChain(state,ships,fleet,[{...planned,owned:true,price:5,quantity:1}]);
  assert.equal(held.stale,0);assert.equal(held.paid,85);assert.equal(held.total,85);
});

test('同一产品 ID 的历史与当前报价独立保留，重读扩展包不会重复历史',()=>{
  const updated={id:'same-sku',price:9,status:'current'},old={id:'same-sku',price:5,status:'historical'};
  const base=fixture([model('1',100)]);
  base.records.get('evidence').historicalOffers=[old];
  base.records.get('directory').officialOffers=[updated];
  const files=libraryFiles(base.records);
  assert.deepEqual(files.catalog.officialOffers,[updated,old]);
  const rebuilt=libraryFiles(libraryRecords(files));
  assert.deepEqual(rebuilt.catalog.officialOffers,[updated,old]);
});

test('更新中断、记录或图片校验失败、写入失败都可以重试，已保存版本保持可读',async()=>{
  const a=thumb('a'),seed=fixture([model('1',100)]),next=fixture([model('1',150,a)],{[a]:'image'});
  const store=memoryStore();
  const initial=await synchronizeLibrary({bundle:seed,store,request:publicResponses(seed).request});
  const good=publicResponses(next).request;
  for(const broken of [
    async()=>{throw TypeError('offline');},
    async(path,opts)=>path===feed?Response.json({...next.index,revision:'0'.repeat(64)}):good(path,opts),
    async(path,opts)=>path.includes('keys=')?Response.json({revision:next.index.revision,records:{'ship:1':model('1',20,a)}}):good(path,opts),
    async(path,opts)=>path===a?new Response('bad image',{headers:{'Content-Type':'image/webp'}}):good(path,opts),
    async(path,opts)=>path===a?new Response('',{status:503}):good(path,opts)
  ]){
    await assert.rejects(synchronizeLibrary({bundle:seed,store,request:broken}));
    assert.equal((await store.read()).meta.token,initial.token);
  }
  store.fail=true;
  await assert.rejects(synchronizeLibrary({bundle:seed,store,request:good}),/写入失败/);
  assert.equal((await currentLibrary(seed,store)).records.get('ship:1').ship.msrp,100);
  store.fail=false;
  assert.equal((await synchronizeLibrary({bundle:seed,store,request:good})).summary.modified,1);
});

test('旧服务使用公开快照，合并可用历史，保留已知船图，拒绝残缺目录',async()=>{
  const a=thumb('a'),c=thumb('c'),seed=fixture([model('1',100,a),model('2',110)],{[a]:'A'});
  const directory={date:'2026-12-11',ships:[{...model('1',120).ship,thumbnail:'/offline-placeholder.svg'},model('3',160,c).ship]};
  const review={...emptyReview,officialOffers:[],flightMilestones:{ships:{}}};
  const market={data:[]},prices={snapshots:[{checked_at:'2026-11-20',ships:{one:{id:'1',msrp:105}}}]};
  const log=[];
  const request=async path=>{
    log.push(path);
    if(path===feed)return new Response(null,{status:404});
    if(path===c)return new Response('C',{headers:{'Content-Type':'image/webp'}});
    const data={'/api/ccu/upgrade-observations':{rows:[]},'/api/ccu/catalog?scope=ships':directory,'/api/ccu/fleet-evidence':review,'/api/ccu/secondary-market':market,'/official-price-history.json':prices};
    assert.ok(Object.hasOwn(data,path));return Response.json(data[path]);
  };
  const store=memoryStore(),run=()=>synchronizeLibrary({bundle:seed,store,request});
  const first=await run();
  assert.equal(first.mode,'compat');assert.equal(first.summary.added,1);assert.equal(first.summary.removed,1);
  const files=workspaceFiles(await currentLibrary(seed,store),seed);
  assert.deepEqual(files.catalog.archivedShips,[]);
  assert.equal(files.catalog.ships.find(s=>s.id==='1').thumbnail,a);
  assert.deepEqual(files.history.find(s=>s.id==='1').rows.map(r=>[r.date,r.regular,r.warbond]),[['2026-12-11',120,null],['2026-11-20',105,null],['2018-06-01',50,45]]);
  assert.deepEqual(files.snapshot.find(s=>s.id==='1'),{id:'1',date:'2018-06-01',warbond:45});
  log.length=0;const second=await run();
  assert.ok(Object.values(second.summary).every(n=>n===0));assert.ok(!log.includes(c));
  directory.hasMore=true;
  await assert.rejects(run(),/不完整/);assert.equal((await store.read()).meta.token,second.token);
  delete directory.hasMore;directory.ships.push(directory.ships[0]);
  await assert.rejects(run(),/重复/);assert.equal((await store.read()).meta.token,second.token);
});

test('清单以版本固定记录批次，并保留上一版以完成已开始的同步',()=>{
  const versions=[1,2,3].map(n=>fixture([model('1',100+n)]));
  let time=0,version=0;
  const serve=extensionDataFeed(()=>versions[version],()=>time);
  function get(params='',headers={},method='GET'){
    const out={writeHead(code,h){this.status=code;this.headers=h;},end(body){if(body)this.body=JSON.parse(body);}};
    serve({headers,method},out,new URL(feed+params,'https://scdsa.wiki'));return out;
  }
  const first=get();
  assert.equal(first.body.revision,versions[0].index.revision);
  assert.equal(get('',{'if-none-match':first.headers.ETag}).status,304);
  const query='?rev='+first.body.revision+'&keys=ship:1';
  version=1;time=15000;assert.equal(get().body.revision,versions[1].index.revision);
  assert.equal(get(query).body.records['ship:1'].ship.msrp,101);
  assert.equal(get(query+',private').status,400);
  assert.equal(get(query+',ship:1'.repeat(40)).status,400);
  assert.equal(get('','','POST').status,405);
  version=2;time=30000;assert.equal(get(query).status,409);
});

test('下载包可独立还原并校验，真实网站路由支持从包内版本同步到网站当前版本',async t=>{
  const zipped=JSON.parse(execFileSync(process.platform==='win32'?'python':'python3',['-c',
    "import json, zipfile; z=zipfile.ZipFile('public/rsi-bridge.zip'); print(json.dumps({p[5:-5]:json.loads(z.read(p)) for p in z.namelist() if p.startswith('data/') and p.endswith('.json')}))"],{maxBuffer:15*1024*1024}));
  const bundle=await readBundle(key=>zipped[key]);
  for(const [key,row] of bundle.records)assert.equal(hashJSON(row),bundle.index.records[key],key);
  const server=createServer(undefined,{rsiLocalSync:null});
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port+feed;
  const manifest=await fetch(base);assert.equal(manifest.status,200);
  const index=await manifest.json();
  const {revision,...content}=index;assert.equal(revision,hashJSON(content));
  assert.equal((await fetch(base,{headers:{'If-None-Match':manifest.headers.get('etag')}})).status,304);
  const rowKey=Object.keys(index.records).find(key=>key.startsWith('ship:'));
  const part=await (await fetch(base+'?'+new URLSearchParams({rev:index.revision,keys:rowKey}))).json();
  assert.equal(hashJSON(part.records[rowKey]),index.records[rowKey]);
  const meta=await synchronizeLibrary({bundle,store:memoryStore(),request:(route,opts)=>fetch(new URL(route,base),opts)});
  assert.equal(meta.index.revision,index.revision);
  assert.deepEqual(libraryFiles(bundle.records).snapshot,zipped.snapshot);
});

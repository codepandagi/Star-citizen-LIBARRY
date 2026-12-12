import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createRSIBookmark,RSI_BOOKMARK_VERSION} from './public/rsi-bookmark.js';
import {installRSISync,matchRSISnapshot} from './public/rsi-sync.js';
import {installInventory,mergeRSIInventoryState,commitRSIInventoryState} from './public/inventory-ui.js';
import {inventoryInsurance,groupInventoryEntries,inventoryCostDistribution,inventorySnapshotHTML} from './public/inventory-view.js';
import {withArchivedInventoryModels} from './ccu-prices.mjs';
const checked='2026-11-04T02:00:00.000Z',account='a'.repeat(64);
const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]};
const raw=(bay,id,title,pledge,items=[])=>({bay,id,title,pledge,items});
test('视图按方向属性和真实保险分组，已付单价分布不合并原始库存',()=>{
 const rows=[
  {id:'month',from:'a',to:'b',type:'WB',insurance:'120月',quantity:2,price:5},
  {id:'english',from:'a',to:'b',type:'WB',insurance:'120month',quantity:1,price:10,enabled:false},
  {id:'six',from:'a',to:'b',type:'WB',insurance:'6月',quantity:1,price:1},
  {id:'six-en',from:'a',to:'b',type:'WB',insurance:'6month',quantity:1,price:1},
  {id:'life',from:'a',to:'b',type:'WB',insurance:'LTI',quantity:1,price:5},
  {id:'unknown',from:'a',to:'b',type:'WB',insurance:null,quantity:1,price:null},
  {id:'ccu',from:'a',to:'b',type:'CCU',insurance:'120month',quantity:1,price:5}
 ];
 const original=structuredClone(rows);
 const groups=groupInventoryEntries(rows.map((row,index)=>({row,index})));
 assert.equal(groups.length,5);
 const months=groups.find(group=>group.type==='WB'&&group.insurance.key==='months-120');
 assert.equal(months.quantity,3);
 assert.deepEqual(Object.keys(months).filter(key=>/enabled|partial/i.test(key)),[]);
 assert.deepEqual(months.costs,[{price:5,quantity:2},{price:10,quantity:1}]);
 assert.equal(inventoryCostDistribution(months),'$5.00 × 2 · $10.00 × 1');
 assert.deepEqual(months.members.map(({index})=>index),[0,1]);
 assert.deepEqual(rows,original);
 assert.equal(inventoryInsurance('10 years').key,'months-120');
 assert.equal(inventoryInsurance(undefined).key,'unknown');
 assert.equal(inventoryInsurance('LTI').label,'LTI');
 const html=inventorySnapshotHTML({ships:[{id:'a',name:'A<script>'},{id:'b',name:'B'}]},{inventory:rows,fleet:[],buybackOther:[{id:'gear',title:'<Gear>',quantity:1,price:null}]},'2026-11-07');
 assert.match(html,/<!doctype html>/);
 assert.match(html,/\$5\.00 × 2 · \$10\.00 × 1/);
 assert.match(html,/A&lt;script&gt;/);
 assert.match(html,/&lt;Gear&gt;/);
 assert.doesNotMatch(html,/<script>|type="application\/json"|account_hash/);
  assert.doesNotMatch(html,/已启用|Enabled/);
});
const snapshot=(rows=[])=>({schema:1,source:'RSI My Hangar',bay:'all',bays:['hangar','buyback'],checked_at:checked,account_hash:account,complete:true,rows});
const state=()=>({rows:[{id:'u',from:'a',to:'b',price:7,enabled:false,cost_basis:'用户保存的实际累计成本'}],fleet:[{id:'s:0',ship:'a',price:0,cost_basis:'用户保存的实际累计成本'}],buybacks:[{id:'old'}],buybackFleet:[{id:'old:0'}],account});
const matched=()=>matchRSISnapshot(snapshot([raw('hangar','u','Upgrade - A to B Warbond Edition',10),raw('hangar','s','Standalone A',45,[{name:'A',kind:'Ship'}]),raw('buyback','bb','Upgrade - A to B Warbond Edition',5),raw('buyback','bb-s','Standalone A',40,[{name:'A',kind:'Ship'}])]),catalog);
class MemoryStorage{
 constructor(initial={}){this.values=new Map(Object.entries(initial));this.writes=[];this.fail=null;}
 getItem(k){return this.values.get(k)??null;}
 setItem(k,v){this.writes.push(k);if(this.fail===k){this.fail=null;throw Error('quota');}this.values.set(k,String(v));}
 removeItem(k){this.values.delete(k);}
}
test('两类资产完整匹配后一次构建，人工零成本与人工条目保留，回购不冒充已拥有',()=>{
 const old=state(),pending=matched(),next=mergeRSIInventoryState(old,pending);
 assert.equal(next.rows[0].price,7);assert.equal('enabled' in next.rows[0],false);assert.equal(next.fleet[0].price,0);
 assert.equal(next.buybacks[0].owned,false);assert.equal(next.buybacks[0].price,null);assert.equal(next.buybacks[0].reference_value,5);
 assert.equal(next.buybackFleet[0].owned,false);assert.equal(next.buybackFleet[0].price,null);assert.equal(next.buybackFleet[0].cost_basis,'');
 assert.equal(old.buybacks[0].id,'old');assert.equal(next.rows.length,1);assert.equal(next.fleet.length,1);
});
test('第二分类异常不能发布第一分类；空回购明确清空旧记录；切换账户不继承旧人工费用',()=>{
 const old=state(),before=structuredClone(old),pending=matched();
 assert.throws(()=>mergeRSIInventoryState(old,{...pending,bays:[pending.bays[0],{...pending.bays[1],fleet:null}]}));assert.deepEqual(old,before);
 assert.throws(()=>mergeRSIInventoryState(old,{...pending,bays:[pending.bays[0]]}));
 const empty=mergeRSIInventoryState(old,matchRSISnapshot(snapshot([raw('hangar','u','Upgrade - A to B Warbond Edition',10)]),catalog));assert.deepEqual(empty.buybacks,[]);assert.deepEqual(empty.buybackFleet,[]);
 const other=matched();other.account_hash='b'.repeat(64);for(const bay of other.bays)bay.account_hash=other.account_hash;
 const switched=mergeRSIInventoryState(old,other);assert.equal(switched.rows[0].price,10);assert.equal(switched.fleet[0].price,45);
});
test('统一保存只备份一次，四类资产和连接状态一起保存，保存失败恢复所有旧键',()=>{
 const old=state(),next=mergeRSIInventoryState(old,matched()),storage=new MemoryStorage({'dsa-inventory':'old upgrades','dsa-fleet':'old ships','dsa-rsi-connection':'old connection'}),session=new MemoryStorage();
 commitRSIInventoryState(storage,session,next,old,checked);assert.equal(storage.writes.filter(k=>k==='dsa-inventory-before-sync').length,1);assert.equal(JSON.parse(storage.getItem('dsa-inventory-before-sync')).buybackFleet[0].id,'old:0');assert.equal(session.getItem('dsa-inventory-active'),'1');
 assert.equal(JSON.parse(storage.getItem('dsa-rsi-connection')).account_hash,account);assert.equal(JSON.parse(storage.getItem('dsa-buyback-fleet'))[0].owned,false);
 const oldStorage=new Map(storage.values),oldSession=new Map(session.values);storage.fail='dsa-buybacks';assert.throws(()=>commitRSIInventoryState(storage,session,{...next,rows:[]},next,checked),/原库存已保留/);assert.deepEqual(storage.values,oldStorage);assert.deepEqual(session.values,oldSession);
 storage.fail='dsa-buyback-other';assert.throws(()=>commitRSIInventoryState(storage,session,{...next,rows:[],buybackOther:[{id:'other',title:'Other',price:0,reference_value:null}]},next,checked),/原库存已保留/);assert.deepEqual(storage.values,oldStorage);assert.deepEqual(session.values,oldSession);
 session.fail='dsa-inventory-active';assert.throws(()=>commitRSIInventoryState(storage,session,{...next,fleet:[]},next,checked),/原库存已保留/);assert.deepEqual(storage.values,oldStorage);assert.deepEqual(session.values,oldSession);
});
test('完整快照拒绝未知分类、重复条目和残缺身份，不静默丢弃数据',()=>{
 const one=raw('hangar','u','Upgrade - A to B Warbond Edition',10);
 assert.throws(()=>matchRSISnapshot(snapshot([{...one,bay:'unexpected'}]),catalog));
 assert.throws(()=>matchRSISnapshot(snapshot([one,one]),catalog),/重复/);
 assert.throws(()=>matchRSISnapshot(snapshot([{...one,title:null}]),catalog),/不完整/);
 assert.throws(()=>matchRSISnapshot({...snapshot(),bays:['hangar','buyback','hangar']},catalog));
});
function pageDOM(p){
 const itemDOM=item=>({querySelector:sel=>({textContent:sel==='.title'?item.name:item.kind})});
 const rowDOM=row=>({querySelector:sel=>({value:sel==='.js-pledge-id'?row.id:sel==='.js-pledge-name'?row.title:String(row.pledge??'')}),querySelectorAll:()=>row.items?.map(itemDOM)||[]});
 const link=href=>({matches:()=>false,closest:()=>null,getAttribute:()=>href});
 const cardDOM=card=>({
  querySelector:sel=>sel==='h1'?{textContent:card.title}:sel.startsWith('a.holosmallbtn')&&card.href?link(card.href):
   sel==='a.js-open-ship-upgrades'&&card.reference?{getAttribute:()=>card.reference}:null,
  querySelectorAll:()=>card.items?.map(itemDOM)||[]
 });
 return {
  body:{textContent:p.body||''},
  querySelector:sel=>sel==='.c-account-sidebar__profile-info-handle'?(p.handle?{textContent:p.handle}:null):
   sel==='.list-items'?(p.list===false?null:{children:(p.rows||[]).map(rowDOM)}):
   sel==='.pager'&&p.pager?{textContent:p.pager}:null,
  querySelectorAll:sel=>sel==='article.pledge'?(p.cards||[]).map(cardDOM):p.next?[link(p.next)]:[]
 };
}
async function runBookmark(pages,identity=()=>({data:{accountDashboard:{account:{nickname:'pilot'}}}}),options={}){
 const calls=[],messages=[],listeners=new Map(),opened=[],elements=[],timers=[];
 const nonce='a'.repeat(32),origin='http://127.0.0.1:8080';
 let focused=false;
 const receiver={postMessage:msg=>messages.push(structuredClone(msg)),focus(){focused=true;}};
 const receive=data=>listeners.get('message')?.({origin,source:receiver,data:{nonce,...data}});
 const context=vm.createContext({
  location:{origin:'https://robertsspaceindustries.com',pathname:'/account/pledges'},
  window:{opener:options.independent?null:receiver,addEventListener:(type,fn)=>listeners.set(type,fn),
   removeEventListener:type=>listeners.delete(type),open:(...args)=>{opened.push(args);return options.blocked?null:receiver;}},
  document:{getElementById:()=>null,createElement:tag=>{const el={tag,style:{},setAttribute(){},append(){}};elements.push(el);return el;},body:{append(){}}},
  crypto:webcrypto,TextEncoder,URL,AbortSignal,
  DOMParser:class{parseFromString(value){return pageDOM(JSON.parse(value));}},
  setTimeout:(fn,delay)=>{if(delay<1000)fn();else timers.push(fn);return timers.length;},
  clearTimeout:id=>{timers[id-1]=null;},
  alert(){},
  fetch:async (url,fetchOptions)=>{
   calls.push(url);
   if(!options.blocked)receive({channel:'DSA_RSI_BOOKMARK_READY'});
   if(url==='/graphql'){
    const data=identity(calls,fetchOptions);
    if(data instanceof Error)throw data;
    return {ok:true,url:'https://robertsspaceindustries.com/graphql',json:async()=>data};
   }
   const page=pages(url,calls);
   if(page instanceof Error)throw page;
   return {ok:true,url:page.url||'https://robertsspaceindustries.com'+url,text:async()=>JSON.stringify(page)};
  }
 });
 const code=decodeURIComponent(new URL(createRSIBookmark(origin,nonce)).href.slice('javascript:'.length));
 await vm.runInContext('('+code.slice('void('.length,-1)+')',context);
 return {calls,messages,opened,elements,receive,expire:()=>timers.forEach(fn=>fn?.()),focused:()=>focused};
}
test('只读书签机库与回购全部完成后才回传，并接受有账号与明确文案的空回购',async()=>{
 const r=await runBookmark(url=>url.includes('buy-back')?{handle:'pilot',body:'You have no pledges available for buy back.',list:false}:{handle:'pilot',rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:10}]});
 assert.equal(r.calls.filter(x=>x!=='/graphql').length,4);assert.equal(r.calls.filter(x=>x==='/graphql').length,4);const result=r.messages.find(x=>x.snapshot)?.snapshot;assert.equal(result?.bay,'all');assert.deepEqual(result.bays,['hangar','buyback']);assert.equal(result.rows.length,1);assert.equal(result.rows[0].bay,'hangar');
});
test('只读扫描第二分类失败、账号切换、空白列表或跨站重定向均不回传残缺库存',async()=>{
 for(const bad of [{handle:'other',body:'Your buy back list is empty',list:false},{handle:'pilot',rows:[]},{handle:'pilot',url:'https://evil.example/account/buy-back-pledges',rows:[]}]){
  const r=await runBookmark(url=>url.includes('buy-back')?bad:{handle:'pilot',rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:10}]});assert(!r.messages.some(x=>x.snapshot));assert(r.messages.some(x=>x.error));
 }
 const repeated=await runBookmark(url=>url.includes('buy-back')?new Error('second bay unavailable'):{handle:'pilot',rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:10}]});assert(!repeated.messages.some(x=>x.snapshot));
});
test('第二类扫描结束再复核第一类，金额变化时不发布旧数据',async()=>{
 let firstReads=0;const r=await runBookmark(url=>url.includes('buy-back')?{handle:'pilot',body:'Your buy back list is empty',list:false}:{handle:'pilot',rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:++firstReads===1?10:20}]});assert(!r.messages.some(x=>x.snapshot));assert(r.messages.some(x=>/内容发生变化/.test(x.error||'')));
});

test('单条与合并库存数量只读，校正旧 RSI 数量并保留导入数量',()=>{
 const original=Object.fromEntries(['document','window','localStorage','sessionStorage'].map(k=>[k,globalThis[k]])),nodes=new Map(),events=[];let visibleFields=[];
 const node=selector=>{if(!nodes.has(selector)){const section={hidden:false,insertAdjacentHTML(){}};nodes.set(selector,{innerHTML:'',checked:true,value:'',dataset:{},insertAdjacentHTML(){},closest:()=>section});}return nodes.get(selector);};
 const initial=[{id:'expensive',from:'a',to:'b',price:20,quantity:1,type:'WB',insurance:'120月',enabled:false},{id:'cheap',from:'a',to:'b',price:5,quantity:2,type:'WB',insurance:'120month',source:'用户库存导入'},{id:'six',from:'a',to:'b',price:8,quantity:4,type:'WB',insurance:'6月',source:'RSI My Hangar',verification:'rsi_hangar',status_checked_at:checked}];
 const storage=new MemoryStorage({'dsa-rsi-connection':JSON.stringify({complete:true,account_hash:account}),'dsa-inventory':JSON.stringify(initial),'dsa-fleet':'[]','dsa-buybacks':'[]','dsa-buyback-fleet':'[]'});let changes=0;
 try{
  globalThis.document={head:{append(){}},createElement:()=>({}),querySelector:node,querySelectorAll:()=>visibleFields};globalThis.window={dispatchEvent:event=>events.push(event.type)};globalThis.localStorage=storage;globalThis.sessionStorage=new MemoryStorage({'dsa-inventory-active':'1'});
  const inventory=installInventory(catalog,()=>changes++);let html=node('#inventory-list').innerHTML;
  assert.doesNotMatch(html,/<input|data-(?:cost|quantity)=|type="number"|移除/);
  assert.match(html,/<td class="inventory-cost-readonly" data-label="成本"><span class="inventory-cost-part">\$5\.00 × 2<\/span> · <span class="inventory-cost-part">\$20\.00 × 1<\/span><\/td>/);
  assert.match(html,/<td class="inventory-saving" data-label="节省"><span class="inventory-cost-part">\$45\.00 × 2<\/span> · <span class="inventory-cost-part">\$30\.00 × 1<\/span><\/td>/);
  assert.match(html,/<td class="inventory-quantity" data-label="数量"><b>3<\/b><\/td>/);
  assert.match(html,/<td class="inventory-quantity" data-label="数量"><b>1<\/b><\/td>/);
  assert.deepEqual(inventory.getFleetInput().inventory.map(row=>row.price),[20,5,8]);
  assert.deepEqual(inventory.getFleetInput().inventory.map(row=>row.id),initial.map(row=>row.id));
  assert(inventory.getFleetInput().inventory.every(row=>!('enabled' in row)));
  assert.equal(changes,0);assert.equal(events.filter(x=>x==='dsa-inventory-changed').length,0);
  node('#inventory-category').onchange({target:{value:'ship'}});assert.equal(node('#inventory-list').hidden,true);assert.equal(node('#inventory-buybacks').closest().hidden,true);assert.equal(node('#inventory-fleet').innerHTML,'');
 }finally{for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});

test('机库两个块各自的录入表单走导入校验：整船写成机库导出形状的船，升级包写成已持有的券；对不上的不写入',()=>{
 const original=Object.fromEntries(['document','window','localStorage','sessionStorage','setTimeout','clearTimeout','FormData'].map(k=>[k,globalThis[k]])),nodes=new Map(),events=[],notice={textContent:'',classList:{remove(){},add(){}}},section={hidden:false,insertAdjacentHTML(){}},statusLine={textContent:''};let resets=0;
 const node=selector=>{if(!nodes.has(selector)){nodes.set(selector,{innerHTML:'',textContent:'',hidden:false,checked:true,value:'',dataset:{},insertAdjacentHTML(){},closest:()=>section});}return nodes.get(selector);};
 const storage=new MemoryStorage({'dsa-inventory':'[]','dsa-fleet':'[]','dsa-buybacks':'[]','dsa-buyback-fleet':'[]'});
 try{
  globalThis.document={head:{append(){}},createElement:()=>({classList:{remove(){},add(){}},setAttribute(){}}),getElementById:()=>notice,querySelector:s=>s==='.ccu-workbench'?null:node(s),querySelectorAll:()=>[]};
  globalThis.window={dispatchEvent:event=>events.push(event.type)};globalThis.localStorage=storage;globalThis.sessionStorage=new MemoryStorage();globalThis.setTimeout=()=>1;globalThis.clearTimeout=()=>{};globalThis.FormData=class{constructor(form){return new Map([...form]);}};
  const inventory=installInventory(catalog,()=>{});
  const submit=data=>{const form={reset(){resets++;},querySelector:()=>statusLine,[Symbol.iterator]:function*(){yield* Object.entries(data);}};node('#inventory-add').onsubmit({preventDefault(){},target:form});};
  submit({name:'b',price:'120',quantity:'2',insurance:'120'});
  const fleet=inventory.getFleetInput().fleet;
  assert.equal(fleet.length,1);assert.equal(fleet[0].ship,'b');assert.equal(fleet[0].name,'B');assert.equal(fleet[0].type,'ship');
  assert.equal(fleet[0].price,120);assert.equal(fleet[0].quantity,2);assert.equal(fleet[0].insurance,'120');assert.equal(fleet[0].source,'用户机库导出');
  assert.equal(JSON.parse(storage.getItem('dsa-fleet')).length,1);assert.equal(resets,1);assert.equal(statusLine.textContent,'已加入机库');
  assert.equal(events.filter(x=>x==='dsa-inventory-changed').length,1);
  submit({name:'no such ship',price:'1',quantity:'1'});
  assert.equal(inventory.getFleetInput().fleet.length,1);assert.equal(resets,1);assert.equal(statusLine.textContent,'船体无法唯一匹配');
  submit({name:'a',price:'1',quantity:'1'});
  assert.equal(inventory.getFleetInput().fleet.length,2);assert.equal(inventory.getFleetInput().fleet[1].insurance,null);
  // the same form shape in 机库升级包 files one owned upgrade; a direction that does not climb is refused
  const addUpgrade=data=>{const target={reset(){resets++;},querySelector:()=>statusLine,[Symbol.iterator]:function*(){yield* Object.entries(data);}};node('#inventory-add-upgrade').onsubmit({preventDefault(){},target});};
  addUpgrade({from:'a',to:'b',type:'WB',price:'7',quantity:'2'});
  assert.deepEqual(inventory.getFleetInput().inventory.map(row=>[row.from,row.to,row.price,row.quantity,row.type,row.owned]),[['a','b',7,2,'WB',true]]);
  assert.equal(JSON.parse(storage.getItem('dsa-inventory')).length,1);assert.equal(resets,3);assert.equal(statusLine.textContent,'已加入机库');
  addUpgrade({from:'no such ship',to:'a',type:'CCU',price:'1',quantity:'1'});
  assert.equal(inventory.getFleetInput().inventory.length,1);assert.equal(resets,3);assert.equal(statusLine.textContent,'起点 / 终点无法唯一匹配，或不是递增升级');
 }finally{for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});

test('机库紧凑显示同步成本和已知节省，折叠回购保留零元与未知金额',async t=>{
 const nodes=new Map(),events=[];let fields=[];
 const node=selector=>{
  if(!nodes.has(selector))nodes.set(selector,{
   innerHTML:'',value:'',open:false,
   insertAdjacentHTML(_where,value){this.innerHTML=value;},
   closest:()=>node('#inventory-buyback-section'),
   click:()=>events.push({type:selector}),
  });
  return nodes.get(selector);
 };
 const storage=new MemoryStorage(),session=new MemoryStorage();
 const mocks={document:{head:{append(){}},createElement:()=>({}),querySelector:node,querySelectorAll:()=>fields},window:{dispatchEvent:event=>events.push(event)},localStorage:storage,sessionStorage:session};
 for(const [key,value] of Object.entries(mocks)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
 }
 const ship=(bay,id,name,pledge)=>raw(bay,id,'Standalone '+name,pledge,[{name,kind:'Ship'}]);
 const bundle=raw('hangar','bundle','Package - Duo',80,[{name:'A',kind:'Ship'},{name:'B',kind:'Ship'}]);
 const holdings=[ship('hangar','gift','A',0),ship('hangar','unsure','B',null),bundle,
  raw('hangar','upgrade','Upgrade - A to B Warbond Edition',null),ship('buyback','unknown-bb','A',null),ship('buyback','zero-bb','B',0)];
 const quote={amount:7.5,currency:'EUR',tax_basis:'tax_included',source_kind:'rsi_buyback_detail',source_url:'https://robertsspaceindustries.com/pledge/buyback/3',checked_at:checked};
 const other=[{id:'other-1',title:'Paint & Paint',price:null,reference_value:6},{id:'other-2',title:'Model <Display>',price:0,reference_value:null},{id:'other-3',title:'Gear',price:null,reference_value:null,buyback_quote:quote}];
 const snapshotWithOther=()=>{
  const result=matchRSISnapshot(snapshot(holdings),catalog);
  result.bays.find(bay=>bay.bay==='buyback').unclassifiedBuybackRows=other;
  return result;
 };
 const inventory=installInventory(catalog,()=>{});
 assert.match(node('#inventory-buybacks').innerHTML,/尚未同步回购记录/);
 inventory.replaceFromRSI(matchRSISnapshot(snapshot([]),catalog));
 assert.match(node('#inventory-buybacks').innerHTML,/已同步，回购清单为空/);
 inventory.replaceFromRSI(snapshotWithOther());
 const cards=()=>node('#inventory-fleet').innerHTML;
 assert.match(cards(),/inventory-cost-readonly/);
 assert.match(cards(),/\$0\.00 × 1<\/span> · <span class="inventory-cost-part">未记录 × 1/);
 assert.doesNotMatch(cards(),/data-fleet-cost|data-fleet-cost-save/);
 assert.doesNotMatch(node('#wb').innerHTML,/inventory-save-all|备份库存 JSON/);
 assert.match(node('#wb').innerHTML,/导出库存快照/);
 assert.doesNotMatch(cards(),/\$80\.00|待补|待核/);
 assert.deepEqual(inventory.getFleetInput().fleet.map(row=>row.price),[0,null,null,null]);
 assert.equal(inventory.getFleetInput().fleet[2].reference_value,80);
 assert.match(node('#wb').innerHTML,/<details class="hangar-bar" id="inventory-buyback-section"><summary>回购记录 <small id="inventory-buyback-count"><\/small><\/summary>/);
 assert.match(node('#wb').innerHTML,/<section class="hangar-block" id="inventory-upgrade-block">/);
 assert.match(node('#inventory-buybacks').innerHTML,/<td>A<\/td><td>船体<\/td><td>1<\/td><td><\/td><td><\/td>/);
 assert.match(node('#inventory-buybacks').innerHTML,/<td>B<\/td><td>船体<\/td><td>1<\/td><td>\$0\.00 · 页面参考<\/td><td><\/td>/);
 assert.match(node('#inventory-buybacks').innerHTML,/<td>Paint &amp; Paint<\/td><td>商品<\/td><td>1<\/td><td>\$6\.00 · 页面参考<\/td><td><\/td>/);
 assert.match(node('#inventory-buybacks').innerHTML,/<td>Model &lt;Display&gt;<\/td><td>商品<\/td><td>1<\/td><td>\$0\.00 · 页面参考<\/td><td><\/td>/);
 assert.match(node('#inventory-buybacks').innerHTML,/<td>Gear<\/td><td>商品<\/td><td>1<\/td><td title="含税">EUR\s7\.50<\/td><td><\/td>/);
 assert.doesNotMatch(node('#inventory-buybacks').innerHTML,/待核|待补/);
 assert.match(node('#inventory-list').innerHTML,/class="inventory-saving" data-label="节省">—<\/td>/);
 assert.match(node('#inventory-summary').innerHTML,/已付合计 <b><\/b>/);
 assert.equal(node('#inventory-buyback-count').textContent,'5 条');
 const download={click:t.mock.fn()};
 let releaseDownload;
 t.mock.method(document,'createElement',tag=>{assert.equal(tag,'a');return download;},{times:1});
 t.mock.method(globalThis,'setTimeout',callback=>{releaseDownload=callback;},{times:1});
 node('#inventory-export').onclick();
 try{
  assert.equal(download.click.mock.callCount(),1);
  assert.equal(download.download,'DSA-库存快照.html');
  const report=await (await fetch(download.href)).text();
  assert.match(report,/<title>DSA 库存快照<\/title>/);
  assert.match(report,/Paint &amp; Paint/);
  assert.match(report,/EUR\s7\.50/);
 }finally{releaseDownload();}
 assert.deepEqual(inventory.getFleetInput().buybacks,[]);
 assert.deepEqual(JSON.parse(storage.getItem('dsa-buyback-other')),other);
 node('#inventory-category').onchange({target:{value:'buyback'}});
 assert.equal(node('#inventory-buyback-section').open,true);
 node('#inventory-category').onchange({target:{value:'all'}});
 assert.notEqual(inventory.getFleetInput().fleet[1].cost_basis,'用户保存的实际累计成本');
 holdings[1]=ship('hangar','unsure','B',60);
 const legacy=matchRSISnapshot(snapshot(holdings),catalog);
 delete legacy.bays.find(bay=>bay.bay==='buyback').unclassifiedBuybackRows;
 inventory.replaceFromRSI(legacy);
 assert.equal(inventory.getFleetInput().fleet[1].price,60);
 assert.deepEqual(JSON.parse(storage.getItem('dsa-buyback-other')),other);
 node('#inventory-fleet').onclick({target:{closest:selector=>selector==='[data-base]'?{dataset:{base:'1'}}:null}});
 assert.equal(events.find(event=>event.type==='dsa-select-start').detail.price,60);
 // 用作起始船 opens the chain planner; the workbench module is loaded on demand (the sync extension ships without it).
 await new Promise(resolve=>setTimeout(resolve,30));
 assert(events.some(event=>event.type==='[data-tab="planner"]'));
 const reopened=installInventory(catalog,()=>{});
 node('#inventory-search').oninput({target:{value:'Model'}});
 assert.match(node('#inventory-buybacks').innerHTML,/Model &lt;Display&gt;/);
 assert.doesNotMatch(node('#inventory-buybacks').innerHTML,/Paint &amp; Paint/);
 assert.deepEqual(reopened.getFleetInput().buybacks,[]);
});

test('回购快照区分 RSI 报价与目录差额，估算只用于精确匹配的正价差升级包',()=>{
 const direction={from:'a',to:'b',quantity:1,price:null};
 const rows=[
  direction,
  {...direction,buyback_quote:{amount:7.5,currency:'EUR'}},
  {...direction,reference_value:0},
  {...direction,from:'b',to:'a'},
  {...direction,to:'unmatched'}
 ];
 const html=inventorySnapshotHTML(catalog,{buybacks:rows,buybackFleet:[{ship:'a',quantity:1,price:null}]});
 assert.match(html,/<th>RSI 页面报价<\/th><th>目录差额估算 \/ USD<\/th>/);
 assert.match(html,/<td>A → B<\/td><td>1<\/td><td><\/td><td>\$50\.00<\/td>/);
 assert.match(html,/<td>A → B<\/td><td>1<\/td><td>EUR\s7\.50<\/td><td><\/td>/);
 assert.match(html,/<td>A → B<\/td><td>1<\/td><td>\$0\.00 · 页面参考<\/td><td><\/td>/);
 assert.match(html,/<td>B → A<\/td><td>1<\/td><td><\/td><td><\/td>/);
 assert.match(html,/<td>A → unmatched<\/td><td>1<\/td><td><\/td><td><\/td>/);
 assert.match(html,/<td>A<\/td><td>1<\/td><td><\/td><td><\/td>/);
 assert.equal(direction.price,null);
});

test('页面金额缺失或非数字时保留未知，不能变成零成本',async()=>{
 const r=await runBookmark(url=>url.includes('buy-back')?{handle:'pilot',body:'Your buy back list is empty',list:false}:{handle:'pilot',rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:'USD unavailable'}]});const result=r.messages.find(x=>x.snapshot)?.snapshot;assert.equal(result.rows[0].pledge,null);
});
test('新版RSI无旧侧栏时通过账户查询同步，查询仅含昵称且不传账户原文',async()=>{
 const r=await runBookmark(url=>url.includes('buy-back')?{body:'Your buy back list is empty',list:false}:{rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]},(calls,options)=>{
  const body=JSON.parse(options.body);assert.equal(options.method,'POST');assert.equal(options.credentials,'same-origin');assert.equal(body.query,'query DSAAccountIdentity { accountDashboard { account { nickname } } }');
  return {data:{accountDashboard:{account:{nickname:'pilot'}}}};
 });
 const result=r.messages.find(x=>x.snapshot)?.snapshot;
 assert.equal(result.bookmark_version,RSI_BOOKMARK_VERSION);assert.equal(result.rows.length,1);assert(!JSON.stringify(result).includes('pilot'));
});

test('独立机库标签打开接收页，只有收到对应保存回执后才显示成功',async()=>{
 const pages=url=>url.includes('buy-back')?{body:'Your buy back list is empty',list:false}:{rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]};
 const run=await runBookmark(pages,undefined,{independent:true});
 assert.equal(run.opened[0][0],'http://127.0.0.1:8080/ccu#rsi-sync='+'a'.repeat(32));
 const result=run.messages.find(message=>message.snapshot);
 assert(result);
 const status=run.elements.find(element=>element.tag==='p');
 assert.match(status.textContent,/等待.*确认保存/);
 run.receive({channel:'DSA_RSI_BOOKMARK_ACK',scanId:'wrong',ok:true});
 assert.equal(run.focused(),false);
 run.receive({channel:'DSA_RSI_BOOKMARK_ACK',scanId:result.scanId,ok:true,message:'已保存'});
 assert.equal(status.textContent,'已保存');
 assert.equal(run.focused(),true);
 run.expire();
 assert.equal(status.textContent,'已保存');
 assert(!run.elements.some(element=>['button','a'].includes(element.tag)));
});

test('弹窗被阻止或接收页未回执时提示重新连接，不生成扫描下载按钮',async()=>{
 const pages=url=>url.includes('buy-back')?{body:'Your buy back list is empty',list:false}:{rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]};
 for(const options of [{independent:true,blocked:true},{independent:true}]){
  const run=await runBookmark(pages,undefined,options);
  assert.equal(run.calls.length,8);
  run.expire();
  assert.match(run.elements.find(element=>element.tag==='p').textContent,/未确认保存/);
  assert.match(run.elements.find(element=>element.tag==='p').textContent,/同一浏览器.*重新连接并同步/);
  assert(!run.elements.some(element=>['button','a'].includes(element.tag)));
  assert.equal(run.focused(),false);
 }
});

test('回购卡片可与机库一起同步，共享升级引用不会丢失多条记录',async()=>{
 const pages=url=>{
  if(!url.includes('buy-back'))return {rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]};
  const upgrade={title:'Upgrade - A to B Warbond Edition',reference:'4242'};
  if(url.includes('page=2'))return {list:false,pager:'1 [2]',cards:[upgrade,{title:'Anniversary Package',href:'/pledge/buyback/19'}]};
  return {list:false,next:'?page=2',pager:'[1] 2',cards:[upgrade,{title:'Standalone Ships - A',href:'/pledge/buyback/18'}]};
 };
 const run=await runBookmark(pages);
 const result=run.messages.find(message=>message.snapshot)?.snapshot;
 const rows=result.rows.filter(row=>row.bay==='buyback');
 assert.equal(rows.length,4);
 assert.equal(new Set(rows.map(row=>row.id)).size,4);
 assert(rows.every(row=>row.pledge===null));
 const pending=matchRSISnapshot(result,catalog);
 assert.equal(pending.bays.find(bay=>bay.bay==='hangar').accepted.length,1);
 assert.equal(pending.bays.find(bay=>bay.bay==='buyback').accepted.length,2);
 assert.equal(pending.bays.find(bay=>bay.bay==='buyback').fleet[0].ship,'a');
 assert.deepEqual(pending.unclassifiedBuybacks,['Anniversary Package']);
});

test('回购分页回到第一页或内容重复时保留原库存',async()=>{
 for(const wrongPage of [true,false]){
  const run=await runBookmark(url=>{
   if(!url.includes('buy-back'))return {rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]};
   return {
    list:false, next:'?page=3', pager:'[1] 2 3',
    url:wrongPage&&url.includes('page=2')?'https://robertsspaceindustries.com/account/buy-back-pledges?page=1':undefined,
    cards:[{title:'Upgrade - A to B',reference:'4242'}]
   };
  });
  assert(!run.messages.some(message=>message.snapshot));
  assert.match(run.messages.find(message=>message.error)?.error,/分页/);
 }
});

const localSnapshot=snapshot([raw('hangar','u','Upgrade - A to B',10),raw('buyback','b','Upgrade - A to B',12)]);
async function withExtensionReceiver(check,origin='http://127.0.0.1:8080',path='/ccu'){
 const keys=['document','window','location','setTimeout','clearTimeout'];
 const previous=Object.fromEntries(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));
 const nodes=new Map(),listeners=new Map(),timers=new Map(),sent=[],commits=[],events=[];
 let html='',timerId=0;
 const node=selector=>{
  if(!nodes.has(selector))nodes.set(selector,{
   insertAdjacentHTML(position,markup){html=markup;},
   replaceChildren(){this.innerHTML='';},
   click(){events.push(selector);}
  });
  return nodes.get(selector);
 };
 try{
  globalThis.document={querySelector:node};
  globalThis.location=new URL(origin+path+'?tab=wb&from=a&to=b');
  if(globalThis.location.protocol==='chrome-extension:')Object.defineProperty(globalThis.location,'origin',{value:origin});
  globalThis.window={
   addEventListener:(type,listener)=>listeners.set(type,listener),
   removeEventListener:(type,listener)=>{if(listeners.get(type)===listener)listeners.delete(type);},
   postMessage:(message,target)=>sent.push({message,target}),
   dispatchEvent:event=>events.push(event.type)
  };
  globalThis.setTimeout=(callback,delay)=>{timers.set(++timerId,{callback,delay});return timerId;};
  globalThis.clearTimeout=id=>timers.delete(id);
  installRSISync(catalog,{replaceFromRSI:data=>commits.push(data)});
  await new Promise(resolve=>queueMicrotask(resolve));
  const receive=(type,requestId,fields={},overrides={})=>listeners.get('message')?.({
   source:window,origin,data:{channel:'DSA_RSI_EXTENSION_V2',type,requestId,supportsToolbarSync:true,...fields},...overrides
  });
  const runNextTimer=()=>{
   const [id,{callback,delay}]=timers.entries().next().value;
   timers.delete(id);
   callback();
   return delay;
  };
  await check({node,html,sent,commits,events,receive,runNextTimer});
 }finally{
  listeners.get('pagehide')?.({persisted:false});
  for(const key of keys)if(previous[key])Object.defineProperty(globalThis,key,previous[key]);else delete globalThis[key];
 }
}

test('首次点击即可尝试同步，机库和回购一次提交',async()=>{
 await withExtensionReceiver(({node,html,sent,receive,commits,events})=>{
  assert.match(html,/href="\/rsi-bridge\.zip"/);
  assert.deepEqual(sent.map(entry=>entry.message.type),['HELLO']);
  assert.equal(sent[0].target,'http://127.0.0.1:8080');
  const hello=sent[0].message.requestId;
  assert.match(hello,/^[a-f0-9]{32}$/);
  receive('READY',hello,{}, {origin:'https://example.test'});
  node('#rsi-sync-start').onclick({isTrusted:false});
  assert.deepEqual(sent.map(entry=>entry.message.type),['HELLO']);
  node('#rsi-sync-start').onclick();
  assert.match(node('#rsi-sync-status').textContent,/正在连接 RSI 同步扩展/);
  assert.deepEqual(sent.map(entry=>entry.message.type),['HELLO','HELLO','SYNC']);
  const job=sent.at(-1).message.requestId;
  assert.notEqual(job,hello);
  receive('READY',hello);
  assert.equal(sent.at(-1).message.requestId,job);
  receive('PROGRESS',job,{message:'正在读取机库'});
  assert.equal(node('#rsi-sync-status').textContent,'正在读取机库');
  receive('RESULT','0'.repeat(32),{snapshot:localSnapshot});
  receive('RESULT',job,{snapshot:localSnapshot},{source:{}});
  assert.equal(commits.length,0);
  receive('RESULT',job,{snapshot:localSnapshot});
  receive('RESULT',job,{snapshot:localSnapshot});
  assert.equal(commits.length,1);
  assert.deepEqual(commits[0].bays.map(bay=>bay.bay),['hangar','buyback']);
  assert.match(node('#rsi-sync-status').textContent,/自动同步完成/);
  assert.equal(node('#rsi-sync-start').disabled,false);
  assert(events.includes('dsa-hangar-synced'));
 });
});

test('扩展取消、失败或缺少回购的快照保留旧库存',async()=>{
 await withExtensionReceiver(({node,sent,receive,commits})=>{
  receive('READY',sent[0].message.requestId);
  node('#rsi-sync-start').onclick();
  const first=sent.at(-1).message.requestId;
  node('#rsi-sync-cancel').onclick();
  assert.deepEqual(sent.at(-1).message,{channel:'DSA_RSI_EXTENSION_V2_REQUEST',type:'CANCEL',requestId:first});
  receive('RESULT',first,{snapshot:localSnapshot});
  assert.equal(commits.length,0);
  node('#rsi-sync-start').onclick();
  receive('RESULT',sent.at(-1).message.requestId,{error:'未找到已打开的 RSI 机库'});
  assert.match(node('#rsi-sync-status').textContent,/未找到已打开的 RSI 机库/);
  node('#rsi-sync-start').onclick();
  receive('RESULT',sent.at(-1).message.requestId,{snapshot:{...localSnapshot,bays:['hangar']}});
  assert.equal(commits.length,0);
  assert.match(node('#rsi-sync-status').textContent,/机库与回购|不完整/);
 });
});

test('旧扩展的连接提示不延长机库应答期限，超时后可重试',async()=>{
 await withExtensionReceiver(({node,sent,receive,commits,runNextTimer})=>{
  receive('READY',sent[0].message.requestId);
  node('#rsi-sync-start').onclick();
  const id=sent.at(-1).message.requestId;
  receive('PROGRESS',id,{message:'正在连接 RSI 机库…'});
  assert.equal(runNextTimer(),10000);
  assert.equal(sent.at(-1).message.type,'CANCEL');
  assert.equal(sent.at(-1).message.requestId,id);
  assert.match(node('#rsi-sync-status').textContent,/连接 RSI 机库超时.*刷新.*原库存已保留/);
  assert.equal(node('#rsi-sync-start').disabled,false);
  receive('RESULT',id,{snapshot:localSnapshot});
  assert.equal(commits.length,0);
 });
});

test('旧扩展握手后提示更新，受支持的扩展应答后才启动',async()=>{
 await withExtensionReceiver(({node,sent,receive,commits})=>{
  const hello=sent[0].message.requestId;
  receive('READY',hello,{version:'2.3.6',supportsToolbarSync:undefined});
  assert.match(node('#rsi-sync-brief').textContent,/请更新 RSI 同步扩展至 2\.3\.7/);
  node('#rsi-sync-start').onclick();
  assert.equal(node('#rsi-sync-box').open,true);
  assert.deepEqual(sent.map(entry=>entry.message.type),['HELLO']);
  receive('READY',hello);
  receive('READY',hello,{supportsToolbarSync:undefined});
  node('#rsi-sync-start').onclick();
  assert.equal(sent.at(-1).message.type,'SYNC');
  assert.equal(commits.length,0);
 });
});

test('未检测到扩展时引导安装，公网只打开扩展工作区',async()=>{
 await withExtensionReceiver(({node,sent,runNextTimer})=>{
  for(let attempt=0;attempt<4;attempt++)runNextTimer();
  assert.match(node('#rsi-sync-status').textContent,/未检测到 RSI 同步扩展/);
  assert(sent.every(entry=>entry.message.type==='HELLO'));
  node('#rsi-sync-start').onclick();
  const job=sent.at(-1).message.requestId;
  assert.equal(sent.at(-1).message.type,'SYNC');
  assert.match(node('#rsi-sync-status').textContent,/正在连接 RSI 同步扩展/);
  runNextTimer();
  assert.equal(sent.at(-1).message.type,'CANCEL');
  assert.equal(sent.at(-1).message.requestId,job);
  assert.match(node('#rsi-sync-status').textContent,/已启用且无报错/);
  assert.equal(node('#rsi-sync-start').disabled,false);
 });
 await withExtensionReceiver(({node,html,sent,receive,commits,events})=>{
  assert.match(html,/id="rsi-sync-start">打开 RSI 库存同步/);
  assert.match(html,/href="\/rsi-bridge\.zip"/);
  assert.doesNotMatch(html,/127\.0\.0\.1|rsi-sync-open-local/);
  assert(events.includes('[data-tab="wb"]'));
  receive('READY',sent[0].message.requestId);
  node('#rsi-sync-start').onclick();
  const job=sent.at(-1).message.requestId;
  assert.equal(sent.at(-1).target,'http://39.96.114.134:8089');
  assert.equal(sent.at(-1).message.type,'OPEN');
  receive('RESULT',job,{snapshot:localSnapshot});
  assert.equal(commits.length,0);
  receive('OPENED',job);
  assert.match(node('#rsi-sync-status').textContent,/已打开 RSI 库存工作区/);
 },'http://39.96.114.134:8089');
 await withExtensionReceiver(({html,sent})=>{
  assert.doesNotMatch(html,/rsi-sync-start|127\.0\.0\.1/);
  assert.deepEqual(sent,[]);
 },'http://39.96.114.134:8090');
});

test('扩展工作区直接接收 RSI 快照并提交库存',async()=>{
 await withExtensionReceiver(({node,sent,receive,commits})=>{
  receive('READY',sent[0].message.requestId);
  node('#rsi-sync-start').onclick();
  const job=sent.at(-1);
  assert.equal(job.target,'chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa');
  assert.equal(job.message.type,'SYNC');
  receive('RESULT',job.message.requestId,{snapshot:localSnapshot});
  assert.equal(commits.length,1);
 },'chrome-extension://aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','/inventory.html');
});

test('账户接口未登录、异常或扫描末尾切换账号均保留原库存',async()=>{
 const pages=url=>url.includes('buy-back')?{body:'Your buy back list is empty',list:false}:{rows:[{id:'u',title:'Upgrade - A to B',pledge:10}]};
 for(const data of [{data:{accountDashboard:{account:null}}},{errors:[{message:'not signed in'}]},new Error('network')]){
  const r=await runBookmark(pages,()=>data);assert(!r.messages.some(x=>x.snapshot));assert(r.messages.some(x=>x.error));
 }
 let reads=0;const changed=await runBookmark(pages,()=>({data:{accountDashboard:{account:{nickname:++reads===4?'other':'pilot'}}}}));
 assert.equal(reads,4);assert(!changed.messages.some(x=>x.snapshot));assert(changed.messages.some(x=>/账号变化/.test(x.error||'')));
});


test('有缺失子项的礼包保留待核对记录，同批其它资产仍然更新',()=>{
 for(const bay of ['hangar','buyback']){
  const old={rows:[],fleet:bay==='hangar'?[{id:'known:0',ship:'a',price:45}]:[],buybacks:[],buybackFleet:bay==='buyback'?[{id:'known:0',ship:'a',price:null}]:[],account};
  const before=structuredClone(old);
  for(const items of [[],[{name:'A paint',kind:'Paint'}]]){
   const pending=matchRSISnapshot(snapshot([raw(bay,'known','Package - Anniversary Edition',45,items)]),catalog);
   assert.equal(pending.issues.length,0);
   const next=mergeRSIInventoryState(old,pending);
   if(bay==='hangar'){
    assert.deepEqual(next.fleet,[{...old.fleet[0],needs_review:true}]);
    assert.match(next.hangarOther[0].reason,/船体待核对/);
   }else{
    assert.deepEqual(next.buybackFleet,[]);
    assert.equal(next.buybackOther[0].id,'known');
   }
   assert.deepEqual(old,before);
  }
 }
});

test('正常空回购、礼包真正移出、同礼包升级换船及换账号不被内容防护拦截',()=>{
 const old={rows:[],fleet:[{id:'known:0',ship:'a',price:45}],buybacks:[],buybackFleet:[{id:'old-bb:0',ship:'a',price:null}],account};
 const removed=mergeRSIInventoryState(old,matchRSISnapshot(snapshot([raw('hangar','paint','Paints - A',5,[{name:'A',kind:'Paint'}])]),catalog));
 assert.deepEqual(removed.fleet,[]);assert.deepEqual(removed.buybackFleet,[]);
 const upgraded=mergeRSIInventoryState(old,matchRSISnapshot(snapshot([raw('hangar','known','Standalone Ships - A',75,[{name:'B',kind:'Ship'}])]),catalog));
 assert.equal(upgraded.fleet.length,1);assert.equal(upgraded.fleet[0].ship,'b');
 const switched=matchRSISnapshot({...snapshot([raw('hangar','known','Unknown Package',5,[])]),account_hash:'b'.repeat(64)},catalog);
 assert.doesNotThrow(()=>mergeRSIInventoryState(old,switched));
});

test('完整扫描保存已识别升级、其它物品和未匹配原名，并保护缺失的旧船体',async()=>{
 const result=await runBookmark(url=>url.includes('buy-back')?{body:'Your buy back list is empty',list:false}:{rows:[
  {id:'ship',title:'Standalone Ships - A',pledge:45,items:[]},
  {id:'emerald',title:'Upgrade - B to Constellation Mk IV Phoenix Emerald - Warbond',pledge:15,items:[]},
  {id:'unknown',title:'Upgrade - A to Unlisted Ship Standard Edition',pledge:5,items:[]},
  {id:'kit',title:'F7 Hornet Mk II Heartseeker Upgrade Kit',pledge:20,items:[{name:'Heartseeker Kit',kind:'Weapon Kit'}]}
 ]});
 const scanned=result.messages.find(message=>message.snapshot)?.snapshot;assert.equal(scanned.complete,true);
 const old={rows:[],fleet:[{id:'ship:0',ship:'a',price:45}],buybacks:[],buybackFleet:[],account:scanned.account_hash};
 const before=structuredClone(old);
 const pending=matchRSISnapshot(scanned,withArchivedInventoryModels(catalog));assert.equal(pending.issues.length,2);
 const next=mergeRSIInventoryState(old,pending);
 assert.deepEqual(next.rows.map(({from,to,type,price})=>({from,to,type,price})),[{from:'b',to:'156',type:'WB',price:15}]);
 assert.deepEqual(next.fleet,[{...old.fleet[0],needs_review:true}]);
 assert.deepEqual(next.hangarOther.map(({id,reason})=>[id,Boolean(reason)]),[['ship',true],['kit',false],['unknown',true]]);
 const storage=new MemoryStorage();
 commitRSIInventoryState(storage,new MemoryStorage(),next,old,checked);
 assert.equal(JSON.parse(storage.getItem('dsa-rsi-connection')).unmatched,2);
 assert.equal(JSON.parse(storage.getItem('dsa-hangar-other')).find(row=>row.id==='kit').items[0].name,'Heartseeker Kit');
 assert.deepEqual(old,before);
});

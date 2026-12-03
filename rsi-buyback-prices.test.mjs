import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
import {createRSIBookmark,RSI_BOOKMARK_VERSION} from './public/rsi-bookmark.js';
import {matchRSISnapshot} from './public/rsi-sync.js';
import {mergeRSIInventoryState} from './public/inventory-ui.js';
import {inventorySnapshotHTML} from './public/inventory-view.js';

const RSI='https://robertsspaceindustries.com';
function dom(page){
 const link=(href,classes=[])=>({
  getAttribute:()=>href,matches:selector=>classes.some(name=>selector.split(',').includes('.'+name)),closest:()=>null
 });
 const hangarCards=(page.hangarCards||[]).map(({id,title,pledge,items=[]})=>{
  const input=key=>({value:key==='.js-pledge-id'?id:key==='.js-pledge-name'?title:pledge,closest:()=>card});
  const card={
   querySelector:selector=>input(selector),
   querySelectorAll:selector=>selector==='input.js-pledge-id'?(id===undefined?[]:[input('.js-pledge-id')]):
    selector==='input.js-pledge-name'?(title===undefined?[]:[input('.js-pledge-name')]):
    items.map(item=>({querySelector:field=>field===item.selector?{textContent:item.name}:field==='.kind'?{textContent:item.kind}:null}))
  };
  return [...card.querySelectorAll('input.js-pledge-id'),...card.querySelectorAll('input.js-pledge-name')];
 });
 const cards=(page.cards||[]).map(card=>({
  querySelector:sel=>sel==='h1'?{textContent:card.title||'Standalone Ships - Aurora MR'}:
   sel.startsWith('a.holosmallbtn')&&(card.href||card.id)?link(card.href||((card.localized?'/en':'')+'/pledge/buyback/'+card.id)):
   sel==='a.js-open-ship-upgrades'&&card.ccu?{getAttribute:()=>card.ccu}:null,
  querySelectorAll:()=>[]
 }));
 return {
  title:page.title||'',body:{textContent:page.body||''},
  querySelector:()=>null,
  querySelectorAll:sel=>sel==='article.pledge'?cards:
   sel==='input.js-pledge-id, input.js-pledge-name'?hangarCards.flat():
   sel==='.pager a[href]'?(page.pages||[]).map(({href,classes})=>link(href,classes)):
   sel==='strong.final-price[data-value][data-currency]'?(page.prices||[]).map(p=>({getAttribute:key=>p[key]})):[]
 };
}
async function scan({
 cards=[{id:'123'}],detail=()=>({prices:[{'data-value':'4500','data-currency':'USD'}]}),identityChange=false,
 hangar=()=>({body:'Your hangar is empty'}),buybackBody=cards.length?'':'Your buy back list is empty'
}={}){
 const calls=[],messages=[],listeners=new Map(),nonce='a'.repeat(32),origin='http://127.0.0.1:8080';
 let identities=0;
 const receiver={postMessage:msg=>messages.push(structuredClone(msg))};
 const receive=()=>listeners.get('message')?.({origin,source:receiver,data:{channel:'DSA_RSI_BOOKMARK_READY',nonce}});
 const context=vm.createContext({
  location:{origin:RSI,pathname:'/en/account/pledges'},
  window:{opener:receiver,addEventListener:(key,fn)=>listeners.set(key,fn),removeEventListener:key=>listeners.delete(key)},
  document:{getElementById:()=>null,createElement:()=>({style:{},setAttribute(){},append(){}}),body:{append(){}}},
  crypto:webcrypto,TextEncoder,URL,AbortSignal,
  DOMParser:class{parseFromString(value){return dom(JSON.parse(value));}},
  setTimeout:(fn,ms)=>{if(ms<1000)fn();return 1;},clearTimeout(){},alert(){},
  fetch:async(url,options)=>{
   calls.push({url,options});receive();
   if(url==='/graphql')return {ok:true,url:RSI+url,json:async()=>({data:{accountDashboard:{account:{nickname:identityChange&&++identities===4?'another':'pilot'}}}})};
   if(String(url).includes('/pledge/buyback/')){
    const result=detail(url,calls);
    if(result instanceof Error)throw result;
    return {ok:(result.status||200)===200,status:result.status||200,url:result.url||url,
     headers:{get:key=>key==='content-type'?(result.contentType||'text/html'):null},
     text:async()=>JSON.stringify(result)};
   }
   const page=String(url).includes('buy-back-pledges')?{cards,body:buybackBody}:hangar(new URL(url,RSI));
   return {ok:true,url:RSI+url,text:async()=>JSON.stringify(page)};
  }
 });
 const script=decodeURIComponent(createRSIBookmark(origin,nonce).slice('javascript:'.length));
 await vm.runInContext('('+script.slice(5,-1)+')',context);
 return {calls,messages,snapshot:messages.find(message=>message.snapshot)?.snapshot};
}

test('机库没有旧列表外框时读取真实输入字段及数字分页，明确空回购仍可完成',async()=>{
 const {calls,snapshot}=await scan({cards:[],buybackBody:'No pledges available',hangar:url=>{
  const number=url.searchParams.get('page');
  const first=number==='1';
  return {
   hangarCards:[first?{id:'1001',title:'Standalone Ships - Aurora MR',pledge:'$45.00 USD',
    items:[{selector:'.item-name',name:'Aurora MR',kind:'Ship'}]}:
    {id:'1002',title:'Upgrade - Aurora MR to Avenger Titan',pledge:'$15.00 USD'}],
   pages:[{href:'?page=1',classes:first?['active']:[]},{href:'?page=2',classes:first?[]:['active']}]
  };
 }});
 assert.deepEqual(calls.filter(call=>/\/account\/pledges\?/.test(call.url)).map(call=>new URL(call.url,RSI).searchParams.get('page')),['1','2','1']);
 assert.deepEqual(snapshot.bays,['hangar','buyback']);
 assert.deepEqual(snapshot.rows.map(row=>[row.id,row.pledge,row.items]),[
  ['1001',45,[{name:'Aurora MR',kind:'Ship'}]],['1002',15,[]]
 ]);
});

test('新机库中有身份残缺条目或无法核验的分页时保留原库存',async()=>{
 const valid={id:'1001',title:'Standalone Ships - Aurora MR',pledge:'$45.00 USD'};
 for(const hangarPage of [
  {hangarCards:[valid,{title:'Missing ID'}]},
  {hangarCards:[valid,{id:'1002'}]},
  {hangarCards:[valid],pages:[{href:'https://unrelated.example/en/account/pledges?page=2'}]},
  {hangarCards:[valid],pages:[{href:'/en/account/buy-back-pledges?page=2'}]},
  {hangarCards:[valid],pages:[{href:'?page=2',classes:['active']}]}
 ]){
  const {calls,snapshot,messages}=await scan({hangar:()=>hangarPage});
  assert.equal(snapshot,undefined);
  assert(messages.some(message=>/无法识别|无法确认/.test(message.error||'')));
  assert(!calls.some(call=>call.url.includes('buy-back-pledges')));
 }
});

test('回购详情页只读取得独立页面报价，不冒充税前价、原价或已付成本',async()=>{
 const {calls,snapshot}=await scan();
 assert.equal(RSI_BOOKMARK_VERSION,6);assert.equal(snapshot.bookmark_version,RSI_BOOKMARK_VERSION);
 const row=snapshot.rows[0];
 assert.equal(row.pledge,null);assert.equal(row.buyback_quote.amount,45);
 assert.equal(row.buyback_quote.currency,'USD');assert.equal(row.buyback_quote.tax_basis,'unknown');
 assert.equal(row.buyback_quote.source_kind,'rsi_buyback_detail');
 assert.equal(row.buyback_quote.source_url,RSI+'/en/pledge/buyback/123');
 assert(Number.isFinite(Date.parse(row.buyback_quote.checked_at)));
 const request=calls.find(call=>call.url.includes('/pledge/buyback/'));
 assert.equal(request.url,RSI+'/en/pledge/buyback/123');
 assert.equal(request.options.method,'GET');assert.equal(request.options.redirect,'error');
 assert.equal(request.options.credentials,'same-origin');assert.equal(request.options.body,undefined);
 assert(calls.every(call=>call.url==='/graphql'||!call.options.body));
 assert(calls.filter(call=>call.url==='/graphql').every(call=>!JSON.parse(call.options.body).query.includes('mutation')));
 assert(calls.every(call=>!call.url.includes('/api/store/')&&!call.url.includes('setAuthToken')&&!call.url.includes('setContextToken')));
 const localized=await scan({cards:[{id:'123',localized:true}]});
 assert.equal(localized.snapshot.rows[0].buyback_quote.source_url,RSI+'/en/pledge/buyback/123');
});

test('无语言前缀的船体、涂装和装备回购卡直接读取同一身份的英文详情，进入库存和导出',async()=>{
 const catalog={ships:[{id:'aurora-mr',name:'Aurora MR',zh:'极光 MR',msrp:45}]};
 const amounts=new Map([['101',['3456','USD']],['102',['1275','EUR']],['103',['999','GBP']]]);
 const cards=[
  {id:'101',title:'Standalone Ships - Aurora MR'},
  {id:'102',title:'Paints - Fixture Red'},
  {id:'103',title:'Gear - Fixture Helmet'},
  {href:'/pledge/buyback/104?unexpected=1',title:'Gear - Unverified Detail'}
 ];
 const {calls,snapshot}=await scan({cards,detail:url=>{
  const canonical=new URL(url).pathname.match(/^\/en\/pledge\/buyback\/(\d+)$/);
  // RSI redirects the locale-less route, so a strict GET must start at /en.
  if(!canonical)return new Error('redirect:error rejects the locale redirect');
  const [value,currency]=amounts.get(canonical[1]);
  return {prices:[{'data-value':value,'data-currency':currency}]};
 }});
 const details=calls.filter(call=>call.url.includes('/pledge/buyback/'));
 assert.deepEqual(details.map(call=>call.url),[...amounts.keys()].map(id=>RSI+'/en/pledge/buyback/'+id));
 assert(details.every(({options})=>options.method==='GET'&&options.redirect==='error'&&options.body===undefined));
 const state=mergeRSIInventoryState({},matchRSISnapshot(snapshot,catalog));
 assert.deepEqual(state.buybackFleet.map(row=>[row.ship,row.price,row.owned,row.buyback_quote.amount,row.buyback_quote.currency,row.buyback_quote.tax_basis]),
  [['aurora-mr',null,false,34.56,'USD','unknown']]);
 assert.deepEqual(state.buybackOther.map(row=>[row.id,row.price,row.buyback_quote?.amount??null,row.buyback_quote?.currency??null]),[
  ['102',null,12.75,'EUR'],['103',null,9.99,'GBP'],['104',null,null,null]
 ]);
 const report=inventorySnapshotHTML(catalog,state,snapshot.checked_at);
 assert.match(report,/<td>极光 MR<\/td><td>1<\/td><td>\$34\.56<\/td><td><\/td>/);
 assert.match(report,/<td>Paints - Fixture Red<\/td><td>1<\/td><td>EUR\s+12\.75<\/td><td><\/td>/);
 assert.match(report,/<td>Gear - Fixture Helmet<\/td><td>1<\/td><td>GBP\s+9\.99<\/td><td><\/td>/);
 assert.match(report,/<td>Gear - Unverified Detail<\/td><td>1<\/td><td><\/td><td><\/td>/);
});

test('回购升级包没有原始详情链接时仍保留条目和空报价，不用目录价补齐',async()=>{
 const {calls,snapshot}=await scan({cards:[{ccu:'55',title:'Upgrade - Aurora MR to Avenger Titan Warbond Edition'}]});
 assert.equal(snapshot.rows.length,1);assert.equal(snapshot.rows[0].buyback_quote,null);
 assert(!calls.some(call=>call.url.includes('/pledge/buyback/')));
});

test('详情缺价格、金额格式不明、金额越界或多项金额一律保持未知',async()=>{
 for(const prices of [[],[{'data-value':'','data-currency':'USD'}],[{'data-value':'$4500','data-currency':'USD'}],
  [{'data-value':'-500','data-currency':'USD'}],[{'data-value':'4500.50','data-currency':'USD'}],
  [{'data-value':'10000001','data-currency':'USD'}],[{'data-value':'4500','data-currency':'CAD'}],
  [{'data-value':'4500','data-currency':'USD'},{'data-value':'1000','data-currency':'USD'}]]){
  const {snapshot}=await scan({detail:()=>({prices,body:'Last Modified 2026-11-06 MSRP $100.00'})});
  assert.equal(snapshot.rows[0].buyback_quote,null);
 }
});

test('明确零金额与原币种被保留，不按美元或汇率擅自换算',async()=>{
 for(const [value,currency] of [['0','USD'],['12345','EUR'],['990','GBP']]){
  const {snapshot}=await scan({detail:()=>({prices:[{'data-value':value,'data-currency':currency}]})});
  assert.equal(snapshot.rows[0].buyback_quote.amount,Number(value)/100);
  assert.equal(snapshot.rows[0].buyback_quote.currency,currency);
 }
});

test('无效域名、其它回购身份、登录页与非HTML不能提供报价',async()=>{
 for(const result of [
  {url:'https://other.example/en/pledge/buyback/123'},
  {url:RSI+'/en/pledge/buyback/999'},
  {url:RSI+'/en/pledge/cart'},
  {title:'Access denied'},
  {contentType:'application/json'}
 ]){
  const {snapshot}=await scan({detail:()=>({...result,prices:[{'data-value':'4500','data-currency':'USD'}]})});
  assert.equal(snapshot.rows[0].buyback_quote,null);
 }
});

test('限流和拒绝访问立即停止补价，完整库存仍保留；普通读取异常有界停止',async()=>{
 for(const status of [401,403,429,503]){
  const {calls,snapshot}=await scan({cards:[{id:'1'},{id:'2'},{id:'3'}],detail:()=>({status})});
  assert.equal(calls.filter(call=>call.url.includes('/pledge/buyback/')).length,1);
  assert.equal(snapshot.rows.length,3);assert(snapshot.rows.every(row=>row.buyback_quote===null));
 }
 const {calls,snapshot}=await scan({cards:[{id:'1'},{id:'2'},{id:'3'},{id:'4'}],detail:()=>new Error('network')});
 assert.equal(calls.filter(call=>call.url.includes('/pledge/buyback/')).length,3);
 assert.equal(snapshot.rows.length,4);
});

test('补价单次至多100次请求，未尝试条目不伪造金额',async()=>{
 const {calls,snapshot}=await scan({cards:Array.from({length:102},(_,i)=>({id:String(i+1)}))});
 assert.equal(calls.filter(call=>call.url.includes('/pledge/buyback/')).length,100);
 assert.equal(snapshot.rows.length,102);assert.equal(snapshot.rows[100].buyback_quote,null);
});

test('补价期间账户发生变化仍拒绝整个快照覆盖',async()=>{
 const {snapshot,messages}=await scan({identityChange:true});
 assert.equal(snapshot,undefined);assert(messages.some(message=>/账号变化/.test(message.error||'')));
});

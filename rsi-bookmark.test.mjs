import {test}from'node:test';import assert from'node:assert/strict';
import {createRSIBookmark,validRSIBookmarkMessage}from'./public/rsi-bookmark.js';import {matchRSISnapshot,explicitRSIInsurance}from'./public/rsi-sync.js';
test('免扩展同步书签只含同站读取，严格绑定回传窗口、来源与随机令牌',()=>{
 const nonce='a'.repeat(32);
 const savedURL=new URL(createRSIBookmark('http://127.0.0.1:8080',nonce)).href;
 const code=decodeURIComponent(savedURL.slice('javascript:'.length));
 assert(savedURL.startsWith('javascript:'));
 assert(code.startsWith('void('));
 assert.doesNotThrow(()=>new Function(code));
 assert(!code.includes('chrome.runtime'));assert(!code.includes('document.cookie'));assert(code.includes("credentials:'same-origin'"));assert(!/\/api\/.*(?:cart|checkout|reclaim)/i.test(code));
 assert(!/下载 RSI 扫描文件|createObjectURL|new Blob|\.download\s*=/.test(code));
 const opener={},data={channel:'DSA_RSI_BOOKMARK',nonce};assert(validRSIBookmarkMessage({source:opener,origin:'https://robertsspaceindustries.com',data},opener,nonce));assert(!validRSIBookmarkMessage({source:opener,origin:'https://evil.example',data},opener,nonce));assert(!validRSIBookmarkMessage({source:{},origin:'https://robertsspaceindustries.com',data},opener,nonce));assert(!validRSIBookmarkMessage({source:opener,origin:'https://robertsspaceindustries.com',data:{...data,nonce:'b'.repeat(32)}},opener,nonce));
});
test('按用户确认口径接收机库累计成本，完整快照才可匹配',()=>{
 const snapshot={schema:1,source:'RSI My Hangar',checked_at:new Date().toISOString(),account_hash:'a'.repeat(64),complete:true,rows:[{id:'pledge-1',title:'Ship Upgrade: A to B Warbond Edition',pledge:20,items:[]}]};
 const result=matchRSISnapshot(snapshot,{ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]});assert.equal(result.accepted.length,1);assert.equal(result.accepted[0].price,20);assert.equal(result.accepted[0].id,'pledge-1');assert.match(result.accepted[0].cost_basis,/用户确认/);assert.throws(()=>matchRSISnapshot({...snapshot,complete:false},{ships:[]}));
});

test('只从明确的条目文本识别保险，同一期限统一单位，缺失或冲突保持未知',()=>{
 for(const title of ['120 Month Insurance','120-month Insurance','Insurance: 10 Years'])assert.equal(explicitRSIInsurance({title}),'120月');
 for(const title of ['LTI','Lifetime Insurance','Life-time Insurance'])assert.equal(explicitRSIInsurance({title}),'LTI');
 assert.equal(explicitRSIInsurance({title:'120 Month Insurance',items:[{name:'10 Years',kind:'Insurance'}]}),'120月');
 assert.equal(explicitRSIInsurance({title:'Upgrade - A to B Warbond Edition',items:[{name:'6 month',kind:'insurance'}]}),'6月');
 for(const row of [{title:'Warbond Edition'},{title:'Ship Model 120'},{title:'LTI',items:[{name:'120 Month Insurance'}]},{title:'120 Month Insurance',items:[{name:'6 Month Insurance'}]}])assert.equal(explicitRSIInsurance(row),null);
});

test('明确保险期限随升级包、船体及回购透传，未注明的WB不会推成LTI',()=>{
 const rows=[
  {id:'u120',title:'Upgrade - A to B Warbond Edition',items:[{name:'120 Month Insurance',kind:'Insurance'}]},
  {id:'u6',title:'Upgrade - A to B Standard Edition',items:[{name:'6 month',kind:'Insurance'}]},
  {id:'unknown',title:'Upgrade - A to B Warbond Edition',items:[]},
  {id:'conflict',title:'Upgrade - A to B Warbond Edition',items:[{name:'LTI',kind:'Insurance'},{name:'120 Month Insurance',kind:'Insurance'}]},
  {id:'ship',title:'Standalone A',items:[{name:'A',kind:'Ship'},{name:'Lifetime Insurance',kind:'Insurance'}]}
 ];
 for(const bay of ['hangar','buyback']){
  const result=matchRSISnapshot({schema:1,source:'RSI My Hangar',bay,checked_at:'2026-11-07T03:00:00Z',account_hash:'a'.repeat(64),complete:true,rows},{ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]});
  assert.equal(result.issues.length,0);
  assert.deepEqual(result.accepted.map(row=>row.insurance),['120月','6月',null,null]);
  assert.equal(result.fleet[0].insurance,'LTI');
 }
});

test('机库船体按官网列出的保险内容选取实际最高期限',()=>{
 const checked_at='2026-11-09T13:55:00Z';
 const ship={name:'B',kind:'Ship'};
 const insurance=name=>({name,kind:'Insurance'});
 const rows=[
  {id:'upgraded-lti',title:'Standalone Ships - A',items:[ship,insurance('120 Month Insurance'),insurance('Lifetime Insurance')]},
  {id:'upgraded-term',title:'Standalone Ships - A',items:[ship,insurance('6 Month Insurance'),insurance('10 Years')]},
  {id:'current-term',title:'Standalone Ships - A LTI',items:[ship,insurance('6 Month Insurance')]},
  {id:'unknown',title:'Standalone Ships - A Warbond Edition',items:[ship,{name:'LTI Paint',kind:'Paint'}]},
  {id:'bundle',title:'Twin Ship Pack',items:[{name:'A',kind:'Ship'},ship,insurance('6 Month Insurance'),insurance('Lifetime Insurance')]},
 ];
 const result=matchRSISnapshot({schema:1,source:'RSI My Hangar',bay:'hangar',checked_at,account_hash:'a'.repeat(64),complete:true,rows},{ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]});
 assert.equal(result.issues.length,0);
 assert.deepEqual(result.fleet.map(row=>[row.ship,row.insurance]),[['b','LTI'],['b','120月'],['b','6月'],['b',null],['a',null],['b',null]]);
});

test('同步参考价格单独保留，礼包金额不均摊为单船成本，旧记录参考金额可展示',async()=>{
 const {inventoryReference}=await import('./public/inventory-ui.js');
 const base={schema:1,source:'RSI My Hangar',checked_at:new Date().toISOString(),account_hash:'a'.repeat(64),complete:true};
 const c={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]};
 const r=matchRSISnapshot({...base,rows:[{id:'u',title:'Upgrade - A to B Warbond Edition',pledge:5},{id:'p',title:'Twin Ship Pack',pledge:150,items:[{name:'A',kind:'Ship'},{name:'B',kind:'Ship'}]}]},c);
 assert.equal(r.accepted[0].reference_value,5);assert.equal(r.accepted[0].price,5);assert.equal(inventoryReference(r.accepted[0]),5);
 assert.equal(r.fleet.length,2);assert(r.fleet.every(x=>x.reference_value===150&&x.price===null&&x.reference_kind==='多船礼包整体实际成本'));assert.notEqual(r.fleet[0].id,r.fleet[1].id);
 assert.equal(inventoryReference({cost_basis:'实际支付成本待核对；RSI 参考融船价值 10'}),10);assert.equal(inventoryReference({cost_basis:'RSI 参考融船价值 未知'}),null);assert.equal(inventoryReference({reference_value:0}),0);
});

test('已同步成本自动迁移，起点累计成本进入规划，零元保留，多船礼包不重复计价',async()=>{
 const {applyConfirmedHangarCosts}=await import('./public/inventory-model.js');
 const r=applyConfirmedHangarCosts({inventory:[{id:'u',price:null,cost_basis:'实际支付成本待核对；RSI 参考融船价值 5'}],fleet:[{id:'p:0',price:null,reference_kind:'RSI 礼包整体参考价值',reference_value:275},{id:'gift:0',price:null,reference_kind:'RSI 礼包整体参考价值',reference_value:0},{id:'two:0',price:null,reference_kind:'RSI 礼包整体参考价值',reference_value:150},{id:'two:1',price:null,reference_kind:'RSI 礼包整体参考价值',reference_value:150},{id:'edited',price:80,reference_value:100}]});
 assert.equal(r.inventory[0].price,5);assert.equal(r.fleet[0].price,275);assert.equal(r.fleet[1].price,0);assert.equal(r.fleet[2].price,null);assert.equal(r.fleet[3].price,null);assert.equal(r.fleet[4].price,80);
});

test('回购船体与升级包均保留身份和金额，不冒充持有成本',()=>{
 const r=matchRSISnapshot({schema:1,source:'RSI My Hangar',bay:'buyback',checked_at:new Date().toISOString(),account_hash:'a'.repeat(64),complete:true,rows:[{id:'bb-u',title:'Upgrade - A to B Warbond Edition',pledge:5},{id:'bb-s',title:'Standalone A',pledge:40,items:[{name:'A',kind:'Ship'}]}]},{ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]});
 assert.equal(r.accepted.length,1);assert.equal(r.fleet.length,1);assert.equal(r.accepted[0].reference_value,5);assert.equal(r.fleet[0].reference_value,40);assert.equal(r.fleet[0].price,null);
});

test('回购详情按原币展示，只有证据绑定的税前 USD 进入规划金额',()=>{
 const checkedAt='2026-11-06T09:00:00Z';
 const quote=(id,amount,currency,taxBasis)=>({
  amount,currency,tax_basis:taxBasis,source_kind:'rsi_buyback_detail',
  source_url:'https://robertsspaceindustries.com/en/pledge/buyback/'+id,checked_at:checkedAt
 });
 const card=(id,title,buyback_quote)=>({id,title,layout:'buyback-card',pledge:null,items:[],buyback_quote});
 const rows=[
  card('12','Upgrade - A to B Standard Edition',quote('12',10,'USD','unknown')),
  card('13','Upgrade - A to B Standard Edition',quote('13',0,'USD','before_tax')),
  card('14','Standalone Ships - A',quote('99',5,'USD','before_tax')),
  card('15','Anniversary Package',quote('15',12,'EUR','tax_included'))
 ];
 const result=matchRSISnapshot({schema:1,source:'RSI My Hangar',bay:'buyback',checked_at:checkedAt,account_hash:'a'.repeat(64),complete:true,rows},
  {ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]});
 assert.deepEqual(result.accepted.map(row=>row.price),[null,0]);
 assert.equal(result.accepted[0].buyback_quote.amount,10);
 assert.equal(result.fleet[0].price,null);
 assert.equal(result.fleet[0].buyback_quote,undefined);
 assert.deepEqual(result.unclassifiedBuybackRows,[{id:'15',title:'Anniversary Package',price:null,reference_value:null,buyback_quote:quote('15',12,'EUR','tax_included')}]);
});


test('明确船体礼包缺内容时报待核，不能从旧购买标题猜测升级后的型号',()=>{
 const base={schema:1,source:'RSI My Hangar',checked_at:new Date().toISOString(),account_hash:'a'.repeat(64),complete:true};
 const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100}]};
 for(const title of ['Standalone Ships - A','Standalone Ship - A','Standalone Vehicles - A','Vehicle Package - A','Standalone A']){
  const result=matchRSISnapshot({...base,rows:[{id:'ship',title,pledge:45,items:[]}]},catalog);
  assert.equal(result.fleet.length,0);assert.equal(result.issues.length,1);assert.match(result.issues[0].reason,/未读取到船体内容/);
 }
 const upgraded=matchRSISnapshot({...base,rows:[{id:'ship',title:'Standalone Ships - A',pledge:75,items:[{name:'B',kind:'Ship'}]}]},catalog);
 assert.equal(upgraded.issues.length,0);assert.equal(upgraded.fleet[0].ship,'b');
});

test('正常涂装装备内容不误认为船体，同时保留见到的礼包身份供覆盖检查',()=>{
 const result=matchRSISnapshot({schema:1,source:'RSI My Hangar',checked_at:new Date().toISOString(),account_hash:'a'.repeat(64),complete:true,rows:[
  {id:'paint',title:'Paints - A - Blue',pledge:5,items:[{name:'A',kind:'Paint'}]},
  {id:'gear',title:'Gear - Exploration Pack',pledge:15,items:[{name:'A',kind:'Equipment'}]},
  {id:'flair',title:'Subscriber Flair',pledge:0,items:[]}
 ]},{ships:[{id:'a',name:'A',msrp:50}]});
 assert.equal(result.fleet.length,0);assert.equal(result.accepted.length,0);assert.equal(result.issues.length,0);assert.equal(result.unmatched.length,0);
 assert.deepEqual(result.observed_pledge_ids,['paint','gear','flair']);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {plan} from './planner.mjs';
const catalog={ships:[{id:'a',name:'A',msrp:50},{id:'b',name:'B',msrp:100},{id:'c',name:'C',msrp:150}],offers:[{id:'ab',from:'a',to:'b',price:40,type:'CCU'},{id:'bc',from:'b',to:'c',price:30,type:'CCU'},{id:'ac',from:'a',to:'c',price:95,type:'CCU'}]};
test('最低成本采用多级路径，忽略旧税率且精确至美分',()=>{const r=plan(catalog,{from:'a',to:'c',baseCost:35.19,tax:10});assert.equal(r.steps.length,2);assert.equal(r.upgradeCost,70);assert.equal(r.taxAmount,0);assert.equal(r.total,105.19);assert.equal(r.saving,44.81);});
test('用户 WB 优惠参与计算，单列新资金',()=>{const r=plan(catalog,{from:'a',to:'c',baseCost:35,custom:[{from:'a',to:'b',price:5,type:'WB'}]});assert.equal(r.total,70);assert.equal(r.wbCash,5);assert.equal(r.saving,80);});
test('无可连接路线，不生成虚构结果',()=>{assert.equal(plan(catalog,{from:'a',to:'c',baseCost:30,includeMarket:false,currentSaleOnly:true}).found,false);});
test('拒绝倒退、同价、无效金额与非法 WB',()=>{for(const args of [{from:'c',to:'a',baseCost:1},{from:'a',to:'a',baseCost:1},{from:'a',to:'c',baseCost:-1},{from:'a',to:'c',baseCost:NaN},{from:'a',to:'c',baseCost:1,custom:[{from:'a',to:'b',price:70,type:'WB'}]}])assert.throws(()=>plan(catalog,args));});
test('溢价保留负节省，不伪装为优惠',()=>{const r=plan(catalog,{from:'a',to:'c',baseCost:100});assert.equal(r.saving,-20);});

test('standard bridge excludes overpriced detours without inventing current availability',()=>{const c={ships:catalog.ships,offers:[{id:'bad',from:'a',to:'b',price:57.99,type:'CCU'},{id:'deal',from:'b',to:'c',price:30,type:'WB'}]};const r=plan(c,{from:'a',to:'c',baseCost:50});assert.equal(r.total,130);assert.equal(r.steps[0].standardEstimate,true);assert.equal(r.steps[0].official_sale_status,'unknown');assert(!r.steps.some(s=>s.id==='bad'));assert.equal(plan(c,{from:'a',to:'c',baseCost:50,currentSaleOnly:true}).found,false);});
test('no quotes gives single standard estimate rather than a premium chain',()=>{const r=plan({...catalog,offers:[]},{from:'a',to:'c',baseCost:50});assert.equal(r.total,150);assert.equal(r.steps.length,1);});

test('旧规划接口同样禁止1000美元及以上目标叠船',()=>{const c={ships:[{id:'a',msrp:50},{id:'b',msrp:999.99},{id:'c',msrp:1000}],offers:[]};assert.equal(plan(c,{from:'a',to:'b',baseCost:50}).found,true);const r=plan(c,{from:'a',to:'c',baseCost:50});assert.equal(r.found,false);assert.match(r.message,/限时抢购/);});

test('单船规划不会为退役型号估算待购升级，库存使用可用数量与实际成本',()=>{
 const data={ships:[{id:'redeemer',msrp:330},{id:'emerald',msrp:350,upgradeable:false}],offers:[]};
 const input={from:'redeemer',to:'emerald',baseCost:210};
 assert.equal(plan(data,input).found,false);
 const card={from:'redeemer',to:'emerald',type:'WB',price:25,quantity:1,sale_date:'2026-03-15'};
 input.inventory=[{...card,price:1,status:'applied'},{...card,price:2,retained:1},{...card,price:3,kind:'buyback'},card];
 const result=plan(data,{...input,currentSaleOnly:true});
 assert.equal(result.total,235);
 assert.equal(result.ownedCost,25);
 assert.equal(result.additionalCash,0);
 assert.equal(result.steps.length,1);
 assert.equal(result.steps[0].to,'emerald');
});

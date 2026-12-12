import test from 'node:test';
import assert from 'node:assert/strict';
import {allowChainStep,anchorProjectedLeg,extendToCoupon,freshChain,insertMiddleShip,inventoryLot,joinTicket,projectChain,readChainBook,removeChainPart,stageChain} from './public/ccu-chain.js';
import {currentStockOffers,projectStockPlan,setStockRule,stockLots} from './public/ccu-stock-plan.js';
import {recentUpgradeOffers} from './public/ccu-price-draft.js';

const ships=new Map(Object.entries({A:100,B:120,C:140,D:160,E:190,F:200,G:240,Twin:120}).map(([id,msrp])=>[id,{id,name:id,msrp}]));
const fleet=[{ship:'A',price:80,quantity:1}];
const quote=(from,to,price)=>({from,to,price,type:'CCU',owned:false});
const stock=(id,from,to,price,extra={})=>({id,from,to,price,type:'WB',quantity:1,...extra});
function chain(...ids){
  const state=freshChain();state.stockMode='inventory';
  for(let i=1;i<ids.length;i++) joinTicket(state,ships,quote(ids[i-1],ids[i],ships.get(ids[i]).msrp-ships.get(ids[i-1]).msrp));
  return state;
}
function rule(state,row,value){setStockRule(state,stockLots([row]).values().next().value,value);}
const run=(s,bag,offers=[])=>projectStockPlan(s,ships,fleet,bag,offers);

test('the $20 ceiling includes exactly $20 and is measured on the total cost, not cash or percentage',()=>{
  const state=chain('A','E');
  for(const [p,yes] of [[39.99,true],[40,true],[40.01,false]]){
    const lot=stock('owned','A','B',p);
    const {view,used}=run(state,[lot]);assert.equal(used.size,Number(yes));
    assert.deepEqual(view.route,yes?['A','B','E']:['A','E']);
    assert.equal(view.paid,yes?(8000+Math.round(100*p))/100:80);assert.equal(view.pending,yes?70:90);
    assert.equal(view.total,yes?(15000+Math.round(100*p))/100:170);
    state.stockMode='optimal';const best=run(state,[lot]);
    assert.deepEqual([best.used.size,best.view.total,best.view.pending],[0,170,90]);state.stockMode='inventory';
  }
  const cheapest=run(state,[stock('cheap','B','C',5)]);
  assert.deepEqual([cheapest.view.route,cheapest.view.total,cheapest.view.paid,cheapest.view.pending],[['A','B','C','E'],155,85,70]);
  assert.equal(run(state,[]).view.total,170);
});

test('two legs share one $20 allowance, keep manual anchors, and allocate one unit from each exact lot',()=>{
  const state=chain('A','C','E'),bag=[stock('one','A','B',31),stock('two','C','D',31)];
  const result=run(state,bag);
  assert.equal(result.used.size,1);assert.equal(result.view.total,181);assert.ok(result.view.route.includes('C'));
  assert.deepEqual(bag.map(row=>row.quantity),[1,1]);
  for(const row of bag)rule(state,row,'required');
  const forced=run(state,bag);assert.equal(forced.used.size,2);assert.deepEqual(forced.view.route,['A','B','C','D','E']);
  assert.deepEqual([forced.view.paid,forced.view.pending,forced.view.total],[142,50,192]);
});

test('specific editions, exclusions, short stock, unknown and $0 costs do not silently substitute another lot',()=>{
  const state=chain('A','E');
  const red=stock('red','B','C',null,{sku:'33',variant:'paint'}),blue=stock('blue','B','C',0);
  rule(state,red,'required');rule(state,blue,'excluded');
  let plan=run(state,[red,blue]);
  assert.ok(plan.used.has(inventoryLot(red).stockKey));assert.equal(plan.used.size,1);
  assert.deepEqual([plan.view.paid,plan.view.pending,plan.view.total],[null,70,null]);
  for(const unavailable of [{retained:1},{status:'applied'},{consumed:1},{kind:'buyback'},{needs_review:true}]){
    plan=run(state,[{...red,...unavailable},blue]);
    assert.deepEqual([plan.problem,plan.view.total],['missing',null]);
  }
  rule(state,red,'excluded');rule(state,blue,'auto');
  plan=run(state,[red,blue]);assert.ok(plan.used.has(inventoryLot(blue).stockKey));assert.equal(plan.view.total,150);
  rule(state,red,'required');rule(state,blue,'required');assert.equal(run(state,[red,blue]).problem,'conflict');
  assert.notEqual(inventoryLot(stock(undefined,'A','B',5)).stockKey,inventoryLot(stock(undefined,'C','D',5)).stockKey);
  const book=readChainBook(ships,{getItem:()=>JSON.stringify({activeId:'test',chains:[{...state,id:'test'}]})});
  assert.deepEqual(book.chains[0].stockRows,state.stockRows);
});

test('a higher owned target can rejoin via an exact historical reverse upgrade or explicitly extend the chain',()=>{
  const state=chain('A','E'),over=stock('over','C','G',5),back=stock('back','G','E',4);
  rule(state,over,'required');
  assert.equal(run(state,[over]).problem,'conflict');
  const plan=run(state,[over,back]);
  assert.deepEqual(plan.view.route,['A','C','G','E']);assert.deepEqual([plan.view.paid,plan.view.pending],[89,40]);
  assert.ok(extendToCoupon(state,ships,inventoryLot(over).coupon));
  assert.deepEqual(run(state,[over]).view.route,['A','C','G']);
  assert.ok(state.relations.some(row=>row.to==='E'),'old branch preserved');
});

test('adding a higher disconnected or overlapping pair extends a refined manual route and never applies its price to other endpoints',()=>{
  for(const [from,to,want] of [['F','G',['A','C','E','F','G']],['D','G',['A','C','D','E','G']]]){
    const state=chain('A','C','E');state.branchRoot='A';
    joinTicket(state,ships,quote(from,to,1));
    const manual=projectChain(state,ships);
    assert.deepEqual(manual.route,want);
    assert.ok(manual.nodes.every(node=>!node.aside));
    assert.ok(manual.nodes.filter(n=>n.coupon?.price===1).every(n=>n.coupon.from===from&&n.id===to));
  }
});

test('cuts and deletions survive reloading, preserve neighboring branches, and leave the hangar untouched',()=>{
  const state=chain('A','B','C','E'),owned=stock('bc','B','C',5);
  rule(state,owned,'required');
  removeChainPart(state,ships,{from:'B',to:'C'});
  const book=readChainBook(ships,{getItem:()=>JSON.stringify({chains:[{id:'cut',...state}]})});
  const restored=book.chains[0];assert.deepEqual(projectChain(restored,ships).route,['A','B']);
  assert.ok(restored.relations.some(r=>r.from==='C'&&r.to==='E'));assert.equal(restored.stockRows[0].rule,'excluded');
  allowChainStep(restored,owned);joinTicket(restored,ships,quote('B','C',20));assert.deepEqual(projectChain(restored,ships).route,['A','B','C','E']);
  removeChainPart(restored,ships,{ship:'C'});assert.deepEqual(projectChain(restored,ships).route,['A','B','E']);
  assert.ok(!restored.relations.some(r=>r.from==='C'||r.to==='C'));assert.equal(owned.quantity,1);
  const branches=chain('A','B','E');joinTicket(branches,ships,quote('A','Twin',15));removeChainPart(branches,ships,{ship:'Twin'});
  assert.deepEqual(projectChain(branches,ships).route,['A','B','E']);
  const auto=chain('A','E');rule(auto,owned,'auto');assert.ok(run(auto,[owned]).view.route.includes('C'));
  removeChainPart(auto,ships,{ship:'C'});assert.deepEqual(run(auto,[owned]).view.route,['A','E']);
});

test('old saved forks reconnect a separate higher piece at its real cost and respect an explicit cut',()=>{
  const saved=chain('A','B','E');saved.branchRoot='A';saved.goal='E';
  const piece=quote('F','G',3);
  saved.tickets.push({...piece,id:'older-piece',active:true});saved.relations.push({from:'F',to:'G'});
  const read=()=>readChainBook(ships,{getItem:()=>JSON.stringify({chains:[{id:'saved',...saved}]})}).chains[0];
  const connected=projectChain(read(),ships);
  assert.deepEqual(connected.route,['A','B','E','F','G']);
  assert.deepEqual([connected.nodes.at(-2).gapPrice,connected.nodes.at(-1).coupon.price],[10,3]);
  saved.omitLegs=['E>F'];assert.deepEqual(projectChain(read(),ships).route,['A','B','E']);
});

test('planner prices compact public observations, ignores expired quotes and keeps paid inventory out of the buy list',()=>{
  const now=Date.parse('2026-12-11T12:00:00Z'),time='2026-12-11T11:00:00Z';
  const observed=recentUpgradeOffers({checkedAt:time,rows:[['A','B','WB',2,'125',true,1,time]]});
  const expired={...observed[0],checked_at:'2026-12-09T00:00:00Z'},gone={...observed[0],stock:0};
  const offers=currentStockOffers([...observed,expired,gone],now);assert.deepEqual(offers,observed);
  const state=chain('A','E');state.stockMode='optimal';
  const result=run(state,[stock('owned','C','D',3)],offers);
  assert.deepEqual(result.view.route,['A','B','C','D','E']);assert.deepEqual([result.view.total,result.view.paid,result.view.pending],[135,83,52]);
});

test('refining a displayed automatic leg changes only its interval at confirmation',()=>{
  const state=chain('A','E','G'),bag=[stock('BD','B','D',2)],display=run(state,bag).view;
  const saved=JSON.stringify(state);
  assert.deepEqual(display.route,['A','B','D','E','G']);
  const staged=stageChain(state);
  assert.ok(anchorProjectedLeg(staged,ships,display,'B','D'));
  const prices=[quote('B','C',20),quote('C','D',20)];
  assert.ok(insertMiddleShip(staged,ships,'B','C','D',prices,prices[0]));
  assert.equal(JSON.stringify(state),saved);
  assert.deepEqual(run(staged,bag).view.route,['A','B','C','D','E','G']);
  assert.ok(!staged.relations.some(row=>row.from==='B' && row.to==='D'));
});

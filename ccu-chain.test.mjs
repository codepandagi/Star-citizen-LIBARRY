import test from 'node:test';
import assert from 'node:assert/strict';
import {planEnds, CHAIN_KEY, CHAIN_BOOK_KEY, freshChain, createChain, addTicket, adjacentLeg, comparisonLeg, nearbyShips, shipLeg, activateTicket, branchControls, insertMiddleShip, joinTicket, middleSpan, projectChain, readChain, readChainBook, rejoinShips, selectRelation, pickInventory, removeRelations, availableUnits} from './public/ccu-chain.js';
import {resolveShipPrice,routeCoupons} from './public/ccu-price-draft.js';
import {importInventory} from './public/inventory-model.js';
import {matchRSISnapshot} from './public/rsi-sync.js';

const ships = new Map([['a',60],['b',110],['c',120],['d',190]].map(([id,msrp])=>[id,{id,name:id.toUpperCase(),msrp}]));
const catalog = {ships:[...ships.values()]};
const coupon = (from,to,price,owned=false,extra={}) => ({from,to,price,owned,type:'WB',variant:'current',
  fromValue:ships.get(from).msrp,toValue:ships.get(to).msrp,...extra});

test('nearby prices are sorted and include the closest lower, matching and higher catalog tiers',()=>{
  const catalog=new Map([['Terrapin',220],['Defender',220],['Gladius',90],['Old',219],['Soon',null],['Zero',0],
    ['Lower',210.5],['Upper',230],['Higher',250],['Terrapin Medic',220],['Also below',210.5],['Also above',230]]
    .map(([id,msrp])=>[id,{id,name:id,msrp,archived:id==='Old'}]));
  const rows=nearbyShips(catalog,'Terrapin');
  assert.deepEqual(rows.map(({ship,difference})=>[ship.id,difference]),[
    ['Also below',-9.5],['Lower',-9.5],['Terrapin Medic',0],['Defender',0],['Also above',10],['Upper',10]
  ]);
  assert.equal(nearbyShips(catalog,'Terrapin Medic').find(row=>!row.difference).ship.id,'Terrapin');
  assert.deepEqual(nearbyShips(catalog,'Soon'),[]);
  assert.deepEqual(nearbyShips(catalog,'Zero'),[]);
  assert.deepEqual(nearbyShips(catalog,'Higher').map(item=>item.difference),[-20,-20]);
  assert.deepEqual(nearbyShips(catalog,'Gladius').map(item=>item.difference),[120.5,120.5]);
});

test('clicking a model shows its actual incoming leg, nearby prices preview upward and peers use the same slot',()=>{
  const local=new Map([...ships,['alt',{id:'alt',name:'Peer',msrp:110}],['other',{id:'other',name:'Other',msrp:60}]]);
  const state=freshChain();
  joinTicket(state,local,coupon('a','b',8));joinTicket(state,local,coupon('b','d',65));
  const view=projectChain(state,local,[],[{from:'a',to:'b',price:5,type:'WB',quantity:1}]);
  const snapshot=structuredClone(view);
  assert.equal(shipLeg(view,'a').ticket.price,5);
  assert.deepEqual(shipLeg(view,'b'),shipLeg(view,'a'));
  assert.equal(shipLeg(view,'d').ticket.price,65);
  assert.deepEqual(comparisonLeg(view,local,'b','a'),shipLeg(view,'b'));
  assert.deepEqual(comparisonLeg(view,local,'b','alt'),{from:'a',to:'alt',ticket:null});
  assert.deepEqual(comparisonLeg(view,local,'a','other'),{from:'other',to:'b',ticket:null});
  assert.deepEqual(comparisonLeg(view,local,'b','c'),{from:'b',to:'c',ticket:null});
  assert.deepEqual(comparisonLeg(view,local,'d','c'),{from:'c',to:'d',ticket:null});
  assert.equal(comparisonLeg(view,local,'b','b'),null);
  assert.deepEqual(view,snapshot);
});

test('a same-price alternative for an unpaired ship does not produce a zero-priced upgrade',()=>{
  const local=new Map([...ships,['alt',{id:'alt',name:'Peer',msrp:110}]]);
  for (const target of [true,false]) {
    const view=projectChain({...freshChain(),[target?'target':'start']:'b'},local);
    const pair=ship=>({from:target?'':ship,to:target?ship:'',ticket:null});
    assert.deepEqual(shipLeg(view,'b'),pair('b'));
    assert.deepEqual(comparisonLeg(view,local,'b','alt'),pair('alt'));
  }
});

test('a price comparison retains an actual historical lot even for a flat or reversed price',()=>{
  const ticket=coupon('a','b',5,true);
  const view={nodes:[{id:'a'},{id:'b',coupon:ticket}],route:['a','b']};
  for (const msrp of [110,115]) {
    const repriced=new Map(ships).set('a',{...ships.get('a'),msrp});
    for (const [id,other] of [['a','b'],['b','a']]) {
      assert.deepEqual(comparisonLeg(view,repriced,id,other),{from:'a',to:'b',ticket});
    }
  }
});

test('a waypoint edit retains the Ironclad for both Terrapins in every construction order',()=>{
  const models=new Map([['raft',190],['terrapin',220],['medic',220],['ironclad',600]].map(([id,msrp])=>[id,{id,name:id,msrp}]));
  for (const pairs of [
    [['raft','ironclad'],['raft','terrapin'],['raft','medic']],
    [['raft','terrapin'],['terrapin','ironclad'],['raft','medic']],
    [['raft','terrapin'],['raft','medic'],['medic','ironclad']],
    [['raft','terrapin'],['raft','medic'],['terrapin','ironclad']],
  ]) {
    const state=freshChain();
    for (const [from,to] of pairs) joinTicket(state,models,{from,to,type:'CCU',price:models.get(to).msrp-models.get(from).msrp,owned:false});
    const topology=JSON.stringify(state.relations);
    for (const variant of ['terrapin','medic','terrapin']) {
      const leg=state.tickets.find(row=>row.from==='raft' && row.to===variant);
      assert.ok(selectRelation(state,models,leg.from,leg.to));
      assert.equal(JSON.stringify(state.relations),topology);
      const restored=readChain(models,{getItem:()=>JSON.stringify(state)}), view=projectChain(restored,models);
      assert.deepEqual([view.route,restored.goal,view.original],[['raft',variant,'ironclad'],'ironclad',600]);
      const controls=branchControls(restored,view).controls;
      assert.deepEqual([...controls.keys()],[variant]);assert.deepEqual(new Set(controls.get(variant).map(row=>row.ship)),new Set(['terrapin','medic']));
      assert.ok(!restored.relations.some(row=>row.from==='raft' && row.to==='ironclad'));
      assert.deepEqual(view.alternatives,[]);
    }
  }
});

test('progressive anchors retire spanning quotes and keep two neighbouring model switches independent',()=>{
  const models=new Map(Object.entries({R:190,Y:200,T:220,M:220,X:330,Z:330,I:600}).map(([id,msrp])=>[id,{name:id,msrp}]));
  const state=freshChain(), add=(from,to)=>joinTicket(state,models,{from,to,type:'CCU',owned:false,price:models.get(to).msrp-models.get(from).msrp});
  for (const [from,to] of ['RI','RT','RM','RX','RY','RZ']) add(from,to);
  for (const [from,to,route] of [['Y','T','RYTZI'],['T','X','RYTXI'],['Y','M','RYMXI'],['M','Z','RYMZI']]) {
    assert.ok(selectRelation(state,models,from,to));
    const view=projectChain(state,models);
    assert.equal(view.route.join(''),route);
    assert.deepEqual([...branchControls(state,view).controls.keys()],view.route.slice(2,4));
  }
  const prior=JSON.stringify(state);
  assert.equal(add('R','I'),'covered');assert.equal(JSON.stringify(state),prior);
  const old=JSON.parse(prior);delete old.relations;
  for(const r of old.tickets)r.active=r.from==='R'&&r.to==='I';
  const migrated=readChain(models,{getItem:()=>JSON.stringify(old)});
  assert.ok(!migrated.relations.some(r=>r.from==='R'&&r.to==='I'));
  assert.equal(projectChain(migrated,models).route.length,5);
  assert.deepEqual(readChain(models,{getItem:()=>JSON.stringify(migrated)}),migrated);
});

test('repair a saved split at the Terrapin stop; both models continue through the Railen with their own prices',()=>{
  const models=new Map(Object.entries({aurora:20,raft:190,terrapin:220,medic:220,railen:400,assault:650}).map(([id,msrp])=>[id,{id,name:id,msrp}]));
  const pairs=[
    ['aurora','raft',170],['raft','terrapin',10],['raft','medic',10],
    ['terrapin','assault',355],['medic','railen',180],['railen','assault',175]
  ];
  const inventory=[{from:'terrapin',to:'railen',type:'WB',price:5},{from:'terrapin',to:'assault',type:'WB',price:2}];
  const stock=JSON.stringify(inventory);
  for (const chosen of ['terrapin','medic']) {
    const oldRoute=chosen==='terrapin'?['aurora','raft','terrapin','assault']:['aurora','raft','medic','railen','assault'];
    const active=new Set(oldRoute.slice(1).map((to,i)=>oldRoute[i]+'>'+to));
    const original={start:'aurora',goal:'assault',bases:{},relations:pairs.map(([from,to])=>({from,to})),
      tickets:pairs.map(([from,to,price])=>({id:from+'>'+to,from,to,price,type:price===180?'CCU':'WB',owned:false,
        active:active.has(from+'>'+to)}))};
    const load=plan=>readChain(models,{getItem:()=>JSON.stringify(plan)});
    const state=load(original), inspect=()=>projectChain(state,models,[],inventory);
    assert.deepEqual(inspect().route,['aurora','raft',chosen,'railen','assault']);
    const topology=JSON.stringify(state.relations);
    for(const id of ['terrapin','medic','terrapin']) {
      assert.ok(selectRelation(state,models,'raft',id));
      const view=inspect(),leg=view.nodes.find(n=>n.id==='railen');
      assert.deepEqual(view.route,['aurora','raft',id,'railen','assault']);
      assert.deepEqual([...branchControls(state,view).controls.keys()],[id]);
      assert.deepEqual([leg.coupon.from,leg.coupon.price,leg.owned,view.paid],[id,id==='terrapin'?5:180,id==='terrapin',id==='terrapin'?5:0]);
      assert.deepEqual(view.alternatives,[]);
      assert.equal(JSON.stringify(state.relations),topology);
    }
    assert.ok(!state.relations.some(r=>r.from==='terrapin' && r.to==='assault'));
    assert.ok(state.tickets.some(r=>r.id==='terrapin>assault' && r.price===355 && !r.active));
    assert.deepEqual(load(state),state);
    state.start='terrapin';
    const choices=branchControls(state,inspect()).controls.get('terrapin');
    const next=choices.find(option=>option.ship==='medic');
    assert.ok(selectRelation(state,models,next.from,next.to));
    assert.deepEqual([state.start,inspect().route],['medic',['medic','railen','assault']]);
  }
  assert.equal(JSON.stringify(inventory),stock);
});

test('two confirmed pieces meeting at an equal-value endpoint share their neighbouring stops in either entry order',()=>{
  const models=new Map(ships).set('med',{id:'med',name:'Medic',msrp:110}).set('unused',{id:'unused',name:'Unused',msrp:110});
  for(const pairs of [[['a','b'],['med','d']],[['med','d'],['a','b']]]) {
    const state=freshChain();
    for(const [from,to] of pairs)joinTicket(state,models,{from,to,type:'CCU',price:models.get(to).msrp-models.get(from).msrp});
    assert.deepEqual(projectChain(state,models).route,['a',pairs[1].includes('med')?'med':'b','d']);
    for(const id of ['med','b']) {
      assert.ok(selectRelation(state,models,'a',id));
      const view=projectChain(state,models);
      assert.deepEqual(view.route,['a',id,'d']);
      assert.deepEqual([...branchControls(state,view).controls.keys()],[id]);
    }
    assert.ok(!state.relations.some(r=>r.from==='unused'||r.to==='unused'));
  }
  const saved={...freshChain(),tickets:[{id:'raft',from:'a',to:'b',type:'CCU',price:50,active:true},
    {id:'railen',from:'med',to:'d',type:'WB',price:6,active:true}]};
  const recovered=readChain(models,{getItem:()=>JSON.stringify(saved)});
  assert.deepEqual(projectChain(recovered,models).route,['a','b','d']);
  assert.ok(selectRelation(recovered,models,'a','med'));
  assert.deepEqual(projectChain(recovered,models).route,['a','med','d']);
});

test('changing the model at the accounting start preserves its prefix; a real historical sideways upgrade has two stops',()=>{
  const models=new Map(ships).set('med',{id:'med',name:'Medic',msrp:110});
  const state=freshChain(), add=(from,to,owned=false)=>joinTicket(state,models,{from,to,type:'WB',price:5,owned});
  add('a','b');add('b','d');add('a','med');state.start='med';add('b','c');
  const view=projectChain(state,models);
  assert.deepEqual([state.start,view.route,view.nodes.map(n=>n.id)],['b',['b','c','d'],['a','b','c','d']]);
  assert.deepEqual([...branchControls(state,view).controls.keys()],['b']);

  const serial=freshChain(),stock={from:'b',to:'med',type:'WB',price:3,owned:true};
  joinTicket(serial,models,coupon('a','b',5));joinTicket(serial,models,coupon('b','d',7));joinTicket(serial,models,stock);
  const restored=readChain(models,{getItem:()=>JSON.stringify(serial)}), priced=projectChain(restored,models,[],[stock]);
  assert.deepEqual(priced.route,['a','b','med','d']);
  assert.equal(priced.nodes[2].coupon.price,3);
  assert.equal(branchControls(restored,priced).controls.size,0);
});

test('confirming the Railen onward replaces an inferred backward return but preserves a genuine historical reverse upgrade',()=>{
  const models=new Map(Object.entries({R:190,T:220,M:220,L:400,I:650}).map(([id,msrp])=>[id,{id,name:id,msrp}]));
  const state=freshChain();
  const add=(plan,from,to,owned=false)=>joinTicket(plan,models,{from,to,owned,type:'WB',price:5});
  for (const [from,to] of ['RT','RM','TL','RI','LI']) add(state,from,to);
  for (const model of ['T','M']) {
    assert.ok(selectRelation(state,models,'R',model));
    assert.deepEqual(projectChain(state,models).route,['R',model,'L','I']);
  }
  assert.ok(!state.relations.some(row=>row.from==='I' && row.to==='L'));
  const historical=freshChain();add(historical,'I','L',true);
  const snapshot=JSON.stringify(historical);
  assert.equal(add(historical,'L','I'),'cycle');
  assert.equal(JSON.stringify(historical),snapshot);
});

test('only currently usable same-direction hangar lots can be alternatives or be selected',()=>{
  const state=freshChain();
  joinTicket(state,ships,coupon('a','d',30));joinTicket(state,ships,coupon('a','b',9));
  addTicket(state,coupon('a','b',12,false,{sku:'quoted'}));
  const cheap={from:'a',to:'b',price:3,type:'WB',quantity:2,retained:1};
  const other={from:'a',to:'b',price:6,type:'CCU',id:'pledge',variant:'paint',note:'Blue'};
  const bag=[cheap,other,{from:'a',to:'d',price:1},{...other,status:'buyback'},{...other,id:'used',consumed:1},{from:'b',to:'a',price:2}];
  const snap=JSON.stringify(bag);
  const view=()=>projectChain(state,ships,[],bag);
  let leg=view().nodes[1];
  assert.deepEqual(leg.quotes.map(q=>q.price),[9,12]);
  assert.deepEqual(leg.stockOptions.map(o=>[o.coupon.price,o.quantity]),[[3,1],[6,1]]);
  assert.deepEqual(view().alternatives.map(row=>row.price),[6]);
  const choice=leg.stockOptions[1].key;
  assert.ok(pickInventory(state,leg.coupon,choice,bag));
  assert.equal(view().paid,6);assert.deepEqual(view().route,['a','b','d']);
  assert.equal(projectChain(readChain(ships,{getItem:()=>JSON.stringify(state)}),ships,[],bag).paid,6);
  assert.equal(JSON.stringify(bag),snap);
  other.consumed=1;assert.equal(view().paid,3);assert.deepEqual(view().alternatives,[]);
  assert.equal(pickInventory(state,leg.coupon,choice,bag),false);
  cheap.consumed=1;leg=view().nodes[1];assert.equal(leg.owned,false);assert.equal(leg.coupon.price,9);
});

test('an old truncated fork can recover its unique saved suffix without inventing stock or rewriting storage',()=>{
  const models=new Map(ships).set('alt',{id:'alt',name:'Alt',msrp:110}), before=freshChain();
  addTicket(before,coupon('a','b',5,true,{sku:'27'}));addTicket(before,coupon('b','c',2));addTicket(before,coupon('c','d',8));
  addTicket(before,{from:'a',to:'alt',type:'CCU',price:50});
  delete before.relations; // old book with only quotation rows
  before.branchRoot='a';
  for (const row of before.tickets) row.active=row.to==='alt';
  const saved=JSON.stringify(before), load=()=>readChain(models,{getItem:()=>saved});
  const restored=load();
  assert.deepEqual(projectChain(restored,models).route,['a','alt','c','d']);
  assert.equal(restored.goal,'d');
  assert.equal(projectChain(restored,models).paid,0);
  assert.deepEqual(load(),restored);
  assert.equal(restored.tickets.find(row=>row.sku==='27').price,5);
  const withShortcut=JSON.parse(saved);
  withShortcut.tickets.push({id:'direct',from:'a',to:'d',price:30,active:false});
  assert.deepEqual(projectChain(readChain(models,{getItem:()=>JSON.stringify(withShortcut)}),models).route,['a','alt','c','d']);
  const ambiguous=JSON.parse(saved);
  ambiguous.tickets.push({id:'other-end',from:'a',to:'c',price:6,active:false},{id:'another-goal',from:'b',to:'extra',price:5,active:false});
  models.set('extra',{id:'extra',name:'Other end',msrp:200});
  assert.deepEqual(projectChain(readChain(models,{getItem:()=>JSON.stringify(ambiguous)}),models).route,['a','alt']);
  for (const row of ambiguous.tickets) row.active=['a>b','b>c','c>d'].includes(row.from+'>'+row.to);
  const selectedMain=readChain(models,{getItem:()=>JSON.stringify(ambiguous)});
  assert.deepEqual(projectChain(selectedMain,models).route,['a','b','c','d']);
  assert.equal(selectedMain.relations.some(row=>row.from==='alt'),false);
});

test('a target chosen before the start survives confirming one step or a two-step draft',()=>{
  for (const middle of [false,true]) {
    const state={...freshChain(),target:'d'};
    if (middle) {
      const offers=[coupon('a','b',7),coupon('b','c',4)];
      assert.ok(insertMiddleShip(state,ships,'a','b','c',offers));
    } else assert.equal(joinTicket(state,ships,coupon('a','c',9)),'ready');
    const saved=readChain(ships,{getItem:()=>JSON.stringify(state)});
    const view=projectChain(saved,ships,[],[coupon('c','d',5,true)]);
    assert.deepEqual(view.route,middle?['a','b','c','d']:['a','c','d']);
    assert.deepEqual([saved.goal,view.target,view.nodes.at(-1).coupon.price],['d',null,5]);
  }
});

test('equal-value models occupy the same stop even when its preceding or following step now goes down in price',()=>{
  const models=new Map(ships).set('med',{name:'Medic',msrp:110}).set('low',{name:'Low',msrp:90});
  const plan=freshChain();
  joinTicket(plan,models,coupon('a','b',10));
  joinTicket(plan,models,{from:'b',to:'low',type:'WB',price:3,owned:true});
  joinTicket(plan,models,{from:'low',to:'d',type:'WB',price:5});
  joinTicket(plan,models,{from:'a',to:'med',type:'WB',price:9});
  const view=projectChain(plan,models,[],[{from:'med',to:'low',type:'WB',price:4}]);
  assert.deepEqual([view.route,view.paid,view.pending],[['a','med','low','d'],4,74]);
  models.set('a',{name:'Repriced start',msrp:160});
  const reverse=freshChain();
  joinTicket(reverse,models,{from:'a',to:'b',type:'WB',price:6,owned:true});
  joinTicket(reverse,models,coupon('b','d',12));
  joinTicket(reverse,models,{from:'med',to:'d',type:'WB',price:7});
  const incoming=projectChain(reverse,models,[],[{from:'a',to:'med',type:'WB',price:4}]);
  assert.deepEqual([incoming.route,incoming.paid,incoming.pending],[['a','med','d'],4,167]);
});

test('real endpoint alternatives can switch; extending their last ship gives both a shared destination',()=>{
  const state=freshChain();
  const add=(from,to)=>joinTicket(state,ships,coupon(from,to,6));
  const select=to=>activateTicket(state,state.tickets.find(row=>row.from==='a' && row.to===to).id,ships);
  add('a','b');add('a','c');
  assert.equal(state.goal,'c');
  for (const end of ['b','c']) {
    assert.ok(select(end));assert.deepEqual(projectChain(state,ships).route,['a',end]);
  }
  add('c','d');assert.ok(select('b'));
  assert.deepEqual(projectChain(state,ships).route,['a','b','d']);
  assert.ok(select('c'));assert.deepEqual(projectChain(state,ships).route,['a','c','d']);
});

test('a costly intermediate keeps an unpriced historical return to the goal; an edit that loops is rejected atomically',()=>{
  const models=new Map(ships).set('high',{id:'high',name:'High',msrp:220});
  const fresh=()=>{const s=freshChain();joinTicket(s,models,coupon('a','b',5));joinTicket(s,models,coupon('b','d',6));return s;};
  const step={from:'a',to:'high',type:'WB',owned:false,price:20};
  const state=fresh();
  assert.equal(joinTicket(state,models,step),'branch');
  const stored=JSON.stringify(state);
  for (const stock of [[],[{from:'high',to:'d',type:'WB',owned:true,price:3}]]) {
    const view=projectChain(readChain(models,{getItem:()=>stored}),models,[],stock);
    assert.deepEqual(view.route,['a','high','d']);
    assert.deepEqual([view.pending,view.paid,view.saving],stock.length?[80,3,107]:[null,0,null]);
  }
  const loop=fresh();
  loop.relations.push({from:'d',to:'high'});
  loop.tickets.push({id:'known-continuation',from:'d',to:'high',price:4,type:'CCU',active:false});
  const before=JSON.stringify(loop);
  assert.equal(joinTicket(loop,models,step),'covered');
  assert.equal(JSON.stringify(loop),before);
});

test('the route prices every step from live, usable inventory, including implicit gaps and disappearing units',()=>{
  const state=freshChain(), snapshot=coupon('a','b',4,true,{sku:'old',sourceId:'formerly-held'});
  addTicket(state,snapshot);addTicket(state,coupon('c','d',9));const unchanged=JSON.stringify(state);
  const fleet=[{ship:'a',price:40}];
  assert.deepEqual([projectChain(state,ships,fleet).paid,projectChain(state,ships,fleet).pending],[40,69]);
  const bag=[{from:'a',to:'b',price:0,quantity:2,retained:1,type:'WB',id:'gift'},
    {from:'b',to:'c',price:2.50,type:'WB',id:'in-gap'},
    ...[{enabled:false},{owned:false},{needs_review:true},{kind:'buyback'},{status:'applied'},{quantity:2,consumed:1,retained:1}]
      .map(flags=>({from:'c',to:'d',price:1,...flags})),
    {from:'d',to:'c',price:1},{from:'b',to:'d',price:2}];
  const inventoryBefore=JSON.stringify(bag);
  let view=projectChain(state,ships,fleet,bag);
  assert.deepEqual([view.route,view.paid,view.pending,view.saving],[['a','b','c','d'],42.5,9,138.5]);
  assert.deepEqual(view.nodes.slice(1).map(n=>[n.owned,n.coupon.price,n.gap]),[[true,0,false],[true,2.5,false],[false,9,false]]);
  assert.equal(adjacentLeg(view,'to','b').ticket.sourceId,'in-gap');
  assert.equal(JSON.stringify(state),unchanged);assert.equal(JSON.stringify(bag),inventoryBefore);
  view=projectChain(state,ships,fleet,[...bag,{from:'c',to:'d',price:null,type:'UNKNOWN',quantity:1}]);
  assert.equal(view.nodes.at(-1).owned,true);assert.deepEqual([view.paid,view.pending,view.saving],[null,0,null]);
  const repriced=new Map(ships).set('b',{id:'b',name:'B',msrp:45});
  view=projectChain(state,repriced,fleet,bag);
  assert.equal(view.nodes[1].coupon.price,0);assert.equal(view.nodes[1].stale,false);
  assert.equal(projectChain(state,repriced,fleet,[]).total,null);
});

test('matching prefers the selected pledge or listing, then a known paid cost; model IDs may predate string storage',()=>{
  const models=new Map([['1',{msrp:60}],['2',{msrp:110}]]),state=freshChain();
  joinTicket(state,models,{from:'1',to:'2',type:'WB',price:22,owned:true,sourceId:'42',sku:'paint'});
  const fleet=[{ship:1,price:50}],stock=[
    {from:1,to:2,id:5,price:1},{from:1,to:2,id:42,price:8},{from:'1',to:'2',cig_id:'paint',price:6}
  ];
  const leg=rows=>projectChain(state,models,fleet,rows);
  assert.equal(leg(stock).paid,58);
  assert.equal(leg([stock[0],stock[2]]).paid,56);
  assert.equal(leg([stock[0],{from:1,to:2,price:null}]).paid,51);
  assert.equal(leg([]).pending,50);
  Object.assign(state.tickets[0],{sourceId:null,sku:'',price:11});
  assert.equal(leg([{from:1,to:2,type:'WB',price:2},{from:1,to:2,type:'WB',price:11}]).paid,61);
});

test('same-price models switch on their card, share the next model and keep their own coupon costs',()=>{
  const models=new Map(ships).set('med',{id:'med',name:'Medic',msrp:110});
  const inventory=[{from:'a',to:'b',price:5,type:'WB'},{from:'b',to:'d',price:10,type:'WB'}];
  const state=freshChain();state.start='a';state.bases.a={owned:true,price:40};
  const add=(from,to,price,owned=false)=>joinTicket(state,models,{from,to,price,owned,type:'WB',fromValue:models.get(from).msrp,toValue:models.get(to).msrp});
  add('a','b',5,true);add('b','d',10,true);
  assert.equal(add('a','med',7.25),'branch');
  let view=projectChain(state,models,[],inventory);
  assert.deepEqual(view.route,['a','med','d']);
  assert.deepEqual([view.paid,view.pending,view.saving],[40,87.25,62.75]);
  assert.equal(view.nodes[2].ticket.projectedGap,true);
  const controls=branchControls(state,view);
  assert.deepEqual(controls.controls.get('med').map(option=>option.ship),['b','med']);
  assert.ok(controls.merges.has('d'));
  const switchTo=(from,to)=>activateTicket(state,state.tickets.find(row=>row.from===from&&row.to===to).id);
  switchTo('a','b');view=projectChain(state,models,[],inventory);
  assert.deepEqual([view.route,view.paid,view.pending],[['a','b','d'],55,0]);
  switchTo('a','med');add('med','d',3,true);inventory.push({from:'med',to:'d',type:'WB',price:3});
  assert.equal(state.tickets.some(row=>row.projectedGap),false);
  assert.deepEqual([projectChain(state,models,[],inventory).paid,projectChain(state,models,[],inventory).pending],[43,7.25]);
  const restored=readChain(models,{getItem:()=>JSON.stringify(state)});
  assert.deepEqual(projectChain(restored,models).route,['a','med','d']);
  assert.equal(branchControls(restored,projectChain(restored,models)).controls.get('med').length,2);
});

test('ordered anchors refine a single route, retaining a genuine alternate origin',()=>{
  const models=new Map(ships).set('x',{id:'x',name:'X',msrp:90}).set('y',{id:'y',name:'Y',msrp:60});
  const state=freshChain();state.start='a';
  const add=(from,to,price,owned=false)=>joinTicket(state,models,{from,to,price,owned,type:'CCU'});
  add('a','b',15);add('b','c',5);add('c','d',10);
  add('a','x',8);
  let view=projectChain(state,models);
  assert.deepEqual(view.route,['a','x','b','c','d']);
  assert.equal(branchControls(state,view).controls.size,0);
  assert.deepEqual(rejoinShips(state,models,'x'),['b']);
  assert.equal(add('x','d',12),'covered');
  assert.ok(!state.relations.some(row=>row.from==='x' && row.to==='d'));
  add('y','x',3);
  view=projectChain(state,models);assert.deepEqual(view.route,['y','x','b','c','d']);
  assert.deepEqual([...branchControls(state,view).controls.keys()],['y']);
  assert.ok(selectRelation(state,models,'a','x'));
  assert.deepEqual(projectChain(state,models).route,['a','x','b','c','d']);
  assert.equal(add('d','x',1,true),'cycle');
});

test('a pair spanning an implicit missing connection also preserves the finer route',()=>{
  const state=freshChain();
  joinTicket(state,ships,coupon('a','b',3));joinTicket(state,ships,coupon('c','d',4));
  assert.equal(joinTicket(state,ships,coupon('b','d',7)),'covered');
  const loaded=readChain(ships,{getItem:()=>JSON.stringify(state)}),view=projectChain(loaded,ships);
  assert.deepEqual(view.route,['a','b','c','d']);
  assert.equal(branchControls(loaded,view).controls.size,0);
  assert.equal(view.nodes[2].gapPrice,10);
});

test('switching an equal-value source estimates its own incoming link and one picture offers both forks',()=>{
  const models=new Map(ships).set('med',{id:'med',name:'Medic',msrp:110});
  const inventory=[{from:'a',to:'b',price:2},{from:'b',to:'d',price:4},{from:'med',to:'d',price:3}];
  const state=freshChain();
  const add=(from,to,price,owned=false)=>joinTicket(state,models,{from,to,price,owned,type:'CCU',
    fromValue:models.get(from).msrp,toValue:models.get(to).msrp});
  add('a','b',2,true);add('b','d',4,true);add('med','d',3,true);
  let view=projectChain(state,models,[],inventory);
  assert.deepEqual(view.route,['a','med','d']);
  assert.ok(view.nodes[1].ticket.projectedGap);
  assert.deepEqual([view.paid,view.pending],[3,110]);
  add('a','c',11);
  activateTicket(state,state.tickets.find(row=>row.from==='a'&&row.to==='b').id);
  view=projectChain(state,models,[],inventory);
  assert.deepEqual(view.route,['a','b','c','d']);
  assert.deepEqual(new Set(branchControls(state,view).controls.get('b').map(row=>row.ship)),new Set(['b','med']));
  assert.deepEqual([view.paid,view.pending],[2,140]);
});

test('inserting a ship retains the paid direct coupon and reuses an owned version of a new leg',()=>{
  const state=freshChain();
  addTicket(state,coupon('a','d',7.25,true,{variant:'paint',sku:'123',note:'Blue',baseSelected:true,baseEstimate:55}));
  const direct={...state.tickets[0]};
  addTicket(state,coupon('a','b',15));
  addTicket(state,coupon('a','b',3,true));
  const wb=resolveShipPrice({rows:[{date:'2026-12-01',warbond:170}],selection:{kind:'warbond',origin:'current'}});
  const offers=[...routeCoupons(ships.get('a'),ships.get('b')), ...routeCoupons(ships.get('b'),ships.get('d'),wb)];
  const legs=insertMiddleShip(state,ships,'a','b','d',offers);
  assert.deepEqual(legs.map(row=>[row.owned,row.type,row.price]),[[true,'WB',3],[false,'WB',60]]);
  assert.deepEqual(state.tickets.find(row=>row.id===direct.id),{...direct,active:false});
  assert.deepEqual(projectChain(state,ships).route,['a','b','d']);
  assert.equal(projectChain(state,ships,[],[{from:'a',to:'b',price:3,type:'WB'}]).total,118);
  const stored=JSON.stringify(state);
  assert.equal(insertMiddleShip(state,ships,'a','b','d',offers),null);
  assert.equal(JSON.stringify(state),stored);
  assert.equal(activateTicket(state,direct.id),false);
  assert.deepEqual(projectChain(state,ships).route,['a','b','d']);
});

test('insertion can start an empty chain, then splits only a bracketing leg, with atomic failure',()=>{
  const state=freshChain(), prices=(a,b)=>routeCoupons(ships.get(a),ships.get(b));
  insertMiddleShip(state,ships,'a','b','d',[...prices('a','b'),...prices('b','d')]);
  const first=state.tickets[0].id, stored=JSON.stringify(state);
  const view=projectChain(state,ships);
  assert.deepEqual(middleSpan(view,ships,'a','d','c'),['b','d']);
  for (const middle of ['a','b','d','unknown']) assert.equal(middleSpan(view,ships,'a','d',middle),null);
  assert.equal(insertMiddleShip(state,ships,'a','c','d',prices('b','c')),null);
  assert.equal(JSON.stringify(state),stored);
  insertMiddleShip(state,ships,'a','c','d',[...prices('b','c'),...prices('c','d')]);
  assert.deepEqual(projectChain(state,ships).route,['a','b','c','d']);
  assert.ok(state.tickets.find(row=>row.id===first).active);
});

test('a confirmed two-leg draft can fork an existing route and keep its edited first coupon',()=>{
  const state=freshChain(), old=coupon('a','c',4,true,{sku:'101',variant:'paint'});
  addTicket(state,old);
  const id=state.tickets[0].id;
  const offers=[...routeCoupons(ships.get('a'),ships.get('b')),...routeCoupons(ships.get('b'),ships.get('d'))];
  const custom=coupon('a','b',6.25,false,{variant:'custom'});
  assert.deepEqual(insertMiddleShip(state,ships,'a','b','d',offers,custom).map(row=>row.price),[6.25,80]);
  assert.deepEqual(projectChain(state,ships).route,['a','b','d']);
  const active=state.tickets.find(row=>row.active&&row.to==='b').id;
  activateTicket(state,id,ships);
  assert.deepEqual([projectChain(state,ships).route,projectChain(state,ships,[],[old]).paid],[['a','c'],4]);
  activateTicket(state,active,ships);
  assert.deepEqual(projectChain(state,ships).route,['a','b','d']);
  assert.ok(state.tickets.some(row=>row.price===50&&!row.active));
  assert.ok(state.tickets.some(row=>row.id===id&&row.sku==='101'&&row.owned));
});

test('an older book with alternate models and coupon editions exposes separate branch and version controls',()=>{
  const state=freshChain();
  for (const row of [coupon('a','b',4,true),coupon('a','b',5,true,{sku:'22'}),coupon('a','c',12),coupon('b','d',5,true)]) addTicket(state,row);
  delete state.relations; // pre-relationship single-chain book
  const book=readChainBook(ships,{getItem:key=>key===CHAIN_KEY?JSON.stringify(state):null});
  const saved=book.chains[0], controls=branchControls(saved,projectChain(saved,ships)).controls.get('b');
  assert.deepEqual(controls.map(row=>row.ship),['b','c']);
  selectRelation(saved,ships,controls[1].from,controls[1].to);
  assert.deepEqual(projectChain(saved,ships).route,['a','c','d']);
  activateTicket(saved,saved.tickets.find(row=>row.sku==='22').id);
  assert.deepEqual([projectChain(saved,ships).route,projectChain(saved,ships,[],[coupon('a','b',5,true,{sku:'22'}),coupon('b','d',5,true)]).paid],[['a','b','d'],10]);
});

test('pair arrows follow active coupons and real route gaps, and leave the outer endpoint open',()=>{
 const state=freshChain();
 addTicket(state,coupon('a','b',5,true,{variant:'paint',note:'Blue'}));
 addTicket(state,coupon('a','b',8));
 addTicket(state,coupon('c','d',30));
 const view=projectChain(state,ships,[],[coupon('a','b',5,true,{id:'held-blue',variant:'paint',note:'Blue'})]);
 for(const [side,anchor] of [['from','b'],['to','a']]){
  const {ticket}=adjacentLeg(view,side,anchor);
  assert.equal(ticket.sourceId,'held-blue');assert.equal(ticket.note,'Blue');
  assert.equal(ticket.price,5);
 }
 assert.deepEqual(adjacentLeg(view,'to','b'),{from:'b',to:'c',ticket:null});
 assert.deepEqual(adjacentLeg(view,'from','c'),{from:'b',to:'c',ticket:null});
 assert.deepEqual(adjacentLeg(view,'from','a'),{from:'',to:'a',ticket:null});
 assert.deepEqual(adjacentLeg(view,'to','d'),{from:'d',to:'',ticket:null});
 // A lower, disconnected piece drawn before the accounting start has no link to it.
 state.start='c';
 const separate=projectChain(state,ships);
 assert.deepEqual(adjacentLeg(separate,'to','b'),{from:'b',to:'',ticket:null});
 assert.deepEqual(adjacentLeg(separate,'from','c'),{from:'',to:'c',ticket:null});
});

test('out-of-order coupons connect by model; a missing link is costed at the current CCU difference',()=>{
  const state=freshChain();
  addTicket(state,coupon('c','d',30));addTicket(state,coupon('a','b',5,true));
  // b (110) to c (120) has no coupon: the inventory lacks it, so it is costed as a CCU at 10 (user, 2026-12-09)
  const inventory=[coupon('a','b',5,true)];
  const gapped=projectChain(state,ships,[],inventory);
  assert.deepEqual([gapped.gaps,gapped.route,gapped.pending,gapped.total,gapped.saving,gapped.nodes.map(node=>node.cost)],[1,['a','b','c','d'],100,105,85,[60,65,75,105]]);
  addTicket(state,coupon('b','c',4.95,true));inventory.push(coupon('b','c',4.95,true));
  state.bases.a={owned:true,price:30.05};
  const view=projectChain(state,ships,[],inventory);
  assert.deepEqual(view.nodes.map(node=>node.id),['a','b','c','d']);
  assert.deepEqual(view.nodes.map(node=>[node.cost,node.owned,node.estimated]),[[30.05,true,false],[35.05,true,false],[40,true,false],[70,false,true]]);
  assert.deepEqual([view.paid,view.pending,view.total,view.saving],[40,30,70,120]);
  state.start='c';
  const suffix=projectChain(state,ships,[{ship:'c',price:80}]);
  assert.deepEqual([suffix.paid,suffix.pending,suffix.total,suffix.saving],[80,30,110,80]);
  assert.deepEqual(suffix.nodes.map(node=>node.cost),[null,null,80,110]);
});

test('saved single-chain plans become independent selectable chains, including alternatives and empty drafts',()=>{
  const old=freshChain();
  addTicket(old,coupon('a','b',5,true,{sku:'27'}));
  addTicket(old,coupon('a','b',7,false,{sku:'28'}));
  old.start='a';old.bases.a={owned:true,price:20};
  const saved=new Map([[CHAIN_KEY,JSON.stringify(old)]]),storage={getItem:key=>saved.get(key)};
  const book=readChainBook(ships,storage),first=book.activeId;
  assert.deepEqual(book.chains,[{id:first,...old}]);
  const second=createChain(book);
  addTicket(second,coupon('b','c',3));
  const blank=createChain(book);
  saved.set(CHAIN_BOOK_KEY,JSON.stringify(book));
  const restored=readChainBook(ships,storage);
  assert.equal(restored.activeId,blank.id);
  assert.deepEqual(restored.chains.map(chain=>chain.tickets.length),[2,1,0]);
  assert.equal(projectChain(restored.chains[0],ships,[],[coupon('a','b',5,true,{sku:'27'})]).total,25);
  const firstView=projectChain(restored.chains[0],ships);
  assert.deepEqual(firstView.alternatives,[]);assert.equal(firstView.nodes[1].quotes[0].sku,'28');
  assert.equal(projectChain(restored.chains[1],ships).total,113);
  assert.equal(saved.get(CHAIN_KEY),JSON.stringify(old));
});

test('node costs stop at a repriced coupon and resume from a new accounting start; a missing one is costed',()=>{
  const inventory=[coupon('a','b',0,true)];
  const state=freshChain();state.bases.a={owned:true,price:0};
  addTicket(state,coupon('a','b',0,true));addTicket(state,coupon('c','d',10));
  assert.deepEqual(projectChain(state,ships,[],inventory).nodes.map(node=>node.cost),[0,0,10,20]);
  addTicket(state,coupon('b','c',2.55));
  const repriced=new Map(ships).set('b',{id:'b',msrp:100});
  assert.deepEqual(projectChain(state,repriced,[],inventory).nodes.map(node=>node.cost),[0,0,null,null]);
  state.start='c';state.bases.c={owned:true,price:0};
  assert.deepEqual(projectChain(state,repriced,[],inventory).nodes.map(node=>node.cost),[null,null,0,10]);
});

test('alternatives retain listing identity, restore across reloads and never form loops',()=>{
  const state=freshChain(),first=coupon('a','b',5,true,{sku:'101',note:'Paint A'});
  assert.equal(addTicket(state,first),'ready');
  assert.equal(addTicket(state,first),'duplicate');
  assert.equal(addTicket(state,{...first,sku:'102',note:'Paint B'}),'alternative');
  addTicket(state,coupon('b','c',3));
  assert.equal(activateTicket(state,state.tickets[1].id),true);
  assert.equal(addTicket(state,coupon('c','a',5,true)),'cycle');
  const restored=readChain(ships,{getItem:()=>JSON.stringify(state)});
  assert.deepEqual(restored,state);
  const view=projectChain(restored,ships);
  assert.equal(view.nodes[1].ticket.sku,'102');
  assert.deepEqual(view.alternatives,[]);
  const stocked=projectChain(restored,ships,[],[first,{...first,sku:'102'}]);
  assert.deepEqual(stocked.alternatives.map(row=>row.sku),['101']);
});

test('paid historical coupons keep their price after repricing; unbought offers require review',()=>{
  const repriced=new Map(ships).set('b',{...ships.get('b'),msrp:45});
  const state=freshChain();
  state.bases.a={owned:true,price:60};
  addTicket(state,coupon('a','b',5,true));
  assert.deepEqual([projectChain(state,repriced,[],[coupon('a','b',5,true)]).total,projectChain(state,repriced,[],[coupon('a','b',5,true)]).saving],[65,-20]);
  const planned=freshChain();addTicket(planned,coupon('a','b',5));
  assert.equal(projectChain(planned,repriced).stale,1);
  assert.equal(projectChain(planned,repriced).total,null);
  assert.equal(addTicket(planned,coupon('d','a',5)),'ineligible');
});

test('unknown paid cost, a free ship and unavailable stock have separate outcomes',()=>{
  const inventory=[coupon('a','b',5,true)];
  const state=freshChain();addTicket(state,coupon('a','b',5,true));
  assert.equal(projectChain(state,ships,[{ship:'a',price:null}],inventory).paid,null);
  assert.equal(projectChain(state,ships,[{ship:'a',price:0}],inventory).paid,5);
  assert.equal(projectChain(state,ships,[{ship:'a',price:10},{ship:'a',price:20}],inventory).paid,null);
  assert.equal(projectChain(state,ships,[{ship:'a',price:0,enabled:false}],inventory).paid,5);
  assert.equal(availableUnits({quantity:3,retained:1,consumed:1}),1);
  assert.equal(availableUnits({quantity:1,status:'applied'}),0);
  const selected=freshChain();addTicket(selected,coupon('a','b',5,true,{baseSelected:true,baseEstimate:35}));
  assert.equal(projectChain(selected,ships,[{ship:'a',price:20}],inventory).total,25);
  const unknown=freshChain();addTicket(unknown,coupon('a','b',null,true));
  assert.equal(projectChain(unknown,ships,[],[coupon('a','b',null,true)]).paid,null);
  assert.equal(projectChain(unknown,ships,[],[coupon('a','b',null,true)]).saving,null);
});

test('hangar import and RSI hangar keep an exact historical direction; buybacks stay separate',()=>{
  const input=JSON.stringify([{from:'B',to:'A',price:5,cig_id:'2178',variant:'legacy'},{from:'A',to:'A',price:5}]);
  const imported=importInventory(input,catalog);
  assert.equal(imported.issues.length,1);
  assert.deepEqual([imported.accepted[0].from,imported.accepted[0].to,imported.accepted[0].sku],['b','a','2178']);
  assert.equal(importInventory(input,catalog,{ownedDirections:false}).accepted.length,0);
  const snapshot={schema:1,source:'RSI My Hangar',complete:true,account_hash:'a'.repeat(64),checked_at:new Date().toISOString(),bay:'hangar',
    rows:[{id:'pledge-1',title:'Upgrade - B to A Warbond Edition',pledge:5,items:[]}]};
  const matched=matchRSISnapshot(snapshot,catalog);
  assert.deepEqual(matched.accepted.map(row=>[row.from,row.to,row.price]),[['b','a',5]]);
});

// Changing the start or the target (user's rule, 2026-12-09): a cleared ship takes its own step
// away, a higher start or a lower target cuts the steps beyond it, a lower start or a higher target
// removes nothing, and two ships at one catalog value count as before or after.
test('planEnds cuts a route by catalog value and leaves one link for the planner', () => {
  const ships = new Map([['a',{msrp:60}],['b',{msrp:120}],['c',{msrp:190}],['e',{msrp:60}],['x',{msrp:150}],['d',{msrp:200}]]);
  const leg = (from, to) => ({id: from + '>' + to, from, to, active: true, owned: true, price: 5, type: 'CCU', variant: ''});
  const route = (start, ...legs) => ({...freshChain(), start, tickets: legs.map(([from, to]) => leg(from, to))});
  const abc = route('a', ['a','b'], ['b','c']);
  const ends = (state, side, value) => planEnds(state, ships, side, value);
  const cut = plan => ({steps: plan.steps, kept: plan.kept, link: plan.link, start: plan.start, target: plan.target});
  assert.deepEqual(cut(ends(abc, 'end', '')), {steps:[['b','c']], kept:['a','b'], link:null, start:'a', target:null});
  assert.deepEqual(cut(ends(abc, 'start', '')), {steps:[['a','b']], kept:['b','c'], link:null, start:'b', target:null});
  // a start in the route: everything before it leaves
  assert.deepEqual(cut(ends(abc, 'start', 'b')), {steps:[['a','b']], kept:['b','c'], link:null, start:'b', target:null});
  // a start between two ships of the route: the steps that start at or below it leave, then one link
  assert.deepEqual(cut(ends(abc, 'start', 'x')), {steps:[['a','b'],['b','c']], kept:['x','c'], link:['x','c'], start:'x', target:null});
  // another ship at the start ship's own value counts as before it
  assert.deepEqual(cut(ends(abc, 'start', 'e')), {steps:[['a','b']], kept:['e','b','c'], link:['e','b'], start:'e', target:null});
  // a start above the whole route leaves it alone
  assert.deepEqual(cut(ends(abc, 'start', 'd')), {steps:[['a','b'],['b','c']], kept:['d'], link:null, start:'d', target:null});
  // a target in the route: everything after it leaves
  assert.deepEqual(cut(ends(abc, 'end', 'b')), {steps:[['b','c']], kept:['a','b'], link:null, start:'a', target:null});
  assert.deepEqual(cut(ends(abc, 'end', 'x')), {steps:[['b','c']], kept:['a','b'], link:['b','x'], start:'a', target:null});
  // a higher target removes nothing
  assert.deepEqual(cut(ends(abc, 'end', 'd')), {steps:[], kept:['a','b','c'], link:['c','d'], start:'a', target:null});
  // a route that is one ship so far
  assert.deepEqual(cut(ends(route('a'), 'end', 'c')), {steps:[], kept:['a'], link:['a','c'], start:'a', target:null});
  assert.deepEqual(cut(ends(route('a'), 'start', '')), {steps:[], kept:[], link:null, start:null, target:null});
  assert.deepEqual(cut(ends(route('a'), 'start', 'd')), {steps:[], kept:['d'], link:null, start:'d', target:null});
  // a route of one step: clearing its start leaves the target on its own, clearing its target leaves the start
  const ab = route('a', ['a','b']);
  assert.deepEqual(cut(ends(ab, 'start', '')), {steps:[['a','b']], kept:['b'], link:null, start:null, target:'b'});
  assert.deepEqual(cut(ends(ab, 'end', '')), {steps:[['a','b']], kept:['a'], link:null, start:'a', target:null});
  // a new start below the target left alone links to it
  assert.deepEqual(cut(ends(ab, 'start', 'e')), {steps:[['a','b']], kept:['e','b'], link:['e','b'], start:'e', target:null});
});

test('planEnds works on the coupons of a route that goes through a missing link', () => {
  const ships = new Map([['at',{msrp:60}],['c1',{msrp:125}],['raft',{msrp:190}],['and',{msrp:240}],['cat',{msrp:330}]]);
  const leg = (from, to) => ({id: from + '>' + to, from, to, active: true, owned: false, price: 5, type: 'CCU', variant: ''});
  // two pieces: at → raft and and → cat. The route goes from at through a missing link to and and on to cat.
  const state = {...freshChain(), start: 'at', tickets: [leg('at','raft'), leg('and','cat')]};
  assert.deepEqual(projectChain(state, ships).route, ['at','raft','and','cat']);
  const cut = plan => ({steps: plan.steps, kept: plan.kept, link: plan.link, start: plan.start, target: plan.target});
  // clearing the target removes the coupon that arrives at cat; the rest is the route again
  assert.deepEqual(cut(planEnds(state, ships, 'end', '')), {steps:[['and','cat']], kept:['at','raft'], link:null, start:'at', target:null});
  // clearing the start removes the coupon that leaves at; the route is what is left
  assert.deepEqual(cut(planEnds(state, ships, 'start', '')), {steps:[['at','raft']], kept:['and','cat'], link:null, start:'and', target:null});
  // a target chosen lower removes the coupons that arrive at or above it and leaves one link to it
  assert.deepEqual(cut(planEnds(state, ships, 'end', 'and')), {steps:[['and','cat']], kept:['at','raft'], link:['raft','and'], start:'at', target:null});
  // a start chosen higher keeps the coupons that leave it and drops the rest
  assert.deepEqual(cut(planEnds(state, ships, 'start', 'and')), {steps:[['at','raft']], kept:['and','cat'], link:null, start:'and', target:null});
  // a start chosen at the end of the first piece keeps the target above it and leaves the missing link to price
  assert.deepEqual(cut(planEnds(state, ships, 'start', 'raft')), {steps:[['at','raft']], kept:['raft','and','cat'], link:['raft','and'], start:'raft', target:null});
});

test('a piece that cannot follow the route stays outside it and does not take its target away', () => {
  const ships = new Map([['at',{msrp:60}],['c1',{msrp:125}],['raft',{msrp:190}],['cat',{msrp:330}]]);
  const leg = (from, to) => ({id: from + '>' + to, from, to, active: true, owned: false, price: 5, type: 'CCU', variant: ''});
  const state = {...freshChain(), start: 'at', tickets: [leg('at','raft'), leg('raft','cat'), leg('c1','and')]};
  const view = projectChain(state, ships);
  assert.deepEqual([view.route, view.target, view.original, view.gaps, view.pending, view.total], [['at','raft','cat'], null, 330, 0, 70, 70]);
  // the pieces outside the route carry no cost
  assert.deepEqual(view.nodes.map(node => [node.id, !!node.aside, node.cost]), [['at',false,60],['raft',false,65],['cat',false,70],['c1',true,null],['and',true,null]]);
});

test('a chain keeps the target that waits for its start', () => {
  const ships = new Map([['a', {msrp:60}], ['b', {msrp:120}]]);
  assert.equal(readChain(ships, {getItem: () => JSON.stringify({tickets: [], start: null, target: 'b'})}).target, 'b');
  assert.equal('target' in readChain(ships, {getItem: () => JSON.stringify({tickets: [], start: 'a'})}), false);
  assert.equal('target' in readChain(ships, {getItem: () => JSON.stringify({tickets: [], target: 'zz'})}), false);
  const state = freshChain();
  state.target = 'b';
  const view = projectChain(state, ships);
  // the waiting target is the one ship of the route, shown as the goal
  assert.equal(view.nodes.length, 1);
  assert.equal(view.nodes[0].id, 'b');
  assert.equal(view.nodes[0].waiting, true);
  assert.equal(view.start, 0);
  assert.equal(view.target, 'b');
  assert.equal(view.original, 120);
  assert.equal(view.pending, 120);
  // a start or an active coupon ends the waiting
  state.start = 'a';
  assert.equal(projectChain(state, ships).target, null);
});

test('库存读回保留自定义价、版别和涂装，来源不同的同款券可以独立指定', async()=>{
  const {inventoryLot}=await import('./public/ccu-chain.js');
  const painted={from:'a',to:'b',type:'WB',price:5,sku:'212',variant:'paint',note:'金'.repeat(240)};
  const imported=importInventory(JSON.stringify([
    {...painted,price_basis:'legacy'},{...painted,price_basis:'custom'},
    {...painted,variant:'custom',price_basis:'custom'},{...painted,variant:'recorded'},
    {...painted,variant:'invalid',price_basis:'invalid'}
  ]),catalog);
  const [old,custom,plain,recorded,unclassified]=imported.accepted;
  assert.equal(old.price_basis,'legacy');
  assert.equal(custom.price_basis,'custom');
  assert.equal(plain.variant,'custom');
  assert.equal(recorded.variant,'recorded');
  assert.equal(unclassified.price_basis,undefined);
  assert.equal(unclassified.variant,undefined);
  assert.notEqual(inventoryLot(old).stockKey,inventoryLot(custom).stockKey);
  assert.equal(old.note,painted.note);
  const {upgradeForHangar}=await import('./public/ccu-ticket-desk.js');
  const copy=upgradeForHangar(old);
  assert.equal(copy.note,painted.note);
  assert.equal(copy.price_basis,'legacy');
  assert.equal(copy.sku,'212');
  const roundTrip=importInventory(JSON.stringify([copy]),catalog).accepted[0];
  assert.equal(inventoryLot(roundTrip).stockKey,inventoryLot(old).stockKey);
  assert.equal(upgradeForHangar({...plain,note:''}).note,'');
});

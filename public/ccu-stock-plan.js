import {availableUnits,gapCoupon,inventoryLot,known,projectChain} from './ccu-chain.js';

const cents=value=>Math.round(value*100);
const legKey=({from,to})=>from+'>'+to;
export const stockAllowance=20;

export function stockLots(inventory) {
  const lots=new Map();
  for (const stock of inventory) {
    const quantity=availableUnits(stock);
    if (!quantity) continue;
    const {stockKey:key,coupon}=inventoryLot(stock);
    const prior=lots.get(key);
    if (prior) prior.quantity+=quantity;
    else lots.set(key,{key,coupon,stock,quantity});
  }
  return lots;
}

export function setStockRule(state,lot,rule) {
  const rows=state.stockRows||[];
  const {key,coupon}=lot;
  const saved={key,from:coupon.from,to:coupon.to,type:coupon.type,price:coupon.price,sku:coupon.sku,note:coupon.note,rule};
  state.stockRows=rows.some(row=>row.key===key)?rows.map(row=>row.key===key?saved:row):[...rows,saved];
  state.stockMode??='inventory';
}

// Only fresh, exact RSI upgrade observations can supply a public sale price.
export function currentStockOffers(rows,now=Date.now()) {
  return rows.filter(row=>{
    const age=now-Date.parse(row.checked_at||row.status_checked_at);
    return row.availableNow===true && row.stock!==0 && ['WB','CCU'].includes(row.type) && (!row.currency||row.currency==='USD') &&
      age>=0 && age<86400000 && (!row.sale_end_at||Date.parse(row.sale_end_at)>now) && known(row.price);
  });
}

function routes(state,ships,anchors,lots,offers) {
  const rules=new Map((state.stockRows||[]).map(row=>[row.key,row.rule]));
  const required=[...rules].filter(([,rule])=>rule==='required').map(([key])=>key);
  if (required.some(key=>!lots.has(key))) return {problem:'missing'};
  const bits=new Map(required.map((key,i)=>[key,1n<<BigInt(i)]));
  const all=(1n<<BigInt(required.length))-1n;
  const forcedOut=new Map(),forcedIn=new Map();
  for (const key of required) {
    const {from,to}=lots.get(key).coupon;
    if (forcedOut.has(from)||forcedIn.has(to)) return {problem:'conflict'};
    forcedOut.set(from,key);forcedIn.set(to,key);
  }
  const bannedShips=new Set(state.omitShips),bannedLegs=new Set(state.omitLegs);
  const positions=new Map(anchors.map((id,i)=>[id,i]));
  const ids=new Set(anchors), edges=new Map(), reverse=[];
  const add=edge=>{
    const {from,to,stockKey}=edge, a=ships.get(from), b=ships.get(to);
    if (!a||!b||from===to||bannedShips.has(from)||bannedShips.has(to)||bannedLegs.has(legKey(edge))) return;
    if ((forcedOut.has(from)&&forcedOut.get(from)!==stockKey)||(forcedIn.has(to)&&forcedIn.get(to)!==stockKey)) return;
    if (!edge.owned && (!(b.msrp>a.msrp)||a.archived||b.archived||!known(edge.price))) return;
    ids.add(from);ids.add(to);
    if (!edges.has(from)) edges.set(from,[]);
    edges.get(from).push(edge);
    if (b.msrp<=a.msrp) reverse.push([b.msrp,a.msrp]);
  };
  for (const lot of lots.values()) if (rules.get(lot.key)!=='excluded') add({...lot.coupon,stockKey:lot.key});
  const prices=new Map();
  for (const row of [...offers,...state.tickets]) {
    if (row.owned||row.projectedGap||!known(row.price)||row.currency&&row.currency!=='USD') continue;
    const from=String(row.from),to=String(row.to),a=ships.get(from),b=ships.get(to);
    if (!a||!b||(known(row.fromValue)&&a.msrp!==row.fromValue)||(known(row.toValue)&&b.msrp!==row.toValue)) continue;
    if (row.availableNow && cents(row.price)>=cents(b.msrp)-cents(a.msrp) && a.upgradeable!==false && b.upgradeable!==false) continue;
    const key=from+'>'+to;
    if (!prices.has(key)||row.price<prices.get(key).price) prices.set(key,{...row,from,to,owned:false});
  }
  for (const edge of prices.values()) add(edge);
  // Standard CCUs telescope. Endpoints of real offers and the user's anchors
  // are sufficient to represent every useful regular-price connection.
  for (const from of ids) for (const to of ids) {
    const a=ships.get(from),b=ships.get(to);
    if (a?.upgradeable===false||b?.upgradeable===false||a?.msrp>=1000||b?.msrp>=1000) continue;
    const edge=gapCoupon(ships,from,to);
    if (edge && !(prices.get(legKey(edge))?.price<=edge.price)) add(edge);
  }

  // A repeated model requires a sideways or reverse (owned) upgrade. Track
  // visited models only inside those price intervals so forward paths can merge.
  const risk=new Map();
  for (const id of ids) {
    const price=ships.get(id).msrp;
    if (reverse.some(([lo,hi])=>price>=lo&&price<=hi)) risk.set(id,1n<<BigInt(risk.size));
  }
  const mode=state.stockMode, allowance=mode==='inventory'?stockAllowance*100:0;
  const front=new Map(),queue=[],ends=[];
  const dominates=(a,b)=> (a.risk&b.risk)===a.risk && (a.unknown<b.unknown || a.unknown===b.unknown &&
    (a.total+allowance<b.total || a.total<=b.total && a.cash<=b.cash &&
      (a.total<b.total || a.cash<b.cash || a.held>b.held || a.held===b.held && a.count<=b.count)));
  function accept(label) {
    const key=label.ship+'|'+label.phase+'|'+label.mask;
    const old=front.get(key)||[];
    if (old.some(other=>dominates(other,label))) return;
    const alive=[];
    for (const other of old) { if (dominates(label,other)) other.dead=true; else alive.push(other); }
    alive.push(label);front.set(key,alive);queue.push(label);
  }
  const first=anchors[0], goal=anchors.at(-1);
  accept({ship:first,phase:0,mask:0n,risk:risk.get(first)||0n,total:0,cash:0,unknown:0,held:0,count:0});
  let best;
  for (let cursor=0;cursor<queue.length;cursor++) {
    const label=queue[cursor];
    if (label.dead || best && (label.unknown>best.unknown || label.unknown===best.unknown && label.total>best.total+allowance)) continue;
    if (label.ship===goal) {
      if (label.phase===anchors.length-1 && label.mask===all) {
        ends.push(label);
        if (!best||label.unknown<best.unknown||label.unknown===best.unknown&&label.total<best.total) best=label;
      }
      continue;
    }
    for (const edge of edges.get(label.ship)||[]) {
      const at=positions.get(edge.to),seen=risk.get(edge.to)||0n;
      if (at!=null&&at!==label.phase+1 || (label.risk&seen)!==0n) continue;
      const value=known(edge.price)?cents(edge.price):0;
      accept({ship:edge.to,phase:at??label.phase,mask:label.mask|(bits.get(edge.stockKey)||0n),risk:label.risk|seen,
        total:label.total+value,cash:label.cash+(edge.owned?0:value),unknown:label.unknown+Number(!known(edge.price)),
        held:label.held+Number(edge.owned===true),count:label.count+1,parent:label,edge});
    }
  }
  if (!best) return {problem:required.length?'conflict':'unreachable'};
  const eligible=ends.filter(row=>!row.dead&&row.unknown===best.unknown&&row.total<=best.total+allowance);
  eligible.sort((a,b)=>a.cash-b.cash || a.total-b.total || b.held-a.held || a.count-b.count);
  const steps=[];
  for(let node=eligible[0];node?.edge;node=node.parent) steps.unshift(node.edge);
  return {steps};
}

export function projectStockPlan(state,ships,fleet,inventory,offers=[]) {
  const manual=projectChain(state,ships,fleet,inventory),lots=stockLots(inventory);
  const result={view:manual,manual,lots,used:new Set(),problem:null};
  if (!state.stockMode || manual.route.length<2) return result;
  const {steps,problem}=routes(state,ships,manual.route,lots,offers);
  if (problem) {
    result.problem=problem;
    const anchors=projectChain(state,ships,fleet,[]);
    result.view={...anchors,paid:anchors.base.owned?anchors.base.price:0,pending:null,total:null,saving:null};
    return result;
  }
  const used=steps.filter(step=>step.stockKey).map(step=>step.stockKey);
  const start=manual.route[0];
  const linear={tickets:steps.map((row,i)=>({...row,id:'auto-'+i,active:true})),start,bases:{[start]:manual.base}};
  // Reuse the chain's accounting, including unknown/zero paid prices, using
  // only the lots selected by the solver so an excluded edition cannot return.
  const view=projectChain(linear,ships,fleet,used.map(key=>lots.get(key).stock));
  for (let i=0;i<steps.length;i++) view.nodes[i+1].stockKey=steps[i].stockKey;
  view.nodes=[...manual.nodes.slice(0,manual.start),...view.nodes,...manual.nodes.slice(manual.start+manual.route.length)];
  view.start=manual.start;
  result.view=view;result.used=new Set(used);
  return result;
}

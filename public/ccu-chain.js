// A route describes the ship models the player wants to visit. Saved quotes
// price its steps when the hangar cannot supply them. Money is summed in cents.
export const CHAIN_KEY = 'dsa-ccu-chain-v1';
export const CHAIN_BOOK_KEY = 'dsa-ccu-chains-v2';
export const freshChain = () => ({tickets: [], start: null, bases: {}});
export const availableUnits = row => row.enabled === false || row.owned === false || row.needs_review === true || row.kind === 'buyback' || ['applied','consumed','buyback'].includes(row.status) ? 0 : Math.max(0, (row.quantity ?? 1) - (row.retained ?? 0) - (row.consumed ?? 0));
export const known = value => Number.isFinite(value) && value >= 0;
const cents = value => Math.round(value * 100);
const identicalFields = ['from','to','type','price','owned','variant','price_basis','note','sku','date','sourceId','fromValue','toValue'];

function fromStorage(key, storage) {
  try { return JSON.parse((storage ?? globalThis.localStorage).getItem(key)); } catch { return null; }
}

function restoreChain(data, ships) {
  const chain = freshChain();
  if (!Array.isArray(data?.tickets)) return chain;
  const allowed=Array.isArray(data.relations) ? new Map(data.relations.filter(row=>row && ships.has(row.from) && ships.has(row.to) && row.from!==row.to)
    .map(({from,to})=>[relationKey({from,to}),{from,to}])) : null;
  for (const ticket of data.tickets) {
    if (!ticket || typeof ticket.id !== 'string' || !ships.has(ticket.from) || !ships.has(ticket.to) ||
        ticket.from === ticket.to || !(ticket.price === null || known(ticket.price))) continue;
    if (chain.tickets.some(row => row.id === ticket.id)) continue;
    const active = (!allowed || allowed.has(relationKey(ticket))) && ticket.active !== false && canActivate(chain, ticket) === 'ready';
    chain.tickets.push({...ticket, active});
  }
  chain.start = ships.has(data.start) ? data.start : null;
  if (ships.has(data.branchRoot)) chain.branchRoot = data.branchRoot;
  // A target waiting for its start: the chain view keeps it when the start of a two-ship route is cleared.
  if (ships.has(data.target)) chain.target = data.target;
  for (const [id, base] of Object.entries(data.bases || {})) {
    if (ships.has(id) && base && (known(base.price) || base.price === null)) chain.bases[id] = base;
  }
  if (ships.has(data.goal)) chain.goal=data.goal;
  if (data.stockChoices && typeof data.stockChoices==='object') {
    chain.stockChoices=Object.fromEntries(Object.entries(data.stockChoices).filter(([key,value])=>typeof value==='string' && key.split('>').length===2 && key.split('>').every(id=>ships.has(id))));
  }
  if (['inventory','optimal'].includes(data.stockMode)) chain.stockMode=data.stockMode;
  if (Array.isArray(data.stockRows)) {
    const rows=data.stockRows.filter(row=>row && ships.has(row.from) && ships.has(row.to) && typeof row.key==='string' &&
      ['auto','required','excluded'].includes(row.rule));
    chain.stockRows=[...new Map(rows.map(row=>[row.key,row])).values()];
  }
  if (Array.isArray(data.omitShips)) chain.omitShips=data.omitShips.filter(id=>ships.has(id));
  if (Array.isArray(data.omitLegs)) chain.omitLegs=data.omitLegs.filter(key=>typeof key==='string' && key.split('>').length===2 && key.split('>').every(id=>ships.has(id)));
  if (Array.isArray(data.endChoices)) {
    const ends=[...new Set(data.endChoices.filter(id=>ships.has(id)))];
    if (ends.includes(chain.goal) && ends.length>1) chain.endChoices=ends;
  }
  if (allowed) {
    const quoted=new Set(chain.tickets.map(relationKey));
    chain.relations=[...allowed.values()].filter(row=>quoted.has(relationKey(row)));
  }
  if (Array.isArray(data.modelSlots)) chain.modelSlots=data.modelSlots.filter(Array.isArray);
  if (chain.tickets.length) ensureRelations(chain);
  restoreDestination(chain,ships);
  if (!allowed && chain.tickets.length) {
    const path=projectChain(chain,ships).route, graph=relationGraph(chain);
    // Old books sometimes connected only the selected intermediate model to the
    // common destination. Complete an unextended sibling while migrating the book.
    for (let i=0;i<path.length-2;i++) {
      const siblings=[...(graph.out.get(path[i])?.keys()||[])];
      const nextPrice=ships.get(path[i+1])?.msrp, goalPrice=ships.get(path.at(-1))?.msrp;
      const unfinished=siblings.filter(id=>!path.includes(id) && !graph.out.has(id) && !chain.endChoices?.includes(id) &&
        (ships.get(id)?.msrp===nextPrice || ships.get(id)?.msrp<goalPrice));
      if (!unfinished.length) continue;
      const ends=new Set();
      for (const id of siblings) if (graph.out.has(id)) {
        for (const end of connected(id,graph.out)) if (!graph.out.has(end)) ends.add(end);
      }
      if (ends.size===1 && ends.has(path.at(-1))) {
        for (const id of unfinished) preserveDestination(chain,ships,path[i],id,path);
      }
    }
  }
  if (chain.relations) {
    refineRelations(chain,ships);
    restoreSlotPath(chain,ships);
  }
  return chain;
}

export function readChain(ships, storage) {
  return restoreChain(fromStorage(CHAIN_KEY, storage), ships);
}

export function readChainBook(ships, storage) {
  const data = fromStorage(CHAIN_BOOK_KEY, storage);
  const chains = [];
  for (const row of Array.isArray(data?.chains) ? data.chains : []) {
    if (typeof row?.id !== 'string' || !row.id || !Array.isArray(row.tickets) || chains.some(chain => chain.id === row.id)) continue;
    chains.push({id:row.id, ...restoreChain(row, ships)});
  }
  if (!chains.length) chains.push({id:'first', ...readChain(ships, storage)});
  return {activeId:chains.some(chain => chain.id === data?.activeId) ? data.activeId : chains[0].id, chains};
}

const newId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);

export function createChain(book) {
  const chain = {id:newId(), ...freshChain()};
  book.chains.push(chain);
  book.activeId = chain.id;
  return chain;
}

const conflicts = (a, b) => a.from === b.from || a.to === b.to;
const sameLeg = (a,b) => a.from === b.from && a.to === b.to;
const fieldValue = (row,key) => key === 'price_basis'
  ? row.price_basis ?? (['current','legacy','custom'].includes(row.variant) ? row.variant : null) : row[key] ?? null;
const sameTicket = (a,b) => !!a.projectedGap === !!b.projectedGap && identicalFields.every(key => fieldValue(a,key) === fieldValue(b,key));

// The directed relationship between two models has one place in the route, however
// many price records describe it. Older books stored only those price records.
const relationKey = ({from,to}) => from+'>'+to;
function ensureRelations(state) {
  if (!state.relations) {
    state.relations=[...new Map(state.tickets.map(({from,to})=>[relationKey({from,to}),{from,to}])).values()];
  }
  return state.relations;
}
export function stageChain(state) {
  return {...state,bases:{...state.bases},tickets:state.tickets.map(row=>({...row})),
    relations:(state.relations||ensureRelations({...state})).map(row=>({...row}))};
}
export function removeRelations(state,pairs,includeSlotVariants=false) {
  const removed=new Set(pairs.map(relationKey));
  if (includeSlotVariants) {
    const graph=relationGraph(state);
    for (const {from,to} of pairs) {
      const targets=modelsAtSlot(graph,to);
      for (const origin of modelsAtSlot(graph,from)) {
        for (const target of targets) if (graph.out.get(origin)?.has(target)) removed.add(relationKey({from:origin,to:target}));
      }
    }
  }
  state.relations=ensureRelations(state).filter(row=>!removed.has(relationKey(row)));
  for (const row of state.tickets) if (removed.has(relationKey(row))) row.active=false;
}
function preference(a,b) {
  return Number(!!b.active)-Number(!!a.active) || (b.routeOrder||0)-(a.routeOrder||0) ||
    Number(!!a.projectedGap)-Number(!!b.projectedGap) || Number(!!b.owned)-Number(!!a.owned);
}
function relationGraph(state) {
  const quotes=new Map(), out=new Map(), into=new Map();
  for (const row of state.tickets) {
    const key=relationKey(row),previous=quotes.get(key);
    if (!previous || preference(row,previous)<0) quotes.set(key,row);
  }
  for (const relation of state.relations || quotes.values()) {
    const row=quotes.get(relationKey(relation));
    if (!row) continue;
    if (!out.has(row.from)) out.set(row.from,new Map());
    if (!into.has(row.to)) into.set(row.to,new Map());
    out.get(row.from).set(row.to,row);
    into.get(row.to).set(row.from,row);
  }
  return {out,into,slots:state.modelSlots||[]};
}
function connected(start, ...maps) {
  const seen=new Set([start]), queue=[start];
  for (const id of queue) {
    for (const map of maps) for (const next of map.get(id)?.keys() || []) {
      if (!seen.has(next)) { seen.add(next);queue.push(next); }
    }
  }
  return seen;
}

// Walk in both directions from the chosen coupon, sharing a suffix only at the same model.
// Remember the last used coupon at nested forks without enumerating complete routes.
function selectPath(state, seed, continuation=null, goal=null, previous=[]) {
  const graph=relationGraph(state), last=continuation||seed;
  if (connected(last.to,graph.out).has(seed.from)) return false;
  const component=connected(seed.from,graph.out,graph.into);
  const towardGoal=goal ? connected(goal,graph.into) : null;
  if (towardGoal && !towardGoal.has(last.to)) return false;
  function walk(id,map,field,allowed=null) {
    const result=[],seen=new Set([id]);
    while (map.has(id) && !(allowed && id===goal)) {
      const next=[...map.get(id).values()].sort((a,b)=>Number(previous.includes(b[field]))-Number(previous.includes(a[field])) || preference(a,b)).find(row=>!seen.has(row[field]) && (!allowed || allowed.has(row[field])));
      if (!next) break;
      result.push(next);id=next[field];seen.add(id);
    }
    return result;
  }
  const path=[...walk(seed.from,graph.into,'from').reverse(),seed];
  if (continuation) path.push(continuation);
  path.push(...walk(last.to,graph.out,'to',towardGoal));
  const models=[path[0].from,...path.map(row=>row.to)];
  if (new Set(models).size!==models.length) return false;
  const order=state.tickets.reduce((max,row)=>Math.max(max,row.routeOrder||0),0)+1;
  for (const row of state.tickets) if (component.has(row.from)) {
    if (row.active) row.routeOrder=order;
    row.active=false;
  }
  for (const row of path) { row.active=true;row.routeOrder=order+1; }
  state.branchRoot=models[0];
  rememberDestination(state,models.at(-1));
  keepAccountingStart(state,models);
  return true;
}

// A fork belongs on its first differing model. Reaching the shared destination
// does not create a second switch. Independent origins share a virtual entry.
export function branchControls(state,view) {
  const {out,into}=relationGraph(state), controls=new Map(), merges=new Set();
  const path=view.route;
  const option=(ship,row)=>({ship,from:row.from,to:row.to});
  for (let i=1;i<path.length;i++) {
    const choices=out.get(path[i-1]);
    if (choices?.size>1) controls.set(path[i],[...choices.values()].map(row=>option(row.to,row)));
    if (into.get(path[i])?.size>1) merges.add(path[i]);
  }
  if (path.length>1) {
    const component=connected(path[0],out,into);
    const starts=into.has(path[0]) ? state.modelSlots?.find(slot=>slot.includes(path[0]))||[] :
      [...out.keys()].filter(id=>component.has(id) && !into.has(id));
    if (starts.length>1) controls.set(path[0],starts.filter(id=>out.has(id)).map(id=>
      option(id,out.get(id).get(path[1]) || [...out.get(id).values()].sort(preference)[0])));
  }
  return {controls,merges};
}

// Within a DAG only adjacent anchors are steps. A direct relation subsumed by a
// longer path is removed from the topology. Keep its historical quote independent.
function supersededTargets(choices,out) {
  const redundant=new Set();
  if (choices.size>1) for (const id of choices.keys()) {
    for (const next of connected(id,out)) if (next!==id && choices.has(next)) redundant.add(next);
  }
  return redundant;
}
function retireShortcuts(state) {
  const graph=relationGraph(state), obsolete=[];
  for (const choices of graph.out.values()) {
    for (const id of supersededTargets(choices,graph.out)) obsolete.push(choices.get(id));
  }
  if (!obsolete.length) return;
  const selected=obsolete.filter(row=>row.active);
  removeRelations(state,obsolete);
  const {out,into}=relationGraph(state);
  for (const old of selected) {
    const toward=connected(old.to,into);
    let id=old.from;
    const seen=new Set([id]);
    while(id!==old.to) {
      const next=[...(out.get(id)?.values()||[])].sort(preference).find(row=>toward.has(row.to)&&!seen.has(row.to));
      if (!next) break;
      for (const row of state.tickets) if (row.active && conflicts(row,next)) row.active=false;
      next.active=true;
      id=next.to;seen.add(id);
    }
  }
}

// A slot contains only models the player placed at the same stop. Use confirmed
// route relations to recover slots in older books, never the whole ship catalog.
// A historical upgrade between equal-priced models keeps its two distinct stops.
function inheritSlotRelations(state,ships) {
  const {out,into}=relationGraph(state);
  const models=new Set([...out.keys(),...into.keys()]);
  const slotOf=new Map([...models].map(id=>[id,new Set([id])]));
  function reaches(from,to) {
    const seen=new Set([from]);
    for (const slot of seen) for (const id of slot) for (const next of out.get(id)?.keys()||[]) {
      const after=slotOf.get(next);
      if (after===to) return true;
      seen.add(after);
    }
    return false;
  }
  function share(a,b) {
    const first=slotOf.get(a),second=slotOf.get(b);
    if (!first || !second || first===second || reaches(first,second) || reaches(second,first)) return;
    for (const id of second) { first.add(id);slotOf.set(id,first); }
  }
  for (const saved of state.modelSlots||[]) {
    const live=saved.filter(id=>models.has(id));
    for (const id of live.slice(1)) share(live[0],id);
  }
  for (const direction of [out,into]) {
    const ambiguousEnd=id=>[...connected(id,direction)].filter(end=>!direction.has(end)).length>1;
    for (const choices of direction.values()) {
      const prices=new Map();
      for (const id of choices.keys()) {
        const value=ships.get(id)?.msrp;
        if (!(value>0)) continue;
        const peer=prices.get(value);
        // An unfinished legacy fork with several possible destinations gives no
        // evidence of which position its leaf occupied.
        if (peer && (direction.has(id) || !ambiguousEnd(peer)) && (direction.has(peer) || !ambiguousEnd(id))) share(peer,id);
        else prices.set(value,id);
      }
    }
  }
  // Two separately entered pieces can meet at a price before either of the
  // model-specific connections exists, e.g. RAFT → Terrapin, Medic → Railen.
  const boundaries=new Map();
  for (const id of models) {
    if (out.has(id) && into.has(id)) continue;
    const price=ships.get(id)?.msrp;
    if (!(price>0)) continue;
    if (!boundaries.has(price)) boundaries.set(price,{starts:new Set(),ends:new Set()});
    const boundary=boundaries.get(price);
    (out.has(id)?boundary.starts:boundary.ends).add(slotOf.get(id));
  }
  for (const {starts,ends} of boundaries.values()) if (starts.size===1 && ends.size===1) {
    const [start]=starts, [end]=ends;
    const [a]=start, [b]=end;
    if (a!==b && !connected(a,out,into).has(b)) share(a,b);
  }
  const groups=[...new Set(slotOf.values())].filter(group=>group.size>1);
  if (!groups.length && !state.modelSlots) return;
  state.modelSlots=groups.map(group=>[...group].sort()).sort((a,b)=>a[0].localeCompare(b[0]));
  if (!groups.length) return;
  const nextSlots=new Map();
  for (const [from,choices] of out) {
    const slot=slotOf.get(from);
    if (!nextSlots.has(slot)) nextSlots.set(slot,new Set());
    for (const to of choices.keys()) nextSlots.get(slot).add(slotOf.get(to));
  }
  for (const [slot,targets] of nextSlots) {
    const obsolete=supersededTargets(targets,nextSlots);
    for (const target of targets) {
      if (obsolete.has(target) || (slot.size===1 && target.size===1)) continue;
      for (const from of slot) for (const to of target) {
        if (!out.get(from)?.has(to)) planConnection(state,ships,from,to);
      }
    }
  }
}

function keepAccountingStart(state,path) {
  if (!state.start || path.includes(state.start)) return;
  const slot=state.modelSlots?.find(group=>group.includes(state.start));
  state.start=path.find(id=>slot?.includes(id)) || path[0];
}

function refineRelations(state,ships) {
  inheritSlotRelations(state,ships);
  retireShortcuts(state);
}

// Older books can have two active pieces ending and starting on different
// models of one slot. Reconnect the selected model only when the other end is known.
function restoreSlotPath(state,ships) {
  if (!state.modelSlots?.length) return;
  const {out,into,slots}=relationGraph(state),view=projectChain(state,ships),path=view.route;
  if (path.length<2) return;
  const first=path[0],last=path.at(-1);
  const missingBefore=slots.some(slot=>slot.includes(first)) && into.has(first) &&
    ![...into.get(first).values()].some(row=>row.active) && [...connected(first,into)].filter(id=>!into.has(id)).length===1;
  const missingAfter=slots.some(slot=>slot.includes(last)) && out.has(last) && !state.endChoices?.includes(last);
  if (!missingBefore && !missingAfter) return;
  const leaves=missingAfter ? [...connected(last,out)].filter(id=>!out.has(id)) : [last];
  const goal=leaves.includes(state.goal) ? state.goal : leaves.length===1 ? leaves[0] : null;
  const step=out.get(path.at(-2))?.get(last);
  if (goal && step) selectPath(state,step,null,goal,path);
}

function modelsAtSlot(graph,id) {
  return graph.slots.find(group=>group.includes(id))||[id];
}

// Put a confirmed model at its position in the itinerary. A price strictly
// between neighbouring models refines their interval, including equal-value
// variants at either end of it. Equal-value models can occupy the same position.
function placeAnchor(state,ships,path,id,first,last) {
  const value=ships.get(id)?.msrp;
  if (!(value>0)) return false;
  const graph=relationGraph(state);
  for(let i=first;i<=last;i++) {
    const current=path[i],price=ships.get(current)?.msrp;
    if (current===id) return false;
    if (price===value || modelsAtSlot(graph,current).includes(id)) {
      if (connected(current,graph.out).has(id) || connected(id,graph.out).has(current)) continue;
      state.modelSlots=[...(state.modelSlots||[]),[current,id]];
      path[i]=id;
      return true;
    }
    if (i===last || !(price<value && value<ships.get(path[i+1])?.msrp)) continue;
    const right=path[i+1];
    if (!planConnection(state,ships,current,id) || !planConnection(state,ships,id,right)) return false;
    path.splice(i+1,0,id);
    return true;
  }
  return false;
}
function selectModels(state,path,preferred) {
  const graph=relationGraph(state),{out,into}=graph,rows=[];
  for (let i=1;i<path.length;i++) {
    const step=out.get(path[i-1])?.get(path[i]);
    if (!step) return false;
    rows.push(preferred && sameLeg(step,preferred)?preferred:step);
  }
  const component=connected(path[0],out,into);
  let head=path[0];
  const sameStart=state.start && modelsAtSlot(graph,state.start).includes(head);
  const oldIncoming=[...(into.get(state.start)?.values()||[])].find(row=>row.active);
  while (sameStart && into.has(head)) {
    const choices=into.get(head);
    const previous=[...choices.values()].find(row=>row.active) || (head===path[0] && choices.get(oldIncoming?.from));
    if (!previous || rows.includes(previous)) break;
    rows.unshift(previous);
    head=previous.from;
  }
  const order=state.tickets.reduce((max,row)=>Math.max(max,row.routeOrder||0),0)+1;
  for (const row of state.tickets) if (component.has(row.from)) row.active=false;
  for (const row of rows) {row.active=true;row.routeOrder=order;}
  state.branchRoot=rows[0].from;
  keepAccountingStart(state,path);
  rememberDestination(state,path.at(-1));
  return true;
}

export function rejoinShips(state,ships,id) {
  const graph=relationGraph(state), ancestors=connected(id,graph.into);
  const price=ships.get(id)?.msrp;
  if (!(price>0)) return [];
  const outgoing=graph.out.get(id), downstream=connected(id,graph.out);
  return [...connected(id,graph.out,graph.into)].filter(next=>!ancestors.has(next) &&
    (!downstream.has(next) || outgoing?.get(next)?.projectedGap) && ships.get(next)?.msrp>price)
    .sort((a,b)=>ships.get(a).msrp-ships.get(b).msrp || ships.get(a).name.localeCompare(ships.get(b).name));
}

// Move the ship pair one leg along the active chain. Only the priced route has
// navigable gaps; unrelated pieces on the canvas still have their own real coupons.
export function adjacentLeg(view, side, anchor) {
  const previous = side === 'from';
  const connectedEnd = previous ? 'to' : 'from';
  const node = view.nodes.find(node => (node.coupon||node.ticket)?.[connectedEnd]===anchor);
  const ticket = node?.coupon || node?.ticket;
  if (ticket) return {from:ticket.from, to:ticket.to, ticket:ticket.projectedGap?null:ticket};

  const index = view.route.indexOf(anchor);
  const neighbor = index < 0 ? '' : view.route[index + (previous ? -1 : 1)] || '';
  return {from:previous ? neighbor : anchor, to:previous ? anchor : neighbor, ticket:null};
}

// Compare catalog values, never the accumulated cost of reaching a ship.
// Keep every model at the nearest lower and higher price, including ties.
export function nearbyShips(ships,id) {
  const current=ships.get(id),price=current?.msrp;
  if (!known(price) || price<=0) return [];
  const same=[],lower=[],higher=[];
  for (const ship of ships.values()) {
    if (ship.id===id || ship.archived || !known(ship.msrp) || ship.msrp<=0) continue;
    const difference=(cents(ship.msrp)-cents(price))/100;
    const group=difference<0 ? lower : difference>0 ? higher : same;
    if (group.length) {
      const nearest=Math.abs(group[0].difference);
      if (Math.abs(difference)>nearest) continue;
      if (Math.abs(difference)<nearest) group.length=0;
    }
    group.push({ship,difference});
  }
  // Keep the list in price order. Within a tier put related variants
  // nearest the current price, e.g. Terrapin and Terrapin Medic.
  const related=({ship})=>!!current.name && !!ship.name &&
    (current.name.startsWith(ship.name+' ') || ship.name.startsWith(current.name+' '));
  return [...lower,...same,...higher].sort((a,b)=>a.difference-b.difference ||
    (a.difference<0?-1:1)*(Number(related(b))-Number(related(a))) ||
    String(a.ship.name||a.ship.id).localeCompare(b.ship.name||b.ship.id));
}

// A card represents the leg arriving at it. The very first card has only
// its departing leg. A waiting target and a lone start keep their empty side.
export function shipLeg(view,id) {
  const incoming=adjacentLeg(view,'from',id);
  if (incoming.from || view.target===id) return incoming;
  return adjacentLeg(view,'to',id);
}

export function comparisonLeg(view,ships,id,other) {
  const current=ships.get(id), candidate=ships.get(other);
  if (!current || !candidate || candidate.archived || id===other ||
      !(current.msrp>0 && candidate.msrp>0)) return null;
  const incoming=adjacentLeg(view,'from',id),outgoing=adjacentLeg(view,'to',id);
  // An owned historical upgrade still works even after a price reversal.
  if (incoming.from===other && incoming.ticket?.owned) return incoming;
  if (outgoing.to===other && outgoing.ticket?.owned) return outgoing;
  const price=cents(current.msrp), otherPrice=cents(candidate.msrp);
  const preview=(from,to)=>({from,to,ticket:null});
  if (otherPrice<price) return incoming.from===other ? incoming : preview(other,id);
  if (otherPrice>price) return outgoing.to===other ? outgoing : preview(id,other);
  // A same-price model takes the same position, never a fictitious $0 CCU.
  const previous=ships.get(incoming.from),next=ships.get(outgoing.to);
  if (previous?.msrp>0 && previous.msrp<candidate.msrp) return preview(previous.id,other);
  if (next?.msrp>candidate.msrp) return preview(other,next.id);
  return view.target===id || previous ? preview('',other) : preview(other,'');
}

// For a whole route, split only the neighbouring leg that spans the new ship's price.
export function middleSpan(view, ships, from, to, middle) {
  const price = id => ships.get(id)?.msrp;
  const value = price(middle);
  if (!(price(from) > 0 && price(from) < value && value < price(to)) ||
      view.nodes.some(node => node.id === middle)) return null;
  const first = view.route.indexOf(from), last = view.route.indexOf(to);
  const path = first >= 0 && last > first ? view.route.slice(first,last+1) : [from,to];
  for (let i = 1; i < path.length; i++) {
    if (price(path[i-1]) > 0 && price(path[i-1]) < value && value < price(path[i])) return [path[i-1],path[i]];
  }
  return null;
}

// Commit both adjacent relationships together; retire the coarse interval after confirmation.
export function insertMiddleShip(state, ships, from, middle, to, offers, firstChoice=null) {
  const before=projectChain(state,ships);
  const span = middleSpan(before,ships,from,to,middle);
  if (!span) return null;
  [from,to] = span;
  const staged = stageChain(state);
  const direct = staged.tickets.find(row => row.active && row.from === from && row.to === to);
  if (direct) direct.active = false;
  const legs = [];
  for (const [start,end] of [[from,middle],[middle,to]]) {
    const matches=row=>row.from===start && row.to===end;
    staged.tickets=staged.tickets.filter(row=>!row.projectedGap || !matches(row));
    const saved=staged.tickets.filter(matches), prices=offers.filter(matches);
    const choice=(start===from && firstChoice) || saved.find(row=>row.active) || saved.find(row=>row.owned) || saved[0] || prices[0];
    if (!choice || !matches(choice)) return null;
    let leg=saved.find(row=>sameTicket(row,choice));
    if (!leg) {
      if (!['ready','alternative'].includes(addTicket(staged,choice))) return null;
      leg=staged.tickets.at(-1);
    }
    legs.push(leg);
    for (const coupon of prices) addReferenceQuote(staged,coupon);
  }
  const waiting=before.target && before.target!==from && before.target!==to ? before.target : null;
  if (waiting && !planConnection(staged,ships,to,waiting)) return null;
  const path=[...before.route], position=path.indexOf(from);
  const splitsActiveStep=position>=0 && path[position+1]===to;
  if (splitsActiveStep) {
    if (!placeAnchor(staged,ships,path,middle,position,position+1)) return null;
    for (const leg of legs) for (const row of staged.tickets) if (sameLeg(row,leg)) row.active=row===leg;
  } else if (keepBranchLinks(staged,from,routeGaps(before,ships)) || waiting) {
    const goal=waiting || preserveDestination(staged,ships,from,to,before.route,[middle,to]);
    if (!selectPath(staged,legs[0],legs[1],goal)) return null;
  } else for (const row of staged.tickets) {
    if (legs.some(leg=>sameLeg(leg,row))) row.active=legs.includes(row);
  }
  refineRelations(staged,ships);
  if (splitsActiveStep && !selectModels(staged,path,legs[0])) return null;
  Object.assign(state,staged);
  if (before.target) delete state.target;
  rememberDestination(state,projectChain(state,ships).route.at(-1));
  if (direct?.baseSelected && known(direct.baseEstimate) && !state.bases[from]) {
    state.bases[from] = {price:direct.baseEstimate,owned:false};
  }
  return legs;
}

// What a new start or target does to a route (user's rule, 2026-12-09). The route is what the canvas
// shows from the ship it counts from: its ships in display order and the coupons that arrive in it.
// A cleared start or target takes its own coupons away and the route falls back to the coupons left.
// A start chosen higher removes every coupon that leaves a ship at or below it; a target chosen lower
// removes every coupon that arrives at a ship at or above it. A start chosen lower or a target chosen
// higher removes nothing. What is left is projected again, so the answer also holds for a chain with
// gaps. kept is the route afterwards, the new start included and a new target not; start is the
// chain's accounting start afterwards; target is a target left on its own, waiting for a new start.
export function planEnds(state, ships, side, value) {
  const current = projectChain(state, ships);
  const nodes = current.nodes.slice(current.start, current.start + current.route.length);
  const path = nodes.filter(node => !node.waiting).map(node => node.id);
  const edges = nodes.map(node => node.ticket).filter(Boolean);
  const at = id => ships.get(id)?.msrp || 0;
  const steps = edges.filter(edge => !value
    ? edge[side === 'end' ? 'to' : 'from'] === (side === 'end' ? path.at(-1) : path[0])
    : side === 'start' ? edge.from !== value && at(edge.from) <= at(value) : edge.to !== value && at(edge.to) >= at(value));
  const gone = new Set(steps.map(edge => edge.from + '>' + edge.to));
  const rest = state.tickets.filter(row => row.active && !gone.has(row.from + '>' + row.to));
  const start = side === 'start' ? value || null : state.start ?? path[0] ?? null;
  const kept = projectChain({tickets: rest, start, bases: {}}, ships).route;
  // The target outlives a start chosen below it.
  const last = path.at(-1);
  if (side === 'start' && value && last !== value && at(last) > at(value) && !kept.includes(last)) kept.push(last);
  const next = new Map(rest.map(row => [row.from, row.to]));
  const reached = (from, to) => { for (let id = from, guard = 0; id && guard < 200; guard++, id = next.get(id)) if (id === to) return true; return false; };
  // One link is left for the planner to price: from the new start to the first ship it does not reach,
  // or from the last ship before a new target to that target.
  let link = null;
  if (kept.length > 1 && !reached(kept[0], kept[1])) link = [kept[0], kept[1]];
  if (side === 'end' && value && kept.length && !kept.includes(value) && at(kept.at(-1)) < at(value)) link = [kept.at(-1), value];
  // Clearing the start of a route that is one ship long leaves the target on its own, waiting for a new start.
  const target = side === 'start' && !value && !kept.length ? path[1] ?? null : null;
  return {steps: steps.map(edge => [edge.from, edge.to]), remove: steps, kept: target ? [target] : kept, link,
    start: target ? null : kept[0] ?? null, target};
}

// An alternative may replace the outgoing or incoming coupon, but must never
// close a cycle. Leave the user's active route intact until they choose it.
function canActivate(state, ticket) {
  const active = state.tickets.filter(row => row.active && row.id !== ticket.id);
  const next = new Map(active.filter(row => !conflicts(row, ticket)).map(row => [row.from, row.to]));
  for (let id = ticket.to; id; id = next.get(id)) {
    if (id === ticket.from) return 'cycle';
  }
  return active.some(row => conflicts(row, ticket)) ? 'alternative' : 'ready';
}

function validateQuote(input) {
  if (!input.from || !input.to || input.from===input.to ||
      !(known(input.price) || (input.owned && input.price===null))) return 'invalid';
  if (!input.owned && known(input.fromValue) && known(input.toValue) && input.toValue<=input.fromValue) return 'ineligible';
  return null;
}
// Adding another reference price cannot create or activate a ship relationship.
export function addReferenceQuote(state,input) {
  const invalid=validateQuote(input);
  if (invalid) return invalid;
  if (!relationGraph(state).out.get(input.from)?.has(input.to)) return 'covered';
  if (state.tickets.some(row=>sameTicket(row,input))) return 'duplicate';
  state.tickets.push({...input,id:newId(),active:false});
  return 'alternative';
}
export function addTicket(state, input) {
  const invalid=validateQuote(input);
  if (invalid) return invalid;
  const graph=relationGraph(state), existing=graph.out.get(input.from)?.get(input.to);
  if (existing) return addReferenceQuote(state,input);
  if (connected(input.from,graph.out).has(input.to)) return 'covered';
  if (connected(input.to,graph.out).has(input.from)) return 'cycle';
  const saved=state.tickets.find(row=>sameTicket(row,input));
  const status=canActivate(state,input);
  if (status==='cycle') return status;
  const relations=ensureRelations(state);
  if (!relations.some(row=>sameLeg(row,input))) relations.push({from:input.from,to:input.to});
  if (saved) saved.active=status==='ready';
  else state.tickets.push({...input,id:newId(),active:status==='ready'});
  return status;
}

export function selectRelation(state,ships,from,to) {
  const step=relationGraph(state).out.get(from)?.get(to);
  return !!step && activateTicket(state,step.id,ships);
}
export function activateTicket(state, id, ships) {
  const ticket = state.tickets.find(row => row.id === id);
  if (!ticket || !relationGraph(state).out.get(ticket.from)?.has(ticket.to) || canActivate(state, ticket) === 'cycle') return false;
  if (!state.tickets.some(row=>row.active && sameLeg(row,ticket))) {
    const downstream=connected(ticket.to,relationGraph(state).out);
    const goal=downstream.has(state.goal) ? state.goal : state.endChoices?.find(end=>downstream.has(end));
    return selectPath(state,ticket,null,goal,ships?projectChain(state,ships).route:[]);
  }
  for (const row of state.tickets) {
    if (conflicts(row, ticket)) row.active = row === ticket;
  }
  return true;
}

export function gapCoupon(ships,from,to) {
  const start=ships.get(from),target=ships.get(to);
  const a=start?.msrp,b=target?.msrp;
  if (start?.archived || target?.archived || !(a>0 && b>a)) return null;
  return {from,to,type:'CCU',price:(cents(b)-cents(a))/100,owned:false,projectedGap:true,price_basis:'current'};
}

// A missing link is route topology, even if it would take an old, currently
// unbuyable CCU. Its identity survives reloads without creating an inventory item.
function planConnection(state,ships,from,to) {
  if (!from || !to || from===to) return false;
  const graph=relationGraph(state);
  if (graph.out.get(from)?.has(to)) return true;
  if (connected(to,graph.out).has(from)) return false;
  const pairs=ensureRelations(state);
  if (!pairs.some(row=>row.from===from && row.to===to)) pairs.push({from,to});
  if (!state.tickets.some(row=>row.from===from && row.to===to)) {
    const quote=gapCoupon(ships,from,to) || {from,to,type:'CCU',price:null,owned:false,projectedGap:true};
    state.tickets.push({...quote,id:'route:'+from+'>'+to,active:false});
  }
  return true;
}

function rememberDestination(state,goal) {
  state.goal=goal;
  if (!state.endChoices?.includes(goal)) delete state.endChoices;
}

// An edit inside the route keeps its destination. Attach the new model to the
// first compatible stop ahead, retaining the rest of the old itinerary.
function preserveDestination(state,ships,from,to,route,extension=[to]) {
  const goal=route.at(-1);
  if (route.length<2) return null;
  // Once a confirmed tail grows, its former endpoint choices become alternate
  // models at the previous stop. Each gets its own connection into the extension.
  const graph=relationGraph(state);
  const ends=new Set(state.endChoices?.includes(goal) ? state.endChoices : modelsAtSlot(graph,goal));
  if (ends.size>1 && ends.has(from) && !ends.has(to)) {
    for (const end of ends) if (end!==from && !connected(end,graph.out).has(to)) {
      const next=extension.find(id=>ships.get(id)?.msrp>ships.get(end)?.msrp) || to;
      planConnection(state,ships,end,next);
    }
    return null;
  }
  if (from===goal) return null;
  if (state.endChoices?.includes(goal) && state.endChoices.includes(to)) return to;
  const reachable=connected(to,graph.out);
  if (reachable.has(goal)) return goal;
  const savedEnd=state.endChoices?.includes(goal) && state.endChoices.find(id=>reachable.has(id));
  if (savedEnd) return savedEnd;
  const at=route.indexOf(from);
  if (at<0) return null;
  const suffix=route.slice(at+1), ancestors=connected(to,graph.into);
  const value=ships.get(to)?.msrp;
  const sameSlot=value>0 && value===ships.get(suffix[0])?.msrp && suffix.length>1;
  const next=sameSlot ? suffix[1] : suffix.find(id=>!ancestors.has(id) && ships.get(id)?.msrp>value);
  // Replacing the very last model can form another endpoint. An internal
  // replacement still keeps the goal when a missing historical link has no price.
  const rejoin=next || (suffix.length>1 ? goal : null);
  if (rejoin) {
    planConnection(state,ships,to,rejoin);
    return goal;
  }
  if (suffix.length===1) {
    state.endChoices=[...new Set([...(state.endChoices?.includes(goal)?state.endChoices:[]),goal,to])];
    return to;
  }
  return null;
}

function restoreDestination(state,ships) {
  if (!state.goal && !state.branchRoot) return;
  const current=projectChain(state,ships), leaf=current.route.at(-1);
  if (!leaf || leaf===state.goal) return;
  const oldGoal=current.route.indexOf(state.goal);
  const bridge=oldGoal>=0 && current.nodes[current.start+oldGoal+1];
  if (bridge?.gap && !bridge.ticket) return;
  const incoming=state.tickets.find(row=>row.active && row.to===leaf);
  if (!incoming) return;
  const graph=relationGraph(state);
  if (state.goal) {
    if (connected(leaf,graph.out).has(state.goal) || planConnection(state,ships,leaf,state.goal)) {
      selectPath(state,incoming,null,state.goal);
    }
    return;
  }
  // Older books could leave the selected fork at its intermediate model. Only
  // recover a destination when the other saved paths identify one common end.
  const candidates=new Map();
  const distance=id=>Math.abs(ships.get(id)?.msrp-ships.get(leaf)?.msrp);
  for (const sibling of graph.out.get(incoming.from)?.keys()||[]) {
    if (sibling===leaf) continue;
    const visited=connected(sibling,graph.out);
    const sameSlot=graph.out.has(sibling) && distance(sibling)===0;
    for (const end of visited) if (!graph.out.has(end) && (sameSlot || ships.get(end)?.msrp>ships.get(leaf)?.msrp)) {
      const previous=candidates.get(end);
      if (!previous || distance(sibling)<distance(previous)) candidates.set(end,sibling);
    }
  }
  if (candidates.size!==1) return;
  const [[goal,sibling]]=candidates, toward=connected(goal,graph.into);
  const route=[incoming.from,sibling];
  while (route.at(-1)!==goal) {
    const next=[...graph.out.get(route.at(-1)).values()].sort(preference).find(row=>toward.has(row.to)&&!route.includes(row.to));
    if (!next) return;
    route.push(next.to);
  }
  if (preserveDestination(state,ships,incoming.from,leaf,route)) selectPath(state,incoming,null,goal);
}

function routeGaps(view,ships) {
  const nodes=view.nodes.slice(view.start,view.start+view.route.length), gaps=[];
  for (let i=1;i<nodes.length;i++) {
    if (nodes[i].gap && !nodes[i].ticket) gaps.push(gapCoupon(ships,nodes[i-1].id,nodes[i].id));
  }
  return gaps;
}

// Only a fork needs its estimated links stored by model. A linear route keeps
// the existing price-based projection of disconnected pieces.
function keepBranchLinks(state,from,gaps) {
  const extra=gaps.filter(row=>row && !state.tickets.some(saved=>sameLeg(row,saved)));
  const graph=relationGraph({...state,tickets:[...state.tickets,...extra],relations:[...ensureRelations(state),...extra]});
  const component=connected(from,graph.out,graph.into);
  if (![...component].some(id=>graph.out.get(id)?.size>1 || graph.into.get(id)?.size>1)) return false;
  for (const gap of extra) if (component.has(gap.from)) addTicket(state,gap);
  return true;
}

// A pair may span several stops. Its quotation describes that exact pair only;
// it cannot price, replace or bypass the finer intervals inside it.
function refinePair(staged,ships,before,input) {
  const path=[...before.route];
  if (path.length<2 || (path.includes(input.from) && path.includes(input.to))) return null;
  const trial=stageChain(staged);
  for (const gap of routeGaps(before,ships)) if (gap) planConnection(trial,ships,gap.from,gap.to);
  const value=id=>ships.get(id)?.msrp;
  const sharesPosition=id=>before.route.some(other=>other!==id && value(id)>0 && value(other)===value(id)) ||
    staged.modelSlots?.some(group=>group.includes(id) && before.route.some(other=>group.includes(other)));
  for (const id of [input.from,input.to]) {
    if (path.includes(id)) continue;
    const first=id===input.to ? Math.max(0,path.indexOf(input.from)) : 0;
    const to=path.indexOf(input.to),last=id===input.from && to>=0 ? to : path.length-1;
    if (placeAnchor(trial,ships,path,id,first,last)) continue;
    // The shared stop can also be where two pieces meet. Extend through the
    // last confirmed anchor of the old piece instead of replacing that piece.
    if (id===input.to && sharesPosition(input.from) && value(id)>value(path.at(-1)) && planConnection(trial,ships,path.at(-1),id)) path.push(id);
    else if (id===input.from && sharesPosition(input.to) && value(id)<value(path[0]) && planConnection(trial,ships,id,path[0])) path.unshift(id);
    else return null;
  }
  const start=path.indexOf(input.from);
  if (start<0 || path.indexOf(input.to)<=start) return null;
  refineRelations(trial,ships);
  const quote=trial.tickets.find(row=>sameTicket(row,input));
  return selectModels(trial,path,quote) ? trial : null;
}
export function joinTicket(state,ships,input) {
  const staged=stageChain(state);
  // An earlier edit may have left an unpriced return to its then-current goal.
  // An explicit forward step settles that ordering. A confirmed historical
  // reverse relationship still has to pass the ordinary cycle check.
  if (ships.get(input.from)?.msrp<ships.get(input.to)?.msrp) {
    const reverse=relationGraph(staged).out.get(input.to)?.get(input.from);
    if (reverse?.projectedGap && !staged.tickets.some(row=>sameLeg(row,reverse) && !row.projectedGap)) {
      removeRelations(staged,[reverse]);
    }
  }
  const before=projectChain(staged,ships);
  const first=before.route.indexOf(input.from),last=before.route.indexOf(input.to);
  if (first>=0 && last>first+1) return 'covered';
  const active=staged.tickets.find(row=>row.active && sameLeg(row,input));
  if (active && !active.projectedGap) return addTicket(state,input);
  staged.tickets=staged.tickets.filter(row=>!(row.projectedGap && sameLeg(row,input)));
  const result=addTicket(staged,input);
  if (!['ready','alternative','duplicate'].includes(result)) return result;
  const seed=staged.tickets.find(row=>sameTicket(row,input));
  const oldGoal=before.route.at(-1), price=id=>ships.get(id)?.msrp;
  if (before.route.length>1 && price(input.to)>price(oldGoal) && price(input.from)>price(oldGoal) && !before.route.includes(input.to)) {
    const path=[...before.route,input.from,input.to];
    for (let i=1;i<path.length;i++) if (!planConnection(staged,ships,path[i-1],path[i])) return 'cycle';
    refineRelations(staged,ships);
    if (!selectModels(staged,path,seed)) return 'cycle';
    Object.assign(state,staged);
    return 'ready';
  }

  if (before.route.length>1 && price(input.to)>price(oldGoal) && !before.route.includes(input.from) &&
      !before.route.includes(input.to) && price(input.from)>0 && price(input.from)<price(oldGoal)) {
    const extended=stageChain(staged),path=[...before.route];
    for (let i=1;i<path.length;i++) planConnection(extended,ships,path[i-1],path[i]);
    const earlier=price(input.from)<price(path[0]);
    const fits=earlier?planConnection(extended,ships,input.from,path[0]):placeAnchor(extended,ships,path,input.from,0,path.length-1);
    if (earlier && fits) path.unshift(input.from);
    if (fits && planConnection(extended,ships,oldGoal,input.to)) {
      path.push(input.to);
      refineRelations(extended,ships);
      if (selectModels(extended,path)) {Object.assign(state,extended);return 'ready';}
    }
  }
  const prior=relationGraph(state).out.get(input.from)?.get(input.to);
  if (prior && !prior.active && !prior.projectedGap) {
    const goal=preserveDestination(staged,ships,seed.from,seed.to,before.route);
    if (!selectPath(staged,seed,null,goal,before.route)) return 'cycle';
    refineRelations(staged,ships);
    Object.assign(state,staged);
    return 'branch';
  }
  const refined=refinePair(staged,ships,before,input);
  if (refined) {
    Object.assign(state,refined);
    const path=projectChain(state,ships).route;
    return before.route.some(id=>!path.includes(id))?'branch':'ready';
  }
  const gaps=routeGaps(before,ships);
  const end=before.route.indexOf(input.to);
  if (end===0 && !before.route.includes(input.from)) {
    for (const start of modelsAtSlot(relationGraph(state),input.to)) {
      if (start!==input.to) planConnection(staged,ships,input.from,start);
    }
  }
  if (end>0 && (end>1 || before.route.length===2) && !before.route.includes(input.from) &&
      !staged.tickets.some(row=>row.to===input.from)) {
    const value=ships.get(input.from)?.msrp;
    const sameSlot=end>1 && value>0 && value===ships.get(before.route[end-1])?.msrp;
    const preceding=sameSlot ? before.route[end-2] : before.route.slice(0,end).findLast(id=>ships.get(id)?.msrp<value);
    if (preceding && !planConnection(staged,ships,preceding,input.from)) return 'cycle';
  }
  // Link an explicitly added higher piece to the currently selected endpoint.
  if (staged.branchRoot && before.route.length && !staged.tickets.some(row=>row!==seed && conflictsOrTouches(row,seed))) {
    gaps.push(gapCoupon(ships,before.route.at(-1),input.from));
  }
  inheritSlotRelations(staged,ships);
  const branched=keepBranchLinks(staged,input.from,gaps);
  const waiting=before.target && before.target!==input.from && before.target!==input.to ? before.target : null;
  if (waiting && !planConnection(staged,ships,input.to,waiting)) return 'cycle';
  if (branched || waiting) {
    const goal=waiting || preserveDestination(staged,ships,input.from,input.to,before.route);
    if (!selectPath(staged,seed,null,goal)) return 'cycle';
  } else if (result==='duplicate') return result;
  refineRelations(staged,ships);
  Object.assign(state,staged);
  if (before.target) delete state.target;
  rememberDestination(state,projectChain(state,ships).route.at(-1));
  if (!branched) return result;
  const path=projectChain(state,ships).route;
  return before.route.some(id=>!path.includes(id))?'branch':'ready';
}

function conflictsOrTouches(a,b) {
  return a.from===b.from || a.from===b.to || a.to===b.from || a.to===b.to;
}

// Confirm the displayed automatic steps within one manual interval before editing
// one of its generated nodes. Other intervals and unselected branches stay editable.
export function anchorProjectedLeg(state,ships,view,from,to) {
  const manual=projectChain(state,ships).route,path=view.route;
  if (manual.includes(from)&&manual.includes(to)) return true;
  const first=path.indexOf(from),last=path.indexOf(to);
  if (first<0||last!==first+1) return false;
  const before=path.slice(0,first+1).findLastIndex(id=>manual.includes(id));
  const after=path.findIndex((id,i)=>i>=last&&manual.includes(id));
  if (before<0||after<last)return false;
  const staged=stageChain(state),anchors=[...manual];
  for(let i=before+1;i<=after;i++) {
    const a=path[i-1],b=path[i],row=view.nodes[view.start+i].coupon;
    if (!planConnection(staged,ships,a,b))return false;
    if (row&&!row.projectedGap) addReferenceQuote(staged,{...row,id:undefined,active:false});
  }
  anchors.splice(manual.indexOf(path[before])+1,0,...path.slice(before+1,after));
  refineRelations(staged,ships);
  if (!selectModels(staged,anchors))return false;
  Object.assign(state,staged);return true;
}

// A cut belongs to the plan. Retain unrelated model variants and never edit the hangar.
export function removeChainPart(state,ships,part) {
  const before=projectChain(state,ships), path=before.route, id=part.ship;
  const matches=row=>id ? row.from===id||row.to===id : sameLeg(row,part);
  const stored=ensureRelations(state);
  if (id) state.omitShips=[...new Set([...(state.omitShips||[]),id])];
  else state.omitLegs=[...new Set([...(state.omitLegs||[]),relationKey(part)])];
  const sibling=id && state.modelSlots?.find(group=>group.includes(id))?.filter(ship=>ship!==id);
  state.relations=stored.filter(row=>!matches(row));
  state.tickets=state.tickets.filter(row=>!matches(row));
  if (state.stockRows) state.stockRows=state.stockRows.map(row=>matches(row)&&row.rule==='required'?{...row,rule:'excluded'}:row);
  if (state.stockChoices) for (const key of Object.keys(state.stockChoices)) {
    const [from,to]=key.split('>');
    if(matches({from,to}))delete state.stockChoices[key];
  }
  if (id) {
    delete state.bases[id];
    if (state.target===id) state.target=null;
    if (state.modelSlots) state.modelSlots=state.modelSlots.map(group=>group.filter(ship=>ship!==id)).filter(group=>group.length>1);
    if (state.endChoices) state.endChoices=state.endChoices.filter(ship=>ship!==id);
  }
  const at=path.indexOf(id);
  if (id && at>=0) {
    const next=path.filter(ship=>ship!==id);
    if (state.start===id) state.start=null;
    if (state.branchRoot===id) delete state.branchRoot;
    if (next.length>1) {
      const replacement=sibling?.find(ship=>!next.includes(ship) &&
        (!at||state.relations.some(r=>r.from===path[at-1]&&r.to===ship)) &&
        (at===path.length-1||state.relations.some(r=>r.from===ship&&r.to===path[at+1])));
      if (replacement) next.splice(at,0,replacement);
      for(let n=1;n<next.length;n++) planConnection(state,ships,next[n-1],next[n]);
      selectModels(state,next);
    } else if (next.length) {
      if (!at && !state.relations.length) { state.start=null;state.target=next[0]; }
      else state.start=next[0];
    }
  } else if (!id && path.includes(part.from) && !state.start) state.start=path[0];
  delete state.goal;
  const goal=projectChain(state,ships).route.at(-1);
  if(goal)rememberDestination(state,goal);
}

export function allowChainStep(state,{from,to}) {
  if (state.omitLegs) state.omitLegs=state.omitLegs.filter(key=>key!==from+'>'+to);
  if (state.omitShips) state.omitShips=state.omitShips.filter(id=>id!==from&&id!==to);
}

// When an owned upgrade straddles the old endpoint, keep the old branch and
// explicitly select a prefix which reaches the exact source of the owned unit.
export function extendToCoupon(state,ships,coupon) {
  const staged=stageChain(state), path=projectChain(staged,ships).route;
  if (!path.length || path.includes(coupon.to)) return false;
  allowChainStep(staged,coupon);
  const source=path.indexOf(coupon.from);
  const prefix=source>=0?path.slice(0,source+1):path.slice(0,path.findLastIndex(id=>ships.get(id)?.msrp<ships.get(coupon.from)?.msrp)+1);
  if (prefix.at(-1)!==coupon.from) prefix.push(coupon.from);
  if (!prefix.length || !['ready','alternative','duplicate'].includes(addTicket(staged,coupon)))return false;
  const next=[...prefix,coupon.to];
  for (let i=1;i<next.length;i++) if (!planConnection(staged,ships,next[i-1],next[i])) return false;
  if (!selectModels(staged,next,staged.tickets.find(row=>sameTicket(row,coupon))))return false;
  Object.assign(state,staged);
  return true;
}

export function inventoryLot(stock) {
  const coupon={from:String(stock.from),to:String(stock.to),type:stock.pricing_type||stock.type||'UNKNOWN',owned:true,
      price:known(stock.price)?stock.price:null,sku:stock.sku||stock.cig_id||'',sourceId:stock.id??null,
      variant:stock.variant||'',price_basis:stock.price_basis||null,note:stock.note||'',date:stock.date||null,channel:'inventory'};
  const fields=['lot',coupon.type,coupon.price,coupon.sku,coupon.variant,coupon.note,stock.insurance??null];
  // Avoid changing keys for previously saved lots that had no separate price basis.
  if (coupon.price_basis && coupon.price_basis!==coupon.variant) fields.push(coupon.price_basis);
  const key=JSON.stringify(stock.id!=null?['id',String(stock.id)]:fields);
  return {key,coupon,stockKey:JSON.stringify([coupon.from,coupon.to,key])};
}

// Match actual units only in this direction. A plan never takes units out of
// the hangar. A simple route visits a model once, so each pair needs one unit.
export function inventoryOptions(step,inventory,preferred) {
  if (!step) return [];
  function affinity(row) {
    if (step.owned && step.sourceId!=null && row.id!=null && String(step.sourceId)===String(row.id)) return 4;
    if (step.sku && String(step.sku)===String(row.sku||row.cig_id||'')) return 3;
    if (step.variant==='paint' && step.variant===row.variant && step.note===row.note) return 2;
    return step.owned && step.sourceId==null && !step.sku && step.type===(row.pricing_type||row.type) && step.price===row.price ? 1 : 0;
  }
  const lots=new Map();
  for (const stock of inventory) {
    if (String(stock.from)!==String(step.from) || String(stock.to)!==String(step.to)) continue;
    const quantity=availableUnits(stock);
    if (!(quantity>0)) continue;
    const {key,coupon}=inventoryLot(stock);
    if (lots.has(key)) lots.get(key).quantity+=quantity;
    else lots.set(key,{key,coupon,quantity,rank:affinity(stock)});
  }
  return [...lots.values()].sort((a,b)=>Number(b.key===preferred)-Number(a.key===preferred) || b.rank-a.rank ||
    (a.coupon.price??Infinity)-(b.coupon.price??Infinity));
}
export function inventoryCoupon(step,inventory,preferred) {
  return inventoryOptions(step,inventory,preferred)[0]?.coupon || null;
}
export function pickInventory(state,step,key,inventory) {
  if (!step || !inventoryOptions(step,inventory).some(option=>option.key===key)) return false;
  state.stockChoices={...state.stockChoices,[relationKey(step)]:key};
  return true;
}

function baseValue(id, state, fleet, ships, firstTicket) {
  const explicit = state.bases[id];
  if (explicit?.owned) return explicit;
  const owned = fleet.filter(row => id!=null && String(row.ship)===String(id) && availableUnits(row)>0);
  if (owned.length) {
    const costs = new Set(owned.map(row => known(row.price) ? row.price : null));
    return {owned:true, price:costs.size === 1 ? [...costs][0] : null};
  }
  if (explicit) return explicit;
  const price = firstTicket?.baseEstimate ?? ships.get(id)?.msrp;
  return {owned:false, price:known(price) && (price > 0 || firstTicket?.baseEstimate === 0) ? price : null};
}

export function projectChain(state, ships, fleet = [], inventory = []) {
  const graph=relationGraph(state);
  const active=[...graph.out.values()].flatMap(choices=>[...choices.values()].filter(row=>row.active));
  const outgoing = new Map(active.map(row => [row.from, row]));
  const incoming = new Set(active.map(row => row.to));
  const price = id => ships.get(id)?.msrp || 0;
  const byPrice = (a,b) => price(a) - price(b) || a.localeCompare(b);
  const isStale = edge => {
    const from = price(edge.from), to = price(edge.to);
    return !edge.owned && (ships.get(edge.from)?.archived || ships.get(edge.to)?.archived || (to > 0 && from > 0 && to <= from) ||
      (known(edge.fromValue) && from !== edge.fromValue) || (known(edge.toValue) && to !== edge.toValue));
  };
  // A piece is one run of coupons, starting at a ship no coupon arrives at.
  const roots = active.map(row => row.from).filter(id => !incoming.has(id));
  if (state.start && !incoming.has(state.start) && !outgoing.has(state.start)) roots.push(state.start);
  const piece = root => {
    const nodes = [{id:root}];
    for (let edge = outgoing.get(root); edge; edge = outgoing.get(edge.to)) {
      if (edge.projectedGap) {
        const current=gapCoupon(ships,edge.from,edge.to);
        nodes.push({id:edge.to,ticket:{...edge,price:current?.price??null},gap:true,gapPrice:current?.price,stale:!current});
      } else nodes.push({id:edge.to,ticket:edge,stale:isStale(edge)});
    }
    return nodes;
  };
  const pieces = roots.sort(byPrice).map(piece);
  // The route is what the chain counts: from the ship it counts from along its coupons. Where no
  // coupon continues, the next piece that starts above the last ship follows through a missing
  // coupon (user, 2026-12-09: one the inventory lacks is costed at the current CCU difference).
  // Pieces that fit nowhere stay outside the route: those below its first ship are drawn before it,
  // the others after it.
  const branchChosen=!!state.branchRoot && (outgoing.has(state.branchRoot)||incoming.has(state.branchRoot));
  const startAt = pieces.findIndex(nodes => nodes.some(node => node.id === (state.start || state.branchRoot)));
  const route = startAt >= 0 ? pieces.splice(startAt, 1)[0] : pieces.shift() || [];
  const before = route.splice(0, Math.max(0, route.findIndex(node => node.id === state.start)));
  const rest = [];
  // Older books can contain a whole, higher-priced piece saved beyond a fork.
  // Only bridge separate components. Preserve deliberate cuts and alternative endings.
  const component=branchChosen && pieces.length?connected(state.branchRoot,graph.out,graph.into):null;
  for (const nodes of pieces) {
    const end = route.at(-1)?.id;
    const higherPiece=component && !state.endChoices?.length && !state.omitLegs?.length && !component.has(nodes[0].id);
    if ((!branchChosen || higherPiece) && end !== undefined && !state.omitLegs?.includes(end+'>'+nodes[0].id) && price(nodes[0].id) > price(end)) {
      nodes[0] = {...nodes[0], gap:true, gapPrice:price(nodes[0].id) - price(end)};
      route.push(...nodes);
      if (component) for (const id of connected(nodes[0].id,graph.out,graph.into)) component.add(id);
    } else rest.push(nodes);
  }
  // The canvas draws the pieces below the route's first ship, then the route, then the pieces that
  // fit nowhere; every piece after the first starts with a gap marker.
  const first = route[0]?.id;
  const canvas = [];
  const draw = (nodes, extra = {}, mark = true) => nodes.forEach((node, index) => canvas.push(index === 0 && mark && canvas.length ? {...node, gap:true, ...extra} : {...node, ...extra}));
  rest.filter(nodes => first !== undefined && price(nodes[0].id) < price(first)).forEach(nodes => draw(nodes));
  draw(before, {}, false);
  // A route that only has its target shows that ship alone, waiting for its start.
  const waiting = !state.start && !active.length && ships.has(state.target) ? state.target : null;
  if (waiting && !route.length) route.push({id: waiting, gap: false, waiting: true});
  draw(route, {}, false);
  const start = canvas.length - route.length, end = canvas.length;
  rest.filter(nodes => first === undefined || price(nodes[0].id) >= price(first)).forEach(nodes => draw(nodes, {aside:true}));
  const nodes = canvas;
  const suffix = nodes.slice(start + 1, end);
  const base = baseValue(nodes[start]?.id, state, fleet, ships, suffix[0]?.ticket);
  // Node prices represent the accumulated cost from the accounting start. The
  // coupon itself has its own purchase price, including on historical legs.
  let running = known(base.price) ? cents(base.price) : null;
  let projected = !base.owned;
  nodes.forEach((node, index) => {
    if (index > start && index < end) {
      const from=nodes[index-1].id, to=node.id;
      const estimate=()=>gapCoupon(ships,from,to)||{from,to,type:'CCU',owned:false,projectedGap:true,price:null};
      const step=node.ticket||estimate();
      node.stockOptions=inventoryOptions(step,inventory,state.stockChoices?.[relationKey(step)]);
      const stock=node.stockOptions[0]?.coupon;
      node.quotes=state.tickets.filter(row=>sameLeg(row,step) && !row.owned && !row.projectedGap);
      node.quoteId=step.owned ? node.quotes[0]?.id : step.id;
      // Once an imported unit is gone it cannot contribute its old paid cost.
      // The saved quote and the plan IDs stay intact while inventory changes.
      let coupon=stock||step;
      if (!stock && step.owned) {
        coupon=state.tickets.find(row=>sameLeg(row,step) && !row.owned && !row.projectedGap) || estimate();
      }
      node.coupon=coupon;
      node.owned=!!coupon.owned;
      node.gap=!!coupon.projectedGap;
      if (node.gap) node.gapPrice=coupon.price;
      node.stale=node.gap ? !known(coupon.price) : isStale(coupon);
      projected ||= !node.owned;
      running = running !== null && !node.stale && known(coupon.price) ? running + cents(coupon.price) : null;
    }
    node.cost = index >= start && index < end && running !== null ? running / 100 : null;
    node.estimated = index >= start && index < end && projected;
    if (index === start) node.owned = base.owned;
    else if (index<start) node.owned=false;
    else if (index>=end) node.owned = baseValue(node.id, state, fleet, ships, outgoing.get(node.id)).owned;
  });
  const target = route.length > 1 || waiting ? ships.get(nodes[end - 1].id) : null;
  const original = target?.msrp > 0 ? target.msrp : null;
  const gaps = suffix.filter(node => node.gap).length;
  const stale = suffix.filter(node => node.stale).length;
  const costs = [base, ...suffix.map(node => node.coupon)];
  const sum = items => items.every(item => known(item.price)) ? items.reduce((n,item) => n + cents(item.price), 0) / 100 : null;
  const paid = sum(costs.filter(item => item.owned));
  const pending = stale ? null : sum(costs.filter(item => !item.owned));
  const total = known(paid) && known(pending) ? (cents(paid) + cents(pending)) / 100 : null;
  return {nodes, start, route:route.map(node => node.id), base, original, gaps, stale, paid, pending, total,
    saving:known(original) && known(total) ? (cents(original) - cents(total)) / 100 : null,
    estimated:costs.some(item => !item.owned), alternatives:suffix.flatMap(node=>node.stockOptions.slice(1).map(option=>option.coupon)),
    // The target of a route that has no start or coupons yet: it waits for its start.
    target:waiting};
}

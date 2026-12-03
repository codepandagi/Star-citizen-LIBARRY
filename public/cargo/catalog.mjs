// Group only same-name records whose source dimensions AND displayed geometry agree.
// Keep every original UUID so links and saved plans are never silently reassigned.
export function cargoSignature(ship){
 const raw=ship.grids.map(g=>[g.width,g.height,g.length,g.scu,g.external,g.max_scu_box]);
 const layout=ship.referenceLayout||ship.communityLayout;
 const displayed=layout?layout.grids.map(g=>[g.x,g.y,g.z,g.width,g.height,g.length,g.group,g.maxSize]):null;
 return JSON.stringify([ship.name.trim().toLowerCase(),ship.capacity,raw,displayed]);
}
export function groupShips(ships){
 const groups=new Map();
 for(const ship of ships){const key=cargoSignature(ship);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(ship);}
 return [...groups.values()].map(members=>({members,ship:[...members].sort((a,b)=>a.variant.length-b.variant.length)[0]}));
}
export function searchShipGroups(groups,query,currentId){
 const q=query.trim().toLowerCase();
 return groups.filter(g=>g.members.some(s=>[s.zh,s.name,s.manufacturer,s.variant,...s.aliases||[]].join(' ').toLowerCase().includes(q)))
 .map(g=>({...g,ship:g.members.find(s=>s.id===currentId)||g.ship}));
}

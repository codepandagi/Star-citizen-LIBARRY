// Deck-local support surfaces are separate from cargo-grid origins.
// Exploded presentation offsets must never be exported as measured ship heights.
export function buildDecks(grids, layout, room) {
  if (!layout) return [{id:'main',name:'当前实验区',x:-room.w/2,z:-room.l/2,w:room.w,l:room.l,y:0,h:room.h}];
  return layout.decks.map((deck,index)=>{
    const members=grids.filter(g=>deck.groups.includes(g.group));
    if(!members.length) throw Error('甲板没有对应网格');
    const x=Math.min(...members.map(g=>g.x)),z=Math.min(...members.map(g=>g.z));
    const w=Math.max(...members.map(g=>g.x+g.w))-x,l=Math.max(...members.map(g=>g.z+g.l))-z;
    const h=Math.max(...members.map(g=>g.y+g.h));
    // This is a separated diagram, not reconstructed interior clearance.
    const y=index*(Math.max(...grids.map(g=>g.y+g.h))+3.75);
    return {...deck,x:-w/2-1.25,z:-l/2-1.25,w:w+2.5,l:l+2.5,y,h:h+1.25,sourceX:x,sourceZ:z,sourceW:w,sourceL:l};
  });
}
export function deckFor(item,decks){return decks.find(d=>d.id===(item.deck||'main'));}
export function sameDeck(a,b){return (a.deck||'main')===(b.deck||'main');}

export const byLength=(a,b)=>(a.dim?.length??Infinity)-(b.dim?.length??Infinity)||String(a.name).localeCompare(String(b.name));
export const orderedByLength=rows=>[...rows].sort(byLength);

// Repeated ship parameters use the existing single-ship link format.
// Keep exact variants separate even when their price or dimensions match.
export function sandboxShipSelection(ships, names, capacity=Infinity) {
  const catalog=new Map(ships.map(ship=>[ship.name.trim(),ship]));
  const matched=[], missing=[];
  for(const name of new Set(names.map(value=>value.trim()).filter(Boolean))){
    const ship=catalog.get(name);
    if(ship)matched.push(ship);
    else missing.push(name);
  }
  const [host,...others]=matched;
  let edge=(host?.dim.width ?? 0)/2;
  const objects=others.slice(0,capacity).map(ship=>{
    const x=edge+Math.max(2,ship.dim.width*.12)+ship.dim.width/2;
    edge=x+ship.dim.width/2;
    return {ship,x,z:0};
  });
  return {host,objects,missing,overflow:others.length-objects.length};
}
export function hostGroups(ships,unavailable=[]){return ['flight-ready','in-concept','npc'].map(status=>({status,label:status==='npc'?'NPC / 历史尺寸参照':status==='in-concept'?'概念 · 按长度升序':'可飞 · 按长度升序',ships:orderedByLength(ships.filter(s=>s.production_status===status)),unavailable:unavailable.filter(s=>s.production_status===status)}));}
export function hostTransform(value={}){const out={x:0,y:0,z:0,rotation:0,locked:true};for(const key of ['x','y','z']){const n=value[key]??0;if(!Number.isFinite(n)||Math.abs(n)>10000||key==='y'&&n<0)throw Error('基准飞船坐标无效');out[key]=n;}out.locked=value.locked!==false;return out;}

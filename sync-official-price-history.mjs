import fs from'node:fs';
const dir='sources/official-price-history';fs.mkdirSync(dir,{recursive:true});
const old=JSON.parse(fs.readFileSync('sources/ships-sale-verified.json'));
function persist(snapshot){
 const day=snapshot.checked_at.slice(0,10);
 const priorFile=fs.readdirSync(dir).filter(file=>file===`${day}.json`||file.startsWith(`${day}T`)&&file.endsWith('.json')).sort().at(-1);
 if(!priorFile){fs.writeFileSync(`${dir}/${day}.json`,JSON.stringify(snapshot),{flag:'wx'});return;}
 const prior=JSON.parse(fs.readFileSync(`${dir}/${priorFile}`,'utf8'));
 if(Date.parse(prior.checked_at)>=Date.parse(snapshot.checked_at))return;
 const priorShips=new Map(prior.ships.map(ship=>[String(ship.id),ship]));
 const unchanged=priorShips.size===snapshot.ships.length&&snapshot.ships.every(ship=>{
  const oldShip=priorShips.get(String(ship.id));
  return oldShip?.msrp===ship.msrp&&oldShip?.purchasable===ship.purchasable;
 });
 if(unchanged)return;
 const stamp=snapshot.checked_at.replaceAll(':','-');
 fs.writeFileSync(`${dir}/${stamp}.json`,JSON.stringify(snapshot),{flag:'wx'});
}
persist(old);
const query=fs.readFileSync('sources/ships-public-query.graphql','utf8');
async function get(page){const r=await fetch('https://robertsspaceindustries.com/graphql',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operationName:'GetShipList',query,variables:{query:{ships:{all:true},sort:{field:'name',direction:'asc'},limit:30,page}}}),signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('RSI '+r.status);const data=await r.json();if(data.errors||!data.data?.store?.search)throw Error('官网价格目录返回不完整');return data.data.store.search;}
const first=await get(1),rows=[...first.resources];for(let page=2;rows.length<first.totalCount&&page<=20;page++){const data=await get(page);rows.push(...data.resources);}
const unique=[...new Map(rows.map(x=>[String(x.id),x])).values()];if(unique.length!==first.totalCount)throw Error('官网记录不完整，保留已有历史');
const snapshot={checked_at:new Date().toISOString(),source_url:old.source_url,endpoint:old.endpoint,scope:'RSI公开船体MSRP目录；升级差额为推算，不代表WB报价或升级在售',ships:unique};persist(snapshot);
const history=fs.readdirSync(dir).filter(file=>file.endsWith('.json')).sort().map(file=>{
 const data=JSON.parse(fs.readFileSync(`${dir}/${file}`,'utf8'));
 return {checked_at:data.checked_at,source_url:data.source_url,ships:data.ships.map(ship=>({id:String(ship.id),name:ship.name,msrp:ship.msrp/100,purchasable:ship.purchasable}))};
});
const publicFile='public/official-price-history.json',temporary=`${publicFile}.${process.pid}.tmp`;
try{
 fs.writeFileSync(temporary,JSON.stringify({currency:'USD',snapshots:history}),{flag:'wx'});
 fs.renameSync(temporary,publicFile);
}finally{
 fs.rmSync(temporary,{force:true});
}
console.log({verified:unique.length,checked_at:snapshot.checked_at});

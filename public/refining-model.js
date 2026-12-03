export const signedBonus=v=>v==null?'—':`${v>0?'+':''}${v}%`;
export function refineryValue(data,station,code,source='uex'){if(source==='uex')return station.bonuses[code]??null;const profile=data.profiles.find(p=>p.station_id===station.id),mineral=data.minerals.find(m=>m.code===code);return profile&&mineral?profile.bonuses[mineral.name]??null:null;}
export function refineryRank(data,code,source='uex'){return data.stations.map(station=>({station,value:refineryValue(data,station,code,source)})).filter(x=>x.value!=null).sort((a,b)=>b.value-a.value||a.station.name.localeCompare(b.station.name));}

const unknownRegion='未收录星系';
export const refinerySystems=['斯坦顿','尼克斯','派罗'];
export const refineryStationRegion=station=>station.region?.trim()||unknownRegion;

export function refineryStationGroups(data,{region='',query='',mineral='',source='uex'}={}) {
 const groups=new Map(refinerySystems.map(system=>[system,[]]));
 const search=query.trim().toLowerCase();
 for(const station of data.stations) {
  const system=refineryStationRegion(station);
  if(region&&region!==system)continue;
  if(search&&![station.name,station.zh].join(' ').toLowerCase().includes(search))continue;
  if(!groups.has(system))groups.set(system,[]);
  groups.get(system).push(station);
 }
 const unknown=groups.get(unknownRegion);
 if(unknown){groups.delete(unknownRegion);groups.set(unknownRegion,unknown);}
 const order=(a,b)=>{
  if(mineral) {
   const left=refineryValue(data,a,mineral,source)??-Infinity;
   const right=refineryValue(data,b,mineral,source)??-Infinity;
   if(left!==right)return right-left;
  }
  return a.name.localeCompare(b.name);
 };
 return [...groups].filter(([,stations])=>stations.length).map(([system,stations])=>({system,stations:stations.sort(order)}));
}

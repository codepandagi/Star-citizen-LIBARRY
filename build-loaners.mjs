import fs from'node:fs';import{DatabaseSync}from'node:sqlite';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
const ships=db.prepare("SELECT slug,payload FROM details WHERE kind='ships'").all().map(r=>({...JSON.parse(r.payload),slug:r.slug})).filter(s=>!s.wikelo_variant&&!s.pyam_variant);
const norm=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const aliases={
 'Hercules C2':'C2 Hercules','F7C-M Super Hornet':'F7C-M Super Hornet','URSA Rover':'Ursa','Lynx Rover':'Lynx',
 'C8 Pisces':'C8 Pisces','C8X Pisces Expedition':'C8X Pisces Expedition','Genesis Starliner':'Genesis','MPUV Passenger':'MPUV Personnel',
 'Constellation Andromeda':'Constellation Mk IV Andromeda',
 'Constellation Aquila':'Constellation Mk IV Aquila',
 'Constellation Phoenix':'Constellation Mk IV Phoenix',
};
function find(name){const n=norm(aliases[name]||name);return ships.find(s=>norm(s.name)===n)||null;}
const rules={'600i Explorer and Executive':['600i Explorer','600i Executive Edition'],'Carrack / Carrack Expedition':['Carrack','Carrack Expedition'],'Carrack w/ C8X / Carrack Expedition w/C8X':[],'Cyclone Variants':['Cyclone','Cyclone AA','Cyclone MT','Cyclone RC','Cyclone RN','Cyclone TR'],'Fury Variants':['Fury','Fury LX','Fury MX'],'G12 Variants':['G12','G12a','G12r'],'Hull D, E':['Hull D','Hull E'],'Idris-M & P':['Idris-M','Idris-P'],'Pulse (+ LX)':['Pulse','Pulse LX'],'Storm Variants':['Storm','Storm AA'],'X1 (+ Velocity, Force)':['X1','X1 Velocity','X1 Force']};
const table=JSON.parse(fs.readFileSync('sources/loaners/table.json')).slice(1);
const rows=table.map(([name,replacements],i)=>{const names=rules[name]||[name],matches=names.map(find).filter(Boolean);return{id:'loaner-'+i,name,zh:matches.length===1?matches[0].zh:name,manufacturer:matches[0]?.manufacturer||'其它 / Other',ships:matches.map(s=>({name:s.name,zh:s.zh,slug:s.slug})),loaners:replacements.split(',').map(n=>{n=n.trim();const s=find(n);return{name:n,zh:s?.zh||n,slug:s?.slug||null};})};});
const data={...JSON.parse(fs.readFileSync('sources/loaners/provenance.json')),rows};
fs.writeFileSync('public/loaners-data.json',JSON.stringify(data,null,2));
console.log({rows:rows.length,matched:rows.filter(r=>r.ships.length).length,concepts:ships.filter(s=>s.status==='in-concept').map(s=>({name:s.name,matched:rows.some(r=>r.ships.some(x=>x.slug===s.slug))}))});

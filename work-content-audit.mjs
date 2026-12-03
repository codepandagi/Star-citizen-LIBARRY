import {DatabaseSync} from 'node:sqlite';
import {label} from './public/localization.js';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
const count=new Map(), examples={};
for(const row of db.prepare("SELECT kind,slug,payload FROM details WHERE kind IN('ships','items')").all()){
 const x=JSON.parse(row.payload); const walk=(o,d=0)=>{if(!o||typeof o!=='object'||d>4)return;for(const[k,v]of Object.entries(o)){if(!label(k)&&!Array.isArray(o)){count.set(k,(count.get(k)||0)+1);examples[k]??={slug:row.slug,value:JSON.stringify(v)?.slice(0,110)}}walk(v,d+1)}};walk(x.raw);
}
console.log('UNTRANSLATED FIELDS', [...count].sort((a,b)=>b[1]-a[1]).slice(0,110).map(([k,n])=>({k,n,...examples[k]})));
console.log('SAMPLE ITEMS',db.prepare("SELECT slug,json_extract(payload,'$.cat') cat,json_extract(payload,'$.desc') description FROM details WHERE kind='items' LIMIT 5").all());
console.log('SCHEMA',db.prepare('PRAGMA table_info(records)').all().map(x=>x.name));

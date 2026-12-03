import path from 'node:path';
import fs from 'node:fs';
import {readReleaseCatalog} from './official-release-overlay.mjs';
export const compareVersions=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++){const n=(x[i]||0)-(y[i]||0);if(n)return n;}return 0;};
const future=entry=>['committed','tentative'].includes(entry.state);
const verifiedRelease=entry=>{
 try {
  const source=new URL(entry.source_url);
  return source.protocol==='https:'&&source.hostname==='robertsspaceindustries.com'&&
   (entry.state==='released'||entry.state==='archived'||future(entry)||entry.state==='testing'&&entry.channel==='PTU'&&/^\d+$/.test(entry.build));
 }catch{return false;}
};
export function retainReleases(entries,current){
 const verified=entries.filter(verifiedRelease);
 const older=verified.filter(x=>x.state==='released'&&x.version&&compareVersions(x.version,current)<0).sort((a,b)=>compareVersions(b.version,a.version));
 const recent=older.slice(0,2),family=current.split('.').slice(0,2).join('.');
 const baseline=older.find(x=>x.version.endsWith('.0')&&!x.version.startsWith(family+'.')&&!recent.includes(x));
 const tests=verified.filter(x=>x.state==='testing').sort((a,b)=>compareVersions(b.version,a.version)||Number(b.build)-Number(a.build));
 return [...verified.filter(x=>x.state==='released'&&x.version===current),...tests,...recent,...(baseline?[baseline]:[]),...verified.filter(future)];
}
export function releasesApi(root,u){const source=readReleaseCatalog(root);const entries=retainReleases(source.entries,source.current);const id=u.pathname.slice('/api/changes'.length).replace(/^\//,'');if(id)return source.entries.find(x=>x.id===id&&verifiedRelease(x))||null;const q=(u.searchParams.get('q')||'').trim().toLowerCase(),state=u.searchParams.get('state')||'',version=u.searchParams.get('version')||'';const data=entries.filter(x=>(!state||(state==='future'?future(x):x.state===state))&&(!version||x.version===version)&&(!q||JSON.stringify(x).toLowerCase().includes(q)));const n=Number(u.searchParams.get('limit')),limit=Number.isInteger(n)&&n>0?Math.min(n,100):24,pages=Math.max(1,Math.ceil(data.length/limit)),p=Number(u.searchParams.get('page')),page=Math.min(Number.isInteger(p)&&p>0?p:1,pages);return {...source,entries:undefined,data:data.slice((page-1)*limit,page*limit),total:data.length,page,pages,limit,versions:entries.filter(x=>x.state==='released').map(x=>x.version)};}

const wikiUuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
export function linkWikiVersionRows(db, comparison) {
 const rows = comparison?.rows;
 if (!rows?.length) return comparison;
 const valid = rows.filter(row => wikiUuid.test(row.id));
 const ids = kinds => JSON.stringify([...new Set(valid.filter(row => kinds.includes(row.kind)).map(row => row.id.toLowerCase()))]);
 const tables = new Set(db.prepare('SELECT name FROM sqlite_schema WHERE type = ?').all('table').map(row => row.name));
 const entries = new Map();
 function add(kind, uuid, nameZh, entryUrl) {
  const key = kind + ':' + uuid;
  entries.set(key, entries.has(key) ? null : {nameZh, entryUrl});
 }
 const detailIds = ids(['vehicle', 'item']);
 if (detailIds !== '[]' && tables.has('details')) {
  const matches = db.prepare(`
   SELECT kind, slug, lower(json_extract(payload, '$.raw.uuid')) AS uuid, json_extract(payload, '$.zh') AS nameZh
   FROM details
   WHERE kind IN ('ships', 'items')
     AND lower(json_extract(payload, '$.raw.uuid')) IN (SELECT value FROM json_each(?))
     AND coalesce(json_extract(payload, '$.wikelo_variant'), 0) = 0
     AND coalesce(json_extract(payload, '$.pyam_variant'), 0) = 0
  `).all(detailIds);
  for (const row of matches) {
   add(row.kind === 'ships' ? 'vehicle' : 'item', row.uuid, row.nameZh, '/entry/' + encodeURIComponent(row.slug));
  }
 }
 const missionIds = ids(['mission']);
 if (missionIds !== '[]' && tables.has('reward_tasks')) {
  const matches = db.prepare(`
   SELECT id, json_extract(payload, '$.zh') AS nameZh FROM reward_tasks WHERE id IN (SELECT value FROM json_each(?))
  `).all(missionIds);
  for (const row of matches) add('mission', row.id, row.nameZh, '/tasks/' + encodeURIComponent(row.id));
 }
 const blueprintIds = ids(['blueprint']);
 if (blueprintIds !== '[]' && tables.has('reward_blueprints') && tables.has('industry_nodes')) {
  const matches = db.prepare(`
   SELECT b.id, json_extract(b.payload, '$.zh') AS nameZh, n.id AS recipeId
   FROM reward_blueprints b JOIN industry_nodes n ON n.id = json_extract(b.payload, '$.recipe_id')
   WHERE b.id IN (SELECT value FROM json_each(?))
  `).all(blueprintIds);
  for (const row of matches) add('blueprint', row.id, row.nameZh, '/industry/recipe/' + encodeURIComponent(row.recipeId));
 }
 return {...comparison, rows: rows.map(row => {
  const match = entries.get(row.kind + ':' + String(row.id).toLowerCase());
  return match ? {...row, ...match} : row;
 })};
}

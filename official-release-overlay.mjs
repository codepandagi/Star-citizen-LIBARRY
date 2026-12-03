import fs from 'node:fs';
import path from 'node:path';

const fields = value => value && typeof value === 'object' && !Array.isArray(value);
function valid(entry,now) {
 if(!fields(entry)||entry.managed_by!=='officialVersions'||entry.channel!=='PTU'||entry.state!=='testing'||
  !/^\d+$/.test(entry.build)||!/^alpha-\d+-\d+(?:-\d+)?-ptu-\d+$/.test(entry.id)||
  !/^\d+\.\d+(?:\.\d+)?$/.test(entry.version)||!entry.id.endsWith('-'+entry.build)||
  !/^[a-f0-9]{64}$/.test(entry.body_sha256)||!Number.isFinite(Date.parse(entry.checked_at))||Date.parse(entry.checked_at)>now||
  !Array.isArray(entry.sections)||!entry.sections.length||entry.sections.length>30||
  entry.sections.some(s=>!fields(s)||typeof s.body!=='string'||typeof s.body_en!=='string'||s.body.length>200000||s.body_en.length>200000)||
  typeof entry.title!=='string'||typeof entry.title_en!=='string')return false;
 try {const u=new URL(entry.source_url);return u.origin==='https://robertsspaceindustries.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&
  /^\/spectrum\/community\/SC\/forum\/190048\/thread\/[a-z0-9-]+\/\d+$/.test(u.pathname);}catch{return false;}
}

/** Runtime official PTU additions never replace the reviewed LIVE baseline or manual records. */
export function readReleaseCatalog(root,{stateDirectory=process.env.DSA_WIKI_STATE_DIR,now=Date.now()}={}) {
 const base=JSON.parse(fs.readFileSync(path.join(root,'sources/releases/catalog.json'),'utf8'));
 if(!stateDirectory)return base;
 let overlay;
 try {const file=path.join(stateDirectory,'official-releases.json');const stat=fs.lstatSync(file);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>8*1024*1024)return base;
  overlay=JSON.parse(fs.readFileSync(file,'utf8'));}catch{return base;}
 if(overlay?.schema!==1||!Array.isArray(overlay.entries)||overlay.entries.length>200)return base;
 const idCounts=new Map(),buildCounts=new Map();
 for(const e of overlay.entries){if(!fields(e))continue;idCounts.set(e.id,(idCounts.get(e.id)||0)+1);buildCounts.set(e.build,(buildCounts.get(e.build)||0)+1);}
 const entries=[...base.entries],ids=new Set(entries.map(e=>e.id)),builds=new Set(entries.filter(e=>e.channel==='PTU').map(e=>String(e.build)));
 const accepted=overlay.entries.filter(e=>valid(e,now)&&idCounts.get(e.id)===1&&buildCounts.get(e.build)===1&&!ids.has(e.id)&&!builds.has(String(e.build)));
 if(!accepted.length)return base;
 return {...base,entries:[...entries,...accepted],official_versions_checked_at:overlay.checked_at};
}

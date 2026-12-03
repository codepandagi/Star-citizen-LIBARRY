import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {tr} from './public/localization.js';
const db=new DatabaseSync('storage/library.sqlite');
let ships=0,items=0; const profiles={};
const zh=v=>tr(v)==='Unknown'?'未收录':tr(v);
db.exec('BEGIN');
for(const row of db.prepare("SELECT kind,id,slug,payload FROM details WHERE kind IN('ships','items')").all()){
 const x=JSON.parse(row.payload),r=x.raw||{};let changed=false;
 if(x.translation_source?.startsWith('本站')&&x.zh?.includes('w/C8X')){x.zh=x.zh.replace('w/C8X','（含 C8X 双鱼座）');changed=true;}
 if(row.kind==='ships'&&x.description_source?.startsWith('本站')){
  const facts=[`${x.zh||x.name}由${zh(x.manufacturer||r.manufacturer?.name||'Unknown')}制造，资料定位为${zh(x.role||r.focus||'未收录')}。`];
  if(x.crew_min!=null||x.crew_max!=null)facts.push(`船员配置 ${x.crew_min??'未收录'}–${x.crew_max??'未收录'} 人。`);
  if(x.cargo!=null)facts.push(`货运容量 ${x.cargo} SCU。`);
  if(x.status==='in-concept')facts.push('当前属于概念船，尺寸、载荷及配置为规划参数，可能随开发调整。');
  else if(x.status==='flight-ready')facts.push('源状态标记为可飞行，具体配置以所列游戏数据版本为准。');
  x.desc=facts.join('')+'可在下方分类参数中查阅尺寸与航行数据，已收录的装配可在组件、武器与更换对比中查看。';ships++;changed=true;
 }else if(row.kind==='items'&&x.description_source?.startsWith('本站')){
  const facts=[`${x.zh||x.name}属于${zh(x.cat||'装备与物品')}。`],manufacturer=x.mfr||x.manufacturer||r.manufacturer?.name;
  if(manufacturer&&manufacturer!=='Unknown')facts.push(`制造商：${zh(manufacturer)}。`);
  if(r.size!=null)facts.push(`规格 S${r.size}。`);
  if(r.mass>0)facts.push(`质量 ${Number(r.mass.toFixed(3))} kg。`);
  if(r.suit_armor)facts.push('防护类型、适用温度及已收录的储物容量见基本参数。');
  if(r.mining_laser||r.mining_module||r.mining_modifier)facts.push('采矿功率、作用距离及修正效果按源字段分别列示。');
  if(r.iron_sight)facts.push(`瞄具放大倍率${r.iron_sight.zoom_scale??'未收录'}倍，可对照基本参数选择。`);
  if(r.is_craftable===true)facts.push('来源标记可制造；已匹配配方可在制造与获取中查看材料需求。');
  x.desc=facts.join('');items++;changed=true;
 }
 if(!changed)continue;
 db.prepare('UPDATE details SET payload=? WHERE slug=?').run(JSON.stringify(x),row.slug);
 const rec=db.prepare('SELECT payload FROM records WHERE kind=? AND id=?').get(row.kind,row.id);
 if(rec){const y=JSON.parse(rec.payload);y.zh=x.zh;y.desc=x.desc;db.prepare('UPDATE records SET zh=?,payload=?,search=? WHERE kind=? AND id=?').run(x.zh,JSON.stringify(y),[y.name,y.n,y.zh,y.cat,y.manufacturer,y.mfr,y.role,y.desc].filter(Boolean).join(' ').toLowerCase(),row.kind,row.id);}
}
for(const key of ['suit_armor','mining_laser','mining_module','mining_modifier','iron_sight'])profiles[key]=db.prepare("SELECT count(*) n FROM details WHERE kind='items' AND json_type(payload,?)='object'").get('$.raw.'+key).n;
db.exec('COMMIT');db.close();
fs.writeFileSync('sources/content-enrichment-report.json',JSON.stringify({built_at:new Date().toISOString(),ship_overviews:ships,item_overviews:items,structured_profiles:profiles,note:'仅使用已收录字段整理中文概述；不改写来源原文或补造未知参数。'},null,2));
console.log({ships,items,profiles});

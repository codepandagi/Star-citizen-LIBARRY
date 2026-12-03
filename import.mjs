import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
export function rebuild(source, target){
 const read=n=>JSON.parse(fs.readFileSync(path.join(source,'data',n+'.json'),'utf8'));
 fs.mkdirSync(path.dirname(target),{recursive:true});
 const temp=target+'.tmp'; if(fs.existsSync(temp)) fs.unlinkSync(temp);
 const db=new DatabaseSync(temp);
 try{
 db.exec('CREATE TABLE records (kind TEXT,id TEXT,name TEXT,zh TEXT,category TEXT,manufacturer TEXT,status TEXT,version TEXT,price REAL,search TEXT,payload TEXT,PRIMARY KEY(kind,id)); CREATE INDEX facets ON records(kind,category,manufacturer,status,version); CREATE INDEX prices ON records(kind,price); CREATE TABLE meta (key TEXT PRIMARY KEY,value TEXT)');
 const ini=new Map();
 for(const line of fs.readFileSync(path.join(source,'raw','global_full.ini'),'utf8').split(/\r?\n/)){const at=line.indexOf('=');if(at>0) ini.set(line.slice(0,at).replace(/^\uFEFF/,'').toLowerCase(),line.slice(at+1));}
 const raw=JSON.parse(fs.readFileSync(path.join(source,'raw','items_all.json'),'utf8'));
 const rawMap=new Map(raw.map(x=>[x.slug,x]));
 const names=read('i18n_items');let matched=0;
 const insert=db.prepare('INSERT INTO records VALUES (?,?,?,?,?,?,?,?,?,?,?)');
 const counts={}; db.exec('BEGIN');
 for(const [kind,file] of Object.entries({ships:'merged',items:'items',changes:'changes',versions:'versions',worlds:'worlds'})){
 const rows=read(file); counts[kind]=rows.length;
 rows.forEach((original,index)=>{
 const x={...original};let id=String(index+1), name=x.name||x.n||'',zh=x.zh||'',category=x.cat||x.type||x.category||'',manufacturer=x.manufacturer||x.mfr||'',status=x.status||'',version=x.version||'',price=null;
 if(kind==='items'){
 const r=rawMap.get(x.slug); const key=r?.class_name;
 if(!zh&&key){const candidates=[names[key],ini.get(key.toLowerCase()),ini.get((key+'_name').toLowerCase()),ini.get(('item_name'+key).toLowerCase())].filter(v=>v&&/[\u3400-\u9fff]/.test(v)); const unique=[...new Set(candidates)];if(unique.length===1){zh=unique[0];matched++;x.translation_source='global.ini / i18n_items：标识精确匹配';}}
 x.source_url=r?.web_url||null;x.source_updated=r?.updated_at||null;x.game_version=r?.version||null;x.description_language=/[\u3400-\u9fff]/.test(x.desc||'')?'zh-CN':'en';
 }
 if(kind==='ships'){price=typeof x.store_price==='number'?x.store_price:typeof x.rsi_msrp==='number'?x.rsi_msrp/100:null;x.price_usd=price;x.price_source=typeof x.store_price==='number'?'CCU Game 商品报价':'RSI MSRP';x.source_url=x.rsi_url||null;}
 x.zh=zh;x.record_id=id;x.dataset_date='2026-10-23';x.source=x.source||(kind==='ships'?'RSI / star-citizen.wiki / CCU Game':kind==='items'?'star-citizen.wiki / global.ini':kind==='worlds'?'本地星系笔记（待核验）':'RSI Roadmap 本地快照');
 insert.run(kind,id,name,zh,category,manufacturer,status,version,price,[name,zh,category,manufacturer,x.role,x.size_cn,x.desc,x.body].filter(Boolean).join(' ').toLowerCase(),JSON.stringify(x));
 });}
 const coverage={};for(const k of Object.keys(counts))coverage[k]=db.prepare("SELECT count(*) total,sum(CASE WHEN zh<>'' THEN 1 ELSE 0 END) translated FROM records WHERE kind=?").get(k);
 const report={counts,coverage,new_item_translations:matched,imported_at:new Date().toISOString(),dataset_date:'2026-10-23',notice:'本地历史快照，未联网刷新；Roadmap 不等于正式补丁记录。'};
 db.prepare('INSERT INTO meta VALUES (?,?)').run('report',JSON.stringify(report));db.exec('COMMIT');db.close();fs.renameSync(temp,target);return report;
 }catch(e){db.close();if(fs.existsSync(temp))fs.unlinkSync(temp);throw e;}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){console.log(JSON.stringify(rebuild(process.argv[2]||path.resolve('../DSA资料库'),path.resolve('storage/library.sqlite')),null,2));}

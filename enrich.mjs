import {normalizeOffer} from './public/sales-meta.js';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
const source=process.argv[2]||'F:/ASTRBOT/03-项目/DSA资料库';
const read=(folder,name)=>JSON.parse(fs.readFileSync(path.join(source,folder,name+'.json'),'utf8'));
const db=new DatabaseSync('storage/library.sqlite');
const items=new Map(read('raw','items_all').map(x=>[x.slug,x]));
const vehicles=read('raw','vehicles_all');
const rsi=read('raw','rsi_ships_full');const market=read('raw','ccugame_data');
const official=new Map(rsi.map(x=>[x.name,x]));
const wiki=new Map();for(const x of vehicles){if(!wiki.has(x.name)||!x.slug.includes('display'))wiki.set(x.name,x);}
db.exec('CREATE TABLE IF NOT EXISTS details(kind TEXT,id TEXT,slug TEXT UNIQUE,payload TEXT,PRIMARY KEY(kind,id)); CREATE TABLE IF NOT EXISTS ccu(key TEXT PRIMARY KEY,value TEXT); DELETE FROM details; DELETE FROM ccu;');
const update=db.prepare('UPDATE records SET payload=?,price=? WHERE kind=? AND id=?');const detail=db.prepare('INSERT INTO details VALUES(?,?,?,?)');
const catalog=[];
const seen=new Map();
db.exec('BEGIN');
for(const row of db.prepare('SELECT kind,id,payload FROM records').all()){
 const x=JSON.parse(row.payload),kind=row.kind;let raw=null;
 if(kind==='ships')raw=wiki.get(x.name)||null;if(kind==='items')raw=items.get(x.slug)||null;
 const identity=(raw?.uuid||x.slug||x.name||x.id||row.id)+(kind==='changes'?':'+x.version+':'+x.category:'');
 x.permalink=String(x.name||x.n||identity).toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]+/g,'-').slice(0,70)+'-'+createHash('sha256').update(kind+':'+identity).digest('hex').slice(0,10);
 const occurrence=seen.get(x.permalink)||0;seen.set(x.permalink,occurrence+1);if(occurrence)x.permalink+='-'+(occurrence+1);
 const o=official.get(x.name);x.thumbnail=kind==='ships'?(o?.imageComposer?.find(a=>a.slot==='thumbnail')?.url||raw?.images?.[0]?.thumbnail_url):raw?.images?.[0]?.thumbnail_url;
 if(x.thumbnail?.startsWith('/'))x.thumbnail='https://robertsspaceindustries.com'+x.thumbnail;
 x.image_source=kind==='ships'&&o?'RSI Ship Matrix':raw?.images?.[0]?.source||null;
 if(kind==='ships'){
 x.desc=raw?.description?.zh_CN||raw?.game_description?.zh_CN||raw?.description?.en_EN||raw?.game_description?.en_EN||x.desc||'';
 if(typeof x.desc!=='string')x.desc='';
 x.game_version=raw?.version||null;
 x.offers=market.ships.filter(a=>a.name===x.name).map(a=>({title:a.title,price:a.price,insurance:a.insurance,is_oc:a.isOc,is_ccued:a.isCcued,product_path:a.page}));
 if(o)catalog.push({id:String(o.id),name:x.name,zh:x.zh,msrp:typeof o.msrp==='number'?o.msrp/100:null,thumbnail:x.thumbnail,permalink:x.permalink,manufacturer:x.manufacturer,status:x.status,offers:x.offers,warbond:null});
 }
 update.run(JSON.stringify(x),kind==='ships'&&typeof x.rsi_msrp==='number'?x.rsi_msrp/100:null,kind,row.id);detail.run(kind,row.id,x.permalink,JSON.stringify({...x,raw}));
}
const ids=new Map(catalog.map(x=>[x.id,x]));const offers=[];let unmapped=0,invalid=0;
for(const offer of market.ccus)for(const s of offer.sourceShips||[]){const from=ids.get(String(s.shipFromId)),to=ids.get(String(offer.shipToId));if(!from||!to){unmapped++;continue;}if(!(to.msrp>from.msrp)||!Number.isFinite(s.price)||s.price<0){invalid++;continue;}offers.push({id:`market-${s.variantId}`,from:from.id,to:to.id,price:s.price,type:'CCU',source:'第三方商品快照',product_path:offer.page,variant_id:String(s.variantId),date:'2026-10-23',availability:'未核实当前库存'});}
const value={ships:catalog,offers:offers.map(x=>normalizeOffer(x)),date:'2026-10-23',currency:'USD',unmapped,invalid,warbond_count:0,source_note:'原文件名为 ccugame_data，内容为第三方商品。仅按 RSI 舰船 ID 关联；没有 WB 标记。'};
db.prepare('INSERT INTO ccu VALUES(?,?)').run('catalog',JSON.stringify(value));db.exec('COMMIT');db.close();console.log(JSON.stringify({ships:catalog.length,ccu_offers:offers.length,unmapped,invalid,details:items.size},null,2));

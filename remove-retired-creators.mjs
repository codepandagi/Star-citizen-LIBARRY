import fs from 'node:fs';
const ids=new Set(['3706971981088844','571963','621601614']);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2));
const catalog=read('public/creators/catalog.json');
catalog.creators=catalog.creators.filter(c=>!ids.has(String(c.mid)));
catalog.checked_date='2026-10-25';write('public/creators/catalog.json',catalog);
const videos=read('public/creators/videos.json');
const removed=new Set([...ids].flatMap(id=>['latest','popular'].flatMap(k=>(videos.accounts[id]?.[k]||[]).map(v=>v.bvid))));
for(const id of ids)delete videos.accounts[id];
const retained=new Set(Object.values(videos.accounts).flatMap(a=>['latest','popular'].flatMap(k=>(a[k]||[]).map(v=>v.bvid))));
write('public/creators/videos.json',videos);
write('sources/creators/verified-profiles.json',read('sources/creators/verified-profiles.json').filter(c=>!ids.has(String(c.mid))));
const deleted=[];
function remove(p){if(fs.existsSync(p)){fs.unlinkSync(p);deleted.push(p);}}
for(const id of ids){remove(`public/creators/avatar-${id}.webp`);for(const name of fs.readdirSync('sources/creators'))if(name.includes(id))remove('sources/creators/'+name);}
const assets=read('sources/creators/video-assets.json');
for(const bvid of removed)if(!retained.has(bvid)){const cover=assets[bvid]?.cover;if(cover?.startsWith('/creators/videos/'))remove('public'+cover);delete assets[bvid];}
write('sources/creators/video-assets.json',assets);
remove('sources/creators/search-news.json');remove('sources/next-research/下饭老萝卜OldCarrot.json');
const names=/星际快报|血月空|下饭老萝卜|OldCarrot/i;
for(const p of ['public/i18n-data.json','sources/i18n/en-terms.json','sources/i18n/translation-cache.json']){
 const clean=x=>Array.isArray(x)?x.filter(v=>!names.test(JSON.stringify(v))).map(clean):x&&typeof x==='object'?Object.fromEntries(Object.entries(x).filter(([k,v])=>!names.test(k)&&!(typeof v==='string'&&names.test(v))).map(([k,v])=>[k,clean(v)])):x;
 write(p,clean(read(p)));
}
// Every refresh must also discard retired accounts from any older cache.
let refresh=fs.readFileSync('creator-video-refresh.mjs','utf8');
refresh=refresh.replace("for(const creator of catalog.creators)","for(const id of Object.keys(previous.accounts))if(!catalog.creators.some(c=>String(c.mid)===id))delete previous.accounts[id];\nfor(const creator of catalog.creators)");
fs.writeFileSync('creator-video-refresh.mjs',refresh);
write('work/retired-creator-files.json',deleted);
console.log({remaining:catalog.creators.length,deleted:deleted.length});

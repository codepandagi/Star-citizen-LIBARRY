import fs from 'node:fs';
const catalog=JSON.parse(fs.readFileSync('public/creators/catalog.json'));
const related=/星际公民|星际小道报|寰宇周刊|42中队|中队42|公民控|锐伦·缇律|飞船介绍|来自社区的十个问题|中国玩家聚会|剜度走私犯QV|Star Citizen|Squadron.?42|CitizenCon|Inside Star Citizen|Star Citizen Live|影记/i;
export const plays=v=>Number(String(v||'').replace(/[万亿,]/g,''))*(String(v).includes('亿')?1e8:String(v).includes('万')?1e4:1);
const assets=fs.existsSync('sources/creators/video-assets.json')?JSON.parse(fs.readFileSync('sources/creators/video-assets.json')):{};
const accounts={};
for(const c of catalog.creators.filter(c=>(c.authorized_updates||c.official_video_display))){const orders={};for(const order of ['latest','popular']){const path=`sources/creators/visible-${c.mid}-${order}.json`;const source=fs.existsSync(path)?JSON.parse(fs.readFileSync(path)):null;orders[order]={checked_at:source?.checked_at||null,videos:(source?.data||[]).filter(v=>/^BV\w{10}$/.test(v.bvid)&&String(v.owner?.mid||v.owner_mid||'')===String(c.mid)&&related.test(v.title)&&!/舰队宣传|组织宣传|招募|邀请码/.test(v.title)).map(v=>({...v,...(assets[v.bvid]||{}),url:`https://www.bilibili.com/video/${v.bvid}/`,plays:plays(v.play_label),sc_verified:true}))};}accounts[c.mid]={latest:orders.latest.videos.slice(0,5),popular:orders.popular.videos.sort((a,b)=>b.plays-a.plays).slice(0,5),checked_at:orders.latest.checked_at||orders.popular.checked_at,scope:'公开主页投稿区，筛选星际公民 / 42中队相关视频；热门按平台最多播放结果内的相关投稿整理。'};}
fs.writeFileSync('public/creators/videos.json',JSON.stringify({checked_at:new Date().toISOString(),accounts},null,2));
console.log(Object.entries(accounts).map(([mid,a])=>`${mid}: latest ${a.latest.length}, popular ${a.popular.length}`).join('\n'));

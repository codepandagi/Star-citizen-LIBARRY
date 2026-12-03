const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let catalogPromise;
export function photographyCatalog(){return catalogPromise??=fetch('/photography/catalog.json').then(r=>{if(!r.ok)throw Error('摄影资料暂不可用');return r.json();}).catch(e=>{catalogPromise=null;throw e;});}
export function selectPhotos(photos,{year='',orientation=''}={}){return photos.filter(p=>(!year||p.year===year)&&(!orientation||p.orientation===orientation));}
const assetWidth=(p,max)=>Math.round(p.width*Math.min(1,max/Math.max(p.width,p.height)));
const picture=(p,{large=false,eager=false}={})=>`<img src="${p.src}" ${large?'':`srcset="${p.thumb} ${assetWidth(p,640)}w, ${p.src} ${assetWidth(p,3840)}w" sizes="(max-width:600px) 92vw, (max-width:1000px) 46vw, 31vw"`} width="${p.width}" height="${p.height}" alt="拉邦那Lapernum · 星际公民摄影 ${p.name}" loading="${eager?'eager':'lazy'}" decoding="async" ${eager?'fetchpriority="high"':''}>`;
const origin=p=>`<a href="${p.url}" target="_blank" rel="noopener noreferrer">查看原作 ↗</a>`;
const credit=c=>`<div class="photo-author"><div><span class="eyebrow">摄影素材来源</span><a data-no-translate href="${c.bilibili}" target="_blank" rel="noopener noreferrer">${escape(c.author)} ↗</a></div><p>作品来自 <a href="${c.source}" target="_blank" rel="noopener noreferrer">「影記」lapernum.site ↗</a><small>${escape(c.usage)} 摄影作者与 DSA 舰队无隶属或合作关系；本站仅获授权使用素材。</small></p></div>`;

export async function installVisualShell(view){
 try{
  const c=await photographyCatalog(),pool=view==='creators'?c.photos.filter(p=>[310,321,323].includes(p.id)):backgroundPhotos(c.photos),seed=pool.findIndex(p=>p.id===(view==='creators'?310:c.scenes[view]));let index=seed>=0?seed:Math.floor(Math.random()*pool.length),current=null,timer,disposed=false;
  const foot=document.createElement('div');foot.className='scene-credit';foot.innerHTML=`<span>背景摄影素材：</span><a href="${c.bilibili}" target="_blank" rel="noopener noreferrer">${escape(c.author)}</a><span> / </span><a href="${c.source}" target="_blank" rel="noopener noreferrer">影记原站</a><span> · 授权使用，作者与舰队无隶属关系</span>`;document.querySelector('footer').append(foot);
  async function advance(){if(disposed||!pool.length)return;const p=pool[index++%pool.length],layer=document.createElement('img');layer.className='scene-layer';layer.alt='';layer.setAttribute('aria-hidden','true');layer.src=p.src;
   try{await layer.decode();if(disposed)return;document.body.prepend(layer);document.body.classList.add('has-photo-scene');requestAnimationFrame(()=>requestAnimationFrame(()=>layer.classList.add('scene-visible')));const old=current;current=layer;document.body.dataset.scenePhoto=String(p.id);if(old)setTimeout(()=>old.remove(),2300);}catch{layer.remove();}
   if(!disposed)timer=setTimeout(advance,c.rotation?.interval_ms||24000);
  }
  await advance();addEventListener('pagehide',()=>{disposed=true;clearTimeout(timer);},{once:true});
 }catch{/* The local CSS scene remains available if metadata cannot be read. */}
 const top=document.createElement('button');top.className='site-backtop';top.type='button';top.hidden=true;top.textContent='↑';top.setAttribute('aria-label','返回页面顶部');top.title='返回顶部';top.onclick=()=>window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});document.body.append(top);
 let pending=false;addEventListener('scroll',()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{top.hidden=scrollY<900;pending=false;});},{passive:true});
}
export function backgroundPhotos(photos){return photos.filter(p=>p.width>=1000&&p.ratio>=1.35&&p.ratio<=4.2);}


const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
function localHref(value){return /^\/(?:entry|updates|tasks|industry\/recipe)\/[a-z0-9-]+$/.test(value??'')?value:'';}

export async function installGameContent(destination,target,{build}={}){
 if(!target||target.querySelector('[data-game-content]'))return;
 const p=new URLSearchParams({destination});
 if(build)p.set('build',build);
 try{
  const response=await fetch('/api/game-content?'+p);
  if(!response.ok)return;
  const {data}=await response.json();
  if(!data?.length||!target.isConnected)return;
  const en=document.documentElement.lang==='en';
  const detail=data.map(row=>{
   const href=localHref(row.href);
   const title=esc(en?row.title_en:row.title);
   const label=esc(en?row.label_en:row.label);
   return '<li><strong>'+(href?'<a href="'+esc(href)+'">'+title+'</a>':title)+'</strong> · <span class="badge">'+label+'</span> <small>'+esc(row.build)+'</small>'+(row.note?'<p>'+esc(en?row.note_en:row.note)+'</p>':'')+'</li>';
  }).join('');
  const heading=en?'Recent game updates':'近期游戏资料';
  const anchor=target.querySelector('.library-tabs,.page-heading,.fusion-heading');
  const content='<section class="panel section" data-game-content><h2>'+heading+'</h2><ul>'+detail+'</ul></section>';
  if(anchor)anchor.insertAdjacentHTML('afterend',content);else target.insertAdjacentHTML('afterbegin',content);
 }catch{/* Keep the destination usable if the companion feed is unavailable. */}
}

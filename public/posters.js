import {selectHeroVariant} from '/hero-fit.js';
import {mediaSeconds,createHeroMediaSequence} from '/hero-flow.js';
import {createHeroPlayback} from '/hero-playback.js';

export async function installPosters(hero,poolName){
 if(!hero)return;
 let config;try{const response=await fetch('/posters.json');if(!response.ok)return;config=await response.json();}catch{return;}
 const images=config.pools?.[poolName]||[],videos=config.videos?.[poolName]||[];
 if(!images.length&&!videos.length)return;
 const random=config.hero_playback?.mode==='shuffle';
 const storageKey='dsa-hero-playback-v2:'+poolName+(random?':shuffle':'');
 let seed=Math.floor(Math.random()*4294967296);
 if(random)try{
  const seedKey='dsa-hero-shuffle-seed:'+poolName;
  const previous=sessionStorage.getItem(seedKey);
  if(previous!==null&&/^\d+$/.test(previous)&&Number(previous)<=4294967295)seed=Number(previous);
  else sessionStorage.setItem(seedKey,String(seed));
 }catch{}
 const mediaAtStep=createHeroMediaSequence(images,videos,{random,seed,videoOffset:poolName==='fleet'?1:0,imageOffset:poolName==='fleet'?17:0});
 if(!mediaAtStep(0))return;
 let saved=null;
 try{
  // Retain the existing session marker, but do not map it into fixed video slots.
  if(!(Number(sessionStorage.getItem('dsa-media-epoch'))>0))sessionStorage.setItem('dsa-media-epoch',String(Date.now()));
  const value=JSON.parse(sessionStorage.getItem(storageKey)||'null');
  if(value&&Number.isSafeInteger(value.step)&&value.step>=0&&value.step<1e9&&typeof value.id==='string'&&Number.isFinite(value.time)&&value.time>=0)saved=value;
 }catch{}
 let step=saved?.step||0,current=null,playback=null,busy=false,timer=null,generation=0,disposed=false,retryWhenVisible=false;
 hero.classList.add('rotating-hero','cinematic-hero');hero.dataset.posterPool=poolName;
 hero.querySelector('.hero-caption')?.remove();hero.querySelector('.poster-controls')?.remove();
 const stage=document.createElement('div');stage.className='hero-media-stage';stage.setAttribute('aria-hidden','true');
 const fallback=hero.querySelector('.hero-bg');
 if(fallback){
  const sizeFallback=()=>{if(fallback.naturalWidth){fallback.style.setProperty('--media-native-width',fallback.naturalWidth+'px');fallback.style.setProperty('--media-native-height',fallback.naturalHeight+'px');}};
  sizeFallback();fallback.addEventListener('load',sizeFallback,{once:true});fallback.classList.add('hero-film-layer','film-active');stage.append(fallback);current=fallback;
 }
 hero.prepend(stage);
 const info=document.createElement('div');info.className='poster-info';info.innerHTML='<span class="poster-kicker">星海影像 / 持续放映</span><a class="poster-title"></a><small class="poster-credit">官方影像 · 图片与视频持续自动交替</small><span class="poster-progress" aria-hidden="true"><i></i></span>';hero.append(info);
 const hidden=()=>document.hidden||hero.isConnected===false;
 function checkpoint(media,slot,state){
  saved={step:slot,id:media.id,time:state.time};
  try{sessionStorage.setItem(storageKey,JSON.stringify(saved));}catch{}
 }
 function ready(element,video){return new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>finish(Error('media timeout')),video?14000:9000);let done=false;
  function finish(error){if(done)return;done=true;clearTimeout(timeout);element.removeEventListener(video?'canplay':'load',ok);element.removeEventListener('error',bad);error?reject(error):resolve();}
  function ok(){finish();}function bad(){finish(Error('media error'));}
  element.addEventListener(video?'canplay':'load',ok,{once:true});element.addEventListener('error',bad,{once:true});
  if(video&&element.readyState>=3||!video&&element.complete&&element.naturalWidth)finish();
 });}
 function remove(element){if(!element)return;if(element.tagName==='VIDEO'){element.pause();element.removeAttribute('src');element.load();}element.remove();}
 function startVideo(element){return new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('playback did not start')),14000);Promise.resolve().then(()=>element.play()).then(()=>{clearTimeout(timeout);resolve();},error=>{clearTimeout(timeout);reject(error);});});}
 function dispose(){if(disposed)return;disposed=true;generation++;clearTimeout(timer);playback?.pause();playback?.dispose();document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('pageshow',onShow);window.removeEventListener('pagehide',onHide);stage.querySelectorAll('video').forEach(video=>video.pause());}
 function queueAdvance(){if(disposed)return;step++;saved=null;timer=setTimeout(()=>void advance(),0);}
 async function advance(){
  if(busy||disposed)return;if(hero.isConnected===false){dispose();return;}
  clearTimeout(timer);playback?.dispose();playback=null;busy=true;retryWhenVisible=false;
  const slot=step,media=mediaAtStep(slot),token=++generation,video=media.type==='video';
  const initialOffset=saved?.step===slot&&saved.id===media.id?saved.time:0;
  const element=document.createElement(video?'video':'img');element.className='hero-bg hero-film-layer';element.setAttribute('aria-hidden','true');element.draggable=false;hero.dataset.mediaLoading=media.id;
  try{
   if(video){element.muted=true;element.defaultMuted=true;element.autoplay=true;element.playsInline=true;element.controls=false;element.loop=false;element.preload='auto';element.disablePictureInPicture=true;element.setAttribute('muted','');element.setAttribute('playsinline','');if(media.poster)element.poster=media.poster;}
   else{element.alt='';element.decoding='async';element.classList.add('hero-photograph');}
   const loaded=ready(element,video);stage.append(element);
   const chosen=video?selectHeroVariant(media,window.innerWidth,!!element.canPlayType('video/webm')):{src:media.src};
   element.dataset.variantWidth=chosen.width||'';element.src=chosen.src;if(video)element.load();await loaded;
   element.style.setProperty('--media-native-width',(video?element.videoWidth:element.naturalWidth)+'px');element.style.setProperty('--media-native-height',(video?element.videoHeight:element.naturalHeight)+'px');
   if(video){
    if(initialOffset>0&&Number.isFinite(element.duration)&&element.duration>0)element.currentTime=Math.min(initialOffset,Math.max(0,element.duration-.1));
    // Loading has a timeout; once playing, only actual completion or a no-progress failure advances.
    if(!hidden())await startVideo(element);
   }
   if(token!==generation||disposed){remove(element);return;}
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   if(token!==generation||disposed){remove(element);return;}
   hero.style.setProperty('--hero-photo','url('+JSON.stringify(video?media.poster:media.src)+')');
   const previous=current;current=element;element.classList.add('film-active');
   if(previous)setTimeout(()=>remove(previous),Number(config.transition_ms)||1500);
   hero.dataset.mediaId=media.id;hero.dataset.posterId=media.id;hero.dataset.mediaType=video?'video':'image';hero.dataset.mediaStep=String(slot);
   const title=info.querySelector('.poster-title');title.textContent=media.zh?media.zh+' / '+media.name:media.name;title.href=video?media.source_page:media.entry_url;title.target='_blank';title.rel='noopener noreferrer';
   info.querySelector('.poster-kicker').textContent=video?'OFFICIAL CAMPAIGN / MOTION':'无垠星空 / 游戏内摄影';
   info.querySelector('.poster-credit').textContent=video?'RSI 官方宣传影像 · 静音自动播放 · 点击标题前往官网':'摄影素材：影记 · 保留比例展示 · 点击欣赏';
   const progress=info.querySelector('.poster-progress');progress.replaceChildren(document.createElement('i'));
   const bar=progress.firstChild;
   playback=createHeroPlayback({element,isVideo:video,imageSeconds:video?undefined:mediaSeconds(media,config),initialOffset:video?0:initialOffset,isHidden:hidden,
    onCheckpoint:state=>checkpoint(media,slot,state),
    onProgress:state=>{
     if(video){bar.style.animation='none';bar.style.transform='scaleX('+(state.fraction||0)+')';}
     else{bar.style.animationDuration=state.duration+'s';bar.style.animationDelay='-'+state.time+'s';bar.style.animationPlayState=state.suspended?'paused':'running';}
    },
    onAdvance:reason=>{if(element!==current||disposed)return;if(reason!=='ended'&&reason!=='image-complete')hero.dataset.mediaSkipped=media.id;queueAdvance();}
   });
   const upcoming=mediaAtStep(slot+1);
   if(upcoming)fetch(upcoming.type==='video'?selectHeroVariant(upcoming,window.innerWidth,!!document.createElement('video').canPlayType('video/webm')).src:upcoming.src,{headers:{Range:'bytes=0-0'},signal:AbortSignal.timeout(20000)}).then(response=>response.arrayBuffer()).catch(()=>{});
  }catch{
   remove(element);hero.dataset.mediaSkipped=media.id;
   if(hidden())retryWhenVisible=true;
   else{step=slot+1;saved=null;timer=setTimeout(()=>void advance(),500);}
  }finally{busy=false;delete hero.dataset.mediaLoading;}
 }
 function onVisible(){if(disposed)return;if(hidden())playback?.pause();else if(retryWhenVisible)void advance();else playback?.resume();}
 function onShow(){if(!hidden())onVisible();}
 function onHide(event){if(event.persisted)playback?.pause();else dispose();}
 document.addEventListener('visibilitychange',onVisible);window.addEventListener('pageshow',onShow);
 window.addEventListener('pagehide',onHide);
 await advance();
}

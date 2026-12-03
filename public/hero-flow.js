const RECENT_VIDEO_LIMIT=6;
const RECENT_VIDEO_DAYS=14;
const RECENT_VIDEO_SLOTS=4;
const ARCHIVE_VIDEO_SLOTS=1;

const timestamp=value=>{
 const text=String(value??'').trim().replace(' ','T');
 if(!text)return null;
 // Legacy source timestamps have no zone. Normalize them consistently for ordering.
 const normalized=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(text)?`${text}Z`:text;
 const parsed=Date.parse(normalized);
 return Number.isFinite(parsed)?parsed:null;
};
const currentVideo=video=>video.homepage_current===true||video.event_current===true||
 (video.homepage_current!==false&&video.event_current!==false);
const explicitlyCurrentVideo=video=>video.homepage_current===true||video.event_current===true;
const eligibleVideo=video=>{
 if(!video||typeof video!=='object'||video.enabled===false||video.disabled===true||video.playable===false||video.verified===false)return false;
 const verification=String(video.verification_status??video.verification?.status??
  (typeof video.verification==='string'?video.verification:'')).toLowerCase();
 // Published legacy entries have no verification flag and remain playable.
 return !['pending','unverified','failed','rejected','candidate','blocked'].includes(verification);
};
const gcd=(a,b)=>{while(b){const rest=a%b;a=b;b=rest;}return a;};
const modulo=(value,length)=>((value%length)+length)%length;

export function eligibleHeroVideos(videos){
 const seen=new Set();
 return (Array.isArray(videos)?videos:[]).filter(video=>{
  if(!eligibleVideo(video))return false;
  const keys=['id','src','source_url'].map(key=>video[key]?`${key}:${String(video[key]).trim()}`:null).filter(Boolean);
  const duplicate=keys.some(key=>seen.has(key));
  for(const key of keys)seen.add(key);
  return !duplicate;
 });
}

// The seed belongs to the viewing session, so refreshing can resume the same
// item. Each completed pool cycle receives a fresh, equal-weight shuffle.
export function createHeroMediaSequence(images,videos,{random=false,seed=1,videoOffset=0,imageOffset=0}={}){
 const photographs=Array.isArray(images)?images:[];
 const videoPool=random?eligibleHeroVideos(videos):prioritizedVideoLoop(videos,videoOffset);
 const photoCycle={number:null,items:[]},videoCycle={number:null,items:[]};
 function atPool(pool,index,salt,cache){
  if(!pool.length)return null;
  const cycle=Math.floor(index/pool.length);
  if(cache.number!==cycle){
   let state=((Number(seed)>>>0)^salt^Math.imul(cycle+1,0x9e3779b1))>>>0;
   const next=()=>{state=(state+0x6d2b79f5)>>>0;let value=state;value=Math.imul(value^(value>>>15),value|1);value^=value+Math.imul(value^(value>>>7),value|61);return ((value^(value>>>14))>>>0)/4294967296;};
   cache.number=cycle;cache.items=pool.slice();
   for(let i=cache.items.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[cache.items[i],cache.items[j]]=[cache.items[j],cache.items[i]];}
  }
  return cache.items[index%pool.length];
 }
 return step=>{
  step=Math.max(0,Math.trunc(Number(step)||0));
  if(!random)return mediaAt(step,photographs,videoPool,imageOffset);
  if(!photographs.length&&!videoPool.length)return null;
  if(!photographs.length)return atPool(videoPool,step,0x1234567,videoCycle);
  if(!videoPool.length)return atPool(photographs,step,0x7654321,photoCycle);
  if(step%3===0)return atPool(videoPool,Math.floor(step/3),0x1234567,videoCycle);
  return atPool(photographs,Math.floor(step/3)*2+step%3-1,0x7654321,photoCycle);
 };
}

export function prioritizedVideoLoop(videos, offset=0){
 const seen=new Set();
 const entries=[];
 for(const [index,video] of (Array.isArray(videos)?videos:[]).entries()){
  if(!eligibleVideo(video))continue;
  const keys=['id','src','source_url'].map(key=>video[key]?`${key}:${String(video[key]).trim()}`:null).filter(Boolean);
  const duplicate=keys.some(key=>seen.has(key));
  for(const key of keys)seen.add(key);
  if(duplicate)continue;
  entries.push({video,index,published:timestamp(video.source_updated),observed:explicitlyCurrentVideo(video)?
   timestamp(video.first_seen_at)??timestamp(video.observed_at):null});
 }
 entries.sort((a,b)=>{
  if(a.published!==b.published)return (b.published??-Infinity)-(a.published??-Infinity);
  return (b.observed??-Infinity)-(a.observed??-Infinity)||a.index-b.index;
 });
 const current=entries.filter(entry=>currentVideo(entry.video));
 const newest=current.find(entry=>entry.published!==null)?.published;
 const cutoff=newest===undefined?null:newest-RECENT_VIDEO_DAYS*86400000;
 // Observation dates can rank current, undated material, but never replace publication dates.
 const eligible=current.filter(entry=>entry.published!==null?cutoff!==null&&entry.published>=cutoff:
  explicitlyCurrentVideo(entry.video));
 const eventEntries=eligible.filter(entry=>entry.video.event_current===true);
 const otherEntries=eligible.filter(entry=>entry.video.event_current!==true);
 // Current event clips often have no publication date. Give them space beside
 // dated homepage clips, without inventing a publication time for those assets.
 const mixed=[];
 const groups=(eventEntries[0]?.published??-Infinity)>(otherEntries[0]?.published??-Infinity)
  ?[eventEntries,otherEntries]:[otherEntries,eventEntries];
 for(let i=0;mixed.length<RECENT_VIDEO_LIMIT&&(i<eventEntries.length||i<otherEntries.length);i++){
  if(groups[0][i])mixed.push(groups[0][i]);
  if(mixed.length<RECENT_VIDEO_LIMIT&&groups[1][i])mixed.push(groups[1][i]);
 }
 const recent=mixed.map(entry=>entry.video);
 const selected=new Set(recent);
 const archive=entries.map(entry=>entry.video).filter(video=>!selected.has(video));
 const ranked=entries.map(entry=>entry.video);
 offset=Number.isFinite(Number(offset))?Math.trunc(Number(offset)):0;
 if(!recent.length||!archive.length)return ranked.map((_,index)=>ranked[modulo(index+offset,ranked.length)]);
 // Complete rotations cover every recent and archive item, even when their counts differ.
 const recentRotations=recent.length/gcd(recent.length,RECENT_VIDEO_SLOTS);
 const archiveRotations=archive.length/gcd(archive.length,ARCHIVE_VIDEO_SLOTS);
 const rotations=recentRotations/gcd(recentRotations,archiveRotations)*archiveRotations;
 const loop=[];
 for(let i=0;i<rotations;i++){
  for(let slot=0;slot<RECENT_VIDEO_SLOTS;slot++)loop.push(recent[modulo(i*RECENT_VIDEO_SLOTS+slot+offset,recent.length)]);
  for(let slot=0;slot<ARCHIVE_VIDEO_SLOTS;slot++)loop.push(archive[modulo(i*ARCHIVE_VIDEO_SLOTS+slot+offset,archive.length)]);
 }
 return loop;
}

export function mediaAt(step,images,videos=[],offset=0){if(!images.length&&!videos.length)return null;step=Math.max(0,Math.trunc(Number(step)||0));if(!images.length)return videos[step%videos.length];if(!videos.length)return images[(step+offset)%images.length];if(step%3===0)return videos[Math.floor(step/3)%videos.length];return images[(Math.floor(step/3)*2+step%3-1+offset)%images.length];}
export function mediaSeconds(media,config){return media?.type==='video'?Number(config.video_seconds)||14:Number(config.interval_seconds)||8;}

export function mediaPosition(elapsed,hasImages,hasVideos,config){const image=Number(config.interval_seconds)||8,video=Number(config.video_seconds)||14;elapsed=Math.max(0,elapsed);if(!hasVideos)return {step:Math.floor(elapsed/image),offset:elapsed%image};if(!hasImages)return {step:Math.floor(elapsed/video),offset:elapsed%video};const cycle=video+2*image,n=Math.floor(elapsed/cycle),rest=elapsed%cycle;return rest<video?{step:n*3,offset:rest}:rest<video+image?{step:n*3+1,offset:rest-video}:{step:n*3+2,offset:rest-video-image};}

/** Select once before loading; resizing never switches a running video's file. */
export function selectHeroVariant(media,viewportWidth,webmSupported=false){
 const target=viewportWidth<=1280?1280:1920;
 const variants=(media.variants||[]).filter(v=>v.src&&v.width>0&&(v.type!=='video/webm'||webmSupported));
 const suitable=variants.filter(v=>v.width===target).sort((a,b)=>Number(b.type==='video/webm')-Number(a.type==='video/webm'));
 return suitable[0]||{src:media.src,width:media.width||1920,height:media.height||1080,type:'video/mp4'};
}
export function heroDisplaySize(containerWidth,containerHeight,nativeWidth,nativeHeight){
 const width=Math.min(Math.max(0,containerWidth),nativeWidth),height=Math.min(Math.max(0,containerHeight),nativeHeight);
 return {width,height,scale:Math.max(width/nativeWidth,height/nativeHeight)};
}

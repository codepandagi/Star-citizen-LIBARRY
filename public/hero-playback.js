const finiteTime=value=>Number.isFinite(value)&&value>=0?value:0;

/** Actual playback, rather than a wall-clock video slot, owns the next transition. */
export function createHeroPlayback({element,isVideo,imageSeconds=8,initialOffset=0,
 onAdvance=()=>{},onCheckpoint=()=>{},onProgress=()=>{},isHidden=()=>false,
 now=Date.now,setTimer=setTimeout,clearTimer=clearTimeout,stallMilliseconds=45000}={}){
 let timer=null,disposed=false,suspended=false,finished=false;
 let imageElapsed=finiteTime(initialOffset),startedAt=now(),lastTime=finiteTime(element?.currentTime),lastProgressAt=now();
 const seconds=Math.max(.25,Number(imageSeconds)||8),listeners=[];
 const listen=(name,callback)=>{element.addEventListener(name,callback);listeners.push([name,callback]);};
 const clear=()=>{if(timer!==null)clearTimer(timer);timer=null;};
 function snapshot(){return {time:isVideo?finiteTime(element.currentTime):Math.min(seconds,imageElapsed+(suspended?0:Math.max(0,now()-startedAt)/1000)),
  duration:isVideo?(Number.isFinite(element.duration)&&element.duration>0?element.duration:null):seconds};}
 function publish(){const state=snapshot();onCheckpoint(state);onProgress({...state,fraction:state.duration?Math.min(1,state.time/state.duration):null,suspended});return state;}
 function dispose(){if(disposed)return;disposed=true;clear();for(const [name,callback]of listeners)element.removeEventListener(name,callback);}
 function finish(reason){if(disposed||finished)return;if(isHidden()){pause();return;}finished=true;publish();dispose();onAdvance(reason);}
 function play(){try{const playing=element.play();Promise.resolve(playing).catch(()=>{if(!disposed&&!suspended&&!isHidden())finish('play-error');});}catch{finish('play-error');}}
 function pause(){if(disposed||suspended)return;const state=snapshot();imageElapsed=state.time;suspended=true;clear();if(isVideo)element.pause();publish();}
 function schedule(){clear();if(disposed||suspended)return;
  if(!isVideo){timer=setTimer(()=>{timer=null;if(isHidden())pause();else finish('image-complete');},Math.max(.25,seconds-imageElapsed)*1000);return;}
  // This is a no-progress watchdog, not a maximum duration for a healthy video.
  timer=setTimer(watch,Math.min(15000,stallMilliseconds));
 }
 function update(){if(disposed)return;if(isHidden()){pause();return;}
  const time=finiteTime(element.currentTime);if(Math.abs(time-lastTime)>.025){lastTime=time;lastProgressAt=now();}
  publish();if(element.ended)finish('ended');
 }
 function watch(){timer=null;if(disposed||suspended)return;if(isHidden()){pause();return;}update();if(disposed)return;
  if(element.ended){finish('ended');return;}
  if(now()-lastProgressAt>=stallMilliseconds){finish('stalled');return;}
  if(element.paused)play();schedule();
 }
 function resume(){if(disposed)return;if(isHidden()){pause();return;}
  if(!suspended){if(isVideo&&element.ended)finish('ended');else if(isVideo&&element.paused)play();publish();return;}
  suspended=false;startedAt=now();lastTime=finiteTime(element.currentTime);lastProgressAt=now();
  if(isVideo){if(element.ended){finish('ended');return;}play();}
  publish();schedule();
 }
 if(isVideo){listen('ended',()=>finish('ended'));listen('timeupdate',update);listen('durationchange',update);listen('loadedmetadata',update);listen('error',()=>finish('media-error'));}
 if(isHidden())pause();else{publish();schedule();}
 return {pause,resume,dispose,snapshot};
}

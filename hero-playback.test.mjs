import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroPlayback} from './public/hero-playback.js';

function fixture({video=true,duration=25,offset=0}={}){
 let instant=0,sequence=0,hidden=false;const tasks=new Map(),advances=[],checkpoints=[],progress=[];
 const element=new EventTarget();Object.assign(element,{duration,currentTime:video?offset:0,ended:false,paused:false,playCalls:0,pauseCalls:0,
  play(){this.playCalls++;this.paused=false;return Promise.resolve();},pause(){this.pauseCalls++;this.paused=true;}});
 const setTimer=(callback,delay)=>{const id=++sequence;tasks.set(id,{at:instant+delay,callback});return id;};
 const clearTimer=id=>tasks.delete(id);
 const controller=createHeroPlayback({element,isVideo:video,imageSeconds:12,initialOffset:offset,
  now:()=>instant,setTimer,clearTimer,isHidden:()=>hidden,onAdvance:reason=>advances.push(reason),onCheckpoint:s=>checkpoints.push(s),onProgress:s=>progress.push(s)});
 function tick(ms){const end=instant+ms;while(true){const next=[...tasks].filter(([,task])=>task.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;instant=next[1].at;tasks.delete(next[0]);next[1].callback();}instant=end;}
 function move(time){element.currentTime=time;element.dispatchEvent(new Event('timeupdate'));}
 function end(){element.currentTime=duration;element.ended=true;element.dispatchEvent(new Event('ended'));}
 return {element,controller,tick,move,end,advances,checkpoints,progress,tasks,hide(){hidden=true;controller.pause();},show(){hidden=false;controller.resume();},setHidden(value){hidden=value;}};
}

test('a 25-second video remains through 14 seconds and advances exactly once on real completion',()=>{
 const f=fixture();f.move(13.9);f.tick(14000);assert.deepEqual(f.advances,[]);
 f.move(20);f.tick(7000);assert.deepEqual(f.advances,[]);assert.equal(f.progress.at(-1).fraction,.8);
 f.end();f.element.dispatchEvent(new Event('ended'));f.tick(60000);assert.deepEqual(f.advances,['ended']);assert.equal(f.tasks.size,0);
});
test('healthy longer clips have no fixed total duration cutoff',()=>{
 const f=fixture({duration:600});for(let time=10;time<=590;time+=10){f.move(time);f.tick(10000);}
 assert.deepEqual(f.advances,[]);f.end();assert.deepEqual(f.advances,['ended']);
});
test('unknown duration never falls back to the old 14-second media slot',()=>{
 const f=fixture({duration:NaN});f.move(20);f.tick(20000);f.move(40);f.tick(20000);assert.deepEqual(f.advances,[]);
 assert.equal(f.progress.at(-1).fraction,null);f.element.duration=45;f.end();assert.deepEqual(f.advances,['ended']);
});
test('hidden time pauses and resumes the same unfinished video without seeking or changing the slot',()=>{
 const f=fixture();f.move(9);f.tick(9000);f.hide();f.tick(10*60*1000);assert.deepEqual(f.advances,[]);assert.equal(f.element.currentTime,9);
 f.show();assert.equal(f.element.currentTime,9);assert.equal(f.element.paused,false);f.move(24);f.tick(15000);assert.deepEqual(f.advances,[]);f.end();assert.deepEqual(f.advances,['ended']);
});
test('an ended event received while hidden is deferred until the page becomes visible',()=>{
 const f=fixture();f.hide();f.end();assert.deepEqual(f.advances,[]);f.show();assert.deepEqual(f.advances,['ended']);
});
test('photographs retain configured timing and suspend their remaining time while hidden',()=>{
 const f=fixture({video:false});f.tick(5000);f.hide();assert.equal(f.checkpoints.at(-1).time,5);f.tick(120000);assert.deepEqual(f.advances,[]);
 f.show();f.tick(6999);assert.deepEqual(f.advances,[]);f.tick(1);assert.deepEqual(f.advances,['image-complete']);
});
test('resumed photograph checkpoints keep only the remaining configured time',()=>{
 const f=fixture({video:false,offset:9});f.tick(2999);assert.deepEqual(f.advances,[]);f.tick(1);assert.deepEqual(f.advances,['image-complete']);
});
test('duplicate visible/pageshow notifications do not restart the photograph interval',()=>{
 const f=fixture({video:false});f.tick(4000);f.controller.resume();f.tick(4000);f.controller.resume();f.tick(3999);assert.deepEqual(f.advances,[]);f.tick(1);assert.deepEqual(f.advances,['image-complete']);
});
test('only a visible video with no playback progress expires through the failure watchdog',()=>{
 const f=fixture();f.tick(44999);assert.deepEqual(f.advances,[]);f.tick(1);assert.deepEqual(f.advances,['stalled']);
 const healthy=fixture();healthy.tick(30000);healthy.move(1);healthy.tick(30000);assert.deepEqual(healthy.advances,[]);healthy.tick(15000);assert.deepEqual(healthy.advances,['stalled']);
});
test('an unexpected pause retries playback; errors move forward without changing completion semantics',async()=>{
 const f=fixture();f.element.paused=true;f.tick(15000);assert.equal(f.element.playCalls,1);assert.equal(f.element.paused,false);assert.deepEqual(f.advances,[]);
 f.element.dispatchEvent(new Event('error'));assert.deepEqual(f.advances,['media-error']);
 const rejected=fixture();rejected.hide();rejected.element.play=()=>Promise.reject(Error('blocked'));rejected.show();await Promise.resolve();await Promise.resolve();assert.deepEqual(rejected.advances,['play-error']);
});
test('dispose removes listeners and timers so a former video cannot advance a new slot',()=>{
 const f=fixture();f.controller.dispose();f.end();f.tick(120000);assert.deepEqual(f.advances,[]);assert.equal(f.tasks.size,0);
});

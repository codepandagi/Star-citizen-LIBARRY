import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {mediaAt,mediaSeconds,prioritizedVideoLoop,createHeroMediaSequence} from './public/hero-flow.js';
import {selectHeroVariant} from './public/hero-fit.js';
const code=(await fs.readFile(new URL('./public/hero-playback.js',import.meta.url),'utf8')).replace('export function createHeroPlayback','function createHeroPlayback')+'\n'+(await fs.readFile(new URL('./public/posters.js',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,'').replace('export async function installPosters','async function installPosters')+'\nglobalThis.install=installPosters;';
const config={interval_seconds:12,video_seconds:14,transition_ms:1500,pools:{explore:[{id:'p1',type:'image',src:'/photo1.webp',name:'Photo 1',entry_url:'https://example.com/1'},{id:'p2',type:'image',src:'/photo2.webp',name:'Photo 2',entry_url:'https://example.com/2'}]},videos:{explore:[{id:'v1',type:'video',src:'/v1.mp4',poster:'/v1.jpg',name:'First',source_page:'https://robertsspaceindustries.com/en/',duration:25},{id:'v2',type:'video',src:'/v2.mp4',poster:'/v2.jpg',name:'Second',source_page:'https://robertsspaceindustries.com/en/',duration:17}]}};
const flush=async()=>{for(let i=0;i<24;i++)await Promise.resolve();};

function fixture({storage=new Map(),firstVideoFails=false,playbackMode}={}){
 let time=100000,nextId=0,videoCount=0;const tasks=new Map(),requests=[];
 const setTimeout=(callback,delay)=>{const id=++nextId;tasks.set(id,{at:time+Number(delay),callback});return id;};
 const clearTimeout=id=>tasks.delete(id);
 class Element extends EventTarget{
  constructor(tag){super();this.tagName=tag.toUpperCase();this.children=[];this.parent=null;this.className='';this.dataset={};this.style={setProperty(name,value){this[name]=value;}};this.isConnected=true;this.readyState=3;this.complete=true;this.naturalWidth=1920;this.naturalHeight=1080;this.videoWidth=1920;this.videoHeight=1080;this.duration=25;this.currentTime=0;this.paused=true;this.ended=false;this.attributes={};this.classList={add:(...names)=>{this.className+=' '+names.join(' ');}};if(tag==='video')this.failed=firstVideoFails&&videoCount++===0;}
  setAttribute(name,value){this.attributes[name]=value;}
  removeAttribute(name){delete this.attributes[name];}
  append(...elements){for(const element of elements){element.remove();element.parent=this;this.children.push(element);}}
  prepend(element){element.remove();element.parent=this;this.children.unshift(element);}
  remove(){if(this.parent)this.parent.children=this.parent.children.filter(e=>e!==this);this.parent=null;}
  replaceChildren(...elements){this.children=[];this.append(...elements);}
  get firstChild(){return this.children[0]||null;}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  querySelectorAll(selector){const match=element=>selector.startsWith('.')?element.className.split(' ').includes(selector.slice(1)):element.tagName===selector.toUpperCase();return this.children.flatMap(e=>[...(match(e)?[e]:[]),...e.querySelectorAll(selector)]);}
  set innerHTML(value){this.children=[];if(value.includes('poster-kicker'))for(const [tag,name]of [['span','poster-kicker'],['a','poster-title'],['small','poster-credit'],['span','poster-progress']]){const child=new Element(tag);child.className=name;if(name==='poster-progress')child.append(new Element('i'));this.append(child);}}
  canPlayType(){return '';}
  load(){}
  play(){if(this.failed)return Promise.reject(Error('media unavailable'));this.paused=false;return Promise.resolve();}
  pause(){this.paused=true;}
 }
 const document=new EventTarget();document.hidden=false;document.createElement=tag=>new Element(tag);
 const window=new EventTarget();window.innerWidth=1920;
 const hero=new Element('section');
 const FakeDate=class extends Date{constructor(...args){super(...(args.length?args:[time]));}static now(){return time;}};
 const context=vm.createContext({Date:FakeDate,document,window,sessionStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},fetch:async(url,options)=>{requests.push({url,options});return url==='/posters.json'?{ok:true,json:async()=>({...structuredClone(config),...(playbackMode?{hero_playback:{mode:playbackMode}}:{})})}:{arrayBuffer:async()=>new ArrayBuffer(1)};},setTimeout,clearTimeout,requestAnimationFrame:callback=>queueMicrotask(callback),AbortSignal,mediaAt,mediaSeconds,prioritizedVideoLoop,createHeroMediaSequence,selectHeroVariant});
 vm.runInContext(code,context);
 async function tick(ms){const end=time+ms;while(true){const next=[...tasks].filter(([,task])=>task.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!next)break;time=next[1].at;tasks.delete(next[0]);next[1].callback();await flush();}time=end;await flush();}
 const video=()=>hero.querySelector('.hero-media-stage').querySelectorAll('video').at(-1);
 return {hero,document,window,storage,requests,tasks,video,tick,install:async()=>{await context.install(hero,'explore');await flush();},hide(){document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));},show(){document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));},end(){const v=video();v.currentTime=v.duration;v.ended=true;v.dispatchEvent(new Event('ended'));},pagehide(persisted){const event=new Event('pagehide');Object.defineProperty(event,'persisted',{value:persisted});window.dispatchEvent(event);}};
}

test('real installPosters entry plays the whole 25-second clip, then two timed photos and the next clip',async()=>{
 const f=fixture();await f.install();assert.equal(f.hero.dataset.mediaId,'v1');assert.equal(f.video().loop,false);
 f.video().currentTime=14.1;f.video().dispatchEvent(new Event('timeupdate'));await f.tick(14000);assert.equal(f.hero.dataset.mediaId,'v1');assert.equal(f.hero.dataset.mediaStep,'0');
 f.video().currentTime=24;f.video().dispatchEvent(new Event('timeupdate'));await f.tick(10000);assert.equal(f.hero.dataset.mediaId,'v1');
 f.end();await f.tick(0);assert.equal(f.hero.dataset.mediaId,'p1');assert.equal(f.hero.dataset.mediaStep,'1');
 await f.tick(12000);assert.equal(f.hero.dataset.mediaId,'p2');await f.tick(12000);assert.equal(f.hero.dataset.mediaId,'v2');assert.equal(f.hero.dataset.mediaStep,'3');
 assert(f.requests.some(r=>r.options?.headers?.Range==='bytes=0-0'),'upcoming media preload remains bounded');
});
test('refresh restores actual video position from the per-pool checkpoint rather than fixed session age',async()=>{
 const storage=new Map([['dsa-media-epoch','1']]),first=fixture({storage});await first.install();assert.equal(first.hero.dataset.mediaId,'v1');
 first.video().currentTime=18.75;first.video().dispatchEvent(new Event('timeupdate'));first.pagehide(false);
 const second=fixture({storage});await second.install();assert.equal(second.hero.dataset.mediaId,'v1');assert.equal(second.video().currentTime,18.75);await second.tick(14000);assert.equal(second.hero.dataset.mediaId,'v1');
});
test('hidden-page recovery resumes the same video and never recomputes a wall-clock slot',async()=>{
 const f=fixture();await f.install();f.video().currentTime=9;f.video().dispatchEvent(new Event('timeupdate'));f.hide();await f.tick(600000);assert.equal(f.hero.dataset.mediaId,'v1');assert.equal(f.video().paused,true);
 f.show();await flush();assert.equal(f.hero.dataset.mediaId,'v1');assert.equal(f.video().currentTime,9);assert.equal(f.video().paused,false);
 f.end();await f.tick(0);assert.equal(f.hero.dataset.mediaId,'p1');
});
test('a failed video start skips that candidate once and reaches the next photograph',async()=>{
 const f=fixture({firstVideoFails:true});await f.install();assert.equal(f.hero.dataset.mediaSkipped,'v1');await f.tick(500);assert.equal(f.hero.dataset.mediaId,'p1');assert.equal(f.hero.dataset.mediaStep,'1');
});
test('persisted pagehide can resume, and later non-persisted pagehide still stops playback and timers',async()=>{
 const f=fixture();await f.install();f.pagehide(true);assert.equal(f.video().paused,true);f.window.dispatchEvent(new Event('pageshow'));await flush();assert.equal(f.video().paused,false);
 f.pagehide(false);assert.equal(f.video().paused,true);const id=f.hero.dataset.mediaId;await f.tick(120000);assert.equal(f.hero.dataset.mediaId,id);f.end();await f.tick(0);assert.equal(f.hero.dataset.mediaId,id);
});

test('quiet shuffled playback still waits for ended, and refresh restores the shuffled item and position',async()=>{
 const storage=new Map([['dsa-hero-shuffle-seed:explore','27']]);
 const first=fixture({storage,playbackMode:'shuffle'});await first.install();const initial=first.hero.dataset.mediaId;
 first.video().currentTime=18.75;first.video().dispatchEvent(new Event('timeupdate'));await first.tick(14000);
 assert.equal(first.hero.dataset.mediaId,initial,'shuffle changes order, never the duration of a playing clip');
 first.pagehide(false);
 const restored=fixture({storage,playbackMode:'shuffle'});await restored.install();
 assert.equal(restored.hero.dataset.mediaId,initial);assert.equal(restored.video().currentTime,18.75);
 restored.end();await restored.tick(0);assert.equal(restored.hero.dataset.mediaType,'image');
});

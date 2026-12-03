import test from 'node:test';
import assert from 'node:assert/strict';
import {prioritizedVideoLoop,mediaAt,mediaPosition,mediaSeconds} from './public/hero-flow.js';

const video=(id,date,extra={})=>({id,source_updated:date,homepage_current:true,...extra});
const ids=items=>items.map(item=>item.id);

test('four recent video slots per archive slot retain every older recording',()=>{
 const recent=[video('new1','2026-11-21 15:00:00'),video('new2','2026-11-20 15:00:00'),video('new3','2026-11-19 15:00:00')];
 const archive=[video('removed','2026-11-21 16:00:00',{homepage_current:false}),video('old','2026-10-02 16:00:00')];
 const loop=prioritizedVideoLoop([...archive,...recent]);
 assert.equal(loop[0].id,'new1');
 assert.equal(loop.filter(item=>item.id.startsWith('new')).length,loop.length*4/5);
 assert.deepEqual(new Set(ids(loop)),new Set(ids([...recent,...archive])));
 for(let index=0;index<loop.length;index+=5){
  assert.ok(loop.slice(index,index+4).every(item=>item.id.startsWith('new')));
  assert.ok(!loop[index+4].id.startsWith('new'));
 }
});

test('up to six current clips get equal foreground coverage without starving archives',()=>{
 const recent=Array.from({length:7},(_,index)=>video(`current${index}`,`2026-11-${21-index} 15:00:00`));
 const archive=Array.from({length:7},(_,index)=>video(`archive${index}`,'2025-10-01 10:00:00',{homepage_current:false}));
 const loop=prioritizedVideoLoop([...archive,...recent],1);
 const foreground=new Set(ids(recent.slice(0,6)));
 assert.equal(loop.filter(item=>foreground.has(item.id)).length,loop.length*4/5);
 assert.deepEqual(new Set(ids(loop)),new Set(ids([...recent,...archive])));
 assert.equal(new Set(recent.slice(0,6).map(item=>loop.filter(other=>other===item).length)).size,1);
 assert.equal(new Set([...archive,recent[6]].map(item=>loop.filter(other=>other===item).length)).size,1);
});

test('event-current clips can lead when no longer on the official homepage',()=>{
 const event=video('event','2026-11-21T12:00:00Z',{homepage_current:false,event_current:true});
 const home=video('homepage','2026-11-20T12:00:00Z');
 const archive=video('archive','2026-10-01T12:00:00Z');
 const loop=prioritizedVideoLoop([archive,home,event]);
 assert.equal(loop[0],event);
 assert.equal(loop.filter(item=>item===event||item===home).length,loop.length*4/5);
});

test('the source publication window excludes older current clips and ignores verification time',()=>{
 const recent=video('recent','2026-11-21T12:00:00Z');
 const boundary=video('boundary','2026-11-07T12:00:00Z');
 const old=video('old','2026-11-07T11:59:59Z',{checked_at:'2026-11-22T12:00:00Z'});
 const unknown={id:'unknown',checked_at:'2026-11-23T12:00:00Z'};
 const loop=prioritizedVideoLoop([old,unknown,boundary,recent]);
 assert.equal(loop[0],recent);
 assert.equal(loop.filter(item=>item===recent||item===boundary).length,loop.length*4/5);
 assert.deepEqual(new Set(ids(loop)),new Set(['recent','boundary','old','unknown']));
 assert.equal(unknown.source_updated,undefined);
});

test('unknown publication dates remain unknown and first observation only orders current undated clips',()=>{
 const published=video('published','2026-11-21T12:00:00Z');
 const earlier={id:'earlier',event_current:true,first_seen_at:'2026-11-20T12:00:00Z',checked_at:'2026-11-23T12:00:00Z'};
 const later={id:'later',event_current:true,observed_at:'2026-11-21T12:00:00Z'};
 const manual={id:'manual',first_seen_at:'2026-11-24T12:00:00Z'};
 const loop=prioritizedVideoLoop([earlier,later,manual,published]);
 assert.deepEqual(ids(loop.slice(0,3)),['published','later','earlier']);
 assert.equal(loop.filter(item=>item===manual).length,loop.length/5);
 assert.equal(earlier.source_updated,undefined);
 assert.equal(later.source_updated,undefined);
 assert.equal(prioritizedVideoLoop([manual,later])[0],later);
});

test('explicitly rejected or unplayable candidates do not displace published legacy media',()=>{
 const legacy=video('legacy','2026-11-20T12:00:00Z');
 const excluded=[
  video('unverified','2026-11-21T12:00:00Z',{verified:false}),
  video('disabled','2026-11-21T12:00:00Z',{disabled:true}),
  video('not-enabled','2026-11-21T12:00:00Z',{enabled:false}),
  video('not-playable','2026-11-21T12:00:00Z',{playable:false}),
  video('pending','2026-11-21T12:00:00Z',{verification_status:'pending'}),
  video('failed','2026-11-21T12:00:00Z',{verification:{status:'failed'}}),
  video('candidate','2026-11-21T12:00:00Z',{verification:'candidate'})
 ];
 assert.deepEqual(prioritizedVideoLoop([...excluded,legacy,null]),[legacy]);
});

test('duplicate ids and media sources do not consume priority positions or starve distinct clips',()=>{
 const first=video('first','2026-11-21T12:00:00Z',{src:'/hero-media/first.mp4'});
 const byId={...first,src:'/hero-media/other-variant.mp4'};
 const bySource=video('different-id','2026-11-21T12:00:00Z',{src:first.src});
 const second=video('second','2026-11-20T12:00:00Z',{source_url:'https://media.robertsspaceindustries.com/second.mp4'});
 const byRemote={...second,id:'second-copy'};
 const archive=video('archive','2026-10-01T12:00:00Z');
 const originals=[first,byId,bySource,second,byRemote,archive];
 const snapshot=structuredClone(originals);
 const loop=prioritizedVideoLoop(originals);
 assert.deepEqual(new Set(ids(loop)),new Set(['first','second','archive']));
 assert.equal(loop.filter(item=>item===first).length,loop.filter(item=>item===second).length);
 assert.deepEqual(originals,snapshot);
});

test('all archival and undated legacy records remain playable with safe pool offsets',()=>{
 const archive=[video('a','2026-01-01',{homepage_current:false}),video('b','2025-01-01',{homepage_current:false}),{id:'manual'}];
 assert.deepEqual(ids(prioritizedVideoLoop(archive)),['a','b','manual']);
 assert.deepEqual(ids(prioritizedVideoLoop(archive,-1)),['manual','a','b']);
 assert.deepEqual(ids(prioritizedVideoLoop(archive,Infinity)),['a','b','manual']);
 assert.deepEqual(prioritizedVideoLoop([]),[]);
 assert.deepEqual(prioritizedVideoLoop(null),[]);
});

test('authorized photography keeps its two slots per video and every item remains reachable',()=>{
 const images=Array.from({length:513},(_,index)=>({id:`photo${index}`,type:'image'}));
 const originals=[video('new1','2026-11-21T12:00:00Z'),video('new2','2026-11-20T12:00:00Z'),video('old','2026-01-01T12:00:00Z')];
 const videos=prioritizedVideoLoop(originals);
 const seen=new Set();
 for(let step=0;step<5000;step++){
  const media=mediaAt(step,images,videos);
  seen.add(media.id);
  assert.equal(media.type==='image',step%3!==0);
 }
 assert.equal(seen.size,images.length+originals.length);
 assert.equal(mediaAt(0,[],[]),null);
 assert.equal(mediaAt(513,images,[]),images[0]);
 assert.equal(mediaAt(videos.length,[],videos),videos[0]);
 const config={video_seconds:14,interval_seconds:8};
 assert.deepEqual(mediaPosition(14,true,true,config),{step:1,offset:0});
 assert.deepEqual(mediaPosition(22,true,true,config),{step:2,offset:0});
 assert.deepEqual(mediaPosition(30,true,true,config),{step:3,offset:0});
 assert.equal(mediaSeconds({type:'video'},config),14);
 assert.equal(mediaSeconds({type:'image'},config),8);
});

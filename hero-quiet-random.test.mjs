import test from 'node:test';
import assert from 'node:assert/strict';
import {createHeroMediaSequence,mediaAt,prioritizedVideoLoop} from './public/hero-flow.js';

const photographs=Array.from({length:5},(_,i)=>({id:'photo-'+i,type:'image',src:'/photo-'+i+'.webp'}));
const videos=Array.from({length:7},(_,i)=>({id:'video-'+i,type:'video',src:'/video-'+i+'.mp4',
 source_updated:i<2?'2026-11-22T00:00:00Z':'2025-01-01T00:00:00Z',event_current:i<2,homepage_current:i<2}));

test('quiet viewing gives every recent and archive video one slot per shuffled cycle',()=>{
 const before=structuredClone({photographs,videos});
 const at=createHeroMediaSequence(photographs,videos,{random:true,seed:1234});
 for(let cycle=0;cycle<3;cycle++){
  const ids=Array.from({length:videos.length},(_,i)=>at((cycle*videos.length+i)*3).id);
  assert.equal(new Set(ids).size,videos.length);
  assert.deepEqual(ids.slice().sort(),videos.map(row=>row.id).sort());
 }
 assert.deepEqual({photographs,videos},before,'shuffle never mutates the manual manifest');
});

test('quiet photographs have complete fresh shuffled cycles while the one-video/two-photo mix remains',()=>{
 const at=createHeroMediaSequence(photographs,videos,{random:true,seed:27});
 const ids=[];
 for(let step=0;ids.length<photographs.length*2;step++){
  const media=at(step);assert.equal(media.type,step%3===0?'video':'image');
  if(media.type==='image')ids.push(media.id);
 }
 const first=ids.slice(0,5),next=ids.slice(5);
 assert.equal(new Set(first).size,5);assert.equal(new Set(next).size,5);
 assert.notDeepEqual(first,next,'each completed photographic cycle receives another shuffle');
});

test('the same session seed and position restore the same item; session seeds vary first choices',()=>{
 const first=createHeroMediaSequence(photographs,videos,{random:true,seed:126});
 const restored=createHeroMediaSequence(photographs,videos,{random:true,seed:126});
 for(let step=0;step<90;step++)assert.equal(first(step).id,restored(step).id);
 const choices=new Set(Array.from({length:40},(_,seed)=>createHeroMediaSequence(photographs,videos,{random:true,seed})(0).id));
 assert.equal(choices.size,videos.length,'quiet first video is not always the newest item');
});

test('quiet cycles reject disabled or unverified candidates and deduplicate published aliases',()=>{
 const candidates=[...videos,{...videos[0],id:'alias'}, {id:'disabled',src:'/disabled.mp4',enabled:false},
  {id:'unverified',src:'/candidate.mp4',verification_status:'pending'}];
 const at=createHeroMediaSequence([],candidates,{random:true,seed:4});
 assert.deepEqual(Array.from({length:7},(_,step)=>at(step).id).sort(),videos.map(row=>row.id).sort());
 assert.equal(createHeroMediaSequence([],[],{random:true})(0),null);
 const photosOnly=createHeroMediaSequence(photographs,[],{random:true,seed:9});
 assert.equal(new Set(Array.from({length:5},(_,step)=>photosOnly(step).id)).size,5);
});

test('activity mode retains the existing recent-first weighted video order and fleet photo offset',()=>{
 const at=createHeroMediaSequence(photographs,videos,{videoOffset:1,imageOffset:17});
 const previous=prioritizedVideoLoop(videos,1);
 for(let step=0;step<90;step++)assert.equal(at(step),mediaAt(step,photographs,previous,17));
});

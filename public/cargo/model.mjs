import {buildDecks,deckFor,sameDeck} from './decks.mjs';
export const U=1.25;
export let ROOM={w:12.5,h:6.25,l:35};
export let DECKS=buildDecks([],null,ROOM);
export const supportDeck=i=>deckFor(i,DECKS);
export function exportDeckPlan(items){return items.map(i=>({...i,y:i.y-supportDeck(i).y}));}
export function importDeckPlan(items){if(!Array.isArray(items))throw Error('方案物品无效');return validatePlan(items.map(i=>{const d=supportDeck(i);if(!d)throw Error('未知装载甲板');return {...i,y:i.y+d.y};}));}
// Dimensions are from the versioned source; origins are explicitly illustrative.
export let GRIDS=[{name:'主网格',x:-5,z:-16,w:10,l:18.75,h:5},{name:'后网格',x:-3.75,z:5.25,w:7.5,l:11.25,h:5}];
export const TYPES=[{id:'1',name:'1 SCU',d:[1,1,1],scu:1,color:0x70b8b1},{id:'2',name:'2 SCU',d:[2,1,1],scu:2,color:0x72b4df},{id:'4',name:'4 SCU',d:[2,1,2],scu:4,color:0x8ea7e0},{id:'8',name:'8 SCU',d:[2,2,2],scu:8,color:0xb2a0d5},{id:'16',name:'16 SCU',d:[2,2,4],scu:16,color:0xdbb67e},{id:'24',name:'24 SCU',d:[2,2,6],scu:24,color:0xd79473},{id:'32',name:'32 SCU',d:[2,2,8],scu:32,color:0xd2c374},{id:'case',name:'工具箱 · 示意',d:[.64,.4,.4],scu:0,color:0x9daec0},{id:'barrel',name:'物资桶 · 示意',d:[.56,.88,.56],scu:0,color:0xbe939c}];
// Physical envelope from Orbgn_Powerbank, not its smaller cargo-volume metadata.
TYPES.push({id:'gp-xp',name:'校准站电池 · 尺寸框',d:[4,.624,2],scu:0,color:0xe1b966,envelope:true});
TYPES.push({id:'atls',name:'ATLS 机甲 · 示意',d:[2/U,2.8/U,1.8/U],scu:0,color:0xe6a04c,mech:true});
TYPES.push({id:'ursa-medivac',name:'医疗大熊座 · 比例简模',d:[6/U,3.5/U,8.75/U],scu:0,color:0xdbe1df,vehicle:true,freePlacement:true});
export function dims(item){const t=TYPES.find(t=>t.id===item.type);if(!t)throw Error('未知物品');const [w,h,l]=t.d.map(n=>n*U);return item.rot%2?{w:l,h,l:w}:{w,h,l};}
export function box(i){const d=dims(i);return {x:i.x-d.w/2,y:i.y,z:i.z-d.l/2,w:d.w,h:d.h,l:d.l};}
const eps=1e-6;
export function overlap(a,b){return Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>eps&&Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>eps&&Math.min(a.z+a.l,b.z+b.l)-Math.max(a.z,b.z)>eps;}
const footprint=(a,b)=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>eps&&Math.min(a.z+a.l,b.z+b.l)-Math.max(a.z,b.z)>eps;
export function gridFor(i){if(TYPES.find(t=>t.id===i.type)?.freePlacement)return undefined;const b=box(i);return GRIDS.find(g=>sameDeck(i,g)&&b.x>=g.x-eps&&b.x+b.w<=g.x+g.w+eps&&b.z>=g.z-eps&&b.z+b.l<=g.z+g.l+eps&&b.y>=(g.y||0)-eps&&b.y+b.h<=(g.y||0)+g.h+eps);}
// Four subdivisions per floor cell (2 × 2), requested simulation step.
// This is not a claim that every ship/build uses the same game locking interval.
export const SNAP_STEP=U/2;
export function snap(i){if(TYPES.find(t=>t.id===i.type)?.freePlacement)return {...i};const d=dims(i),g=GRIDS.find(g=>sameDeck(i,g)&&i.x>=g.x&&i.x<=g.x+g.w&&i.z>=g.z&&i.z<=g.z+g.l&&d.w<=g.w+eps&&d.l<=g.l+eps&&d.h<=g.h+eps);if(!g)return {...i};const axis=(value,start,extent,size)=>start+Math.max(0,Math.min(Math.floor((extent-size+eps)/SNAP_STEP),Math.round((value-size/2-start)/SNAP_STEP)))*SNAP_STEP+size/2;return {...i,x:axis(i.x,g.x,g.w,d.w),z:axis(i.z,g.z,g.l,d.l)};}
export function resting(i,items){const b=box(i);let y=supportDeck(i)?.y??0;for(const other of items){if(other.id===i.id||!sameDeck(i,other))continue;const a=box(other);if(footprint(b,a))y=Math.max(y,a.y+a.h);}return {...i,y};}
export function validate(i,items){const b=box(i),d=supportDeck(i);if(!d)return '未知装载甲板';if(b.x<d.x-eps||b.x+b.w>d.x+d.w+eps||b.z<d.z-eps||b.z+b.l>d.z+d.l+eps||b.y<d.y-eps||b.y+b.h>d.y+d.h+eps)return '超出货舱边界';const others=items.filter(x=>x.id!==i.id&&sameDeck(x,i)).map(box);if(others.some(a=>overlap(a,b)))return '与其他物品重叠';if(b.y>d.y+eps){let area=0;for(const a of others)if(Math.abs(a.y+a.h-b.y)<eps)area+=Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.z+a.l,b.z+b.l)-Math.max(a.z,b.z));if(area+eps<b.w*b.l)return '底部支撑不足';}return '';}
export function settle(items){const result=[];for(const item of [...items].sort((a,b)=>a.y-b.y)){const p=resting(item,result);result.push(validate(p,result)?item:p);}return result;}
export function cells(){return GRIDS.flatMap((g,gi)=>{const out=[];for(let y=0;y<Math.floor(g.h/U+1e-6);y++)for(let z=0;z<Math.floor(g.l/U+1e-6);z++)for(let x=0;x<Math.floor(g.w/U+1e-6);x++)out.push({x:g.x+x*U,y:(g.y||0)+y*U,z:g.z+z*U,w:U,h:U,l:U,gi,deck:g.deck||'main'});return out;});}
export function filled(c,items){let v=0;for(const i of items){if(TYPES.find(t=>t.id===i.type)?.freePlacement||!sameDeck(c,i))continue;const b=box(i);v+=Math.max(0,Math.min(c.x+c.w,b.x+b.w)-Math.max(c.x,b.x))*Math.max(0,Math.min(c.y+c.h,b.y+b.h)-Math.max(c.y,b.y))*Math.max(0,Math.min(c.z+c.l,b.z+b.l)-Math.max(c.z,b.z));}return v>=U**3-1e-5;}
export function validatePlan(data){if(!Array.isArray(data)||data.length>10000)throw Error('方案必须是最多10000件物品的列表');const seen=new Set();const clean=data.map(i=>{if(!TYPES.some(t=>t.id===i.type)||!['x','y','z'].every(k=>Number.isFinite(i[k]))||!Number.isInteger(i.rot)||typeof i.id!=='string'||seen.has(i.id))throw Error('方案含无效物品');seen.add(i.id);return {id:i.id,type:i.type,x:i.x,y:i.y,z:i.z,rot:i.rot%2,...(i.deck?{deck:i.deck}:{})};});for(const i of clean){const error=validate(i,clean);if(error)throw Error(error);}return clean;}


function configureBaseShip(ship){
 if(ship.layoutCalibration?.blocked){ GRIDS=[]; ROOM={w:0,h:0,l:0}; return; }
 if(ship.referenceLayout||ship.communityLayout){
  const src=(ship.referenceLayout||ship.communityLayout).grids;
  const minX=Math.min(...src.map(g=>g.x)),maxX=Math.max(...src.map(g=>g.x+g.width)),minZ=Math.min(...src.map(g=>g.z)),maxZ=Math.max(...src.map(g=>g.z+g.length));
  GRIDS=src.map((g,i)=>({name:'分区 '+(g.group+1)+' · 网格 '+(i+1),x:(g.x-(minX+maxX)/2)*U,y:g.y*U,z:(g.z-(minZ+maxZ)/2)*U,w:g.width*U,h:g.height*U,l:g.length*U,group:g.group,maxSize:g.maxSize}));
  ROOM={w:(maxX-minX)*U+2.5,l:(maxZ-minZ)*U+2.5,h:Math.max(...src.map(g=>g.y+g.height))*U+1.25};return;
 }
 // Erec 3.24.2 reference: C1 has parallel left/right grids. The aisle
 // width is not measured in that diagram; 2.5 m remains illustrative.
 if(ship.name==='C1 Spirit'||ship.name==='C1 Spirit Wikelo Special'){
  const source=ship.grids;
  if(source.length===2){const gap=2.5,w=source[0].width+gap+source[1].width,l=Math.max(...source.map(g=>g.length));ROOM={w:w+2.5,h:Math.max(...source.map(g=>g.height))+1.25,l:l+2.5};GRIDS=source.map((g,i)=>({name:i?'右侧网格':'左侧网格',x:-w/2+(i?source[0].width+gap:0),z:-g.length/2,w:g.width,h:g.height,l:g.length,external:g.external}));return;}
 }
 if(ship.id==='7533ff77-836c-4bd2-9171-487d9c63863c'){ROOM={w:12.5,h:6.25,l:35};GRIDS=[{name:'主网格',x:-5,z:-16,w:10,l:18.75,h:5},{name:'后网格',x:-3.75,z:5.25,w:7.5,l:11.25,h:5}];return;}
 const source=ship.grids,columns=source.length>4?Math.ceil(Math.sqrt(source.length)):1,rows=Math.ceil(source.length/columns),gap=2.5;
 const widths=Array.from({length:columns},(_,c)=>Math.max(...source.filter((_,i)=>i%columns===c).map(g=>g.width)));
 const lengths=Array.from({length:rows},(_,r)=>Math.max(...source.slice(r*columns,(r+1)*columns).map(g=>g.length)));
 const w=widths.reduce((a,b)=>a+b,0)+(columns-1)*gap,l=lengths.reduce((a,b)=>a+b,0)+(rows-1)*gap;
 ROOM={w:w+2.5,h:Math.max(...source.map(g=>g.height))+1.25,l:l+2.5};
 GRIDS=source.map((g,i)=>{const col=i%columns,row=Math.floor(i/columns);return {name:(g.external?'外部网格 ':'网格 ')+(i+1),x:-w/2+widths.slice(0,col).reduce((a,b)=>a+b,0)+col*gap,z:-l/2+lengths.slice(0,row).reduce((a,b)=>a+b,0)+row*gap,w:g.width,h:g.height,l:g.length,external:g.external};});
}

export function configureShip(ship){
 configureBaseShip(ship);
 DECKS=ship.layoutCalibration?.blocked?[]:buildDecks(GRIDS,ship.deckLayout,ROOM);
 if(!ship.deckLayout||!DECKS.length)return;
 GRIDS=GRIDS.map(g=>{const d=DECKS.find(d=>d.groups.includes(g.group));return {...g,deck:d.id,name:d.name+' · '+g.name,x:g.x-d.sourceX-d.sourceW/2,z:g.z-d.sourceZ-d.sourceL/2,y:g.y+d.y};});
 ROOM={w:Math.max(...DECKS.map(d=>d.w)),l:Math.max(...DECKS.map(d=>d.l)),h:Math.max(...DECKS.map(d=>d.y+d.h))};
}

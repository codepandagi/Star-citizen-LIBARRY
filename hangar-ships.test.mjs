import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {HANGAR_SHIPS,HANGAR_SHIP_INTERVAL,hangarShipIndex,renderHangarShipRotation} from './public/hangar-ships.js';

function fixture(){
 const images=HANGAR_SHIPS.map((ship,index)=>({complete:true,naturalWidth:100,dataset:{hangarShip:ship.id},active:index===0,classList:{toggle(name,value){images[index].active=value;}}}));
 return {images,root:{dataset:{},querySelectorAll:()=>images}};
}
test('七艘船以完整八秒区间轮换，保留 F8A 并循环回起点',()=>{
 assert.equal(HANGAR_SHIPS.length,7);
 assert.equal(new Set(HANGAR_SHIPS.map(ship=>ship.id)).size,7);
 assert.equal(HANGAR_SHIPS[0].src,'/hangar-f8a.png');
 assert.deepEqual(Array.from({length:7},(_,i)=>hangarShipIndex(i*HANGAR_SHIP_INTERVAL)),[0,1,2,3,4,5,6]);
 assert.equal(hangarShipIndex(HANGAR_SHIP_INTERVAL-1),0);
 assert.equal(hangarShipIndex(HANGAR_SHIP_INTERVAL*7),0);
});
test('未完成或损坏的素材不替换当前图案，成功加载后只激活一个图案',()=>{
 const {root,images}=fixture();
 images[1].complete=false;
 assert.equal(renderHangarShipRotation(root,8000),null);
 assert.equal(images[0].active,true);
 images[1].complete=true;images[1].naturalWidth=0;
 assert.equal(renderHangarShipRotation(root,8000),null);
 assert.equal(images[0].active,true);
 images[1].naturalWidth=100;
 assert.equal(renderHangarShipRotation(root,8000).id,'guardian-mx');
 assert.equal(images.filter(image=>image.active).length,1);
 assert.equal(root.dataset.ship,'guardian-mx');
});
test('减少动态偏好保留静态 F8A，不继续自动更换图案',()=>{
 const old=globalThis.matchMedia;
 globalThis.matchMedia=()=>({matches:true});
 try{const {root,images}=fixture();renderHangarShipRotation(root,16000);assert.equal(images[0].active,true);assert.equal(images[2].active,false);}finally{if(old===undefined)delete globalThis.matchMedia;else globalThis.matchMedia=old;}
});
test('公开来源清单中的全部原始素材保持完整哈希与透明通道记录',()=>{
 const review=JSON.parse(fs.readFileSync(new URL('./sources/hangar-ships-review-20261104.json',import.meta.url),'utf8'));
 assert.equal(review.assets.length,7);
 for(const row of review.assets){const bytes=fs.readFileSync(new URL(row.path,import.meta.url));assert.equal(bytes.length,row.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);assert.deepEqual(row.alpha_range,[0,255]);}
 assert(!JSON.stringify(review).includes('Desktop'));
});

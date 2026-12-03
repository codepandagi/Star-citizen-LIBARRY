// Original user-supplied blueprints; their pixels and alpha are preserved.
export const HANGAR_SHIPS=Object.freeze([
 {id:'f8a',name:'F8A 闪电',src:'/hangar-f8a.png'},
 {id:'guardian-mx',name:'守护者 MX',src:'/hangar-ships/guardian-mx.png'},
 {id:'f7a',name:'F7A 大黄蜂',src:'/hangar-ships/f7a.webp'},
 {id:'corsair',name:'海盗船',src:'/hangar-ships/corsair.png'},
 {id:'cutlass-black',name:'弯刀 黑色',src:'/hangar-ships/cutlass-black.png'},
 {id:'syulen',name:'Syulen',src:'/hangar-ships/syulen.png'},
 {id:'meteor',name:'流星',src:'/hangar-ships/meteor.png'}
].map(Object.freeze));
export const HANGAR_SHIP_INTERVAL=8000;
export function hangarShipIndex(now=Date.now(),count=HANGAR_SHIPS.length){
 return ((Math.floor(now/HANGAR_SHIP_INTERVAL)%count)+count)%count;
}
export function hangarShipsMarkup(){
 return '<span class="hangar-ship-beacon"><span class="hangar-ship-rotator">'+HANGAR_SHIPS.map((ship,index)=>`<img class="hangar-ship-icon${index===0?' is-active':''}" data-hangar-ship="${ship.id}" src="${ship.src}" alt="${ship.name}俯视蓝图" decoding="async" draggable="false">`).join('')+'</span></span>';
}
export function renderHangarShipRotation(root,now=Date.now()){
 const images=[...root.querySelectorAll('.hangar-ship-icon')];
 if(!images.length)return null;
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const wanted=reduced?0:hangarShipIndex(now,images.length);
 // A slow or failed image must not replace the currently visible blueprint.
 const target=images[wanted];
 if(!target.complete||!target.naturalWidth)return null;
 images.forEach(image=>image.classList.toggle('is-active',image===target));
 root.dataset.ship=target.dataset.hangarShip;
 return HANGAR_SHIPS.find(ship=>ship.id===target.dataset.hangarShip)||null;
}

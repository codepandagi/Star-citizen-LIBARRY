import {groupShips,searchShipGroups} from './catalog.mjs';
const $=s=>document.querySelector(s),host=$('#canvas');
const params=new URLSearchParams(location.search);
if(params.get('embedded')==='1')document.body.classList.add('cargo-embedded');
const catalog=await fetch('./ships.json').then(response=>response.ok?response.json():null).catch(()=>null);
const ships=catalog?.ships||[];
const shipGroups=groupShips(ships);
const requestedShip=params.get('ship');
const ship=ships.find(s=>s.id===requestedShip);
const selectShip=$('#ship-select');
$('#ship-count').textContent=catalog?'4.10.2 · '+shipGroups.length+' 个型号 / 布局':'飞船目录暂时无法读取';
function shipOptions(){
 const matches=searchShipGroups(shipGroups,$('#ship-search').value,ship?.id);
 if(ship&&!matches.some(g=>g.ship.id===ship.id))matches.unshift({ship});
 const prompt=new Option(matches.length?'请选择飞船':'未找到匹配型号','');
 selectShip.replaceChildren(prompt,...matches.map(({ship:s})=>new Option(
  s.zh+' / '+s.name+(shipGroups.filter(g=>g.ship.name===s.name).length>1?' · '+s.variant:''),s.id
 )));
 selectShip.value=ship?.id||'';
 selectShip.disabled=!matches.length;
}
$('#ship-search').oninput=shipOptions;
selectShip.onchange=()=>{
 const next=new URL(location.href);
 if(selectShip.value)next.searchParams.set('ship',selectShip.value);
 else next.searchParams.delete('ship');
 location.assign(next.href);
};
shipOptions();
if(!catalog)$('#status').textContent='飞船目录暂时无法读取，刷新后可重试。';
else if(requestedShip&&!ship)$('#status').textContent='链接中的飞船未收录，请从列表选择其他型号。';

if(ship){
const model=await import('./model.mjs');
const {U,supportDeck,exportDeckPlan,importDeckPlan,TYPES,dims,gridFor,snap,resting,validate,settle,cells,filled,validatePlan,configureShip}=model;
configureShip(ship);
const {ROOM,GRIDS,DECKS}=model;
const layout=ship.referenceLayout||ship.communityLayout;
const layoutRevision=ship.deckLayout?.revision||layout?.revision||ship.name+' illustrative';
const storageKey=(ship.deckLayout||layout?'cargo-lab-'+layoutRevision+'-':'cargo-lab-v2-')+ship.id;
$('h1').textContent=ship.zh;$('.intro').textContent=GRIDS.length+' 块网格 · '+(ship.capacity??'—')+' SCU 来源容量';
$('.stage-label').innerHTML='CARGO HOLD / '+GRIDS.length+' ZONES <small>'+(layout?'社区坐标布局 · 舱壁未建模':'未核实实际布局 · 仅网格数据实验')+'</small>';
const warning=document.createElement('p');warning.className='layout-warning';warning.textContent=layout?'已按社区坐标重建网格分组与层级；来源未注明游戏版本。外围地板仅为实验区，舱壁、门洞与自由空间未核实。':'未核实真实货舱：网格坐标、朝向、舱壁和自由空间为示意；不能据此判断游戏内实际装载能力。';$('.intro').after(warning);
const sameNames=catalog.ships.filter(s=>s.name===ship.name).length;
$('.source').innerHTML='<summary>尺寸与模拟范围</summary><p>'+ship.name+(sameNames>1?' / '+ship.variant:'')+'</p><p>'+ship.version+'</p>'+ship.grids.map((g,i)=>'<p>网格 '+(i+1)+'：'+g.width+' × '+g.length+' × '+g.height+' m · '+(g.scu??'—')+' SCU'+(g.external?' · 船外网格':'')+'</p>').join('')+'<p>尺寸采用本地游戏资料。分区位置、间距、朝向与周围空间为示意，未复刻船内通道、舱壁、门洞或升降机。外部网格也在实验地板上展示。未收录位置的数据不推断真实摆放能力。</p><p>工具箱与物资桶为尺寸占位体。采用几何碰撞与支撑检查，不模拟重量、惯性或磁力。</p><a href="ships.json" target="_blank">全部数据记录 ↗</a>';
$('.source').insertAdjacentHTML('beforeend','<p>校准站 GP-XP 工业电池：外形宽 5 × 长 2.5 × 高 0.78 m；货运高度字段为 0.5 m，碰撞采用外形高度。当前仅为透明尺寸框，非原始外观模型；未验证磁吸规则，不计入箱体 SCU。</p><a href="https://api.star-citizen.wiki/items/gp-xp-industrial-battery" target="_blank" rel="noopener">电池数据来源 ↗</a>');
if(layout){$('.source').innerHTML='<summary>布局来源与范围</summary><p>当前吸附采用每个地面格 2×2 细分（0.625 m 步进），用于细排实验；尚未取得 4.10 各船通用锁定步进的可靠证据。网格外面积与净高未实测，不能据此认定真实超载容量。</p><p>SC Cargo 社区坐标副本 · 2026-11-01 导入</p><p>保留来源分组、层级、相对坐标；每格 1.25 m。容量与本地版本相符，尚未完成同版本游戏实测。</p><p>地板边框是实验范围，不代表舱壁；外围留白不代表实际可放货空间。旧示意布局方案保留在原存储中，不套用到新坐标。</p><a href="'+layout.source+'" target="_blank" rel="noopener">社区坐标记录 ↗</a><p><a href="battery-source.json" target="_blank">GP-XP 电池尺寸来源 ↗</a></p>'; }
$('.source').insertAdjacentHTML('beforeend','<p><a href="research-review.json" target="_blank">本轮来源核查与未确认项目 ↗</a></p>');
if(ship.referenceLayout){
 $('.stage-label').innerHTML='CARGO HOLD / '+GRIDS.length+' ZONES <small>'+ (ship.layoutReview.status==='dimensions-corroborated'?'4.10.2 网格尺寸 · 舱壁未实测':'4.10.2 参考分区 · 间距未实测')+'</small>';
 warning.textContent=ship.layoutReview.note;
 $('.source').innerHTML='<summary>布局来源与范围</summary><p>当前吸附采用每个地面格 2×2 细分（0.625 m 步进），用于细排实验；尚未取得 4.10 各船通用锁定步进的可靠证据。网格外面积与净高未实测，不能据此认定真实超载容量。</p><p>Ratjack 4.10.2 参考图与本地 4.10.2 游戏资料交叉核对。</p><p>'+layout.spacingNote+'。外围地板仍为实验区，不代表实际货舱。</p><p>旧布局方案保留，不自动迁移至新分区。</p>';
}
if(ship.layoutReview){
 const review=ship.layoutReview,p=document.createElement('p'),a=document.createElement('a');
 p.textContent='4.10.2 核对：'+review.note;
 a.textContent='查看货舱参考图 · 第 '+review.page+' 页 ↗';a.href=review.source+'#page='+review.page;a.target='_blank';a.rel='noopener';
 $('.source').append(p,a);
 if(['partition-conflict','variant-unverified','orientation-unverified'].includes(review.status))warning.textContent=review.note;
}
$('.source').insertAdjacentHTML('beforeend','<p>ATLS 机甲为程序示意体：官网尺寸长 1.8 × 宽 2 × 高 2.8 m。提取数据存在尺寸差异；当前不是原始模型或实机碰撞体，不计入 SCU。</p><a href="https://robertsspaceindustries.com/en/ship-matrix" target="_blank" rel="noopener">ATLS 官网尺寸 ↗</a>');
$('.source').insertAdjacentHTML('beforeend','<p>医疗大熊座为比例简模：长 8.75、宽 6、高 3.5 m，来自 4.10.2 飞船资料。碰撞采用外包围盒，不含车轮压缩、舱门和真实内舱障碍。</p><a href="https://api.star-citizen.wiki/vehicles/rsi-ursa-medivac" target="_blank" rel="noopener">医疗大熊座尺寸来源 ↗</a>');
document.body.classList.remove('cargo-unselected');
$('#status').textContent='从左侧选择货物开始摆放';
if(ship.layoutCalibration?.blocked){
 const {showCalibration}=await import('./calibration-view.js');
 showCalibration(ship);
} else {
const [T,{OrbitControls}]=await Promise.all([import('three'),import('./vendor/OrbitControls.js')]);
let activeDeck=DECKS[0].id,deckOverview=false;
const activePlatform=()=>DECKS.find(d=>d.id===activeDeck);
let items=[],selected=null,pending=null,drag=null,ghost=null,history=[],lastPointer=null;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,1,.1,2000),renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0x000000,0);host.append(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.minDistance=5;controls.maxDistance=800;controls.maxPolarAngle=Math.PI/2-.02;controls.target.set(0,1,0);
scene.add(new T.HemisphereLight(0xc2e1ff,0x354455,2));const key=new T.DirectionalLight(0xffeccd,3);key.position.set(9,26,12);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.5,far:500});key.shadow.normalBias=.03;scene.add(key);
const deckObjects=new Map();
for(const d of DECKS){
 const layer=new T.Group();scene.add(layer);deckObjects.set(d.id,layer);
 const floor=new T.Mesh(new T.BoxGeometry(d.w,.18,d.l),new T.MeshStandardMaterial({color:0x35414b,roughness:.85,metalness:.15}));floor.position.set(d.x+d.w/2,d.y-.09,d.z+d.l/2);floor.receiveShadow=true;layer.add(floor);
 const border=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(d.w,d.h,d.l)),new T.LineBasicMaterial({color:0x6d8494,transparent:true,opacity:.25}));border.position.set(d.x+d.w/2,d.y+d.h/2,d.z+d.l/2);layer.add(border);
 const floorGrid=new T.GridHelper(40,32,0x536270,0x41505e);floorGrid.scale.x=d.w/40;floorGrid.scale.z=d.l/40;floorGrid.position.set(d.x+d.w/2,d.y+.002,d.z+d.l/2);layer.add(floorGrid);
}
for(const g of GRIDS){const zone=new T.Mesh(new T.PlaneGeometry(g.w,g.l),new T.MeshBasicMaterial({color:0x62baa5,transparent:true,opacity:.12,side:T.DoubleSide}));zone.rotation.x=-Math.PI/2;zone.position.set(g.x+g.w/2,(g.y||0)+.005,g.z+g.l/2);scene.add(zone);const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(g.w,g.h,g.l)),new T.LineBasicMaterial({color:0x77cdbb,transparent:true,opacity:.35}));outline.position.set(g.x+g.w/2,(g.y||0)+g.h/2,g.z+g.l/2);scene.add(outline);g.outline=outline;g.zone=zone;}
const cargoGroup=new T.Group();scene.add(cargoGroup);const meshMap=new Map(),cellList=cells(),cellGeometry=new T.BoxGeometry(U*.97,U*.97,U*.97),cellMaterial=new T.MeshBasicMaterial({color:0x78d2bd,transparent:true,opacity:.012,depthWrite:false});const cellMesh=new T.InstancedMesh(cellGeometry,cellMaterial,cellList.length);cellMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(cellMesh);const transform=new T.Object3D();
const edges=new T.EdgesGeometry(new T.BoxGeometry(U*.97,U*.97,U*.97)),edgePoints=[];for(const c of cellList){const a=edges.attributes.position;for(let k=0;k<a.count;k++)edgePoints.push(a.getX(k)+c.x+U/2,a.getY(k)+c.y+U/2,a.getZ(k)+c.z+U/2);}const gridLines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(edgePoints,3)),new T.LineBasicMaterial({color:0x6bc9b4,transparent:true,opacity:.05,depthWrite:false}));scene.add(gridLines);
const ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0),hit=new T.Vector3();
function iso(){const d=activePlatform(),size=Math.max(d.l,d.w,15);camera.position.set(size*.85,d.y+size*.85,size*1.05);controls.target.set(0,d.y+1,0);controls.update();$('#iso').classList.add('active');$('#top').classList.remove('active');}
function top(){const d=activePlatform();camera.position.set(0,d.y+Math.max(d.l,d.w/camera.aspect)*1.9,.01);controls.target.set(0,d.y,0);controls.update();$('#top').classList.add('active');$('#iso').classList.remove('active');}
iso();new ResizeObserver(()=>{const r=host.getBoundingClientRect();renderer.setSize(r.width,r.height);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();}).observe(host);
function ground(ev,y=0){const r=renderer.domElement.getBoundingClientRect();pointer.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);plane.constant=-y;return ray.ray.intersectPlane(plane,hit)?.clone();}
function pick(ev){ground(ev);const hits=ray.intersectObjects([...meshMap.values()].filter(m=>m.visible),true);return hits[0]?.object.userData.id||hits[0]?.object.parent?.userData.id;}
function labelTexture(text){const c=document.createElement('canvas');c.width=256;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#19252de8';ctx.fillRect(0,0,256,96);ctx.fillStyle='#e8f2f2';ctx.font='bold 36px sans-serif';ctx.textAlign='center';ctx.fillText(text,128,61);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
const labels=new Map(TYPES.map(t=>[t.id,labelTexture(t.scu?t.name:t.id.toUpperCase())]));
function atlsMesh(i,preview){
 const g=new T.Group(),body=new T.Group();g.userData.id=i.id;
 const part=(w,h,l,x,y,z,color)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,l),new T.MeshStandardMaterial({color,roughness:.65,transparent:preview,opacity:preview?.55:1}));m.position.set(x,y,z);m.userData.id=i.id;body.add(m);};
 for(const x of [-.48,.48]){part(.55,.22,1.35,x,.11,.12,0x303d43);part(.34,.96,.42,x,.7,0,0xe6a04c);part(.4,.28,.48,x,1.22,0,0x303d43);}
 part(1.05,.95,.72,0,1.8,0,0xe6a04c);part(.65,.55,.6,0,2.525,0,0x303d43);
 for(const x of [-.82,.82]){part(.36,.42,.6,x,2.12,0,0xe6a04c);part(.28,.85,.32,x,1.53,.1,0x303d43);part(.34,.3,.5,x,1.05,.25,0xe6a04c);}
 body.rotation.y=i.rot%2?Math.PI/2:0;g.add(body);
 const d=dims(i),outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(d.w,d.h,d.l)),new T.LineBasicMaterial({color:0xe6a04c,transparent:true,opacity:.35}));outline.position.y=d.h/2;g.add(outline);g.position.set(i.x,i.y,i.z);return g;
}
function roverMesh(i,preview){
 const g=new T.Group(),body=new T.Group();g.userData.id=i.id;
 const material=color=>new T.MeshStandardMaterial({color,roughness:.7,transparent:preview,opacity:preview?.5:1});
 const part=(w,h,l,x,y,z,color)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,l),material(color));m.position.set(x,y,z);m.userData.id=i.id;body.add(m);return m;};
 part(4.8,1.7,8.75,0,1.75,0,0xdbe1df);part(4.3,.85,5.9,0,3.075,.65,0xdbe1df);part(4.25,.75,1.7,0,2.8,-3.25,0x354d60);
 for(const x of [-2.5,2.5])for(const z of [-2.85,0,2.85]){const wheel=new T.Mesh(new T.CylinderGeometry(.85,.85,1,20),material(0x26313b));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.85,z);wheel.userData.id=i.id;body.add(wheel);}
 part(.13,.95,.28,2.44,2.1,.9,0xcb3338);part(.13,.28,.95,2.44,2.1,.9,0xcb3338);part(.13,.95,.28,-2.44,2.1,.9,0xcb3338);part(.13,.28,.95,-2.44,2.1,.9,0xcb3338);
 body.rotation.y=i.rot%2?Math.PI/2:0;g.add(body);const d=dims(i),line=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(d.w,d.h,d.l)),new T.LineBasicMaterial({color:0xc8dfdf,transparent:true,opacity:.35}));line.position.y=d.h/2;g.add(line);g.position.set(i.x,i.y,i.z);return g;
}
function cargo(i,preview=false){if(i.type==='ursa-medivac')return roverMesh(i,preview);if(i.type==='atls')return atlsMesh(i,preview);const d=dims(i),t=TYPES.find(t=>t.id===i.type),group=new T.Group();group.userData.id=i.id;if(t.envelope){const geo=new T.BoxGeometry(d.w,d.h,d.l);const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:t.color,transparent:true,opacity:preview?.12:.2,depthWrite:false}));mesh.position.y=d.h/2;mesh.userData.id=i.id;group.add(mesh);const edges=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:t.color}));edges.position.y=d.h/2;group.add(edges);group.position.set(i.x,i.y,i.z);return group;}const body=new T.Mesh(new T.BoxGeometry(d.w-.025,d.h-.025,d.l-.025),new T.MeshStandardMaterial({color:t.color,roughness:.6,metalness:.2,transparent:preview,opacity:preview?.65:1}));body.position.y=d.h/2;body.castShadow=!preview;body.receiveShadow=true;body.userData.id=i.id;group.add(body);const wire=new T.LineSegments(new T.EdgesGeometry(body.geometry),new T.LineBasicMaterial({color:0x14242e}));wire.position.copy(body.position);group.add(wire);const bandMaterial=new T.MeshStandardMaterial({color:0x30434c,roughness:.8});for(const z of [-.31,.31]){const b=new T.Mesh(new T.BoxGeometry(d.w+.01,.035,.05),bandMaterial);b.position.set(0,d.h+.002,d.l*z);group.add(b);}const sticker=new T.Mesh(new T.PlaneGeometry(Math.min(d.w*.72,2),Math.min(d.w*.72,2)*.375),new T.MeshBasicMaterial({map:labels.get(i.type),transparent:true}));sticker.rotation.x=-Math.PI/2;sticker.position.set(0,d.h+.025,0);group.add(sticker);group.position.set(i.x,i.y,i.z);return group;}
function dispose(g){g.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});g.removeFromParent();}
function updateGrid(){const visible=$('#grid').checked;cellMesh.visible=gridLines.visible=visible;let occupied=0,n=0;const points=[];for(const c of cellList){if(filled(c,items)){occupied++;continue;}if(DECKS.length>1&&!deckOverview&&c.deck!==activeDeck)continue;transform.position.set(c.x+U/2,c.y+U/2,c.z+U/2);transform.updateMatrix();cellMesh.setMatrixAt(n++,transform.matrix);const a=edges.attributes.position;for(let k=0;k<a.count;k++)points.push(a.getX(k)+c.x+U/2,a.getY(k)+c.y+U/2,a.getZ(k)+c.z+U/2);}cellMesh.count=n;cellMesh.instanceMatrix.needsUpdate=true;cellMesh.computeBoundingSphere();gridLines.geometry.dispose();gridLines.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3));for(let gi=0;gi<GRIDS.length;gi++){const g=GRIDS[gi],full=cellList.filter(c=>c.gi===gi).every(c=>filled(c,items));g.outline.visible=g.zone.visible=visible&&!full&&(deckOverview||DECKS.length===1||(g.deck||'main')===activeDeck);}$('#occupied').innerHTML=occupied+' <small>/ '+cellList.length+' 格</small>';$('#meter').style.width=occupied/Math.max(1,cellList.length)*100+'%';}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(items));}catch{}}
function remember(){history.push(JSON.stringify(items));if(history.length>40)history.shift();$('#undo').disabled=false;}
function render(savePlan=true){for(const m of meshMap.values())dispose(m);meshMap.clear();for(const i of items){const m=cargo(i);m.visible=deckOverview||(i.deck||'main')===activeDeck;cargoGroup.add(m);meshMap.set(i.id,m);}updateGrid();$('#total').textContent=items.length+' 件物品';$('#volume').textContent=items.reduce((s,i)=>s+TYPES.find(t=>t.id===i.type).scu,0)+' SCU 箱体容量';$('#items').replaceChildren();for(const i of items){const b=document.createElement('button');b.textContent=TYPES.find(t=>t.id===i.type).name+(DECKS.length>1?' · '+supportDeck(i).name:'')+' · '+(gridFor(i)?'网格内':'自由区');b.className=i.id===selected?'active':'';b.onclick=()=>{if(deckOverview||(i.deck||'main')!==activeDeck)switchDeck(i.deck||'main');select(i.id);};$('#items').append(b);}select(selected);if(savePlan)persist();$('#undo').disabled=!history.length;}
let selectionHelper=null;
function select(id){selected=items.some(i=>i.id===id)?id:null;if(selectionHelper){selectionHelper.geometry.dispose();selectionHelper.material.dispose();scene.remove(selectionHelper);selectionHelper=null;}const item=items.find(i=>i.id===selected);for(const id of ['rotate','duplicate','delete','focus'])$('#'+id).disabled=!item;$('#selected-name').textContent=item?TYPES.find(t=>t.id===item.type).name:'尚未选择';$('#dimensions').textContent=item?(()=>{const d=dims(item);return `${d.w.toFixed(2)} × ${d.l.toFixed(2)} × ${d.h.toFixed(2)} m`;})():'点击场景中的货物查看。';$('#placement').textContent=item?(gridFor(item)?'网格内 · '+gridFor(item).name:'网格外 · 自由摆放'):'—';if(item){selectionHelper=new T.BoxHelper(meshMap.get(id),0xe9f0b4);scene.add(selectionHelper);}$('#items').querySelectorAll('button').forEach((b,n)=>b.classList.toggle('active',items[n].id===selected));}
function status(s,error=false){$('#status').textContent=s;$('#status').style.color=error?'#ffb0a0':'#bde2d9';}
function cancel(){if(ghost){dispose(ghost);ghost=null;}if(drag){const original=meshMap.get(drag.item.id);if(original)original.visible=true;}pending=null;drag=null;$('#palette').querySelectorAll('button').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false');});controls.enabled=true;renderer.domElement.style.cursor='';status('已取消摆放');}
function preview(i){if(ghost)dispose(ghost);ghost=cargo(i,true);const error=validate(i,items);ghost.traverse(o=>{if(o.isMesh&&o.material?.color&&!o.material.map)o.material.color.set(error?0xde6e64:0x91d9bd);});scene.add(ghost);status(error||((gridFor(i)&&$('#snap').checked?'网格吸附':'自由摆放')+' · '+(i.y>supportDeck(i).y?'距本层地面 '+(i.y-supportDeck(i).y).toFixed(2)+' m':'本层地面')+' · 点击 / 松开确认'),!!error);return !error;}
function candidate(ev,item,offset={x:0,z:0},y=supportDeck(item).y){const p=ground(ev,y);if(!p)return item;let next={...item,x:p.x-offset.x,z:p.z-offset.z};if($('#snap').checked)next=snap(next);return resting(next,items);}
function begin(type){if(deckOverview)switchDeck(activeDeck);cancel();pending={id:crypto.randomUUID(),type,rot:0,x:0,y:activePlatform().y,z:0,deck:activeDeck};$('#palette').querySelectorAll('button').forEach(b=>{const on=b.dataset.type===type;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});renderer.domElement.style.cursor='crosshair';status('在舱内移动鼠标预览，点击放置 · R 旋转 · Esc 取消');}
function commit(item){const error=validate(item,items);if(error){status(error,true);return false;}remember();items=items.filter(i=>i.id!==item.id);items.push(item);items=settle(items);selected=item.id;cancel();render();status('已放置 · 可继续拖动调整');return true;}
renderer.domElement.addEventListener('pointerdown',ev=>{if(ev.button!==0||deckOverview)return;lastPointer=ev;if(pending){ev.stopImmediatePropagation();controls.enabled=false;pending=candidate(ev,pending);if(commit(pending))return;controls.enabled=true;return;}const id=pick(ev);if(!id){select(null);return;}ev.stopImmediatePropagation();select(id);const item=items.find(i=>i.id===id),p=ground(ev,item.y);drag={item:{...item},start:[ev.clientX,ev.clientY],offset:{x:p.x-item.x,z:p.z-item.z},next:null,moved:false};controls.enabled=false;renderer.domElement.setPointerCapture(ev.pointerId);renderer.domElement.style.cursor='grabbing';},true);
renderer.domElement.addEventListener('pointermove',ev=>{lastPointer=ev;if(pending){pending=candidate(ev,pending);preview(pending);return;}if(drag){if(Math.hypot(ev.clientX-drag.start[0],ev.clientY-drag.start[1])<3&&!drag.moved)return;drag.moved=true;meshMap.get(drag.item.id).visible=false;drag.next=candidate(ev,drag.item,drag.offset,drag.item.y);preview(drag.next);}});
renderer.domElement.addEventListener('pointerup',ev=>{if(!drag)return;const d=drag;if(d.moved&&d.next){if(!commit(d.next)){cancel();status('位置不可用，已保留原位',true);}}else cancel();controls.enabled=true;if(renderer.domElement.hasPointerCapture(ev.pointerId))renderer.domElement.releasePointerCapture(ev.pointerId);});
renderer.domElement.addEventListener('pointercancel',cancel);renderer.domElement.addEventListener('contextmenu',ev=>ev.preventDefault());
function rotate(){if(pending){pending.rot=1-pending.rot;if(lastPointer)pending=candidate(lastPointer,pending);preview(pending);return;}const i=items.find(i=>i.id===selected);if(!i)return;let next={...i,rot:1-i.rot};if($('#snap').checked)next=snap(next);next=resting(next,items);const err=validate(next,items);if(err){status('旋转失败：'+err,true);return;}commit(next);}
function remove(){if(!selected)return;remember();items=settle(items.filter(i=>i.id!==selected));selected=null;render();status('已移除，剩余货物自动落稳');}
function duplicate(){const i=items.find(i=>i.id===selected);if(i){begin(i.type);pending.rot=i.rot;status('移动鼠标放置副本');}}
for(const t of TYPES){const b=document.createElement('button');b.dataset.type=t.id;b.setAttribute('aria-pressed','false');b.innerHTML='<i class="swatch" style="background:#'+t.color.toString(16)+'"></i>'+t.name;b.onclick=()=>{if(pending?.type===t.id)cancel();else begin(t.id);};$('#palette').append(b);}
$('#rotate').onclick=rotate;$('#delete').onclick=remove;$('#duplicate').onclick=duplicate;$('#iso').onclick=iso;$('#top').onclick=top;$('#grid').onchange=updateGrid;$('#snap').onchange=()=>{if(pending&&lastPointer){pending=candidate(lastPointer,pending);preview(pending);}};$('#focus').onclick=()=>{const i=items.find(i=>i.id===selected);if(i){const d=dims(i);controls.target.set(i.x,i.y+d.h/2,i.z);camera.position.set(i.x+10,i.y+12,i.z+12);controls.update();}};
$('#undo').onclick=()=>{if(!history.length)return;cancel();items=JSON.parse(history.pop());selected=null;render();status('已撤销');};$('#clear').onclick=()=>{cancel();if(!items.length)return;remember();items=[];selected=null;render();status('货舱已清空 · 可撤销恢复');};
$('#demo').onclick=()=>{if(deckOverview)switchDeck(activeDeck);cancel();remember();items=items.filter(i=>(i.deck||'main')!==activeDeck);for(const g of GRIDS.filter(g=>(g.deck||'main')===activeDeck).slice(0,4)){for(const type of ['8','4','2','1']){const first={id:crypto.randomUUID(),type,x:g.x+dims({type,rot:0}).w/2,y:activePlatform().y,deck:activeDeck,z:g.z+dims({type,rot:0}).l/2,rot:0};if(!gridFor(first)||validate(first,items))continue;items.push(first);const upper=resting({...first,id:crypto.randomUUID()},items);if(gridFor(upper)&&!validate(upper,items))items.push(upper);break;}}selected=items.find(i=>(i.deck||'main')===activeDeck)?.id||null;render();iso();status('堆叠示例已载入 · 可直接拖动调整');};
$('#save').onclick=()=>{const blob=new Blob([JSON.stringify({schema:ship.deckLayout?'cargo-lab-v2':'cargo-lab-v1',layout:layoutRevision,shipId:ship.id,...(ship.deckLayout?{coordinateFrame:'deck-local',layoutMode:ship.deckLayout.mode}:{}),items:ship.deckLayout?exportDeckPlan(items):items},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='货舱堆放方案.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};$('#import').onclick=()=>$('#file').click();$('#file').onchange=async ev=>{try{const f=ev.target.files[0];if(!f)return;if(f.size>1000000)throw Error('方案文件过大');const data=JSON.parse(await f.text());if(!['cargo-lab-v1','cargo-lab-v2'].includes(data.schema))throw Error('不支持此方案格式');if(data.shipId!==ship.id)throw Error('请先切换到方案对应的飞船');if((layout||ship.deckLayout)&&data.layout!==layoutRevision)throw Error('方案布局版本不同，无法套用到社区坐标');if(ship.deckLayout&&(data.schema!=='cargo-lab-v2'||data.coordinateFrame!=='deck-local'))throw Error('分层方案坐标格式不同');const valid=ship.deckLayout?importDeckPlan(data.items):validatePlan(data.items);cancel();remember();items=valid;selected=null;render();status('方案已导入');}catch(e){status('导入失败：'+e.message,true);}finally{ev.target.value='';}};
document.addEventListener('keydown',ev=>{if(/INPUT|SELECT|TEXTAREA/.test(ev.target.tagName))return;if(ev.key==='Escape')cancel();if(ev.key.toLowerCase()==='r'){ev.preventDefault();rotate();}if(ev.key.toLowerCase()==='d'&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();duplicate();}if(ev.key==='Delete'){ev.preventDefault();remove();}if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='z'){ev.preventDefault();$('#undo').click();}});
function switchDeck(id){
 cancel();selected=null;activeDeck=id;deckOverview=false;
 for(const [key,layer]of deckObjects)layer.visible=key===id;
 document.querySelectorAll('#deck-controls button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.deck===id)));
 render();iso();status(activePlatform().name+' · 点击货物开始摆放');
}
if(DECKS.length>1){
 const section=document.createElement('div');section.id='deck-controls';section.className='deck-controls';
 const caption=document.createElement('strong');caption.textContent='装载甲板 · 分层示意';section.append(caption);
 for(const d of DECKS){const button=document.createElement('button');button.textContent=d.name;button.dataset.deck=d.id;button.setAttribute('aria-pressed',String(d.id===activeDeck));button.onclick=()=>switchDeck(d.id);section.append(button);}
 const overview=document.createElement('button');overview.textContent='分层总览';overview.dataset.deck='overview';overview.setAttribute('aria-pressed','false');overview.onclick=()=>{
 cancel();selected=null;deckOverview=true;for(const layer of deckObjects.values())layer.visible=true;
 document.querySelectorAll('#deck-controls button').forEach(b=>b.setAttribute('aria-pressed',String(b===overview)));
 render();const size=Math.max(ROOM.l,ROOM.w,ROOM.h);camera.position.set(size*.9,ROOM.h+size*.4,size*1.2);controls.target.set(0,ROOM.h/2,0);controls.update();status('分层展开示意 · 选择甲板后摆放，层间距离不代表实测高度');
};section.append(overview);
$('.capacity').before(section);
 warning.textContent=ship.deckLayout.note;
 $('.stage-label').innerHTML='CARGO HOLD / DECKS <small>分层独立摆放 · 高差未实测</small>';
 const detail=document.createElement('p');detail.textContent=ship.deckLayout.note;$('.source').append(detail);
}
for(const [id,layer]of deckObjects)layer.visible=id===activeDeck;
try{const saved=localStorage.getItem(storageKey);if(saved)items=validatePlan(JSON.parse(saved));}catch{status('保存方案无法恢复，已打开空货舱');}render(false);
for(const id of ['save','import','clear'])$('#'+id).disabled=false;
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});

}
}

import fs from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
const tree=JSON.parse(fs.readFileSync('sources/ship-model-tree.json','utf8').replace(/^\uFEFF/,''));
const modelMap=new Map(tree.filter(x=>x.path.endsWith('/model.glb')).map(x=>[x.path.slice(0,-10).trim().toLowerCase(),x]));
const raw=JSON.parse(fs.readFileSync(path.join(process.argv[2]||'F:/ASTRBOT/03-项目/DSA资料库','raw/vehicles_all.json'),'utf8'));const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});const ships=[];
for(const r of db.prepare("SELECT slug,payload FROM details WHERE kind='ships'").all()){
 const x=JSON.parse(r.payload);let v=x.raw;if(!v){const matches=raw.filter(v=>v.shipmatrix_name===x.name||v.name===x.name);const dimensions=new Set(matches.map(x=>JSON.stringify(x.dimension)));if(dimensions.size===1)v=matches.find(x=>!x.slug.includes('display'))||matches[0];}
 const dim=v?.dimension||v?.sizes||x.official_matrix?.dimension;if(!dim||![dim.width??dim.beam,dim.length,dim.height].every(x=>Number.isFinite(x)&&x>0))continue;
 const id=x.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),model=modelMap.get(x.name.trim().toLowerCase());const grids=new Map();for(const g of v?.cargo_grids||[]){if(![g.width,g.length,g.height].every(x=>Number.isFinite(x)&&x>0))continue;const key=JSON.stringify([g.uuid,g.width,g.length,g.height]);if(grids.has(key)){grids.get(key).source_occurrences++;continue;}grids.set(key,{width:g.width,length:g.length,height:g.height,scu:g.scu??null,max_box_scu:g.max_scu_box??null,source_occurrences:1,label:'货格 '+(grids.size+1)+' · '+g.width+' × '+g.length+' × '+g.height+' m',note:'重复 UUID/尺寸已折叠；源出现次数不视为已核实货格数量。货格在船内坐标未提供。'});}
 ships.push({id,kind:'ship',production_status:x.status,name:x.name,zh:x.zh,dim:{width:dim.width??dim.beam,length:dim.length,height:dim.height},manufacturer:x.manufacturer||v?.manufacturer?.name,size_class:v?.size_class,cargo:x.cargo??v?.cargo_capacity,vehicle:!!v?.is_vehicle,permalink:r.slug,grids:[...grids.values()],model_url:model?'/models/'+id+'.glb':null,remote_model:model?'https://huggingface.co/datasets/scsh/sc-ships/resolve/main/'+model.path.split('/').map(encodeURIComponent).join('/'):null,model_bytes:model?.size||null,game_version:v?.version,source_url:v?.web_url||x.official_matrix?.source_url,model_source:model?'scsh/sc-ships · CIG/RSI fan visualization':null});
}
const dimensions={1:[1.25,1.25,1.25],2:[1.25,2.5,1.25],4:[2.5,2.5,1.25],8:[2.5,2.5,2.5],16:[2.5,5,2.5],24:[2.5,7.5,2.5],32:[2.5,10,2.5]};
const boxes=Object.entries(dimensions).map(([n,[width,length,height]])=>({id:'cargo-'+n,kind:'cargo',name:n+' SCU 标准货箱',zh:Number(n)<=8?'万可存 / Stor*All 尺度参考':'标准货运集装箱尺度参考',scu:Number(n),dim:{width,length,height},source_url:'https://robertsspaceindustries.com/en/comm-link/engineering/16204-The-Shipyard-SCU-And-Cargo-Capacity',model_source:'程序生成的尺寸参考箱体，不是官方美术模型'}));
boxes.unshift({id:'cargo-eighth',kind:'cargo',name:'万可存 1/8 SCU 储物箱',scu:.125,dim:{width:.501,length:.504,height:.503},model_source:'程序生成的尺寸参考箱体',source_url:'https://api.star-citizen.wiki/items'});
const value={ships,boxes,date:'2026-10-23',units:'metres',model_repository:'https://huggingface.co/datasets/scsh/sc-ships',notices:['外形模型按资料长宽高归一化，仅用于尺度观察。','货格位置为示意锚点，不是实际舱内坐标；不推断舱门、坡道、碰撞和通行能力。','装载检测使用旋转包围盒，不能证明游戏内可装。']};
if(fs.existsSync('sources/official-models/catalog-overrides.json'))for(const row of JSON.parse(fs.readFileSync('sources/official-models/catalog-overrides.json'))){const ship=ships.find(x=>x.id===row.id);if(ship)Object.assign(ship,row);}
fs.writeFileSync('public/sandbox-catalog.json',JSON.stringify(value));db.close();console.log(JSON.stringify({ships:ships.length,models:ships.filter(x=>x.model_url).length,with_grids:ships.filter(x=>x.grids.length).length,boxes:boxes.length}));


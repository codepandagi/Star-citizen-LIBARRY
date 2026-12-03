import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';import {mineralName,mineralBase} from './public/material-names.js';
const root='sources/refining/',read=n=>JSON.parse(fs.readFileSync(root+n+'.json'));
const u=read('uex-stations'),m=read('uex-methods'),w=read('wiki-methods');
const codes={AGRI:'Agricium',ALUM:'Aluminium',BERY:'Beryl',BEXA:'Bexalite',BORA:'Borase',COPP:'Copper',CORU:'Corundum',GOLD:'Gold',HEPH:'Hephaestanite',IRON:'Iron',LARA:'Laranite',LIND:'Lindinium',QUAN:'Quantainium',QUAR:'Quartz',SAVR:'Savrilium',TARA:'Taranite',TITA:'Titanium',TORI:'Torite',TUNG:'Tungsten'};
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});const mats=db.prepare("SELECT payload FROM industry_nodes WHERE kind='material'").all().map(r=>JSON.parse(r.payload));
const minerals=Object.entries(codes).map(([code,name])=>({code,name,zh:mineralName(name),local_url:(()=>{const x=mats.find(m=>mineralBase(m.name)===mineralBase(name)&&!m.is_raw)||mats.find(m=>mineralBase(m.name)===mineralBase(name));return x?'/industry/material/'+x.id:null;})()}));db.close();
const region={ST:'斯坦顿',PY:'派罗',NX:'尼克斯'};
const localeUrl='https://github.com/StarCitizenToolBox/LocalizationData/blob/7994dd1cac9453883c3297c03d7cb9c936a4692a/chinese_(simplified)/global.ini';
// Same-build RR_*, *_JPStation, Delamar_Levski and Pyro_ruinstation location labels.
const localizedStations={
 'ARC-L1':'弧-L1 广袤森林站','ARC-L2':'弧-L2 活力小径站','ARC-L4':'弧-L4 黯淡幽谷站',
 'CRU-L1':'十-L1 雄心伟梦站','HUR-L1':'赫-L1 绿色林地站','HUR-L2':'赫-L2 坚贞梦想站',
 'MIC-L1':'微-L1 浅边站','MIC-L2':'微-L2 长林站','MIC-L5':'微-L5 现代伊卡洛斯站',
 'Checkmate':'死局空间站','Orbituary':'轨道讣闻站','Ruin Station':'废墟空间站','Levski':'列夫斯基',
 'Nyx Gateway (Stanton)':'尼克斯星门','Nyx Gateway (Pyro)':'尼克斯星门',
 'Pyro Gateway (Stanton)':'派罗星门','Pyro Gateway (Nyx)':'派罗星门',
 'Stanton Gateway (Nyx)':'斯坦顿星门','Stanton Gateway (Pyro)':'斯坦顿星门',
 'Terra Gateway (Stanton)':'泰拉星门',
};
function stationZh(name,system) {
 const label=localizedStations[name];
 if(!label)return name;
 return name.includes(' Gateway (')?`${label}（${system}侧）`:label;
}
const stations=u.rows.filter(r=>r.length>=23&&['ST','PY','NX'].includes(r[1])).map(r=>({id:r[0].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),name:r[0],zh:stationZh(r[0],region[r[1]]),region:region[r[1]],workload:r[2],observation_age:r.at(-1),bonuses:Object.fromEntries(Object.keys(codes).map((key,i)=>[key,r[i+3]===''?null:Number(r[i+3])])),source:'UEX',source_url:u.url}));
const profiles=[];
for(const f of fs.readdirSync(root+'scminer-profiles')){const p=JSON.parse(fs.readFileSync(root+'scminer-profiles/'+f)),t=p.text,at=k=>t[t.indexOf(k)+1],start=t.indexOf('Refinery Deck Ore Multipliers'),end=t.indexOf('Station Deck Amenities & Logistics'),bonuses={};for(let i=start;i<end;i++)if(/^[+-]\d+%$/.test(t[i]))bonuses[mineralBase(t[i-1])]=Number(t[i].replace('%',''));const slug=f.slice(0,-5);let name=slug.toUpperCase();if(!/^[a-z]{3}-l\d$/.test(slug))name=({'pyro-gateway':'Pyro Gateway (Stanton)','nyx-gateway-stanton':'Nyx Gateway (Stanton)','terra-gateway':'Terra Gateway (Stanton)','nyx-gateway-pyro':'Nyx Gateway (Pyro)','stanton-gateway':'Stanton Gateway (Pyro)','checkmate-station':'Checkmate','ruin-station':'Ruin Station',orbituary:'Orbituary',levski:'Levski'})[slug]||slug;const station=stations.find(s=>s.name===name);const security=t.find(x=>/^(High UEE Security|Medium Security|Lawless Outlaw Zone)$/.test(x)),facility=t.find(x=>/^(Lagrange Station|Surface City \/ Hub|Jump Point Gateway)$/.test(x));const serviceStart=t.indexOf('AVAILABLE SERVICES'),serviceEnd=t.indexOf('NEARBY MINING SECTORS');profiles.push({station_id:station?.id,name,source:'SCMINER',source_url:p.url,pads:at('DOCKING / PADS'),medical:at('MEDICAL FACILITY'),security,facility,services:t.slice(serviceStart+1,serviceEnd),bonuses});}
for(const name of ['Tin','Silicon','Pressurized Ice']){const x=mats.find(m=>mineralBase(m.name)===name&&!m.is_raw);minerals.push({code:{Tin:'TIN',Silicon:'SILI','Pressurized Ice':'PICE'}[name],name,zh:mineralName(name),local_url:x?'/industry/material/'+x.id:null,scminer_only:true});}
const methodZh={'Cormack':'科马克法','Dinyx Solventation':'迪尼克斯溶剂法','Electrostarolysis':'电解分离法','Ferron Exchange':'费隆交换法','Gaskin Process':'加斯金处理法','Kazen Winnowing':'卡赞风选法','Pyrometric Chromalysis':'高温色析法','Thermonatic Deposition':'热沉积法','XCR Reaction':'XCR 反应法'};
const wikiRows=w.rows.filter(r=>r.length===4&&/Cormack|Dinyx|Electro|Ferron|Gaskin|Kazen|Pyrometric|Thermonatic|XCR/.test(r[0]));
const methods=m.rows.filter(r=>r.length===4&&methodZh[r[0]]).map(r=>{const alt=wikiRows.find(x=>x[0].replace(' Method','')===r[0]);return {name:r[0],zh:methodZh[r[0]],yield:r[1],cost:r[2],speed:r[3],wiki:alt?{speed:alt[1],cost:alt[2],yield:alt[3]}:null,model_recovery:r[1]==='High'?.45:r[1]==='Moderate'?.3825:.315,model_source:'SCMINER 4.10.2 社区估算模型',model_url:'https://scminer.rocks/data/refineries',source_url:m.url};});
const out={checked_at:'2026-10-24',game_version:'4.10.2',stations,minerals,profiles,methods,sources:[{name:'UEX',url:u.url,scope:'20 个精炼站 × 19 矿种观察表，空格为未记录；工作负载及加减益为近30天社区观察汇总。'},{name:'UEX 精炼方式',url:m.url,scope:'9 种方式的定性评级，原表更新时间较旧，不宣称本轮已实测。'},{name:'Star Citizen Wiki',url:w.url,scope:'9 种方式的交叉核对，页面修订 2026-10-14。'},{name:'SCMINER',url:'https://scminer.rocks/data/refineries',scope:'18 个站点的设施与独立矿物修正；方法百分比仅为该站社区模型。'}]};
out.sources.push({name:'星际公民汉化盒子',url:localeUrl,scope:'4.10.2 LIVE 12881860 站点中文名。星门括号注明 UEX 所在侧。'});
fs.writeFileSync('public/refining-data.json',JSON.stringify(out,null,2));console.log(stations.length,'stations',profiles.length,'profiles',methods.length,'methods',minerals.length,'minerals');

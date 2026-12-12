import {openLibraryStore} from './library-store.js';
import {currentLibrary,readBundle,savedShipReferences,synchronizeLibrary,workspaceFiles} from './public/ccu-library-sync.js';
import {installCCUMarket} from './public/ccu-market.js';
import {installInventory} from './public/inventory-ui.js';
import {installRSISync} from './public/rsi-sync.js';
import {installFleetPlanner} from './public/fleet-planner-ui.js';

async function readData(file){
 const response=await fetch(new URL('./data/'+file+'.json',import.meta.url));
 if(!response.ok)throw Error('扩展内置资料无法读取');
 return response.json();
}

function requestLocalPlan(catalog,body){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./inventory-worker.js',import.meta.url),{type:'module'});
  const finish=(callback,value)=>{
   clearTimeout(timer);
   worker.terminate();
   callback(value);
  };
  const failed=()=>finish(reject,Error('浏览器本地求解暂不可用'));
  const timer=setTimeout(()=>finish(reject,Error('浏览器本地求解超时')),90000);
  worker.onmessage=({data})=>{
   if(data.error)finish(reject,Error(data.error));
   else finish(resolve,data.result);
  };
  worker.onerror=failed;
  worker.onmessageerror=failed;
  try{worker.postMessage({catalog,body});}catch{failed();}
 });
}

const site='https://scdsa.wiki';
function catalogRequest(catalog,files){
 const ships=new Map([...catalog.ships,...catalog.archivedShips].map(ship=>[ship.id,ship]));
 return async (path,options={})=>{
  const url=new URL(path,location.origin), params=url.searchParams;
  if(url.origin!==location.origin||options.method&&options.method!=='GET')throw Error('请前往网站提交玩家价格');
  switch(url.pathname){
   case '/api/config': return Response.json({offline:false});
   case '/api/ccu/upgrade-observations': return Response.json(catalog.upgradeObservations||{rows:catalog.officialOffers.filter(row=>row.availableNow===true)});
   case '/api/ccu/secondary-market': return Response.json(files.market);
   case '/api/ccu/ship-snapshot': return Response.json({ships:files.snapshot});
   case '/api/ccu/ship-price-history': {
    const records=files.history,ids=(params.get('ids')||'').split(',').slice(0,8);
    return Response.json({currency:'USD',ships:ids.map(id=>records.find(row=>row.id===id)||{id,error:'unknown_ship'})});
   }
   case '/api/ccu/prices': {
    const from=ships.get(params.get('from')),to=ships.get(params.get('to'));
    if(!from||!to||from===to)return Response.json({error:'请选择两个不同的型号'},{status:400});
    const difference=from.msrp>0&&to.msrp>0?(Math.round(to.msrp*100)-Math.round(from.msrp*100))/100:null;
    const sources=[from,to].filter(ship=>ship.rsi_url?.startsWith('https://')).map(ship=>({name:ship.zh||ship.name,url:ship.rsi_url}));
    sources.push({name:'RSI 升级规则',url:'https://support.robertsspaceindustries.com/hc/en-us/articles/115010056848-Ship-Upgrades-CCUs'});
    return Response.json({from,to,standard_difference:difference,sources,upgrade_observations:[],upgrade_observed_at:null});
   }
   case '/api/ccu/feedback': {
    const endpoint=new URL('/api/ccu/feedback',site);
    endpoint.search=url.search;
    return fetch(endpoint,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(8000)});
   }
   default: throw Error('未收录的目录请求');
  }
 };
}

function installLibraryButton({bundle,active,getStore}){
 const button=document.getElementById('library-sync'),label=button.querySelector('span'),status=document.getElementById('library-status');
 const summary=meta=>{
  const {added,modified,removed,tables,images,removedImages}=meta.summary;
  const parts=['新增 '+added,'修改 '+modified,'移除 '+removed];
  if(tables)parts.push('参考资料 '+tables+' 组');
  if(images||removedImages)parts.push('船图更新 '+images+'、移除 '+removedImages);
  return parts.join(' · ');
 };
 function lastCheck(meta){
  const checked=new Date(meta.checkedAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  const stamp=Object.values(meta.summary).some(Number)?summary(meta):'已是最新';
  const count=Object.keys(meta.index.records).filter(key=>key.startsWith('ship:')).length;
  status.textContent=count+' 个型号 · '+checked+' · '+stamp;
  status.title=meta.mode==='compat'?'公开快照已核对。逐船历史合并可用的带日期记录。':'已核对各型号、历史记录和图片的版本。';
 }
 if(active.meta)lastCheck(active.meta);
 else status.textContent='内置资料 · '+[...active.records.keys()].filter(key=>key.startsWith('ship:')).length+' 个型号';
 let pending=false,editing=false;
 document.addEventListener('input',event=>{if(event.target.matches('input,textarea,select,[contenteditable=true]'))editing=true;});
 const scanning=()=>Boolean(document.querySelector('#rsi-sync-cancel:not([hidden])'));
 button.disabled=false;
 button.addEventListener('click',async()=>{
  if(pending){
   if(scanning()){status.textContent='个人机库同步完成后即可刷新应用';return;}
   location.reload();return;
  }
  button.disabled=true;button.setAttribute('aria-busy','true');label.textContent='正在更新';
  try{
   const run=async()=>synchronizeLibrary({bundle,store:await getStore(),referenced:()=>savedShipReferences(localStorage),progress:message=>{status.textContent=message;}});
   const meta=await navigator.locks.request('dsa-public-library-update',{ifAvailable:true},lock=>{
    if(!lock)throw Error('另一工作台正在更新资料');return run();
   });
   lastCheck(meta);
   if(meta.index.revision!==active.index.revision){
    pending=true;
    if(!editing&&!scanning()&&!document.querySelector('dialog[open],#advanced-planner[open]')){location.reload();return;}
    status.textContent+=' · 已保存，刷新后应用';
   }
  }catch(error){
   const connection=error instanceof TypeError||['AbortError','TimeoutError'].includes(error.name);
   status.textContent=(connection?'无法连接资料服务':error.message)+'，继续使用当前资料';
  }finally{
   label.textContent=pending?'刷新应用':'更新资料库';button.removeAttribute('aria-busy');button.disabled=false;
  }
 });
}

async function mount(){
 const preference=matchMedia('(prefers-color-scheme: dark)');
 const setAppearance=()=>{document.documentElement.dataset.theme=preference.matches?'dark':'light';};
 setAppearance();preference.addEventListener('change',setAppearance);
 const bundle=await readBundle(readData);
 let storePromise;
 const getStore=()=>storePromise??=openLibraryStore().catch(error=>{storePromise=null;throw error;});
 let active=bundle;
 try{active=await currentLibrary(bundle,await getStore());}catch{}
 const files=workspaceFiles(active,bundle),catalog=files.catalog;
 const personalCatalog=catalog.archivedShips.length?{...catalog,ships:[...catalog.ships,...catalog.archivedShips]}:catalog;
 if(!Array.isArray(catalog?.ships)||!catalog.ships.length)throw Error('扩展内置目录为空');
 sessionStorage.setItem('dsa-inventory-active','1');
 const inventory=installInventory(personalCatalog,()=>{});
 installRSISync(personalCatalog,inventory);
 const oldTab=new URLSearchParams(location.search).get('tab');
 const {workbench}=installCCUMarket(catalog,inventory,{
  host:document.getElementById('workspace'),initialPane:oldTab==='planner'?'planner':'hangar',
  fetchData:catalogRequest(catalog,files),communitySite:site
 });
 const advanced=document.getElementById('advanced-planner');
 workbench.root.querySelector('[role=tabpanel][data-pane=planner]').append(advanced);
 advanced.hidden=false;
 let installed=false;
 advanced.addEventListener('toggle',()=>{
  if(!advanced.open||installed)return;
  installFleetPlanner(catalog,inventory,location.search,{
   requestPlan:body=>requestLocalPlan(catalog,body),
   requestEvidence:()=>Promise.resolve(files.evidence),requestHistory:()=>Promise.resolve(files.evidence)
  });
  installed=true;
 });
 if(oldTab==='planner')advanced.open=true;
 installLibraryButton({bundle,active,getStore});
 document.getElementById('workspace-status').hidden=true;
}

mount().catch(()=>{
 const status=document.getElementById('workspace-status');
 status.textContent='无法打开库存工作区。请重新加载扩展后再试。';
});

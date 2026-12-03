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

async function mount(){
 const catalog=await readData('catalog');
 if(!Array.isArray(catalog?.ships)||!catalog.ships.length)throw Error('扩展内置目录为空');
 const tabs=document.querySelector('.workspace-tabs');
 const buttons=[...tabs.querySelectorAll('[data-tab]')];
 const show=tab=>{
  for(const button of buttons){
   const current=button.dataset.tab===tab;
   button.setAttribute('aria-pressed',String(current));
   document.getElementById(button.dataset.tab).hidden=!current;
  }
 };
 for(const button of buttons)button.addEventListener('click',()=>{
  const url=new URL(location.href);
  url.searchParams.set('tab',button.dataset.tab);
  history.replaceState(null,'',url);
  show(button.dataset.tab);
 });
 // This private extension origin persists its own synchronized inventory.
 sessionStorage.setItem('dsa-inventory-active','1');
 const inventory=installInventory(catalog,()=>{});
 installRSISync(catalog,inventory);
 installFleetPlanner(catalog,inventory,location.search,{
  requestPlan:body=>requestLocalPlan(catalog,body),
  requestEvidence:()=>readData('evidence')
 });
 show(new URLSearchParams(location.search).get('tab')==='planner'?'planner':'wb');
 tabs.hidden=false;
 document.getElementById('workspace-status').hidden=true;
}

mount().catch(()=>{
 const status=document.getElementById('workspace-status');
 status.textContent='无法打开库存工作区。请重新加载扩展后再试。';
});

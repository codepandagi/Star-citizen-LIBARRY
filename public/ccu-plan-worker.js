import {plan} from './planner.mjs';
import {planFleet} from './fleet-planner.mjs';

self.onmessage=({data:{kind,catalog,input}})=>{
 try{
  const result=kind==='fleet'?planFleet(catalog,input):plan(catalog,input);
  self.postMessage({result});
 }catch(error){
  self.postMessage({error:error.message||'求解失败'});
 }
};

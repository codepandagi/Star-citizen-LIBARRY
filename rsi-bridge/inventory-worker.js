import {planFleet} from './fleet-planner.mjs';

self.onmessage=({data:{catalog,body}})=>{
 try{
  self.postMessage({result:planFleet(catalog,JSON.parse(body))});
 }catch(error){
  self.postMessage({error:error.message||'求解失败'});
 }
};

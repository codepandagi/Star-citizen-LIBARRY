// Only public same-origin /models/*.glb assets enter this bounded cache.
export const MODEL_CACHE_NAME='dsa-public-ship-models-v1';
const abortError=()=>new DOMException('Model request cancelled','AbortError');
export function publicModelIdentity(def,origin){
 const url=new URL(def.model_url,origin);
 if(url.origin!==new URL(origin).origin||!/^\/models\/[a-z0-9-]+\.glb$/.test(url.pathname)||url.search||url.hash)throw Error('Only same-origin public GLB models are allowed');
 const hash=/^[a-f0-9]{64}$/i.test(def.model_sha256||'')?def.model_sha256.toLowerCase():null;
 const revision=hash||[def.model_bytes||'',def.model_checked||'',def.official_model_url||def.remote_model||''].join('|');
 return {url:url.href,hash,key:url.href+'#'+revision,hasRemoteSource:!!def.remote_model};
}
export function validateModelBytes(buffer,maxBytes=80*1024*1024){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>maxBytes)throw Error('Invalid or oversized GLB');
 const view=new DataView(buffer);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid GLB header or length');
 return buffer;
}
export function modelPixelRatio(deviceRatio,{interacting=false,saveData=false}={}){
 const ratio=Math.max(.5,Math.min(3,Number(deviceRatio)||1));
 return interacting?Math.min(ratio,saveData ? .7 : .85):Math.min(ratio,saveData?1:1.8);
}
function waitForModel(signal,ms){
 return new Promise((resolve,reject)=>{
  if(signal.aborted)return reject(abortError());
  const timeout=setTimeout(()=>{signal.removeEventListener('abort',cancel);resolve();},ms);
  function cancel(){clearTimeout(timeout);reject(abortError());}
  signal.addEventListener('abort',cancel,{once:true});
 });
}
export function createPublicModelCache({origin=globalThis.location?.origin||'http://localhost',fetcher=globalThis.fetch?.bind(globalThis),cacheStorage=globalThis.caches,crypto=globalThis.crypto,maxBytes=256*1024*1024,maxEntries=8,maxModelBytes=80*1024*1024,now=()=>Date.now()}={}){
 const flights=new Map(),indexURL=new URL('/models/.dsa-public-cache-index-v1',origin).href;
 let opened,rows=[],mutation=Promise.resolve(),disposed=false;
 const stats={network:0,persistentHits:0,shared:0,bytes:0,entries:0};
 async function digest(buffer){if(!crypto?.subtle)return null;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),b=>b.toString(16).padStart(2,'0')).join('');}
 async function open(){if(!opened)opened=(async()=>{if(!cacheStorage)return null;try{const cache=await cacheStorage.open(MODEL_CACHE_NAME),response=await cache.match(indexURL);if(response){const value=await response.json();rows=Array.isArray(value)?value.filter(r=>r&&typeof r.key==='string'&&/^[a-f0-9]{64}$/.test(r.hash)&&Number.isFinite(r.bytes)&&r.bytes>0&&r.bytes<=maxModelBytes&&r.url?.startsWith(origin+'/models/')):[];}return cache;}catch{return null;}})();return opened;}
 const contentURL=row=>{const url=new URL(row.url);url.searchParams.set('dsa-model-sha256',row.hash);return url.href;};
 const updateStats=()=>{stats.bytes=rows.reduce((sum,r)=>sum+r.bytes,0);stats.entries=rows.length;};
 async function persist(cache){await cache.put(indexURL,new Response(JSON.stringify(rows),{headers:{'Content-Type':'application/json'}}));updateStats();}
 function locked(action){const result=mutation.then(action,action);mutation=result.catch(()=>{});return result;}
 async function read(identity){const cache=await open();if(!cache)return null;try{return await locked(async()=>{const row=rows.find(r=>r.key===identity.key);if(!row)return null;const response=await cache.match(contentURL(row));if(!response){rows=rows.filter(r=>r!==row);await persist(cache);return null;}const buffer=validateModelBytes(await response.arrayBuffer(),maxModelBytes),hash=await digest(buffer);if(hash!==row.hash||(identity.hash&&hash!==identity.hash)){await cache.delete(contentURL(row));rows=rows.filter(r=>r!==row);await persist(cache);return null;}row.used=now();await persist(cache);stats.persistentHits++;return {buffer,sha256:hash,source:'browser-cache'};});}catch{return null;}}
 async function write(identity,result){const cache=await open();if(!cache||!result.sha256||result.buffer.byteLength>maxBytes)return;try{await locked(async()=>{const row={key:identity.key,url:identity.url,hash:result.sha256,bytes:result.buffer.byteLength,used:now()},url=contentURL(row);await cache.put(url,new Response(result.buffer,{headers:{'Content-Type':'model/gltf-binary','X-DSA-Content-SHA256':row.hash}}));rows=rows.filter(r=>r.key!==row.key);rows.push(row);rows.sort((a,b)=>b.used-a.used);while(rows.length>maxEntries||rows.reduce((sum,r)=>sum+r.bytes,0)>maxBytes){const removed=rows.pop();if(!rows.some(r=>contentURL(r)===contentURL(removed)))await cache.delete(contentURL(removed));}try{await persist(cache);}catch(error){await cache.delete(url);rows=rows.filter(r=>r!==row);throw error;}});}catch{/* Storage denial/quota must not prevent displaying the model. */}}
 async function requestModel(identity,signal){
 const url=new URL(identity.url);if(identity.hash)url.searchParams.set('dsa-model-version',identity.hash);
 const request=()=>fetcher(url.href,{signal,credentials:'omit',mode:'same-origin',redirect:'error'});
 stats.network++;
 let response=await request();
 // The public static server has only the GLBs included in the release.
 if(response.status===404&&identity.hasRemoteSource&&!response.headers.get('X-DSA-Model-State')){
  await response.body?.cancel();
  url.pathname='/api/sandbox-models/'+url.pathname.slice('/models/'.length);
  const deadline=now()+75000;
  response=await request();
  while(response.status===202&&response.headers.get('X-DSA-Model-State')==='pending'){
   await response.body?.cancel();
   if(now()>=deadline){const error=Error('Model download timed out');error.modelState='upstream';throw error;}
   await waitForModel(signal,2000);
   response=await request();
  }
 }
 return response;
 }
 async function transfer(identity,signal){const cached=await read(identity);if(signal.aborted)throw abortError();if(cached)return cached;
 const response=await requestModel(identity,signal);
 if(response.status!==200){const error=Error('Model HTTP '+response.status);error.modelState=response.headers?.get?.('X-DSA-Model-State');await response.body?.cancel();throw error;}
 if(Number(response.headers?.get?.('content-length'))>maxModelBytes)throw Error('Model exceeds cache limit');
 const buffer=validateModelBytes(await response.arrayBuffer(),maxModelBytes);if(signal.aborted)throw abortError();const hash=await digest(buffer);if(identity.hash&&hash!==identity.hash)throw Error('Model content hash mismatch');const result={buffer,sha256:hash,source:'network'};await write(identity,result);if(signal.aborted)throw abortError();return result;
 }
 function load(def,{signal}={}){
 if(disposed)return Promise.reject(abortError());let identity;try{identity=publicModelIdentity(def,origin);}catch(error){return Promise.reject(error);}if(signal?.aborted)return Promise.reject(abortError());let flight=flights.get(identity.key);
 if(!flight){const controller=new AbortController();flight={controller,users:0,settled:false};flight.promise=transfer(identity,controller.signal).finally(()=>{flight.settled=true;if(flights.get(identity.key)===flight)flights.delete(identity.key);});flights.set(identity.key,flight);}else stats.shared++;
 flight.users++;return new Promise((resolve,reject)=>{let done=false;const finish=(fn,value)=>{if(done)return;done=true;signal?.removeEventListener('abort',cancel);flight.users--;fn(value);if(!flight.users&&!flight.settled){flight.controller.abort();if(flights.get(identity.key)===flight)flights.delete(identity.key);}};const cancel=()=>finish(reject,abortError());signal?.addEventListener('abort',cancel,{once:true});flight.promise.then(value=>finish(resolve,value),error=>finish(reject,error));});
 }
 return {load,identity:def=>publicModelIdentity(def,origin).key,stats,dispose(){disposed=true;for(const flight of flights.values())flight.controller.abort();flights.clear();}};
}
// Parsed scenes are shared while in use. Only unused scenes can be evicted/disposed.
export function createModelLeaseCache({key,load,dispose=()=>{},maxIdle=3}={}){
 const entries=new Map();let clock=0,closed=false;
 function trim(){const idle=[...entries.entries()].filter(([,e])=>e.ready&&!e.claims).sort((a,b)=>a[1].used-b[1].used);while(idle.length>maxIdle){const [k,e]=idle.shift();entries.delete(k);dispose(e.value);}}
 function acquire(def,{signal}={}){if(closed||signal?.aborted)return Promise.reject(abortError());const k=key(def);let e=entries.get(k);const fromMemory=!!e?.ready;if(!e){const controller=new AbortController();e={controller,claims:0,ready:false,used:++clock};e.promise=Promise.resolve().then(()=>load(def,controller.signal)).then(value=>{e.value=value;e.ready=true;if(closed||!e.claims){if(entries.get(k)===e)entries.delete(k);dispose(value);}return value;},error=>{if(entries.get(k)===e)entries.delete(k);throw error;});entries.set(k,e);}e.claims++;e.used=++clock;
 return new Promise((resolve,reject)=>{let finished=false,released=false;function release(){if(released)return;released=true;e.claims--;e.used=++clock;if(closed&&e.ready&&!e.claims){dispose(e.value);return;}if(!e.claims&&!e.ready){e.controller.abort();if(entries.get(k)===e)entries.delete(k);}trim();}function cancel(){if(finished)return;finished=true;signal?.removeEventListener('abort',cancel);release();reject(abortError());}signal?.addEventListener('abort',cancel,{once:true});e.promise.then(value=>{if(finished)return;finished=true;signal?.removeEventListener('abort',cancel);resolve({value,release,fromMemory});},error=>{if(finished)return;finished=true;signal?.removeEventListener('abort',cancel);release();reject(error);});});}
 return {acquire,dispose(){closed=true;for(const e of entries.values()){e.controller.abort();if(e.ready&&!e.claims)dispose(e.value);}entries.clear();},get size(){return entries.size;}};
}

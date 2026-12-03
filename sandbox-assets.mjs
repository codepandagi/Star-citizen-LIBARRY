import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const downloads=new Map(),retryAfter=new Map();
const maxModelBytes=80*1024*1024;
const upstreamPrefix='https://huggingface.co/datasets/scsh/sc-ships/resolve/main/';
const modelCDN=/^(?:cas-bridge\.xethub\.hf\.co|cdn-lfs(?:-[a-z0-9-]+)?\.(?:hf\.co|huggingface\.co))$/;

function modelUnavailable(res,status,state,message,delay){
 const headers={'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-DSA-Model-State':state};
 if(delay)headers['Retry-After']=delay;
 res.writeHead(status,headers);
 res.end(res.req?.method==='HEAD'?undefined:message);
 return true;
}

async function modelResponse(source,signal){
 let url=new URL(source);
 for(let redirects=0;redirects<4;redirects++){
  const response=await fetch(url.href,{signal,redirect:'manual'});
  if(![301,302,303,307,308].includes(response.status))return response;
  const location=response.headers.get('location');
  await response.body?.cancel();
  if(!location)break;
  url=new URL(location,url);
  if(url.protocol!=='https:'||url.username||url.password||url.port||!(modelCDN.test(url.hostname)||url.href.startsWith(upstreamPrefix)))throw Error('模型重定向来源不合法');
 }
 throw Error('模型重定向失败');
}

async function modelBytes(source,ship,expectedHash,signal){
 const response=await modelResponse(source,signal);
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>maxModelBytes){
  await response.body?.cancel();
  throw Error('模型源暂不可用');
 }
 const chunks=[];
 let length=0;
 for await(const chunk of response.body){
  length+=chunk.byteLength;
  if(length>maxModelBytes)throw Error('模型超过缓存大小限制');
  chunks.push(chunk);
 }
 const bytes=Buffer.concat(chunks,length);
 if(length<20||bytes.toString('ascii',0,4)!=='glTF'||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==length||(ship.model_bytes&&ship.model_bytes!==length)||(expectedHash&&createHash('sha256').update(bytes).digest('hex')!==expectedHash))throw Error('模型格式或版本不一致');
 return bytes;
}

async function pinnedModelHash(root,ship){
 if(/^[a-f0-9]{64}$/.test(ship.model_sha256||''))return ship.model_sha256;
 try{
  const name=decodeURIComponent(new URL(ship.remote_model).pathname.slice(new URL(upstreamPrefix).pathname.length));
  const tree=JSON.parse(await fs.promises.readFile(path.join(root,'sources','ship-model-tree.json'),'utf8'));
  const hash=tree.find(row=>row.path===name&&row.lfs?.size===ship.model_bytes)?.lfs.oid;
  if(/^[a-f0-9]{64}$/.test(hash||''))return hash;
 }catch{/* Some legacy entries only have an original URL. */}
}

async function downloadModel(root,ship,file,expectedHash){
 if(!ship.remote_model.startsWith(upstreamPrefix))throw Error('模型来源不合法');
 expectedHash??=await pinnedModelHash(root,ship);
 let bytes;
 const deadline=AbortSignal.timeout(65000);
 if(expectedHash){
  const mirror=new URL(ship.remote_model);mirror.hostname='hf-mirror.com';mirror.searchParams.set('download','true');
  try{bytes=await modelBytes(mirror.href,ship,expectedHash,AbortSignal.any([deadline,AbortSignal.timeout(35000)]));}catch{/* The original URL remains available as a fallback. */}
 }
 bytes??=await modelBytes(ship.remote_model,ship,expectedHash,deadline);
 await fs.promises.mkdir(path.dirname(file),{recursive:true});
 const temporary=file+'.tmp';
 try{
  await fs.promises.writeFile(temporary,bytes);
  await fs.promises.rename(temporary,file);
 }finally{await fs.promises.rm(temporary,{force:true});}
}

export const sandboxModelFallbackPrefix='/api/sandbox-models/';

export async function sandboxAsset(root,u,res,{publicCacheDirectory}={}){
 const base=path.join(root,'public');
 if(u.pathname.startsWith('/vendor/')){
  const name=u.pathname.slice(8);
  if(!['three.module.js','three.core.js','OrbitControls.js','GLTFLoader.js','DRACOLoader.js','BufferGeometryUtils.js','THREE-LICENSE.txt','DRACO-LICENSE.txt','draco/draco_wasm_wrapper.js','draco/draco_decoder.wasm','draco/draco_decoder.js'].includes(name))return false;
  const file=path.join(base,'vendor',name);if(!fs.existsSync(file)){res.writeHead(404);res.end('本地模型解码资源缺失');return true;}
  const stat=fs.statSync(file);res.writeHead(200,{'Content-Type':name.endsWith('.js')?'text/javascript; charset=utf-8':name.endsWith('.wasm')?'application/wasm':'text/plain; charset=utf-8','Content-Length':stat.size,'Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff'});
  if(res.req?.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);return true;
 }
 const fallback=u.pathname.startsWith(sandboxModelFallbackPrefix);
 const modelPath=fallback?'/models/'+u.pathname.slice(sandboxModelFallbackPrefix.length):u.pathname;
 if(!/^\/models\/[a-z0-9-]+\.glb$/.test(modelPath))return false;
 const catalog=JSON.parse(fs.readFileSync(path.join(base,'sandbox-catalog.json'),'utf8')),ship=catalog.ships.find(x=>x.model_url===modelPath);if(!ship)return false;
 let file=path.join(base,modelPath.slice(1)),expectedHash=ship.model_sha256;
 if(!fs.existsSync(file)){
  if(fs.existsSync(path.join(root,'OFFLINE'))||(fallback?!publicCacheDirectory:process.env.DSA_OFFLINE==='1'))return modelUnavailable(res,404,'offline','离线包使用尺寸参考模型');
  if(!ship.remote_model?.startsWith(upstreamPrefix))return modelUnavailable(res,404,'missing','本地模型文件缺失');
  if(fallback){
   expectedHash=await pinnedModelHash(root,ship);
   if(!expectedHash)return modelUnavailable(res,404,'missing','外形文件缺少可核验的来源版本');
   file=path.join(publicCacheDirectory,expectedHash+'.glb');
  }
 }
 if(!fs.existsSync(file)){
  const remaining=Math.ceil((retryAfter.get(file)-Date.now())/1000);
  if(remaining>0)return modelUnavailable(res,503,'upstream','模型来源暂不可用，请稍后重试',remaining);
  if(res.req?.method==='HEAD')return modelUnavailable(res,202,'uncached','外形模型尚未缓存');
  if(!downloads.has(file)){
   if(downloads.size>=3)return modelUnavailable(res,503,'busy','模型下载繁忙，请稍后重试',2);
   downloads.set(file,downloadModel(root,ship,file,expectedHash).then(()=>true,()=>{
    const now=Date.now();
    for(const [key,until] of retryAfter)if(until<=now)retryAfter.delete(key);
    retryAfter.set(file,now+15000);
    return false;
   }).finally(()=>downloads.delete(file)));
  }
  // The public proxy has a shorter response timeout than a cold model download.
  if(fallback)return modelUnavailable(res,202,'pending','正在读取并核验外形文件',2);
  if(!await downloads.get(file))return modelUnavailable(res,503,'upstream','模型来源暂不可用，请稍后重试',15);
 }
 const stat=fs.statSync(file),etag='\"'+(expectedHash||stat.size.toString(16)+'-'+Math.trunc(stat.mtimeMs).toString(16))+'\"',version=u.searchParams.get('dsa-model-version'),cache=version&&version===expectedHash?'public,max-age=31536000,immutable':'public,max-age=0,must-revalidate',headers={'Content-Type':'model/gltf-binary','Content-Length':stat.size,'Cache-Control':cache,'ETag':etag,'X-Content-Type-Options':'nosniff'};if(res.req?.headers?.['if-none-match']===etag){res.writeHead(304,headers);res.end();return true;}res.writeHead(200,headers);if(res.req?.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);return true;
}

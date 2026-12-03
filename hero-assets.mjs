import fs from 'node:fs';import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {readHeroCatalog,runtimeHeroFile} from './hero-runtime.mjs';
const pending=new Map();
function catalog(root){return readHeroCatalog(root).assets||{};}
export function parseRange(value,size){if(!value)return null;const m=value.match(/^bytes=(\d*)-(\d*)$/);if(!m||!m[1]&&!m[2])return false;let start,end;if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return false;start=Math.max(0,size-suffix);end=size-1;}else{start=Number(m[1]);end=m[2]?Math.min(size-1,Number(m[2])):size-1;}return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<size&&end>=start?{start,end}:false;}
export async function cacheHeroAsset(root,pathname,{asset=catalog(root)[pathname],fetchImpl=fetch,signal,redirect='follow'}={}){
 if(!asset)throw Error('未登记素材');
 const publicRoot=path.resolve(root,'public'),target=path.resolve(publicRoot,'.'+pathname);
 if(!target.startsWith(publicRoot+path.sep))throw Error('非法路径');
 if(fs.existsSync(target)&&fs.statSync(target).size>0)return target;
 const published=runtimeHeroFile(root,pathname,{asset});
 if(published)return published;
 if(process.env.DSA_OFFLINE==='1'||fs.existsSync(path.join(root,'OFFLINE')))throw Error('离线包未收录此素材');
 const key=root+pathname;
 if(pending.has(key))return pending.get(key);
 const job=(async()=>{
  const u=new URL(asset.source_url);
  const allowed=url=>url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
   ['media.robertsspaceindustries.com','robertsspaceindustries.com'].includes(url.hostname);
  if(!allowed(u))throw Error('素材域名不在允许范围');
  const video=asset.type==='video',limit=video?75000000:15000000;
  const timeout=AbortSignal.timeout(video?45000:15000);
  const r=await fetchImpl(u,{redirect,signal:signal?AbortSignal.any([signal,timeout]):timeout});
  if(!r.ok)throw Error('素材源 HTTP '+r.status);
  if(!allowed(new URL(r.url||u)))throw Error('素材重定向域名异常');
  if(!r.body||Number(r.headers.get('content-length'))>limit){
   await r.body?.cancel();
   throw Error('素材过大或无响应内容');
  }
  const chunks=[];
  let bytes=0;
  for await(const chunk of r.body){
   bytes+=chunk.length;
   if(bytes>limit)throw Error('素材过大');
   chunks.push(chunk);
  }
  const buffer=Buffer.concat(chunks);
  if(!buffer.length)throw Error('空素材');
  if(video&&(pathname.endsWith('.webm')?buffer.subarray(0,4).toString('hex')!=='1a45dfa3':buffer.toString('ascii',4,8)!=='ftyp'))throw Error('视频格式不匹配');
  if(!video&&!/image\//i.test(r.headers.get('content-type')||''))throw Error('非图片响应');
  fs.mkdirSync(path.dirname(target),{recursive:true});
  const temp=target+'.partial-'+randomUUID();
  try{
   fs.writeFileSync(temp,buffer);
   fs.renameSync(temp,target);
  }finally{
   fs.rmSync(temp,{force:true});
  }
  return target;
 })();
 pending.set(key,job);
 try{return await job;}finally{pending.delete(key);}
}
export async function heroAsset(root,req,u,res){
 if(!/^\/(posters\/ship-\d+\.(jpg|jpeg|png|webp)|hero-media\/rsi-\d+(?:-(?:1280|1920|[a-f0-9]{12}))?\.(mp4|webm|jpg|jpeg|png|webp))$/.test(u.pathname))return false;
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return true;}
 if(!catalog(root)[u.pathname]){res.writeHead(404);res.end();return true;}
 try{
  const file=await cacheHeroAsset(root,u.pathname),size=fs.statSync(file).size,ext=path.extname(file).slice(1),range=parseRange(req.headers.range,size);
  const headers={'Content-Type':['mp4','webm'].includes(ext)?'video/'+ext:'image/'+(ext==='jpg'?'jpeg':ext),'Cache-Control':'public,max-age=86400','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes'};
  if(range===false){res.writeHead(416,{...headers,'Content-Range':'bytes */'+size});res.end();return true;}
  const status=range?206:200;
  res.writeHead(status,{...headers,'Content-Length':range?range.end-range.start+1:size,...(range?{'Content-Range':`bytes ${range.start}-${range.end}/${size}`}:{})});
  if(req.method==='HEAD')res.end();
  else{const stream=fs.createReadStream(file,range||{});stream.on('error',()=>res.destroy());stream.pipe(res);}
 }catch(e){console.error('Hero asset:',u.pathname,e.message);res.writeHead(502,{'Cache-Control':'no-store'});res.end('素材暂不可用');}
 return true;
}

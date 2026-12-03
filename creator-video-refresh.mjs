import fs from 'node:fs/promises';
import {join} from 'node:path';
import {verifiedVideoOwner} from './public/creators.js';

const videoDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'});
const authorizedCreator=creator=>creator.authorized_updates||creator.official_video_display;
const validDate=value=>Number.isSafeInteger(value)&&value>0&&Number.isFinite(new Date(value*1000).getTime());

function mergeVideos(old,accepted,mid,order,limit){
 const byBv=new Map();
 for(const video of [...(old||[]),...accepted]){
  if(video.sc_verified===true&&verifiedVideoOwner(video,mid))byBv.set(video.bvid,video);
 }
 const value=order==='latest'?(video=>validDate(video.published_at)?video.published_at:0):
  (video=>Number.isFinite(video.plays)?video.plays:0);
 return [...byBv.values()].sort((a,b)=>value(b)-value(a)).slice(0,limit);
}

export async function refreshCreatorVideos(root=process.cwd()){
 const configPath=join(root,'creator-refresh.config.json');
 const catalogPath=join(root,'public/creators/catalog.json');
 const cachePath=join(root,'public/creators/videos.json');
 const config=JSON.parse(await fs.readFile(configPath,'utf8'));
 if(config.enabled!==true||!config.feed_url){
  console.log('可选创作者 feed 未启用。保留已核对的投稿。');
  return;
 }
 const feed=new URL(config.feed_url);
 if(feed.protocol!=='https:'||feed.username||feed.password)throw Error('仅接受不含凭据的 HTTPS 公开资料源');
 const response=await fetch(feed,{signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('公开资料源返回 '+response.status);
 const next=await response.json();
 const catalog=JSON.parse(await fs.readFile(catalogPath,'utf8'));
 const previous=JSON.parse(await fs.readFile(cachePath,'utf8'));
 const checks=new Map();
 const limit=Number.isSafeInteger(config.videos_per_creator)?Math.min(5,Math.max(1,config.videos_per_creator)):5;
 const orders=['latest','popular'].filter(order=>!Array.isArray(config.sorts)||config.sorts.includes(order));

 // Feed rows are candidates. The separate video endpoint supplies identity and publication time.
 async function verify(video,mid){
  const url='https://api.bilibili.com/x/web-interface/view?bvid='+video.bvid;
  if(!checks.has(video.bvid)){
   checks.set(video.bvid,(async()=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('投稿核验 HTTP '+response.status);
    const result=await response.json();
    if(result.code!==0)throw Error('投稿核验 API '+result.code);
    return result.data;
   })());
  }
  const source=await checks.get(video.bvid);
  const checkedAt=new Date().toISOString();
  const checked={
   ...video,owner_uid:String(source?.owner?.mid),owner_verified:source?.bvid===video.bvid&&String(source.owner?.mid)===mid,
   owner_evidence:url,owner_checked_at:checkedAt,metadata_checked_at:checkedAt
  };
  if(!verifiedVideoOwner(checked,mid))throw Error('投稿 BV 或上传者 UID 不匹配：'+video.bvid);
  if(!validDate(source.pubdate))throw Error('投稿发布时间未核实：'+video.bvid);
  checked.published_at=source.pubdate;
  checked.published_label=videoDate.format(source.pubdate*1000);
  if(Number.isSafeInteger(source.stat?.view)&&source.stat.view>=0){
   checked.plays=source.stat.view;
   checked.play_label=String(source.stat.view);
  }
  return checked;
 }

 const active=catalog.creators.filter(authorizedCreator);
 let updated=0;
 for(const creator of active){
  const mid=String(creator.mid),incoming=next.accounts?.[mid];
  if(!incoming)continue;
  const account=previous.accounts[mid]||{mid};
  let changed=false;
  for(const order of orders){
   const candidates=incoming[order];
   if(!Array.isArray(candidates)||!candidates.length)continue;
   if(candidates.length>20)throw Error('投稿候选超过单次核验上限：'+mid+' / '+order);
   const accepted=[];
   for(const video of candidates){
    if(!/^BV\w{10}$/.test(video?.bvid)||video.sc_verified!==true||
     !['.jpg','.png'].some(ext=>video.cover==='/creators/videos/'+video.bvid+ext)||
     video.url!=='https://www.bilibili.com/video/'+video.bvid+'/')throw Error('投稿核验字段、封面或视频链接无效');
    if((await fs.stat(join(root,'public'+video.cover))).size<=1000)throw Error('投稿的本地封面未就绪：'+video.bvid);
    accepted.push(await verify(video,mid));
   }
   account[order]=mergeVideos(account[order],accepted,mid,order,limit);
   changed=true;
  }
  if(!changed)continue;
  account.mid=mid;
  const feedCheckedAt=typeof incoming.checked_at==='string'?Date.parse(incoming.checked_at):NaN;
  if(feedCheckedAt>(Date.parse(account.checked_at)||0))account.checked_at=incoming.checked_at;
  account.owner_checked_at=new Date().toISOString();
  previous.accounts[mid]=account;
  updated++;
 }
 if(!updated){
  console.log('公开资料源未返回可核验候选。保留已核对的投稿。');
  return;
 }
 for(const mid of Object.keys(previous.accounts)){
  if(!active.some(creator=>String(creator.mid)===mid))delete previous.accounts[mid];
 }
 // Commit only after all proposed videos pass. Failed calls leave the previous cache available.
 previous.owner_checked_at=new Date().toISOString();
 await fs.copyFile(cachePath,cachePath+'.backup');
 await fs.writeFile(cachePath+'.tmp',JSON.stringify(previous,null,2)+'\n');
 await fs.rename(cachePath+'.tmp',cachePath);
 console.log('创作者投稿已核对归属及发布时间，和既有核验记录合并。');
}

if(import.meta.main)await refreshCreatorVideos();

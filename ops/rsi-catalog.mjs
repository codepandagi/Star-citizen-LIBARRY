import {createHash,randomUUID} from 'node:crypto';
import {chmod,lstat,mkdir,readFile,realpath,rename,unlink,writeFile} from 'node:fs/promises';
import {dirname,isAbsolute,join,relative,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {robotsAllows} from './rsi-news.mjs';

const origin='https://robertsspaceindustries.com';
const endpoint=origin+'/graphql';
const directory=origin+'/en/pledge/ships';
const maxBytes=4*1024*1024;
const hour=3_600_000;
const challenge=/cf-chl-|captcha-container|verify (?:that )?you are (?:a )?human|<title>\s*(?:just a moment|attention required|access denied)/i;
const hash=bytes=>bytes?createHash('sha256').update(bytes).digest('hex'):null;
const query=`query GetShipList($query: SearchQuery!, $storeFront: String = "pledge") {
 store(name:$storeFront,browse:true) { search(query:$query) { count totalCount resources { ... on RSIShip {
  id title name url slug type focus msrp purchasable productionStatus lastUpdate publishStart
  manufacturerId featuredForShipList minCrew maxCrew manufacturer { name }
  imageComposer { name slot url }
 } } } }
}`;
function within(root,file){const part=relative(root,file);return !isAbsolute(part)&&part!=='..'&&!part.startsWith('..'+(process.platform==='win32'?'\\':'/'));}
async function bytes(file){
 try{const info=await lstat(file);if(!info.isFile()||info.size>maxBytes)throw Error('目录缓存文件类型或大小无效');return await readFile(file);}
 catch(error){if(error.code==='ENOENT')return null;throw error;}
}
const parse=value=>value?JSON.parse(value.toString('utf8').replace(/^\uFEFF/,'')):null;
async function atomic(file,value,mode=0o640){
 const temporary=file+'.'+randomUUID()+'.tmp';
 try{await writeFile(temporary,value,{flag:'wx',mode,flush:true});if(mode===0o644)await chmod(temporary,mode);await rename(temporary,file);}
 finally{await unlink(temporary).catch(()=>{});}
}
async function body(response){
 const reader=response.body.getReader(),parts=[];let total=0;
 try{while(true){const row=await reader.read();if(row.done)return Buffer.concat(parts).toString('utf8');total+=row.value.length;if(total>maxBytes)throw Error('官方目录响应过大');parts.push(row.value);}}
 finally{await reader.cancel().catch(()=>{});}
}
function validSnapshot(value){
 return value?.source_url===directory&&value.endpoint===endpoint&&Number.isFinite(Date.parse(value.checked_at))&&
  Array.isArray(value.ships)&&value.ships.length>0&&value.ships.every(row=>/^\d+$/.test(String(row?.id))&&
   typeof row.name==='string'&&row.name.trim()&&(row.msrp===null||Number.isSafeInteger(row.msrp)&&row.msrp>=0)&&
   typeof row.purchasable==='boolean'&&(row.productionStatus===null||typeof row.productionStatus==='string'))&&
  new Set(value.ships.map(row=>String(row.id))).size===value.ships.length;
}
function compare(before,next){
 const old=new Map((before?.ships||[]).map(row=>[String(row.id),row]));
 return next.ships.flatMap(row=>{
  const prior=old.get(String(row.id));
  if(!prior)return [{entry:row.name,field:'新增官方船型',before:null,after:{id:row.id,msrp:row.msrp,purchasable:row.purchasable,productionStatus:row.productionStatus},source:directory}];
  return ['msrp','purchasable','productionStatus'].flatMap(field=>prior[field]===row[field]?[]:
   [{entry:row.name,field,before:prior[field],after:row[field],source:directory}]);
 });
}

export function createRsiCatalog(config,{fetcher=fetch,now=Date.now,pause=sleep}={}){
 return async function collect(context={}){
  const options=config.commerce;
  if(options?.catalogEnabled!==true)return null;
  const observed=now(),checkedAt=new Date(observed).toISOString();
  const signal=context.signal||new AbortController().signal;
  const stateRoot=resolve(config.stateDirectory),project=await realpath(resolve(config.projectRoot));
  await mkdir(stateRoot,{recursive:true,mode:0o700});
  const stateDirectory=await realpath(stateRoot);
  if(within(project,stateDirectory))throw Error('官方目录运行状态必须独立于站点版本');
  const target=options.publishSnapshot;
  if(typeof target!=='string'||!isAbsolute(target)||target.endsWith('official-ships.json')!==true)throw Error('需要配置官方目录的独立发布快照');
  const targetDirectory=await realpath(dirname(target));
  if(relative(resolve(target),join(targetDirectory,'official-ships.json'))!==''||within(project,targetDirectory)||within(stateDirectory,targetDirectory))throw Error('官方目录发布位置无效');
  const stateFile=join(stateDirectory,'rsi-catalog-state.json');
  const gateFile=join(stateDirectory,'rsi-source-state.json');
  const candidateFile=join(stateDirectory,'rsi-catalog-candidate.json');
  const backupDirectory=join(stateDirectory,'catalog-backups');
  const state=parse(await bytes(stateFile))||{};
  const gate=parse(await bytes(gateFile))||{};
  const newsState=parse(await bytes(join(stateDirectory,'rsi-news-state.json')))||{};
  const saveState=values=>atomic(stateFile,JSON.stringify(Object.assign(state,values)));
  const source='RSI 官方船体目录、新船和销售标记';
  const result=(status,summary,extra={})=>({status,source,summary,online:false,...extra});
  const verification=(status,detail)=>[{item:'官方船体目录',sourceName:'RSI GetShipList',sourceUrl:directory,
   method:'完整分页核对准确型号、税前 MSRP、开发状态与目录购买标记，并回读正式接口。',status,detail,checkedAt}];
  const readback=async snapshot=>{
   const base=new URL(config.publicOrigin);
   if(base.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(base.hostname)||base.username||base.password)throw Error('官方目录回读仅使用既有本机接口');
   const response=await fetcher(new URL('/api/ccu/catalog?scope=ships',base),{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(12_000)])});
   if(!response.ok)return false;
   const value=JSON.parse(await body(response));
   if(!Array.isArray(value.ships)||value.ships.some(row=>!/^\d+$/.test(String(row?.id))))return false;
   const items=new Map(value.ships.map(row=>[String(row.id),row]));
   if(items.size!==value.ships.length)return false;
   const usable=snapshot.ships.filter(row=>row.msrp>0);
   return usable.length>0&&usable.every(row=>{
    const served=items.get(String(row.id));
    return served?.name?.trim().toLowerCase()===row.name.trim().toLowerCase()&&served.msrp===row.msrp/100&&
     (served.msrp_checked_at===snapshot.checked_at||served.official_checked_at===snapshot.checked_at);
   });
  };
  async function reconcile(pending){
   if(pending.file!==target||!/^[a-f0-9]{64}$/.test(pending.after)||pending.before!==null&&!/^[a-f0-9]{64}$/.test(pending.before))throw Error('官方目录待核记录无效');
   const current=await bytes(target);
   if(hash(current)===pending.before){await saveState({pending:null});return null;}
   if(hash(current)!==pending.after)return result('failed','官方目录发布后出现其他修改，已保留现值。');
   const snapshot=parse(current);let passed=false;
   try{passed=await readback(snapshot);}catch{}
   if(passed){await saveState({pending:null});return result('changed','官方目录差异已发布并回读。',{
    online:true,changes:pending.changes,verification:verification('verified','完整目录价与正式规划型号及核验时点一致。'),
    metrics:{checkedAt:snapshot.checked_at,lastSuccessAt:snapshot.checked_at,models:snapshot.ships.length,published:true,pageReadback:'verified'}});}
   if(hash(await bytes(target))!==pending.after)return result('failed','目录回读期间出现其他修改，保留现值并待核。');
   if(pending.before){const old=await bytes(join(backupDirectory,pending.before+'.json'));if(hash(old)!==pending.before)throw Error('目录备份校验失败');await atomic(target,old,0o644);}
   else await unlink(target);
   await saveState({pending:null});
   return result('restored','官方目录未通过页面回读，已恢复此前快照。',{verification:verification('failed','未回读到本次目录值。')});
  }
  if(state.pending){
   if(context.mode==='preview')return result('deferred','官方目录存在待核发布，先由正式执行核对。');
   const prior=await reconcile(state.pending);if(prior)return prior;
  }
  const sharedBlock=Math.max(Date.parse(gate.retryAt)||0,newsState.lastIssue==='拒绝、限流或人机验证'?Date.parse(newsState.retryAt)||0:0);
  const retryAt=Math.max(sharedBlock,Date.parse(state.retryAt)||0);
  if(retryAt>observed)return result('backoff','RSI 来源仍处于退避，保留已有目录。',{
   retryable:false,metrics:{retryAt:new Date(retryAt).toISOString(),lastSuccessAt:state.lastSuccessAt||null},verification:verification('backoff','按既有退避期限继续等待。')});
  let candidate=parse(await bytes(candidateFile));
  const liveBytes=await bytes(target),live=parse(liveBytes);
  const seed=parse(await bytes(join(project,'sources/official-ships-observations.json')))||parse(await bytes(join(project,'sources/ships-sale-verified.json')));
  const baseline=[live,seed].filter(value=>validSnapshot(value)&&Date.parse(value.checked_at)<=observed)
   .sort((a,b)=>Date.parse(b.checked_at)-Date.parse(a.checked_at))[0];
  let blocked=false,retryHeader;
  if(!validSnapshot(candidate)||Date.parse(candidate.checked_at)>observed||
    baseline&&Date.parse(candidate.checked_at)<Date.parse(baseline.checked_at)||observed-Date.parse(candidate.checked_at)>=5*60_000){
   const request=(url,init={})=>fetcher(url,{...init,redirect:'manual',headers:{'User-Agent':'DSAOperations/0.3 (scdsa.wiki)',...init.headers},signal:AbortSignal.any([signal,AbortSignal.timeout(16_000)])});
   const check=async response=>{
    retryHeader=response.headers.get('Retry-After');
    blocked=[401,403,429].includes(response.status)||Boolean(response.headers.get('cf-mitigated'));
    const text=await body(response);if(challenge.test(text))blocked=true;
    if(blocked||!response.ok)throw Error('RSI HTTP '+response.status);
    return text;
   };
   try{
    let robots=gate.robots;
    if(typeof robots!=='string'||!(observed-Date.parse(gate.robotsAt)<24*hour)){
     context.progress?.('核对官方目录访问规则');
     robots=await check(await request(origin+'/robots.txt'));
     await atomic(gateFile,JSON.stringify({...gate,robots,robotsAt:checkedAt,retryAt:null}));
    }
    if(!robotsAllows(robots,'/graphql'))return result('deferred','RSI 规则未允许目录接口，本轮保留已有资料。');
    const ships=[];let total=null;
    for(let page=1;page<=20;page++){
     signal.throwIfAborted();context.progress?.('读取 RSI 舰船目录第 '+page+' 页');
     const response=await request(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},
      body:JSON.stringify({operationName:'GetShipList',query,variables:{query:{ships:{all:true},sort:{field:'name',direction:'asc'},limit:30,page}}})});
     const text=await check(response);
     if(!response.headers.get('Content-Type')?.includes('json'))throw Error('RSI 目录未返回 JSON');
     const data=JSON.parse(text),search=data?.data?.store?.search;
     if(data.errors?.length)throw Error('RSI 官方目录查询校验未通过：'+String(data.errors[0]?.message||'GraphQL').slice(0,180));
     if(!Number.isSafeInteger(search?.totalCount)||search.totalCount<1||search.totalCount>600||!Array.isArray(search.resources)||!search.resources.length)throw Error('RSI 目录页不完整');
     if(total!==null&&total!==search.totalCount)throw Error('RSI 目录在分页期间变化');total=search.totalCount;
     ships.push(...search.resources);
     if(ships.length>=total)break;
     await pause(1000,undefined,{signal});
    }
    candidate={checked_at:checkedAt,source_url:directory,endpoint,query_name:'GetShipList',scope:'官网公开船体目录；购买标记为观察时状态，具体限量库存和结账资格另核。',ships};
    if(!validSnapshot(candidate)||ships.length!==total||baseline&&ships.length<baseline.ships.length*.8)throw Error('RSI 全量目录缺项，保留旧资料');
    await atomic(candidateFile,JSON.stringify(candidate));await saveState({retryAt:null,lastIssue:null,lastSuccessAt:checkedAt});
   }catch(error){
    if(signal.aborted)throw signal.reason;
    const header=/^\d+$/.test(retryHeader||'')?Number(retryHeader)*1000:(Date.parse(retryHeader)||0)-observed;
    const next=new Date(observed+Math.max(blocked?24*hour:15*60_000,header)).toISOString();
    await saveState({retryAt:next,lastIssue:blocked?'拒绝、限流或人机验证':'目录响应或分页待核'});
    if(blocked)await atomic(gateFile,JSON.stringify({...gate,retryAt:next,lastIssue:'拒绝、限流或人机验证'}));
    return result(blocked?'deferred':'failed',blocked?'RSI 拒绝、限流或验证，已停止来源请求。':'官方目录未完整取得，保留原目录。',{
     retryable:!blocked,failed:[String(error.message).slice(0,240)],metrics:{retryAt:next,lastSuccessAt:state.lastSuccessAt||null},verification:verification(blocked?'backoff':'failed',String(error.message).slice(0,240)+'。保留原目录，遵守本轮退避期限。')});
   }
  }
  const changes=compare(baseline,candidate),metrics={checkedAt:candidate.checked_at,lastSuccessAt:candidate.checked_at,models:candidate.ships.length,newModels:changes.filter(row=>row.field==='新增官方船型').length};
  if(context.mode==='preview')return result(changes.length?'changed':'unchanged','官方目录已完整核对，已生成本轮预览。',{
   checked:candidate.ships.map(({id,name})=>({id,name})),changes,metrics,verification:verification('verified','完整目录已核对，预览尚未写入正式快照。')});
  const data=Buffer.from(JSON.stringify(candidate)),after=hash(data);
  if(hash(liveBytes)===after){await chmod(target,0o644);const passed=await readback(candidate);return result(passed?'unchanged':'pending',passed?'官方目录与正式接口一致。':'目录快照存在，正式回读仍待核。',{
   metrics:{...metrics,pageReadback:passed?'verified':'pending'},verification:verification(passed?'verified':'pending','核对现有目录快照与公开规划接口。')});}
  await mkdir(backupDirectory,{recursive:true,mode:0o700});
  const before=hash(liveBytes);
  if(before)await writeFile(join(backupDirectory,before+'.json'),liveBytes,{flag:'wx',mode:0o600}).catch(error=>{if(error.code!=='EEXIST')throw error;});
  if(hash(await bytes(target))!==before)throw Error('目录快照被其他修改改变，需重新核对');
  const pending={file:target,before,after,changes};
  await saveState({pending});await atomic(target,data,0o644);
  return await reconcile(pending)||result('failed','目录发布状态需要核对。');
 };
}

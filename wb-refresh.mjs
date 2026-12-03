import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const HOUR=3600000,DAY=24*HOUR,MIN_DELAY=15000;
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const activeServices=new Map();
const json=value=>JSON.stringify(value,null,2)+'\n';
const hash=value=>createHash('sha256').update(value).digest('hex');
const decode=text=>String(text).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&(?:amp|quot|apos|lt|gt|nbsp);|&#(?:x[0-9a-f]+|\d+);/gi,s=>({'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&nbsp;':' '}[s]??String.fromCodePoint(parseInt(s.slice(2,-1).replace(/^x/i,''),/^&#x/i.test(s)?16:10)))).trim();
const dayKey=now=>new Date(now).toISOString().slice(0,10);
const cadenceDay=(now,zone='UTC')=>new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const nameKey=value=>String(value).toLowerCase().replace(/[^a-z0-9]/g,'');
const validDay=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
const sourceAllowed=source=>{try{const url=new URL(source.url);return url.protocol==='https:'&&!url.username&&!url.password&&!url.hash&&(source.kind==='official_news'&&url.hostname==='robertsspaceindustries.com'&&/^\/(?:en\/)?comm-link(?:\/|$)/.test(url.pathname)||source.kind==='test_ccu_table'&&url.hostname==='testsquadron.com'&&/^\/threads\/[a-z0-9-]+\.\d+\/$/.test(url.pathname));}catch{return false;}};
const officialEvidence=url=>{try{const u=new URL(url);return u.protocol==='https:'&&u.hostname==='robertsspaceindustries.com'&&/^\/(?:en\/)?comm-link\/(?:transmission|engineering|spectrum-dispatch)\/[\w-]+$/.test(u.pathname)&&!u.username&&!u.password;}catch{return false;}};

export function validateWbRefreshConfig(input={}){
 const config={...input};
 config.normal_interval_ms=Math.max(6*HOUR,Number(input.normal_interval_ms)||0);
 config.event_interval_ms=Math.max(30*60000,Number(input.event_interval_ms)||0);
 config.host_delay_ms=Math.max(MIN_DELAY,Number(input.host_delay_ms)||0);
 config.max_requests_per_run=Math.min(3,Math.max(1,Math.trunc(Number(input.max_requests_per_run)||3)));
 config.timeout_ms=Math.min(20000,Math.max(1000,Number(input.timeout_ms)||20000));
 config.max_bytes=Math.min(2*1024*1024,Math.max(1024,Number(input.max_bytes)||1572864));
 config.robots_ttl_ms=Math.max(DAY,Number(input.robots_ttl_ms)||DAY);
 try{new Intl.DateTimeFormat('en',{timeZone:input.cadence_timezone||'UTC'});config.cadence_timezone=input.cadence_timezone||'UTC';}catch{config.cadence_timezone='UTC';}
 config.user_agent=String(input.user_agent||'DsaLibraryWbRefreshBot/1.0').replace(/[\r\n]/g,'').slice(0,240);
 config.sources=(input.sources||[]).filter(source=>source.enabled!==false&&sourceAllowed(source));
 config.confirmed_events=(input.confirmed_events||[]).filter(event=>event.verification==='official_explicit_dates'&&officialEvidence(event.source_url)&&/^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2})$/.test(event.starts_at||'')&&/^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:\d{2})$/.test(event.ends_at||'')&&Date.parse(event.starts_at)<Date.parse(event.ends_at)&&validDay(event.checked_at));
 return config;
}
export function wbRefreshInterval(config,now=Date.now(),observedSaleDays=[]){
 const today=cadenceDay(now,config.cadence_timezone),dayEvidence=observedSaleDays.some(record=>record.day===today&&record.reason==='fresh_exact_dated_upgrade_quote'&&sourceAllowed({url:record.source_url,kind:'test_ccu_table'}));
 return dayEvidence||config.confirmed_events.some(event=>Date.parse(event.starts_at)<=now&&now<Date.parse(event.ends_at))?config.event_interval_ms:config.normal_interval_ms;
}
export function retryAfterDelay(value,now=Date.now()){
 if(/^\d+$/.test(String(value||'').trim()))return Number(value)*1000;
 const date=Date.parse(value||'');return Number.isFinite(date)?Math.max(0,date-now):0;
}
export function blockedHostDelay(failures,retryAfter,now=Date.now()){
 return Math.max(DAY*Math.min(7,2**Math.max(0,failures-1)),retryAfterDelay(retryAfter,now));
}
export function robotsPolicy(text,target,userAgent='DsaLibraryWbRefreshBot'){
 const groups=[];let current=null,hasRules=false;
 for(const line of String(text).split(/\r?\n/)){
  const m=line.replace(/#.*$/,'').trim().match(/^([\w-]+)\s*:\s*(.*)$/);if(!m)continue;
  const key=m[1].toLowerCase(),value=m[2].trim();
  if(key==='user-agent'){if(!current||hasRules){current={agents:[],rules:[],delay:0};groups.push(current);hasRules=false;}current.agents.push(value.toLowerCase());}
  else if(current&&['allow','disallow','crawl-delay'].includes(key)){hasRules=true;if(key==='crawl-delay'){const seconds=Number(value);if(Number.isFinite(seconds)&&seconds>0)current.delay=Math.max(current.delay,seconds*1000);}else if(value)current.rules.push({allow:key==='allow',path:value});}
 }
 const ua=userAgent.toLowerCase(),score=g=>Math.max(0,...g.agents.filter(a=>a!=='*'&&ua.includes(a)).map(a=>a.length)),mostSpecific=Math.max(0,...groups.map(score));
 const chosen=mostSpecific?groups.filter(g=>score(g)===mostSpecific):groups.filter(g=>g.agents.includes('*'));
 const url=new URL(target),requested=url.pathname+url.search;let winner=null;
 for(const group of chosen)for(const rule of group.rules){const escaped=rule.path.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\\\$$/,'$');let matched=false;try{matched=new RegExp('^'+escaped).test(requested);}catch{}if(matched&&(!winner||rule.path.length>winner.path.length||rule.path.length===winner.path.length&&rule.allow))winner=rule;}
 return {allowed:winner?.allow!==false,delay:Math.max(MIN_DELAY,...chosen.map(g=>g.delay))};
}
const aliases={'MSR':'Mercury','Mercury Star Runner':'Mercury','Spirit C1':'C1 Spirit','Spirit A1':'A1 Spirit','BMM':'Merchantman','Banu Merchantman':'Merchantman','Constellation Taurus':'Constellation Mk IV Taurus','Constellation Andromeda':'Constellation Mk IV Andromeda','Constellation Aquila':'Constellation Mk IV Aquila','F7C Hornet':'F7C Hornet Mk I','F7C Hornet Wildfire':'F7C Hornet Wildfire Mk I','F7C-R Hornet Tracker':'F7C-R Hornet Tracker Mk I','F7C-M Super Hornet':'F7C-M Super Hornet Mk I','L21 Wolf':'L-21 Wolf','Mole':'MOLE','Golem Ox':'Golem OX','Banu Defender':'Defender','Pirate Gladius':'Gladius Pirate Edition'};
function sourceDay(raw,source){
 const text=decode(raw).replace(/~~/g,'').trim(),iso=text.match(/\b(\d{4}-\d{2}-\d{2})\b/)?.[1];
 if(iso)return validDay(iso)?iso:null;
 const ordinal=text.match(/^(\d{1,2})(?:st|nd|rd|th)\b/i);
 if(!ordinal||!source.date_context_verified||source.date_context_evidence!==source.url||!/^\d{4}-\d{2}$/.test(source.sale_month||''))return null;
 const day=source.sale_month+'-'+ordinal[1].padStart(2,'0');return validDay(day)?day:null;
}
function htmlTables(body){
 const tables=[];
 for(const table of String(body).matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)){
  const rows=[...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(row=>[...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(cell=>cell[1]));
  if(rows.length)tables.push(rows);
 }
 return tables;
}
export function parseWbSource(body,source,catalog,now=Date.now()){
 const checked=new Date(now).toISOString(),offers=[],pending=[],discoveries=[];
 if(source.kind==='official_news'){
  for(const m of String(body).matchAll(/(?:href=["']|<link>)(https:\/\/robertsspaceindustries\.com)?((?:\/en)?\/comm-link\/(?:transmission|engineering|spectrum-dispatch)\/[\w-]+)(?:["'<])/gi)){
   const url='https://robertsspaceindustries.com'+m[2];if(discoveries.some(x=>x.url===url))continue;
   discoveries.push({url,kind:'official_article_candidate',checked_at:checked,status:'requires_explicit_dates_and_exact_upgrade_fee'});
  }
  return {offers,pending,discoveries,format:/<(?:rss|feed)\b/i.test(body)?'rss':'html_archive'};
 }
 const names=new Map(catalog.ships.map(ship=>[nameKey(ship.name),ship]));
 for(const [alias,name] of Object.entries(aliases))if(names.has(nameKey(name)))names.set(nameKey(alias),names.get(nameKey(name)));
 const tables=htmlTables(body);
 for(const rows of tables){
  const header=rows.find(row=>row.some(cell=>/minimum\s+cost\s+ccu/i.test(decode(cell))));
  if(!header){if(rows.some(row=>row.some(cell=>/warbond|ccu ship price/i.test(decode(cell)))))pending.push({source_url:source.url,reason:'table_has_no_explicit_starting_ship_and_upgrade_fee'});continue;}
  const h=header.map(cell=>decode(cell).toLowerCase());
  const indices={date:h.findIndex(x=>x==='date'),to:h.findIndex(x=>x==='ship'),normal:h.findIndex(x=>/normal.*price/.test(x)),wb:h.findIndex(x=>/ccu ship price|warbond.*price/.test(x)),from:h.findIndex(x=>/cheapest.*starting/.test(x)),fee:h.findIndex(x=>/minimum.*cost.*ccu/.test(x))};
  if(Object.values(indices).some(index=>index<0)){pending.push({source_url:source.url,reason:'unrecognized_exact_quote_columns'});continue;}
  for(const row of rows.slice(rows.indexOf(header)+1)){
   if(row.length<header.length)continue;
   const cells=row.map(cell=>decode(cell).replace(/~~/g,'')),date=sourceDay(row[indices.date],source),targetName=cells[indices.to];
   const evidence=cells.join(' | ').slice(0,2400),issue=reason=>pending.push({source_url:source.url,target:targetName,reason,evidence_row:evidence});
   if(!date){issue('explicit_sale_date_missing');continue;}
   const windowStart=new Date(now);windowStart.setUTCFullYear(windowStart.getUTCFullYear()-3);
   if(date<dayKey(windowStart)||date>dayKey(now)){issue('outside_three_year_window_or_future_sale');continue;}
   const expired=/<(?:del|s)\b|~~/i.test(row[indices.date]);
   if(!expired&&row.filter((_,index)=>index!==indices.date).some(raw=>/<(?:del|s)\b|~~/i.test(raw))){issue('crossed_out_price_requires_review');continue;}
   if(/\bBIS\b|Best.in.Show/i.test(targetName+' '+cells[indices.date])){issue('exact_BIS_edition_requires_review');continue;}
   const target=names.get(nameKey(targetName)),normal=Number(cells[indices.normal].match(/^\$([\d,.]+)$/)?.[1]?.replaceAll(',','')),wb=Number(cells[indices.wb].match(/^\$([\d,.]+)$/)?.[1]?.replaceAll(',',''));
   const groups=[...cells[indices.from].matchAll(/\$([\d,.]+)\s*\(([^)]+)\)\s*-?\s*([\s\S]*?)(?=\n?\$[\d,.]+\s*\(|$)/g)];
   const fees=[...cells[indices.fee].matchAll(/\$([\d,.]+)/g)].map(m=>Number(m[1].replaceAll(',','')));
   if(!target||!groups.length||groups.length!==fees.length||!Number.isFinite(normal)||!Number.isFinite(wb)){issue('exact_identity_or_price_group_missing');continue;}
   for(let index=0;index<groups.length;index++){
    const group=groups[index],fromValue=Number(group[1].replaceAll(',','')),fee=fees[index];
    if(!(fee>0&&fee<normal-fromValue)||Math.abs(wb-fromValue-fee)>.001){issue('quoted_upgrade_arithmetic_mismatch');continue;}
    for(const rawName of group[3].split(',')){
     const from=names.get(nameKey(rawName));
     if(!from||/\bBIS\b/i.test(rawName)||!(0<from.msrp&&from.msrp<target.msrp&&target.msrp<1000)){issue('exact_starting_identity_or_eligible_ascending_pair_missing');continue;}
     const marker=[String(from.id),String(target.id),date,fee,'USD'];
     offers.push({id:'wb-auto-'+hash(marker.join('|')).slice(0,18),from:String(from.id),to:String(target.id),from_name:from.name,to_name:target.name,kind:'history',type:'WB',isUpgrade:true,price:fee,quantity:24,currency:'USD',taxIncluded:false,sale_date:date,date_basis:'community_daily_ccu_watch',history_expired:expired,from_msrp_at_sale:fromValue,to_msrp_at_sale:normal,wb_upgrade_value_at_sale:wb,source:source.name,source_url:source.url,verification:'community_documented',acquired_at:checked,checked_at:checked,evidence_row:evidence,availableNow:false,conditions:'历史活动升级包原费用，仅作条件参考；不是当前可购买报价。',automatic_source:'wb-refresh-v1'});
    }
   }
  }
 }
 if(!tables.length)pending.push({source_url:source.url,reason:'no_machine_readable_exact_upgrade_table'});
 return {offers:dedupeOffers(offers),pending:pending.slice(0,80),discoveries,format:'html_table'};
}
const directionDayKey=offer=>[String(offer.from),String(offer.to),offer.sale_date,offer.type||'WB',offer.currency||'USD'].join('|');
const offerKey=offer=>[directionDayKey(offer),Number(offer.price)].join('|');
function dedupeOffers(offers){return [...new Map(offers.map(offer=>[offerKey(offer),offer])).values()];}
export function mergeWbOffers(history,official,incoming){
 const nextHistory=structuredClone(history),nextOfficial=structuredClone(official),existing=new Set((history.offers||[]).map(offerKey)),protectedRows=[...(history.offers||[]),...(official.historicalOffers||[])],conflicts=[];
 const additions=dedupeOffers(incoming).filter(offer=>{
  if(existing.has(offerKey(offer)))return false;
  const conflict=protectedRows.find(previous=>directionDayKey(previous)===directionDayKey(offer)&&Number(previous.price)!==Number(offer.price));
  if(conflict){conflicts.push({source_url:offer.source_url,from:offer.from,to:offer.to,sale_date:offer.sale_date,reason:'existing_price_or_manual_correction_conflict',incoming_price:offer.price,retained_price:conflict.price});return false;}
  protectedRows.push(offer);
  return true;
 });
 if(!additions.length)return {history:nextHistory,official:nextOfficial,additions,conflicts};
 nextHistory.offers=[...(history.offers||[]),...additions];
 const knownOfficial=new Set((official.historicalOffers||[]).map(offerKey));
 nextOfficial.historicalOffers=[...(official.historicalOffers||[]),...additions.filter(offer=>!knownOfficial.has(offerKey(offer)))];
 // Original acquisition/review dates and all manual records remain untouched.
 const updated=additions.reduce((latest,offer)=>offer.acquired_at>latest?offer.acquired_at:latest,'');
 nextHistory.automatic_collection={last_data_received_at:updated,added:additions.length,source_urls:[...new Set(additions.map(offer=>offer.source_url))]};
 nextOfficial.automatic_history_collection={...nextHistory.automatic_collection};
 return {history:nextHistory,official:nextOfficial,additions,conflicts};
}
async function readJson(file,fallback){try{return JSON.parse(await fs.readFile(file,'utf8'));}catch(error){if(error.code==='ENOENT'&&fallback!==undefined)return structuredClone(fallback);throw error;}}
async function atomicJson(file,value){await fs.mkdir(path.dirname(file),{recursive:true});const temporary=file+'.tmp-'+randomUUID();await fs.writeFile(temporary,json(value));try{await fs.rename(temporary,file);}catch(error){await fs.rm(temporary,{force:true});throw error;}}
async function boundedBody(response,maxBytes){
 if(Number(response.headers.get('content-length'))>maxBytes){await response.body?.cancel();throw Error('body_size_limit');}
 const chunks=[];let bytes=0;
 for await(const chunk of response.body||[]){bytes+=chunk.byteLength;if(bytes>maxBytes){await response.body?.cancel().catch(()=>{});throw Error('body_size_limit');}chunks.push(Buffer.from(chunk));}
 return Buffer.concat(chunks).toString('utf8');
}
function defaultWait(ms,signal){return new Promise((resolve,reject)=>{if(signal?.aborted)return reject(signal.reason);const timer=setTimeout(done,ms);function done(){signal?.removeEventListener('abort',abort);resolve();}function abort(){clearTimeout(timer);signal?.removeEventListener('abort',abort);reject(signal.reason||Error('stopped'));}signal?.addEventListener('abort',abort,{once:true});});}
async function readCatalog(root){const {DatabaseSync}=await import('node:sqlite');const db=new DatabaseSync(path.join(root,'storage/library.sqlite'),{readOnly:true});try{return JSON.parse(db.prepare('SELECT value FROM ccu WHERE key=?').get('catalog').value);}finally{db.close();}}
async function transactionalDataCommit(root,merged,now){
 const files=[['sources/wb-history.json',merged.history],['sources/ccu-official-review.json',merged.official]];
 const log=await readJson(path.join(root,'public/maintenance-log.json'));
 if(!Array.isArray(log))throw Error('invalid_maintenance_log');
 const stamp=new Date(now).toISOString(),sourceUrls=[...new Set(merged.additions.map(offer=>offer.source_url))];
 const entry={date:dayKey(now),id:'wb-auto-'+hash(stamp+merged.additions.map(offerKey).join('|')).slice(0,16),title:'历史 WB 升级报价自动补充',changes:[`从公开来源新增 ${merged.additions.length} 条有准确起终型号、升级包费用和发售日期的历史 WB 记录；保留人工修订。`, '数据接收时间与历史发售日期分别记录；仅作历史条件规划，不表示当前可购买。'],sources:sourceUrls.map(url=>({name:'公开 WB CCU Watch',url,scope:'本次公开原文取得的准确升级方向、费用及发售日期，逐条算式校验。'})),pending:['尚非三年全量；没有明确发售日期、整船WB价格或无法确认精确版别的内容不自动入库。']};
 files.push(['public/maintenance-log.json',[entry,...log]]);
 const token=stamp.replace(/[:.]/g,'-')+'-'+randomUUID(),backupDir=path.join(root,'work/wb-refresh-backups',token),saved=[];
 await fs.mkdir(backupDir,{recursive:true});
 for(const [relative] of files){const original=await fs.readFile(path.join(root,relative));saved.push([relative,original]);await fs.mkdir(path.dirname(path.join(backupDir,relative)),{recursive:true});await fs.writeFile(path.join(backupDir,relative),original);}
 await atomicJson(path.join(backupDir,'manifest.json'),{created_at:stamp,files:saved.map(([file,bytes])=>({file,sha256:hash(bytes)}))});
 const temporary=[],committed=[];
 try{
  for(const [relative,value] of files){const filename=path.join(root,relative)+'.tmp-'+token;await fs.writeFile(filename,json(value));temporary.push(filename);}
  // Detect an intervening maintainer edit rather than overwriting it.
  for(const [relative,original] of saved)if(hash(await fs.readFile(path.join(root,relative)))!==hash(original))throw Error('manual_edit_detected_before_commit');
  for(let index=0;index<files.length;index++){
   if(hash(await fs.readFile(path.join(root,files[index][0])))!==hash(saved[index][1]))throw Error('manual_edit_detected_during_commit');
   await fs.rename(temporary[index],path.join(root,files[index][0]));committed.push(index);
  }
 }catch(error){
  for(const index of committed){
   // Do not roll back an intervening human edit made after our rename.
   if(hash(await fs.readFile(path.join(root,files[index][0])))===hash(json(files[index][1]))){const rollback=path.join(root,files[index][0])+'.rollback-'+token;await fs.writeFile(rollback,saved[index][1]);await fs.rename(rollback,path.join(root,files[index][0]));}
  }
  throw error;
 }finally{await Promise.all(temporary.map(file=>fs.rm(file,{force:true})));}
 return {entry,files:files.map(([relative])=>relative),backup:backupDir};
}
export function createWbRefreshService({root=ROOT,fetchImpl=globalThis.fetch,now=Date.now,wait=defaultWait,config:injectedConfig,catalog:injectedCatalog,onDataChanged,onStatus}={}){
 root=path.resolve(root);if(activeServices.has(root))return activeServices.get(root);
 let inflight=null,timer=null,controller=null,stopped=true;
 const stateFile=path.join(root,'storage/wb-refresh/state.json'),reportFile=path.join(root,'sources/wb-refresh-status.json');
 async function offline(){return process.env.DSA_OFFLINE==='1'||await fs.access(path.join(root,'OFFLINE')).then(()=>true,()=>false);}
 async function runOnce(){
  if(inflight)return inflight;
  inflight=(async()=>{
   if(await offline())return {status:'offline_disabled',requests:0,added:0};
   if(process.env.DSA_WB_REFRESH==='0')return {status:'environment_disabled',requests:0,added:0};
   const config=validateWbRefreshConfig(injectedConfig||await readJson(path.join(root,'wb-refresh.config.json')));
   if(config.enabled!==true)return {status:'disabled',requests:0,added:0};
   const lockFile=path.join(root,'storage/wb-refresh.lock');await fs.mkdir(path.dirname(lockFile),{recursive:true});
   let lock;
   try{lock=await fs.open(lockFile,'wx');await lock.writeFile(json({pid:process.pid,started_at:new Date(now()).toISOString()}));}catch(error){
    if(error.code!=='EEXIST')throw error;
    const prior=await readJson(lockFile,{});let alive=true;try{process.kill(Number(prior.pid),0);}catch(failure){if(failure.code==='ESRCH')alive=false;}
    if(alive||now()-Date.parse(prior.started_at)<10*60000)return {status:'locked',requests:0,added:0};
    await fs.rm(lockFile);lock=await fs.open(lockFile,'wx');await lock.writeFile(json({pid:process.pid,started_at:new Date(now()).toISOString()}));
   }
   controller=new AbortController();
   try{
    const state=await readJson(stateFile,{schema:1,hosts:{},sources:{}}),catalog=injectedCatalog||await readCatalog(root),started=now(),interval=wbRefreshInterval(config,started,state.observed_sale_days),report={status:'complete',started_at:new Date(started).toISOString(),cadence_ms:interval,cadence_timezone:config.cadence_timezone,requests:0,added:0,sources:[],pending:[],discoveries:[],confirmed_event_count:config.confirmed_events.length};
    const incoming=[];
    const schedule=config.sources.map(source=>({source,cache:state.sources[source.id]||{}})).sort((a,b)=>(a.cache.last_attempt_at||0)-(b.cache.last_attempt_at||0)||(a.source.priority||99)-(b.source.priority||99));
    async function request(url,cache={},isRobots=false){
     const parsed=new URL(url),host=state.hosts[parsed.hostname]??={};
     if(report.requests>=config.max_requests_per_run)return {deferred:'run_request_budget'};
     if((host.blocked_until||0)>now())return {deferred:'host_backoff',retry_at:new Date(host.blocked_until).toISOString()};
     const pause=Math.max(config.host_delay_ms,host.crawl_delay_ms||0)-Math.max(0,now()-(host.last_request_at||0));
     if(pause>60000)return {deferred:'host_crawl_delay',retry_at:new Date(now()+pause).toISOString()};
     if(pause>0)await wait(pause,controller.signal);
     report.requests++;host.last_request_at=now();await atomicJson(stateFile,state);
     const headers={'User-Agent':config.user_agent,'Accept':isRobots?'text/plain':'application/rss+xml, application/atom+xml, text/html;q=0.9','Accept-Language':'en-US,en;q=0.8'};
     if(cache.etag)headers['If-None-Match']=cache.etag;if(cache.last_modified)headers['If-Modified-Since']=cache.last_modified;
     try{
      const response=await fetchImpl(url,{method:'GET',headers,redirect:'manual',credentials:'omit',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(config.timeout_ms)])});
      if([403,429].includes(response.status)){await response.body?.cancel();host.failures=(host.failures||0)+1;host.blocked_until=now()+blockedHostDelay(host.failures,response.headers.get('retry-after'),now());await atomicJson(stateFile,state);return {blocked:true,status:response.status,retry_at:new Date(host.blocked_until).toISOString()};}
      if(response.status===304){await response.body?.cancel();cache.checked_at=new Date(now()).toISOString();if(!isRobots)host.failures=0;return {not_modified:true,status:304};}
      if(isRobots&&response.status===404){await response.body?.cancel();return {status:404,body:'',etag:null,last_modified:null};}
      if(!response.ok){await response.body?.cancel();host.error_until=now()+interval;return {status:response.status,error:response.status>=300&&response.status<400?'redirect_requires_review':'upstream_http_error'};}
      const body=await boundedBody(response,isRobots?Math.min(config.max_bytes,262144):config.max_bytes);
      if(/cf-chl-|challenge-platform|verify (?:that )?you are human|just a moment\.\.\./i.test(body)){host.failures=(host.failures||0)+1;host.blocked_until=now()+blockedHostDelay(host.failures,null,now());await atomicJson(stateFile,state);return {blocked:true,status:response.status,error:'human_challenge',retry_at:new Date(host.blocked_until).toISOString()};}
      if(!isRobots)host.failures=0;return {status:response.status,body,etag:response.headers.get('etag'),last_modified:response.headers.get('last-modified'),received_at:new Date(now()).toISOString()};
     }catch(error){if(controller.signal.aborted)throw error;host.error_until=now()+interval;return {error:String(error.message||error).slice(0,160),status:null};}
    }
    for(const {source,cache} of schedule){
     if(controller.signal.aborted)break;
     if(cache.last_attempt_at&&now()-cache.last_attempt_at<interval){report.sources.push({id:source.id,status:'not_due'});continue;}
     const url=new URL(source.url),host=state.hosts[url.hostname]??={};
     if((host.blocked_until||0)>now()||(host.error_until||0)>now()){report.sources.push({id:source.id,status:'backoff',retry_at:new Date(Math.max(host.blocked_until||0,host.error_until||0)).toISOString()});continue;}
     if(!host.robots||now()-host.robots.checked_ms>=config.robots_ttl_ms){
      const result=await request(url.origin+'/robots.txt',host.robots||{},true);
      if(result.not_modified&&host.robots){host.robots.checked_ms=now();}
      else if(result.body!==undefined)host.robots={body:result.body,checked_ms:now(),etag:result.etag,last_modified:result.last_modified,status:result.status};
      else{report.sources.push({id:source.id,status:result.blocked?'robots_blocked':result.deferred?'deferred':'robots_unavailable',http_status:result.status??null,reason:result.error||result.deferred||null,retry_at:result.retry_at||null});continue;}
     }
     const policy=robotsPolicy(host.robots.body,source.url,config.user_agent);host.crawl_delay_ms=policy.delay;
     if(!policy.allowed){cache.last_attempt_at=now();state.sources[source.id]=cache;report.sources.push({id:source.id,status:'robots_disallowed'});continue;}
     const result=await request(source.url,cache);
     if(result.deferred){report.sources.push({id:source.id,status:'deferred',...result});continue;}
     cache.last_attempt_at=now();state.sources[source.id]=cache;
     if(result.not_modified){report.sources.push({id:source.id,status:'not_modified',http_status:304});continue;}
     if(result.body===undefined){report.sources.push({id:source.id,status:result.blocked?'blocked':'unavailable',http_status:result.status??null,error:result.error||null,retry_at:result.retry_at||null});continue;}
     const parsed=parseWbSource(result.body,source,catalog,now());
     cache.etag=result.etag;cache.last_modified=result.last_modified;cache.checked_at=result.received_at;cache.content_sha256=hash(result.body);cache.received_at=result.received_at;
     incoming.push(...parsed.offers);report.pending.push(...parsed.pending);report.discoveries.push(...parsed.discoveries);
     const today=cadenceDay(now(),config.cadence_timezone),todayOffers=parsed.offers.filter(offer=>offer.sale_date===today);
     if(todayOffers.length){
      state.observed_sale_days=(state.observed_sale_days||[]).filter(record=>record.day>=dayKey(now()-3*DAY)&&!(record.day===today&&record.source_url===source.url));
      state.observed_sale_days.push({day:today,source_url:source.url,received_at:result.received_at,exact_pairs:todayOffers.length,content_sha256:cache.content_sha256,reason:'fresh_exact_dated_upgrade_quote'});
     }
     report.sources.push({id:source.id,url:source.url,status:'received',http_status:result.status,bytes:Buffer.byteLength(result.body),content_sha256:cache.content_sha256,format:parsed.format,exact_pairs:parsed.offers.length,pending:parsed.pending.length,discovered_articles:parsed.discoveries.length});
    }
    if(incoming.length){
     const history=await readJson(path.join(root,'sources/wb-history.json')),official=await readJson(path.join(root,'sources/ccu-official-review.json'));
     const merged=mergeWbOffers(history,official,incoming);
     report.pending.push(...merged.conflicts);
     if(merged.additions.length){const committed=await transactionalDataCommit(root,merged,now());report.added=merged.additions.length;report.changed_files=committed.files;if(onDataChanged)try{await onDataChanged({...committed,added:report.added,offers:merged.additions});}catch(error){report.callback_error=String(error.message||error).slice(0,200);}}
    }
    report.completed_at=new Date(now()).toISOString();report.cadence_ms=wbRefreshInterval(config,now(),state.observed_sale_days);report.same_day_evidence=(state.observed_sale_days||[]).filter(record=>record.day===cadenceDay(now(),config.cadence_timezone));state.last_completed_at=report.completed_at;state.next_due_at=now()+report.cadence_ms;
    await atomicJson(stateFile,state);await atomicJson(reportFile,report);if(onStatus)await onStatus(report);return report;
   }finally{controller=null;await lock.close();await fs.rm(lockFile,{force:true});}
  })().finally(()=>{inflight=null;});
  return inflight;
 }
 async function scheduleNext(){
  if(stopped)return;
  let delay=6*HOUR;
  try{const config=validateWbRefreshConfig(injectedConfig||await readJson(path.join(root,'wb-refresh.config.json'))),state=await readJson(stateFile,{});delay=wbRefreshInterval(config,now(),state.observed_sale_days);const nextEvent=config.confirmed_events.map(event=>Date.parse(event.starts_at)-now()).filter(ms=>ms>0).sort((a,b)=>a-b)[0];if(nextEvent)delay=Math.min(delay,nextEvent);if(state.next_due_at>now())delay=Math.min(delay,state.next_due_at-now());}catch{}
  timer=setTimeout(async()=>{timer=null;try{await runOnce();}catch(error){onStatus?.({status:'failed',message:String(error.message||error)});}finally{await scheduleNext();}},Math.max(60000,delay));timer.unref?.();
 }
 const service={runOnce,start(){if(!stopped)return service;stopped=false;timer=setTimeout(async()=>{timer=null;try{await runOnce();}catch(error){onStatus?.({status:'failed',message:String(error.message||error)});}finally{await scheduleNext();}},5000);timer.unref?.();return service;},async stop(){stopped=true;if(timer)clearTimeout(timer);timer=null;controller?.abort(Error('wb_refresh_stopped'));try{await inflight;}catch{}activeServices.delete(root);}};
 activeServices.set(root,service);return service;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const service=createWbRefreshService();try{const result=await service.runOnce();console.log(json(result));}catch(error){console.error(error.message);process.exitCode=1;}finally{await service.stop();}
}

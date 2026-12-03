import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateWbRefreshConfig,wbRefreshInterval,blockedHostDelay,robotsPolicy,parseWbSource,mergeWbOffers,createWbRefreshService} from './wb-refresh.mjs';

const HOUR=3600000,DAY=24*HOUR,NOW=Date.parse('2026-11-04T12:00:00Z');
const official={id:'rsi',name:'RSI public Comm-Link',url:'https://robertsspaceindustries.com/en/comm-link/rss',kind:'official_news'};
const watch={id:'test',name:'TEST CCU Watch',url:'https://testsquadron.com/threads/test-watch.22038/',kind:'test_ccu_table',sale_month:'2026-05',date_context_verified:true,date_context_evidence:'https://testsquadron.com/threads/test-watch.22038/'};
const catalog={ships:[{id:'a',name:'Gladius',msrp:90},{id:'b',name:'L-21 Wolf',msrp:100},{id:'c',name:'Prospector',msrp:155},{id:'d',name:'Sabre',msrp:170},{id:'x',name:'Expensive',msrp:1200}]};
const table=(date='2026-05-17',start='$90 (Limited) - Gladius',fee='$5',target='L-21 Wolf',normal='$100',wb='$95')=>`<table><tr><th>Date</th><th>Ship</th><th>Normal ship price</th><th>CCU ship price</th><th>Saving</th><th>Cheapest CCU starting option</th><th>Minimum Cost CCU</th><th>Maximum CCU Discount</th></tr><tr><td>${date}</td><td>${target}</td><td>${normal}</td><td>${wb}</td><td>$5</td><td>${start}</td><td>${fee}</td><td>50%</td></tr></table>`;
async function setup(sources=[official]){
 const testRoot=fileURLToPath(new URL('./work/wb-refresh-tests/',import.meta.url));await fs.mkdir(testRoot,{recursive:true});
 const root=await fs.mkdtemp(path.join(testRoot,'dsa-wb-refresh-'));
 await fs.mkdir(path.join(root,'sources'),{recursive:true});await fs.mkdir(path.join(root,'public'),{recursive:true});
 await fs.writeFile(path.join(root,'sources/wb-history.json'),JSON.stringify({checked_at:'2026-11-03',offers:[],pending:[{manual:'retained'}]}));
 await fs.writeFile(path.join(root,'sources/ccu-official-review.json'),JSON.stringify({checked_at:'2026-11-02',officialOffers:[{manual:'retained'}],historicalOffers:[]}));
 await fs.writeFile(path.join(root,'public/maintenance-log.json'),JSON.stringify([{title:'manual existing'}]));
 return {root,config:validateWbRefreshConfig({enabled:true,sources}),cleanup:()=>{assert(path.resolve(root).startsWith(path.resolve(testRoot)+path.sep));return fs.rm(root,{recursive:true,force:true});}};
}
function harness(base,responder){
 let clock=NOW;const requests=[],waits=[];
 const service=createWbRefreshService({...base,catalog,now:()=>clock,wait:async ms=>{waits.push(ms);clock+=ms;},fetchImpl:async(url,options)=>{requests.push({url,options,time:clock});return responder(url,options,requests.length);}});
 return {service,requests,waits,advance:ms=>clock+=ms};
}
test('频率只由官方明确日期启用；未知IAE、用户组织页及过快配置不提高频率',()=>{
 const event={verification:'official_explicit_dates',source_url:'https://robertsspaceindustries.com/en/comm-link/transmission/20000-Sale',starts_at:'2026-11-04T00:00:00Z',ends_at:'2026-11-05T00:00:00Z',checked_at:'2026-11-03'};
 const config=validateWbRefreshConfig({normal_interval_ms:1,event_interval_ms:1,host_delay_ms:1,max_requests_per_run:100,confirmed_events:[event,{...event,source_url:'https://robertsspaceindustries.com/orgs/TEST'},{...event,verification:'annual_pattern'}]});
 assert.equal(config.confirmed_events.length,1);assert.equal(wbRefreshInterval(config,NOW),30*60000);assert.equal(wbRefreshInterval(config,NOW+DAY),6*HOUR);assert.equal(config.host_delay_ms,15000);assert.equal(config.max_requests_per_run,3);
 assert.equal(wbRefreshInterval(validateWbRefreshConfig({confirmed_events:[]}),NOW),6*HOUR);
});
test('robots按最长匹配与专用User-agent处理，保留来源更长Crawl-delay',()=>{
 const robots='User-agent: *\nDisallow: /threads/\nAllow: /threads/public\nCrawl-delay: 40\n';
 assert.equal(robotsPolicy(robots,'https://testsquadron.com/threads/private').allowed,false);
 assert.deepEqual(robotsPolicy(robots,'https://testsquadron.com/threads/public'),{allowed:true,delay:40000});
 assert.equal(robotsPolicy(robots+'\nUser-agent: DsaLibraryWbRefreshBot\nDisallow: /\n','https://testsquadron.com/threads/public').allowed,false);
});
test('403/429最少退避24小时，指数增长并尊重更长Retry-After',()=>{
 assert.equal(blockedHostDelay(1,null,NOW),DAY);assert.equal(blockedHostDelay(2,'1',NOW),2*DAY);assert.equal(blockedHostDelay(1,'259200',NOW),3*DAY);assert.equal(blockedHostDelay(1,new Date(NOW+4*DAY).toUTCString(),NOW),4*DAY);
});
test('只接受有真实发售日期和明确升级费用且算式吻合的准确方向',()=>{
 const parsed=parseWbSource(table(),watch,catalog,NOW);assert.equal(parsed.offers.length,1);assert.equal(parsed.offers[0].price,5);assert.equal(parsed.offers[0].from,'a');assert.equal(parsed.offers[0].sale_date,'2026-05-17');assert.equal(parsed.offers[0].availableNow,false);
 assert.equal(parseWbSource(table('17th'),watch,catalog,NOW).offers.length,1);
 assert.equal(parseWbSource(table('17th'),{...watch,date_context_verified:false},catalog,NOW).offers.length,0);
 assert.equal(parseWbSource(table('2026-02-30'),watch,catalog,NOW).offers.length,0);
 assert.equal(parseWbSource(table('2027-01-01'),watch,catalog,NOW).offers.length,0);
 assert.equal(parseWbSource(table('2026-05-17','$90 (Limited) - Gladius','$95'),watch,catalog,NOW).offers.length,0);
 assert.equal(parseWbSource(table('2026-05-17','$90 (Limited) - Gladius','$5','L-21 Wolf BIS'),watch,catalog,NOW).offers.length,0);
 const whole='<table><tr><th>Ship</th><th>Warbond CCU Price</th><th>Normal price</th></tr><tr><td>L-21 Wolf</td><td>$95</td><td>$100</td></tr></table>';
 const rejected=parseWbSource(whole,watch,catalog,NOW);assert.equal(rejected.offers.length,0);assert.equal(rejected.pending.length,1);
});
test('官方RSS或HTML只发现官方文章，不将采集日、组织页或整船价作升级报价',()=>{
 const parsed=parseWbSource('<a href="/en/comm-link/transmission/21390-Sale">WB ship $95</a><a href="/orgs/TEST">November 4</a>',official,catalog,NOW);
 assert.equal(parsed.offers.length,0);assert.equal(parsed.discoveries.length,1);assert.equal(parsed.format,'html_archive');
});
test('去重不会覆盖人工报价、手动说明或原始审计日期',()=>{
 const offer=parseWbSource(table(),watch,catalog,NOW).offers[0],manual={...offer,id:'manual-record',conditions:'Human correction',price:5};
 const previous={checked_at:'2026-10-01',offers:[manual],pending:['keep']},review={checked_at:'2026-10-02',historicalOffers:[manual],officialOffers:[{manual:true}]};
 const unchanged=mergeWbOffers(previous,review,[offer]);assert.equal(unchanged.additions.length,0);assert.deepEqual(unchanged.history,previous);
 const extra={...offer,sale_date:'2026-05-18'};const merged=mergeWbOffers(previous,review,[offer,extra,extra]);assert.equal(merged.additions.length,1);assert.equal(merged.history.offers[0].conditions,'Human correction');assert.equal(merged.history.checked_at,'2026-10-01');assert.equal(merged.official.officialOffers[0].manual,true);
 const corrected=mergeWbOffers({...previous,offers:[{...manual,price:6}]},{...review,historicalOffers:[{...manual,price:6}]},[offer]);assert.equal(corrected.additions.length,0);assert.equal(corrected.conflicts.length,1);assert.equal(corrected.history.offers[0].price,6);
 const ordinary={...manual,type:'CCU',price:manual.price+5};
 const twoTypes=mergeWbOffers({...previous,offers:[ordinary]},{...review,historicalOffers:[ordinary]},[offer]);assert.equal(twoTypes.conflicts.length,0);assert.deepEqual(twoTypes.history.offers.map(row=>row.type),['CCU','WB']);
 const conflictingBatch=mergeWbOffers({offers:[]},{historicalOffers:[]},[offer,{...offer,price:offer.price+1}]);assert.equal(conflictingBatch.additions.length,1);assert.equal(conflictingBatch.conflicts.length,1);
});
test('每轮包括robots最多三请求，同host串行至少15秒；重复runOnce共用任务',async()=>{
 const base=await setup([official,{...official,id:'rsi2',url:'https://robertsspaceindustries.com/en/comm-link/transmission/20000-Sale'},watch]);
 const h=harness(base,url=>new Response(url.endsWith('/robots.txt')?'User-agent: *\nDisallow: /media/':'<html>archive</html>',{headers:{etag:'"one"'}}));
 try{const a=h.service.runOnce(),b=h.service.runOnce();const [result]=await Promise.all([a,b]);assert.equal(result.requests,3);assert.equal(h.requests.length,3);for(let i=1;i<h.requests.length;i++)if(new URL(h.requests[i].url).hostname===new URL(h.requests[i-1].url).hostname)assert(h.requests[i].time-h.requests[i-1].time>=15000);assert(h.waits.every(ms=>ms>=15000));}finally{await h.service.stop();await base.cleanup();}
});
test('条件GET保留ETag与Last-Modified，304不会重写数据或维护记录',async()=>{
 const base=await setup();let pageCalls=0;
 const h=harness(base,url=>url.endsWith('/robots.txt')?new Response('User-agent: *\nDisallow: /media/'):++pageCalls===1?new Response('<html/>',{headers:{etag:'"v1"','last-modified':'Mon, 02 Nov 2026 12:00:00 GMT'}}):new Response(null,{status:304}));
 try{await h.service.runOnce();const before=await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8');h.advance(6*HOUR);const result=await h.service.runOnce();const last=h.requests.at(-1);assert.equal(last.options.headers['If-None-Match'],'"v1"');assert.equal(last.options.headers['If-Modified-Since'],'Mon, 02 Nov 2026 12:00:00 GMT');assert.equal(result.sources[0].status,'not_modified');assert.equal(await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8'),before);}finally{await h.service.stop();await base.cleanup();}
});
test('403阻断整个host并保存退避，24小时前重启服务也不再请求该host',async()=>{
 const base=await setup([watch]);const h=harness(base,()=>new Response('forbidden',{status:403,headers:{'retry-after':'172800'}}));
 try{const first=await h.service.runOnce();assert.equal(first.requests,1);assert.equal(first.sources[0].status,'robots_blocked');h.advance(30*HOUR);const second=await h.service.runOnce();assert.equal(second.requests,0);assert.equal(second.sources[0].status,'backoff');const state=JSON.parse(await fs.readFile(path.join(base.root,'storage/wb-refresh/state.json'),'utf8'));assert(state.hosts['testsquadron.com'].blocked_until>=NOW+2*DAY);}finally{await h.service.stop();await base.cleanup();}
});
test('robots不许可、无法取得robots和重定向均不继续抓正文',async()=>{
 for(const response of [()=>new Response('User-agent: *\nDisallow: /'),()=>new Response('error',{status:503}),()=>new Response(null,{status:302,headers:{location:'https://elsewhere.invalid/'}})]){
  const base=await setup([watch]),h=harness(base,response);try{const result=await h.service.runOnce();assert.equal(result.requests,1);assert.equal(h.requests.length,1);}finally{await h.service.stop();await base.cleanup();}
 }
});
test('离线标记和环境变量禁用网络；禁用配置也不访问网络',async()=>{
 const base=await setup();const h=harness(base,()=>{throw Error('must not fetch');});
 try{await fs.writeFile(path.join(base.root,'OFFLINE'),'1');assert.equal((await h.service.runOnce()).status,'offline_disabled');assert.equal(h.requests.length,0);}finally{await h.service.stop();await base.cleanup();}
 const second=await setup(),disabled=harness({...second,config:{enabled:false,sources:[official]}},()=>{throw Error('must not fetch');});try{assert.equal((await disabled.service.runOnce()).status,'disabled');assert.equal(disabled.requests.length,0);}finally{await disabled.service.stop();await second.cleanup();}
});
test('超大响应和人机挑战不导入，保留既有资料与人工记录',async()=>{
 for(const body of ['x'.repeat(2048),'<html>Verify you are human</html>']){
  const base=await setup([watch]);base.config.max_bytes=1024;
  const h=harness(base,url=>new Response(url.endsWith('/robots.txt')?'User-agent: *\nAllow: /':body));
  try{const before=await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8'),report=await h.service.runOnce();assert.equal(report.added,0);assert.equal(await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8'),before);}finally{await h.service.stop();await base.cleanup();}
 }
});
test('接受新增准确历史报价时备份、同时更新双库及维护日志，重复抓取不重复记录',async()=>{
 const base=await setup([watch]),events=[];const h=harness({...base,onDataChanged:event=>events.push(event)},url=>new Response(url.endsWith('/robots.txt')?'User-agent: *\nAllow: /':table()));
 try{const first=await h.service.runOnce();assert.equal(first.added,1);assert.equal(events.length,1);const history=JSON.parse(await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8')),review=JSON.parse(await fs.readFile(path.join(base.root,'sources/ccu-official-review.json'),'utf8')),log=JSON.parse(await fs.readFile(path.join(base.root,'public/maintenance-log.json'),'utf8'));assert.equal(history.offers.length,1);assert.equal(review.historicalOffers.length,1);assert.equal(history.checked_at,'2026-11-03');assert.equal(review.checked_at,'2026-11-02');assert.equal(log.length,2);assert.equal(log[1].title,'manual existing');assert.equal((await fs.readdir(path.join(base.root,'work/wb-refresh-backups'))).length,1);h.advance(6*HOUR);assert.equal((await h.service.runOnce()).added,0);assert.equal(events.length,1);assert.equal(JSON.parse(await fs.readFile(path.join(base.root,'public/maintenance-log.json'),'utf8')).length,2);}finally{await h.service.stop();await base.cleanup();}
});
test('本日准确升级报价只启动本自然日30分钟模式，次日不延伸未公布活动',async()=>{
 const base=await setup([watch]),h=harness(base,url=>new Response(url.endsWith('/robots.txt')?'User-agent: *\nAllow: /':table('2026-11-04')));
 try{const report=await h.service.runOnce();assert.equal(report.cadence_ms,30*60000);assert.equal(report.confirmed_event_count,0);assert.equal(report.same_day_evidence.length,1);const state=JSON.parse(await fs.readFile(path.join(base.root,'storage/wb-refresh/state.json'),'utf8'));assert.equal(wbRefreshInterval(base.config,NOW,state.observed_sale_days),30*60000);assert.equal(wbRefreshInterval(base.config,NOW+DAY,state.observed_sale_days),6*HOUR);assert.equal(JSON.parse(await fs.readFile(path.join(base.root,'sources/wb-history.json'),'utf8')).offers[0].availableNow,false);}finally{await h.service.stop();await base.cleanup();}
});
test('正文持续403时robots成功不会抹去连续阻断计数',async()=>{
 const base=await setup([watch]),h=harness(base,url=>url.endsWith('/robots.txt')?new Response('User-agent: *\nAllow: /'):new Response('no',{status:403}));
 try{await h.service.runOnce();h.advance(DAY+1000);await h.service.runOnce();const state=JSON.parse(await fs.readFile(path.join(base.root,'storage/wb-refresh/state.json'),'utf8'));assert.equal(state.hosts['testsquadron.com'].failures,2);assert(state.hosts['testsquadron.com'].blocked_until-state.sources.test.last_attempt_at>=2*DAY);}finally{await h.service.stop();await base.cleanup();}
});
test('多文件提交中途失败回滚双库，不留下只更新一半的报价或新日志',async()=>{
 const base=await setup([watch]),h=harness(base,url=>new Response(url.endsWith('/robots.txt')?'User-agent: *\nAllow: /':table())),rename=fs.rename;
 const originals=await Promise.all(['sources/wb-history.json','sources/ccu-official-review.json','public/maintenance-log.json'].map(file=>fs.readFile(path.join(base.root,file),'utf8')));
 fs.rename=async(from,to)=>{if(String(from).includes('maintenance-log.json.tmp-'))throw Object.assign(Error('simulated commit failure'),{code:'EIO'});return rename(from,to);};
 try{await assert.rejects(h.service.runOnce(),/simulated commit failure/);const current=await Promise.all(['sources/wb-history.json','sources/ccu-official-review.json','public/maintenance-log.json'].map(file=>fs.readFile(path.join(base.root,file),'utf8')));assert.deepEqual(current,originals);}finally{fs.rename=rename;await h.service.stop();await base.cleanup();}
});

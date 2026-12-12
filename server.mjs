import {planFleet} from './fleet-planner.mjs';
import {publicExtensionLibrary,extensionDataFeed} from './ccu-extension-data.mjs';
import {fleetWorkbook} from './fleet-workbook.mjs';
import {createWbRefreshRuntime,readWbRefreshStatus} from './wb-refresh-runtime.mjs';
import {cargoAsset} from './cargo-assets.mjs';
import {canonicalItemSlug} from './item-catalog-identity.mjs';
import {getCACertificates,setDefaultCACertificates} from 'node:tls';
// Respect the user's operating-system trust store while retaining certificate verification.
setDefaultCACertificates([...new Set([...getCACertificates('default'),...getCACertificates('system')])]);
import {taskRewardsApi} from './task-rewards-api.mjs';
import {acquisitionApi} from './acquisition-api.mjs';
import {libraryCatalog,searchSuggestions} from './library-catalog-api.mjs';
import {readGameContentLifecycle,filterGameContentLifecycle} from './game-content-lifecycle.mjs';
import {newsApi} from './news-api.mjs';
import {openFeedbackStore,feedbackApi} from './market-feedback.mjs';
import {officialPairPrices,enrichShipSales,planningShipCatalog,upgradePlanningObservations,recentUpgradeOffers,additionalUpgradeModels,withDatedUpgradeHistory} from './ccu-prices.mjs';
import {readShipPriceChanges,applyCatalogShipPrices,applyShipRecordPrice} from './ship-price-changes.mjs';
import {readPriceHistorySources,shipPriceHistoryApi,shipHistoryDirectory,latestShipWarbonds} from './ship-price-history.mjs';
import {readOfficialShipObservations,applyOfficialShipRecord,officialShipAdditions,applyOfficialPlanningCatalog,readOfficialShipNotes,mergeOfficialShipNotes} from './official-ship-observations.mjs';
import {offlineJSON,offlineFile,isOffline,cachedShipThumbnail} from './offline.mjs';
import {linkWikiVersionRows,releasesApi} from './releases-api.mjs';
import {readWikiVersionDiff,startWikiVersionRefresh} from './wiki-version-refresh.mjs';
import {startWikiMissionRefresh} from './wiki-mission-refresh.mjs';
import {wikiEventCadence} from './wiki-event-cadence.mjs';
import {heroAsset} from './hero-assets.mjs';
import {readHeroCatalog} from './hero-runtime.mjs';
import {communityApi} from './community-api.mjs';
import {operationsApi} from './operations-api.mjs';
import {cosmeticsApi} from './cosmetics-api.mjs';
import {sandboxAsset,sandboxModelFallbackPrefix} from './sandbox-assets.mjs';
import {filterExchanges} from './public/exchange-model.js';
import {localizeData} from './language-api.mjs';
import {workshopApi} from './workshop-api.mjs';
import {purchasesApi} from './purchases-api.mjs';
import {equipmentApi} from './equipment-api.mjs';
import {industryApi} from './industry-api.mjs';
import {normalizeOffer} from './public/sales-meta.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {plan} from './planner.mjs';
import {createRSILocalSync} from './rsi-local-sync.mjs';
import {readLocalRSIAssets} from './rsi-local-browser.mjs';
import {readMaintenanceUpdates} from './maintenance-updates.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
const ccuEngineFiles=new Map([
 ['/fleet-canvas.js','public/fleet-canvas.js'],
 ['/ccu-engine/client.js','public/ccu-browser-plan.js'],
 ['/ccu-engine/worker.js','public/ccu-plan-worker.js'],
 ['/ccu-engine/planner.mjs','planner.mjs'],
 ['/ccu-engine/fleet-planner.mjs','fleet-planner.mjs'],
 ['/ccu-engine/public/fleet-cost.js','public/fleet-cost.js'],
 ['/ccu-engine/public/fleet-user-wb.js','public/fleet-user-wb.js'],
 ['/ccu-engine/public/sales-meta.js','public/sales-meta.js']
]);
function readFleetFlightMilestones(){
 try{return JSON.parse(fs.readFileSync(path.join(root,'sources/ccu-flight-milestones.json'),'utf8'));}
 catch(error){if(error.code==='ENOENT')return {ships:{}};throw error;}
}
export function createServer(dbPath=path.join(root,'storage/library.sqlite'),options={}){
 const db=new DatabaseSync(dbPath,{readOnly:true});
 const extensionImages=new Map();
 const serveExtensionData=extensionDataFeed(()=>publicExtensionLibrary(root,db,extensionImages));
 const readCatalog=db.prepare("SELECT value FROM ccu WHERE key='catalog'");
 const catalogVersion=db.prepare('PRAGMA data_version');
 const currentShipPrices=()=>readShipPriceChanges(root);
 const priceHistoryCache={files:new Map(),value:null};
 const currentOfficialShips=()=>readOfficialShipObservations(root);
 const officialRecord=record=>mergeOfficialShipNotes(applyOfficialShipRecord(applyShipRecordPrice(record,currentShipPrices()),currentOfficialShips()),readOfficialShipNotes(root));
 const discoveredShips=()=>officialShipAdditions(db.prepare("SELECT payload FROM records WHERE kind='ships'").all().map(row=>JSON.parse(row.payload)),currentOfficialShips()).map(officialRecord);
 const planningCatalog=(prices=currentShipPrices(),additional=additionalUpgradeModels())=>{
  return planningShipCatalog(JSON.parse(readCatalog.get().value),prices,additional,currentOfficialShips(),readOfficialShipNotes(root));
 };
 let catalogSnapshot;
 function catalogBody(scope,language){
  const {data_version:version}=catalogVersion.get();
  const prices=currentShipPrices();
  const additional=additionalUpgradeModels();
  const official=currentOfficialShips();
  const notes=readOfficialShipNotes(root),notesKey=JSON.stringify(notes);
  if(catalogSnapshot?.version!==version||catalogSnapshot.prices!==prices||catalogSnapshot.additional!==additional||catalogSnapshot.official!==official||catalogSnapshot.notesKey!==notesKey){
   const {offers,...directory}=planningCatalog(prices,additional);
   catalogSnapshot={version,prices,additional,official,notesKey,directory,offers,shipBodies:new Map(),offerBodies:new Map(),offerExpires:0};
  }
  const snapshot=catalogSnapshot;
  const offline=isOffline(root);
  const key=`${scope}:${language}:${offline}`;
  const bodies=scope==='ships'?snapshot.shipBodies:snapshot.offerBodies;
  if(scope!=='ships'&&Date.now()>=snapshot.offerExpires){
   const now=Date.now();
   snapshot.normalizedOffers=snapshot.offers.map(offer=>normalizeOffer(offer,now));
   snapshot.offerExpires=now+30000;
   bodies.clear();
  }
  if(!bodies.has(key)){
   if(scope!=='offers'&&!snapshot.ships){
    snapshot.ships=applyOfficialPlanningCatalog(enrichShipSales(db,snapshot.directory),official,notes);
    snapshot.ships={...snapshot.ships,ships:snapshot.ships.ships.map(ship=>({...ship,thumbnail:cachedShipThumbnail(root,ship.thumbnail)||ship.thumbnail}))};
   }
   const data=scope==='offers'?{offers:snapshot.normalizedOffers,date:snapshot.directory.date}
    :{...snapshot.ships,offers:scope==='ships'?[]:snapshot.normalizedOffers};
   const localized=localizeData(data,language);
   bodies.set(key,JSON.stringify(offline?offlineJSON(root,localized):localized));
  }
  return bodies.get(key);
 }
 let feedback=null;const feedbackStore=()=>feedback??=openFeedbackStore(options.feedbackDirectory||path.join(root,'storage'));
 const rsiLocalSync=options.rsiLocalSync&&!isOffline(root)?createRSILocalSync(options.rsiLocalSync):null;
 const kinds=new Set(['ships','items','changes','versions','worlds']);
 const server=http.createServer(async (req,res)=>{
 const language=/(?:^|;\s*)dsa_lang=en(?:;|$)/.test(req.headers.cookie||'')?'en':'zh';
 const sendJson=(code,body)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(body);};
 const json=(code,data)=>{const localized=localizeData(data,language);return sendJson(code,JSON.stringify(isOffline(root)?offlineJSON(root,localized):localized));};
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/posters.json'){
  if(!['GET','HEAD'].includes(req.method))return json(405,{error:'轮播清单仅支持读取。'});
  if(req.method==='HEAD'){res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});return res.end();}
  return sendJson(200,JSON.stringify(readHeroCatalog(root)));
 }
 if(await heroAsset(root,req,u,res))return;
 if(u.pathname==='/maintenance-log.json'){
  if(req.method!=='GET')return json(405,{error:'更新记录仅支持读取。'});
  // Preserve reviewed bilingual fields; runtime history stays outside the release package.
  return sendJson(200,JSON.stringify(await readMaintenanceUpdates({root})));
 }
 if(u.pathname==='/api/game-content'){
  const destination=u.searchParams.get('destination')||undefined;
  const channel=u.searchParams.get('channel')||undefined;
  const build=u.searchParams.get('build')||undefined;
  const entries=filterGameContentLifecycle(readGameContentLifecycle(root),{destination,channel,build,language});
  const preview=destination==='ships'&&!build&&(!channel||channel==='ANNOUNCED')&&fs.existsSync(path.join(root,'sources','live-4103-content.json'))
   ?JSON.parse(fs.readFileSync(path.join(root,'sources','live-4103-content.json'))).announced_ships||[]:[];
  return json(200,{data:[...entries,...preview]});
 }
 if(['/api/rsi/local-sync','/api/rsi/local-sync/cancel','/api/rsi/local-sync/scan'].includes(u.pathname)){
  if(rsiLocalSync)return rsiLocalSync.handle(req,u,sendJson);
  return json(404,{error:'仅 Windows 本机 DSA 支持自动同步。'});
 }
 if(u.pathname==='/rsi-bookmark.js')return json(404,{error:'此同步方式已停止。'});
 if(u.pathname==='/api/ccu/extension-data')return serveExtensionData(req,res,u);
 if(u.pathname==='/rsi-bridge.zip'){
  if(!['GET','HEAD'].includes(req.method))return json(405,{error:'不支持此方法'});
  const archive=path.join(root,'public','rsi-bridge.zip');
  if(!fs.existsSync(archive))return json(404,{error:'同步扩展暂不可用。'});
  res.writeHead(200,{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="dsa-rsi-extension.zip"','Content-Length':fs.statSync(archive).size,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD')return res.end();
  return fs.createReadStream(archive).pipe(res);
 }
 if(ccuEngineFiles.has(u.pathname)){
  if(!['GET','HEAD'].includes(req.method))return json(405,{error:'不支持此方法'});
  const file=path.join(root,ccuEngineFiles.get(u.pathname));
  if(!fs.existsSync(file))return json(404,{error:'规划模块暂不可用'});
  res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
  if(req.method==='HEAD')return res.end();
  return fs.createReadStream(file).pipe(res);
 }
 if(u.pathname==='/api/ccu/wb-refresh'){if(req.method!=='GET')return json(405,{error:'此接口仅提供后台维护状态'});return json(200,await readWbRefreshStatus(root,{runtime:options.wbRefreshRuntime}));}
 if(cargoAsset(root,req,res,u))return;
 if(u.pathname==='/api/ccu/feedback'||u.pathname.startsWith('/api/ccu/feedback/'))return await feedbackApi(req,res,u,feedbackStore(),applyCatalogShipPrices(JSON.parse(readCatalog.get().value),currentShipPrices()));
 if(req.method==='GET'&&u.pathname==='/api/ccu/prices'){const prices=currentShipPrices();const data=officialPairPrices(db,planningCatalog(prices),u.searchParams.get('from'),u.searchParams.get('to'),prices,officialRecord,u.searchParams.get('history')==='1');return data?json(200,data):json(400,{error:'请选择原价递增的有效升级型号'});}
 if(req.method==='GET'&&u.pathname==='/api/ccu/ship-snapshot'){
  catalogBody('ships',language);
  const sources=readPriceHistorySources(root,priceHistoryCache);
  if(catalogSnapshot.snapshotSources!==sources){
   catalogSnapshot.warbonds=latestShipWarbonds(shipHistoryDirectory(db,catalogSnapshot.directory.ships,sources));
   catalogSnapshot.snapshotSources=sources;
  }
  return json(200,{ships:catalogSnapshot.warbonds});
 }
 if(req.method==='GET'&&u.pathname==='/api/ccu/ship-price-history'){const prices=currentShipPrices(),data=shipPriceHistoryApi({db,ships:planningCatalog(prices).ships,sources:readPriceHistorySources(root,priceHistoryCache),ids:u.searchParams.get('ids')});return data?json(200,data):json(400,{error:'缺少型号 id'});}
 if(req.method==='GET'&&u.pathname==='/api/ccu/upgrade-observations')return json(200,upgradePlanningObservations());
 if(req.method==='GET'&&u.pathname==='/photography'){res.writeHead(302,{Location:'/','Cache-Control':'no-store'});return res.end();}
 if(req.method==='GET'&&u.pathname==='/api/wikelo'){const c=JSON.parse(fs.readFileSync(path.join(root,'public/wikelo-data.json'),'utf8'));c.data=filterExchanges(c.data,Object.fromEntries(u.searchParams));return json(200,c);}
 if(req.method==='GET'&&u.pathname.startsWith('/api/purchases/')){const slug=decodeURIComponent(u.pathname.slice(15)),additional=discoveredShips().find(ship=>ship.permalink===slug),c=purchasesApi(db,slug,additional);return c?json(200,c):json(404,{error:'物品不存在'});}
 if(u.pathname==='/api/ccu/fleet-evidence'){
  const evidence=JSON.parse(fs.readFileSync(path.join(root,'sources/ccu-official-review.json'),'utf8'));
  const {checked_at,scope,records}=evidence;
  return json(200,u.searchParams.get('summary')==='1'?{checked_at,scope,records}:{...evidence,historicalOffers:withDatedUpgradeHistory(evidence.historicalOffers||[]),flightMilestones:readFleetFlightMilestones()});
 }
 if(req.method==='POST'&&['/api/ccu/fleet-plan','/api/ccu/fleet-export'].includes(u.pathname)){
  let body='';req.on('data',c=>{body+=c;if(body.length>1048576)req.destroy();});req.on('end',()=>{try{
   const source=JSON.parse(fs.readFileSync(path.join(root,'sources/ccu-official-review.json'),'utf8'));
   const observations=upgradePlanningObservations();
   const catalog={...planningCatalog(),officialOffers:[...(source.officialOffers||[]),...withDatedUpgradeHistory(source.historicalOffers||[])],
    recentUpgradeOffers:recentUpgradeOffers(observations),flightMilestones:readFleetFlightMilestones().ships};
   const result=planFleet(catalog,JSON.parse(body));
   if(u.pathname.endsWith('fleet-export')){const bytes=fleetWorkbook(result,source);res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="DSA-fleet-plan.xlsx"','Content-Length':bytes.length,'Cache-Control':'no-store'});res.end(bytes);}else json(200,result);
  }catch(e){json(400,{error:e.message});}});return;
 }
 if(req.method==='POST'&&u.pathname==='/api/ccu/plan'){let body='';req.on('data',c=>{body+=c;if(body.length>1048576)req.destroy();});req.on('end',()=>{try{json(200,plan(planningCatalog(),JSON.parse(body)));}catch(e){json(400,{error:e.message});}});return;}
 if(u.pathname.startsWith(sandboxModelFallbackPrefix)){
  if(!['GET','HEAD'].includes(req.method))return json(405,{error:'不支持此方法'});
  const publicHTTPS=process.env.NODE_ENV==='production'&&req.headers['x-forwarded-proto']==='https'&&process.env.DSA_PUBLIC_ORIGIN===`https://${req.headers.host}`;
  const publicCacheDirectory=options.sandboxModelCacheDirectory||(publicHTTPS?path.join(os.tmpdir(),'dsa-public-model-cache'):undefined);
  if(await sandboxAsset(root,u,res,{publicCacheDirectory}))return;
  return json(404,{error:'模型资源不存在'});
 }
 if(req.method==='HEAD'&&(/^\/models\/[a-z0-9-]+\.glb$/.test(u.pathname)||u.pathname.startsWith('/vendor/'))){if(await sandboxAsset(root,u,res))return;return json(404,{error:'模型资源不存在'});}
 if(req.method!=='GET')return json(405,{error:'不支持此方法'});if(u.pathname.startsWith('/entry/')){const slug=decodeURIComponent(u.pathname.slice(7)),canonical=canonicalItemSlug(db,slug);if(canonical!==slug){res.writeHead(308,{Location:'/entry/'+encodeURIComponent(canonical)});return res.end();}}
 if((u.pathname.startsWith('/models/')||u.pathname.startsWith('/vendor/'))&&await sandboxAsset(root,u,res))return;
 if(u.pathname.startsWith('/api/cosmetics')){const data=cosmeticsApi(db,u);return data?json(200,data):json(404,{error:'外观资料不存在'});}
 if(u.pathname==='/api/ccu/secondary-market')return json(200,JSON.parse(fs.readFileSync(path.join(root,'sources/secondary-market.json'))));
 if(u.pathname==='/api/ccu/catalog'){
  const scope=u.searchParams.get('scope');
  return sendJson(200,catalogBody(scope==='ships'||scope==='offers'?scope:'full',language));
 }
 if(u.pathname==='/api/changes'||u.pathname.startsWith('/api/changes/')){const data=releasesApi(root,u);return data?json(200,data):json(404,{error:'该版本不在已核验的展示范围内'});}
 if(u.pathname==='/api/wiki/version-diff'){
  const build=u.searchParams.get('version');
  if(build&&!/^\d+\.\d+\.\d+-LIVE\.\d+$/.test(build))return json(400,{error:'请输入完整 LIVE 构建号'});
  const loopback=/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(req.headers.host||'')&&!req.headers['x-forwarded-proto'];
  const sample=loopback&&process.env.NODE_ENV!=='production'&&u.searchParams.get('sample')==='1';
  const diff=await readWikiVersionDiff(root,build,{sample});
  return json(200,{...linkWikiVersionRows(db,diff),cadence:wikiEventCadence()});
 }
 if(u.pathname.startsWith('/api/version-archive/')){const slug=decodeURIComponent(u.pathname.slice(21)),row=db.prepare("SELECT payload FROM details WHERE slug=? AND kind='versions'").get(slug);if(!row)return json(404,{error:'版本不存在'});const version=JSON.parse(row.payload),translationsFile=path.join(root,'sources/i18n/archive-translations.json'),translations=fs.existsSync(translationsFile)?JSON.parse(fs.readFileSync(translationsFile)):{};const features=db.prepare("SELECT payload FROM records WHERE kind='changes'").all().map(r=>JSON.parse(r.payload)).filter(f=>f.version_id===version.id).map(f=>({...f,zh:translations[f.name]||f.zh,desc_cn:translations[f.desc]||null}));const releases=JSON.parse(fs.readFileSync(path.join(root,'sources/releases/catalog.json')));return json(200,{version,features,release:releases.entries.find(r=>r.version===version.name)||null});}
 if(u.pathname.startsWith('/api/entry/')){const slug=decodeURIComponent(u.pathname.slice(11)),canonical=canonicalItemSlug(db,slug);if(canonical!==slug){res.writeHead(308,{Location:'/api/entry/'+encodeURIComponent(canonical)});return res.end();}const r=db.prepare("SELECT payload FROM details WHERE slug=? AND kind<>'changes'").get(decodeURIComponent(u.pathname.slice(11)));const record=r?JSON.parse(r.payload):discoveredShips().find(x=>x.permalink===slug);return record?json(200,officialRecord(record)):json(404,{error:'词条不存在'});}
 if(u.pathname.startsWith('/api/workshop')){const data=workshopApi(db,u);return data?json(200,data):json(404,{error:'装备或装配资料不存在'});}
 if(u.pathname.startsWith('/api/equipment')){const data=equipmentApi(db,u);return data?json(200,data):json(404,{error:'装备关联资料不存在'});}
 if(u.pathname.startsWith('/api/industry')){const r=await industryApi(db,u,root);return r?json(200,r):json(404,{error:'关联资料不存在'});}
 if(offlineFile(root,u,res))return;
 if(u.pathname==='/api/hangar')return json(200,await operationsApi(root,true));
 if(u.pathname==='/api/official/status')return json(200,await operationsApi(root,'status'));
 if(u.pathname==='/api/news-archive')return json(200,await newsApi(root,u.searchParams));
 if(u.pathname==='/api/official/news')return json(200,await operationsApi(root,'news'));
 if(u.pathname==='/api/operations')return json(200,await operationsApi(root));
 if(u.pathname.startsWith('/api/community')){const data=communityApi(db,u);return data?json(200,data):json(404,{error:'社区资料不存在'});}
 if(u.pathname==='/api/config')return json(200,{offline:isOffline(root),snapshot:'2026-10-24',sandbox:{publicMaxObjects:Math.max(0,Number(process.env.DSA_SANDBOX_MAX_OBJECTS??200)),publicMaxShips:Math.max(0,Number(process.env.DSA_SANDBOX_MAX_SHIPS??12)),collisionIntervalMs:160}});
 if(u.pathname==='/api/health')return json(200,{ok:true});
 if(u.pathname==='/api/stats'){const report=JSON.parse(db.prepare('SELECT value FROM meta WHERE key=?').get('report').value),updates=releasesApi(root,new URL('http://localhost/api/changes'));const additions=discoveredShips();report.counts.ships+=additions.length;if(report.coverage.ships){report.coverage.ships.total+=additions.length;report.coverage.ships.translated+=additions.filter(x=>x.zh).length;}report.counts.changes=updates.total;report.coverage.changes={total:updates.total,translated:updates.total};report.updates_checked_at=updates.checked_at;return json(200,report);}
 if(u.pathname==='/api/acquisition')return json(200,acquisitionApi(db,u));
 if(u.pathname.startsWith('/api/tasks')||u.pathname.startsWith('/api/blueprints')||u.pathname==='/api/item-task-rewards'){const data=taskRewardsApi(db,u,root);return json(data?.error?404:200,data);}
 if(u.pathname==='/api/search/suggest')return json(200,searchSuggestions(db,u,discoveredShips()));
 if(u.pathname.startsWith('/api/')){
 const [, ,kind,id]=u.pathname.split('/');if(!kinds.has(kind))return json(404,{error:'资料分类不存在'});
 if(id){const row=db.prepare('SELECT payload FROM records WHERE kind=? AND id=?').get(kind,id);const record=row?JSON.parse(row.payload):kind==='ships'?discoveredShips().find(x=>x.record_id===id):null;return record?json(200,kind==='ships'?officialRecord(record):record):json(404,{error:'词条不存在'});}
 return json(200,libraryCatalog(db,u,root,purchasesApi,{mapShip:officialRecord,extraShips:discoveredShips()}));
 }
 const files={'/ccu-stock-plan.js':'ccu-stock-plan.js','/ccu-ship-snapshot.js':'ccu-ship-snapshot.js','/ccu-ship-art.js':'ccu-ship-art.js','/game-content.js':'game-content.js','/subscription.js':'subscription.js','/subscription-model.js':'subscription-model.js','/subscription.css':'subscription.css','/subscription/periods.json':'subscription/periods.json','/beian.png':'beian.png','/fleet-report.js':'fleet-report.js','/hangar-ships.js':'hangar-ships.js','/sandbox-model-cache.js':'sandbox-model-cache.js','/fleet-user-wb.js':'fleet-user-wb.js','/fleet-planner-ui.js':'fleet-planner-ui.js','/fleet-planner.css':'fleet-planner.css','/fleet-cost.js':'fleet-cost.js','/maintenance-log.json':'maintenance-log.json','/fitting-report.js':'fitting-report.js','/fitting-insights.js':'fitting-insights.js','/hero-fit.js':'hero-fit.js','/performance-ui.css':'performance-ui.css','/equipment-labels.js':'equipment-labels.js','/signature-model.js':'signature-model.js','/hangar-overview.js':'hangar-overview.js','/world-reading.js':'world-reading.js','/power-ui.js':'power-ui.js','/task-rewards.js':'task-rewards.js','/power-model.js':'power-model.js','/appearance.js':'appearance.js','/appearance.css':'appearance.css','/search-model.js':'search-model.js','/search-ui.js':'search-ui.js','/revision-ui.css':'revision-ui.css','/official-price-trend.js':'official-price-trend.js','/ship-price-history.js':'ship-price-history.js','/ccu-price-draft.js':'ccu-price-draft.js','/ccu-workbench.js':'ccu-workbench.js','/ccu-chain.js':'ccu-chain.js','/ccu-chain-view.js':'ccu-chain-view.js','/ccu-ticket-desk.js':'ccu-ticket-desk.js','/official-price-history.json':'official-price-history.json','/sandbox-catalog-model.js':'sandbox-catalog-model.js','/loaners.js':'loaners.js','/loaners-data.json':'loaners-data.json','/fonts/GreatVibes-Regular.ttf':'fonts/GreatVibes-Regular.ttf','/fonts/GreatVibes-OFL.txt':'fonts/GreatVibes-OFL.txt','/news.js':'news.js','/hangar-f8a.png':'hangar-f8a.png','/atlas.css':'atlas.css','/archive.css':'archive.css','/news-fallback.jpg':'news-fallback.jpg','/sandbox-runtime.js':'sandbox-runtime.js','/starmap.js':'starmap.js','/starmap-model.js':'starmap-model.js','/starmap.css':'starmap.css','/starmap-data.json':'starmap-data.json','/workspace-layout.js':'workspace-layout.js','/ccu-market.js':'ccu-market.js','/ccu-market.css':'ccu-market.css','/secondary-market.js':'secondary-market.js','/ownership.js':'ownership.js','/version-archive.js':'version-archive.js','/rsi-sync.js':'rsi-sync.js','/ccu-search.js':'ccu-search.js','/inventory-ui.js':'inventory-ui.js','/inventory-view.js':'inventory-view.js','/inventory-model.js':'inventory-model.js','/inventory.css':'inventory.css','/slot-model.js':'slot-model.js','/workshop.js':'workshop.js','/workshop.css':'workshop.css','/fitting-model.js':'fitting-model.js','/snapshot.js':'snapshot.js','/snapshot-vendor.js':'snapshot-vendor.js','/bilingual.js':'bilingual.js','/bilingual.css':'bilingual.css','/i18n-data.json':'i18n-data.json','/wikelo.js':'wikelo.js','/exchange-model.js':'exchange-model.js','/purchases.js':'purchases.js','/purchase-model.js':'purchase-model.js','/acquisition.css':'acquisition.css','/crafting.js':'crafting.js','/crafting-model.js':'crafting-model.js','/industry-dense.css':'industry-dense.css','/refining.js':'refining.js','/refining-model.js':'refining-model.js','/refining-data.json':'refining-data.json','/material-names.js':'material-names.js','/material-language.json':'material-language.json','/guides.js':'guides.js','/guides.css':'guides.css','/guides/catalog.json':'guides/catalog.json','/brand.js':'brand.js','/brand.css':'brand.css','/creators.js':'creators.js','/creators.css':'creators.css','/creators/videos.json':'creators/videos.json','/creators/catalog.json':'creators/catalog.json','/creators/beacon.webp':'creators/beacon.webp','/photography.js':'photography.js','/photography.css':'photography.css','/offline-ui.js':'offline-ui.js','/localization.js':'localization.js','/entry-compact.js':'entry-compact.js','/entry-compact.css':'entry-compact.css','/releases.js':'releases.js','/releases.css':'releases.css','/hero-playback.js':'hero-playback.js','/hero-flow.js':'hero-flow.js','/finish.css':'finish.css','/official-status.js':'official-status.js','/operations.css':'operations.css','/hangar.js':'hangar.js','/hangar-clock.js':'hangar-clock.js','/hangar.css':'hangar.css','/community.js':'community.js','/operations.js':'operations.js','/workbench.js':'workbench.js','/theme.css':'theme.css','/fleet-cover-transparent.png':'fleet-cover-transparent.png','/':'index.html','/index.html':'index.html','/sales-ui.js':'sales-ui.js','/sales-meta.js':'sales-meta.js','/sandbox.js':'sandbox.js','/sandbox-math.js':'sandbox-math.js','/sandbox.css':'sandbox.css','/sandbox-catalog.json':'sandbox-catalog.json','/posters.js':'posters.js','/posters.css':'posters.css','/poster-schedule.js':'poster-schedule.js','/posters.json':'posters.json','/ships.js':'ships.js','/cosmetics.js':'cosmetics.js','/cosmetics.css':'cosmetics.css','/equipment.js':'equipment.js','/equipment.css':'equipment.css','/industry.js':'industry.js','/industry.css':'industry.css','/org.json':'org.json','/fleet.js':'fleet.js','/fleet.css':'fleet.css','/app.js':'app.js','/style.css':'style.css'};const file=files[u.pathname]||(/^\/hangar-ships\/(?:guardian-mx|f7a|corsair|cutlass-black|syulen|meteor)\.(?:png|webp)$/.test(u.pathname)?u.pathname.slice(1):null)||(/^\/creators\/videos\/BV\w{10}\.(?:jpg|png)$/.test(u.pathname)?u.pathname.slice(1):null)||(/^\/(?:guides|subscription)\/[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/.test(u.pathname)?u.pathname.slice(1):null)||(/^\/creators\/avatar-\d{1,20}\.webp$/.test(u.pathname)?u.pathname.slice(1):null)||(/^\/photography\/(?:catalog\.json|photo-\d{3}(?:-sm)?\.webp)$/.test(u.pathname)?u.pathname.slice(1):null)||(/^\/(tasks\/[^/]+|loaners|news|community-news|acknowledgements|starmap|wikelo|guides|subscriptions|creators|library|fleet|ccu|sandbox|industry(?:\/(?:recipe|material|location)\/[^/]+)?|updates\/[^/]+|entry\/[^/]+)$/.test(u.pathname)?'index.html':null);if(!file)return json(404,{error:'页面不存在'});
 const staticPath=path.join(root,'public',file);if(!fs.existsSync(staticPath))return json(404,{error:'素材暂不可用'});const stat=fs.statSync(staticPath),etag='"'+stat.size.toString(16)+'-'+Math.trunc(stat.mtimeMs).toString(16)+'"';const cacheHeaders={'ETag':etag,'Cache-Control':file.endsWith('.webp')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'};if(req.headers['if-none-match']===etag){res.writeHead(304,cacheHeaders);return res.end();}
 res.writeHead(200,{...cacheHeaders,'Content-Type':file.endsWith('.jpg')?'image/jpeg':file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':file.endsWith('.json')?'application/json; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'});fs.createReadStream(path.join(root,'public',file)).pipe(res);
 }catch(e){console.error(e);json(500,{error:'查询失败，请检查服务日志'});}
 });server.on('close',()=>{rsiLocalSync?.close();feedback?.close();db.close();});return server;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||8080),wbRuntime=createWbRefreshRuntime({root}),server=createServer(undefined,{
  wbRefreshRuntime:wbRuntime,
  rsiLocalSync:port===8080&&process.platform==='win32'?readLocalRSIAssets:null
 });
 let stopWikiRefresh=()=>{};
 server.listen(port,'127.0.0.1',()=>{
  console.log(`DSA 资料库：http://127.0.0.1:${port}`);
  void wbRuntime.start().catch(()=>console.error('WB 后台维护启动失败，请检查本地配置。'));
  const stopVersions=startWikiVersionRefresh({root,intervalMs:now=>wikiEventCadence(now).versionMs});
  const stopMissions=startWikiMissionRefresh({root});
  stopWikiRefresh=()=>{stopVersions();stopMissions();};
 });
 server.once('close',()=>{stopWikiRefresh();void wbRuntime.stop().catch(()=>console.error('WB 后台维护关闭时需要检查本地状态。'));});
 let stopping=false;const shutdown=async()=>{if(stopping)return;stopping=true;stopWikiRefresh();try{await wbRuntime.stop();}finally{server.close();}};
 process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
}

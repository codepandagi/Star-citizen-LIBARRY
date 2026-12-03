import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import {readMaintenanceUpdates} from './maintenance-updates.mjs';

const app=await readFile(new URL('./public/app.js',import.meta.url),'utf8');
const server=await readFile(new URL('./server.mjs',import.meta.url),'utf8');
const manual={date:'2026-11-20',title:'人工修订',title_en:'Manual fixes',changes:['保留历史'],changes_en:['Retain history']};
const automatic=(id,published_at)=>({
 id:'ops-'+id.repeat(24),origin:'dsa-ops',category:'officialCatalog',fingerprint:id.repeat(64),published_at,date:'2026-11-20',
 title:'自动更新 '+id,title_en:'Automatic update '+id,changes:['已核验并发布 '+id],changes_en:['Verified and published '+id],
});
const early=automatic('a','2026-11-19T16:01:00.000Z'),late=automatic('b','2026-11-20T03:00:00.000Z');

function browser(english,entries=[]){
 const list={innerHTML:'',textContent:'',insertAdjacentHTML(position,html){this.innerHTML+=html;}};
 const directory={html:'',insertAdjacentHTML(position,html){this.html+=html;}};
 const calls=[];
 const context=vm.createContext({Intl,location:{hash:''},
  document:{documentElement:{lang:english?'en':'zh-CN'},querySelector(selector){return selector==='.archive-directory'?directory:list;}},
  api:async route=>{calls.push(route);return entries;},
 });
 const escapeDeclaration=app.match(/^const \$=s=>document\.querySelector\(s\),esc=.*;$/m)?.[0];
 assert.ok(escapeDeclaration,'existing HTML escaping declaration is present');
 const start=app.indexOf('function maintenanceEntry('),end=app.indexOf('function installSiteFeedback(',start);
 assert.ok(start>0&&end>start,'exercise the complete production update rendering functions');
 vm.runInContext(escapeDeclaration+'\n'+app.slice(start,end)+'\nglobalThis.updates={maintenanceEntry,maintenanceTimestamp,maintenanceTime,installHomeUpdates,maintenanceHistory};',context);
 return {updates:context.updates,list,directory,calls};
}

test('English entries retain real publication timestamps and manual history keeps date-only labels',()=>{
 const {updates}=browser(true);
 const translated=updates.maintenanceEntry(early,true);
 assert.equal(translated.published_at,early.published_at);
 assert.equal(translated.title,early.title_en);
 assert.equal(updates.maintenanceTime(translated,true).label,'2026-11-20 00:01 Beijing time');
 assert.equal(updates.maintenanceTime(early,false).label,'2026-11-20 00:01 北京时间');
 assert.equal(updates.maintenanceTime(manual,true).label,manual.date);
 assert.equal(updates.maintenanceTime(manual,true).datetime,manual.date);
 assert.equal(updates.maintenanceTime({...manual,published_at:'invalid'},false).label,manual.date);
 assert.ok(updates.maintenanceTimestamp(early)>updates.maintenanceTimestamp(manual));
});

test('home updates display the three latest actual publications in both languages without changing input',async()=>{
 const oldest={date:'2026-11-18',title:'旧人工记录',changes:['保留旧人工记录']};
 const entries=[manual,oldest,early,late],before=JSON.stringify(entries);
 for(const english of [false,true]){
  const {updates,list,calls,directory}=browser(english,entries);
  updates.installHomeUpdates();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(calls,['/maintenance-log.json']);
  assert.match(directory.html,/Full update history|完整更新记录/);
  const titles=english?[late.title_en,early.title_en,manual.title_en]:[late.title,early.title,manual.title];
  assert.ok(list.innerHTML.indexOf(titles[0])<list.innerHTML.indexOf(titles[1]));
  assert.ok(list.innerHTML.indexOf(titles[1])<list.innerHTML.indexOf(titles[2]));
  assert.doesNotMatch(list.innerHTML,/旧人工记录|Read updates available in Chinese/);
  assert.match(list.innerHTML,/<time datetime="2026-11-19T16:01:00\.000Z">2026-11-20 00:01 (?:Beijing time|北京时间)<\/time>/);
  assert.match(list.innerHTML,/<time datetime="2026-11-20">2026-11-20<\/time>/);
 }
 assert.equal(JSON.stringify(entries),before);
});

test('the full history uses the same order and times while preserving untranslated Chinese records',()=>{
 const oldest={date:'2026-11-18',title:'保留中文记录',changes:['尚未翻译的历史']};
 const {updates}=browser(true),entries=[manual,oldest,early,late];
 for(const english of [false,true]){
  const html=updates.maintenanceHistory(entries,english);
  const titles=english?[late.title_en,early.title_en,manual.title_en]:[late.title,early.title,manual.title];
  assert.ok(html.indexOf(titles[0])<html.indexOf(titles[1]));
  assert.ok(html.indexOf(titles[1])<html.indexOf(titles[2]));
  assert.match(html,/2026-11-20 00:01 (?:Beijing time|北京时间)/);
  assert.match(html,/保留中文记录/);
  assert.match(html,/<time datetime="2026-11-20">2026-11-20<\/time>/);
  if(english)assert.match(html,/id="maintenance-chinese"/);
 }
});

// Execute the real request branch with the real reader, without booting unrelated collectors or a database.
const routeStart=server.indexOf(" if(u.pathname==='/maintenance-log.json'){");
const routeEnd=server.indexOf(" if(u.pathname==='/api/game-content'){",routeStart);
assert.ok(routeStart>0&&routeEnd>routeStart);
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
const route=new AsyncFunction('req','u','json','sendJson','readMaintenanceUpdates','root',server.slice(routeStart,routeEnd));

test('GET maintenance-log merges the shared runtime archive freshly, retaining bilingual manual history and package bytes',async t=>{
 const directory=await mkdtemp(path.join(tmpdir(),'dsa-maintenance-integration-'));
 t.after(()=>rm(directory,{recursive:true,force:true}));
 const root=path.join(directory,'release'),state=path.join(directory,'shared-state');
 await Promise.all([mkdir(path.join(root,'public'),{recursive:true}),mkdir(state)]);
 const seed=path.join(root,'public','maintenance-log.json'),runtime=path.join(state,'maintenance-log.json');
 await writeFile(seed,JSON.stringify([manual]));
 const before=await readFile(seed);
 const previous=process.env.DSA_WIKI_STATE_DIR;
 process.env.DSA_WIKI_STATE_DIR=state;
 t.after(()=>{if(previous===undefined)delete process.env.DSA_WIKI_STATE_DIR;else process.env.DSA_WIKI_STATE_DIR=previous;});
 let response;
 const sendJson=(status,body)=>{response={status,data:JSON.parse(body)};};
 const reader=options=>readMaintenanceUpdates({...options,now:Date.parse('2026-11-20T06:00:00.000Z')});
 const request=()=>route({method:'GET'},new URL('http://localhost/maintenance-log.json'),()=>assert.fail('must preserve reviewed bilingual fields'),sendJson,reader,root);
 await writeFile(runtime,JSON.stringify([early]));
 await request();
 assert.equal(response.status,200);
 assert.deepEqual(response.data.map(row=>row.title),[early.title,manual.title]);
 assert.equal(response.data[0].title_en,early.title_en);
 await writeFile(runtime,JSON.stringify([early,late]));
 await request();
 assert.deepEqual(response.data.map(row=>row.title),[late.title,early.title,manual.title]);
 assert.deepEqual(await readFile(seed),before);
});

test('the public maintenance endpoint is read-only and rejects writes before reading history',async()=>{
 for(const method of ['POST','PUT','DELETE']){
  let response;
  await route({method},new URL('http://localhost/maintenance-log.json'),(status,data)=>{response={status,data};},()=>assert.fail('unexpected response'),()=>assert.fail('a write request must never read or modify history'),'unused');
  assert.equal(response.status,405);
 }
});

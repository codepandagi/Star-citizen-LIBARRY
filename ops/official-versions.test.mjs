import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,readdir,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {createOfficialVersions,officialPtuEntry,verifiedOfficialVersion} from './official-versions.mjs';
import {publicUpdateEntries} from './public-updates.mjs';

const observed=Date.parse('2026-11-22T16:05:00Z');
const iso=new Date(observed).toISOString();
const origin='https://robertsspaceindustries.com';
const hash=value=>createHash('sha256').update(value).digest('hex');
const ctx={mode:'apply',signal:new AbortController().signal,plan:{id:80}};
function row(build='13248297',channel='PTU'){
 const body='Alpha Patch 5.0 has been released and is now available to test. VERSION 5.0.0-'+channel+'.'+build+'\nAudience: Wave 3 testers\nTesting focus: stability and bug fixes. Original official English patch notes retained for review.';
 return {title:'[Wave 3] Star Citizen Alpha 5.0 '+channel+' Patch Notes '+build,body,build:'5.0.0-'+channel+'.'+build,channel,
  sourceUrl:origin+'/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-'+channel.toLowerCase()+'-patch-notes-'+build+'/9250020',
  publishedAt:'2026-11-21T22:34:57+00:00',modifiedAt:'2026-11-22T08:00:00+00:00',author:'Wakapedia-CIG',checkedAt:iso,bodySha256:hash(body)};
}
const shell=entry=>'<script type="application/ld+json">'+JSON.stringify({'@type':'DiscussionForumPosting',url:entry.sourceUrl,name:entry.title,articleBody:entry.body,
 datePublished:entry.publishedAt,dateModified:entry.modifiedAt,author:{identifier:entry.author}})+'</script>';
async function fixture(t,rows=[row()]){
 const dir=await mkdtemp(join(tmpdir(),'dsa-official-versions-')),project=join(dir,'project'),state=join(dir,'ops'),shared=join(dir,'shared');
 await Promise.all([mkdir(join(project,'sources/releases'),{recursive:true}),mkdir(state),mkdir(shared)]);
 const seed={current:'4.10.3',entries:[{id:'live-preserved',state:'released',build:'4.10.3-LIVE.13165946',title:'人工正式服说明'}]};
 await writeFile(join(project,'sources/releases/catalog.json'),JSON.stringify(seed));
 const target=join(shared,'official-releases.json'),calls=[];
 const config={projectRoot:project,stateDirectory:state,publicOrigin:'http://127.0.0.1:8080',
  officialVersions:{enabled:true,publishSnapshot:target}};
 let readbackHook=null,bodyHook=null;
 const fetcher=async input=>{
  const url=new URL(input);calls.push(url.href);
  if(url.origin==='http://127.0.0.1:8080'){
   if(readbackHook)return readbackHook(url);
   let d;try{d=JSON.parse(await readFile(target,'utf8'));}catch{return new Response(null,{status:404});}
   const entry=d.entries.find(x=>url.pathname==='/api/changes/'+x.id);
   return entry?Response.json(entry):new Response(null,{status:404});
  }
  if(url.href===origin+'/robots.txt')return new Response('User-agent: *\nAllow: /');
  if(url.href===origin+'/en/community/devtracker')return new Response(rows.map(x=>'<a href="'+x.sourceUrl+'">'+x.title+'</a>').join('\n'));
  const entry=rows.find(x=>x.sourceUrl===url.href);
  if(entry)return bodyHook?bodyHook(entry):new Response(shell(entry));
  throw Error('Unexpected request '+url.href);
 };
 const run=(mode='apply')=>createOfficialVersions(config,{now:()=>observed,fetcher,pause:async()=>{}})({...ctx,mode});
 t.after(()=>rm(dir,{recursive:true,force:true}));
 return {dir,project,state,shared,target,calls,seed,config,run,readback:fn=>readbackHook=fn,sourceBody:fn=>bodyHook=fn};
}

test('official PTU publication is independent of Wiki/FAQ, preserves base history and reads exact formal entry before receipt',async t=>{
 const f=await fixture(t);const before=await readFile(join(f.project,'sources/releases/catalog.json'));
 const result=await f.run();assert.equal(result.status,'changed');assert.equal(result.online,true);
 assert.equal(result.metrics.pageReadback,'verified');assert.equal(result.publicationReceipt.category,'officialVersions');
 const shared=JSON.parse(await readFile(f.target,'utf8'));assert.equal(shared.schema,1);assert.equal(shared.entries.length,1);
 const entry=shared.entries[0];assert.equal(entry.id,'alpha-5-0-ptu-13248297');assert.equal(entry.state,'testing');
 assert.equal(entry.channel,'PTU');assert.equal(entry.checked_at,iso);assert.match(entry.sections[0].body,/中文逐段翻译尚待审校/);
 assert.equal(entry.sections[1].body_en,row().body);assert.deepEqual(await readFile(join(f.project,'sources/releases/catalog.json')),before);
 assert(f.calls.some(x=>x.endsWith('/api/changes/alpha-5-0-ptu-13248297')));
 assert(f.calls.every(x=>!x.includes('star-citizen.wiki')&&!x.includes('faq')));
 const [update]=publicUpdateEntries({key:'officialVersions',context:ctx,result},new Date(observed));
 assert.equal(update.category,'officialVersions');assert.match(update.changes[0],/13248297/);
 assert.match(update.changes_en[0],/not LIVE/);assert.equal(update.sources[0].url,row().sourceUrl);
});

test('saved verified body is reused with original check time and digest, then repeated run is unchanged',async t=>{
 const f=await fixture(t);const saved={...row(),checkedAt:new Date(observed-30*60000).toISOString()};
 await writeFile(join(f.state,'official-version-candidate.json'),JSON.stringify({entries:[saved]}));
 const result=await f.run();assert.equal(result.status,'changed');
 assert.equal(f.calls.filter(x=>x===saved.sourceUrl).length,0);
 const entry=JSON.parse(await readFile(f.target,'utf8')).entries[0];assert.equal(entry.checked_at,saved.checkedAt);assert.equal(entry.body_sha256,saved.bodySha256);
 f.calls.length=0;const repeated=await f.run();assert.equal(repeated.status,'unchanged');assert.equal(repeated.publicationReceipt,undefined);
 assert(f.calls.every(x=>x.startsWith('http://127.0.0.1:8080/')));
});

test('previously verified older PTU candidates remain publishable history even outside current top-three links',async t=>{
 const f=await fixture(t);const saved={...row('13228337'),checkedAt:'2026-11-21T01:00:00Z',modifiedAt:'2026-11-20T22:34:57Z',publishedAt:'2026-11-19T18:21:51Z'};
 await writeFile(join(f.state,'official-version-candidate.json'),JSON.stringify({entries:[saved]}));
 const result=await f.run();assert.equal(result.status,'changed');
 const entries=JSON.parse(await readFile(f.target,'utf8')).entries;assert.equal(entries.length,2);
 assert.equal(entries.find(x=>x.build==='13228337').checked_at,saved.checkedAt);
 assert(!f.calls.includes(saved.sourceUrl));
});

test('only three precise patch-note bodies are checked and feedback threads do not displace them',async t=>{
 const feedback={...row('11111111'),title:'[5.0 PTU Feedback] Ship TTK Balancing Update',
  sourceUrl:origin+'/spectrum/community/SC/forum/4/thread/5-0-ptu-feedback/9245994'};
 const rows=[feedback,row(),row('13238477'),row('13228337'),row('13215521')];const f=await fixture(t,rows);
 const result=await f.run();assert.equal(result.status,'changed');assert.equal(result.metrics.checked,3);
 assert.equal(f.calls.filter(x=>x.includes('/forum/190048/')).length,3);
 assert(!f.calls.includes(feedback.sourceUrl));assert(!f.calls.includes(rows.at(-1).sourceUrl));
});

test('LIVE stays independently pending while verified PTU can publish its own receipt',async t=>{
 const f=await fixture(t,[row('13248297','LIVE'),row('13238477')]);
 const result=await f.run();assert.equal(result.status,'pending');assert.equal(result.online,true);assert.match(result.pending.join(''),/LIVE/);
 const entries=JSON.parse(await readFile(f.target,'utf8')).entries;assert.equal(entries.length,1);assert.equal(entries[0].channel,'PTU');
 assert.equal(publicUpdateEntries({key:'officialVersions',context:ctx,result},new Date(observed)).length,1);
});

test('preview and unverified bodies do not publish or produce public receipts',async t=>{
 const f=await fixture(t);const result=await f.run('preview');assert.equal(result.status,'changed');assert.equal(result.online,false);
 await assert.rejects(readFile(f.target),{code:'ENOENT'});assert.deepEqual(publicUpdateEntries({key:'officialVersions',context:{...ctx,mode:'preview'},result},new Date(observed)),[]);
 const g=await fixture(t,[{...row(),author:'CommunityMember'}]);assert.equal((await g.run()).status,'pending');await assert.rejects(readFile(g.target),{code:'ENOENT'});
 const h=await fixture(t,[{...row(),title:'[Wave 3] Star Citizen Alpha 5.0 PTU Feedback 13248297'}]);assert.equal((await h.run()).status,'pending');await assert.rejects(readFile(h.target),{code:'ENOENT'});
});

test('robots denial and shared backoff make no disallowed body requests',async t=>{
 const f=await fixture(t);await writeFile(join(f.state,'rsi-source-state.json'),JSON.stringify({robots:'User-agent: *\nDisallow: /',robotsAt:iso}));
 assert.equal((await f.run()).status,'failed');assert.equal(f.calls.length,0);await assert.rejects(readFile(f.target),{code:'ENOENT'});
 const g=await fixture(t);await writeFile(join(g.state,'rsi-source-state.json'),JSON.stringify({retryAt:new Date(observed+hour).toISOString()}));
 assert.equal((await g.run()).status,'backoff');assert.equal(g.calls.length,0);
});
const hour=3600000;
test('429 or human verification stops the source and preserves history for later retry',async t=>{
 for(const response of [()=>new Response('limited',{status:429,headers:{'Retry-After':'90000'}}),
  ()=>new Response('<title>Just a moment</title>')]){
  const f=await fixture(t,[row(),row('13238477')]);f.sourceBody(response);
  const old=JSON.stringify({schema:1,entries:[],manual_note:'保留人工备注'});await writeFile(f.target,old);
  const result=await f.run();assert.equal(result.status,'backoff');assert.equal(await readFile(f.target,'utf8'),old);
  assert.equal(f.calls.filter(x=>x.includes('/forum/')).length,1);
  const gate=JSON.parse(await readFile(join(f.state,'rsi-source-state.json'),'utf8'));assert(Date.parse(gate.retryAt)>=observed+24*hour);
  f.calls.length=0;assert.equal((await f.run()).status,'backoff');assert.equal(f.calls.length,0);
 }
});

test('readback failure restores exact previous bytes from hash backup and produces no receipt',async t=>{
 const f=await fixture(t),old=JSON.stringify({schema:1,entries:[],manual_note:'保留人工备注'});await writeFile(f.target,old);
 f.readback(()=>Response.json({...officialPtuEntry(row(),observed),channel:'LIVE'}));
 const result=await f.run();assert.equal(result.status,'restored');assert.equal(await readFile(f.target,'utf8'),old);assert.equal(result.publicationReceipt,undefined);
 assert.equal(await readFile(join(f.state,'official-version-backups',hash(old)+'.json'),'utf8'),old);
});

test('readback conflict leaves later manual bytes and pending journal intact instead of overwriting',async t=>{
 const f=await fixture(t),manual=JSON.stringify({schema:1,entries:[],manual_note:'发布后人工更改'});
 f.readback(async()=>{await writeFile(f.target,manual);return new Response(null,{status:500});});
 const result=await f.run();assert.equal(result.status,'failed');assert.match(result.summary,/后续修改/);assert.equal(await readFile(f.target,'utf8'),manual);
 assert(JSON.parse(await readFile(join(f.state,'official-versions-state.json'),'utf8')).pending);
});

test('interrupted write is settled by readback without another source request',async t=>{
 const f=await fixture(t),entry=officialPtuEntry(row(),observed),contents=JSON.stringify({schema:1,entries:[entry]});await writeFile(f.target,contents);
 await writeFile(join(f.state,'official-versions-state.json'),JSON.stringify({pending:{file:f.target,before:null,after:hash(contents),expected:[entry],
  changes:[{entry:'Star Citizen Alpha 5.0 PTU 13248297',field:'官方PTU版本',before:null,after:{id:entry.id,build:entry.build,channel:'PTU',state:'testing'},source:entry.source_url}],metrics:{},waiting:[]}}));
 const result=await f.run();assert.equal(result.status,'changed');assert.equal(result.publicationReceipt.status,'changed');
 assert(f.calls.every(x=>x.startsWith('http://127.0.0.1:8080/')));
});

test('existing manual release IDs are preserved and wrong source or environment never shadows them',async t=>{
 const f=await fixture(t);const old={...officialPtuEntry(row(),observed),title:'人工修订标题',sections:[{title:'人工段落',body:'不要改写'}]};
 await writeFile(f.target,JSON.stringify({schema:1,entries:[old],manual_note:'keep'}));const before=await readFile(f.target);
 assert.equal((await f.run()).status,'unchanged');assert.deepEqual(await readFile(f.target),before);
 const g=await fixture(t);const conflicting={...old,source_url:origin+'/spectrum/community/SC/forum/190048/thread/different-patch-notes/999'};
 await writeFile(g.target,JSON.stringify({schema:1,entries:[conflicting]}));const prior=await readFile(g.target);
 assert.equal((await g.run()).status,'pending');assert.deepEqual(await readFile(g.target),prior);
});

test('manual seed PTU notes with another post URL and no generated digest are retained and repeated checks stay unchanged',async t=>{
 const f=await fixture(t,[row('13215521')]),candidate=officialPtuEntry(row('13215521'),observed);
 const manual={id:'alpha-5-0-ptu-13215521',version:'5.0',channel:'PTU',build:'13215521',state:'testing',
  title:'人工审校的 5.0 PTU 日志',source_url:candidate.source_url.replace('/9250020','/9240527'),
  sections:[{title:'人工摘要',body:'保留此前已审校中文段落。'}]};
 const original=JSON.stringify({...f.seed,entries:[...f.seed.entries,manual]});await writeFile(join(f.project,'sources/releases/catalog.json'),original);
 f.readback(url=>{assert(url.pathname.endsWith('/'+manual.id));return Response.json(manual);});
 for(let attempt=0;attempt<2;attempt++){
  const result=await f.run();assert.equal(result.status,'unchanged');assert.deepEqual(result.pending,[]);assert.equal(result.online,true);
  assert.deepEqual(result.checked,[manual.id]);assert.equal(result.retainedManual[0].source_url,manual.source_url);
  assert.equal(result.metrics.retainedManualVerified,true);assert.equal(result.publicationReceipt,undefined);
  assert.match(result.verification[0].detail,/未用新抓取原文覆盖/);
  assert.equal(await readFile(join(f.project,'sources/releases/catalog.json'),'utf8'),original);
  await assert.rejects(readFile(f.target),{code:'ENOENT'});
 }
});

test('new PTU publication can coexist with retained manual seed history without perpetual pending',async t=>{
 const f=await fixture(t),oldRow=row('13201184'),generated=officialPtuEntry(oldRow,observed);
 const manual={id:generated.id,version:'5.0',channel:'PTU',build:'13201184',state:'testing',
  title:'人工版本原文',source_url:generated.source_url.replace('/9250020','/9237938'),sections:[{title:'审校段落',body:'保留'}]};
 await writeFile(join(f.project,'sources/releases/catalog.json'),JSON.stringify({...f.seed,entries:[...f.seed.entries,manual]}));
 await writeFile(join(f.state,'official-version-candidate.json'),JSON.stringify({entries:[oldRow]}));
 f.readback(async url=>{if(url.pathname.endsWith('/'+manual.id))return Response.json(manual);
  const live=JSON.parse(await readFile(f.target,'utf8'));return Response.json(live.entries.find(x=>url.pathname.endsWith('/'+x.id)));});
 const result=await f.run();assert.equal(result.status,'changed');assert.deepEqual(result.pending,[]);
 assert.equal(result.retainedManual[0].id,manual.id);assert.deepEqual(result.metrics.retainedManual,[manual.id]);
 assert.equal(JSON.parse(await readFile(f.target,'utf8')).entries.length,1);
 assert.equal((await f.run()).status,'unchanged');
});

test('manual seed channel/version conflicts and runtime managed digest conflicts remain pending',async t=>{
 for(const override of [{channel:'LIVE'},{version:'4.10.3'},{build:'13238477'},{source_url:row().sourceUrl.replace('patch-notes','other-patch-notes')}]){
  const f=await fixture(t),generated=officialPtuEntry(row(),observed),manual={...generated,managed_by:undefined,body_sha256:undefined,...override};
  await writeFile(join(f.project,'sources/releases/catalog.json'),JSON.stringify({...f.seed,entries:[...f.seed.entries,manual]}));
  const result=await f.run();assert.equal(result.status,'pending');assert.match(result.pending.join(''),/冲突/);await assert.rejects(readFile(f.target),{code:'ENOENT'});
 }
 const f=await fixture(t),managed={...officialPtuEntry(row(),observed),body_sha256:'0'.repeat(64)};
 const before=JSON.stringify({schema:1,entries:[managed]});await writeFile(f.target,before);
 const result=await f.run();assert.equal(result.status,'pending');assert.match(result.pending.join(''),/运行时/);assert.equal(await readFile(f.target,'utf8'),before);
});

test('candidate hashes, exact channel, official author and timestamps must all be valid',()=>{
 const valid=row();assert(verifiedOfficialVersion(valid,observed));
 for(const override of [{bodySha256:'0'.repeat(64)},{author:'player'},{channel:'LIVE'},{sourceUrl:valid.sourceUrl+'?token=secret'},
  {sourceUrl:valid.sourceUrl.replace('robertsspaceindustries.com','evil.invalid')},{checkedAt:new Date(observed+1).toISOString()},
  {modifiedAt:'2020-01-01T00:00:00Z'},{body:valid.body+' VERSION 5.0.0-LIVE.12345678'}])assert.equal(verifiedOfficialVersion({...valid,...override},observed),null);
});

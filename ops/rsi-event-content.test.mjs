import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {test} from 'node:test';
import {createOfficialEventContent,faqStockNotes,spectrumArticle,devTrackerThreads,alexandriaLocation,marauderFields,marauderSummary} from './rsi-event-content.mjs';
const source='https://robertsspaceindustries.com/spectrum/community/SC/forum/1/thread/iae-2956-faq-choose-your-adventure/575984';
const thread='https://robertsspaceindustries.com/spectrum/community/SC/forum/190048/thread/star-citizen-alpha-5-0-ptu-patch-notes/9240527';
const checked='2026-11-17T23:45:00.000Z';
const marauder='https://robertsspaceindustries.com/en/comm-link/transmission/21345-Drake-Marauder';
const content='https://robertsspaceindustries.com/alexandria/html/public/marauder';
const properties={role:'medium fighter',cta:'FLY NOW',name:'Marauder',techSpec:Object.entries({LENGTH:'20.5m',WIDTH:'18.5m',HEIGHT:'6.1m',GUNS:'7x S3 (Swappable)',MISSILES:'2x S2 Rack w/ 2x S1 Missiles',SHIELDS:'2x S1'}).map(([label,value])=>({label,value}))};
const attribute=value=>JSON.stringify(value).replace(/"/g,'&quot;');
const salesHtml='<g-test :properties="'+attribute(properties)+'"></g-test>';
const body=`Will there be quantity stock-limited ships?
Yes! Each stock-limited ship is limited to one per account and will be available in six waves.
Wave 1 - 16:00 UTC
Wave 2 - 20:00 UTC
Wave 3 - 00:00 UTC
Wave 4 - 04:00 UTC (the following day)
Wave 5 - 08:00 UTC (the following day)
Wave 6 - 12:00 UTC (the following day)
Starting on November 14 (IAE Day 2): Origin 890 Jump
Starting on November 17 (IAE Day 5): Drake Kraken, Drake Kraken Privateer
Starting on November 18 (IAE Day 6): Consolidated Outland Pioneer
Starting on November 20 (IAE Day 8): Aegis Idris-P, Aegis Javelin
Is there anything else that's new this IAE?`;
const models=['890 Jump','Kraken','Kraken Privateer','Pioneer','Idris-P','Javelin'].map((name,i)=>({id:String(i+1),name,msrp:10000}));
const html=(url,content=body,name='IAE 2956 FAQ',author='BigTO-CIG')=>'<script type="application/ld+json">'+JSON.stringify({
 '@type':'DiscussionForumPosting',url,name,articleBody:content,author:{identifier:author},datePublished:'2026-11-10T21:00:00Z',dateModified:'2026-11-16T12:00:00Z'})+'</script>';
test('FAQ parser verifies all scheduled models and explicit UTC rollover, never uses title-only or non-CIG evidence',()=>{
 const article=spectrumArticle(html(source),source,Date.parse(checked));
 const value=faqStockNotes(article,{ships:models},checked);
 assert.equal(Object.keys(value.ships).length,6);
 assert.deepEqual(value.ships['2'].sale_events.map(row=>row.starts_at),[
  '2026-11-17T16:00:00.000Z','2026-11-17T20:00:00.000Z','2026-11-18T00:00:00.000Z',
  '2026-11-18T04:00:00.000Z','2026-11-18T08:00:00.000Z','2026-11-18T12:00:00.000Z']);
 assert.throws(()=>spectrumArticle(html(source,body,'IAE 2956 FAQ','Fan'),source,Date.parse(checked)),/唯一/);
 assert.throws(()=>faqStockNotes({...article,body:body.replace('Wave 6 - 12:00 UTC','')},{ships:models},checked),/波次/);
 assert.throws(()=>faqStockNotes(article,{ships:models.slice(0,5)},checked),/型号/);
 assert.equal(devTrackerThreads('<a href="'+thread+'">Star Citizen Alpha 5.0 PTU Patch Notes</a>').length,1);
 assert.equal(alexandriaLocation('<main data-platform-client-props="'+attribute({routerParams:{props:{content:{htmlUrl:content}}}})+'"></main>'),content);
 assert.equal(marauderFields(salesHtml).technical.GUNS,'7x S3 (Swappable)');
 assert.match(marauderSummary(marauderFields(salesHtml)).zh,/7 个可更换的 S3/);
 assert.throws(()=>marauderFields(salesHtml.replace('SHIELDS','UNKNOWN')),/技术标签/);
});
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'dsa-events-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const projectRoot=join(root,'project'),stateDirectory=join(root,'state'),published=join(root,'published');
 await Promise.all([mkdir(join(projectRoot,'sources'),{recursive:true}),mkdir(stateDirectory),mkdir(published)]);
 const notes={ships:{329:{name:'Marauder',source_url:'https://robertsspaceindustries.com/en/comm-link/transmission/21345-Drake-Marauder',
  checked_at:'2026-11-17T23:00:00Z',description_zh:'保留人工中文说明',description_en:'Preserve authored description',sale_events:[]}}};
 await writeFile(join(projectRoot,'sources/official-ship-notes.json'),JSON.stringify(notes));
 await writeFile(join(projectRoot,'sources/official-ships-observations.json'),JSON.stringify({ships:[...models,{id:'329',name:'Marauder',msrp:15000}]}));
 const file=join(published,'official-ship-notes.json'),calls=[],scenario={match:true,refuse:false};
 const config={projectRoot,stateDirectory,publicOrigin:'http://127.0.0.1:8080',officialEvents:{enabled:true,publishSnapshot:file}};
 const fetcher=async(url,init)=>{const u=new URL(url);calls.push(u.pathname);
  if(u.pathname==='/robots.txt')return new Response('User-agent: *\nAllow: /');
  if(u.pathname===new URL(source).pathname)return scenario.refuse?new Response('refused',{status:403}):new Response(html(source));
  if(u.pathname==='/en/community/devtracker')return new Response('<a href="'+thread+'">Star Citizen Alpha 5.0 PTU Patch Notes</a>');
  if(u.pathname===new URL(thread).pathname)return new Response(html(thread,'Star Citizen Alpha 5.0 has been released to the PTU channel. Build 5.0.0-PTU.13215521. '+'.'.repeat(100),'Star Citizen Alpha 5.0 PTU Patch Notes'));
  if(u.pathname===new URL(marauder).pathname)return new Response('<main data-platform-client-props="'+attribute({routerParams:{props:{content:{htmlUrl:content}}}})+'"></main>');
  if(u.pathname===new URL(content).pathname)return new Response(salesHtml);
  if(u.pathname==='/api/changes')return Response.json({data:[{id:'alpha-5-0-ptu-13215521',channel:'PTU',build:'13215521',state:'testing',source_url:thread}]});
  if(u.pathname==='/api/ccu/catalog'){
   const current=JSON.parse(await readFile(file,'utf8'));
   return Response.json({ships:Object.entries(current.ships).map(([id,note])=>({id,name:note.name,official_content:{...note,
    checked_at:scenario.match?note.checked_at:'old',sale_events:note.sale_events?.map(row=>({title:row.title,title_en:row.title_en,note:row.note,note_en:row.note_en,
     starts_at:row.starts_at,source_url:row.source_url,checked_at:row.checked_at,model_ids:row.model_ids}))}}))});
  }
  throw Error('Unexpected fixture URL');
 };
 return {root,config,file,notes,calls,scenario,run:createOfficialEventContent(config,{fetcher,now:()=>Date.parse(checked),pause:async()=>{}})};
}
test('publishes structured FAQ schedule with full readback, preserves authored ship notes, and captures PTU build without LIVE promotion',async t=>{
 const f=await fixture(t);const preview=await f.run({mode:'preview'});assert.equal(preview.online,false);assert.equal(preview.metrics.models,6);
 await assert.rejects(readFile(f.file),{code:'ENOENT'});
 const applied=await f.run({mode:'apply'});assert.equal(applied.status,'changed');assert.equal(applied.online,true);
 const saved=JSON.parse(await readFile(f.file,'utf8'));assert.equal(saved.ships['329'].description_zh,'保留人工中文说明');
 assert.equal(Object.keys(saved.ships).length,7);
 const versions=JSON.parse(await readFile(join(f.config.stateDirectory,'official-version-candidate.json'),'utf8'));
 assert.equal(versions.entries[0].channel,'PTU');assert.equal(versions.entries[0].applied,true);
 assert.equal(versions.entries[0].page_record_id,'alpha-5-0-ptu-13215521');
 assert.equal((await f.run({mode:'apply'})).status,'unchanged');
 assert.equal(f.calls.filter(row=>row===new URL(source).pathname).length,1);
 const registry=JSON.parse(await readFile(join(f.config.stateDirectory,'official-source-registry.json'),'utf8'));
 const monitored=registry.sources.find(row=>row.source_url===marauder);
 assert.equal(monitored.content_url,content);assert.equal(monitored.status,'verified');
 assert.equal(monitored.facts.medium_fighter,true);assert.match(monitored.field_sha256,/^[a-f0-9]{64}$/);
 monitored.field_sha256='0'.repeat(64);
 await writeFile(join(f.config.stateDirectory,'official-source-registry.json'),JSON.stringify(registry));
 const changed=await f.run({mode:'apply'});
 assert.equal(changed.status,'changed');assert.equal(changed.online,true);
 const updated=JSON.parse(await readFile(f.file,'utf8')).ships['329'];
 assert(updated.description_zh.startsWith('保留人工中文说明\n\n'));assert.match(updated.description_zh,/7 个可更换的 S3/);
 assert(updated.description_en.startsWith('Preserve authored description\n\n'));assert.match(updated.description_en,/7 swappable S3/);
 if(process.platform!=='win32')assert.equal((await stat(f.file)).mode&0o777,0o644);
 assert.equal((await f.run({mode:'apply'})).status,'unchanged');
 assert.equal(JSON.parse(await readFile(f.file,'utf8')).ships['329'].description_zh,updated.description_zh,'repeat updates must not duplicate generated paragraphs');
 const contentCache=join(f.config.stateDirectory,'official-event-cache',createHash('sha256').update(content).digest('hex')+'.json');
 await writeFile(contentCache,JSON.stringify({url:content,checkedAt:checked,html:salesHtml.replace('7x S3 (Swappable)','8x S3 (Swappable)')}));
 const numericUpdate=await f.run({mode:'apply'});assert.equal(numericUpdate.status,'changed');assert.equal(numericUpdate.online,true);
 const latest=JSON.parse(await readFile(f.file,'utf8')).ships['329'];assert.match(latest.description_zh,/8 个可更换的 S3/);assert.doesNotMatch(latest.description_zh,/7 个可更换的 S3/);
 await writeFile(contentCache,JSON.stringify({url:content,checkedAt:checked,html:salesHtml.replace('7x S3 (Swappable)','UNCONFIRMED')}));
 const unsupported=await f.run({mode:'apply'});assert(unsupported.pending.some(row=>row.includes('自动说明格式待核')));
 assert.equal(JSON.parse(await readFile(f.file,'utf8')).ships['329'].description_zh,latest.description_zh,'unsupported new shapes retain the verified page');
});
test('failed schedule readback restores previous bytes and a refusal stops every subsequent source request',async t=>{
 const f=await fixture(t);await writeFile(f.file,JSON.stringify(f.notes));f.scenario.match=false;
 const result=await f.run({mode:'apply'});assert.equal(result.status,'restored');assert.equal(result.online,false);
 assert.deepEqual(JSON.parse(await readFile(f.file,'utf8')),f.notes);
 const q=await fixture(t);q.scenario.refuse=true;assert.equal((await q.run({mode:'apply'})).status,'deferred');
 const count=q.calls.length;assert.equal((await q.run({mode:'apply'})).status,'backoff');assert.equal(q.calls.length,count);
 assert.equal(q.calls.includes('/en/community/devtracker'),false);
});

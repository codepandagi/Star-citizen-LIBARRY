import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {createServer} from './server.mjs';
const raw=JSON.parse(fs.readFileSync('sources/official-ships-observations.json','utf8'));
const seedNotes=JSON.parse(fs.readFileSync('sources/official-ship-notes.json','utf8'));

function runtimeNotesFixture(context){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'dsa-official-runtime-notes-'));
 const previous=process.env.DSA_WIKI_STATE_DIR;
 process.env.DSA_WIKI_STATE_DIR=directory;
 context.after(()=>{
  if(previous===undefined)delete process.env.DSA_WIKI_STATE_DIR;else process.env.DSA_WIKI_STATE_DIR=previous;
  fs.rmSync(directory,{recursive:true,force:true});
 });
 const target=path.join(directory,'official-ship-notes.json');
 let serial=0;
 const publish=data=>{
  const temp=path.join(directory,'notes-'+(++serial)+'.pending');
  fs.writeFileSync(temp,typeof data==='string'?data:JSON.stringify(data));
  if(fs.existsSync(target)){
   const previous=fs.statSync(target);
   fs.utimesSync(temp,previous.atime,previous.mtime);
  }
  fs.renameSync(temp,target);
 };
 return {directory,publish};
}

async function temporaryServer(){
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 return {server,get:async route=>{const response=await fetch(base+route);assert.equal(response.status,200,route);return response.json();}};
}

test('atomic runtime FAQ waves invalidate a warm planning catalog and reach listings and detail without restarting',async context=>{
 const fixture=runtimeNotesFixture(context);
 const {server,get}=await temporaryServer();
 try{
  const before=await get('/api/ccu/catalog?scope=ships');
  const oldKraken=before.ships.find(ship=>String(ship.id)==='170');
  const manualMarauder=before.ships.find(ship=>String(ship.id)==='329');
  assert.equal(oldKraken.official_content.sale_events.length,6);
  assert.equal(manualMarauder.official_content.description_zh,seedNotes.ships['329'].description_zh);
  const checked_at=new Date(Date.now()-5000).toISOString();
  const makeNote=starts_at=>({ships:{'170':{
   name:'Kraken',source_url:seedNotes.ships['170'].source_url,checked_at,
   sale_events:[{title:'已核验补货波次',title_en:'Verified restock wave',starts_at,checked_at,
    source_url:seedNotes.ships['170'].source_url,model_ids:['170','175'],
    note:'只表示公告时刻，不表示当前有库存。',note_en:'A scheduled time does not establish current stock.'}],
  }}});
  const first='2026-11-19T00:00:00+08:00';
  fixture.publish(makeNote(first));
  const firstCatalog=await get('/api/ccu/catalog?scope=ships');
  const firstKraken=firstCatalog.ships.find(ship=>String(ship.id)==='170');
  assert.equal(firstKraken.official_content.sale_events.length,1);
  assert.equal(firstKraken.official_content.sale_events[0].starts_at,first);
  assert.equal(firstKraken.official_content.sale_events[0].checked_at,checked_at);
  assert.equal(firstKraken.official_content.checked_at,checked_at);
  assert.equal(firstKraken.sale_metadata.purchasable,false,'scheduled waves do not invent available stock');
  assert.equal(firstCatalog.ships.find(ship=>String(ship.id)==='329').official_content.description_zh,
   manualMarauder.official_content.description_zh,'unrelated manual descriptions remain');
  const second='2026-11-19T04:00:00+08:00';
  fixture.publish(makeNote(second));
  const secondCatalog=await get('/api/ccu/catalog?scope=ships');
  assert.equal(secondCatalog.ships.find(ship=>String(ship.id)==='170').official_content.sale_events[0].starts_at,second);
  const listing=(await get('/api/ships?q=Kraken')).data.find(ship=>String(ship.official_id)==='170');
  assert.equal(listing.official_content.sale_events[0].starts_at,second);
  const detail=await get('/api/entry/'+listing.permalink);
  assert.equal(detail.official_content.sale_events[0].checked_at,checked_at);
  assert.equal(detail.official_content.sale_events[0].starts_at,second);

  for(const invalid of ['{broken',makeNote('invalid-timestamp'),
   {ships:{'170':{...makeNote(first).ships['170'],source_url:'https://example.com/faq'}}},
   {ships:{'170':{...makeNote(first).ships['170'],name:'Kraken Replica'}}},
   {ships:{'170':{...makeNote(first).ships['170'],checked_at:'2099-01-01T00:00:00Z'}}}]){
   fixture.publish(invalid);
   const fallback=(await get('/api/ccu/catalog?scope=ships')).ships.find(ship=>String(ship.id)==='170');
   assert.deepEqual(fallback.official_content.sale_events,oldKraken.official_content.sale_events,
    'invalid runtime evidence falls back to reviewed seed waves');
  }
 }finally{await new Promise(resolve=>server.close(resolve));}
});

test('a runtime sale-only note for the same exact ship retains its reviewed manual bilingual descriptions',async context=>{
 const fixture=runtimeNotesFixture(context);
 const {server,get}=await temporaryServer();
 try{
  const before=(await get('/api/ccu/catalog?scope=ships')).ships.find(ship=>String(ship.id)==='329');
  const checked_at=new Date(Date.now()-5000).toISOString();
  const starts_at='2026-11-19T08:00:00+08:00';
  fixture.publish({ships:{'329':{name:'Marauder',source_url:seedNotes.ships['329'].source_url,checked_at,
   sale_events:[{title:'销售时段复核',title_en:'Sale window review',starts_at,checked_at,
    source_url:seedNotes.ships['329'].source_url,model_ids:['329']}],
  }}});
  const after=(await get('/api/ccu/catalog?scope=ships')).ships.find(ship=>String(ship.id)==='329');
  assert.equal(after.official_content.sale_events[0].starts_at,starts_at);
  assert.equal(after.official_content.sale_events[0].checked_at,checked_at);
  assert.equal(after.official_content.description_zh,before.official_content.description_zh);
  assert.equal(after.official_content.description_en,before.official_content.description_en);
  assert.equal(after.zh,before.zh,'a sale collector cannot remove the reviewed local ship name');
  fixture.publish({ships:{'329':{name:'Marauder',source_url:seedNotes.ships['329'].source_url,checked_at,
   description_en:before.official_content.description_en}}});
  const absent=(await get('/api/ccu/catalog?scope=ships')).ships.find(ship=>String(ship.id)==='329');
  // A fresh snapshot is merged with the reviewed seed, not the previous runtime file.
  assert.equal(absent.official_content.description_zh,before.official_content.description_zh);
  fixture.publish({ships:{'329':{name:'Marauder',source_url:seedNotes.ships['329'].source_url,checked_at,sale_events:[]}}});
  const cleared=(await get('/api/ccu/catalog?scope=ships')).ships.find(ship=>String(ship.id)==='329');
  assert.deepEqual(cleared.official_content.sale_events,[],'an explicit reviewed empty array can withdraw stale events');
  assert.equal(cleared.official_content.description_zh,before.official_content.description_zh);
  assert.equal(cleared.official_content.description_en,before.official_content.description_en);
  assert.equal(cleared.zh,before.zh);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
test('official discoveries reach listings, filters, detail, suggestions and all planning identities',async()=>{
 const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 const get=async route=>{const response=await fetch(base+route);assert.equal(response.status,200,route);return response.json();};
 try{
  const catalog=await get('/api/ccu/catalog?scope=ships');
  for(const ship of raw.ships.filter(row=>row.msrp>0)){
   const actual=catalog.ships.find(row=>String(row.id)===String(ship.id));
   assert(actual,ship.name);assert.equal(actual.msrp,ship.msrp/100,ship.name);
   assert.equal(actual.msrp_checked_at,raw.checked_at,ship.name);
   assert.equal(actual.sale_metadata.purchasable,ship.purchasable,ship.name);
  }
  for(const route of ['/api/ships?q=Marauder','/api/ships?q=Marauder&status=flight-ready','/api/ships?q=Marauder&manufacturer=Drake%20Interplanetary']){
   const list=await get(route);assert.equal(list.data.length,1);assert.equal(list.data[0].official_id,'329');
  }
  assert.equal((await get('/api/ships?q=Marauder&auec=1')).data.length,0);
  const detail=await get('/api/entry/marauder-rsi-329');assert.equal(detail.status,'flight-ready');assert.equal(detail.rsi_msrp,15000);assert(detail.official_content.description_en);assert.equal(detail.cargo,null);
  assert((await get('/api/search/suggest?q=Marauder')).suggestions.some(row=>row.url==='/entry/marauder-rsi-329'));
  const price=await get('/api/ccu/prices?from=1&to=329');assert.equal(price.standard_difference,130);assert.equal(price.to.sale_metadata.purchasable,true);assert.equal(price.current_upgrade_sale,'unknown');
  const kraken=(await get('/api/ships?q=Kraken')).data.filter(row=>['170','175'].includes(String(row.official_id)));
  assert.equal(kraken.length,2);for(const ship of kraken){assert.equal(ship.official_content.sale_events.length,6);const full=await get('/api/entry/'+ship.permalink);assert.equal(full.official_content.sale_events[0].starts_at,'2026-11-18T00:00:00+08:00');}
  const ptu=await get('/api/changes/alpha-5-0-ptu-13215521');assert.equal(ptu.channel,'PTU');assert.equal(ptu.build,'13215521');assert(ptu.sections.every(row=>row.body_en&&row.body));
  const announced=await get('/api/game-content?destination=ships&channel=ANNOUNCED');assert(!announced.data.some(row=>/Marauder/.test(JSON.stringify(row))));
 }finally{await new Promise(resolve=>server.close(resolve));}
});

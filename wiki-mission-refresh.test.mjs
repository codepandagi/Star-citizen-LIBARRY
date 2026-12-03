import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import {normalizeMissionResponse, refreshWikiMissions} from './wiki-mission-refresh.mjs';
import {taskRewardsApi} from './task-rewards-api.mjs';

test('task API preserves an exact-build blueprint identifier awaiting item verification',()=>{
 const db=new DatabaseSync(path.join(process.cwd(),'storage','library.sqlite'),{readOnly:true});
 try {
  const id='4c391efe-5591-404b-8da9-45a32c6e483a';
  const task=taskRewardsApi(db,new URL('http://localhost/api/tasks/'+id),process.cwd());
  assert.equal(task.version,'4.10.3-LIVE.13165946');
  assert.deepEqual(task.unresolved_blueprint_ids,['f784e808-1962-4751-9abb-a0d681e6a618']);
  assert(task.blueprints.some(row=>row.blueprint_id==='6ee1ad6f-2c93-48f8-ba75-f6ad83f4f5a4'));
 } finally {db.close();}
});

const build='4.10.2-LIVE.12881860';
const first='179813aa-4e7b-47a4-b499-a2817846eeb9';
const second='4deb9d7d-908e-47f6-a031-7c7045f981f7';
const reward='60a09784-0e4c-40f3-945e-daba453f81c8';
const buildDate='2026-11-12T01:00:00.000Z';
const payload=(id, version=build)=>({
  data:{uuid:id,title:'Test mission',version,released:true,description:'<EM4>Briefing</EM4>',
    reward_groups:[{group_index:0,items:[{uuid:reward,name:'Data drive',amount:1}]}]},
  meta:{resource:{uuid:id,version}}
});

test('mission details require exact UUID and version and preserve explicit reward grouping',()=>{
  assert.throws(()=>normalizeMissionResponse(payload(second),first,build,buildDate),/identity/);
  assert.throws(()=>normalizeMissionResponse(payload(first,'5.0.0-PTU.1'),first,build,buildDate),/build/);
  const detail=normalizeMissionResponse(payload(first),first,build,buildDate);
  assert.equal(detail.description,'Briefing');
  assert.equal(detail.reward_groups[0].items[0].uuid,reward);
  assert.equal(detail.reward_groups[0].items[0].amount,1);
  assert.equal(detail.extracted_status,'released');
});

test('daily mission batches retain the last complete snapshot when the later response is invalid',async t=>{
  const work=path.resolve('work');
  const root=await fs.mkdtemp(path.join(work,'dsa-wiki-missions-'));
  t.after(()=>{
    assert.equal(path.dirname(root),work);
    return fs.rm(root,{recursive:true,force:true});
  });
  await fs.mkdir(path.join(root,'sources/releases'),{recursive:true});
  await fs.mkdir(path.join(root,'storage'),{recursive:true});
  await fs.writeFile(path.join(root,'sources/releases/catalog.json'),JSON.stringify({current:'4.10.2',entries:[
    {version:'4.10.2',build,state:'released',source_url:'https://robertsspaceindustries.com/en/patch'}
  ]}));
  const db=new DatabaseSync(path.join(root,'storage/library.sqlite'));
  db.exec('CREATE TABLE reward_tasks(id TEXT PRIMARY KEY,payload TEXT NOT NULL)');
  for(const id of [first,second])db.prepare('INSERT INTO reward_tasks VALUES(?,?)').run(id,JSON.stringify({version:build,summary_only:true}));
  db.close();

  const now=()=>Date.parse(buildDate);
  const fetcher=async url=>{
    const parsed=new URL(url);
    assert.equal(parsed.searchParams.get('version'),build);
    return Response.json(payload(parsed.pathname.split('/').at(-1)));
  };
  const ready=await refreshWikiMissions({root,now,fetcher,ids:[first]});
  assert.equal(ready.accepted,1);
  const snapshot=path.join(root,'sources/wiki-missions',build+'.json');
  const previous=JSON.parse(await fs.readFile(snapshot,'utf8'));
  assert.equal((await refreshWikiMissions({root,now,fetcher:()=>assert.fail('Daily check should skip fetch')})).status,'not_due');
  const mismatch=async url=>url.includes(second)?Response.json(payload(second,'5.0.0-PTU.1')):fetcher(url);
  const invalid=await refreshWikiMissions({root,now,fetcher:mismatch,force:true,ids:[first,second]});
  assert.equal(invalid.status,'retry_pending');
  assert.equal(invalid.accepted,0);
  const retained=JSON.parse(await fs.readFile(snapshot,'utf8'));
  assert.deepEqual(retained.records,previous.records);
  assert.equal(retained.last_success_at,previous.last_success_at);
  await fs.writeFile(path.join(root,'OFFLINE'),'');
  assert.equal((await refreshWikiMissions({root,now,fetcher:()=>assert.fail('Offline should skip fetch')})).status,'offline');
});

import assert from 'node:assert/strict';
import {test} from 'node:test';
import {filterGameContentLifecycle, readGameContentLifecycle, validateGameContentLifecycle} from './game-content-lifecycle.mjs';

const ptu={
 channel:'PTU', build:'5.0-PTU.13119881', identity:'feature:sample-menu',
 source_url:'https://example.com/ptu', checked_at:'2026-11-06', verified:true
};
const live={
 channel:'LIVE', build:'5.0.0-LIVE.13121000', identity:ptu.identity,
 source_url:'https://example.com/live', checked_at:'2026-11-19T14:00:00Z', verified:true
};
const entry={key:'sample-menu',title:'样例菜单',title_en:'Sample menu',destinations:['items','versions']};

test('exact LIVE verification promotes the stable entry and keeps the old PTU build available',()=>{
 const observations=[live,ptu];
 const entries=validateGameContentLifecycle({entries:[{...entry,observations}]});
 const [released]=filterGameContentLifecycle(entries,{destination:'items',language:'en'});
 assert.equal(released.key,entry.key);
 assert.equal(released.channel,'LIVE');
 assert.equal(released.display_title,'Sample menu');
 assert.equal(released.display_label,'Released on LIVE');
 assert.equal(released.source_url,live.source_url);
 assert.equal(released.promoted,true);
 assert.deepEqual(released.observations,observations);
 assert.deepEqual(filterGameContentLifecycle(entries,{destination:'missions'}),[]);
 assert.deepEqual(filterGameContentLifecycle(entries,{channel:'PTU'}),[]);
 const [historic]=filterGameContentLifecycle(entries,{destination:'versions',build:ptu.build,channel:'PTU'});
 assert.equal(historic.display_title,'样例菜单');
 assert.equal(historic.display_label,'PTU 测试');
 assert.equal(historic.source_url,ptu.source_url);
 assert.equal(historic.promoted,false);
});

test('different identities, unverified evidence and earlier LIVE builds cannot promote a PTU entry',()=>{
 for (const row of [{...live,identity:'feature:other-menu'},{...live,verified:false},{...live,build:'4.10.3-LIVE.12900000'}]) {
  const observations=[ptu,row];
  const [visible]=filterGameContentLifecycle(validateGameContentLifecycle({entries:[{...entry,observations}]}));
  assert.equal(visible.channel,'PTU');
  assert.equal(visible.build,ptu.build);
  assert.deepEqual(visible.observations,observations);
  assert.equal(visible.promoted,false);
 }
});

test('declared exact identity controls visibility and directly verified LIVE can exist independently',()=>{
 const wrongTest={...ptu,identity:'feature:menu-with-different-id'};
 const explicit={...entry,identity:live.identity,observations:[wrongTest,live]};
 const [verified]=filterGameContentLifecycle(validateGameContentLifecycle({entries:[explicit]}));
 assert.equal(verified.channel,'LIVE');
 assert.equal(verified.promoted,false);
 assert.deepEqual(filterGameContentLifecycle([explicit],{build:wrongTest.build}),[]);
 assert.deepEqual(filterGameContentLifecycle([{...entry,observations:[{...live,verified:false}]}]),[]);
});

test('a historical build uses its own link and bilingual notes instead of the newest PTU summary',()=>{
 const entries=readGameContentLifecycle();
 const builds=(options)=>filterGameContentLifecycle(entries,{destination:'versions',...options})
  .filter(row=>['nyx-i-starchitect','nyx-i-contract-boards'].includes(row.key));
 const archived=builds({build:'5.0.0-PTU.13119881'});
 const current=builds({build:'5.0.0-PTU.13189690'});
 assert.equal(archived.length,2);
 assert.equal(current.length,2);
 assert(archived.every(row=>row.href==='/updates/alpha-5-0-ptu-13119881'));
 assert(current.every(row=>row.href==='/updates/alpha-5-0-ptu-13189690'));
 assert(archived.every(row=>row.note.includes('首轮测试')&&row.note_en.includes('The first test')));
 assert(current.every(row=>!row.note.includes('首轮测试')&&!row.note_en.includes('The first test')));
 assert.deepEqual(builds({}),current);
});

test('rejects duplicate entries and observation evidence with an invalid build, date or URL',()=>{
 const valid={...entry,observations:[ptu]};
 assert.throws(()=>validateGameContentLifecycle({entries:[valid,valid]}),/duplicate lifecycle entry/);
 for (const row of [{...ptu,build:live.build},{...ptu,checked_at:'2026-02-30'},{...ptu,source_url:'javascript:alert(1)'}]) {
  assert.throws(()=>validateGameContentLifecycle({entries:[{...entry,observations:[row]}]}),/Invalid lifecycle observation/);
 }
 assert.throws(()=>validateGameContentLifecycle({entries:[{...entry,observations:[{...ptu,href:'//example.com/updates/a'}]}]}),/Invalid lifecycle observation link/);
 assert.throws(()=>validateGameContentLifecycle({entries:[{...entry,observations:[{...ptu,note:'缺少英文'}]}]}),/Invalid bilingual lifecycle observation note/);
});

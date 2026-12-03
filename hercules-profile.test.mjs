import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {workshopApi} from './workshop-api.mjs';
import {equipmentApi} from './equipment-api.mjs';
import {fittingReport} from './public/fitting-report.js';

test('大力神按确切型号连接同版本性能与独立挂点，不回落C1配置',()=>{
 const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
 try {
  const seen=new Set();
  for(const slug of ['c2-hercules-67c4bce40f','m2-hercules-2346893714','a2-hercules-eb00a8314d']) {
   const {ship,slots}=workshopApi(db,new URL('http://local/api/workshop/ship/'+slug));
   assert(slots.length>15);
   assert(slots.every(s=>s.ship_slug===slug));
   assert(!seen.has(ship.raw.uuid));
   seen.add(ship.raw.uuid);
   const report=fittingReport(ship,slots);
   assert(report.signals.em.max>0);
   assert(report.signals.ir.value>0);
   const shieldHp=r=>r.metrics.find(m=>m.id==='shield').value;
   assert(shieldHp(report)>0);
   const radar=slots.find(s=>s.type==='Radar');
   assert.equal(radar.max_size,2);
   const candidates=equipmentApi(db,new URL('http://local/api/equipment/slot/'+radar.id));
   assert(candidates.total>0);
   assert(candidates.data.every(c=>c.size===2));
   const shields=slots.filter(s=>s.type==='Shield');
   assert(shields.length>1);
   assert.equal(new Set(shields.map(s=>s.id)).size,shields.length);
   const before=JSON.stringify({ship,slots});
   const off=fittingReport(ship,slots,{}, {[shields[0].id]:{enabled:false}});
   assert.equal(off.power.components.find(c=>c.id===shields[0].id).operational,false);
   if(slug.startsWith('a2-')) {
    const reserve=report.power.components.find(c=>c.type==='Shield'&&c.standby);
    assert(reserve);
    assert.equal(off.power.components.find(c=>c.id===reserve.id).operational,true);
    assert.equal(shieldHp(off),shieldHp(report));
   } else if (report.power.budget.unallocated>0) {
    const originalGroup=report.power.groups.find(g=>g.type==='Shield');
    const adjustedGroup=off.power.groups.find(g=>g.type==='Shield');
    assert(adjustedGroup.allocated<originalGroup.allocated);
    assert(shieldHp(off)<=shieldHp(report));
   } else {
    assert(shieldHp(off)<shieldHp(report));
   }
   assert.equal(JSON.stringify({ship,slots}),before);
  }
 } finally {db.close();}
});

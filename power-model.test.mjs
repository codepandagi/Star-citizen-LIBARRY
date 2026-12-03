import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {distributePower,planPower} from './public/power-model.js';
import {fittingReport} from './public/fitting-report.js';
import {workshopApi} from './workshop-api.mjs';

const item=(type,profile)=>({name:type,type,size:1,profile});
const network=(min,max)=>({usage:{power:{min,max}},states:[{name:'Online',deltas:[{type:'Consumption',resource:'Power',rate:max,minimum_fraction:max?min/max:0}]}]});
const slot=(id,type,profile)=>({id,type,path:'hardpoint_'+id,editable:true,min_size:1,max_size:1,current:item(type,profile)});
const ship={raw:{health:1000,armor:{health:200},power:{generation_segments:10},shield:{hp:100,regeneration:10},weaponry:{pilot_dps:80,pilot_sustained_dps:40,fixed_weapons:{weapons:[{name:'WeaponGun'}]}},quantum:{quantum_speed:100,quantum_spool_time:5}}};
const slots=[slot('plant','PowerPlant',{power_plant:{power_segment_generation:10},resource_network:network(0,0)}),slot('shield','Shield',{shield:{max_health:100,regen_rate:10},resource_network:network(1,3)}),slot('gun','WeaponGun',{vehicle_weapon:{damage:{burst:80,sustained_60s:40}},resource_network:network(0,2)}),slot('qd','QuantumDrive',{quantum_drive:{standard_jump:{drive_speed:100,cooldown_time:10,spool_up_time:5}},resource_network:network(2,2)}),slot('radar','Radar',{radar:{aim_assist:{distance_max_assignment:800}},resource_network:network(1,2)}),slot('armor','Armor',{armor:{health:200}})];
const metric=(r,id)=>r.metrics.find(m=>m.id===id);

test('默认使用额定组件值，功率以格数统计且纯计算不变更输入',()=>{const before=JSON.stringify({ship,slots});const r=planPower(ship,slots);assert.equal(r.budget.requested,9);assert.equal(r.budget.allocated,9);assert.equal(r.budget.available,1);assert.equal(r.budget.generation,10);assert.equal(metric(r,'dps').value,80);assert.equal(metric(r,'quantum_cooldown').value,10);assert.equal(JSON.stringify({ship,slots}),before);});
test('逐槽关闭有源设备改变可用指标，不降低船体和护甲实体耐久',()=>{const r=planPower(ship,slots,{},Object.fromEntries(slots.map(s=>[s.id,{enabled:false}])));assert.equal(metric(r,'dps').value,0);assert.equal(metric(r,'shield').value,0);assert.equal(metric(r,'quantum_speed').value,0);assert.equal(metric(r,'quantum_cooldown').value,null);assert.equal(metric(r,'health').value,1000);assert.equal(metric(r,'armor').value,200);});
test('部分功率不线性缩放伤害和量子速度，保留额定并标注不完整',()=>{const r=planPower(ship,slots,{}, {gun:{allocation:1},shield:{allocation:2}});assert.equal(metric(r,'dps').value,80);assert.equal(metric(r,'dps').complete,false);assert.equal(metric(r,'shield').value,100);assert.equal(metric(r,'shield').complete,false);assert.equal(r.components.find(c=>c.id==='gun').percent,50);});
test('启动用量不足有明确状态，保留手动超额请求供用户调整',()=>{
 const low=planPower(ship,slots,{}, {qd:{allocation:1}});
 assert.equal(metric(low,'quantum_speed').value,0);
 const underpowered={raw:{...ship.raw,power:{generation_segments:3}}};
 assert.equal(planPower(underpowered,slots).budget.deficit,1);
 const r=planPower(underpowered,slots,{}, {shield:{allocation:3},gun:{allocation:2},radar:{allocation:2}});
 assert.equal(r.budget.deficit,6);
 assert.equal(r.budget.allocated,3);
 assert.equal(r.budget.available,0);
 assert.equal(r.budget.unallocated,6);
 assert(r.warnings.some(w=>w.includes('超过发电量')));
 assert.equal(r.components.find(c=>c.id==='gun').requested,2);
 assert.equal(r.components.find(c=>c.id==='gun').allocation,0);
 assert.equal(metric(r,'dps').value,0);
});
test('更换品质修正后的组件直接计入容量，非法替换不计入',()=>{const upgraded=item('Shield',{shield:{max_health:150,regen_rate:15},resource_network:network(1,3)});const r=planPower(ship,slots,{shield:upgraded});assert.equal(metric(r,'shield').value,150);assert.equal(metric(r,'regen').value,15);const invalid=planPower(ship,slots,{shield:{...upgraded,size:5}});assert.equal(metric(invalid,'shield').value,100);assert(invalid.warnings.some(w=>w.includes('约束')));});
test('原装预览遵循资源池上限，保留未映射系统，已保存的超额设置继续提示',()=>{
 const special={raw:{...ship.raw,power:{generation_segments:10,used_segments_grouped:{Radar:2,LifeSupportGenerator:1}},power_pools:{WeaponGun:{size:1}}}};
 const r=planPower(special,slots);
 assert.equal(metric(r,'radar_range').value,null);
 assert.equal(metric(r,'aim_assist_range').value,800);
 assert.equal(r.budget.requested,9);
 assert.equal(r.budget.complete,false);
 assert.equal(r.groups.find(g=>g.type==='LifeSupportGenerator').fixed,1);
 assert(!r.warnings.some(w=>w.includes('资源池')));
 const over=fittingReport(special,slots,{}, {gun:{allocation:2}});
 assert.equal(over.power.budget.requested,10);
 assert.equal(over.power.budget.allocated,9);
 assert.equal(over.power.budget.available,1);
 assert.equal(over.power.budget.unallocated,1);
 assert.equal(over.power.groups.find(g=>g.type==='WeaponGun').allocated,1);
 assert.equal(over.status,'需降级');
 assert(over.constraints.some(c=>c.label.includes('资源池超限')));
});

test('显式清空可调功率即断电，最低功率为零或未收录的有源组件也适用',()=>{
 const radar=slots.find(s=>s.id==='radar');
 const unknownMinimum={...radar,current:{...radar.current,profile:{...radar.current.profile,resource_network:{usage:{power:{max:2}}}}}};
 const equipment=slots.map(s=>s.id==='radar'?unknownMinimum:s);
 const initial=planPower(ship,equipment);
 assert.equal(initial.components.find(c=>c.id==='radar').min,null);
 assert.equal(initial.components.find(c=>c.id==='gun').min,0);
 assert.equal(metric(initial,'dps').value,80);
 assert.equal(metric(initial,'aim_assist_range').value,800);
 const r=planPower(ship,equipment,{}, {gun:{allocation:0},radar:{allocation:0},shield:{allocation:0}});
 for(const id of ['gun','radar','shield']){
  const c=r.components.find(c=>c.id===id);
  assert.equal(c.enabled,true);
  assert.equal(c.allocation,0);
  assert.equal(c.operational,false);
  assert.equal(c.partial,false);
 }
 assert.equal(metric(r,'dps').value,0);
 assert.equal(metric(r,'aim_assist_range').value,0);
 assert.equal(metric(r,'shield').value,0);
 assert.equal(metric(r,'armor').value,200);
});

test('未知发电量保留额定参考和明确的清空状态，源预留不能超发电量',()=>{
 const unknown={raw:{...ship.raw,power:{}}};
 const noSupply=planPower(unknown,slots,{}, {shield:{allocation:0}});
 assert.equal(noSupply.budget.allocated,null);
 assert.equal(noSupply.groups.find(g=>g.type==='Radar').allocated,null);
 assert.equal(noSupply.groups.find(g=>g.type==='Shield').allocated,0);
 assert.equal(metric(noSupply,'shield').value,0);
 assert.equal(metric(noSupply,'dps').value,80);
 assert.equal(metric(noSupply,'dps').complete,false);
 const oversubscribed={raw:{...ship.raw,power:{generation_segments:1,used_segments_grouped:{LifeSupportGenerator:3}}}};
 const r=planPower(oversubscribed,slots);
 const group=r.groups.find(g=>g.type==='LifeSupportGenerator');
 assert.equal(group.fixed,3);
 assert.equal(group.sourceControl,'source:LifeSupportGenerator');
 assert.equal(group.reserved,0);
 assert.equal(group.allocated,1);
 assert.equal(r.budget.allocated,1);
 assert.equal(r.budget.available,0);
});

test('组格先分配同组启动用量，组件开关和其他分组保持原选择',()=>{
 const controls=[{id:'first',enabled:true,min:1,max:3},{id:'off',enabled:false,min:1,max:3},{id:'last',enabled:true,min:1,max:3}];
 assert.deepEqual([...distributePower(controls,2)],[['first',1],['last',1]]);
 assert.deepEqual([...distributePower(controls,3)],[['first',2],['last',1]]);
 assert.deepEqual([...distributePower(controls,0)],[['first',0],['last',0]]);
 const target=planPower(ship,slots,{}, {shield:{allocation:1},radar:{enabled:false}});
 assert.equal(target.groups.find(g=>g.type==='Radar').limit,0);
 assert.equal(target.groups.find(g=>g.type==='WeaponGun').requested,2);
});

test('护盾池限制同时运行的组件数，停用后由下一个槽位补位',()=>{
 const special={raw:{power:{generation_segments:20},shield:{hp:200},power_pools:{Shield:{size:2}}}};
 const shields=['shield1','shield2','shield3'].map(id=>slot(id,'Shield',{shield:{max_health:100},resource_network:network(4,5)}));
 const initial=fittingReport(special,shields);
 const group=initial.power.groups.find(g=>g.type==='Shield');
 assert.equal(group.poolCount,2);
 assert.equal(group.requested,10);
 assert.deepEqual(initial.power.components.map(c=>c.standby),[false,false,true]);
 assert.equal(metric(initial,'shield').value,200);
 const adjusted=fittingReport(special,shields,{}, {shield1:{enabled:false}});
 assert.deepEqual(adjusted.power.components.map(c=>c.requested),[0,5,5]);
 assert.equal(metric(adjusted,'shield').value,200);
 assert.equal(adjusted.status,'可行');
});

test('C1 同版原装按启动需求和固定预留展示，手动加格只使用剩余供电',()=>{
 const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
 try {
  const {ship,slots}=workshopApi(db,new URL('http://local/api/workshop/ship/c1-spirit-13ded42f22'));
  const initial=fittingReport(ship,slots);
  const {budget,groups}=initial.power;
  assert.equal(initial.status,'需核验');
  assert(initial.constraints.every(c=>c.level==='unknown'));
  assert.equal(budget.generation,20);
  assert.equal(budget.requested,17.2);
  assert.equal(budget.allocated,17.2);
  assert.equal(budget.deficit,0);
  const shield=groups.find(g=>g.type==='Shield');
  assert.equal(shield.maximum,4);
  assert.equal(shield.limit,4);
  assert.equal(shield.poolCount,2);
  assert.equal(shield.requested,1);
  assert.equal(shield.allocated,1);
  const adjusted=fittingReport(ship,slots,{}, {[shield.components[0]]:{allocation:2}});
  assert.equal(adjusted.power.budget.requested,18.2);
  assert.equal(adjusted.power.budget.allocated,18.2);
  for(const g of adjusted.power.groups.filter(g=>g.type!=='Shield')) assert.deepEqual(g,groups.find(old=>old.type===g.type));
  const cleared=fittingReport(ship,slots,{}, {[shield.components[0]]:{allocation:0}});
  assert.equal(cleared.power.budget.allocated,16.2);
  assert.equal(metric(cleared,'shield').value,0);
  const sourceGroups=[['WeaponGun',5.2],['TractorBeam',2],['LifeSupportGenerator',2]];
  const request={};
  for(const [type,limit] of sourceGroups){
   const group=groups.find(g=>g.type===type);
   assert.equal(group.sourceControl,'source:'+type);
   assert.equal(group.limit,limit);
   assert.equal(group.reserved,0);
   assert.equal(group.allocated,limit);
   request[group.sourceControl]={allocation:0};
  }
  const sourceOff=fittingReport(ship,slots,{},request);
  assert.equal(sourceOff.power.budget.allocated,8);
  assert.equal(metric(sourceOff,'dps').value,0);
  assert.equal(metric(sourceOff,'sustained_dps').value,0);
  assert.equal(sourceOff.signals.em.complete,false);
  assert.equal(sourceOff.signals.ir.complete,false);
  const partial=fittingReport(ship,slots,{}, {...request,'source:WeaponGun':{allocation:1}});
  assert.equal(partial.power.budget.allocated,9);
  assert.equal(metric(partial,'dps').value,metric(initial,'dps').value);
  assert.equal(metric(partial,'dps').complete,false);
  const clamped=planPower(ship,slots,{}, {'source:WeaponGun':{allocation:100}});
  assert.equal(clamped.groups.find(g=>g.type==='WeaponGun').allocated,5.2);
  assert(clamped.budget.allocated<=clamped.budget.generation);
 } finally { db.close(); }
});

test('多台发电量按同版本基线复核后更新，关闭 C2 一台由 30 格变为 23 格',()=>{
 const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
 try {
  for(const [slug,single] of [['c2-hercules-67c4bce40f',23],['m2-hercules-2346893714',24],['a2-hercules-eb00a8314d',24]]) {
   const {ship,slots}=workshopApi(db,new URL('http://local/api/workshop/ship/'+slug));
   const plants=slots.filter(slot=>slot.type==='PowerPlant');
   assert.equal(plants.length,2);
   assert.equal(planPower(ship,slots).budget.generation,30);
   const off={ [plants[0].id]:{enabled:false} };
   const reduced=planPower(ship,slots,{},off);
   assert.equal(reduced.budget.generation,single);
   assert(reduced.budget.allocated<=single);
   const unknown={...ship,raw:{...ship.raw,power:{...ship.raw.power,generation_segments:29}}};
   const report=planPower(unknown,slots,{},off);
   assert.equal(report.budget.generation,null);
   assert.equal(report.budget.deficit,null);
   assert.equal(report.budget.complete,false);
  }
 } finally { db.close(); }
});

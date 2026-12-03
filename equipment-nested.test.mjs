import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {getEquipmentSlots,getEquipmentSlot,equipmentApi} from './equipment-api.mjs';

test('缺失挂架子槽按同版本真实端口展开，保留父级禁改、空装配和尺寸约束',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  db.exec('CREATE TABLE details(slug TEXT,kind TEXT,payload TEXT);CREATE TABLE equipment_slots(id TEXT,ship_slug TEXT,payload TEXT);CREATE TABLE equipment_items(uuid TEXT,slug TEXT,type TEXT,size REAL,payload TEXT)');
  const port={name:'gun',type:'WeaponGun',editable:true,size:3,compatible_types:[{type:'WeaponGun',sub_types:['Gun']}],equipped_item_uuid:null};
  db.prepare('INSERT INTO details VALUES(?,?,?)').run('test-ship','ships',JSON.stringify({name:'Test',raw:{version:'4.10.2'}}));
  db.prepare('INSERT INTO details VALUES(?,?,?)').run('mount','items',JSON.stringify({raw:{version:'4.10.2',ports:[port]}}));
  db.prepare('INSERT INTO equipment_items VALUES(?,?,?,?,?)').run('mount-id','mount','Turret',3,JSON.stringify({uuid:'mount-id',slug:'mount',type:'Turret',size:3}));
  for(const [id,editableChildren] of [['open',true],['locked',false]])db.prepare('INSERT INTO equipment_slots VALUES(?,?,?)').run(id,'test-ship',JSON.stringify({id,path:id,ship_slug:'test-ship',type:'Turret',editable:false,editable_children:editableChildren,current:{uuid:'mount-id'},game_version:'4.10.2'}));
  const slots=getEquipmentSlots(db,'test-ship');assert.equal(slots.length,4);
  const open=slots.find(s=>s.path==='open / gun'),locked=slots.find(s=>s.path==='locked / gun');
  assert.equal(open.editable,true);assert.equal(open.min_size,3);assert.equal(open.max_size,3);assert.equal(open.current,null);
  assert.equal(locked.editable,false);assert.equal(locked.locked_by_parent,true);
  assert.equal(getEquipmentSlot(db,open.id).id,open.id);
  assert.equal(equipmentApi(db,new URL('http://local/api/equipment/slot/'+locked.id)).total,0);
  assert.equal(getEquipmentSlots(db,'test-ship').length,4);
 } finally {db.close();}
});

test('不同游戏版本的通用挂架不用于补造当前飞船子槽',()=>{
 const db=new DatabaseSync(':memory:');
 try {
  db.exec('CREATE TABLE details(slug TEXT,kind TEXT,payload TEXT);CREATE TABLE equipment_slots(id TEXT,ship_slug TEXT,payload TEXT);CREATE TABLE equipment_items(uuid TEXT,slug TEXT,type TEXT,size REAL,payload TEXT)');
  db.prepare('INSERT INTO details VALUES(?,?,?)').run('s','ships',JSON.stringify({raw:{version:'v2'}}));
  db.prepare('INSERT INTO details VALUES(?,?,?)').run('m','items',JSON.stringify({raw:{version:'v1',ports:[{name:'gun',type:'WeaponGun',editable:true,size:3}]}}));
  db.prepare('INSERT INTO equipment_items VALUES(?,?,?,?,?)').run('m','m','Turret',3,JSON.stringify({uuid:'m',slug:'m'}));
  db.prepare('INSERT INTO equipment_slots VALUES(?,?,?)').run('parent','s',JSON.stringify({id:'parent',path:'parent',current:{uuid:'m'},game_version:'v2'}));
  assert.equal(getEquipmentSlots(db,'s').length,1);
 } finally {db.close();}
});

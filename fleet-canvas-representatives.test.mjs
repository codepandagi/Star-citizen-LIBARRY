import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fleetRepresentativePlans } from './public/fleet-planner-ui.js';
import { fleetCanvasZoomAt } from './public/fleet-canvas.js';

const amount = (cents, variables = {}) => ({ cents, variables });
const plan = (id, total, additional) => ({ id, total:amount(total), additional:amount(additional),
  completedTargets:2, totalTargets:2, routes:[] });

test('forty near-identical solutions expose only four named objective representatives', () => {
  const solutions=Array.from({length:40},(_,i)=>plan('same-cost-'+i,10000+i*100,5000-i*100));
  const result={scenarios:[{scenario:'supplement',solutions}],recommendations:{
    total:{scenario:'supplement',solutionId:solutions[0].id},
    immediate:{scenario:'supplement',solutionId:solutions[2].id},
    inventoryCash:{scenario:'supplement',solutionId:solutions[3].id},
  }};
  const representatives=fleetRepresentativePlans(result);
  assert.deepEqual(representatives.map(row=>row.key),['total','additional','immediate','inventoryCash']);
  assert.deepEqual(representatives.map(row=>row.solution.id),['same-cost-0','same-cost-39','same-cost-2','same-cost-3']);
  assert.equal(result.scenarios[0].solutions.length,40,'the underlying solver alternatives are retained');
});

test('an unavailable or partial objective remains unavailable while an unknown total keeps its cost expression', () => {
  const knownCash={...plan('unknown-total',5000,5000),total:amount(5000,{'owned-card':1})};
  const partial={...plan('partial',100,100),completedTargets:1};
  const rows=fleetRepresentativePlans({scenarios:[{scenario:'supplement',solutions:[knownCash,partial]}],
    recommendations:{total:{scenario:'supplement',solutionId:'partial'}}});
  assert.equal(rows.find(row=>row.key==='total').solution,null);
  assert.equal(rows.find(row=>row.key==='immediate').solution,null);
  assert.equal(rows.find(row=>row.key==='additional').solution,knownCash);
  assert.deepEqual(rows.find(row=>row.key==='additional').solution.total.variables,{'owned-card':1});
});

test('wheel zoom keeps the same board point under the cursor and clamps view bounds', () => {
  const before={zoom:1,left:400,top:250};
  const cursor={x:180,y:120};
  const after=fleetCanvasZoomAt(before,1.4,cursor.x,cursor.y);
  assert.equal((before.left+cursor.x)/before.zoom,(after.left+cursor.x)/after.zoom);
  assert.equal((before.top+cursor.y)/before.zoom,(after.top+cursor.y)/after.zoom);
  assert.equal(fleetCanvasZoomAt(before,5,100,100).zoom,2);
  assert.deepEqual(fleetCanvasZoomAt({zoom:1,left:0,top:0},0.1,100,100),{zoom:0.25,left:0,top:0});
});

test('when the whole fleet cannot finish, representative cards retain closed routes and their stock accounting', () => {
  const partial={...plan('partial-route',10000,5000),completedTargets:1,totalTargets:2,
    routes:[{targetShip:'one-target'}],inventoryUsed:1};
  const rows=fleetRepresentativePlans({scenarios:[{scenario:'supplement',solutions:[partial]}],recommendations:{}});
  assert.equal(rows.find(row=>row.key==='total').solution,partial);
  assert.equal(rows.find(row=>row.key==='inventoryCash').solution,partial);
  assert.equal(rows.find(row=>row.key==='immediate').solution,null);
});

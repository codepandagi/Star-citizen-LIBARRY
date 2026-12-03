import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {addCalendarMonth, calculateSubscriptionPlan, dateStart, localDate, localTime} from './public/subscription-model.js';

const catalog = JSON.parse(await readFile(new URL('./public/subscription/periods.json', import.meta.url), 'utf8'));
const sample = {month:'2026-11', asOf:'2026-11-06'};

test('November separates the full window, the Beijing cutoff and unknown future gifts', () => {
  const plan = calculateSubscriptionPlan(catalog, sample);
  assert.equal(plan.recommendation.label, '11/04—11/10');
  assert.deepEqual(plan.calendar.ranges, [{from:'2026-11-04', to:'2026-11-11', partialEnd:'2026-11-11'}]);
  assert.equal(plan.current.cutoff.label, '11/11 04:00');
  assert.equal(plan.current.cutoff.status, 'confirmed');
  assert.equal(plan.current.opens.time, null);
  assert.equal(plan.gifts.current.items.length, 2);
  assert.equal(plan.gifts.next.items.length, 0);
  assert.equal(plan.next.opens.status, 'estimated');
  assert.deepEqual(plan.example.timeline.map(({date}) => date), ['2026-11-06','2026-12-01','2026-12-06']);
});

test('the exact cutoff is exclusive, and same-day expiry stays critical when the opening time is unknown', () => {
  const eligibility = startAt => calculateSubscriptionPlan(catalog, {...sample,startAt}).example.eligibility;
  assert.equal(eligibility('2026-11-11T03:59:00+08:00'), 'eligible');
  assert.equal(eligibility('2026-11-11T04:00:00+08:00'), 'ineligible');
  assert.equal(eligibility('2026-11-01T12:00:00+08:00'), 'critical');
  const december = calculateSubscriptionPlan(catalog, {...sample,month:'2026-12'});
  assert.equal(december.recommendation.label, '12/06—12/08');
  assert.equal(december.current.cutoff.status, 'estimated');
});

test('calendar month expiry preserves Beijing time and clamps to the last day', () => {
  const start = dateStart('2026-01-31') + (20 * 60 + 14) * 60_000;
  const end = addCalendarMonth(start);
  assert.equal(localDate(end), '2026-02-28');
  assert.equal(localTime(end), '20:14');
  const february = calculateSubscriptionPlan(catalog,{month:'2028-02',asOf:'2028-02-01'});
  assert.equal(february.calendar.days.length,29);
});


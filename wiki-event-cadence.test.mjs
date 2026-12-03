import test from 'node:test';
import assert from 'node:assert/strict';
import {refreshRetryAfter, wikiEventCadence} from './wiki-event-cadence.mjs';

test('IAE 临近时加快检查，结束后自动恢复常态', () => {
  for (const [date, phase, minutes] of [
    ['2026-11-10T10:00:00Z','regular',360],
    ['2026-11-10T23:30:00Z','regular',30],
    ['2026-11-12T00:00:00Z','warmup',60],
    ['2026-11-13T00:00:00Z','opening',30],
    ['2026-11-14T00:00:00Z','event',60],
    ['2026-11-28T00:00:00Z','cooldown',180],
    ['2026-11-29T00:00:00Z','regular',360],
  ]) {
    const result = wikiEventCadence(Date.parse(date));
    assert.equal(result.phase, phase);
    assert.equal(result.versionMs, minutes * 60_000);
  }
});

test('Retry-After 支持秒数和 HTTP 日期，忽略已过去及无效值', () => {
  const now = Date.parse('2026-11-12T12:00:00Z');
  assert.equal(refreshRetryAfter('45',now),45_000);
  assert.equal(refreshRetryAfter('Thu, 12 Nov 2026 12:05:00 GMT',now),300_000);
  assert.equal(refreshRetryAfter('Thu, 12 Nov 2026 11:05:00 GMT',now),0);
  assert.equal(refreshRetryAfter('invalid',now),0);
});

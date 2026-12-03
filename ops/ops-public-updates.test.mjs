import test from 'node:test';
import assert from 'node:assert/strict';
import { attachPublicUpdates } from './ops.mjs';

test('published adapter result is preserved and logged exactly once', async () => {
  const result = { status: 'changed', online: true };
  const calls = [], messages = [];
  const adapters = { news: async context => { calls.push(['adapter', context]); return result; }, value: 1 };
  const config = { publicUpdates: { enabled: true, file: '/runtime/maintenance-log.json' }, projectRoot: '/project', stateDirectory: '/private' };
  attachPublicUpdates(adapters, config, { createPublisher: options => {
    assert.deepEqual(options, { file: config.publicUpdates.file, projectRoot: '/project', stateDirectory: '/private' });
    return async input => { calls.push(['publish', input]); return { added: 1 }; };
  } });
  const context = { mode: 'apply', progress: message => messages.push(message) };
  assert.equal(await adapters.news(context), result);
  assert.equal(calls.length, 2);
  assert.equal(calls[1][1].context, context);
  assert.equal(calls[1][1].key, 'news');
  assert.equal(adapters.value, 1);
  assert.equal(messages.length, 1);
});

test('log failure never retries or fails a successful source publication', async () => {
  let executed = 0;
  const messages = [], result = { status: 'changed' };
  const adapters = { maintenance: async () => { executed++; return result; } };
  attachPublicUpdates(adapters, { publicUpdates: { enabled: true } }, {
    createPublisher: () => async () => { throw new Error('private-token-path'); }
  });
  assert.equal(await adapters.maintenance({ progress: message => messages.push(message) }), result);
  assert.equal(executed, 1);
  assert.equal(messages.length, 1);
  assert.doesNotMatch(messages[0], /private-token-path/);
});

test('source failure propagates without publication logging and opt-out preserves adapters', async () => {
  const failed = new Error('source failed');
  const adapters = { source: async () => { throw failed; } };
  let logs = 0;
  attachPublicUpdates(adapters, { publicUpdates: { enabled: true } }, { createPublisher: () => async () => { logs++; } });
  await assert.rejects(adapters.source({}), error => error === failed);
  assert.equal(logs, 0);
  const other = { source: async () => 'unchanged' }, original = other.source;
  attachPublicUpdates(other, {});
  assert.equal(other.source, original);
});

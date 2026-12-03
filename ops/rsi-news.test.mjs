import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createRsiNews, robotsAllows } from './rsi-news.mjs';

const origin = 'https://robertsspaceindustries.com';
const current = Date.parse('2026-11-16T09:00:00+08:00');
function article(input) {
  const id = String(input);
  const path = `/transmission/${id}-Ship-News`;
  return { article: path, id, title: '船讯 ' + id, url: origin + '/en/comm-link' + path, published_at: null };
}
const old = { page: 1, items: [5, 4, 3, 2, 1].map(article), fetched_at: '2026-11-15T00:00:00Z' };
const incoming = [8, 7, 6, 5, 4].map(article);
const ok = (value, type = 'application/json') => new Response(value, { headers: { 'Content-Type': type } });
const apply = { signal: new AbortController().signal, mode: 'apply' };
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function fixture(t) {
  const base = await realpath(await mkdtemp(join(tmpdir(), 'dsa-rsi-fixture-')));
  t.after(() => rm(base, { recursive: true, force: true }));
  const projectRoot = join(base, 'project');
  const stateDirectory = join(base, 'state');
  const publishDirectory = join(base, 'published', 'news');
  const file = join(publishDirectory, 'page-1.json');
  const stateFile = join(stateDirectory, 'rsi-news-state.json');
  await mkdir(join(projectRoot, 'sources/official-news'), { recursive: true });
  await mkdir(publishDirectory, { recursive: true });
  await mkdir(stateDirectory, { recursive: true });
  await writeFile(join(projectRoot, 'operations-core.mjs'), 'export const parseNews = input => JSON.parse(input);');
  await writeFile(join(projectRoot, 'sources/official-news/page-1.json'), JSON.stringify(old));
  await writeFile(file, JSON.stringify(old));
  const requestPaths = [];
  const load = () => readFile(file, 'utf8');
  const config = { projectRoot, stateDirectory, rsiNews: { enabled: true, publishDirectory, verifyOrigin: 'http://127.0.0.1:8080' } };
  const scenario = { robots: 'User-agent: *\nAllow: /', source: () => ok(JSON.stringify({ success: 1, data: JSON.stringify(incoming) })),
    website: async () => ok(await load()) };
  const fetcher = async (input, init) => {
    const url = new URL(input);
    requestPaths.push(url.pathname);
    assert.equal(init.redirect, 'manual');
    if (url.pathname === '/robots.txt') return ok(scenario.robots, 'text/plain');
    if (url.pathname === '/api/hub/getCommlinkItems') return scenario.source();
    if (url.pathname === '/api/news-archive') return scenario.website();
    throw new Error('test allowed URL mismatch');
  };
  return { adapter: createRsiNews(config, { fetcher, now: () => current }), config, requestPaths, file, stateFile, scenario, load };
}

test('robots path precedence and disallow stop the official index request', async t => {
  const f = await fixture(t);
  assert.equal(robotsAllows('User-agent: *\nDisallow: /api\nAllow: /api/hub/*$', '/api/hub/getCommlinkItems'), true);
  assert.equal(robotsAllows('User-agent: *\nDisallow: /api/', '/api/hub/getCommlinkItems'), false);
  f.scenario.robots = 'User-agent: *\nDisallow: /api/';
  assert.equal((await f.adapter(apply)).status, 'deferred');
  assert.deepEqual(f.requestPaths, ['/robots.txt']);
  assert.equal(await f.load(), JSON.stringify(old));
});

test('preview is isolated, then publishes verified change once and keeps older entries', async t => {
  const f = await fixture(t);
  const preview = await f.adapter({ ...apply, mode: 'preview' });
  assert.equal(preview.status, 'changed');
  assert.equal(preview.online, false);
  assert.equal(await f.load(), JSON.stringify(old));
  const update = await f.adapter(apply);
  assert.equal(update.online, true);
  assert.equal(update.changes.length, 3);
  assert.deepEqual(JSON.parse(await f.load()).items.map(row => row.id), ['8', '7', '6', '5', '4', '3', '2', '1']);
  const duplicate = await f.adapter(apply);
  assert.equal(duplicate.status, 'unchanged');
  assert.equal(duplicate.online, undefined);
  assert.equal(duplicate.metrics.pageReadback, 'verified');
  assert.equal(f.requestPaths.filter(path => path === '/api/hub/getCommlinkItems').length, 1);
  f.scenario.website = () => ok(JSON.stringify(old));
  const staleWebsite = await f.adapter(apply);
  assert.equal(staleWebsite.status, 'deferred');
  assert.equal(staleWebsite.metrics.pageReadback, 'failed');
  assert.deepEqual(JSON.parse(await f.load()).items.map(row => row.id), ['8', '7', '6', '5', '4', '3', '2', '1']);
});

test('blocked response respects Retry-After without modifying public data', async t => {
  const f = await fixture(t);
  f.scenario.source = () => new Response('limited', { status: 429, headers: { 'Retry-After': '172800' } });
  assert.equal((await f.adapter(apply)).status, 'deferred');
  const cooling = await f.adapter(apply);
  assert.equal(cooling.status, 'backoff');
  assert.equal(Date.parse(cooling.metrics.retryAt), current + 172800000);
  assert.equal(f.requestPaths.length, 2);
  assert.equal(await f.load(), JSON.stringify(old));
  const data = JSON.parse(await readFile(f.stateFile, 'utf8'));
  assert.equal(new Date(data.retryAt).getTime(), current + 172800000);
});

test('scheduled discovery follows site news cadence across the midnight release boundary',async t=>{
 const f=await fixture(t);
 const candidate=join(f.config.stateDirectory,'rsi-news-candidate.json');
 await writeFile(join(f.config.projectRoot,'wiki-event-cadence.mjs'),'export const wikiEventCadence=()=>({newsMs:300000});');
 await writeFile(candidate,JSON.stringify({...old,fetched_at:new Date(current-6*60_000).toISOString()}));
 assert.equal((await f.adapter({...apply,mode:'preview'})).status,'changed');
 assert(f.requestPaths.includes('/api/hub/getCommlinkItems'));
});

test('a refused RSI catalogue source also stops the independent news request',async t=>{
 const f=await fixture(t);
 await writeFile(join(f.config.stateDirectory,'rsi-source-state.json'),JSON.stringify({retryAt:new Date(current+86400000).toISOString(),lastIssue:'拒绝、限流或人机验证'}));
 assert.equal((await f.adapter(apply)).status,'backoff');
 assert.equal(f.requestPaths.length,0);
});

test('verification failure restores exact baseline bytes and records no online success', async t => {
  const f = await fixture(t);
  f.scenario.website = async () => ok(JSON.stringify(old));
  const result = await f.adapter(apply);
  assert.equal(result.status, 'restored');
  assert.equal(result.online, false);
  assert.equal(await f.load(), JSON.stringify(old));
});

test('restart reconciles interrupted publication without making fresh official requests', async t => {
  const f = await fixture(t);
  const written = JSON.stringify({ ...old, items: [...incoming, ...old.items.slice(2)] });
  const before = hash(JSON.stringify(old));
  const previous = join(f.config.stateDirectory, 'news-backups');
  await mkdir(previous);
  await writeFile(join(previous, before + '.json'), JSON.stringify(old));
  await writeFile(f.file, written);
  await writeFile(f.stateFile, JSON.stringify({ pending: {
    filename: f.file, before, after: hash(written), expected: [{ id: '8' }], changes: []
  } }));
  const recovered = await f.adapter(apply);
  assert.equal(recovered.online, true);
  assert.deepEqual(f.requestPaths, ['/api/news-archive']);
  assert.equal(JSON.parse(await readFile(f.stateFile, 'utf8')).pending, null);
  assert.equal(await f.load(), written);
});

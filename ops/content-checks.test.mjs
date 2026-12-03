import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createContentChecks } from './content-checks.mjs';

async function fixture(t) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsa-content-checks-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  async function save(relative, value) {
    const file = path.join(root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, typeof value === 'string' ? value : JSON.stringify(value));
  }
  return { root, save };
}

function forbidden() {
  throw Error('Unexpected HTTP request');
}

test('creator check validates approved account evidence, including official account, and defers new uploads', async t => {
  const f = await fixture(t);
  const approvedId = '123';
  const officialId = '3707023877212604';
  const blockedId = '456';
  const bv = 'BV1234567890';
  const entry = {
    bvid: bv, title:'星际公民节目', owner_verified:true, sc_verified:true,
    published_at:Math.floor(Date.parse('2026-11-15T10:00:00Z') / 1000),
    cover:'/creators/videos/' + bv + '.jpg', url:'https://www.bilibili.com/video/' + bv + '/',
    source_cover:'http://i0.hdslb.com/bfs/archive/cover.jpg',
  };
  await f.save('public/creators/catalog.json', {creators:[
    {mid:approvedId,name:'获准创作者',authorized_updates:true},
    {mid:officialId,name:'CIG 官方',authorized_updates:false,group:'official'},
    {mid:blockedId,name:'禁止恢复的账号',authorized_updates:false},
  ]});
  await f.save('public/creators/videos.json', {accounts:{
    [approvedId]:{latest:[{...entry,owner_uid:approvedId}],owner_checked_at:'2026-11-15T12:00:00Z'},
    [officialId]:{latest:[{...entry,owner_uid:blockedId}]},
    [blockedId]:{latest:[entry]},
  }});
  await f.save('public' + entry.cover, 'cover-fixture');
  await f.save('sources/creators/submission-review-20261115.json', {schema:1, checked_at:'2026-11-15T12:00:00Z', reviewed:[
    {...entry, owner_uid:approvedId, owner_evidence:entry.url,
      cover_sha256:createHash('sha256').update('cover-fixture').digest('hex')},
    {...entry, owner_uid:blockedId, owner_evidence:entry.url},
  ]});
  const checks = createContentChecks({projectRoot:f.root}, {
    fetchImpl:forbidden, now:() => new Date('2026-11-16T01:00:00Z'),
  });
  const actual = await checks.creator();
  assert.equal(actual.status,'pending');
  assert.equal(actual.retryable,false);
  assert.equal(actual.metrics.accounts,2);
  assert.equal(actual.observations.find(row => row.uid === approvedId).verified,1);
  assert.equal(actual.observations.find(row => row.uid === officialId).verified,0);
  assert.equal(actual.observations.some(row => row.uid === blockedId),false);
  assert.match(actual.coverage.join(' '), /归属.*缺项/);
  assert.match(actual.coverage.join(' '), /未授权账号/);
  assert.match(actual.coverage.join(' '), /仍须通过 Bilibili/);
  assert.equal(actual.online,false);
  assert.deepEqual(actual.verification.map(row => row.status), ['verified', 'pending']);
  assert.equal(actual.verification[0].sourceUrl, entry.url);
  await f.save('public' + entry.cover, 'cover-changed');
  assert.deepEqual((await checks.creator()).verification.map(row => row.status), ['pending', 'pending']);
  await f.save('public/creators/catalog.json', '<not valid JSON>');
  assert.equal((await checks.creator()).status, 'failed');
});

test('carousel check deduplicates display groups and observes verified refresh limits and missing local media', async t => {
  const f = await fixture(t);
  const video = {
    id:'rsi-123',src:'/hero-media/rsi-123.mp4',poster:'/hero-media/rsi-123.jpg',
    source_url:'https://media.robertsspaceindustries.com/abc/mp4_1920.mp4',
    source_page:'https://robertsspaceindustries.com/en/comm-link/transmission/123-Expo',
  };
  await f.save('public/posters.json', {checked_at:'2026-11-11T16:22:35.369Z',videos:{explore:[video],play:[video]}});
  await f.save('sources/media-refresh-status.json', {
    status:'checked', attempted_at:'2026-11-11T16:22:20.531Z', next_run_at:'2026-11-18T16:22:20.531Z', pending:0,
  });
  await f.save('public' + video.src, 'video-fixture');
  await f.save('public' + video.poster, 'poster-fixture');
  let clock = new Date('2026-11-17T01:00:00Z');
  const checks = createContentChecks({projectRoot:f.root}, {fetchImpl:forbidden,now:() => clock});
  const first = await checks.media();
  assert.equal(first.status,'unchanged');
  assert.equal(first.metrics.videoCount,1);
  assert.equal(first.metrics.due,false);
  clock = new Date('2026-11-18T16:22:20.531Z');
  const due = await checks.media();
  assert.equal(due.status,'deferred');
  assert.equal(due.metrics.due,true);
  await f.save('public/posters.json', {videos:{explore:[{...video,poster:'/hero-media/../runtime/node.exe'}]}});
  const missing = await checks.media();
  assert.match(missing.coverage.join(' '), /视频或封面有缺项/);
});

test('reports distinguish Beijing week, previous month, available evidence and offline scope', async t => {
  const f = await fixture(t);
  await f.save('sources/releases/catalog.json', {current:'4.10.3',checked_at:'2026-11-13T02:10:48.475Z',entries:[
    {id:'release',version:'4.10.3',build:'4.10.3-LIVE.13165946'},
    {id:'test',version:'5.0',build:'5.0-PTU.999'},
  ]});
  await f.save('sources/official-news/page-1.json', {fetched_at:'2026-11-15T17:00:00Z',items:[{id:'21410'}]});
  await f.save('public/maintenance-log.json', [
    {date:'2026-11-16',title:'Now'}, {date:'2026-11-10',title:'Period start'}, {date:'2026-11-09',title:'Prior week'},
    {date:'2026-10-31',title:'October'},
  ]);
  await f.save('public/guides/catalog.json', {guides:[],checked_at:'2026-10-23'});
  await f.save('public/official-price-history.json', {snapshots:[{checked_at:'2026-11-01T00:00:00Z'}]});
  const visited = [];
  const checks = createContentChecks({projectRoot:f.root,contentChecks:{loopbackOrigin:'http://127.0.0.1:8080'}}, {
    fetchImpl:async (url, options) => {
      visited.push(url.href);
      assert.equal(options.redirect, 'error');
      return Response.json({ok:true});
    },
    now:() => new Date('2026-11-15T16:05:00Z'),
  });
  const weekly = await checks.weekly();
  assert.equal(weekly.metrics.period,'2026-11-10 至 2026-11-16');
  assert.deepEqual(weekly.observations.map(row => row.title),['Now','Period start']);
  assert.equal(weekly.metrics.liveBuild,'4.10.3-LIVE.13165946');
  assert.equal(weekly.metrics.localHealth.status,'healthy');
  assert.match(weekly.coverage.join(''),/历史报价/);
  assert.equal(weekly.status,'deferred');
  const monthly = await checks.monthly();
  assert.equal(monthly.metrics.period,'2026-10');
  assert.deepEqual(monthly.observations.map(row => row.title),['October']);
  assert.ok(monthly.coverage.length <= 5);
  assert.deepEqual(visited,['http://127.0.0.1:8080/api/health','http://127.0.0.1:8080/api/health']);
  const noExternal = createContentChecks({projectRoot:f.root,contentChecks:{loopbackOrigin:'https://scdsa.wiki'}}, {
    fetchImpl:forbidden, now:() => new Date('2026-11-16T00:00:00Z'),
  });
  assert.equal((await noExternal.weekly()).metrics.localHealth,null);
  const controller = new AbortController();
  controller.abort(new Error('stop'));
  await assert.rejects(() => checks.creator({signal:controller.signal}), /stop/);
});


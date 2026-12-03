import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverOfficialMedia, officialMediaKey } from './official-media-discovery.mjs';

const cdn = 'https://media.robertsspaceindustries.com';
const page = 'https://robertsspaceindustries.com/en/iae2956#/schedule/Mirai';
const checked_at = '2026-11-21T09:32:12+08:00';
const doc = html => ({ url: page, html, checked_at });
const script = value => `<script type="application/json">${JSON.stringify(value)}</script>`;
const props = value => `<rsi-component :properties='${JSON.stringify(value).replaceAll('&', '&amp;').replaceAll("'", '&#39;')}'></rsi-component>`;

test('event video/source and poster stay paired; actual page fragment and check are preserved', () => {
  const output = discoverOfficialMedia([doc(`<title>IAE 2956</title><video poster="${cdn}/eventasset111/poster.webp" aria-label="Mirai at IAE"><source src="${cdn}/eventasset111/mp4_1920.mp4" type="video/mp4"></video>`)]);
  assert.equal(output.videos.length, 1);
  const [video] = output.videos;
  assert.equal(video.name, 'Mirai at IAE');
  assert.equal(video.source_page, page);
  assert.equal(video.poster_source, `${cdn}/eventasset111/poster.webp`);
  assert.equal(video.discovery.checked_at, checked_at);
  assert.equal(video.source_updated, null);
  assert.match(video.id, /^rsi-\d{1,12}-[a-f0-9]{12}$/);
  assert.equal(video.src, `/hero-media/${video.id}.mp4`);
  assert.equal(video.poster, `/hero-media/${video.id}.webp`);
  assert.equal(output.sources[0].videos_found, 1);
  assert.deepEqual(output.pending, []);
});

test('RSI slideshow retains title, media ID, actual metadata date and curated slide cover', () => {
  const slide = { heading: 'Mirai Guardian', image: { heapImage: { source: `${cdn}/coverasset111/source.jpg` } }, video: { desktop: { id: '4234567', mp4: `${cdn}/clipasset111/mp4_1920.mp4`, heapThumb: `${cdn}/clipasset111/heap_infobox.jpg`, lastUpdateDate: '2026-11-20 21:12:00' } } };
  const output = discoverOfficialMedia([doc(props({ componentId: 'Slideshow', componentProps: { content: { slides: [slide] } } }))]);
  assert.equal(output.videos.length, 1);
  const video = output.videos[0];
  assert.match(video.id, /^rsi-4234567-[a-f0-9]{12}$/);
  assert.equal(video.name, 'Mirai Guardian');
  assert.equal(video.source_updated, '2026-11-20 21:12:00');
  assert.equal(video.poster_source, `${cdn}/coverasset111/source.jpg`);
  assert.equal(video.discovery.method, 'rsi-slideshow');
});

test('event component hydration and embedded HTML can contain background video pairs', () => {
  const event = { heading: 'IAE & Mirai', backgroundVideo: { desktop: { id: 1234, source: `${cdn}/background111/mp4_1920.mp4`, poster: `${cdn}/background111/poster.jpg` } } };
  const embedded = `<video src="${cdn}/embedded1111/source.mp4" poster="${cdn}/embedded1111/preview.png" title="RSI event"></video>`;
  const output = discoverOfficialMedia([doc(props({ componentProps: { content: event } }) + script({ content: { html: embedded } }))]);
  assert.equal(output.videos.length, 2);
  assert.ok(output.videos.some(video => video.name === 'IAE & Mirai'));
  assert.ok(output.videos.some(video => video.name === 'RSI event'));
  assert.equal(output.pending.length, 0);
});

test('explicit desktop/mobile encodes deduplicate while distinct files in a common directory remain separate', () => {
  const output = discoverOfficialMedia([doc(script({ title: 'Event', video: { desktop: { mp4: `${cdn}/variantasset1/mp4_1920.mp4` }, mobile: { mp4: `${cdn}/variantasset1/mp4_1280.mp4` } }, image: { source: `${cdn}/variantasset1/poster.jpg` } }) + `<video src="${cdn}/shared/teaser.mp4" poster="${cdn}/shared/teaser.jpg"></video><video src="${cdn}/shared/trailer.mp4" poster="${cdn}/shared/trailer.jpg"></video>`)]);
  assert.equal(output.videos.length, 3);
  assert.equal(output.videos.filter(video => video.identity_key === `${cdn}/variantasset1/`).length, 1);
  assert.equal(output.videos.find(video => video.identity_key === `${cdn}/variantasset1/`).source_url, `${cdn}/variantasset1/mp4_1920.mp4`);
  assert.notEqual(officialMediaKey(`${cdn}/shared/teaser.mp4`), officialMediaKey(`${cdn}/shared/trailer.mp4`));
  assert.equal(output.pending.length, 0);
});

test('a poster on an unrelated sibling or page does not make an incomplete clip publishable', () => {
  const output = discoverOfficialMedia([doc(`<img src="${cdn}/coverasset111/source.jpg"><video src="${cdn}/missingasset1/source.mp4"></video>` + script({ cards: [{ title: 'Clip A', video: { mp4: `${cdn}/missingasset2/source.mp4` } }, { title: 'Other card', image: `${cdn}/otherasset11/source.jpg` }] }))]);
  assert.equal(output.videos.length, 0);
  assert.equal(output.pending.filter(item => item.reason === 'missing_official_poster').length, 2);
});

test('unrelated videos in one JSON record cannot share an ambiguous sibling cover', () => {
  const output = discoverOfficialMedia([doc(script({ videos: [{ mp4: `${cdn}/different111/source.mp4` }, { mp4: `${cdn}/different222/source.mp4` }], image: `${cdn}/coverasset111/source.jpg` }))]);
  assert.equal(output.videos.length, 0);
  assert.equal(output.pending.filter(item => item.reason === 'missing_official_poster').length, 2);
});

test('off-host, credentials, query URLs and off-host posters are never admitted', () => {
  const output = discoverOfficialMedia([doc(`<video src="https://example.com/a.mp4" poster="${cdn}/goodasset111/a.jpg"></video><video src="https://media.robertsspaceindustries.com.evil.test/a.mp4" poster="${cdn}/goodasset111/a.jpg"></video><video src="${cdn}/goodasset111/source.mp4?key=private" poster="${cdn}/goodasset111/a.jpg"></video><video src="https://user:password@media.robertsspaceindustries.com/goodasset111/source.mp4" poster="${cdn}/goodasset111/a.jpg"></video><video src="${cdn}/goodasset111/source.mp4" poster="https://example.com/a.jpg"></video>`)]);
  assert.equal(output.videos.length, 0);
  assert.ok(output.pending.some(item => item.reason === 'invalid_video_url'));
  assert.ok(output.pending.some(item => item.reason === 'missing_official_poster'));
});

test('one video tag cannot take a following video poster', () => {
  const output = discoverOfficialMedia([doc(`<video src="${cdn}/noposter1111/source.mp4"></video><video src="${cdn}/withposter11/source.mp4" poster="${cdn}/withposter11/poster.jpg"></video>`)]);
  assert.equal(output.videos.length, 1);
  assert.equal(output.videos[0].source_url, `${cdn}/withposter11/source.mp4`);
  assert.equal(output.pending.length, 1);
});

test('JSON-LD VideoObject uses explicit media dates, while a page title is only a fallback label', () => {
  const output = discoverOfficialMedia([doc(`<title>IAE schedule</title><script type="application/ld+json">${JSON.stringify({ '@type': 'VideoObject', name: 'Mirai trailer', contentUrl: `${cdn}/jsonldasset1/source.mp4`, thumbnailUrl: [`${cdn}/jsonldasset1/cover.jpg`], uploadDate: '2026-11-20T13:00:00Z' })}</script><video src="${cdn}/fallback1111/source.mp4" poster="${cdn}/fallback1111/p.jpg"></video>`)]);
  assert.equal(output.videos[0].name, 'Mirai trailer');
  assert.equal(output.videos[0].source_updated, '2026-11-20T13:00:00Z');
  const fallback = output.videos.find(video => video.name === 'IAE schedule');
  assert.equal(fallback.discovery.title_verified, false);
  assert.equal(fallback.discovery.title_source, 'page');
  assert.equal(fallback.source_updated, null);
});

test('malformed JSON or ordinary JavaScript is never executed', () => {
  globalThis.__rsiDiscoveryExecuted = false;
  const output = discoverOfficialMedia([doc(`<script type="application/json">{"video":</script><script>globalThis.__rsiDiscoveryExecuted = true</script><script type="application/json">(()=>{globalThis.__rsiDiscoveryExecuted=true})()</script>`)]);
  assert.equal(globalThis.__rsiDiscoveryExecuted, false);
  assert.equal(output.videos.length, 0);
  assert.equal(output.pending.filter(item => item.reason === 'invalid_json').length, 2);
  delete globalThis.__rsiDiscoveryExecuted;
});

test('discovery IDs are deterministic and publication dates are never invented from checked_at', () => {
  const html = `<video src="${cdn}/stableasset1/source.mp4" poster="${cdn}/stableasset1/p.jpg"></video>`;
  const a = discoverOfficialMedia([doc(html)]);
  const b = discoverOfficialMedia([{ url: page, html, checked_at: '2026-11-22T10:00:00+08:00' }]);
  assert.equal(a.videos[0].id, b.videos[0].id);
  assert.equal(a.videos[0].source_updated, null);
  assert.equal(b.videos[0].source_updated, null);
  assert.equal(a.videos[0].discovery.id_kind, 'deterministic-asset-id');
  const invalid = discoverOfficialMedia([doc(script({ mp4: `${cdn}/stableasset1/source.mp4`, poster: `${cdn}/stableasset1/p.jpg`, updated_at: '2026-02-31' }))]);
  assert.equal(invalid.videos[0].source_updated, null);
});

test('reused clip retains all actual provenance pages', () => {
  const html = `<video src="${cdn}/provenance11/source.mp4" poster="${cdn}/provenance11/p.jpg" title="IAE trailer"></video>`;
  const output = discoverOfficialMedia([doc(html), { url: 'https://robertsspaceindustries.com/en/', html, checked_at }]);
  assert.equal(output.videos.length, 1);
  assert.equal(output.videos[0].provenance.length, 2);
  assert.equal(output.sources.length, 2);
  assert.ok(output.sources.every(source => source.videos_found === 1));
});

test('bounded JSON traversal and invalid input pages leave explicit pending reasons', () => {
  const deep = {};
  let cursor = deep;
  for (let index = 0; index < 100; index++) cursor = cursor.child = {};
  const output = discoverOfficialMedia([doc(script(deep)), { url: 'https://example.com/', html: '<video></video>', checked_at }, doc('x'.repeat(4 * 1024 * 1024 + 1))]);
  assert.equal(output.videos.length, 0);
  assert.ok(output.pending.some(item => item.reason === 'depth_limit'));
  assert.ok(output.pending.some(item => item.reason === 'invalid_source_page'));
  assert.ok(output.pending.some(item => item.reason === 'document_too_large'));
});

test('same-tag data background media is paired without borrowing page imagery', () => {
  const output = discoverOfficialMedia([doc(`<section data-title="IAE finale" data-background-video="${cdn}/background22/source.mp4" data-background-image="${cdn}/background22/cover.jpg"></section>`)]);
  assert.equal(output.videos.length, 1);
  assert.equal(output.videos[0].discovery.method, 'html-background-pair');
  assert.equal(output.videos[0].name, 'IAE finale');
});

test('real IAE menu-items shape pairs videoViewports with its own fallbackImage and exact event route', () => {
  const items = [{ label: 'MIRAI', beltLabel: 'NOV 19-20', targetPath: '/schedule/Mirai', videoViewports: { desktop: { mp4: `${cdn}/miraievent11/mp4_1920.mp4`, source: `${cdn}/miraievent11/source.mp4` }, mobile: { mp4: `${cdn}/miraievent11/mp4_640.mp4` } }, fallbackImage: { originalFormat: { desktop: '/i/mirai/resize(1920,1080,cover,token)/85/starcitizen-mirai-thumbnail.jpg' } } }, { label: 'AEGIS DYNAMICS', beltLabel: 'NOV 20-21', targetPath: '/schedule/Aegis-Dynamics', videoViewports: { desktop: { mp4: `${cdn}/aegisevent11/mp4_1920.mp4`, heapThumb: `${cdn}/aegisevent11/heap_infobox.jpg` } }, fallbackImage: { webp: { desktop: '/i/aegis/85/starcitizen-aegis-thumbnail.webp' } } }];
  const html = `<g-navigation-posts :menu-items="${JSON.stringify(items).replaceAll('"', '&quot;')}"></g-navigation-posts>`;
  const output = discoverOfficialMedia([doc(html)]);
  assert.equal(output.videos.length, 2);
  const mirai = output.videos.find(video => video.name === 'MIRAI');
  const aegis = output.videos.find(video => video.name === 'AEGIS DYNAMICS');
  assert.equal(mirai.source_url, `${cdn}/miraievent11/mp4_1920.mp4`);
  assert.equal(mirai.source_page, page);
  assert.equal(mirai.source_updated, null);
  assert.equal(mirai.discovery.event_belt_label, 'NOV 19-20');
  assert.equal(aegis.source_page, 'https://robertsspaceindustries.com/en/iae2956#/schedule/Aegis-Dynamics');
  assert.equal(aegis.discovery.event_label, 'AEGIS DYNAMICS');
  assert.equal(aegis.provenance[0].document_url, page);
  assert.equal(output.sources[0].videos_found, 2);
  assert.equal(output.pending.length, 0);
  assert.ok(output.discovered_links.some(link => link.url.endsWith('#/schedule/Aegis-Dynamics')));
});

test('official image proxy is allowed only under /i/; other official page images cannot substitute', () => {
  const output = discoverOfficialMedia([doc(`<video src="${cdn}/proxyimage11/source.mp4" poster="https://robertsspaceindustries.com/i/proxy/cover.jpg"></video><video src="${cdn}/outsidepath1/source.mp4" poster="https://robertsspaceindustries.com/uploads/cover.jpg"></video><video src="${cdn}/withquery111/source.mp4" poster="https://robertsspaceindustries.com/i/proxy/cover.jpg?token=1"></video>`)]);
  assert.equal(output.videos.length, 1);
  assert.equal(output.videos[0].source_url, `${cdn}/proxyimage11/source.mp4`);
  assert.equal(output.pending.length, 2);
});

test('shell Alexandria and official anchor hints retain provenance and do not trigger network requests', () => {
  const output = discoverOfficialMedia([doc(`<main data-platform-client-props="${JSON.stringify({ routerParams: { props: { content: { htmlUrl: '/alexandria/html/event-body' } } } }).replaceAll('"', '&quot;')}"></main><a href="/en/comm-link/transmission/123-Mirai">Article</a><a href="https://example.com/not-official">No</a>`)]);
  assert.equal(output.videos.length, 0);
  assert.ok(output.discovered_links.some(link => link.relation === 'alexandria-body' && link.url === 'https://robertsspaceindustries.com/alexandria/html/event-body'));
  assert.ok(output.sources[0].discovered_links.includes('https://robertsspaceindustries.com/en/comm-link/transmission/123-Mirai'));
  assert.ok(output.discovered_links.every(link => link.source_page === page));
  assert.ok(output.discovered_links.every(link => !link.url.includes('example.com')));
});

test('one event clip shared by MISC and Mirai retains both labels and prioritizes the actual requested route', () => {
  const videoViewports = { desktop: { mp4: `${cdn}/sharedmisc11/mp4_1920.mp4` } };
  const items = [{ label: 'MISC', beltLabel: 'NOV 19-20', targetPath: '/schedule/MISC', videoViewports, fallbackImage: { originalFormat: { desktop: '/i/misc/cover.jpg' } } }, { label: 'MIRAI', beltLabel: 'NOV 19-20', targetPath: '/schedule/Mirai', videoViewports, fallbackImage: { originalFormat: { desktop: '/i/mirai/cover.jpg' } } }];
  const output = discoverOfficialMedia([doc(`<g-navigation-posts :menu-items="${JSON.stringify(items).replaceAll('"', '&quot;')}"></g-navigation-posts>`)]);
  assert.equal(output.videos.length, 1);
  assert.equal(output.videos[0].source_page, page);
  assert.equal(output.videos[0].name, 'MIRAI');
  assert.ok(output.videos[0].provenance.some(reference => reference.name === 'MISC' && reference.discovery.event_belt_label === 'NOV 19-20'));
  assert.ok(output.videos[0].provenance.some(reference => reference.name === 'MIRAI' && reference.source_page === page));
});

import {createHash, randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {cacheHeroAsset} from './hero-assets.mjs';

const official = 'https://robertsspaceindustries.com';
export const heroHomepage = official + '/en/';
const cdn = 'https://media.robertsspaceindustries.com';
const pools = ['explore', 'fleet'];

function mediaURL(value, extension) {
 try {
  const url = new URL(value, official);
  if (url.origin === cdn && !url.username && !url.password &&
      extension.test(url.pathname) && !url.search && !url.hash) return url;
 } catch {}
 return null;
}

function pageURL(actions) {
 for (const button of actions ?? []) {
  try {
   const url = new URL(button.action.href, official);
   if (url.origin === official && !url.username && !url.password) return url.href;
  } catch {}
 }
 return heroHomepage;
}

function videoKey(video) {
 const url = mediaURL(video.source_url, /\.mp4$/i);
 // Desktop encodes of the same RSI video share one asset directory.
 return url ? url.pathname.replace(/\/[^/]+$/, '/') : video.src;
}

function latestFirst(a, b) {
 const timestamp = video => Date.parse(String(video.source_updated ?? '').replace(' ', 'T')) || 0;
 return timestamp(b) - timestamp(a);
}

export function officialHeroVideos(components) {
 const slides = components.find(component => component.componentId === 'Slideshow')?.componentProps?.content?.slides;
 if (!Array.isArray(slides)) throw Error('官网首页没有可核验的轮播配置');
 const candidates = new Map();
 for (const slide of slides) {
  const video = slide.video?.desktop;
  const source = mediaURL(video?.mp4, /\.mp4$/i);
  const poster = mediaURL(slide.image?.heapImage?.source, /\.(?:jpg|jpeg|png|webp)$/i)
   ?? mediaURL(video?.heapThumb, /\.(?:jpg|jpeg|png|webp)$/i);
  if (!source || !poster || !/^\d{1,12}$/.test(String(video.id)) || typeof slide.heading !== 'string' || !slide.heading.trim()) continue;
  const key = videoKey({source_url:source.href});
  const fingerprint = createHash('sha256').update(key).digest('hex').slice(0,12);
  const id = 'rsi-' + video.id + '-' + fingerprint;
  candidates.set(key, {
   id,type:'video',name:slide.heading.trim(),description:typeof slide.description === 'string' ? slide.description : '',
   src:'/hero-media/'+id+'.mp4',poster:'/hero-media/'+id+path.posix.extname(poster.pathname).toLowerCase(),
   source_url:source.href,poster_source:poster.href,source_page:pageURL(slide.actions),
   credit:'RSI / Cloud Imperium Games',source_updated:typeof video.lastUpdateDate === 'string' ? video.lastUpdateDate : null,
   category:slide.heading.includes('Bundle')?'官方商品组合包':'官网活动与飞船宣传'
  });
 }
 if (!candidates.size) throw Error('官网首页没有完整的可核验视频配置');
 return [...candidates.values()].sort(latestFirst);
}

async function saveJson(file, data) {
 await fs.mkdir(path.dirname(file), {recursive:true});
 const temporary = file + '.tmp-' + randomUUID();
 try {
  await fs.writeFile(temporary, JSON.stringify(data,null,2)+'\n');
  await fs.rename(temporary,file);
 } finally {
  await fs.rm(temporary,{force:true});
 }
}

export async function importHeroMedia(components,{
 root=process.cwd(),fetchImpl=fetch,signal=AbortSignal.timeout(240000),now=Date.now,maxNewVideos=6
}={}) {
 const candidates = officialHeroVideos(components);
 const manifest = path.join(root,'public/posters.json');
 const previousBytes = await fs.readFile(manifest,'utf8');
 const previous = JSON.parse(previousBytes);
 const existing = new Map(pools.flatMap(pool => (previous.videos?.[pool] ?? []).map(video => [videoKey(video),video])));
 const current = new Set(candidates.map(videoKey));
 const added = [];
 const assets = {...previous.assets};
 for (const candidate of candidates.filter(video => !existing.has(videoKey(video))).slice(0,maxNewVideos)) {
  signal.throwIfAborted();
  const {poster_source,...video} = candidate;
  const sources = {
   [video.src]:{source_url:video.source_url,type:'video'},
   [video.poster]:{source_url:poster_source,type:'image'}
  };
  for (const [file,asset] of Object.entries(sources)) {
   await cacheHeroAsset(root,file,{asset,fetchImpl,signal,redirect:'error'});
  }
  Object.assign(assets,sources);
  added.push(video);
 }
 const videos = {...previous.videos};
 for (const pool of pools) {
  // Preserve records, translations, file variants, and independent ordering.
  const known = new Map((videos[pool] ?? []).map(video => [videoKey(video),video]));
  for (const video of [...existing.values(),...added]) {
   if (!known.has(videoKey(video))) known.set(videoKey(video),video);
  }
  videos[pool] = [...known.values()].map(video => ({...video,homepage_current:current.has(videoKey(video))}));
 }
 if (await fs.readFile(manifest,'utf8') !== previousBytes) throw Error('轮播目录刚刚被修改，请重试');
 const checked_at = new Date(now()).toISOString();
 const report = {
  checked_at, source:heroHomepage, discovered:candidates.length, added:added.length,
  retained:existing.size, pending:candidates.filter(video => !existing.has(videoKey(video))).length-added.length,
  videos:videos.explore.map(video => ({
   name:video.name,url:video.source_url,page:video.source_page,homepage_current:video.homepage_current
  }))
 };
 await saveJson(path.join(root,'sources/home-motion/manifest-report.json'),report);
 if (JSON.stringify(videos) !== JSON.stringify(previous.videos)) {
  await saveJson(manifest,{...previous,checked_at,videos,assets});
 }
 return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
 const input = JSON.parse(await fs.readFile('sources/home-motion/rsi-components.json','utf8'));
 const report = await importHeroMedia(input);
 console.log(JSON.stringify(report));
}

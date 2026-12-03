import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {heroHomepage, importHeroMedia} from './hero-media-import.mjs';

const htmlLimit = 4 * 1024 * 1024;
const decode = value => value.replace(/&quot;/g,'"').replace(/&#039;/g,"'").replace(/&amp;/g,'&')
 .replace(/&lt;/g,'<').replace(/&gt;/g,'>');

async function readHtml(url, fetchImpl, signal) {
 const response = await fetchImpl(url, {
  redirect:'error',
  signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])
 });
 if (!response.ok) throw Error('官网读取失败：'+response.status);
 if (!response.body || Number(response.headers.get('content-length')) > htmlLimit) {
  await response.body?.cancel();
  throw Error('官网轮播文档超出读取上限');
 }
 const chunks = [];
 let bytes = 0;
 for await (const chunk of response.body) {
  bytes += chunk.length;
  if (bytes > htmlLimit) throw Error('官网轮播文档超出读取上限');
  chunks.push(chunk);
 }
 return Buffer.concat(chunks).toString('utf8');
}

export async function syncHeroMedia({root=process.cwd(),fetchImpl=fetch,now=Date.now,env=process.env}={}) {
 if (env.DSA_OFFLINE === '1' || await fs.access(path.join(root,'OFFLINE')).then(()=>true,()=>false)) {
  return {status:'offline'};
 }
 const signal = AbortSignal.timeout(240000);
 const shell = await readHtml(heroHomepage,fetchImpl,signal);
 const attribute = shell.match(/data-platform-client-props="([^"]+)"/)?.[1];
 if (!attribute) throw Error('官网配置格式变化，保留已有素材');
 const config = JSON.parse(decode(attribute));
 const content = new URL(config.routerParams?.props?.content?.htmlUrl ?? '',heroHomepage);
 if (content.origin !== new URL(heroHomepage).origin || !content.pathname.startsWith('/alexandria/html/') ||
     content.username || content.password) throw Error('官网内容入口未通过核验');
 const html = await readHtml(content.href,fetchImpl,signal);
 const components = [];
 for (const match of html.matchAll(/:properties='([^']*)'/g)) {
  try { components.push(JSON.parse(decode(match[1]))); } catch {}
 }
 return importHeroMedia(components,{root,fetchImpl,signal,now});
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
 const report = await syncHeroMedia();
 console.log(JSON.stringify(report));
}

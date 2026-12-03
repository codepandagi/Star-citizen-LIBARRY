import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
import {syncHeroMedia} from './sync-hero-media.mjs';

export async function refreshPublicMedia({
 root=path.dirname(fileURLToPath(import.meta.url)), now=Date.now, sync=syncHeroMedia
}={}) {
 const config = JSON.parse(await fs.readFile(path.join(root,'media-refresh.config.json'),'utf8'));
 if (config.enabled !== true) return {status:'disabled'};
 const statusFile = path.join(root,'sources/media-refresh-status.json');
 let previous;
 try { previous = JSON.parse(await fs.readFile(statusFile,'utf8')); }
 catch (error) { if (error.code !== 'ENOENT') throw error; }
 const startedAt = now();
 if (Date.parse(previous?.next_run_at) > startedAt) return {status:'not_due',next_run_at:previous.next_run_at};
 const interval = Math.min(168,Math.max(24,Number(config.interval_hours) || 168))*3600000;
 const result = {
  attempted_at:new Date(startedAt).toISOString(),
  next_run_at:new Date(startedAt+interval).toISOString()
 };
 try {
  const report = await sync({root,now});
  if (report.status === 'offline') return report;
  Object.assign(result,{status:report.added?'updated':'checked',added:report.added,retained:report.retained,pending:report.pending});
 } catch (error) {
  Object.assign(result,{status:'failed_preserved_previous_manifest',error:String(error.message).slice(0,500)});
 }
 await fs.mkdir(path.dirname(statusFile),{recursive:true});
 const temporary = statusFile+'.tmp-'+randomUUID();
 try {
  await fs.writeFile(temporary,JSON.stringify(result,null,2)+'\n');
  await fs.rename(temporary,statusFile);
 } finally {
  await fs.rm(temporary,{force:true});
 }
 return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
 const result = await refreshPublicMedia();
 console.log(JSON.stringify(result));
 if (result.status.startsWith('failed_')) process.exitCode = 1;
}

import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createGunzip} from 'node:zlib';
import {Transform} from 'node:stream';
import {pipeline} from 'node:stream/promises';
const root=path.dirname(fileURLToPath(import.meta.url));
const meta=JSON.parse(fs.readFileSync(path.join(root,'storage/catalog-snapshot.json'),'utf8'));
const target=path.join(root,'storage',meta.database);
const archive=path.join(root,'storage',meta.archive);
async function hash(file){const h=createHash('sha256');for await(const data of fs.createReadStream(file))h.update(data);return h.digest('hex');}
if(fs.existsSync(target)){
  if(process.argv.includes('--verify') && (await hash(target))!==meta.sha256)throw new Error('Catalog differs from the checked snapshot. Existing database was preserved.');
  console.log('Catalog database exists; kept existing data.');
}else{
  if(await hash(archive)!==meta.archive_sha256)throw new Error('Catalog archive SHA-256 mismatch.');
  const temp=target+'.restore-'+process.pid;
  const h=createHash('sha256');let bytes=0;
  try{
    await pipeline(fs.createReadStream(archive),createGunzip(),new Transform({transform(data,encoding,done){h.update(data);bytes+=data.length;done(null,data);}}),fs.createWriteStream(temp,{flags:'wx'}));
    if(bytes!==meta.bytes || h.digest('hex')!==meta.sha256)throw new Error('Restored catalog integrity mismatch.');
    if(fs.existsSync(target))throw new Error('Catalog appeared while restoring; existing data was preserved.');
    fs.linkSync(temp,target);
    console.log('Restored checked catalog database ('+bytes+' bytes).');
  }finally{if(fs.existsSync(temp))fs.unlinkSync(temp);}
}

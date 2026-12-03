#!/usr/bin/env node
// Small local entry: each run loads the publisher from one immutable GitHub commit.
import {execFile,spawn} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash,randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
const exec=promisify(execFile);
const repo='XGx2/Star-citizen-LIBARRY';
const gh=process.env.DSA_GH_BIN||'gh';
const args=process.argv.slice(2);
if(!args.length)args.push('plan');
const index=args.indexOf('--ref');
const ref=index>=0?args[index+1]:'main';
if(!ref||ref.length>200||/[\x00-\x20]/.test(ref))throw new Error('Invalid GitHub reference.');
async function api(endpoint){
  const {stdout}=await exec(gh,['api','--hostname','github.com',endpoint],{encoding:'utf8',maxBuffer:4*1024*1024,windowsHide:true,timeout:60000});
  return JSON.parse(stdout);
}
try{
  const metadata=await api('repos/'+repo);
  if(Number(metadata.id)!==1457270771||!metadata.private)throw new Error('The configured private DSA repository was not confirmed.');
  const commit=(await api('repos/'+repo+'/commits/'+encodeURIComponent(ref))).sha;
  if(!/^[a-f0-9]{40}$/.test(commit))throw new Error('Invalid immutable GitHub commit.');
  const file=await api('repos/'+repo+'/contents/deployment/release.mjs?ref='+commit);
  if(file.encoding!=='base64'||file.type!=='file'||file.size>1024*1024)throw new Error('Invalid publisher entry point.');
  const bytes=Buffer.from(file.content,'base64');
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(bytes.length!==file.size||blob!==file.sha)throw new Error('Publisher file integrity mismatch.');
  const cache=path.resolve(process.env.DSA_CLOUD_CACHE||path.join(os.tmpdir(),'DSA-Cloud-Publisher'),commit);
  await fs.mkdir(cache,{recursive:true});
  const target=path.join(cache,'release.mjs');
  try{
    const old=await fs.readFile(target);
    if(!old.equals(bytes))throw new Error('Cached immutable publisher differs; preserve it for inspection.');
  }catch(error){
    if(error.code!=='ENOENT')throw error;
    const temp=target+'.'+randomBytes(4).toString('hex');
    await fs.writeFile(temp,bytes,{flag:'wx'});
    await fs.rename(temp,target);
  }
  if(index>=0)args[index+1]=commit;else args.push('--ref',commit);
  console.log('GitHub publisher version: '+commit);
  const child=spawn(process.execPath,[target,...args],{stdio:'inherit',windowsHide:true});
  child.once('error',error=>{console.error(error.message);process.exitCode=1;});
  child.once('exit',code=>{process.exitCode=code??1;});
}catch(error){console.error(error.message);process.exitCode=1;}

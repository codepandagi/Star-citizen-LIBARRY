import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
let config={};
try{config=JSON.parse(await fs.readFile(path.join(root,'config.local.json'),'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const args=process.argv.slice(2);if(!args.length)args.push('plan');
for(const [key,flag] of [['host','--host'],['user','--user'],['identity','--identity']]){
  if(config[key]&&!args.includes(flag))args.push(flag,String(config[key]));
}
const environment={...process.env,DSA_CLOUD_CACHE:process.env.DSA_CLOUD_CACHE||path.join(root,'cache')};
if(config.proxy)environment.HTTPS_PROXY=String(config.proxy);
try{await fs.access(path.join(root,'runtime','gh.exe'));environment.DSA_GH_BIN=path.join(root,'runtime','gh.exe');}catch{}
const child=spawn(process.execPath,[path.join(root,'bootstrap.mjs'),...args],{stdio:'inherit',windowsHide:true,env:environment});
child.once('error',error=>{console.error(error.message);process.exitCode=1;});
child.once('exit',code=>{process.exitCode=code??1;});

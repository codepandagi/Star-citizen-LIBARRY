#!/usr/bin/env node
// GitHub is the code source. Authentication stays in the existing local gh/SSH stores.
import {execFile as execFileCallback} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

export const repository='XGx2/Star-citizen-LIBARRY';
const repositoryId=1457270771;
const here=path.dirname(fileURLToPath(import.meta.url));
const shaPattern=/^[a-f0-9]{40}$/;
const protectedSite=/^(?:storage|site-state|work|runtime|node_modules|ops|deployment|\.git|\.github)(?:\/|$)/;
const privateFile=/(?:^|\/)(?:\.env(?:\..*)?|[^/]*\.(?:secret|pem|key|pfx|p12|sqlite(?:-[^/]*)?|local\.json))$/i;
export function safePath(value){
  return typeof value==='string'&&value.length>0&&value.length<400&&!/[\x00-\x1f\\:]/.test(value)&&!value.startsWith('/')&&value.split('/').every(p=>p&&p!=='.'&&p!=='..');
}
export function classify(value){
  if(!safePath(value)||privateFile.test(value))return null;
  if(value.startsWith('docs/')||['AGENTS.md','README.md','MAINTENANCE.md','.gitignore'].includes(value))return null;
  if(value.startsWith('ops/')){
    const rel=value.slice(4);
    if(/^(?:runtime|work|node_modules|\.git)(?:\/|$)/.test(rel)||['server.config.json','local-config.json','config.json'].includes(rel))return null;
    return {scope:'ops',path:rel};
  }
  if(protectedSite.test(value))return null;
  return {scope:'site',path:value};
}
export function gitBlobSha1(data){return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');}
export function changesBetween(before,after,scope){
  const output=[];
  for(const key of [...new Set([...before.keys(),...after.keys()])].sort()){
    const item=classify(key);if(!item||item.scope!==scope)continue;
    const old=before.get(key),next=after.get(key);
    if(old?.sha===next?.sha)continue;
    if((old&&!['100644','100755'].includes(old.mode))||(next&&!['100644','100755'].includes(next.mode)))throw new Error('Unsupported link/submodule: '+key);
    output.push({...item,repositoryPath:key,beforeBlob:old?.sha??null,target:next??null});
  }
  return output;
}
function shellQuote(value){return "'"+String(value).replaceAll("'","'\\''")+"'";}
function options(args){
  const result={command:args.shift()||'plan',ref:'main',scope:'site,ops',host:'39.96.114.134',user:'root',identity:path.join(os.homedir(),'.ssh','dsa_domestic'),gh:process.env.DSA_GH_BIN||'gh'};
  for(let i=0;i<args.length;i++){
    const k=args[i];
    if(k==='--adopt-existing-ops'){result.adoptOps=true;continue;}
    if(!['--ref','--base','--scope','--host','--user','--identity','--gh','--output'].includes(k)||!args[i+1])throw new Error('Unknown/missing option: '+k);
    result[k.slice(2)]=args[++i];
  }
  if(!['plan','publish'].includes(result.command))throw new Error('Use plan or publish.');
  if(!/^[A-Za-z0-9.-]+$/.test(result.host)||!/^[A-Za-z_][A-Za-z0-9_-]*$/.test(result.user))throw new Error('Invalid SSH destination.');
  result.scopes=[...new Set(result.scope.split(','))];
  if(!result.scopes.length||result.scopes.some(s=>!['site','ops'].includes(s)))throw new Error('Scope must be site, ops, or site,ops.');
  if(result.base&&!shaPattern.test(result.base))throw new Error('Bootstrap base must be a full Git commit SHA.');
  return result;
}
async function run(executable,args,{input,timeout=180000,maxBuffer=180*1024*1024,...extra}={}){
  return new Promise((resolve,reject)=>{
    const child=execFileCallback(executable,args,{timeout,maxBuffer,encoding:'utf8',windowsHide:true,...extra},(error,stdout,stderr)=>{
      if(error){const e=new Error((stderr||stdout||error.message).trim());e.code=error.code;reject(e);}else resolve(stdout.trim());
    });
    child.stdin.on('error',()=>{});
    child.stdin.end(input);
  });
}

export async function main(args=process.argv.slice(2)){
  const cfg=options([...args]);
  const ghArgs=['api','--hostname','github.com'];
  const api=async endpoint=>JSON.parse(await run(cfg.gh,[...ghArgs,endpoint]));
  const meta=await api('repos/'+repository);
  if(Number(meta.id)!==repositoryId||meta.full_name!==repository||!meta.private)throw new Error('Selected DSA repository must be private and match the configured repository ID.');
  const user=await api('user');if(user.login!=='XGx2')throw new Error('Use the authorized XGx2 GitHub account.');
  const target=await api('repos/'+repository+'/commits/'+encodeURIComponent(cfg.ref));
  const commit=target.sha;if(!shaPattern.test(commit))throw new Error('Invalid target commit.');
  const trees=new Map();
  async function tree(sha){
    if(trees.has(sha))return trees.get(sha);
    const result=await api('repos/'+repository+'/git/trees/'+sha+'?recursive=1');
    if(result.truncated)throw new Error('GitHub returned a truncated tree; no deployment was made.');
    const out=new Map(result.tree.filter(x=>x.type!=='tree').map(x=>[x.path,x]));trees.set(sha,out);return out;
  }
  const targetTree=await tree(target.commit.tree.sha);
  const downloads=new Map();
  async function blob(item){
    if(!item||item.type!=='blob'||item.size>96*1024*1024)throw new Error('Missing/oversized GitHub file.');
    if(downloads.has(item.sha))return downloads.get(item.sha);
    const raw=await api('repos/'+repository+'/git/blobs/'+item.sha);
    if(raw.encoding!=='base64')throw new Error('Unsupported GitHub blob encoding.');
    const data=Buffer.from(raw.content,'base64');
    if(data.length!==item.size||gitBlobSha1(data)!==item.sha)throw new Error('GitHub file integrity mismatch.');
    downloads.set(item.sha,data);return data;
  }
  const id=new Date().toISOString().replace(/[-:.TZ]/g,'').slice(0,14)+'-'+commit.slice(0,10)+'-'+randomBytes(3).toString('hex');
  const local=path.resolve(cfg.output||path.join(os.tmpdir(),'dsa-cloud-'+id));
  await fs.mkdir(local,{recursive:false});
  const remote='/root/dsa-cloud-staging/'+id;
  const destination=cfg.user+'@'+cfg.host;
  const common=['-i',cfg.identity,'-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=20'];
  const ssh=(command,input,timeout=180000)=>run('ssh',[...common,destination,command],{input,timeout});
  const scp=(source,name)=>run('scp',[...common,source,destination+':'+remote+'/'+name],{timeout:600000});
  const helper=await blob(targetTree.get('deployment/server.py'));
  await fs.writeFile(path.join(local,'server.py'),helper,{flag:'wx'});
  await ssh('umask 077; mkdir -p /root/dsa-cloud-staging; test ! -L /root/dsa-cloud-staging; mkdir '+shellQuote(remote));
  await scp(path.join(local,'server.py'),'server.py');
  const inventory=async items=>JSON.parse(await ssh('python3 '+shellQuote(remote+'/server.py')+' inventory',JSON.stringify({items})));
  const initial=await inventory([]);
  const changes=[];const bases={};
  for(const scope of cfg.scopes){
    const base=initial.receipt?.[scope]?.gitCommit||cfg.base;
    if(!base)throw new Error('First adoption needs --base <reviewed GitHub commit>. No production files changed.');
    if(!shaPattern.test(base))throw new Error('Invalid installed GitHub receipt.');
    bases[scope]=base;
    const baseData=await api('repos/'+repository+'/git/commits/'+base);
    changes.push(...changesBetween(await tree(baseData.tree.sha),targetTree,scope));
  }
  const state=await inventory(changes.map(({scope,path})=>({scope,path})));
  if(state.siteRoot!==initial.siteRoot||state.opsRoot!==initial.opsRoot||state.receiptSha256!==initial.receiptSha256)throw new Error('Production changed during planning; rerun.');
  const existing=new Map(state.files.map(x=>[x.scope+'/'+x.path,x]));
  const operations=[];const unchanged=[];const conflicts=[];
  for(const item of changes){
    const live=existing.get(item.scope+'/'+item.path);
    if(!live)throw new Error('Server omitted an inventory entry.');
    if(live.gitBlobSha1===(item.target?.sha??null)){unchanged.push(item.scope+'/'+item.path);continue;}
    if(live.gitBlobSha1!==item.beforeBlob && !(cfg.adoptOps&&item.scope==='ops'&&!initial.receipt?.ops&&!item.beforeBlob)){
      conflicts.push({scope:item.scope,path:item.path,reason:'Production differs from the GitHub base; preserve and reconcile the server edit.'});continue;
    }
    operations.push({...item,beforeSha256:live.sha256,operation:item.target?'write':'delete'});
  }
  const report={schema:1,repository,commit,bases,scopes:cfg.scopes,serverRelease:state.siteRoot,stage:remote,local,changes:operations.map(({scope,path,operation})=>({scope,path,operation})),alreadyMatching:unchanged,conflicts};
  await fs.writeFile(path.join(local,'plan.json'),JSON.stringify(report,null,2)+'\n');
  if(conflicts.length){console.log(JSON.stringify(report,null,2));throw new Error('Production drift requires reconciliation; no deployment was made.');}
  const entries=[];let bytes=0;
  const payload=path.join(local,'payload');await fs.mkdir(payload);
  const names=[];
  for(const item of operations){
    const entry={scope:item.scope,path:item.path,operation:item.operation,beforeSha256:item.beforeSha256,sha256:null,size:0};
    if(item.operation==='write'){
      const data=await blob(item.target);bytes+=data.length;if(bytes>512*1024*1024)throw new Error('Incremental package exceeds 512 MiB; split the reviewed change.');
      entry.sha256=createHash('sha256').update(data).digest('hex');entry.size=data.length;
      const name=item.scope+'/'+item.path;names.push(name);
      const file=path.join(payload,...name.split('/'));await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,data,{flag:'wx'});
    }
    entries.push(entry);
  }
  const manifest={schema:1,repository,commit,id,scope:cfg.scopes,base:{siteRoot:state.siteRoot,siteManifestSha256:state.siteManifestSha256,opsRoot:state.opsRoot,configSha256:state.configSha256,receiptSha256:state.receiptSha256},entries};
  await fs.writeFile(path.join(local,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  await fs.writeFile(path.join(local,'paths.txt'),names.length?names.join('\0')+'\0':'');
  if(names.length)await run('tar',['-cf',path.join(local,'payload.tar'),'-C',payload,'--null','-T',path.join(local,'paths.txt')]);
  else await fs.writeFile(path.join(local,'payload.tar'),Buffer.alloc(1024));
  console.log(JSON.stringify({...report,bytes,mode:cfg.command},null,2));
  if(cfg.command==='plan'){console.log('Plan complete. Production files and services were not changed.');return report;}
  if(!entries.length&&cfg.scopes.every(scope=>state.receipt?.[scope]?.gitCommit===commit)){
    const result={status:'unchanged',repository,commit,scopes:cfg.scopes,changes:0};
    console.log(JSON.stringify(result,null,2));
    await fs.writeFile(path.join(local,'result.txt'),JSON.stringify(result,null,2)+'\n');
    return result;
  }
  if(!(await api('repos/'+repository)).private)throw new Error('Repository privacy changed; deployment stopped.');
  await scp(path.join(local,'manifest.json'),'manifest.json');await scp(path.join(local,'payload.tar'),'payload.tar');
  const result=await ssh('python3 '+shellQuote(remote+'/server.py')+' apply '+shellQuote(remote),undefined,900000);
  console.log(result);await fs.writeFile(path.join(local,'result.txt'),result+'\n');
  return result;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(error=>{console.error(error.message);process.exitCode=1;});

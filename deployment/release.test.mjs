import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,safePath,changesBetween,gitBlobSha1} from './release.mjs';

test('deployment rejects traversal, platform paths and hidden private data',()=>{
  for(const p of ['../server.mjs','/etc/passwd','a/../b','a\\b','C:/data','a//b','a\0b'])assert.equal(safePath(p),false,p);
  for(const p of ['storage/library.sqlite','storage/library.sqlite.gz','site-state/official-ships.json','work/profile/Cookies','.env','.env.production','ops/server.config.json','ops/runtime/node.exe','ops/my.local.json','ops/token.secret','ops/.git/config','deployment/server.py','docs/GITHUB.md','AGENTS.md'])assert.equal(classify(p),null,p);
  assert.deepEqual(classify('server.mjs'),{scope:'site',path:'server.mjs'});
  assert.deepEqual(classify('ops/scheduler.mjs'),{scope:'ops',path:'scheduler.mjs'});
  assert.deepEqual(classify('ops/server.config.example.json'),{scope:'ops',path:'server.config.example.json'});
});
test('source diff retains scope, detects removals and excludes production databases',()=>{
  const file=sha=>({sha,mode:'100644',type:'blob'});
  const before=new Map([['server.mjs',file('a')],['public/old.js',file('b')],['storage/library.sqlite.gz',file('c')],['ops/scheduler.mjs',file('d')]]);
  const after=new Map([['server.mjs',file('e')],['storage/library.sqlite.gz',file('f')],['ops/scheduler.mjs',file('g')]]);
  const site=changesBetween(before,after,'site');
  assert.deepEqual(site.map(x=>x.repositoryPath),['public/old.js','server.mjs']);
  assert.equal(site[0].target,null);
  assert.deepEqual(changesBetween(before,after,'ops').map(x=>x.path),['scheduler.mjs']);
});
test('a changed symlink cannot enter a deployment',()=>{
  assert.throws(()=>changesBetween(new Map(),new Map([['public/x',{sha:'x',mode:'120000',type:'blob'}]]),'site'),/link/);
});
test('GitHub file validation uses the actual Git blob identity',()=>{
  assert.equal(gitBlobSha1(Buffer.from('hello\n')),'ce013625030ba8dba906f756967f9e9ca394464a');
});

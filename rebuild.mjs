import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const source=path.resolve(process.argv[2]||path.join(root,'../DSA资料库'));
for(const script of ['import.mjs','enrich.mjs','ships-sync.mjs','industry-import.mjs','equipment-import.mjs','sandbox-import.mjs','cosmetics-import.mjs','posters-import.mjs','community-import.mjs']){const r=spawnSync(process.execPath,[path.join(root,script),source],{cwd:root,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}

for(const args of [['replace-world-sources.mjs'],['build-task-rewards.mjs','--write-db']]){const r=spawnSync(process.execPath,args,{cwd:root,stdio:'inherit'});if(r.status!==0)process.exit(r.status||1);}

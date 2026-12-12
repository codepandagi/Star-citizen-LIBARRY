import {copyFileSync,mkdirSync,mkdtempSync,renameSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {publicExtensionLibrary} from '../ccu-extension-data.mjs';
import {libraryFiles} from '../public/ccu-library-format.js';

const bridge=fileURLToPath(new URL('./',import.meta.url));
const root=path.resolve(bridge,'..');
const publicModules=[
 'rsi-sync.js','inventory-ui.js','inventory-model.js','inventory-view.js','fleet-planner-ui.js',
 'fleet-cost.js','fleet-report.js','fleet-user-wb.js','fleet-canvas.js','ccu-search.js','search-model.js','ships.js',
 'ccu-market.js','ship-price-history.js','ccu-price-draft.js','ccu-workbench.js','ccu-ticket-desk.js',
 'ccu-chain.js','ccu-stock-plan.js','ccu-chain-view.js','ccu-ship-art.js','ccu-ship-snapshot.js','ccu-library-format.js','ccu-library-sync.js','ship-price-series.js'
];
const bridgeFiles=[
 'manifest.json','background.js','dsa.js','rsi.js','scanner.js','使用说明.md',
 'inventory.html','inventory-page.js','inventory-page.css','inventory-worker.js','library-store.js'
];

const db=new DatabaseSync(path.join(root,'storage/library.sqlite'),{readOnly:true});
let library;
try{library=publicExtensionLibrary(root,db);}finally{db.close();}
const files=libraryFiles(library.records);

const work=path.join(root,'work');
mkdirSync(work,{recursive:true});
const output=mkdtempSync(path.join(work,'rsi-bridge-package-'));
mkdirSync(path.join(output,'public'));
mkdirSync(path.join(output,'data'));
for(const file of bridgeFiles)copyFileSync(path.join(bridge,file),path.join(output,file));
for(const file of publicModules)copyFileSync(path.join(root,'public',file),path.join(output,'public',file));
mkdirSync(path.join(output,'offline-assets'));
for(const url of Object.keys(library.index.images)){
 copyFileSync(path.join(root,'public',url),path.join(output,url));
}
for(const file of ['style.css','theme.css','revision-ui.css','appearance.css','ccu-market.css','inventory.css','fleet-planner.css'])copyFileSync(path.join(root,'public',file),path.join(output,file));
copyFileSync(path.join(root,'fleet-planner.mjs'),path.join(output,'fleet-planner.mjs'));
for(const [key,value] of Object.entries({...files,index:library.index})){
 const name=key==='market'?'secondary-market':key;
 writeFileSync(path.join(output,'data',name+'.json'),JSON.stringify(value));
}
if(process.argv.includes('--zip')){
 const archive=output+'.zip';
 // Sorted entries, UTF-8 names and fixed timestamps give identical inputs an identical download.
 execFileSync(process.platform==='win32'?'python':'python3',['-c',`
import sys, zipfile
from pathlib import Path
root, archive = map(Path, sys.argv[1:])
with zipfile.ZipFile(archive, 'x') as package:
    for file in sorted(root.rglob('*')):
        if file.is_file():
            entry = zipfile.ZipInfo(file.relative_to(root).as_posix())
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            package.writestr(entry, file.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
`,output,archive]);
 renameSync(archive,path.join(root,'public','rsi-bridge.zip'));
}
console.log(output);

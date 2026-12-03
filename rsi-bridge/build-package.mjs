import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {withArchivedInventoryModels} from '../ccu-prices.mjs';
import {applyCatalogShipPrices,readShipPriceChanges} from '../ship-price-changes.mjs';

const bridge=fileURLToPath(new URL('./',import.meta.url));
const root=path.resolve(bridge,'..');
const publicModules=[
 'rsi-sync.js','inventory-ui.js','inventory-model.js','inventory-view.js','fleet-planner-ui.js',
 'fleet-cost.js','fleet-report.js','fleet-user-wb.js','ccu-search.js','search-model.js','ships.js'
];
const bridgeFiles=[
 'manifest.json','background.js','dsa.js','rsi.js','scanner.js','使用说明.md',
 'inventory.html','inventory-page.js','inventory-page.css','inventory-worker.js'
];

const db=new DatabaseSync(path.join(root,'storage/library.sqlite'),{readOnly:true});
let directory;
try{
 const catalog=withArchivedInventoryModels(JSON.parse(db.prepare("SELECT value FROM ccu WHERE key='catalog'").get().value));
 directory=applyCatalogShipPrices(catalog,readShipPriceChanges(root));
}finally{
 db.close();
}
const readSource=name=>JSON.parse(readFileSync(path.join(root,'sources',name),'utf8'));
const review=readSource('ccu-official-review.json');
const {ships:flightMilestones}=readSource('ccu-flight-milestones.json');
const {checked_at,scope,records}=review;
const ships=directory.ships.map(({id,name,zh,msrp,manufacturer,status,upgradeable})=>({
 id,name,zh,msrp,manufacturer,status,upgradeable
}));
const officialOffers=[...(review.officialOffers||[]),...(review.historicalOffers||[])];

const work=path.join(root,'work');
mkdirSync(work,{recursive:true});
const output=mkdtempSync(path.join(work,'rsi-bridge-package-'));
mkdirSync(path.join(output,'public'));
mkdirSync(path.join(output,'data'));
for(const file of bridgeFiles)copyFileSync(path.join(bridge,file),path.join(output,file));
for(const file of publicModules)copyFileSync(path.join(root,'public',file),path.join(output,'public',file));
for(const file of ['inventory.css','fleet-planner.css'])copyFileSync(path.join(root,'public',file),path.join(output,file));
copyFileSync(path.join(root,'fleet-planner.mjs'),path.join(output,'fleet-planner.mjs'));
writeFileSync(path.join(output,'data/catalog.json'),JSON.stringify({
 date:directory.date,ships,officialOffers,flightMilestones
}));
writeFileSync(path.join(output,'data/evidence.json'),JSON.stringify({checked_at,scope,records}));
console.log(output);

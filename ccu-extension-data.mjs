import {createHash} from 'node:crypto';
import {readFileSync,statSync} from 'node:fs';
import path from 'node:path';
import {additionalUpgradeModels,enrichShipSales,manufacturerZh,planningShipCatalog,upgradePlanningObservations,withDatedUpgradeHistory} from './ccu-prices.mjs';
import {readShipPriceChanges} from './ship-price-changes.mjs';
import {applyOfficialPlanningCatalog,readOfficialShipObservations,readOfficialShipNotes} from './official-ship-observations.mjs';
import {readPriceHistorySources,shipHistoryDirectory} from './ship-price-history.mjs';
import {cachedShipThumbnail} from './offline.mjs';
import {canonical,libraryRecords,shipRecord} from './public/ccu-library-format.js';

const hash=value=>createHash('sha256').update(value).digest('hex');

export function publicExtensionLibrary(root,db,imageCache=new Map()){
  const json=file=>JSON.parse(readFileSync(path.join(root,'sources',file),'utf8'));
  const original=JSON.parse(db.prepare("SELECT value FROM ccu WHERE key='catalog'").get().value);
  const prices=readShipPriceChanges(root),official=readOfficialShipObservations(root),notes=readOfficialShipNotes(root);
  const catalog=planningShipCatalog(original,prices,additionalUpgradeModels(),official,notes);
  const directory=applyOfficialPlanningCatalog(enrichShipSales(db,catalog,prices),official,notes);
  const history=shipHistoryDirectory(db,catalog.ships,readPriceHistorySources(root));
  const review=json('ccu-official-review.json'), {ships:flightMilestones}=json('ccu-flight-milestones.json');
  const assets=json('offline-assets.json');
  const ships=directory.ships.map(ship=>shipRecord(ship,cachedShipThumbnail(root,ship.thumbnail,assets),manufacturerZh(ship.manufacturer)));
  const records=libraryRecords({catalog:{date:directory.date,ships,flightMilestones,upgradeObservations:upgradePlanningObservations(),officialOffers:review.officialOffers||[]},
    history,market:json('secondary-market.json'),evidence:{checked_at:review.checked_at,scope:review.scope,records:review.records,historicalOffers:withDatedUpgradeHistory(review.historicalOffers||[])}});
  const images={};
  for(const url of new Set(ships.map(ship=>ship.thumbnail).filter(Boolean))){
    const file=path.join(root,'public',url),stat=statSync(file),tag=stat.size+':'+stat.mtimeMs+':'+stat.ctimeMs;
    if(imageCache.get(url)?.tag!==tag)imageCache.set(url,{tag,hash:hash(readFileSync(file))});
    images[url]=imageCache.get(url).hash;
  }
  for(const url of imageCache.keys())if(!Object.hasOwn(images,url))imageCache.delete(url);
  const index={schema:1,records:Object.fromEntries([...records].map(([key,v])=>[key,hash(canonical(v))])),images};
  index.revision=hash(canonical(index));
  return {index,records};
}

// A reader can finish fetching a manifest's records even if another check has
// just published a new generation. Older generations return 409 and can retry.
export function extensionDataFeed(build,now=Date.now){
  let current,previous,checked=0;
  return function serve(req,res,url){
    const send=(status,body,headers={})=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff',...headers});
      res.end(body==null?undefined:JSON.stringify(body));
    };
    if(req.method!=='GET')return send(405,{error:'仅支持读取'},{Allow:'GET'});
    if(!current||now()-checked>=15000){
      const next=build();
      if(next.index.revision!==current?.index.revision){previous=current;current=next;}
      checked=now();
    }
    const revision=url.searchParams.get('rev');
    if(revision===null){
      const etag='"'+current.index.revision+'"';
      if(req.headers['if-none-match']===etag)return send(304,null,{ETag:etag});
      return send(200,current.index,{ETag:etag});
    }
    const snapshot=[current,previous].find(entry=>entry?.index.revision===revision);
    if(!snapshot)return send(409,{error:'目录版本已更新，请重新检查'});
    const keys=(url.searchParams.get('keys')||'').split(',');
    if(keys.length>40||keys.some(key=>!snapshot.records.has(key)))return send(400,{error:'记录无效'});
    return send(200,{revision,records:Object.fromEntries(keys.map(key=>[key,snapshot.records.get(key)]))});
  };
}

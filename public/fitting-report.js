import {recalculateShip} from './fitting-model.js';
import {planPower,powerGroupName} from './power-model.js';
import {planSignatures} from './signature-model.js';
const finite=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
export function fittingReport(ship,slots,replacements={},settings={},mode='shields'){
 const fitting=recalculateShip(ship,slots,replacements),power=planPower(ship,slots,replacements,settings),signals=planSignatures(ship,power,{mode});
 const constraints=[];
 for(const [id,item] of Object.entries(replacements))if(!power.components.some(c=>c.id===id&&c.item===item))constraints.push({label:'挂点不兼容：'+id,level:'invalid'});
 if(power.budget.deficit>1e-6)constraints.push({label:'请求电力超出 '+power.budget.deficit.toFixed(2)+' 格',level:'reduce'});
 for(const g of power.groups)if(g.pool!=null&&g.pool>=0&&g.requested>g.pool+1e-6)constraints.push({label:powerGroupName(g.type)+'资源池超限',level:'reduce'});
 for(const c of power.components)if(c.enabled&&!c.standby&&c.requested>0&&c.operational===false)constraints.push({label:c.name+' 未达到启动供电条件',level:'invalid'});
 if(!power.budget.complete)constraints.push({label:'部分供电参数待核验',level:'unknown'});
 const status=constraints.some(c=>c.level==='invalid')?'不可行':constraints.some(c=>c.level==='reduce')?'需降级':constraints.length?'需核验':'可行';
 const sources=[...new Set([ship.source_url,...power.components.map(c=>c.item?.source_url),...power.sources].filter(Boolean))];
 const metrics=[...signals.metrics,...power.metrics];
 return {ship:ship.zh||ship.name,version:ship.game_version||ship.raw?.version||null,snapshot:ship.snapshot_date||ship.dataset_date||ship.raw?.snapshot_date||null,source:'https://api.star-citizen.wiki/',sources,mode,fitting,power,signals,metrics,status,constraints,warnings:[...power.warnings,...signals.warnings,'热负载未建模；结论仅针对已收录的挂点与电力约束，不代表热稳态可行性。']};
}

export function fittingQualityBreakdown(report,ship,slots,replacements,settings){
 const tuned=Object.entries(replacements).filter(([,item])=>item.quality?.changes?.length);
 if(!tuned.length)return new Map();
 const neutral={...replacements};
 for(const [id,item] of tuned){
  const profile=structuredClone(item.profile);
  // One property can receive multiple factors. Reverse in application order.
  for(const {path,base} of [...item.quality.changes].reverse()){
   const keys=path.split('.');
   const property=keys.pop();
   const parent=keys.reduce((node,key)=>node[key],profile);
   parent[property]=base;
  }
  neutral[id]={...item,profile};
 }
 const neutralReport=fittingReport(ship,slots,neutral,settings,report.mode);
 return new Map(report.metrics.flatMap(metric=>{
  const baseMetric=neutralReport.metrics.find(m=>m.id===metric.id);
  const base=finite(baseMetric?.value),value=finite(metric.value);
  if(base==null||value==null||Math.abs(value-base)<1e-6)return [];
  return [[metric.id,{base,delta:value-base,complete:baseMetric.complete&&metric.complete}]];
 }));
}
export function compareReports(a,b){return b.metrics.map(m=>{const previous=a?.metrics.find(v=>v.id===m.id);const av=finite(previous?.value),bv=finite(m.value);return {...m,a:av,b:bv,delta:av!=null&&bv!=null?bv-av:null,changed:av!==bv||previous?.complete!==m.complete,aComplete:previous?.complete===true};});}
export function compareCSV(a,b){const quote=v=>'"'+String(v??'未收录').replaceAll('"','""')+'"';const rows=[['属性','单位','配置 A','配置 B','变化 B-A','A 完整计算','B 完整计算','工况','版本','快照日期','来源'],...compareReports(a,b).map(m=>[m.label,m.unit,m.a,m.b,m.delta,m.aComplete?'是':'否',m.complete?'是':'否',b.mode,b.version,b.snapshot,b.source])];return '\uFEFF'+rows.map(r=>r.map(quote).join(',')).join('\r\n');}

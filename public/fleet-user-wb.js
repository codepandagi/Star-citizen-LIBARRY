export const USER_WB_KEY='dsa-fleet-user-wb-v1';

export function customUpgradeCandidate(model,{type='WB',side,from,to}={}){
 if(!model||!Number.isFinite(model.msrp)||model.msrp<=0||model.msrp>=1000||type==='CCU'&&model.upgradeable===false)return false;
 if(side==='from'&&to?.msrp>0)return model.msrp<to.msrp;
 if(side==='to'&&from?.msrp>0)return model.msrp>from.msrp;
 return true;
}

function userUpgrade(catalog,{id,from,to,price},type){
 const a=catalog.ships.find(s=>String(s.id)===String(from)),b=catalog.ships.find(s=>String(s.id)===String(to));
 if(!a||!b||!Number.isFinite(a.msrp)||!Number.isFinite(b.msrp)||!(a.msrp>0&&b.msrp>a.msrp))throw Error('目标船目录价必须高于起点船目录价');
 if(a.msrp>=1000||b.msrp>=1000)throw Error('原价达到或超过 $1,000 的船只不支持 CCU 叠船');
 if(price===null||price===undefined||typeof price==='string'&&!price.trim()||!Number.isFinite(Number(price))||Number(price)<0||Number(price)>100000)throw Error('请填写有效的 '+type+' 成本');
 const amount=Math.round(Number(price)*100)/100;
 if(type==='WB'&&amount>Math.round((b.msrp-a.msrp)*100)/100)throw Error('WB 成本不能高于该方向的普通升级差额');
 return {id:String(id||'user-wb-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))),from:String(a.id),to:String(b.id),price:amount,quantity:1,kind:'user',source:'user',type,isUpgrade:true,availableNow:false};
}

export function userWB(catalog,row){return {...userUpgrade(catalog,row,'WB'),owned:true};}

export function userPlannerQuotes(catalog,rows){
 if(!Array.isArray(rows))return [];
 return rows.slice(0,100).flatMap((row,index)=>{
  if(!['WB','CCU'].includes(row?.type))return [];
  // Entries saved by earlier versions may no longer match the current catalog.
  try{return [userUpgrade(catalog,{...row,id:'user-quote-'+index},row.type)];}catch{return [];}
 });
}

export function reviewUserWB(catalog,storage){
 let rows;try{storage??=globalThis.localStorage;rows=JSON.parse(storage.getItem(USER_WB_KEY)||'[]');}catch{return {valid:[],unresolved:[],rows:[],unreadable:true};}
 if(!Array.isArray(rows))return {valid:[],unresolved:[],rows:[],unreadable:true};
 const valid=[],unresolved=[],seen=new Set();
 for(const [index,row] of rows.entries()){
  try{
   const item=userWB(catalog,row);
   if(seen.has(item.id))throw Error('自定义记录标识重复');
   if(valid.length>=100)throw Error('超过 100 条可用自定义记录的限制');
   seen.add(item.id);valid.push(item);
  }catch(error){unresolved.push({index,row,reason:error.message});}
 }
 return {valid,unresolved,rows};
}

export function loadUserWB(catalog,storage){return reviewUserWB(catalog,storage).valid;}

export function saveUserWB(catalog,rows,storage,{replacedUnresolvedIndex=null,replacedUnresolvedRow}={}){
 storage??=globalThis.localStorage;
 const values=rows.filter(r=>r.kind==='user').map(r=>userWB(catalog,r));
 if(values.length>100)throw Error('最多保存 100 条自定义 WB');
 const previous=reviewUserWB(catalog,storage);
 if(previous.unreadable)throw Error('原自定义记录暂时无法读取，请先核对本机保存数据');
 if(replacedUnresolvedIndex!==null&&replacedUnresolvedRow!==undefined){
  const original=previous.unresolved.find(row=>row.index===replacedUnresolvedIndex);
  if(!original||JSON.stringify(original.row)!==JSON.stringify(replacedUnresolvedRow))throw Error('原自定义记录已变更，请重新载入后修正');
 }
 const retained=previous.unresolved.filter(row=>row.index!==replacedUnresolvedIndex).map(({row})=>row);
 const saved=[...values.map(({id,from,to,price})=>({id,from,to,price})),...retained];
 if(saved.length>Math.max(100,previous.rows.length))throw Error('本机已有 100 条自定义记录，请先修正待核记录');
 storage.setItem(USER_WB_KEY,JSON.stringify(saved));
 return values;
}

export const DEFAULT_WB_HISTORY_START='2025-01-01';
const shanghaiDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
const validDay=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
export function fleetHistoryRange({historyStart,historyEnd}={},now=Date.now()){
 const start=historyStart==null||historyStart===''?DEFAULT_WB_HISTORY_START:historyStart;
 const end=historyEnd==null||historyEnd===''?shanghaiDay.format(now):historyEnd;
 if(!validDay(start)||!validDay(end))throw Error('历史范围日期无效');
 if(start>end)throw Error('历史范围起始日期晚于结束日期');
 return {historyStart:start,historyEnd:end};
}

function historicalSaleDay(row){
 const date=String(row?.sale_date||row?.sale_start_at||'').slice(0,10);
 if(!validDay(date))return null;
 if(row.sale_end_at){const end=String(row.sale_end_at).slice(0,10);if(!validDay(end)||end<date)return null;}
 return date;
}
export function historicalInRange(row,start,end){
 const date=historicalSaleDay(row);
 return date!==null&&date>=start&&date<=end;
}
export function historyPricingType(row){
 return ['WB','CCU'].includes(row.type)?row.type:['WB','CCU'].includes(row.pricing_type)?row.pricing_type:null;
}
export function historyDirectionKey(row){
 const type=historyPricingType(row);
 return type?String(row.from)+'>'+String(row.to)+':'+type:null;
}
export function historyOfferLabel(row){
 const type=historyPricingType(row);
 const label=type==='WB'?'历史 WB':type==='CCU'?'历史普通 CCU':'历史升级参考';
 const date=historicalSaleDay(row);
 const stage=row.kind==='history'&&(row.flightStage==='pre-flight'?'可飞前历史报价':row.flightStage==='post-flight'?'可飞后历史报价':date&&date===row.flightMilestone?.firstLiveDate?'首飞当日，先后未核实':'');
 return stage?[label,stage,date].filter(Boolean).join(' · '):label;
}
export function flightPlanTags(solution,comparison){
 const stages=new Set(solution.routes.flatMap(route=>route.edges).filter(edge=>edge.kind==='history').map(edge=>edge.flightStage));
 const tags=[];
 if(stages.has('pre-flight'))tags.push('含可飞前历史报价');
 if(stages.has('post-flight'))tags.push('含可飞后历史报价');
 if(comparison?.alternativeSolutionId===solution.id&&!stages.has('pre-flight'))tags.push('避开可飞前旧价');
 return tags;
}
export function flightPriceNote(comparison){
 if(!comparison)return '';
 const note='可飞前旧价仅供历史参考，未持有对应升级包时不能按旧价计作可购。';
 if(comparison.alternativeSolutionId)return note+' 可对照避开已核实可飞前旧价的方案。';
 return note+(comparison.searchComplete?' 本次未找到避开旧价的完整路线。':' 避开旧价的路线比较尚未完成。');
}
export function historyDateRanges(rows=[],bounds={},now=Date.now()){
 const {historyStart,historyEnd}=fleetHistoryRange(bounds,now),ranges=new Map();
 for(const row of rows){
  if(row.kind!=='history'||!historicalInRange(row,historyStart,historyEnd))continue;
  const key=historyDirectionKey(row);if(!key)continue;
  const date=historicalSaleDay(row),old=ranges.get(key);
  ranges.set(key,{first:old&&old.first<date?old.first:date,last:old&&old.last>date?old.last:date});
 }
 return ranges;
}

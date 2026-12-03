const num=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const armorFactor=(armor,key)=>num(armor?.['signal_'+key])??num(armor?.signal_multiplier?.[key])??num(armor?.signal_multipliers?.[key]);
const near=(a,b)=>Math.abs(a-b)<=Math.max(2,Math.abs(b)*0.01);
const changed=c=>c.enabled===false||c.operational===false||c.partial||['emission','power_plant','cooler','resource_network'].some(k=>JSON.stringify(c.profile?.[k])!==JSON.stringify(c.original?.[k]));
const emission=(profile,key)=>num(profile?.emission?.[key]);

/** Rated, source-reconciled signature envelope. Not an in-game thermal/time simulation. */
export function planSignatures(ship,power={},options={}){
 const raw=ship?.raw||{},components=Array.isArray(power)?power:power.components||[],mode=options.mode==='quantum'?'quantum':'shields';
 const signature=raw.signature||{},warnings=[],breakdown=[];
 const baselineEM=num(signature['em_'+mode])??num(mode==='quantum'?raw.emission?.em_max:raw.emission?.em_idle);
 const baselineIR=num(signature['ir_'+mode])??num(raw.emission?.ir);
 const originalArmor=raw.armor||{},armorComponent=components.find(c=>c.type==='Armor'),selectedArmor=armorComponent?.profile?.armor||originalArmor;
 const oldEMFactor=armorFactor(originalArmor,'electromagnetic'),newEMFactor=armorFactor(selectedArmor,'electromagnetic');
 let emLow=baselineEM,emHigh=baselineEM,emComplete=baselineEM!=null,emChanged=false;
 const grouped=new Map();
 for(const c of components){if(!grouped.has(c.type))grouped.set(c.type,[]);grouped.get(c.type).push(c);}
 const sourceGroups=signature['em_groups_'+mode]||{};
 for(const [type,group] of grouped){
  const source=num(sourceGroups[type]);
  if((type==='QuantumDrive'&&mode==='shields')||(type==='Shield'&&mode==='quantum'&&source==null))continue;
  const before=group.map(c=>emission(c.original,'em_max'));
  const known=before.every(v=>v!=null),stock=known?before.reduce((a,b)=>a+b,0):null;
  // Validate the original contribution against the ship's own grouped signature first.
  const reconciled=source!=null&&stock!=null&&oldEMFactor!=null&&near(stock*oldEMFactor,source);
  let groupLow=0,groupHigh=0,complete=true;
  for(const c of group){
   const off=c.enabled===false||c.operational===false;
   const low=off?0:emission(c.profile,'em_min'),high=off?0:emission(c.profile,'em_max');
   const partial=!!c.partial;
   breakdown.push({id:c.id,type,name:c.name,enabled:!off,em_min:low,em_max:high,ir_rated:emission(c.profile,'ir'),reconciled,partial});
   if(low==null||high==null){complete=false;continue;}
   groupLow+=low;groupHigh+=high;
   if(partial)complete=false;
  }
  if(type==='PowerPlant'){
   // Plants respond to shared load; there is no verified plant-load split in this extract.
   if(group.some(changed)||components.some(c=>c.type!=='PowerPlant'&&changed(c))){emComplete=false;warnings.push('发电机电磁信号随负载分摊变化，缺少已核验的分摊算法；保留原始发电机贡献。');}
   continue;
  }
  if(!reconciled){if(group.some(changed)){emComplete=false;warnings.push(type+' 的原装电磁贡献不能与飞船分组核对；此组保留基线。');}continue;}
  if(group.some(c=>c.enabled!==false&&c.operational!==false&&(emission(c.profile,'em_max')==null||emission(c.profile,'em_min')==null))){emComplete=false;continue;}
  if(emLow!=null)emLow+=groupLow*oldEMFactor-source;
  if(emHigh!=null)emHigh+=groupHigh*oldEMFactor-source;
  emChanged ||= group.some(changed);
  emComplete &&= complete;
 }
 if(oldEMFactor!=null&&newEMFactor!=null&&oldEMFactor>0&&newEMFactor!==oldEMFactor){
  if(emLow!=null)emLow*=newEMFactor/oldEMFactor;if(emHigh!=null)emHigh*=newEMFactor/oldEMFactor;
  emChanged=true;emComplete=false;warnings.push('护甲电磁信号倍率按原装与所选倍率之比估算，未模拟环境遮蔽。');
 }
 if(power.budget?.deficit>0){emComplete=false;warnings.push('当前请求超出供电预算，电磁区间代表请求配置而非已求解的实际供电。');}
 const sourcePowerChanged=(power.groups||[]).some(group=>group.sourceControl&&(group.allocated==null||group.allocated+1e-6<group.limit));
 if(sourcePowerChanged){emComplete=false;warnings.push('部分供电组只有额定功耗资料，调整后的电磁信号保留来源参考。');}
 const activeChanges=components.some(changed)||sourcePowerChanged;
 const oldIRFactor=armorFactor(originalArmor,'infrared'),newIRFactor=armorFactor(selectedArmor,'infrared');
 let ir=baselineIR,irComplete=baselineIR!=null&&!activeChanges;
 if(oldIRFactor!=null&&newIRFactor!=null&&oldIRFactor>0&&oldIRFactor!==newIRFactor){if(ir!=null)ir*=newIRFactor/oldIRFactor;irComplete=false;}
 if(activeChanges)warnings.push('红外保留来源基线；部件发热、冷却、环境与余热具有时间变化，不能由开关或功率比例即时推得。');
 const axes=Object.fromEntries(['length','width','height'].map(k=>[k,num(raw.cross_section?.[k])]));
 const oldCSFactor=armorFactor(originalArmor,'cross_section'),newCSFactor=armorFactor(selectedArmor,'cross_section');
 const csRatio=oldCSFactor!=null&&newCSFactor!=null&&oldCSFactor>0?newCSFactor/oldCSFactor:1;
 const csChanged=csRatio!==1;
 const crossSection=Object.fromEntries(Object.entries(axes).map(([k,v])=>[k,v==null?null:v*csRatio]));
 const csBase=num(raw.cross_section_max)??(Object.values(axes).some(v=>v!=null)?Math.max(...Object.values(axes).filter(v=>v!=null)):null);
 if(csChanged)warnings.push('CS 按护甲信号倍率比估算；这不改变飞船物理尺寸，观察方向和遮挡尚未模拟。');
 const safe=v=>v==null?null:Math.max(0,v),metric=(id,label,base,value,complete,note)=>({id,label,base,value:safe(value),delta:base!=null&&value!=null?value-base:null,unit:'信号值',complete,note});
 const metrics=[
  metric('ir','IR 红外参考',baselineIR,ir,irComplete,'来源工况基线；不是实时温度或即时热稳态模拟。'),
  metric('em_min','EM 额定区间下限',baselineEM,emLow,emComplete,'可核对组件的额定最小贡献区间；不是当前瞬时值。'),
  metric('em_max','EM 额定区间上限',baselineEM,emHigh,emComplete,'可核对组件的额定最大贡献区间；发电机贡献保留来源基线。'),
  metric('cs','CS 最大方向参考',csBase,csBase==null?null:csBase*csRatio,csBase!=null&&!csChanged,'方向截面信号参考，电源开关不改变船体几何。')
 ];
 const ratedIR=components.map(c=>({id:c.id,name:c.name,before:emission(c.original,'ir'),after:emission(c.profile,'ir'),enabled:c.enabled!==false&&c.operational!==false}));
 return {mode,metrics,em:{baseline:baselineEM,min:safe(emLow),max:safe(emHigh),complete:emComplete,changed:emChanged},ir:{baseline:baselineIR,value:safe(ir),complete:irComplete,rated_components:ratedIR},cross_section:{base:axes,values:crossSection,multiplier_ratio:csRatio,complete:!csChanged},breakdown,warnings:[...new Set(warnings)],notes:[
  'EM先将原装组件最大值乘船体信号倍率，与飞船同工况分组贡献复核；只有吻合的分组才参与差分。',
  '来源em_idle/em_max分别可能代表护盾/量子工况，不将两者直接当成同一工况的最小最大值。',
  '本模块不把em_per_segment用于缺少负载分配证据的发电机，也不把关闭冷却器解释为IR即时归零。'
 ],sources:['https://robertsspaceindustries.com/en/comm-link/transmission/20263-Components-Power-Signatures','https://robertsspaceindustries.com/en/comm-link/engineering/14926-Design-Notes-Electronic-Warfare','https://api.star-citizen.wiki/']};
}
export const calculateSignatures=planSignatures;

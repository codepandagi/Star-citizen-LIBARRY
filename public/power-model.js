import {matchesSlot} from './slot-model.js';

const number = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const path = (object, key) => key.split('.').reduce((v, k) => v?.[k], object);
const nonnegative = value => Math.max(0, value);
const epsilon = 1e-6;
const passive = new Set(['Armor', 'FuelTank', 'QuantumFuelTank', 'Turret', 'MissileLauncher']);
const adjustableSourceGroups = new Set(['WeaponGun','TractorBeam','WeaponTractorBeam','LifeSupport','LifeSupportGenerator']);
const groupNames = {WeaponGun:'舰载武器',Shield:'护盾',QuantumDrive:'量子引擎',PowerPlant:'发电机',Cooler:'冷却器',Radar:'雷达',FlightController:'飞行控制器',LifeSupport:'生命维持',LifeSupportGenerator:'生命维持',TractorBeam:'牵引光束',WeaponTractorBeam:'牵引光束',Armor:'护甲',Turret:'炮架'};
export const powerGroupName = type => groupNames[type] ?? type;
const sourceNotes = [
 '初始分配按每艘船的额定值与上限估算。游戏原装电源档的逐组分配待核实。',
 '只有整组功耗资料的武器、牵引及生命维持可调节整组预算，部分供电的组件状态待核验。',
 '飞行控制器沿用同版中文类型名称「引擎」，供电仍采用已有组件资料。',
 '来源预留计入供电预算。预算优先分配启动用量，手动请求在同等条件下优先。护盾池限制同时供电的组件数。',
 '游戏内模式、供电优先级和中继尚未模拟。',
 '部分供电显示额定性能参考。热、护盾衰减和雷达探测距离需要额外数据。'
];

function powerLimits(profile) {
 const network = profile?.resource_network;
 const state = network?.states?.find(s => s.name === 'Online') || network?.states?.[0];
 const consumption = state?.deltas?.find(d => d.resource === 'Power' && ['Consumption','Conversion'].includes(d.type));
 const generator = state?.deltas?.find(d => d.resource === 'Power' && d.type === 'Generation');
 // Some source usage fields repeat generator output instead of consumption.
 if (generator && !consumption) return {min:0,max:0,state,generator};
 const rate = number(consumption?.rate), fraction = number(consumption?.minimum_fraction);
 return {state,generator,max:number(network?.usage?.power?.max) ?? rate,
  min:number(network?.usage?.power?.min) ?? (rate != null && fraction != null ? rate * fraction : null)};
}

/** Preview the given group total without changing any component's on/off state. */
export function distributePower(components, total) {
 const enabled = components.filter(c => c.enabled && !c.standby && c.max > 0);
 const allocations = new Map(enabled.map(c => [c.id,0]));
 let remaining = nonnegative(total);
 for (const limit of ['min','max']) {
  for (const c of enabled) {
   const previous = allocations.get(c.id);
   const added = Math.min(remaining, nonnegative(Math.min(c.max,c[limit] ?? 0) - previous));
   allocations.set(c.id,previous+added);
   remaining -= added;
  }
 }
 return allocations;
}

function generatorOutput(profile) {
 return number(profile?.power_plant?.power_segment_generation) ?? number(powerLimits(profile).generator?.rate);
}

function generationFromPlants(plants) {
 if (plants.some(plant => plant.output == null)) return null;
 const active = plants.filter(plant => plant.output > 0);
 if (active.length <= 1) return Math.round(active[0]?.output ?? 0);
 if (active.some(plant => plant.size == null)) return null;
 // The upstream extraction combines averaged per-plant outputs with a size bonus.
 return active.reduce((sum,plant) => sum + Math.round(plant.output/active.length) + (active.length-1)*plant.size,0);
}

function allowedSlots(group, slots) {
 return group.poolCount == null ? slots : slots.slice(0,group.poolCount);
}

/** Pure planning calculation. Settings allocation is a requested number of power segments. */
export function planPower(ship, slots = [], replacements = {}, settings = {}) {
 const raw = ship?.raw || {}, warnings = [], rejected = [];
 const components = slots.flatMap(slot => {
  let item = slot.current;
  if (replacements[slot.id]) {
   if (matchesSlot(slot, replacements[slot.id]).match) item = replacements[slot.id];
   else rejected.push(slot.id);
  }
  if (!item) return [];
  const profile = item.profile || {}, original = slot.current?.profile || {};
  const {min,max,state} = powerLimits(profile);
  const setting = settings[slot.id] || {}, enabled = setting.enabled !== false;
  return [{id:slot.id, type:slot.type, path:slot.path, name:item.zh || item.name || slot.type,
   enabled, min, max,
   known:(max != null && (max === 0 || min != null)) || passive.has(slot.type),
   generation:slot.type==='PowerPlant' && enabled ? generatorOutput(profile) : 0,
   power_ranges:(state?.power_ranges || []).filter(r => r.register_range && number(r.start) != null && number(r.modifier) != null),
   item, profile, original, slot}];
 });
 const generationBase = number(raw.power?.generation_segments);
 const plants = components.filter(c => c.type === 'PowerPlant');
 let generation = generationBase;
 if (plants.some(c => !c.enabled || c.item !== c.slot.current)) {
  const stock = generationFromPlants(plants.map(c => ({output:generatorOutput(c.original),size:number(c.slot.current?.size)})));
  generation = stock != null && generationBase != null && Math.abs(stock-generationBase) <= epsilon
   ? generationFromPlants(plants.map(c => ({output:c.generation,size:number(c.item.size)}))) : null;
 }
 const generationComplete = generation != null;
 const groupsMap = new Map();
 function getGroup(type) {
  if (!groupsMap.has(type)) {
   const source = raw.power_pools?.[type], size = number(source?.size);
   // The source folds poolSize (power segments) and maxItemCount into one field.
   const pool = size != null && size >= 0 && (type === 'WeaponGun' || source?.type === 'FixedPowerPool') ? size : null;
   const poolCount = Number.isInteger(size) && size >= 0 && (type === 'Shield' || source?.type === 'DynamicPowerPool') ? size : null;
   groupsMap.set(type,{type,fixed:0,slots:[],pool,poolCount});
  }
  return groupsMap.get(type);
 }
 for (const c of components) {
  getGroup(c.type).slots.push(c);
 }
 // Reserve the source contribution of systems absent from the selectable slots.
 for (const [type, demand] of Object.entries(raw.power?.used_segments_grouped || {})) {
  if (number(demand) == null) continue;
  const group = getGroup(type);
  const stock = allowedSlots(group,group.slots.filter(c => c.slot.current)).reduce((sum,c) => sum + (powerLimits(c.original).max ?? 0),0);
  group.fixed = nonnegative(demand - stock);
 }
 const capacity = (group,slots) => {
  const maximum = slots.reduce((sum,c) => sum + (c.max ?? 0),0) + group.fixed;
  return group.pool != null && group.pool >= 0 ? Math.min(maximum,group.pool) : maximum;
 };
 const peak = [...groupsMap.values()].reduce((sum,g) => sum + capacity(g,allowedSlots(g,g.slots)),0);
 const useMinimum = generationComplete && peak > generation + epsilon;
 const groups = [...groupsMap.values()].map(g => {
  const active = allowedSlots(g,g.slots.filter(c => c.enabled));
  const limit = capacity(g,active);
  const sourceControl = !g.slots.length && limit > epsilon && adjustableSourceGroups.has(g.type) ? 'source:'+g.type : null;
  const sourceRequest = sourceControl ? Math.min(limit,nonnegative(number(settings[sourceControl]?.allocation) ?? g.fixed)) : g.fixed;
  const minimum = active.reduce((sum,c) => sum + (c.min ?? 0),0);
  const defaultTotal = useMinimum ? minimum : Math.max(minimum,limit - g.fixed);
  const defaults = distributePower(active,defaultTotal);
  for (const c of g.slots) {
   const standby = c.enabled && !active.includes(c);
   const choice = number(settings[c.id]?.allocation);
   const requested = !c.enabled || standby || choice === 0 ? 0 : c.max == null ? null
    : Math.min(c.max,nonnegative(choice ?? defaults.get(c.id) ?? 0));
   Object.assign(c,{standby,requested,manual:choice != null,allocation:requested === 0 ? 0 : null});
  }
  const requested = g.slots.reduce((sum,c) => sum + (c.requested ?? 0),sourceRequest);
  const maximum = g.slots.reduce((sum,c) => sum + (c.max ?? 0),g.fixed);
  return {type:g.type,fixed:g.fixed,pool:g.pool,poolCount:g.poolCount,requested,maximum,limit,sourceControl,sourceRequest,
   minimum:minimum+g.fixed,count:g.slots.length,enabled:active.length,
   complete:g.fixed <= epsilon && g.slots.every(c => c.known),components:g.slots.map(c => c.id)};
 });
 let remaining = generation;
 for (const group of groups) {
  const sourceAllocation = generationComplete ? Math.min(group.sourceRequest,group.limit,remaining) : group.sourceRequest > 0 ? null : 0;
  group.reserved = group.sourceControl ? 0 : sourceAllocation;
  const slots = groupsMap.get(group.type).slots;
  group.allocated = generationComplete || (sourceAllocation === 0 && slots.every(c => c.requested === 0)) ? sourceAllocation : null;
  if (generationComplete) remaining -= sourceAllocation;
 }
 if (generationComplete) {
  const outputGroups = new Map(groups.map(g => [g.type,g]));
  const load = components.filter(c => c.requested > 0).sort((a,b) => Number(b.manual)-Number(a.manual));
  for (const minimum of [true,false]) {
   for (const c of load) {
    const group = outputGroups.get(c.type), before = c.allocation ?? 0;
    const target = minimum ? Math.min(c.requested,c.min ?? 0) : c.requested;
    const added = Math.min(remaining,nonnegative(group.limit-group.allocated),nonnegative(target-before));
    c.allocation = before+added;
    group.allocated += added;
    remaining -= added;
   }
  }
  if (generation <= epsilon) for (const c of components) c.allocation = 0;
 }
 for (const group of groups) group.percent = group.allocated != null && group.maximum > 0 ? 100*group.allocated/group.maximum : null;
 for (const c of components) {
  const allocation = c.allocation;
  c.percent = allocation != null && c.max > 0 ? allocation / c.max * 100 : null;
  c.operational = passive.has(c.type) || (c.enabled && !c.standby && (c.max === 0 || c.type === 'PowerPlant'
   || (allocation == null ? null : allocation > epsilon && (c.min == null || allocation + epsilon >= c.min))));
  c.partial = c.enabled && !c.standby && allocation > epsilon && allocation + epsilon < c.max;
 }
 const requested = groups.reduce((sum,g) => sum + g.requested,0), deficit = generationComplete?nonnegative(requested-generation):null;
 const allocated = generationComplete ? groups.reduce((sum,g) => sum + g.allocated,0) : null;
 const overPool = groups.filter(g => g.pool != null && g.pool >= 0 && g.requested > g.pool + epsilon);
 if (deficit > epsilon) warnings.push('请求功率超过发电量。请先释放部分电力。');
 for (const g of overPool) warnings.push(powerGroupName(g.type)+' 请求功率超过资源池上限。');
 if (groups.some(g => !g.complete)) warnings.push('部分组件或固定系统缺少详细的供电参数。');
 if (rejected.length) warnings.push('已忽略不满足槽位约束的替换：'+rejected.join('、'));
 if (!generationComplete) warnings.push('发电总量待核实，供电分配暂缺。');
 const metrics = [], uncertainSupply = !generationComplete || deficit > epsilon || overPool.length > 0;
 function aggregate(id,label,base,unit,type,field,{pilot=false,physical=false}={}) {
  let value = number(base), complete = value != null, mapped = 0;
  const sourceWeapon = pilot && groups.find(g=>g.type===type && g.sourceControl);
  if (sourceWeapon && value != null && sourceWeapon.allocated === 0) {
   metrics.push({id,label,base:value,value:0,unit,complete:true,delta:-value});
   return;
  }
  const group = groupsMap.get(type);
  const stock = group ? new Set(allowedSlots(group,group.slots.filter(c => c.slot.current))) : null;
  for (const c of components.filter(c => c.type === type)) {
   if (pilot && (!/WeaponGun/.test(c.type) || /turret|pdc/i.test(c.path || '') || !(raw.weaponry?.fixed_weapons?.weapons || []).some(w => w.name === c.slot.current?.name))) continue;
   mapped++;
   const before = stock && !stock.has(c) ? 0 : number(path(c.original,field)), after = number(path(c.profile,field));
   const active = physical || c.operational !== false;
   if (before == null || (active && after == null)) {complete=false;continue;}
   if (value != null) value += (active ? after : 0) - before;
   if (!physical && (c.operational == null || (active && (c.partial || uncertainSupply)))) complete=false;
  }
  if (group?.poolCount != null && group.slots.length > group.poolCount) complete=false;
  if (sourceWeapon) complete=false;
  if (pilot && mapped < (raw.weaponry?.fixed_weapons?.weapons?.length || 0)) complete=false;
  metrics.push({id,label,base:number(base),value:value == null ? null : nonnegative(value),unit,complete,delta:value != null && number(base) != null ? value-base : null});
 }
 aggregate('dps','驾驶员爆发 DPS',raw.weaponry?.pilot_dps,'DPS','WeaponGun','vehicle_weapon.damage.burst',{pilot:true});
 aggregate('sustained_dps','驾驶员持续 DPS',raw.weaponry?.pilot_sustained_dps,'DPS','WeaponGun','vehicle_weapon.damage.sustained_60s',{pilot:true});
 aggregate('shield','可用护盾容量',raw.shield?.hp ?? raw.shield_hp,'HP','Shield','shield.max_health');
 aggregate('regen','护盾恢复',raw.shield?.regeneration,'HP/s','Shield','shield.regen_rate');
 aggregate('cooling','散热输出',raw.cooling?.generation_segments,'格','Cooler','cooler.coolant_segment_generation');
 aggregate('armor','护甲耐久',raw.armor?.health,'HP','Armor','armor.health',{physical:true});
 metrics.push({id:'health',label:'船体耐久',base:number(raw.health),value:number(raw.health),unit:'HP',complete:number(raw.health)!=null,delta:0});
 metrics.push({id:'power',label:'可用发电量',base:generationBase,value:generationComplete?generation:null,unit:'格',complete:generationComplete,delta:generationBase==null?null:generation-generationBase});
 const drives = components.filter(c => c.type === 'QuantumDrive');
 for (const [id,label,field,fallback,unit] of [
  ['quantum_speed','量子速度','drive_speed',raw.quantum?.quantum_speed,'m/s'],
  ['quantum_cooldown','量子冷却','cooldown_time',null,'秒'],
  ['quantum_spool','量子启动','spool_up_time',raw.quantum?.quantum_spool_time,'秒']]) {
  const drive=drives[0], base=number(path(drive?.original,'quantum_drive.standard_jump.'+field)) ?? number(fallback);
  const rated=number(path(drive?.profile,'quantum_drive.standard_jump.'+field)) ?? (drive?.item===drive?.slot.current?number(fallback):null);
  const value=drive?.operational === false ? (id==='quantum_speed'?0:null) : rated;
  metrics.push({id,label,base,value,unit,complete:drives.length<=1 && value!=null && (drive?.operational===false || (!drive?.partial&&!uncertainSupply&&drive?.operational!==null)),delta:value!=null&&base!=null?value-base:null});
 }
 const radars=components.filter(c => c.type==='Radar'), activeRadar=radars.filter(c=>c.operational!==false);
 const aimValues=activeRadar.map(c=>number(c.profile.radar?.aim_assist?.distance_max_assignment)).filter(v=>v!=null);
 metrics.push({id:'radar_range',label:'雷达探测距离',base:null,value:null,unit:'m',complete:false,delta:null,note:'需要目标信号与探测公式，未将瞄准辅助距离当成雷达范围。'});
 metrics.push({id:'aim_assist_range',label:'雷达瞄准辅助最远距离',base:null,value:!activeRadar.length&&radars.length?0:aimValues.length?Math.max(...aimValues):null,unit:'m',complete:radars.length===1&&(!activeRadar.length||aimValues.length===activeRadar.length)&&activeRadar.every(c=>c.operational===true&&!c.partial&&!uncertainSupply),delta:null});
 return {components,groups,metrics,budget:{generation,requested,allocated,available:remaining,deficit,unallocated:allocated == null ? null : nonnegative(requested-allocated),complete:generationComplete&&groups.every(g=>g.complete)},warnings,source_notes:[...sourceNotes],sources:[
  'https://robertsspaceindustries.com/en/comm-link/transmission/20263-Components-Power-Signatures',
  'https://robertsspaceindustries.com/en/comm-link/transmission/20935-Engineering-Gameplay-Guide',
  'https://robertsspaceindustries.com/en/comm-link/transmission/20972-Star-Citizen-Monthly-Report-November-December-2025',
  'https://github.com/octfx/ScDataDumper/blob/120a728639bdd1b06525a0f8574cb0e91d0fbf8d/src/Services/Vehicle/EmissionAggregator.php',
  'https://api.star-citizen.wiki/'
 ]};
}

import {distributePower,powerGroupName} from './power-model.js';

const e = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = value => value == null ? '未知' : Number(value.toFixed(2));
const epsilon = 1e-6;
const displayGroups = {
 WeaponGun:['武器',0],FlightController:['引擎',1],WheeledController:['引擎',1],Shield:['护盾',2],QuantumDrive:['量子',3],
 Radar:['信号·雷达',5],LifeSupport:['维生',6],LifeSupportGenerator:['维生',6],Cooler:['冷却',7],
 TowingBeam:['牵引光束',4],WeaponMining:['采矿激光器',4],SalvageHead:['打捞光束',4],
 EMP:['EMP',4],QuantumInterdictionGenerator:['量子干扰发生器',4]
};

function groupBoard(group, available) {
 const name = displayGroups[group.type]?.[0]??powerGroupName(group.type);
 const adjustable = Math.max(0,group.limit-(group.sourceControl ? 0 : group.fixed));
 const current = group.allocated == null ? null : group.allocated-(group.reserved ?? 0);
 const maxChoice = available == null || current == null ? null : Math.min(adjustable,current+available);
 const controlCount = Math.min(40,Math.ceil(adjustable-epsilon));
 const choices = Array.from({length:Math.max(0,controlCount)},(_,i) =>
  i === controlCount - 1 ? adjustable : i+1);
 const controls = choices.map((value,i) => {
  const previous = choices[i-1]??0;
  const lit = current != null && current > previous+epsilon;
  const topLit = lit && current <= value+epsilon;
  const next = topLit ? previous : value;
  const fill = lit ? Math.min(1,(current-previous)/(value-previous))*100 : 0;
  const label = `${name} ${next===0?'停止可调供电':'设为 '+fmt(next)+' 格'}`;
  const blocked = !topLit && (maxChoice == null || next > maxChoice+epsilon);
  const hint = !blocked ? label : maxChoice == null ? '发电预算待核验' : '请先释放电力';
  return `<button type="button" class="power-cell" data-power-group="${e(group.type)}" data-power-value="${value}" data-power-next="${next}" aria-pressed="${lit}" aria-label="${e(label)}" title="${e(hint)}" style="--power-fill:${fill.toFixed(2)}%"${blocked ? ' disabled' : ''}></button>`;
 });
 const value = group.allocated==null ? '待核验' : group.allocated<=epsilon ? '未供电' : fmt(group.allocated)+' / '+fmt(group.limit)+' 格';
 const reserve = group.reserved>epsilon ? '预留 '+fmt(group.reserved)+' 格' : '';
 const details = [group.type==='Radar'?'信号（雷达供电）':name,value,reserve,group.poolCount!=null?'最多 '+group.poolCount+' 个组件同时供电':''].filter(Boolean).join(' · ');
 return `<div class="power-group" data-power-panel="${e(group.type)}" title="${e(details)}"><strong>${e(name)}</strong><small>${value}</small><div class="power-cells">${controls.join('')}</div>${reserve?`<span class="power-reserve">${reserve}</span>`:''}</div>`;
}

export function powerBoard(data) {
 const {budget} = data;
 const groups = data.groups.filter(g => g.maximum > 0).sort((a,b)=>(displayGroups[a.type]?.[1]??4)-(displayGroups[b.type]?.[1]??4));
 const components = data.components.filter(c => c.max > 0 || c.type === 'PowerPlant');
 const over = budget.deficit > epsilon;
 const total = budget.allocated==null?'待核验':`${fmt(budget.allocated)} / ${fmt(budget.generation)} 格`;
 const remainder = budget.available == null ? '' : ` · 剩余 ${fmt(budget.available)}`;
 return `<section class="power-board power-board-tidy" aria-label="组件电源分配">
  <div class="power-board-heading"><h3>电源管理</h3><span data-power-budget>预算参考 · ${total}${remainder}</span></div>
  ${over?`<small class="power-warning">尚有 ${fmt(budget.deficit)} 格请求超出发电预算</small>`:''}
  <div class="power-groups">${groups.map(g => groupBoard(g,budget.available)).join('')}</div>
  ${components.length ? `<details class="power-components"><summary>组件开关 <small>${components.length} 项</small></summary>
   <div class="power-component-list"><div class="power-table-head"><span>开关</span><span>电量</span><span>组件</span><span>组件名称</span></div>
   ${components.map(c => `<div class="power-component">
    <button type="button" data-power-toggle="${e(c.id)}" aria-pressed="${c.enabled}" aria-label="切换 ${e(c.name)} 电源">${c.enabled ? '开' : '关'}</button>
    <span title="${e(c.path || '')}">${c.standby ? '待用' : c.type === 'PowerPlant' ? '+'+fmt(c.generation)+' 格' : c.allocation==null ? '待核验' : c.allocation<=epsilon ? '未供电' : fmt(c.allocation)+' 格'}</span>
    <span>S${e(c.item.size ?? '—')} · ${e(displayGroups[c.type]?.[0]??powerGroupName(c.type))}</span>
    <button class="power-component-name" type="button" data-power-slot="${e(c.id)}"${c.slot.editable === true ? '' : ' disabled'} title="${c.slot.editable === true ? '选择此槽位更换组件' : '来源固定槽位'}">${e(c.name)}</button>
   </div>`).join('')}</div></details>` : ''}
 </section>`;
}

export function connectPowerBoard(target,data,settings,update,selectSlot) {
 function refresh(button, selector, matches) {
  const focused = button === button.ownerDocument.activeElement;
  update();
  if (focused) [...target.querySelectorAll(selector)].find(matches)?.focus({preventScroll:true});
 }

 const components = new Map(data.components.map(c => [c.id,c]));
 target.querySelectorAll('[data-power-toggle]').forEach(button => button.onclick = () => {
  const id = button.dataset.powerToggle, component = components.get(id);
  settings[id] = {...settings[id],enabled:!component.enabled};
  refresh(button,'[data-power-toggle]',b => b.dataset.powerToggle === id);
 });
 target.querySelectorAll('[data-power-group]').forEach(button => button.onclick = () => {
  const {powerGroup:type,powerValue,powerNext} = button.dataset;
  const group = data.groups.find(g => g.type === type);
  const chosen = Number(powerNext);
  if (group.sourceControl) {
   settings[group.sourceControl] = {allocation:chosen};
  } else {
   const grouped = group.components.map(id => components.get(id));
   const allocations = chosen===0 ? new Map(grouped.filter(c=>c.enabled).map(c=>[c.id,0])) : distributePower(grouped,chosen);
   for (const [id,allocation] of allocations) settings[id] = {...settings[id],allocation};
  }
  refresh(button,'[data-power-group]',b => b.dataset.powerGroup === type && b.dataset.powerValue === powerValue);
 });
 target.querySelectorAll('[data-power-slot]').forEach(button => button.onclick = () => selectSlot(button.dataset.powerSlot));
}

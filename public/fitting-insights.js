const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number=v=>v==null?'未收录':new Intl.NumberFormat('zh-CN',{maximumFractionDigits:2}).format(v);

function signalSummary(signals){
 const axes=signals.cross_section.values;
 const em=number(signals.em.min)+(signals.em.max!==signals.em.min?' – '+number(signals.em.max):'');
 const rows=[
  ['IR · 红外',number(signals.ir.value),'原装 '+number(signals.ir.baseline),signals.ir.complete],
  ['EM · 电磁',em,'原装 '+number(signals.em.baseline),signals.em.complete],
  ['CS · 截面',number(signals.metrics.find(m=>m.id==='cs').value),'长 '+number(axes.length)+' / 宽 '+number(axes.width)+' / 高 '+number(axes.height),signals.cross_section.complete]
 ];
 return `<section class="signature-board insight-signals">
  <div class="signature-heading"><h3>信号特征</h3><label>参考工况<select id="fusion-signature-mode"><option value="shields"${signals.mode==='shields'?' selected':''}>护盾工况</option><option value="quantum"${signals.mode==='quantum'?' selected':''}>量子工况</option></select></label></div>
  <div class="signature-grid">${rows.map(([label,value,reference,complete])=>`<div><small>${label}</small><strong>${value}${complete?'':' <sup>*</sup>'}</strong><span>${reference}</span></div>`).join('')}</div>
 </section>`;
}

const fmt=(metric,value)=>number(metric.unit==='m/s'&&value!=null?value/1000:value)+(value==null?'':' '+(metric.unit==='m/s'?'km/s':metric.unit||''));

export function renderFittingInsights(target,report,quality,onSignalMode){
 const origin=e((report.version||'版本未收录')+' · 快照 '+(report.snapshot||'日期未收录')+' · '+report.sources.join(' | '));
 const summaryMetrics=['dps','sustained_dps','shield','regen','health','quantum_speed'].map(id=>report.metrics.find(m=>m.id===id)).filter(Boolean);
 const summaryCards=summaryMetrics.map(metric=>{
  const adjustment=quality.get(metric.id);
  const note=adjustment?`<span class="insight-quality-delta" data-direction="${adjustment.delta>0?'up':'down'}">Q ${adjustment.delta>0?'+':'−'}${fmt(metric,Math.abs(adjustment.delta))}</span>`:'';
  return `<div class="insight-metric" data-metric="${metric.id}" title="${origin}"><small>${e(metric.label)}</small><strong>${fmt(metric,adjustment?.base??metric.value)}${(adjustment?.complete??metric.complete)?'':' <sup>*</sup>'}</strong>${note}</div>`;
 }).join('');
 const partial=[...summaryMetrics,...report.signals.metrics].some(metric=>!metric.complete||quality.get(metric.id)?.complete===false);
 target.innerHTML=`<section class="fitting-insights">
  <div class="insights-heading"><h3>配置摘要</h3><span class="insight-verdict" data-status="${report.status}">${report.status} · 挂点与供电</span></div>
  <div class="insight-cards">${summaryCards}</div>
  ${signalSummary(report.signals)}
  ${partial?'<small class="insight-estimate-note">* 部分参数为估算</small>':''}
  <p class="insight-constraints" role="status">${report.constraints.map(row=>e(row.label)).join('；')||'已收录的挂点与电力约束未越界。'}</p>
 </section>`;
 target.querySelector('#fusion-signature-mode').onchange=event=>onSignalMode(event.target.value);
}

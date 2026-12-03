// Do not render disputed diagrams as measurable in-game cargo interiors.
export function showCalibration(ship) {
 const q=s=>document.querySelector(s), review=ship.layoutCalibration;
 q('.intro').textContent=`${ship.capacity} SCU · 布局校准中`;
 q('.layout-warning').textContent=review.reason;
 q('.capacity').hidden=true;
 document.querySelectorAll('.sidebar .toggle,.sidebar .space,#palette,.sidebar .hint,.inspector').forEach(el=>el.hidden=true);
 document.querySelectorAll('.head-actions button').forEach(el=>el.disabled=true);
 document.querySelector('main').classList.add('calibration-mode');
 const panel=document.createElement('article');panel.className='calibration-panel';
 const title=document.createElement('h2');title.textContent='实际装载区布局待校准';panel.append(title);
 const note=document.createElement('p');note.textContent=review.requirement;panel.append(note);
 const status=document.createElement('p');status.className='layout-warning';status.textContent='已撤下有误的模拟布局。旧摆放方案仍保留；完成分区位置、朝向和边界核对后再恢复装载实验。';panel.append(status);
 const heading=document.createElement('h3');heading.textContent='保留的网格尺寸资料';panel.append(heading);
 const table=document.createElement('table');const head=document.createElement('tr');
 for(const label of ['分区记录','宽 × 长 × 高（米）','容量']){const th=document.createElement('th');th.textContent=label;head.append(th);}table.append(head);
 ship.grids.forEach((g,i)=>{const tr=document.createElement('tr');for(const value of [g.name||`网格 ${i+1}`,`${g.width} × ${g.length} × ${g.height}`,`${g.scu} SCU`]){const td=document.createElement('td');td.textContent=value;tr.append(td);}table.append(tr);});panel.append(table);
 const p=document.createElement('p');p.textContent='尺寸记录不能单独证明实际摆放位置或可超载空间。';panel.append(p);
 for(const source of review.sources){const a=document.createElement('a');a.href=source.url;a.target='_blank';a.rel='noopener';a.textContent=source.name+' ↗';panel.append(a);}
 const audit=document.createElement('a');audit.href='research-review.json';audit.target='_blank';audit.textContent='本轮来源核查与未确认项目 ↗';panel.append(audit);
 q('#viewport').replaceChildren(panel);
 q('.source').hidden=true;
}

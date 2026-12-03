import {rankedSearch} from './search-model.js';

const e=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const local=(zh,en)=>document.documentElement.lang==='en'?en:zh;
let cached;
function data(){
 return cached??=fetch('/loaners-data.json').then(response=>{
  if(!response.ok)throw Error('Loaner matrix unavailable');
  return response.json();
 }).catch(error=>{cached=null;throw error;});
}
const name=ship=>e(local(ship.zh||ship.name,ship.name));
const shipLink=ship=>`<a href="/entry/${e(ship.slug)}">${name(ship)}</a>`;
const chips=rows=>rows.map(ship=>ship.slug
 ? `<a class="loaner-chip" href="/entry/${e(ship.slug)}"><span>${name(ship)}</span>${local(`<small data-no-translate>${e(ship.name)}</small>`,'')}</a>`
 : `<span class="loaner-chip">${name(ship)}</span>`).join('');
const stamp=matrix=>local('官网快照 '+matrix.source_updated+' · 核验 '+matrix.checked_at,
 'RSI snapshot '+matrix.source_updated+' · Checked '+matrix.checked_at);

export async function augmentLoaners(ship){
 if(ship.status!=='in-concept'||ship.wikelo_variant||ship.pyam_variant)return;
 const matrix=await data();
 const rows=matrix.rows.filter(row=>row.ships.some(model=>model.slug===ship.permalink||model.slug===ship.slug));
 const target=document.querySelector('#overview');
 if(!target)return;
 const content=rows.length?rows.map(row=>`<div class="loaner-chips">${chips(row.loaners)}</div>`).join('')
  :`<p>${local('已核验的借船快照未列出该型号。最新状态请查看 RSI 官方借船表。','The verified matrix snapshot does not list this ship. Check the RSI matrix for the latest status.')}</p>`;
 const heading=local('临时借船','Temporary loaners');
 target.insertAdjacentHTML('beforeend',`<section class="concept-loaners" id="concept-loaners"><h3>${heading}</h3>${content}
  <p class="muted">${e(stamp(matrix))}</p><a href="/loaners">${local('查看全部借船关系 →','View all loaner relationships →')}</a></section>`);
 document.querySelector('.toc')?.insertAdjacentHTML('beforeend',`<a href="#concept-loaners">${heading}</a>`);
}

export async function renderLoaners(){
 const matrix=await data(),app=document.querySelector('#app');
 const title=local('飞船借用一览','Ship loaner matrix');
 document.title=title+' · DSA';
 app.innerHTML=`<div class="container loaner-page" data-no-translate><div class="page-heading">
  <p class="eyebrow">OFFICIAL / LOANER MATRIX</p><h1>${title}</h1>
  <p>${local('查看特定型号在 RSI 借船快照中的对应载具。随船附属载具请按型号规定核对。','Look up vehicles listed for each ship in the RSI loaner snapshot. Check the ship’s own listing for included vehicles.')}</p></div>
  <div class="news-filters"><label>${local('搜索飞船或借船','Search ships or loaners')}<input id="loaner-q" type="search" placeholder="${local('中文 / English','Chinese / English')}"></label>
  <span>${e(stamp(matrix))} · ${e(matrix.game_version)}</span></div><div class="loaner-grid"></div>
  <p>${local('需要有效游戏包，相同借船不叠加。快照也包含已可飞型号的竞技场指挥官借船和其他临时安排。','An active game package is required, and identical loaners do not stack. The snapshot also includes Arena Commander loaners and other temporary arrangements for some flyable ships.')}</p>
  <p><a href="${e(matrix.source_url)}" target="_blank" rel="noopener noreferrer">${local('RSI 官方借船表 ↗','RSI official loaner matrix ↗')}</a></p></div>`;
 const input=document.querySelector('#loaner-q');
 const rows=matrix.rows.map(row=>({...row,aliases:[...row.ships,...row.loaners].flatMap(ship=>[ship.name,ship.zh]).filter(Boolean)}));
 function draw(){
  const query=input.value.toLowerCase().trim();
  app.querySelector('.loaner-grid').innerHTML=rankedSearch(rows,query).map(row=>{
   const targets=row.ships.length?`<p>${local('适用型号','Applies to')} <span>${row.ships.map(shipLink).join(' · ')}</span></p>`:'';
   return `<article class="loaner-row"><h3>${name(row)}</h3>${local(`<small data-no-translate>${e(row.name)}</small>`,'')}
    ${targets}<div class="loaner-chips">${chips(row.loaners)}</div></article>`;
  }).join('')||`<p>${local('暂无匹配关系。','No matching loaner relationships.')}</p>`;
 }
 input.oninput=draw;
 draw();
}

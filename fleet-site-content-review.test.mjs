import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderSalesTable} from './public/sales-ui.js';
import {renderLoaners,augmentLoaners} from './public/loaners.js';

const matrix=JSON.parse(readFileSync(new URL('./public/loaners-data.json',import.meta.url)));
const input={value:''};
const grid={innerHTML:''};
const app={innerHTML:'',querySelector:()=>grid};
const overview={innerHTML:'',insertAdjacentHTML(_location,html){this.innerHTML=html;}};
const selector={'#app':app,'#loaner-q':input,'#overview':overview};

test('loaner links resolve to the exact renamed constellation entries and preserve unsupported matches',()=>{
 const db=new DatabaseSync(new URL('./storage/library.sqlite',import.meta.url),{readOnly:true});
 try {
  const find=db.prepare("SELECT payload FROM details WHERE slug=? AND kind='ships'");
  const cases={
   'Constellation Andromeda':'Constellation Mk IV Andromeda',
   'Constellation Phoenix':'Constellation Mk IV Phoenix',
   'Constellation Aquila':'Constellation Mk IV Aquila',
  };
  for(const [source,target] of Object.entries(cases)){
   const row=matrix.rows.find(row=>row.name===source);
   assert.equal(row.ships.length,1);
   assert.equal(JSON.parse(find.get(row.ships[0].slug).payload).name,target);
  }
  const crucible=matrix.rows.find(row=>row.name==='Crucible');
  assert.equal(JSON.parse(find.get(crucible.loaners[0].slug).payload).name,cases['Constellation Andromeda']);
  for(const row of matrix.rows){for(const model of [...row.ships,...row.loaners])if(model.slug)assert.ok(find.get(model.slug),model.slug);}
  assert.deepEqual(matrix.rows.find(row=>row.name==='Constellation Phoenix Emerald').ships,[]);
  assert.ok(!matrix.rows.some(row=>/^(?:Galaxy|Liberator)$/.test(row.name)));
 } finally { db.close(); }
});

test('loaner search renders applicable entry and dates the overview evidence in both languages',async()=>{
 const previousDocument=globalThis.document,previousFetch=globalThis.fetch;
 globalThis.document={documentElement:{lang:'zh-CN'},querySelector:query=>selector[query]};
 let requests=0;
 globalThis.fetch=async()=>{requests++;return Response.json(matrix);};
 try{
  await renderLoaners();
  assert.match(app.innerHTML,/官网快照 2026-11-12/);
  input.value='仙女座';
  input.oninput();
  assert.match(grid.innerHTML,/Constellation Andromeda/);
  assert.match(grid.innerHTML,/适用型号/);
  assert.match(grid.innerHTML,/\/entry\/constellation-mk-iv-andromeda-904516786c/);
  await augmentLoaners({status:'in-concept',permalink:'without-evidence'});
  assert.match(overview.innerHTML,/已核验的借船快照未列出该型号/);
  globalThis.document.documentElement.lang='en';
  await renderLoaners();
  assert.match(app.innerHTML,/RSI snapshot 2026-11-12/);
  assert.match(grid.innerHTML,/Applies to/);
  assert.equal(requests,1);
 } finally {globalThis.document=previousDocument;globalThis.fetch=previousFetch;}
});

test('a local quote marked on sale remains separate from official sale status in both languages',()=>{
 const previousDocument=globalThis.document;
 const results={innerHTML:'',setAttribute(){},querySelectorAll(){return [];}};
 const empty={value:''};
 const misc={'#quote-results':results,'#sale-prev':{},'#sale-next':{}};
 const draft={from:'origin',to:'target',type:'WB',price:5,verification:'user_reported',
  current_sale_status:'on_sale',status_checked_at:new Date().toISOString()};
 const catalog={offers:[],ships:[
  {id:'origin',name:'Origin',zh:'起点',permalink:'origin',msrp:10},
  {id:'target',name:'Target',zh:'终点',permalink:'target',msrp:20},
 ]};
 globalThis.document={documentElement:{lang:'zh-CN'},querySelector:query=>misc[query]??empty};
 try{
  renderSalesTable(catalog,[draft],1,()=>{},()=>{});
  assert.match(results.innerHTML,/官方升级包销售状态[^>]*><span class="badge ">待核实/);
  assert.match(results.innerHTML,/用户标注：在售（未独立核实）/);
  assert.doesNotMatch(results.innerHTML,/sale-active/);
  globalThis.document.documentElement.lang='en';
  renderSalesTable(catalog,[draft],1,()=>{},()=>{});
  assert.match(results.innerHTML,/Official upgrade sale status[^>]*><span class="badge ">Needs verification/);
  assert.match(results.innerHTML,/User report: On sale \(unverified\)/);
  assert.doesNotMatch(results.innerHTML,/sale-active/);
 } finally {globalThis.document=previousDocument;}
});

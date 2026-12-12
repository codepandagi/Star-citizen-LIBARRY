import test from 'node:test';
import assert from 'node:assert/strict';
import {currentPrice,deriveCoupon,distinctStepQuotes,editionLabel,PRICE_DRAFT_KEY,defaultSelection,isDefaultSelection,normalizeSelection,loadPriceDraft,savePriceDraft,latestWarbond,resolveShipPrice,historyMark,upgradeDifference,warbondAvailable,renderPriceControl,installPriceControls,parseManualPrice,editPriceInPlace,quoteFromPrices,personalQuote} from './public/ccu-price-draft.js';

const nova={id:'154',name:'Nova',msrp:120};
const novaRows=[
 {date:'2026-11-21',regular:120,warbond:null},
 {date:'2025-12-03',regular:null,warbond:110},
 {date:'2024-07-03',regular:null,warbond:110},
 {date:'2024-01-10',regular:120,warbond:null},
 {date:'2017-12-22',regular:105,warbond:95}
];
const storage=values=>{const data=new Map(Object.entries(values||{}));return {getItem:key=>data.has(key)?data.get(key):null,setItem:(key,value)=>data.set(key,value)};};

test('a stored draft keeps only selections that still make sense and drops the default ones',()=>{
 assert.deepEqual(normalizeSelection({kind:'warbond',origin:'current'}),{kind:'warbond',origin:'current'});
 assert.deepEqual(normalizeSelection({kind:'regular',origin:'history',price:225.004,date:'2024-01-10'}),{kind:'regular',origin:'history',price:225,date:'2024-01-10'});
 assert.deepEqual(normalizeSelection({kind:'warbond',origin:'manual',price:'110.005'}),null);
 assert.deepEqual(normalizeSelection({origin:'manual',price:-5}),null);
 assert.deepEqual(normalizeSelection({origin:'history',price:5,date:'2024-02-30'}),null);
 assert.deepEqual(normalizeSelection({origin:'history',price:5,date:'yesterday'}),null);
 assert.deepEqual(normalizeSelection(null),null);
 const draft=loadPriceDraft(storage({[PRICE_DRAFT_KEY]:JSON.stringify({ships:{'154':{kind:'warbond',origin:'current'},'222':{kind:'regular',origin:'history',price:225,date:'2024-01-10'},'9':{kind:'regular',origin:'current'},'10':{origin:'manual',price:-5},'11':{origin:'history',price:5,date:'yesterday'}}})}));
 assert.deepEqual(draft,{ships:{'154':{kind:'warbond',origin:'current'},'222':{kind:'regular',origin:'history',price:225,date:'2024-01-10'}}});
 for(const broken of ['{', '[]', 'null'])assert.deepEqual(loadPriceDraft(storage({[PRICE_DRAFT_KEY]:broken})),{ships:{}});
 assert.deepEqual(loadPriceDraft({getItem(){throw Error('blocked');}}),{ships:{}});
 assert.deepEqual(loadPriceDraft(undefined),{ships:{}});
});

test('the draft is saved per ship under its own key and reports a full or blocked storage',()=>{
 const store=storage();
 assert.equal(savePriceDraft({ships:{'154':{kind:'warbond',origin:'manual',price:99.5}}},store),true);
 assert.equal(store.getItem(PRICE_DRAFT_KEY),JSON.stringify({version:1,ships:{'154':{kind:'warbond',origin:'manual',price:99.5}}}));
 assert.equal(savePriceDraft({ships:{}},{setItem(){throw Error('QuotaExceededError');}}),false);
});

test('the newest dated WB price wins regardless of row order and the default is the current official price',()=>{
 assert.deepEqual(latestWarbond(novaRows),{date:'2025-12-03',price:110});
 assert.deepEqual(latestWarbond([...novaRows].reverse()),{date:'2025-12-03',price:110});
 assert.equal(latestWarbond([{date:'2026-01-01',warbond:0}]),null);
 assert.equal(latestWarbond([]),null);
 assert.equal(latestWarbond(null),null);
 assert.deepEqual(resolveShipPrice({ship:nova,rows:novaRows}),{kind:'regular',origin:'current',price:120,date:null});
 assert.deepEqual(resolveShipPrice({ship:{id:'1',msrp:null},rows:[]}),{kind:'regular',origin:'current',price:null,date:null});
 const wb={kind:'warbond',origin:'current'};
 assert.deepEqual(resolveShipPrice({ship:nova,selection:wb}),{kind:'warbond',origin:'current',price:null,date:null,missing:'loading'});
 assert.deepEqual(resolveShipPrice({ship:nova,rows:[],selection:wb}),{kind:'warbond',origin:'current',price:null,date:null,missing:'no-warbond'});
 assert.deepEqual(resolveShipPrice({ship:nova,rows:novaRows,selection:wb}),{kind:'warbond',origin:'current',price:110,date:'2025-12-03'});
 assert.deepEqual(resolveShipPrice({ship:nova,selection:{kind:'regular',origin:'history',price:105,date:'2017-12-22'}}),{kind:'regular',origin:'history',price:105,date:'2017-12-22'});
 assert.deepEqual(resolveShipPrice({ship:nova,selection:{kind:'warbond',origin:'manual',price:88}}),{kind:'warbond',origin:'manual',price:88,date:null});
 assert.equal(warbondAvailable(null),null);
 assert.equal(warbondAvailable([]),false);
 assert.equal(warbondAvailable(novaRows),true);
});

test('the history list is told which cell the ship currently uses',()=>{
 assert.deepEqual(historyMark({rows:novaRows,selection:{kind:'regular',origin:'history',price:105,date:'2017-12-22'}}),{date:'2017-12-22',field:'regular'});
 assert.deepEqual(historyMark({rows:novaRows,selection:{kind:'warbond',origin:'current'}}),{date:'2025-12-03',field:'warbond'});
 assert.equal(historyMark({rows:novaRows,selection:defaultSelection()}),null);
 assert.equal(historyMark({rows:[],selection:{kind:'warbond',origin:'current'}}),null);
 assert.equal(historyMark({rows:novaRows,selection:{kind:'regular',origin:'manual',price:70}}),null);
 assert.equal(isDefaultSelection(defaultSelection()),true);
 assert.equal(isDefaultSelection({kind:'warbond',origin:'current'}),false);
 assert.equal(isDefaultSelection(undefined),true);
});

test('the difference and the saved quote follow the chosen prices',()=>{
 const regular=resolveShipPrice({ship:nova});
 const railen=resolveShipPrice({ship:{id:'222',msrp:400}});
 assert.equal(upgradeDifference(regular,railen),280);
 assert.equal(upgradeDifference(regular,{kind:'warbond',origin:'current',price:null}),null);
 assert.equal(upgradeDifference({price:0},{price:0}),0);
 assert.deepEqual(quoteFromPrices({from:regular,to:railen,standardDifference:280}),{type:'CCU',price:280});
 assert.equal(quoteFromPrices({from:railen,to:regular}).error,'所选价格下目标不高于起始，不能保存为升级报价。');
 assert.ok(quoteFromPrices({from:{price:null},to:railen}).error);
 // A warbond start makes it a WB upgrade, which cannot exceed the standard difference.
 const novaWB={kind:'warbond',origin:'current',price:110,date:'2025-12-03'},perseusWB={kind:'warbond',origin:'current',price:620,date:'2025-12-04'};
 assert.deepEqual(quoteFromPrices({from:novaWB,to:perseusWB,standardDifference:580}),{type:'WB',price:510});
 assert.ok(quoteFromPrices({from:novaWB,to:perseusWB,standardDifference:400}).error.includes('WB 升级不会高于该方向的标准差额（$400.00）'));
 assert.deepEqual(quoteFromPrices({from:novaWB,to:perseusWB}),{type:'WB',price:510});
 const quote=personalQuote({fromId:'154',toId:'222',from:{kind:'regular',origin:'history',price:105,date:'2017-12-22'},to:{kind:'warbond',origin:'manual',price:300},checkedAt:'2026-12-08T00:00:00.000Z'});
 assert.equal(quote.type,'CCU');
 assert.equal(quote.price,195);
 assert.equal(quote.from,'154');
 assert.equal(quote.to,'222');
 // a typed figure is spelled out in the stored note, where a colour cannot be seen
 assert.equal(quote.note,'左栏所选价格：起始 原价 $105.00（2017-12-22） → 目标 WB $300.00（手动）');
 assert.equal(quote.pricing_type,'CCU');
 assert.equal(quote.verification,'user_reported');
 assert.equal(quote.status_checked_at,'2026-12-08T00:00:00.000Z');
 assert.ok(personalQuote({fromId:'1',toId:'2',from:{price:50},to:{price:40}}).error);
});

test('the price control shows the chosen basis and where the number comes from',()=>{
 const html=renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova}),selection:defaultSelection(),available:true});
 assert.ok(html.includes('<div class="market-price" data-price-role="from" data-price-ship="154" data-price-kind="regular">'));
 assert.ok(html.includes('<b class="market-price-value" data-price-value>$120.00</b>'));
 // one toggle per ship: it shows the basis in use and names the one a click switches to
 assert.ok(html.includes('<button type="button" class="market-price-toggle" data-price-kind="warbond" aria-pressed="false" title="当前按原价计算，点击切换为最近 WB 价格" aria-label="当前按原价计算，点击切换为最近 WB 价格"><i aria-hidden="true">⇄</i>原价</button>'));
 assert.equal((html.match(/market-price-toggle/g)||[]).length,1);
 assert.ok(!html.includes('market-price-modes'));
 // the plain current price adds no caption, and 改价 sits on the same row as the toggle
 assert.ok(!html.includes('data-price-origin'));
 assert.ok(!html.includes('market-price-foot'));
 assert.match(html, /<div class="market-price-actions"><button[^>]+market-price-toggle[^>]+>.*?原价<\/button><button[^>]+data-price-edit[^>]+aria-label="修改Nova的价格"><svg[^>]+aria-hidden="true".*?<\/svg><\/button><\/div>/);
 // 改价 edits the figure in place: no form is ever rendered below the row
 assert.ok(!html.includes('<form'));
 assert.ok(!html.includes('market-price-form'));
 assert.ok(!html.includes('data-price-reset'));
 const picked={kind:'regular',origin:'history',price:105,date:'2017-12-22'};
 const pickedHtml=renderPriceControl({ship:nova,role:'to',resolved:resolveShipPrice({ship:nova,selection:picked}),selection:picked,available:true});
 assert.ok(pickedHtml.includes('>$105.00</b>'));
 // no date under a picked price (the highlighted list row says which one), and no per-ship reset
 assert.ok(!pickedHtml.includes('market-price-foot'));
 assert.ok(!pickedHtml.includes('data-price-origin'));
 // no per-ship reset: the toggle re-covers an edited price with the current one
 assert.ok(!pickedHtml.includes('data-price-reset'));
 // the amount is read from the figure itself when 改价 opens (no hidden input is rendered)
 assert.ok(!pickedHtml.includes('<input'));
 const wb={kind:'warbond',origin:'current'};
 const wbHtml=renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova,rows:novaRows,selection:wb}),selection:wb,available:true,english:true});
 assert.ok(wbHtml.includes('class="market-price is-wb"'));
 assert.ok(wbHtml.includes('<button type="button" class="market-price-toggle" data-price-kind="regular" aria-pressed="true" title="Currently the WB price. Click to switch back to the regular price." aria-label="Currently the WB price. Click to switch back to the regular price."><i aria-hidden="true">⇄</i>WB</button>'));
 assert.ok(wbHtml.includes('<i aria-hidden="true">⇄</i>WB</button><button type="button" data-price-edit'));
 assert.ok(!wbHtml.includes('data-price-origin'));
 // no WB price on record: the toggle stays on 原价 and is disabled with the reason
 const none=renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova,rows:[]}),selection:defaultSelection(),available:false});
 assert.ok(none.includes('<button type="button" class="market-price-toggle" data-price-kind="warbond" aria-pressed="false" disabled title="该型号没有 WB 价格记录" aria-label="该型号没有 WB 价格记录"><i aria-hidden="true">⇄</i>原价</button>'));
 // WB chosen before the history turned out to have no WB price: the state stays visible instead of hiding
 const empty=renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova,rows:[],selection:wb}),selection:wb,available:false});
 assert.ok(empty.includes('data-price-kind="regular" aria-pressed="true"'));
 assert.ok(empty.includes('data-price-origin>暂无 WB 价格记录</small>'));
 assert.ok(empty.includes('<b class="market-price-value" data-price-value>—</b>'));
 assert.ok(!empty.includes('data-price-reset'));
 // while the history is still loading the toggle stays usable
 assert.ok(!renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova}),available:null}).includes('disabled'));
 assert.ok(renderPriceControl({ship:nova,role:'from',resolved:resolveShipPrice({ship:nova}),available:null,english:true}).includes('<i aria-hidden="true">⇄</i>Regular</button>'));
 const manual=renderPriceControl({ship:nova,role:'from',resolved:{kind:'warbond',origin:'manual',price:88,date:null},selection:{kind:'warbond',origin:'manual',price:88},available:true,english:true});
 // a manual figure carries no caption; the violet class on the control is the mark
 assert.ok(manual.includes('class="market-price is-wb is-manual"'));
 assert.ok(!manual.includes('data-price-origin'));
 assert.ok(manual.includes('<button type="button" data-price-edit title="Edit price" aria-label="Edit price for Nova"><svg'));
 assert.ok(!manual.includes('<form'));
});

test('one listener turns every control interaction into a selection change',()=>{
 const handlers={};
 const scope={addEventListener(type,fn){handlers[type]=fn;},querySelectorAll(){return [];}};
 const calls=[],rejected=[],cancelled=[];
 installPriceControls(scope,{change:(id,selection)=>calls.push([id,selection]),reject:message=>rejected.push(message),cancel:id=>cancelled.push(id)});
 const make=()=>{
  const input={value:'88',focus(){this.focused=true;},select(){this.selected=true;}};
  const value={dataset:{rawValue:'88'}};
  let control;
  const form={hidden:true,closest:()=>control,querySelector:selector=>selector==='input'?input:null};
  control={dataset:{priceShip:'154',priceKind:'warbond'},classList:{contains(){return true;}},querySelector:selector=>selector==='[data-price-form]'?form:selector==='input'?input:selector==='[data-price-value]'?value:null};
  const button=attrs=>({dataset:{},disabled:false,...attrs,hasAttribute:name=>Object.hasOwn(attrs,name),closest:selector=>selector==='button'?button(attrs):selector==='[data-price-ship]'?control:null});
  return {control,form,input,button};
 };
 const {button}=make();
 handlers.click({target:{closest:selector=>selector==='button'?button({dataset:{priceKind:'regular'}}):null}});
 handlers.click({target:{closest:selector=>selector==='button'?button({dataset:{priceKind:'warbond'}}):null}});
 handlers.click({target:{closest:()=>null}});
 handlers.click({target:{closest:selector=>selector==='button'?button({disabled:true,dataset:{priceKind:'regular'}}):null}});
 assert.deepEqual(calls,[['154',{kind:'regular',origin:'current'}],['154',{kind:'warbond',origin:'current'}]]);
 // 改价 needs a real document to put an input in place; without one it is a harmless no-op
 assert.doesNotThrow(()=>handlers.click({target:{closest:selector=>selector==='button'?button({'data-price-edit':''}):null}}));
 assert.equal(calls.length,2);
 assert.equal(cancelled.length,0);
 assert.equal(rejected.length,0);
 assert.doesNotThrow(()=>installPriceControls({}, {change(){}}));
});

test('改价 turns the shown figure into an input in place: Enter or blur keeps, Escape reverts',()=>{
 assert.equal(parseManualPrice('$ 1,200.50'),1200.5);
 assert.equal(parseManualPrice('225'),225);
 assert.equal(parseManualPrice('0'),0);
 assert.equal(parseManualPrice('100000'),100000);
 for(const bad of ['', '  ', '-', 'abc', '12.3.4', '100000.01', '-3', '.'])assert.equal(parseManualPrice(bad),null,bad+' must be refused');
 assert.equal(parseManualPrice(undefined),null);
 const make=()=>{
  const listeners={},style={};
  const input={value:'',dataset:{},style,classList:{added:[],add(name){this.added.push(name);},remove(name){this.added=this.added.filter(x=>x!==name);},contains(name){return this.added.includes(name);}},attrs:{},setAttribute(name,value){this.attrs[name]=value;},removeAttribute(name){delete this.attrs[name];},addEventListener(type,fn){listeners[type]=fn;},focus(){this.focused=true;},select(){this.selected=true;}};
  const shown={textContent:'$225.00',dataset:{},offsetWidth:62,replaced:false,replaceWith(node){this.replaced=node;}};
  const editButton={disabled:false};
  const classes=new Set();
  const control={dataset:{priceShip:'222',priceKind:'regular'},classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},querySelector:selector=>selector==='[data-price-value]'?shown:selector==='[data-price-edit]'?editButton:null};
  return {control,input,shown,editButton,classes,fire:(type,event)=>listeners[type](event)};
 };
 const calls=[],cancelled=[],rejected=[];
 const options={change:(id,selection)=>calls.push([id,selection]),cancel:id=>cancelled.push(id),reject:message=>rejected.push(message)};
 assert.equal(editPriceInPlace(make().control,{...options,create:()=>null}),false);
 const a=make();
 assert.equal(editPriceInPlace(a.control,{...options,create:()=>a.input}),true);
 assert.equal(a.shown.replaced,a.input);
 assert.equal(a.input.value,'225');
 assert.equal(a.input.type,'text');
 assert.equal(a.input.inputMode,'decimal');
 assert.equal(a.input.attrs['aria-label'],'手动价格 / USD');
 assert.ok(parseInt(a.input.style.width,10)>=72);
 assert.equal(a.editButton.disabled,true);
 assert.equal(a.classes.has('is-editing'),true);
 assert.equal(a.input.focused&&a.input.selected,true);
 // an invalid Enter keeps the box open and explains; typing clears the mark
 a.input.value='';
 a.fire('keydown',{key:'Enter',preventDefault(){}});
 assert.equal(calls.length,0);
 assert.equal(a.input.classList.contains('is-invalid'),true);
 assert.equal(a.input.attrs['aria-invalid'],'true');
 assert.deepEqual(rejected,['请填写 0 – 100000 之间的美元价格。']);
 a.input.value='200';
 a.fire('input',{});
 assert.equal(a.input.classList.contains('is-invalid'),false);
 assert.equal(a.input.attrs['aria-invalid'],undefined);
 a.fire('keydown',{key:'Enter',preventDefault(){}});
 assert.deepEqual(calls,[['222',{kind:'regular',origin:'manual',price:200}]]);
 assert.equal(a.editButton.disabled,false);
 assert.equal(a.classes.has('is-editing'),false);
 // the blur that follows a committed Enter neither commits twice nor cancels
 a.fire('blur',{});
 assert.equal(calls.length,1);assert.equal(cancelled.length,0);
 // Escape puts the old figure back
 const b=make();
 editPriceInPlace(b.control,{...options,create:()=>b.input});
 b.input.value='999';
 b.fire('keydown',{key:'Escape',preventDefault(){}});
 assert.deepEqual(cancelled,['222']);assert.equal(calls.length,1);
 b.fire('blur',{});
 assert.equal(cancelled.length,1);
 // blur keeps a valid amount and reverts an empty one
 const c=make();
 editPriceInPlace(c.control,{...options,create:()=>c.input});
 c.input.value='$ 420';
 c.fire('blur',{});
 assert.deepEqual(calls.at(-1),['222',{kind:'regular',origin:'manual',price:420}]);
 assert.equal(rejected.length,1);
 const d=make();
 editPriceInPlace(d.control,{...options,create:()=>d.input});
 d.input.value='';
 d.fire('blur',{});
 assert.deepEqual(cancelled,['222','222']);assert.equal(calls.length,2);
 // confirming the figure as it stood is not an edit: nothing is recorded, the control is just redrawn
 const same=make();
 editPriceInPlace(same.control,{...options,create:()=>same.input});
 const changesBefore=calls.length;
 same.input.value='225.00';
 same.fire('keydown',{key:'Enter',preventDefault(){}});
 assert.equal(calls.length,changesBefore);
 assert.deepEqual(cancelled,['222','222','222']);
 assert.equal(same.classes.has('is-editing'),false);
 assert.equal(same.editButton.disabled,false);
 // the kind in use is kept: a WB figure edited by hand stays a WB price
 const w=make();
 w.control.dataset.priceKind='warbond';
 editPriceInPlace(w.control,{...options,create:()=>w.input});
 w.input.value='88';
 w.fire('keydown',{key:'Enter',preventDefault(){}});
 assert.deepEqual(calls.at(-1),['222',{kind:'warbond',origin:'manual',price:88}]);
 // no figure yet (—): the box opens empty
 const e=make();
 e.shown.textContent='—';
 editPriceInPlace(e.control,{...options,create:()=>e.input});
 assert.equal(e.input.value,'');
});


test('coupon calculation follows destination basis, historical evidence and the selected listing',()=>{
 const current={origin:'current',kind:'regular',price:120,date:null};
 // the pair as the page hands it over: catalog ships plus each ship's resolved price
 const pair={from:{id:'154',msrp:120},to:{id:'222',msrp:190},start:current,end:{...current,price:190},standard:70};
 assert.deepEqual(deriveCoupon(pair),{difference:70,price:70,type:'CCU',basis:'current'});
 const wb={...pair,end:{origin:'current',kind:'warbond',price:175,date:'2026-05-22'}};
 assert.deepEqual(deriveCoupon(wb),{difference:55,price:55,type:'WB',basis:'legacy'});
 const now=Date.parse('2026-12-08T06:00:00Z');
 const observed={...wb,upgrade_observed_at:'2026-12-08T05:15:00Z',upgrade_observations:[{availableNow:true,type:'WB',price:55}]};
 assert.equal(deriveCoupon(observed,null,now).basis,'current');
 assert.equal(deriveCoupon(observed,null,now+86400000).basis,'legacy');
 assert.equal(deriveCoupon({...observed,end:{...wb.end,origin:'history'}},null,now).basis,'legacy');
 // The starting ship always counts at its current catalog price: its WB / historical / typed price
 // belongs to the leg before it and changes neither the cost nor the basis (user's rule, 2026-12-08).
 assert.deepEqual(deriveCoupon({...pair,start:{...current,kind:'warbond',price:110,origin:'history'}}),{price:70,difference:70,type:'CCU',basis:'current'});
 assert.equal(deriveCoupon({...wb,start:{...current,origin:'manual'}}).basis,'legacy');
 assert.deepEqual(deriveCoupon({...wb,from:{id:'154',msrp:120},start:{...current,kind:'warbond',price:110,origin:'current'}}),{price:55,difference:55,type:'WB',basis:'legacy'});
 assert.deepEqual(deriveCoupon({...wb,from:{id:'154',msrp:175},start:current}),{difference:0,price:0,type:'WB',basis:'legacy'},'the target no longer sits above the starting ship: a $0 coupon');
 assert.equal(deriveCoupon({...wb,from:{id:'154',msrp:190},start:current}).price,null,'a target below the starting ship has no price');
 assert.equal(deriveCoupon({...pair,from:{id:'154',msrp:105},start:current}).difference,85);
 assert.deepEqual(currentPrice({msrp:120}),{kind:'regular',origin:'current',price:120,date:null});
 assert.equal(currentPrice({msrp:null}).price,null);
 assert.deepEqual(deriveCoupon(pair,{price:4.25,type:'WB',variant:'paint',price_basis:'legacy'}),{difference:70,price:4.25,type:'WB',basis:'legacy'});
 assert.equal(deriveCoupon(wb,{price:4.25,channel:'draft'}).type,'WB');
 assert.equal(deriveCoupon(wb,{price:4.25,type:'UNKNOWN',channel:'inventory'}).type,'UNKNOWN');
 assert.equal(deriveCoupon(pair,{price:null,type:'UNKNOWN',variant:'paint'}).price,null);
 assert.equal(deriveCoupon({...pair,end:{...current,price:100}}).price,null);
 assert.equal(editionLabel({variant:'paint',price_basis:'custom'},zh=>zh),'自定义价格 · 附带涂装');
});

test('step menu groups relistings without merging price, type, paint or bonus choices',()=>{
 const a={id:'first',type:'CCU',price:180,sku:'01',date:'2026-01-01'};
 const rows=[a,{...a,id:'active',sku:'02',date:'2026-11-10'},{...a,id:'relisted',sku:'03'},
    {...a,id:'sale',type:'WB'},{...a,id:'lower',price:120},{...a,id:'gift',variant:'paint'},{...a,id:'note',note:'bonus'}];
 const copy=structuredClone(rows);
 for(const translate of [(zh,en)=>en,zh=>zh]){
   const choices=distinctStepQuotes(rows,'active',translate);
   assert.deepEqual(choices.map(row=>row.id),['active','sale','lower','gift','note']);
   assert.equal(choices[0],rows[1]);
   assert.deepEqual(distinctStepQuotes(rows.slice(0,3),'first',translate),[a]);
 }
 assert.deepEqual(rows,copy);
});

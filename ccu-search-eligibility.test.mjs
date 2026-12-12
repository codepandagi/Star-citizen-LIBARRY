import assert from 'node:assert/strict';
import {test} from 'node:test';
import {installCCUSearch} from './public/ccu-search.js';
import {customUpgradeCandidate} from './public/fleet-user-wb.js';

class Element {
 constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.listeners=new Map();this.value='';}
 get textContent(){return (this.text||'')+this.children.map(child=>child.textContent).join('');}
 set textContent(value){this.text=value;this.children=[];}
 append(...children){for(const child of children){child.parentElement=this;this.children.push(child);}}
 replaceChildren(...children){for(const child of this.children)child.parentElement=null;this.children=[];this.append(...children);}
 setAttribute(name,value){this.attributes[name]=value;}
 removeAttribute(name){delete this.attributes[name];}
 addEventListener(type,callback){const listeners=this.listeners.get(type)||[];listeners.push(callback);this.listeners.set(type,listeners);}
 dispatchEvent(event){
  if(!event.target)Object.defineProperty(event,'target',{value:this,configurable:true});
  for(const callback of this.listeners.get(event.type)||[])callback.call(this,event);
  this['on'+event.type]?.(event);
  if(event.bubbles&&!event.cancelBubble)this.parentElement?.dispatchEvent(event);
  return !event.defaultPrevented;
 }
 after(element){
  this.picker=element;
  if(this.parentElement){element.parentElement=this.parentElement;this.parentElement.children.splice(this.parentElement.children.indexOf(this)+1,0,element);}
 }
 contains(element){return element===this||this.children.some(child=>child.contains?.(element));}
 select(){}
 scrollIntoView(){}
}
class Select extends Element {
 constructor(value=''){super('select');this._value=value;}
 get value(){return this._value;}
 set value(value){this._value=this.children?.some(option=>String(option.value)===String(value))?String(value):'';}
 replaceChildren(...children){super.replaceChildren(...children);this._value=children[0]?.value??'';}
}
const catalog={ships:[
 {id:'forty',name:'Starter Forty',msrp:40},{id:'ninety',name:'Starter Ninety',msrp:90},
 {id:'archived-start',name:'Archived Starter',msrp:120,upgradeable:false},
 {id:'dur',name:'Freelancer DUR',msrp:135},{id:'target',name:'Marauder',msrp:150},
 {id:'equal-target',name:'Another 150',msrp:150},{id:'low',name:'Prospector',msrp:155},
 {id:'mid',name:'Tiburon',msrp:775},{id:'same',name:'Same price',msrp:775},
 {id:'high',name:'Higher price',msrp:850},{id:'archive',name:'Archived model',msrp:900,upgradeable:false},
 {id:'cap',name:'Capital ship',msrp:1000},
]};

function page(context,selectors){
 const document={documentElement:{lang:'en'},getElementById:id=>selectors.get(id),
  createElement:tag=>new Element(tag),addEventListener(){}};
 const Option=class extends Element {constructor(text,value){super('option');this.textContent=text;this.value=String(value);}};
 for(const [key,value] of Object.entries({document,Option})){
  const previous=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  context.after(()=>{if(previous)Object.defineProperty(globalThis,key,previous);else delete globalThis[key];});
 }
}

const model=id=>catalog.ships.find(ship=>ship.id===id);
const optionIds=select=>select.children.map(option=>option.value);
const click=button=>button.onclick(new Event('click',{cancelable:true,bubbles:true}));
const fields=select=>({input:select.picker.children[0],list:select.picker.children[1],clear:select.picker.children[2]});
function choose(select,id){
 const {input,list}=fields(select);input.onfocus();
 const match=list.children.find(option=>option.textContent.startsWith(model(id).name+' ·'));
 assert(match,`Expected selectable ship ${id}`);click(match);
}
function customPair(context){
 const form=new Element('form'),from=new Select(),to=new Select(),type={value:'WB'};
 form.append(from,to);page(context,new Map([['custom-from',from],['custom-to',to]]));
 const refresh=installCCUSearch(catalog,['custom-from','custom-to'],{filterShip:(ship,id)=>
  customUpgradeCandidate(ship,{type:type.value,side:id==='custom-from'?'from':'to',from:model(from.value),to:model(to.value)})});
 // The production form refreshes both pickers on a bubbled selection/type change.
 form.onchange=()=>refresh();
 return {form,from,to,type,refresh};
}

test('custom candidates use a strict upward catalog value in both directions, including a target chosen first',()=>{
 const target=model('target');
 const starts=catalog.ships.filter(ship=>customUpgradeCandidate(ship,{side:'from',to:target}));
 assert.deepEqual(starts.map(ship=>ship.id),['forty','ninety','archived-start','dur']);
 assert(starts.every(ship=>ship.msrp<150));
 for(const type of ['WB','CCU']){
  assert.equal(customUpgradeCandidate(target,{type,side:'from',to:target}),false);
  assert.equal(customUpgradeCandidate(model('equal-target'),{type,side:'to',from:target}),false);
  assert.equal(customUpgradeCandidate(model('low'),{type,side:'to',from:target}),true);
 }
 for(const msrp of [null,undefined,NaN,0,-1,1000,1500])assert.equal(customUpgradeCandidate({msrp}),false);
});

test('choosing the target first filters starting ships and clearing either side restores opposite candidates',context=>{
 const {from,to,refresh}=customPair(context);
 choose(to,'target');assert.equal(from.value,'');assert.equal(to.value,'target');
 assert.deepEqual(optionIds(from),['forty','ninety','archived-start','dur']);
 choose(from,'ninety');assert(!optionIds(to).includes('forty'));
 click(fields(from).clear);
 assert.equal(from.value,'');assert.equal(fields(from).input.value,'');assert.equal(to.value,'target');
 assert(optionIds(to).includes('forty'),'Clearing the start restores lower target candidates');
 refresh();assert.equal(from.value,'');assert.equal(fields(from).input.value,'');
 choose(from,'ninety');assert(!optionIds(from).includes('mid'));
 click(fields(to).clear);
 assert.equal(to.value,'');assert.equal(fields(to).input.value,'');assert.equal(from.value,'ninety');
 assert(optionIds(from).includes('mid'),'Clearing the target restores higher starting candidates');
 refresh();assert.equal(to.value,'');assert.equal(fields(to).input.value,'');
});

test('WB and CCU type changes remove ineligible archived choices without restoring cleared selections',context=>{
 const {form,from,to,type,refresh}=customPair(context);
 choose(to,'target');choose(from,'archived-start');
 assert.equal(from.value,'archived-start');
 type.value='CCU';form.dispatchEvent(new Event('change',{bubbles:true}));
 assert.equal(from.value,'');assert.equal(to.value,'target');
 assert(!optionIds(from).includes('archived-start'));assert(!optionIds(to).includes('archive'));
 type.value='WB';refresh();assert(optionIds(from).includes('archived-start'));assert.equal(from.value,'');
 choose(from,'ninety');choose(to,'archive');assert.equal(to.value,'archive');
 type.value='CCU';refresh();assert.equal(to.value,'');assert.equal(from.value,'ninety');
 type.value='WB';refresh();assert(optionIds(to).includes('archive'));assert.equal(to.value,'');
 assert(!optionIds(from).includes('cap'));assert(!optionIds(to).includes('cap'));
});

test('the explicit clear button empties the real select and emits one bubbled change, including repeated clicks and native search',context=>{
 const {form,from,to,refresh}=customPair(context);
 choose(to,'target');choose(from,'ninety');
 const changes=[];let formChanges=0;
 from.addEventListener('change',event=>changes.push({target:event.target,value:from.value,bubbles:event.bubbles}));
 form.addEventListener('change',()=>formChanges++);
 const {input,clear}=fields(from);
 assert.equal(clear.type,'button');assert.equal(clear.attributes['aria-label'],'Clear starting ship');
 assert.equal(fields(to).clear.attributes['aria-label'],'Clear target ship');
 const mousedown=new Event('mousedown',{cancelable:true});clear.onmousedown(mousedown);assert(mousedown.defaultPrevented);
 click(clear);
 assert.equal(from.value,'');assert.equal(input.value,'');assert.equal(clear.hidden,true);
 assert.deepEqual(changes,[{target:from,value:'',bubbles:true}]);assert.equal(formChanges,1);
 click(clear);input.onsearch();refresh();
 assert.equal(changes.length,1);assert.equal(formChanges,1);assert.equal(from.value,'');assert.equal(input.value,'');
 assert.equal(to.value,'target');
});

test('empty input and native search both cancel the selected model and do not duplicate change or reappear on refresh',context=>{
 const {from,to,refresh}=customPair(context);
 choose(to,'target');choose(from,'dur');
 const {input,clear}=fields(to);let changes=0;to.addEventListener('change',()=>changes++);
 input.value='';input.oninput();
 assert.equal(to.value,'');assert.equal(input.value,'');assert.equal(clear.hidden,true);assert.equal(changes,1);
 input.onsearch();refresh();assert.equal(changes,1);assert.equal(to.value,'');assert.equal(input.value,'');
 choose(to,'low');assert.equal(changes,2);
 input.value='';input.onsearch();assert.equal(to.value,'');assert.equal(input.value,'');assert.equal(changes,3);
 input.oninput();input.onsearch();refresh();assert.equal(changes,3);assert.equal(to.value,'');assert.equal(input.value,'');
 assert.equal(from.value,'dur');assert(optionIds(from).includes('mid'));
});

test('clicking the still-focused search after clearing reopens eligible choices without an extra focus event',context=>{
 const {from,to}=customPair(context);
 choose(to,'target');choose(from,'ninety');
 const {input,list,clear}=fields(from);
 click(clear);assert.equal(list.hidden,true);assert.equal(from.value,'');
 input.onclick();
 assert.equal(list.hidden,false);assert.equal(input.attributes['aria-expanded'],'true');assert.equal(from.value,'');
 assert.equal(list.children.length,4);assert(list.children.every(option=>!option.textContent.includes('Marauder')&&!option.textContent.includes('Tiburon')));
 input.value='Freelancer';input.oninput();input.onclick();
 assert.equal(input.value,'Freelancer','A second click inside an open search keeps its typed query');
 const replacement=list.children.find(option=>option.textContent.startsWith('Freelancer DUR ·'));
 assert(replacement);click(replacement);
 assert.equal(from.value,'dur');assert.equal(to.value,'target');assert.equal(list.hidden,true);
});

test('Escape restores the selected pair and prevents the native search clear without emitting a change',context=>{
 const {from,to,refresh}=customPair(context);
 choose(to,'target');choose(from,'dur');
 const {input,list}=fields(to),selectedLabel=input.value;
 let changes=0;to.addEventListener('change',()=>changes++);
 input.onfocus();input.value='Prospector';input.oninput();
 assert.equal(list.hidden,false);assert.equal(to.value,'target');
 const escape=new Event('keydown',{cancelable:true});
 Object.defineProperty(escape,'key',{value:'Escape'});
 input.onkeydown(escape);
 // A search input's default Escape action clears its text and fires native events.
 if(!escape.defaultPrevented){input.value='';input.oninput();input.onsearch();}
 assert.equal(escape.defaultPrevented,true);
 assert.equal(to.value,'target');assert.equal(from.value,'dur');assert.equal(input.value,selectedLabel);
 assert.equal(list.hidden,true);assert.equal(input.attributes['aria-expanded'],'false');assert.equal(changes,0);
 refresh();assert.equal(to.value,'target');assert.equal(input.value,selectedLabel);assert.equal(changes,0);
});

test('autocomplete rejects stale equal or lower candidates after the start or quote type changes',context=>{
 const to=new Select('mid');page(context,new Map([['custom-to',to]]));
 let type='WB',from=model('low');
 const refresh=installCCUSearch(catalog,['custom-to'],{filterShip:ship=>customUpgradeCandidate(ship,{type,side:'to',from})});
 assert.equal(to.value,'mid');assert(!optionIds(to).includes('low'));
 const {input,list}=fields(to);input.onfocus();
 const staleChoice=list.children.find(option=>option.textContent.startsWith('Tiburon ·'));
 assert(staleChoice);
 from=model('mid');refresh();
 assert.equal(to.value,'');assert.deepEqual(optionIds(to),['high','archive']);
 input.value='Prospector';input.oninput();
 assert(list.children.every(option=>!option.textContent.includes('Prospector')&&!option.textContent.includes('Same price')));
 click(staleChoice);assert.equal(to.value,'');
 choose(to,'archive');assert.equal(to.value,'archive');
 type='CCU';refresh();assert.equal(to.value,'');assert.deepEqual(optionIds(to),['high']);
 choose(to,'high');assert.equal(to.value,'high');
});

test('a planner refresh restores the actual historical endpoint after rebuilding eligible options',context=>{
 const end=new Select('high'),id='ccu-chain-target';
 page(context,new Map([[id,end]]));
 let selected='high';
 const refresh=installCCUSearch(catalog,[id],{filterShip:ship=>ship.id===selected || ship.msrp>775});
 assert(!optionIds(end).includes('low'));
 selected='low';
 refresh({[id]:selected});
 assert.equal(end.value,'low');
 assert.match(fields(end).input.value,/Prospector/);
 assert(!optionIds(end).includes('ninety'));
 refresh();assert.equal(end.value,'low');
});

test('normal searches without a custom filter retain the entire catalog, including archived and capital models',context=>{
 const select=new Select('cap');page(context,new Map([['from',select]]));
 const refresh=installCCUSearch(catalog,['from']);
 assert.equal(select.value,'cap');assert.equal(select.children.length,catalog.ships.length);
 assert(optionIds(select).includes('archive'));assert(optionIds(select).includes('archived-start'));
 choose(select,'archive');assert.equal(select.value,'archive');
 click(fields(select).clear);refresh();assert.equal(select.value,'');assert.equal(fields(select).input.value,'');
 assert.equal(select.children.length,catalog.ships.length);
});

test('erasing a route query restores choices and only the explicit clear removes a ship',context=>{
 const select=new Select('dur');
 page(context,new Map([['ccu-chain-start',select]]));
 document.documentElement.lang='zh';
 const ships=catalog.ships.map(ship=>ship.id==='dur'?{...ship,zh:'自由枪骑兵 DUR'}:ship);
 installCCUSearch({ships},['ccu-chain-start'],{priceReference:()=>({price:150,side:'below'}),clearOnEmpty:false});
 const {input,list,clear}=fields(select);
 let changes=0;
 select.addEventListener('change',()=>changes++);
 input.onfocus();input.value='Starter';input.oninput();
 assert.ok(list.children.length<ships.length);
 input.value='';input.oninput();input.onsearch();
 assert.equal(list.hidden,false);assert.equal(list.children.length,ships.length);
 const current=list.children.find(option=>option.id===input.attributes['aria-activedescendant']);
 assert.equal(current.attributes['aria-label'],'自由枪骑兵 DUR / Freelancer DUR · USD 135.00');
 assert.equal(current.textContent,current.attributes['aria-label']);
 assert.equal(select.value,'dur');assert.equal(changes,0);
 click(clear);assert.equal(select.value,'');assert.equal(changes,1);
});

test('workbench menus sort by price, open at the opposite price and keep the stored selection until chosen',context=>{
 const start=new Select('dur'),end=new Select('target');
 page(context,new Map([['market-from',start],['market-to',end]]));
 const models={ships:[...catalog.ships.map(ship=>({...ship,popularity:ship.msrp})),{id:'unknown',name:'Starter Unknown'}]};
 installCCUSearch(models,['market-from','market-to'],{showPrice:false,
  priceReference:id=>id==='market-from'?{price:model(end.value)?.msrp,side:'below'}:{price:model(start.value)?.msrp,side:'above'}});
 for(const [select,anchor] of [[start,'dur'],[end,'equal-target']]){
  const {input,list}=fields(select),original=select.value,label=input.value;
  input.onfocus();
  assert.equal(input.attributes['aria-activedescendant'],list.id+'-'+anchor);
  assert.equal(list.children.at(-1).id,list.id+'-unknown');
  assert.ok(list.children.find(option=>option.id===list.id+'-low').textContent.includes('155.00'));
  const values=list.children.map(option=>models.ships.find(ship=>option.id===list.id+'-'+ship.id)?.msrp??Infinity);
  assert.deepEqual(values,[...values].sort((a,b)=>a-b));
  input.value='Starter';input.oninput();
  const found=list.children.map(option=>option.textContent);
  assert.match(found[0],/Forty/);assert.match(found[1],/Ninety/);
  input.onkeydown({key:'Escape',preventDefault(){}});
  assert.equal(select.value,original);assert.equal(input.value,label);
  assert.ok(!label.includes('USD'));assert.equal(list.hidden,true);
 }
});

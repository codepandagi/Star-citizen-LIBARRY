import {rankedSearch} from './search-model.js';
export function installCCUSearch(catalog,ids=['from','to'],{filterShip=()=>true}={}){
 const english=document.documentElement?.lang==='en';
 const ships=[...catalog.ships].sort((a,b)=>(a.msrp>0?a.msrp:Infinity)-(b.msrp>0?b.msrp:Infinity)||a.name.localeCompare(b.name));
 const refreshers=[];
 for(const id of ids){const select=document.getElementById(id);if(!select)continue;const wrap=document.createElement('div'),input=document.createElement('input'),list=document.createElement('div');const eligible=()=>ships.filter(ship=>filterShip(ship,id));const refreshOptions=()=>{const previous=select.value;select.replaceChildren(...eligible().map(s=>new Option(s.name,s.id)));select.value=previous;};refreshOptions();wrap.className='ccu-ship-picker';input.type='search';input.autocomplete='off';input.placeholder=english?'Search ships by name':'输入中文 / English 飞船名称';input.setAttribute('aria-label',(id.endsWith('from')||id.includes('start'))?(english?'Search starting ships':'搜索起始飞船'):(english?'Search target ships':'搜索目标飞船'));input.setAttribute('role','combobox');input.setAttribute('aria-expanded','false');input.setAttribute('aria-autocomplete','list');list.id=id+'-ship-matches';list.className='ccu-ship-matches';list.setAttribute('role','listbox');input.setAttribute('aria-controls',list.id);select.after(wrap);wrap.append(input,list);select.hidden=true;select.removeAttribute('required');let matches=[],active=0;
 const clear=document.createElement('button');clear.type='button';clear.className='ccu-ship-clear';clear.textContent='×';
 const starting=id.endsWith('from')||id.includes('start');
 const clearLabel=starting?(english?'Clear starting ship':'清除起始飞船'):(english?'Clear target ship':'清除目标飞船');
 clear.setAttribute('aria-label',clearLabel);clear.title=clearLabel;wrap.append(clear);
 const label=s=>(!english&&s.zh&&s.zh!==s.name?s.zh+' / ':'')+s.name+(s.msrp>0?' · USD '+s.msrp.toFixed(2):(english?' · Official price unavailable':' · 官网价格未收录'));
 const syncClear=()=>{clear.hidden=!select.value&&!input.value;};
 const sync=()=>{const s=eligible().find(s=>String(s.id)===select.value);input.value=s?label(s):'';syncClear();};
 const close=()=>{list.hidden=true;input.setAttribute('aria-expanded','false');};
 const clearSelection=()=>{const changed=select.value!=='';select.value='';input.value='';matches=[];if(changed)select.dispatchEvent(new Event('change',{bubbles:true}));sync();close();};
 clear.onmousedown=event=>event.preventDefault();
 clear.onclick=event=>{event.preventDefault();event.stopPropagation();clearSelection();};
 const choose=s=>{if(!filterShip(s,id)){refreshOptions();sync();close();return;}select.value=s.id;select.dispatchEvent(new Event('change',{bubbles:true}));sync();close();};
 function draw(){const q=input.value.trim().toLowerCase();matches=rankedSearch(eligible(),q,{fallback:true});active=0;list.replaceChildren();for(const s of matches){const b=document.createElement('button');b.type='button';b.textContent=label(s);b.setAttribute('role','option');b.onclick=()=>choose(s);list.append(b);}if(!matches.length)list.textContent=english?'No eligible ships match. Try another name or the other ship.':'没有符合升级条件的型号，请更换名称或另一端的飞船';list.hidden=false;input.setAttribute('aria-expanded','true');syncClear();}
 input.onfocus=()=>{input.select();input.value='';draw();};input.onclick=()=>{if(list.hidden){input.value='';draw();}};input.oninput=()=>{if(!input.value){clearSelection();return;}draw();};input.onsearch=()=>{if(!input.value)clearSelection();};input.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();sync();close();return;}if(event.key==='Enter'){event.preventDefault();if(!list.hidden&&matches[active])choose(matches[active]);}if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();active=Math.max(0,Math.min(matches.length-1,active+(event.key==='ArrowDown'?1:-1)));[...list.children].forEach((b,i)=>b.setAttribute('aria-selected',String(i===active)));list.children[active]?.scrollIntoView({block:'nearest'});}};document.addEventListener('click',event=>{if(!wrap.contains(event.target)){sync();close();}});select.addEventListener('change',sync);refreshers.push(()=>{refreshOptions();sync();close();});sync();close();
 }
 return ()=>refreshers.forEach(refresh=>refresh());
}

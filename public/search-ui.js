export function renderSearchSuggestions(container,input,rows,{prefix=''}={}){
 if(!Array.isArray(rows)||!rows.length)return false;
 const doc=container.ownerDocument,out=doc.createElement('span'),seen=new Set();out.className='search-suggestions';
 for(const row of rows){
  const term=[row?.zh,row?.name,row?.title].map(value=>typeof value==='string'?value.trim():'').find(Boolean);
  if(!term||seen.has(term))continue;seen.add(term);
  const button=doc.createElement('button');button.type='button';button.className='search-suggestion';button.textContent=term;
  button.addEventListener('click',()=>{
   if(!input.isConnected)return;
   container.replaceChildren();input.value=term;input.focus({preventScroll:true});
   input.dispatchEvent(new Event('input',{bubbles:true}));
  });
  out.append(button);
 }
 if(!seen.size)return false;
 container.replaceChildren();if(prefix)container.append(prefix);container.append(out);return true;
}

export function installSearchUI(){
 const setup=input=>{
  if(input.dataset.smartSearch||input.closest('.fusion-page')||location.pathname!=='/library')return;
  input.dataset.smartSearch='1';const bar=document.createElement('span');bar.className='search-mode-bar';bar.hidden=true;bar.setAttribute('aria-live','polite');input.after(bar);
  let timer,ticket=0;
  input.addEventListener('input',()=>{
   clearTimeout(timer);const query=input.value,text=query.replace(/^["“]|["”]$/g,'').trim(),n=++ticket;bar.replaceChildren();bar.hidden=true;
   if(text.length<2)return;
   timer=setTimeout(async()=>{
    try{
     const params=new URLSearchParams({kind:new URLSearchParams(location.search).get('kind')||'ships',q:query});
     const response=await fetch('/api/search/suggest?'+params);if(!response.ok)return;
     const data=await response.json();if(ticket!==n||!input.isConnected||data.exact_matches)return;
     bar.hidden=!renderSearchSuggestions(bar,input,data.suggestions);
    }catch{}
   },320);
  });
 };
 new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType!==1)return;if(node.matches('input[type=search]'))setup(node);node.querySelectorAll('input[type=search]').forEach(setup);}))).observe(document.body,{subtree:true,childList:true});
 document.querySelectorAll('input[type=search]').forEach(setup);
}

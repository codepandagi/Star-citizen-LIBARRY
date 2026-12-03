// Self-contained read-only bookmark. It runs only after the user clicks it on RSI.
export const RSI_BOOKMARK_VERSION=6;

// Self-contained scanner used by both transports. It runs on the RSI origin.
export async function scanRSIAssets(progress,version,cancellation,fromOfficialPage=false){
 const atHangar=/^\/(?:en\/)?account\/(?:pledges|buy-back-pledges)\/?$/.test(location.pathname);
 if(location.origin!=='https://robertsspaceindustries.com'||(!atHangar&&!fromOfficialPage))throw Error('请打开已登录的 RSI 机库。');
 const accountBase=atHangar&&!location.pathname.startsWith('/en/')?'/account/':'/en/account/';
 const text=(node,sel)=>node.querySelector(sel)?.textContent?.trim()||'';
 const accountPath=path=>path.replace(/^\/en\//,'/').replace(/\/$/,'');
 const loginPath=path=>/(?:^|\/)(?:login|log-in|signin|sign-in|connect|authenticate)(?:\/|$)/i.test(path);
 const loginError=message=>Object.assign(new Error(message),{code:'RSI_LOGIN_REQUIRED'});
 function checkCancelled(){if(cancellation?.aborted)throw cancellation.reason||Error('扫描已取消。');}
 function requestSignal(ms){
  checkCancelled();
  const timeout=AbortSignal.timeout(ms);
  return cancellation&&typeof AbortSignal.any==='function'?AbortSignal.any([cancellation,timeout]):timeout;
 }
 async function hash(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(bytes)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
 }
 async function identity(){
  // Read only the signed-in account nickname; no balances, cookies or tokens.
  const response=await fetch('/graphql',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({operationName:'DSAAccountIdentity',query:'query DSAAccountIdentity { accountDashboard { account { nickname } } }'}),signal:requestSignal(30000)});
  const url=new URL(response.url);
  if(response.status===401||loginPath(url.pathname))throw loginError('RSI 登录状态失效，原库存未覆盖。');
  if(!response.ok||url.origin!==location.origin||url.pathname!=='/graphql')throw Error('RSI 账号验证暂不可用，请确认同一浏览器已登录后重试；原库存未覆盖。');
  const data=await response.json(),handle=data?.data?.accountDashboard?.account?.nickname;
  if(typeof handle!=='string'||!handle.trim())throw loginError('RSI 未返回当前登录账号，请刷新机库并确认登录；原库存未覆盖。');
  if(data.errors?.length||handle.length>128)throw Error('RSI 未返回当前登录账号，请刷新机库并确认登录；原库存未覆盖。');
  return handle.trim();
 }
 function pledgeItems(card){
  return [...card.querySelectorAll('.item')].map(item=>({
   name:text(item,'.title')||text(item,'.name')||text(item,'.item-name'),kind:text(item,'.kind')
  })).filter(item=>item.name);
 }
 function nextPage(doc,base,number,bay){
  const invalid=()=>Error((bay==='buyback'?'回购':'机库')+'后续分页无法确认，原库存未覆盖。');
  let next=false;
  for(const link of doc.querySelectorAll('.pager a[href]')){
   if(link.matches('.disabled,[disabled],[aria-disabled="true"]')||link.closest('.disabled,[aria-disabled="true"]'))continue;
   let url;
   try{url=new URL(link.getAttribute('href')||'',location.origin+base);}
   catch{throw invalid();}
   if(url.origin!==location.origin||accountPath(url.pathname)!==accountPath(base))throw invalid();
   const value=url.searchParams.get('page');
   if(value===null&&!link.matches('.raquo,.active'))continue;
   const pageNumber=Number(value);
   if(!/^[1-9]\d*$/.test(value||'')||!Number.isSafeInteger(pageNumber)||
      link.matches('.active')&&pageNumber!==number||link.matches('.raquo')&&pageNumber<=number)throw invalid();
   if(pageNumber>number)next=true;
  }
  return next;
 }
 function parse(doc,bay,base,number){
  const handle=text(doc,'.c-account-sidebar__profile-info-handle');
  const body=doc.body?.textContent||'',list=doc.querySelector('.list-items');
  const empty=bay==='buyback'?/No pledges (?:found|available)|(?:Your\s+buy[- ]?back(?:\s+pledge)?(?:\s+list)?\s+is\s+empty)|(?:(?:no|not have any)\s+(?:pledges?|items?)[^.\n]{0,80}(?:buy[- ]?back|repurchase))|(?:no\s+buy[- ]?back\s+(?:pledges?|items?))/i.test(body):/Your hangar is empty|No pledges found|You have no pledges/i.test(body);
  const invalidCard=()=>Error('存在无法识别的机库条目，停止同步。');
  let cards=[...(list?.children||[])];
  if(!list&&bay==='hangar'){
   // Hangar cards also appear without the legacy .list-items wrapper.
   const anchors=doc.querySelectorAll('input.js-pledge-id, input.js-pledge-name');
   cards=[...new Set([...anchors].map(anchor=>anchor.closest('.row')))];
   if(cards.some(card=>!card||card.querySelectorAll('input.js-pledge-id').length!==1||
      card.querySelectorAll('input.js-pledge-name').length!==1))throw invalidCard();
  }
  if(!list&&!cards.length&&!empty)throw Error('未找到完整'+(bay==='buyback'?'回购':'机库')+'列表，请确认已登录；原库存未覆盖。');
  const rows=[];
  for(const card of cards){
   const id=card.querySelector('.js-pledge-id')?.value?.trim(),title=card.querySelector('.js-pledge-name')?.value?.trim();
   if(!id||!title)throw invalidCard();
   const amount=String(card.querySelector('.js-pledge-value')?.value??'').replace(/[^0-9.-]/g,'');
   const n=/[0-9]/.test(amount)?Number(amount):null;
   rows.push({id,title,pledge:Number.isFinite(n)&&n>=0?n:null,items:pledgeItems(card)});
  }
  if(!rows.length&&!empty)throw Error('空列表缺少'+(bay==='buyback'?'回购':'机库')+'为空的确认，原库存未覆盖。');
  const next=nextPage(doc,base,number,bay);
  if(!rows.length&&next)throw Error('空列表仍有后续分页，原库存未覆盖。');
  return {handle,rows,next};
 }
 async function parseBuybackCards(doc,cards,base,number){
  const rows=[];
  for(const card of cards){
   const title=text(card,'h1');
   if(!title)throw Error('回购条目缺少标题，原库存未覆盖。');
   const reclaimLink=card.querySelector('a.holosmallbtn[href^="/pledge/buyback/"],a.holosmallbtn[href^="/en/pledge/buyback/"]');
   let pledgeId,detailUrl=null;
   if(reclaimLink){
    const url=new URL(reclaimLink.getAttribute('href'),location.origin);
    pledgeId=accountPath(url.pathname).match(/^\/pledge\/buyback\/(\d+)$/)?.[1];
    if(url.origin!==location.origin||!pledgeId)throw Error('回购条目身份无效，原库存未覆盖。');
    if(!url.search&&!url.hash)detailUrl=url.href;
   }
   const upgrade=card.querySelector('a.js-open-ship-upgrades');
   const reference=upgrade?.getAttribute('data-pledgeid')||'';
   const id=pledgeId||'bb-'+await hash(JSON.stringify([reference,title]));
   const items=pledgeItems(card);
   rows.push({layout:'buyback-card',id,title,pledge:null,items,sharedIdentity:!pledgeId,
    buyback_detail_url:detailUrl});
  }
  const next=nextPage(doc,base,number,'buyback');
  return {handle:text(doc,'.c-account-sidebar__profile-info-handle'),rows,next,
   pageKey:JSON.stringify([rows,doc.querySelector('.pager')?.textContent||''])};
 }
 async function page(base,number,bay){
  const response=await fetch(base+'?page='+number+'&pagesize=10',{credentials:'same-origin',cache:'no-store',signal:requestSignal(30000)});
  const url=new URL(response.url);
  if(response.status===401||loginPath(url.pathname))throw loginError('RSI 登录状态失效，原库存未覆盖。');
  if(!response.ok)throw Error('RSI 读取失败：'+response.status);
  if(url.origin!==location.origin||accountPath(url.pathname)!==accountPath(base))throw Error('RSI 登录状态失效，原库存未覆盖。');
  if(number>1&&url.searchParams.get('page')!==String(number))throw Error('RSI 未返回请求的分页，原库存未覆盖。');
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  if(bay==='buyback'){
   const cards=[...doc.querySelectorAll('article.pledge')];
   if(cards.length)return parseBuybackCards(doc,cards,base,number);
  }
  return parse(doc,bay,base,number);
 }
 async function readBuybackQuotes(rows){
  // The original detail GET is separate from the purchase POST. Never execute its scripts.
  // Source: RSI_Companion/master/js/background.js getBuyBackDetails (final-price, minor units).
  // The current list can omit all prices. A missing quote is not a zero or the original cost.
  const deadline=Date.now()+90000;
  let attempted=0,failures=0;
  for(const row of rows)row.buyback_quote=null;
  for(const row of rows){
   if(!row.buyback_detail_url)continue;
   const url=new URL(row.buyback_detail_url),path=accountPath(url.pathname);
   const id=path.match(/^\/pledge\/buyback\/([1-9]\d*)$/)?.[1];
   if(url.origin!==location.origin||url.username||url.password||url.search||url.hash||!id||id!==row.id)continue;
   // RSI emits unprefixed links for ordinary pledges but serves the detail under /en.
   // Address that same pledge directly and keep redirects disabled.
   url.pathname='/en'+path;
   if(attempted>=100||Date.now()>=deadline)break;
   if(attempted)await new Promise(resolve=>setTimeout(resolve,650));
   const remaining=deadline-Date.now();
   if(remaining<=0)break;
   attempted++;
   progress('正在读取回购页面报价 · '+attempted+' 条');
   try{
    const response=await fetch(url.href,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'error',signal:requestSignal(Math.min(12000,remaining))});
    if([401,403,429,503].includes(response.status))break;
    if(!response.ok){if(++failures>=3)break;continue;}
    const actual=new URL(response.url);
    if(actual.origin!==location.origin||accountPath(actual.pathname)!==accountPath(url.pathname)||actual.search||actual.hash)break;
    if(!/text\/html/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>2097152){if(++failures>=3)break;continue;}
    const html=await response.text();
    if(html.length>2097152){if(++failures>=3)break;continue;}
    const doc=new DOMParser().parseFromString(html,'text/html');
    if(/access denied|sign in|log in/i.test(doc.title||''))break;
    const prices=[...doc.querySelectorAll('strong.final-price[data-value][data-currency]')];
    if(prices.length!==1)continue;
    const raw=prices[0].getAttribute('data-value')?.trim()||'',currency=prices[0].getAttribute('data-currency')?.trim().toUpperCase()||'';
    const minor=Number(raw);
    if(!/^\d+$/.test(raw)||!Number.isSafeInteger(minor)||minor>10000000||!['USD','EUR','GBP'].includes(currency))continue;
    row.buyback_quote={amount:minor/100,currency,tax_basis:'unknown',source_kind:'rsi_buyback_detail',source_url:actual.href,checked_at:new Date().toISOString()};
    failures=0;
   }catch{checkCancelled();if(++failures>=3)break;}
  }
 }
 const bays=[],accountHandle=await identity();
 const checkHandle=handle=>{if(handle&&handle!==accountHandle)throw Error('扫描期间 RSI 账号变化，原库存未覆盖。');};
 for(const bay of ['hangar','buyback']){
  const base=accountBase+(bay==='hangar'?'pledges':'buy-back-pledges');
  const rows=[],seen=new Set(),pageKeys=new Set(),occurrences=new Map();
  let first='',complete=false;
  for(let n=1;n<=300;n++){
   const p=await page(base,n,bay);
   checkHandle(p.handle);
   if(n===1)first=JSON.stringify(p.rows);
   if(p.pageKey){
    if(pageKeys.has(p.pageKey))throw Error('回购分页重复，原库存未覆盖。');
    pageKeys.add(p.pageKey);
   }
   for(const raw of p.rows){
    const {sharedIdentity,...row}=raw;
    if(sharedIdentity){
     const count=(occurrences.get(row.id)||0)+1;
     occurrences.set(row.id,count);
     if(count>1)row.id+='-'+count;
    }
    if(seen.has(row.id))throw Error('分页重复，停止发布不完整库存。');
    seen.add(row.id);
    rows.push(row);
   }
   progress((bay==='hangar'?'机库':'回购')+'已读取 '+rows.length+' 条 · 第 '+n+' 页');
   if(!p.next){complete=true;break;}
   await new Promise(resolve=>setTimeout(resolve,650));
  }
  if(!complete)throw Error('超过分页上限，原库存未覆盖。');
  checkHandle(await identity());bays.push({bay,rows,base,first});
 }
 await readBuybackQuotes(bays.find(b=>b.bay==='buyback').rows);
 for(const b of bays){const again=await page(b.base,1,b.bay);checkHandle(again.handle);if(JSON.stringify(again.rows)!==b.first)throw Error('读取期间机库或回购内容发生变化，请重试。');}
 checkHandle(await identity());
 const account_hash=await hash(accountHandle);
 const rows=bays.flatMap(b=>b.rows.map(r=>({...r,bay:b.bay})));
 return {schema:1,bookmark_version:version,source:'RSI My Hangar',bay:'all',bays:bays.map(b=>b.bay),checked_at:new Date().toISOString(),account_hash,complete:true,rows};
}

async function readRSIBookmark(targetOrigin,nonce,version,scan){
 if(location.origin!=='https://robertsspaceindustries.com'||!/^\/(?:en\/)?account\/(?:pledges|buy-back-pledges)\/?$/.test(location.pathname)){
  alert('请打开已登录的 RSI My Hangar，再点击书签栏上的 DSA 库存同步。');
  return;
 }
 if(window.__dsaRSIScanActive)return;
 window.__dsaRSIScanActive=true;
 document.getElementById('dsa-rsi-sync-result')?.remove();
 const panel=document.createElement('aside');
 panel.id='dsa-rsi-sync-result';
 panel.setAttribute('role','status');
 panel.style.cssText='position:fixed;right:20px;bottom:20px;z-index:2147483647;padding:16px 20px;max-width:min(400px,85vw);background:#18302e;color:white;border:1px solid #99d7c7;border-radius:10px;font:15px/1.6 sans-serif;';
 const status=document.createElement('p');
 status.textContent='DSA 正在验证已登录的 RSI 账号…';
 panel.append(status);
 document.body.append(panel);

 const scanId=crypto.randomUUID();
 let receiver,ready=false,outcome=null,sent=false,finished=false,replyTimer;
 try{
  receiver=window.opener;
  if(!receiver||receiver.closed)receiver=window.open(targetOrigin+'/ccu#rsi-sync='+encodeURIComponent(nonce),'dsa-rsi-'+nonce);
 }catch{receiver=null;}
 const post=payload=>{
  if(!receiver||receiver.closed)return false;
  try{
   receiver.postMessage({channel:'DSA_RSI_BOOKMARK',nonce,scanId,...payload},targetOrigin);
   return true;
  }catch{return false;}
 };
 const progress=message=>{
  status.textContent=message;
  if(ready)post({phase:'reading',message});
 };
 const send=()=>{
  if(ready&&outcome&&!sent)sent=post(outcome);
 };
 const clean=()=>{
  finished=true;
  clearTimeout(replyTimer);
  window.removeEventListener('message',listen);
  window.__dsaRSIScanActive=false;
 };
 const listen=event=>{
  if(finished||event.origin!==targetOrigin||event.source!==receiver||event.data?.nonce!==nonce)return;
  if(event.data.channel==='DSA_RSI_BOOKMARK_READY'){
   if(!ready){
    ready=true;
    if(!outcome)post({phase:'reading',message:status.textContent});
   }
   send();
  }else if(event.data.channel==='DSA_RSI_BOOKMARK_ACK'&&sent&&event.data.scanId===scanId){
   status.textContent=String(event.data.message||(event.data.ok?'规划页已保存库存。':'规划页未接受扫描结果。')).slice(0,500);
   clean();
   if(event.data.ok)try{receiver.focus();}catch{}
  }
 };
 window.addEventListener('message',listen);
 post({phase:'reading',message:status.textContent});

 function connectionUnconfirmed(){
  if(finished)return;
  clean();
  if(!outcome?.snapshot)return;
  status.textContent='机库与回购已读取，规划页未确认保存。请在同一浏览器打开 DSA 规划页，再从该页重新连接并同步。';
 }
 try{
  outcome={snapshot:await scan(progress,version)};
  status.textContent='读取完成，等待 DSA 规划页确认保存…';
 }catch(error){
  outcome={error:String(error?.message||'RSI 读取失败，原库存未覆盖。')};
  status.textContent=outcome.error;
 }
 send();
 if(!receiver||receiver.closed)connectionUnconfirmed();
 else if(!finished)replyTimer=setTimeout(connectionUnconfirmed,20000);
}
export function createRSIBookmark(origin,nonce){
 const url=new URL(origin);
 if(!['http:','https:'].includes(url.protocol)||!/^[a-f0-9]{32}$/.test(nonce))throw Error('同步目标无效');
 const script='void('+readRSIBookmark.toString()+'('+JSON.stringify(url.origin)+','+JSON.stringify(nonce)+','+RSI_BOOKMARK_VERSION+',('+scanRSIAssets.toString()+')))';
 // URL parsers strip raw tabs and newlines. Keep line comments valid after saving the bookmark.
 return 'javascript:'+encodeURIComponent(script);
}
export function validRSIBookmarkMessage(event,opener,nonce){return !!opener&&event.source===opener&&event.origin==='https://robertsspaceindustries.com'&&event.data?.channel==='DSA_RSI_BOOKMARK'&&event.data.nonce===nonce;}

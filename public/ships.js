const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stage=v=>({'in-concept':'概念阶段','flight-ready':'可飞行'}[v]||v||'未标注');
const value=(v,suffix='')=>v==null?'未提供':esc(v)+suffix;
export function shipOfficialSaleNote(x,english=document.documentElement.lang==='en',compact=false){
 const content=x.official_content,events=content?.sale_events||[];
 if(!events.length)return '';
 const format=new Intl.DateTimeFormat(english?'en-GB':'zh-CN',{timeZone:'Asia/Shanghai',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const times=events.map(event=>format.format(new Date(event.starts_at)));
 const detail=english?content.description_en||events[0].note_en:content.description_zh||events[0].note;
 return `<aside class="inline-note" data-no-translate><strong>${english?'IAE limited-stock waves · Beijing time':'IAE 限量补货 · 北京时间'}</strong><p>${times.map(esc).join(' · ')}</p>${compact||!detail?'':`<p>${esc(detail)}</p>`}</aside>`;
}
export function shipPriceChangeNotice(change,english=document.documentElement.lang==='en',shipName=''){
 if(!change?.source_url?.startsWith('https://robertsspaceindustries.com/'))return '';
 const dollars=amount=>new Intl.NumberFormat(english?'en-US':'zh-CN',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(amount);
 const start=change.event_start_date,end=change.event_end_date;
 const text=english
  ? `RSI announced a price increase from ${dollars(change.current_msrp)} to ${dollars(change.announced_msrp)} during ${change.event_en} (${start} to ${end}).`
  : `RSI 公告，${change.event}（${start} 至 ${end}）期间，官网船体标价计划由 ${dollars(change.current_msrp)} 调整至 ${dollars(change.announced_msrp)}。`;
 return `<p class="inline-note ship-price-change">${shipName?`<strong>${esc(shipName)}</strong> `:''}${esc(text)} <a href="${esc(change.source_url)}" target="_blank" rel="noopener noreferrer">${english?'RSI announcement':'RSI 公告'} ↗</a></p>`;
}
export function shipSaleSnapshot(snapshot,english=document.documentElement.lang==='en'){
 const verified=typeof snapshot?.purchasable==='boolean'&&/^\d{4}-\d{2}-\d{2}$/.test(snapshot.date);
 const label=english?'RSI purchase status':'官网购买状态';
 const status=verified?(snapshot.purchasable?(english?'Offered in RSI catalog':'官网目录可购买'):(english?'Not offered in RSI catalog':'官网目录未开放购买')):(english?'Unverified':'待核实');
 const context=verified?`${esc(snapshot.date)} · ${english?'Availability can change before checkout':'实际库存以结账页面为准'}`:'';
 return `<div><small>${label}</small><strong>${status}</strong>${context?`<span>${context}</span>`:''}</div>`;
}
export function augmentShip(x){const en=document.documentElement.lang==='en',content=x.official_content;
 const description=en?content?.description_en:content?.description_zh;
 if(description&&x.permalink?.endsWith('-rsi-'+x.official_id)){
  const prose=document.querySelector('#overview .prose');if(prose){prose.textContent=description;prose.setAttribute('data-no-translate','');}
 }
 const saleNote=shipOfficialSaleNote(x,en);if(saleNote)document.querySelector('#overview')?.insertAdjacentHTML('beforeend',saleNote);
const priceNotice=shipPriceChangeNotice(x.price_change);if(priceNotice)document.querySelector('#overview')?.insertAdjacentHTML('beforeend',priceNotice);if(x.pyam_variant){document.querySelector('#overview').insertAdjacentHTML('beforeend',`<div class="pyam-acquisition"><strong>焰联行政机库版 · ${x.configuration==='Military'?'军用配置':'隐形配置'}</strong><p>获取方式：游戏内 PYAM 行政机库。收集七种不同计算板，在开放窗口前往机库提交；可取得的飞船与实际奖励以游戏内为准。</p><p>这是与礼宾行政版、原厂型号和维克洛兑换版分开的配置；本页参数直接使用此配置自身的游戏提取数据。</p>${x.base_slug?` · <a href="/entry/${esc(x.base_slug)}">原厂型号 →</a>`:''} · <a href="https://starcitizen.tools/Guide:Executive_Hangars" target="_blank" rel="noopener noreferrer">原文 Wiki ↗</a></div>`);return;}const o=x.official_matrix;if(!o)return;const concept=x.status==='in-concept';document.querySelector('#overview')?.insertAdjacentHTML('beforeend',`<div class="ship-status-pair"><div><small>${x.game_content_status==='LIVE'?'开发状态 · 正式服':'开发状态 · 官网矩阵'}</small><strong>${esc(stage(x.status))}</strong></div>${shipSaleSnapshot(x.sale_snapshot)}</div>`);
 if(x.raw&&!concept)return;document.querySelector('.toc')?.insertAdjacentHTML('beforeend','<a href="#official-matrix">官网规划资料</a>');document.querySelector('#specifications')?.insertAdjacentHTML('beforebegin',`<section id="official-matrix"><p class="eyebrow">RSI SHIP MATRIX</p><h2>${concept?'官网规划资料':'官网目录资料'}</h2><p class="muted">${concept?'概念参数可能在开发中调整。':'以下为官网目录参数。'}没有实装资料的字段保持空缺。</p><dl class="spec"><dt>制造商</dt><dd>${esc(o.manufacturer)}</dd><dt>定位</dt><dd>${esc(o.focus)}</dd><dt>长 × 宽 × 高</dt><dd>${value(o.dimension.length,' m')} × ${value(o.dimension.width,' m')} × ${value(o.dimension.height,' m')}</dd><dt>官网规格级别</dt><dd>${esc(x.size_cn||o.size)}</dd><dt>乘员</dt><dd>${value(o.crew.min)}–${value(o.crew.max)} 人</dd><dt>规划货运容量</dt><dd>${value(o.cargo,' SCU')}</dd><dt>官网资料修改时间</dt><dd>${esc(o.modified_at||'未标注')}</dd><dt>目录核对时间</dt><dd>${esc(o.checked_at?.slice(0,10)||'未标注')}</dd></dl><p><a href="https://robertsspaceindustries.com/en/ship-matrix" target="_blank" rel="noopener noreferrer">查看官网飞船矩阵 ↗</a></p></section>`);
}

export async function renderWikeloShip(x){
 const {quantity}=await import('./exchange-model.js');document.title=(x.zh||x.name)+' · DSA 百科';document.querySelector('#app').innerHTML=`<div class="container wikelo-ship-page"><div class="breadcrumbs"><a href="/library?kind=ships">飞船与载具</a> / 维克洛兑换版</div><div class="entry-heading"><p class="eyebrow">WIKELO / REWARD VARIANT</p><h1>${esc(x.zh)}</h1><p data-no-translate>${esc(x.name)}</p></div><div class="wikelo-ship-layout"><figure>${x.thumbnail?`<img src="${esc(x.thumbnail)}" alt="${esc(x.zh)}参考图">`:''}<figcaption>${esc(x.image_source)}</figcaption></figure><section class="variant-acquisition"><span class="badge">维克洛兑换版</span><h2>获取方式：维克洛任务兑换</h2><p>${esc(x.desc)}</p>${x.base_slug?`<a class="button" href="/entry/${esc(x.base_slug)}">查看原厂型号：${esc(x.base_zh||x.base_name)} →</a>`:''}<p class="muted">该记录不沿用原厂美元售价、官网在售标记或性能参数。任务条件与奖励以游戏内合约为准。</p><p class="muted">来源版本 ${esc(x.game_version)} · 收录 ${esc(x.dataset_date)}</p></section></div><section class="section variant-contracts"><div class="section-heading"><h2>兑换任务与材料</h2><span>${x.contracts.length} 条已收录合约</span></div>${x.contracts.map(m=>`<article class="panel"><div class="section-heading"><div><h3>${esc(m.zh)}</h3><small data-no-translate>${esc(m.name)}</small></div><a class="button primary" href="/wikelo?selected=${esc(m.id)}">打开兑换工作台 →</a></div><div class="variant-materials">${m.orders.map(o=>`<div><span>${o.slug?`<a href="/entry/${esc(o.slug)}">${esc(o.zh||o.name)} ↗</a>`:esc(o.zh||o.name)}<small data-no-translate>${esc(o.name)}</small></span><strong>${quantity(o,1)}</strong></div>`).join('')}</div><p>接取方式：${m.hidden_in_mobiglas?'站内接取':'任务面板接取'} · 犯罪等级上限 ${m.max_crime_stat??'未注明'}</p><details><summary>前置任务与出处</summary>${m.prerequisites.flatMap(g=>g.missions).map(p=>`<p><a href="/wikelo?selected=${esc(p.id)}">${esc(p.zh||p.name)} →</a></p>`).join('')||'<p>来源未列出额外前置任务。</p>'}<a href="${esc(m.source_url)}" target="_blank" rel="noopener noreferrer">查看原始任务数据 ↗</a></details></article>`).join('')}</section></div>`;
}

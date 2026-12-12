const key=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
export function parseCSV(text){let rows=[],row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&(c===','||c==='\n'||c==='\r')){row.push(cell);cell='';if(c!==','){if(c==='\r'&&text[i+1]==='\n')i++;if(row.some(Boolean))rows.push(row);row=[];}}else cell+=c;}if(quoted)throw Error('CSV 引号不完整');row.push(cell);if(row.some(Boolean))rows.push(row);const headers=(rows.shift()||[]).map(x=>x.replace(/^\uFEFF/,'').trim());return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));}
export function importInventory(text,catalog,{ownedDirections=true}={}){
 const parsed=text.trim().startsWith('{')||text.trim().startsWith('[')?JSON.parse(text):parseCSV(text);
 const rows=Array.isArray(parsed)?parsed:parsed.inventory||parsed.upgrades||parsed.items;
 if(!Array.isArray(rows)||rows.length>5000)throw Error('需要 CSV 表格或 inventory / upgrades / items 数组，最多 5000 行');
 const lookup=new Map();for(const s of catalog.ships)for(const value of [s.id,s.name,s.zh]){if(!value)continue;const k=key(value);if(!lookup.has(k))lookup.set(k,s);else if(lookup.get(k)?.id!==s.id)lookup.set(k,null);}
 const accepted=[],fleet=[],issues=[];
 rows.forEach((raw,i)=>{const r=Object.fromEntries(Object.entries(raw||{}).map(([k,v])=>[key(k).replace(/[ _-]/g,''),v]));const get=(...keys)=>keys.map(k=>r[k]).find(v=>v!==undefined&&v!==null&&v!=='');
 const state=key(get('status','location','inventorylocation'));if(get('isbuyback')===true||key(get('isbuyback'))==='true'||/buy.?back|回购|applied|已应用|consumed|已消耗/.test(state)){issues.push({row:i+1,reason:'回购或已应用记录，未作为库存导入'});return;}
 const name=v=>typeof v==='object'&&v?v.name||v.id:v;
 if(key(get('type'))==='ship'&&!get('from','fromship','sourceship')){const ship=lookup.get(key(name(get('name','ship'))));if(!ship){issues.push({row:i+1,reason:'船体无法唯一匹配'});return;}const q=Number(get('quantity','qty')??1),cost=get('paid','cost','price');const price=cost===undefined?null:Number(cost);if(!Number.isInteger(q)||q<1||q>9999||price!==null&&(!Number.isFinite(price)||price<0||price>100000)){issues.push({row:i+1,reason:'船体成本或数量无效'});return;}fleet.push({cost_basis:String(get('costbasis')||''),bundle_count:Number(get('bundlecount')||0)||null,id:get('id','pledgeid')??null,reference_value:validReference(get('referencevalue')),reference_kind:String(get('referencekind')||''),pledge_title:String(get('pledgetitle')||''),ship:ship.id,name:ship.name,type:'ship',price,quantity:q,insurance:get('insurance')??null,source:'用户机库导出',imported_at:new Date().toISOString()});return;}
 let a=name(get('from','fromship','sourceship','fromname')),b=name(get('to','toship','targetship','toname'));
 if(!a||!b){const title=String(get('name','title')||'').replace(/^(?:upgrade|ship upgrade)\s*[-:]?\s*/i,'');const match=title.match(/^(.+?)\s+(?:to|→|->)\s+(.+?)(?:\s*[-–]\s*warbond)?$/i);if(match){a=match[1];b=match[2];}}
 const from=lookup.get(key(a)),to=lookup.get(key(b));if(!from||!to||from.id===to.id||(!ownedDirections&&to.msrp<=from.msrp)){issues.push({row:i+1,reason:'起点 / 终点无法唯一匹配，或不是递增升级'});return;}
 const rawCost=get('paid','cost','price','purchaseprice','purchasecost','pledge');const price=rawCost===undefined?null:Number(String(rawCost).replace(/[$,]/g,''));const quantity=Number(get('quantity','qty','count')??1);
 if(price!==null&&(!Number.isFinite(price)||price<0||price>100000)||!Number.isInteger(quantity)||quantity<1||quantity>9999){issues.push({row:i+1,reason:'成本或数量无效'});return;}
 const title=String(get('title')||'');const type=String(get('pricingtype','type')||(/\bWarbond(?: Edition)?\b/i.test(title)?'WB':/\bStandard Edition\b/i.test(title)?'CCU':'')).toUpperCase();const wb=get('warbond','iswarbond');const pricing_type=['WB','CCU'].includes(type)?type:wb===true||key(wb)==='true'?'WB':wb===false||key(wb)==='false'?'CCU':'UNKNOWN';
 const sku=get('cigid','sku'),variant=get('variant'),basis=get('pricebasis');
 accepted.push({...(sku!=null?{sku:String(sku)}:{}),...(['current','legacy','custom','paint','other','recorded'].includes(variant)?{variant}:{}),...(['current','legacy','custom'].includes(basis)&&(!variant||variant===basis||['paint','other'].includes(variant))?{price_basis:basis}:{}),reference_value:validReference(get('referencevalue')),reference_kind:String(get('referencekind')||''),id:get('id','pledgeid')??null,from:from.id,to:to.id,price,quantity,type:pricing_type,pricing_type,owned:true,enabled:true,source:'用户库存导入',verification:'user_reported',imported_at:new Date().toISOString(),cost_basis:get('pledge')!==undefined?'CCU Game pledge（导出金额，现金成本待核对）':String(get('costbasis')||'用户录入成本'),insurance:get('insurance')??null,giftable_count:Number(get('isgiftablecount')||0),meltable_count:Number(get('ismeltablecount')||0),note:String(get('note')||'').slice(0,240)});
 });return {accepted,fleet,issues,total:rows.length};
}

function validReference(v){if(v==null||v==='')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?n:null;}

// The maintainer confirmed the RSI hangar amounts as cumulative paid chain costs.
// Existing explicit paid values win; a multi-ship pledge is never charged per ship.
export function applyConfirmedHangarCosts({inventory=[],fleet=[]}){
 const amount=r=>{if(Number.isFinite(r.reference_value)&&r.reference_value>=0)return r.reference_value;const m=String(r.cost_basis||'').match(/RSI 参考融船价值 ([0-9]+(?:\.[0-9]+)?)(?:$|\s)/);return m?Number(m[1]):null;};
 const ids=new Map();for(const r of fleet){const group=String(r.id||'').replace(/:\d+$/,'');if(group)ids.set(group,(ids.get(group)||0)+1);}
 const convert=(r,ship=false)=>{if(r.price!=null||r.cost_basis==='用户保存的实际累计成本')return r;const isRSI=r.source==='RSI My Hangar'||/RSI/.test(r.reference_kind||r.cost_basis||'');if(!isRSI)return r;const price=amount(r);if(price==null)return r;if(ship&&(r.bundle_count>1||(ids.get(String(r.id||'').replace(/:\d+$/,''))||0)>1))return r;return {...r,price,cost_basis:'RSI 机库金额 · 用户确认的实际累计成本'};};
 return {inventory:inventory.map(r=>convert(r)),fleet:fleet.map(r=>convert(r,true))};
}

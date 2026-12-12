import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';import path from 'node:path';import {randomBytes,randomUUID,createHmac} from 'node:crypto';
const day=86400000;
export function openFeedbackStore(directory){
 fs.mkdirSync(directory,{recursive:true});const secretFile=path.join(directory,'market-feedback.secret');
 if(!fs.existsSync(secretFile))fs.writeFileSync(secretFile,randomBytes(32),{flag:'wx',mode:0o600});const secret=fs.readFileSync(secretFile);
 const db=new DatabaseSync(path.join(directory,'market-feedback.sqlite'));db.exec(`PRAGMA journal_mode=WAL;PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS quotes(id TEXT PRIMARY KEY, contributor TEXT NOT NULL, from_id TEXT NOT NULL,to_id TEXT NOT NULL,pricing_type TEXT NOT NULL,currency TEXT NOT NULL,variant TEXT NOT NULL,amount INTEGER NOT NULL,kind TEXT NOT NULL,platform TEXT NOT NULL,observed_date TEXT NOT NULL,submitted_at TEXT NOT NULL,note TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'visible', UNIQUE(contributor,from_id,to_id,pricing_type,currency,variant,kind,observed_date));
 CREATE INDEX IF NOT EXISTS quote_pair ON quotes(from_id,to_id,observed_date,status);
 CREATE TABLE IF NOT EXISTS flags(quote_id TEXT NOT NULL,contributor TEXT NOT NULL,created_at TEXT NOT NULL,PRIMARY KEY(quote_id,contributor));`);
 if(!db.prepare('PRAGMA table_info(quotes)').all().some(c=>c.name==='sale_type'))db.exec("ALTER TABLE quotes ADD COLUMN sale_type TEXT NOT NULL DEFAULT 'unknown'");
 const hash=value=>createHmac('sha256',secret).update(value).digest('hex');const limits=new Map();
 const publicOrigin=process.env.DSA_PUBLIC_ORIGIN?new URL(process.env.DSA_PUBLIC_ORIGIN).origin:null;
 return {db,hash,publicOrigin,close:()=>db.close(),identity(req,res){const existing=req.headers.cookie?.match(/(?:^|;\s*)dsa_feedback=([a-f0-9]{48})(?:;|$)/)?.[1],token=existing||randomBytes(24).toString('hex');if(!existing)res.setHeader('Set-Cookie',`dsa_feedback=${token}; HttpOnly; SameSite=Strict; Path=/api/ccu/feedback; Max-Age=31536000${req.socket.encrypted||publicOrigin?.startsWith('https:')?'; Secure':''}`);return hash(token);},rate(req,identity,now=Date.now()){for(const[k,v]of limits)if(v.reset<now)limits.delete(k);for(const key of [identity,hash(req.socket.remoteAddress||'local')]){let v=limits.get(key);if(!v||v.reset<now)v={count:0,reset:now+3600000};if(v.count>=(key===identity?30:300))throw Object.assign(Error('提交过于频繁，请稍后再试。'),{status:429});v.count++;limits.set(key,v);}}};
}
export function validateFeedback(value,catalog,now=Date.now()){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('请填写有效报价');if(value.website)throw Error('无效提交');const ships=new Map(catalog.ships.map(s=>[s.id,s]));const a=ships.get(value.from),b=ships.get(value.to);if(!a||!b||!(a.msrp>0)||!(b.msrp>0)||a.id===b.id)throw Error('请选择两个不同且有目录价的载具');
 if(b.msrp<=a.msrp&&!['legacy','custom','paint','other','recorded'].includes(value.variant))throw Error('该方向现价已非递增，请采用历史记录或填写实际券价');
 if(value.sale_type&&!['permanent','limited','unknown'].includes(value.sale_type))throw Error('请选择常驻、限时或未确认');if(!['CCU','WB','UNKNOWN'].includes(value.type))throw Error('请选择 CCU / WB 属性');if(!['USD','CNY'].includes(value.currency))throw Error('请选择美元或人民币');
 const text=String(value.price??'');if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(text))throw Error('单件价格须为最多两位小数的正数');const amount=Math.round(Number(text)*100);if(amount<1||amount>(value.currency==='USD'?100000:1000000)*100)throw Error('价格超出允许范围');
 if(!['current','legacy','custom','paint','other','recorded'].includes(value.variant))throw Error('请选择具体版别');if(!['asking','trade'].includes(value.kind))throw Error('请选择卖家标价或本人反馈成交');if(!['xianyu','player','other'].includes(value.platform))throw Error('请选择报价渠道');
 if(typeof value.observed_date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value.observed_date))throw Error('请选择记录日期');const observed=Date.parse(value.observed_date+'T00:00:00Z');if(!Number.isFinite(observed)||new Date(observed).toISOString().slice(0,10)!==value.observed_date||value.observed_date>new Date(now+8*3600000).toISOString().slice(0,10)||observed<now-366*day)throw Error('记录日期需在最近一年内且不能填写未来日期');
 const priceBasis=value.price_basis || (['current','legacy','custom'].includes(value.variant)?value.variant:null);
 if(priceBasis && (!['current','legacy','custom'].includes(priceBasis) || (!['paint','other'].includes(value.variant) && priceBasis!==value.variant)))throw Error('价格来源无效');
 const cigId=String(value.cig_id??'').trim();
 if(cigId&&!/^[0-9]{1,20}$/.test(cigId))throw Error('CIG ID 须为 1 至 20 位数字');
 const note=String(value.note||'').trim();if(note.length>240)throw Error('备注最多 240 字');if(['paint','other'].includes(value.variant)&&!note)throw Error('附带涂装或其他版别请注明具体内容');
 return {from:a.id,to:b.id,cig_id:cigId||null,price_basis:priceBasis,type:value.type,sale_type:value.sale_type||'unknown',currency:value.currency,variant:value.variant,amount,kind:value.kind,platform:value.platform,observed_date:value.observed_date,note:note.replace(/[\u0000-\u0008\u000b-\u001f]/g,'')};
}
export function feedbackSummary(rows){const groups=new Map();for(const row of rows){const key=JSON.stringify([row.currency,row.type,row.variant,row.price_basis||null,row.edition||'',row.cig_id||null,row.sale_type||'unknown',row.kind]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}const median=ns=>{const s=[...ns].sort((a,b)=>a-b),i=Math.floor(s.length/2);return s.length%2?s[i]:(s[i-1]+s[i])/2;};return [...groups.values()].map(values=>{const days=new Map();for(const r of values){if(!days.has(r.observed_date))days.set(r.observed_date,[]);days.get(r.observed_date).push(r.price);}return {currency:values[0].currency,cig_id:values[0].cig_id||null,type:values[0].type,sale_type:values[0].sale_type||'unknown',variant:values[0].variant,price_basis:values[0].price_basis||null,edition:values[0].edition||null,kind:values[0].kind,count:values.length,min:Math.min(...values.map(x=>x.price)),max:Math.max(...values.map(x=>x.price)),median:median(values.map(x=>x.price)),series:[...days].sort(([a],[b])=>a.localeCompare(b)).map(([date,prices])=>({date,count:prices.length,min:Math.min(...prices),max:Math.max(...prices),median:median(prices)}))};});}
export async function feedbackApi(req,res,url,store,catalog){
 const contributor=store.identity(req,res);const json=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
 if(req.method==='GET'){
  const a=url.searchParams.get('from'),b=url.searchParams.get('to');
  if(!catalog.ships.some(s=>s.id===a)||!catalog.ships.some(s=>s.id===b))return json(400,{error:'请选择起始与目标型号'});
  const clauses=['from_id=?','to_id=?',"status='visible'"],args=[a,b];
  for(const [key,column,valid]of [['type','pricing_type',['CCU','WB','UNKNOWN']],['sale_type','sale_type',['permanent','limited','unknown']],['currency','currency',['USD','CNY']],['variant','variant',['current','legacy','custom','paint','other','recorded']],['kind','kind',['asking','trade']]]){
   const v=url.searchParams.get(key);
   if(!v)continue;
   if(!valid.includes(v))return json(400,{error:'筛选条件无效'});
   if(key!=='variant'){clauses.push(column+'=?');args.push(v);continue;}
   const patterns=[v+':%',v+'@%',v+'~%'];
   if(['current','legacy','custom'].includes(v)){
    for(const extra of ['paint','other'])patterns.push(extra+'~'+v+':%',extra+'~'+v+'@%');
   }
   clauses.push('(variant=? OR '+patterns.map(()=>'variant LIKE ?').join(' OR ')+')');
   args.push(v,...patterns);
  }
  if(url.searchParams.get('days')!=='all'){
   const days=Number(url.searchParams.get('days')||90);
   if(![30,90,365].includes(days))return json(400,{error:'时间范围无效'});
   clauses.push('observed_date>=?');args.push(new Date(Date.now()-days*day).toISOString().slice(0,10));
  }
  const where=clauses.join(' AND ');
  const toRecord=r=>{
   const [prefix,cigId]=r.variant.split(':',1)[0].split('@');
   const [variant,storedBasis]=prefix.split('~');
   const priceBasis=storedBasis || (['current','legacy','custom'].includes(variant)?variant:null);
   return {id:r.id,cig_id:cigId||null,from:r.from_id,to:r.to_id,type:r.pricing_type,price_basis:priceBasis,sale_type:r.sale_type,currency:r.currency,variant,edition:['paint','other'].includes(variant)?r.note:null,price:r.amount/100,kind:r.kind,platform:r.platform,observed_date:r.observed_date,submitted_at:r.submitted_at,note:r.note,verification:'community_unverified',mine:r.contributor===contributor};
  };
  const rows=store.db.prepare('SELECT * FROM quotes WHERE '+where+' ORDER BY observed_date DESC,submitted_at DESC LIMIT 5000').all(...args).map(toRecord);
  const recent=rows.slice(0,100),focus=url.searchParams.get('focus');
  let submitted;
  if(focus && /^[\da-f-]{36}$/i.test(focus) && !recent.some(row=>row.id===focus)){
   const row=store.db.prepare('SELECT * FROM quotes WHERE id=? AND contributor=? AND '+where).get(focus,contributor,...args);
   if(row)submitted=toRecord(row);
  }
  return json(200,{rows:recent,submitted,total:rows.length,truncated:rows.length===5000,groups:feedbackSummary(rows),notice:'玩家自主反馈，未独立核实；每天同一浏览器、型号、属性、币种及版别仅计一个样本。'});
 }
 if(req.method!=='POST')return json(405,{error:'不支持此方法'});
 const expected=store.publicOrigin||new URL((req.socket.encrypted?'https://':'http://')+req.headers.host).origin;if(req.headers.origin!==expected||req.headers['sec-fetch-site']==='cross-site')return json(403,{error:'请从本站页面提交报价'});if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return json(415,{error:'需要 JSON 数据'});
 try{store.rate(req,contributor);let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>8192)return json(413,{error:'提交内容过大'});}let value;try{value=JSON.parse(body);}catch{throw Error('报价格式无效');}
  const match=url.pathname.match(/^\/api\/ccu\/feedback\/([a-f0-9-]{36})\/(flag|withdraw)$/);if(match){const row=store.db.prepare('SELECT id,contributor,status FROM quotes WHERE id=?').get(match[1]);if(!row)return json(404,{error:'记录不存在'});if(match[2]==='withdraw'){if(row.contributor!==contributor)return json(403,{error:'只能撤回自己提交的记录'});store.db.prepare("UPDATE quotes SET status='withdrawn' WHERE id=?").run(row.id);return json(200,{ok:true});}if(row.contributor===contributor)return json(400,{error:'自己的记录可使用撤回'});store.db.prepare('INSERT OR IGNORE INTO flags VALUES(?,?,?)').run(row.id,contributor,new Date().toISOString());return json(200,{ok:true,message:'已记录纠错反馈，供维护者复核。'});}
  if(url.pathname!=='/api/ccu/feedback')return json(404,{error:'接口不存在'});
  const x=validateFeedback(value,catalog);
  // Preserve existing edition keys and the existing SQLite uniqueness constraint.
  // A listing ID belongs to the edition prefix, before any free-text paint name.
  const edition=['paint','other'].includes(x.variant)?':'+x.note.replace(/\s+/g,' ').toLowerCase():'';
  const basis=edition&&x.price_basis?'~'+x.price_basis:'';
  const variantKey=x.variant+basis+(x.cig_id?'@'+x.cig_id:'')+edition;
  const existing=store.db.prepare('SELECT id FROM quotes WHERE contributor=? AND from_id=? AND to_id=? AND pricing_type=? AND currency=? AND variant=? AND kind=? AND observed_date=?').get(contributor,x.from,x.to,x.type,x.currency,variantKey,x.kind,x.observed_date);const id=existing?.id||randomUUID();store.db.prepare(`INSERT INTO quotes(id,contributor,from_id,to_id,pricing_type,currency,variant,amount,kind,platform,observed_date,submitted_at,note,status,sale_type) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'visible',?) ON CONFLICT(contributor,from_id,to_id,pricing_type,currency,variant,kind,observed_date) DO UPDATE SET sale_type=excluded.sale_type,amount=excluded.amount,platform=excluded.platform,note=excluded.note,submitted_at=excluded.submitted_at,status=CASE WHEN quotes.status='moderated' THEN 'moderated' ELSE 'visible' END`).run(id,contributor,x.from,x.to,x.type,x.currency,variantKey,x.amount,x.kind,x.platform,x.observed_date,new Date().toISOString(),x.note,x.sale_type);return json(existing?200:201,{ok:true,id,updated:!!existing,message:existing?'已更新当天的同条件报价。':'报价已录入本站，作为未核实社区参考展示。'});
 }catch(error){return json(error.status||400,{error:error.message});}
}

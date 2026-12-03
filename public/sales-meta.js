export const pricingLabels={WB:'WB 升级包',CCU:'普通 CCU',UNKNOWN:'CCU · WB 属性未知'};
export const cadenceLabels={limited:'限时',permanent:'常驻',unknown:'未确认'};
export const saleLabels={on_sale:'在售',off_sale:'停售',sold_out:'售罄',upcoming:'未开售',unknown:'待核实'};
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(v)&&Number.isFinite(Date.parse(v));
export function normalizeOffer(offer,now=Date.now()){
 const inferredLegacy=offer.source==='第三方商品快照'&&!offer.pricing_type;
 const pricing=offer.pricing_type||(inferredLegacy?'UNKNOWN':offer.type);
 const pricing_type=Object.hasOwn(pricingLabels,pricing)?pricing:'UNKNOWN';
 const sale_type=Object.hasOwn(cadenceLabels,offer.sale_type)?offer.sale_type:'unknown';
 const reported=Object.hasOwn(saleLabels,offer.current_sale_status)?offer.current_sale_status:'unknown';
 const checked=validDate(offer.status_checked_at)?offer.status_checked_at:null;
 const stale=checked&&(now-Date.parse(checked)>86400000||Date.parse(checked)>now+300000);
 const current_sale_status=checked&&!stale?reported:'unknown';let official=false;try{official=new URL(offer.evidence_url).hostname==='robertsspaceindustries.com'&&offer.verification==='verified';}catch{}const official_sale_status=official?current_sale_status:'unknown';
 return {...offer,type:pricing_type,pricing_type,sale_type,official_sale_status,official_verified:official&&!stale&&!!checked,last_sale_at:validDate(offer.last_sale_at)?offer.last_sale_at:null,current_sale_status,status_checked_at:checked,reported_sale_status:offer.reported_sale_status||reported,status_stale:!!stale,sale_start_at:validDate(offer.sale_start_at)?offer.sale_start_at:null,sale_end_at:validDate(offer.sale_end_at)?offer.sale_end_at:null,verification:offer.verification||'unverified',evidence_url:typeof offer.evidence_url==='string'&&/^https:\/\//.test(offer.evidence_url)?offer.evidence_url:null,snapshot_at:offer.snapshot_at||offer.date||null};
}

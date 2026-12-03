import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizeOffer} from './public/sales-meta.js';
test('旧第三方 CCU 报价不能被推断为普通或 WB，快照不能作为销售日期',()=>{const x=normalizeOffer({type:'CCU',source:'第三方商品快照',date:'2026-10-23'});assert.equal(x.pricing_type,'UNKNOWN');assert.equal(x.last_sale_at,null);assert.equal(x.current_sale_status,'unknown');assert.equal(x.sale_type,'unknown');});
test('WB 属性、销售周期、上次销售和当前状态互不推断',()=>{const now=Date.parse('2026-10-23T12:00:00Z');const x=normalizeOffer({pricing_type:'WB',sale_type:'permanent',last_sale_at:'2026-09-01',current_sale_status:'off_sale',status_checked_at:'2026-10-23T11:00:00Z'},now);assert.equal(x.pricing_type,'WB');assert.equal(x.sale_type,'permanent');assert.equal(x.current_sale_status,'off_sale');assert.equal(x.last_sale_at,'2026-09-01');});
test('销售状态过期或无核对时间不能声称当前在售',()=>{const now=Date.parse('2026-10-23T12:00:00Z');for(const checked of [null,'2026-10-21T11:00:00Z'])assert.equal(normalizeOffer({current_sale_status:'on_sale',status_checked_at:checked},now).current_sale_status,'unknown');});

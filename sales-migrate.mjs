import {DatabaseSync} from 'node:sqlite';
import {normalizeOffer} from './public/sales-meta.js';
const db=new DatabaseSync('storage/library.sqlite');const c=JSON.parse(db.prepare("SELECT value FROM ccu WHERE key='catalog'").get().value);c.offers=c.offers.map(x=>normalizeOffer(x));c.metadata_schema=2;db.prepare("UPDATE ccu SET value=? WHERE key='catalog'").run(JSON.stringify(c));db.close();console.log('已校正 '+c.offers.length+' 条报价元数据；未标注的 WB 属性与销售状态保持未知。');

import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
console.log('records',db.prepare('SELECT kind,count(*) total FROM records GROUP BY kind').all());
console.log('detail_count',db.prepare('SELECT count(*) total FROM details').get());
const gun=db.prepare("SELECT slug FROM details WHERE kind='items' AND payload LIKE '%personal_weapon%' LIMIT 1").get();console.log('weapon_url','/entry/'+gun.slug);
const c=JSON.parse(db.prepare('SELECT value FROM ccu').get().value);console.log('thumbnail_count',c.ships.filter(x=>x.thumbnail).length);
db.close();

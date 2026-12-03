import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {worldNotes} from './public/world-reading.js';
const db=new DatabaseSync('storage/library.sqlite');
db.exec('BEGIN');
try{for(const [name,note]of Object.entries(worldNotes)){const row=db.prepare("SELECT payload FROM records WHERE kind='worlds' AND name=?").get(name);if(!row)continue;const previous=JSON.parse(row.payload),x={...previous,body:note.intro+'\n\n'+note.sections.map(([title,text])=>title+'\n'+text).join('\n\n'),source:'RSI Galactapedia · 本站中文阅读整理',source_visual:'RSI Galactapedia',source_url:note.source,aliases:[note.en],checked_at:'2026-10-27',updated:'2026-10-27',fetched_at:'2026-10-27'};db.prepare("UPDATE records SET payload=?,search=? WHERE kind='worlds' AND name=?").run(JSON.stringify(x),[name,note.en,x.body].join(' ').toLowerCase(),name);db.prepare('UPDATE details SET payload=? WHERE slug=?').run(JSON.stringify({...x,raw:null}),x.permalink);}db.exec('COMMIT');}catch(error){db.exec('ROLLBACK');throw error;}finally{db.close();}
fs.writeFileSync('sources/world-reading-replacement.json',JSON.stringify({checked_at:'2026-10-27',scope:'删除旧社区来源笔记，以列出的独立原始资料重新撰写中文导读。',entries:worldNotes},null,2));

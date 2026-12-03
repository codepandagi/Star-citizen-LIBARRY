import fs from 'node:fs';const s=fs.readFileSync('sources/community/kitsune.html','utf8');console.log([...new Set(s.match(/https?:[^"<>\s\\]*(?:bilibili|b23)[^"<>\s\\]*/g))].slice(0,30));

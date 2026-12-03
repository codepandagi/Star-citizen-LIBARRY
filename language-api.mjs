import fs from 'node:fs';
const file=new URL('./sources/i18n/chinese-names.json',import.meta.url);const names=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)).names:{};
export function localizeData(value,language='zh'){if(Array.isArray(value))return value.map(x=>localizeData(x,language));if(!value||typeof value!=='object')return value;const out={};for(const [key,v] of Object.entries(value))out[key]=['raw','profile'].includes(key)?v:localizeData(v,language);const name=out.name||out.n;
 if(typeof name==='string'){if(language==='en'&&out.zh!==undefined)out.zh=name;else if(language==='zh'&&names[name]){out.zh=names[name];out.translation_source='机器辅助译名 / 术语校正，英文原名保留';}}
 if(language==='zh'&&typeof out.desc_cn==='string'&&out.desc_cn)out.desc=out.desc_cn;
 if(language==='en'){const raw=value.raw?.description,original=typeof raw==='string'?raw:raw?.en_EN||raw?.en_US;if(typeof original==='string'&&original.trim()){if(out.desc!==undefined)out.desc=original;if(out.description!==undefined)out.description=original;}}
 return out;}

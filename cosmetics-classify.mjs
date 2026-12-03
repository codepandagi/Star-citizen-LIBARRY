export const cosmeticCategories={ship:'飞船涂装',fps:'FPS 武器皮肤',mobiglas:'手环皮肤',tool:'工具皮肤',armor:'护甲与背包皮肤',clothing:'服饰外观',attachment:'武器配件外观',shipweapon:'舰载武器皮肤'};
const name=x=>x.raw?.name||x.n||x.name||'';
const clean=s=>s.replace(/["“][^"”]*["”]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
export function findBase(x,items){const r=x.raw||{},c=(r.class_name||'').toLowerCase(),base=items.filter(b=>b.raw?.is_base_variant===true&&b.raw.type===r.type&&b.raw.sub_type===r.sub_type&&b.raw.uuid!==r.uuid);const exact=base.filter(b=>c.startsWith(b.raw.class_name.toLowerCase()+'_')||(r.tags||[]).some(t=>t.toLowerCase()===b.raw.class_name.toLowerCase())).sort((a,b)=>b.raw.class_name.length-a.raw.class_name.length);if(exact.length)return exact[0];const same=base.filter(b=>clean(name(b))===clean(name(x)));if(same.length===1)return same[0];const prefixNames=base.filter(b=>clean(name(x)).startsWith(clean(name(b))+' ')).sort((a,b)=>name(b).length-name(a).length);if(prefixNames.length&&(!prefixNames[1]||name(prefixNames[0]).length>name(prefixNames[1]).length))return prefixNames[0];if(/^Char_/.test(r.type)){const prefix=c.replace(/_(?:\d{2}|[a-z]+\d*)+$/,'');const same=base.filter(b=>b.raw.class_name.toLowerCase().replace(/_(?:\d{2}|[a-z]+\d*)+$/,'')===prefix);if(same.length===1)return same[0];}return null;}
export function classifyAppearance(x,base=null){const r=x.raw||{},n=name(x),c=r.class_name||'',text=n+' '+(x.zh||''),nonbase=r.is_base_variant===false;
 if(r.type==='Paints')return {category:'ship',form:'独立涂装',evidence:'来源物品类型 Paints'};
 if(r.type==='MobiGlas'&&/casing|外壳|涂装/i.test(text+' '+(r.description?.en_EN||'')))return {category:'mobiglas',form:'手环外壳',evidence:'来源 MobiGlas 类型及自定义外壳说明'};
 if(r.type==='WeaponGun'&&/Sharkmouth|_(?:Shark|Collector)$/i.test(n+' '+c))return {category:'shipweapon',form:'舰载武器外观变体',evidence:'来源鲨齿或收藏版外观标识'};
 if(!nonbase||!n||n===c||/fakeoptic|_npc|_fake|_sniperglint|_adult|_juvi|_filled|_civilian|_trainer/i.test(c))return null;
 const color=(r.tags||[]).some(t=>/^color_/i.test(t)),quoted=/["“][^"”]+["”]/.test(text),explicit=/\bskin\b|涂装|皮肤/.test(text);
 if(r.type==='WeaponPersonal'&&(base||quoted||color)){if(base&&name(x)===name(base)&&!color&&!quoted&&!explicit)return null;const a=r.personal_weapon,b=base?.raw.personal_weapon;if(a&&b&&['type','class','magazine_size','rof','damage_per_shot','effective_range'].some(k=>a[k]!=null&&b[k]!=null&&a[k]!==b[k]))return null;return {category:['Gadget','Medical'].includes(r.sub_type)||/medical|medgun|multitool|multi-tool|tractor|rangefinder|extinguisher|salvage|repair/i.test(n+' '+c+' '+(r.personal_weapon?.type||''))?'tool':'fps',form:'装备外观变体',evidence:'来源非基础版本；同类型基础型号、配色标签或命名外观'};}
 if(/^Char_Armor_/.test(r.type)&&(color||base||quoted||explicit))return {category:'armor',form:'护甲外观变体',evidence:'来源非基础版本及同型号/配色信息'};
 if(/^Char_Clothing_/.test(r.type)&&(color||base||explicit))return {category:'clothing',form:'服饰外观变体',evidence:'来源非基础版本及同型号/配色信息'};
 if(r.type==='WeaponAttachment'&&r.sub_type!=='Magazine'&&(quoted||explicit||color))return {category:'attachment',form:'配件外观变体',evidence:'来源非基础版本及明确外观命名/标签'};
 if(r.type==='WeaponGun'&&(explicit||/_(Shark|Collector)$/i.test(c)))return {category:'shipweapon',form:'舰载武器外观变体',evidence:'来源明确皮肤名称或收藏外观标识'};
 return null;
}

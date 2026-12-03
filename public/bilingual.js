let language='zh',dictionary={},pattern,observer;const records=new WeakMap(),attrs=new WeakMap();
const interfacePhrases = {
  "资料查询 · 实用工具": "Reference and tools",
  "飞船 · 装备 · 任务 · 实用工具": "Ships · Equipment · Missions · Tools",
  "社区资料站 · 非官方项目 · Star Citizen © Cloud Imperium Games": "Unofficial community project · Star Citizen © Cloud Imperium Games",
  "跳到主要内容": "Skip to main content",
  "主导航": "Main navigation",
  "飞船、装备、任务与实用工具，一站查询。": "Explore ships, equipment, missions, and tools.",
  "资料 · 制造 · 航行": "Reference · Crafting · Navigation",
  "官网舰船目录": "Official Ship Catalog",
  "也许想了解的未来概念船": "Explore upcoming ship concepts.",
  "目录范围": "Catalog scope",
  "获取途径": "Acquisition",
  "物品大类": "Item category",
  "细分类别": "Item subtype",
  "任务奖励独立收录 →": "Browse mission rewards →",
  "玩家装备与物品": "Player equipment and items",
  "船内技术部件": "Ship internals",
  "全部技术资料": "All technical entries",
  "飞船实验沙盒": "Scale Sandbox",
  "飞船、载具与物品的尺寸比较": "Compare the size of ships, vehicles, and items",
  "货物摆放、网格吸附与分层实验": "Place cargo, snap to grids, and test stacking",
  "基准信息与坐标": "Reference details and coordinates",
  "批量与模型设置": "Batch and model settings",
  "背景摄影素材：": "Background photography:",
  "影记原站": "Original photography series",
  "· 授权使用，作者与舰队无隶属关系": "· Used with permission. The photographer is independent of the organization.",
  "本站由 DSA 成员搜集整理，以星际公民百科与实用工具为主要内容。舰队事务独立于星河灯塔的创作者与社区投稿；资料收录不代表他人为舰队背书。": "DSA members maintain this Star Citizen encyclopedia and its tools. Creator Directory contributors are independent of DSA operations. Inclusion does not indicate endorsement.",
  "从物品追溯任务，也从任务寻找下一张蓝图。": "Find the missions that award an item or the blueprints a mission can unlock.",
  "实物与兑换奖励": "Item and trade rewards",
  "任务蓝图": "Mission blueprints",
  "任务档案": "Mission directory",
  "搜索名称、任务或类型": "Search by name, mission, or type",
  "导入库存快照": "Import inventory snapshot"
};
export const currentLanguage=()=>language;
export function translateText(text){if(language!=='en'||!/[\u3400-\u9fff]/.test(text))return text;const exact=interfacePhrases[text.trim()]||dictionary[text.trim()];if(exact)return text.replace(text.trim(),exact);return pattern?text.replace(pattern,key=>dictionary[key]).replace(/(\d[\d.,]*)\s*(吨|处|米|人|条|个|发)(?![\u3400-\u9fff])/g,(_,n,u)=>n+' '+({吨:'t',处:'slots',米:'m',人:'crew',条:'records',个:'items',发:'rounds'})[u]).replaceAll('。','. ').replaceAll('，',', ').replaceAll('：',': ').replaceAll('；','; '):text;}
function translate(root){const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){if(node.parentElement?.closest('script,style,textarea,[data-no-translate]'))continue;const old=records.get(node),text=node.nodeValue;if(old&&text===old.last)continue;const source=text;const next=translateText(source);records.set(node,{source,last:next});if(next!==source)node.nodeValue=next;}
 const elements=root.nodeType===1?[root,...root.querySelectorAll('[placeholder],[title],[aria-label]')]:[...root.querySelectorAll?.('[placeholder],[title],[aria-label]')||[]];for(const el of elements){if(el.closest('[data-no-translate]'))continue;for(const key of ['placeholder','title','aria-label']){const text=el.getAttribute(key);if(!text)continue;let previous=attrs.get(el)||{};if(previous[key]?.last===text)continue;const next=translateText(text);previous[key]={source:text,last:next};attrs.set(el,previous);if(next!==text)el.setAttribute(key,next);}}
 const title=translateText(document.title);if(title!==document.title)document.title=title;
}
export async function installBilingual(){const stored=document.cookie.match(/(?:^|;\s*)dsa_lang=(en|zh)/)?.[1];try{language=stored||localStorage.getItem('dsa-language')||'zh';}catch{language=stored||'zh';}language=language==='en'?'en':'zh';document.documentElement.lang=language==='en'?'en':'zh-CN';document.body.dataset.language=language;
 const button=document.createElement('button');button.id='language-switch';button.type='button';button.dataset.noTranslate='';button.textContent=language==='en'?'中文':'EN';button.title=language==='en'?'Switch to Chinese':'切换为英文';button.setAttribute('aria-label',button.title);document.querySelector('header').append(button);button.onclick=()=>{const next=language==='en'?'zh':'en';document.cookie='dsa_lang='+next+'; Path=/; Max-Age=31536000; SameSite=Lax';try{localStorage.setItem('dsa-language',next);}catch{}location.reload();};
 if(language!=='en')return;
 const r=await fetch('/i18n-data.json');if(r.ok){dictionary=(await r.json()).en;const keys=Object.keys(dictionary).filter(k=>k&&/[\u3400-\u9fff]/.test(k)).sort((a,b)=>b.length-a.length);pattern=new RegExp(keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');}
 if(language==='en'){translate(document.body);let scheduled=false;observer=new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;observer.disconnect();translate(document.body);observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']});});});observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','title','aria-label']});}
}

const suppressAutofill=()=>document.querySelectorAll('input[type="search"]').forEach(el=>{el.autocomplete='off';el.setAttribute('autocorrect','off');el.spellcheck=false;el.setAttribute('data-lpignore','true');});new MutationObserver(suppressAutofill).observe(document.documentElement,{childList:true,subtree:true});suppressAutofill();

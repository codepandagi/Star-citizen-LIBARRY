import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {communityApi} from './community-api.mjs';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true});
const community=communityApi(db,new URL('http://local/api/community'));
const guides=JSON.parse(fs.readFileSync('sources/guides/imported.json'));
const facts={
 'lg-stanton':'斯坦顿的四颗主要行星分别是赫斯顿、十字军、弧光与微科，由对应企业管理。查阅地点时应区分行星、卫星与城市；世界观中的管理关系不等于每个版本的实际执法规则。',
 'lg-pyro':'派罗的公开设定笔记以耀变恒星、废弃空间站及据点争夺为核心，提及 Ruin Station。它适合了解星系背景；矿物刷新、通行风险与任务状态需要另查当前游戏资料。',
 'kit-qv':'QV 空间站图集已完整收录为 2 页，可在本站查看区域地图与路线。相关争夺区另有 7 页图集，地图上的战利品提示不等于固定掉落保证。',
 'kit-starmaps':'本站收录斯坦顿、派罗两幅完整中文星系图，可放大对照地名和据点关系。静态图不提供实时航线计算；实时导航保留官方 ARK 星图入口。',
 'kit-engineering':'本站收录 3 页原作者工程图解，来源标注为 4.5。图解用于理解系统与组件之间的关系；具体耐久、功率和兼容性请与本站当前物品快照对照。',
 'kit-mining':'校准与采矿图解已作为任务攻略收录。矿种雷达回波、抗性与不稳定性可在矿业资料中比较，矿头与模块的选择应同时核对尺寸、槽位和功率。'
};
community.data.forEach(n=>{if(facts[n.id])n.summary=facts[n.id];});
const coverage={kitsune:'已收录 18 篇授权图文，38 张完整攻略图，保留图内署名。',scminer:'已收录矿物、矿头公开参数与 18 份精炼站设施档案，附独立矿种修正与站内关联。',everark:'已读取公开页面和工具分类；本地参数另有独立来源，未将工具计算结果伪装为导入数据。',erkul:'公开配装工具作为功能对照；本站提供独立的组件、挂架与候选比对，不复制未公开的计算结果。',spviewer:'公开性能工具作为功能对照；本站提供尺寸沙盒及独立飞船参数，不将外部模拟值当作实测。',uex:'公开物品价格、地点关系及精炼站矿种修正已进入本站装备、矿物与精炼资料。',flow:'本站制造工作台包含配方、产物、材料与品质说明；品质模拟与实际产物属性分别标注。',exec:'公开机库循环状态由本站首页侧栏展示；社区推算与官方服务监控分别标注。',wiki:'百科事实与游戏快照的辅助核对来源；官方与 Wiki 原文入口保留。'};
const sourceModules={kitsune:'/guides',scminer:'/industry?kind=material',everark:'/library?kind=items',erkul:'/library?kind=ships',spviewer:'/sandbox',wiki:'/library',uex:'/industry?kind=material',flow:'/industry',exec:'/#hangar'};
const catalog={checked_at:'2026-10-24',categories:{event:'活动',dungeon:'副本',poi:'兴趣点',mission:'任务',systems:'玩法与系统'},guides,sources:community.sources.map(s=>({...s,coverage:coverage[s.id],local_url:sourceModules[s.id]||'/library'})),notes:community.data};
if(fs.existsSync('sources/wikelo-guide-override.json')){const replacement=JSON.parse(fs.readFileSync('sources/wikelo-guide-override.json'));const index=catalog.guides.findIndex(g=>g.id===replacement.id);if(index>=0)catalog.guides[index]=replacement;}
fs.mkdirSync('public/guides',{recursive:true});fs.writeFileSync('public/guides/catalog.json',JSON.stringify(catalog,null,2));db.close();
console.log(`${guides.length} guides / ${guides.reduce((n,g)=>n+g.images.length,0)} images / ${catalog.notes.length} source notes`);

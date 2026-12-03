import fs from 'node:fs';import {DatabaseSync} from 'node:sqlite';
const db=new DatabaseSync('storage/library.sqlite',{readOnly:true}),read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const source=read('sources/wikelo/verified-missions.json'),byId=new Map();
for(const r of db.prepare("SELECT payload FROM details WHERE kind IN ('items','ships')").all()){const x=JSON.parse(r.payload);if(x.raw?.uuid)byId.set(x.raw.uuid,x);}
const materials=new Map(db.prepare("SELECT id,name,payload FROM industry_nodes WHERE kind='material'").all().map(x=>[x.name,x]));
const titles=Object.fromEntries(`Armor with horn and string|角饰与绳结护甲
Armor with Vanduul|范杜尔风格护甲
Asgard Fight Mod|阿斯加德战斗改装
ATLS Cool Metal Color|ATLS 冷色金属涂装
ATLS Orange Line|ATLS 橙色线条涂装
ATLS Snowland Color|ATLS 雪地涂装
Big Style LMG|大风格轻机枪
Build a Mod Scorpius|天蝎座改装
Clipper Fight Now|快帆出战
Curious Weapon|奇异武器
Do Lava Suit|熔岩护甲套装
Extra Special Wolf|特别的阿尔法狼
F8 War Mod|F8 战斗改装
Firebird Mod|火鸟改装
Fortune ship for you|为你准备的财富号
Fun Kopion Skull Gun|趣味寇骈犬头骨枪
Fun Military Skull Gun|趣味军用头骨枪
Golem Rocks|石像鬼采矿改装
Guardian Fight Mod|守护者战斗改装
Guardian take down ship|守护者 QI 拦截改装
Guardian WiK-X|守护者 MX 特别版
Heavy and Bright|又重又亮
Hide Snow Suit|雪地隐蔽套装
Hot Shot|神射手
Make ATLS shoot|让 ATLS 开火
Make a Ursa Mod|大熊座医疗型改装
Make glowy armor|制作发光护甲
Make jumpy ATLS shoot|让跳跃型 ATLS 开火
Make VOLT shotgun angrier|强化 VOLT 霰弹枪
Monolith Armor Very Smooth|巨石护甲特别版
More than a Max|不止是 MAX
Most Special Wolf|最特别的狼
New Move Big Starlancer Ship|星际枪骑兵 TAC 战斗改装
Now make Polaris. Short Time Deal.|制造北极星 · 限时交易
Noxy Mod|诺克斯改装
Peregrine Wikelo Mod|游隼竞速改装
Prospects Look Good|勘探者前景不错
Prowler More Utility|徘徊者多用途改装
Pulse Plus|脉冲加强版
Ready for RAFT?|准备好木筏了吗？
Red Fight Apollo|红色战斗阿波罗
Red Fight Armor|红色战斗护甲
Red Fight Shotgun|红色战斗霰弹枪
RSI Meteor Mod|流星隐形改装
Shiny Builder Suit|闪亮的工程套装
Sneaky Stabber|隐形闪电战斗改装
Sneaky Starfighter Ion|战神离子隐形改装
Snow Snipe|雪地狙击枪
Special Idris For Killing|伊德里斯战斗特别版
Spirit Cargo mod|C1 精神货运改装
Starfighter Inferno Special|战神炼狱特别版
Starlifter A2 War Mod|A2 大力神战斗改装
Suit Up Take Off|整装起飞
Test Armor|测试护甲
Too Much Gun|重火力机枪
Trade Council Scrip for Favors?|堂会凭证换人情
Trade Merc Scrip for Favors?|雇佣兵凭证换人情
Trade Worm Parts for Favors?|虫类部位换人情
Turn Things to Favor|物品换人情
Upgrade Intrepid|无畏者升级
Very Hungry|非常饿
Want Polaris? Need something special.|想要北极星？需要特别的东西
Want Taurus ship|想要金牛座
What is Terrapin?|水龟医疗型特别版
Where Wolf? Here Wolf|狼就在这里
Wikelo Arrive to System|维克洛来到星系
Wikelo Navy F7|F7 海军改装
Yormandi Gun|约曼迪机枪
Your Best Shot|你的最佳一击
Zeus Cargo Special|宙斯货运特别版
Zeus Special|宙斯特别版`.split('\n').map(l=>l.split('|')));
const names={'Wikelo Favor':'维克洛的人情','MG Scrip':'雇佣兵凭证','Council Scrip':'堂会凭证','Polaris Bit':'北极星零件','Quantainium':'量子矿','Copper':'铜','Tungsten':'钨','Corundum':'刚玉','Savrilium':'萨维利姆','Carinite':'卡里石','Carinite (Pure)':'卡里石（纯）','Tundra Kopion Horn':'苔原寇骈犬角','Argo ATLS':'阿尔戈 ATLS','Argo ATLS IKTI':'阿尔戈 ATLS IKTI 武装型','Argo ATLS GEO IKTI':'阿尔戈 ATLS GEO IKTI 武装跳跃型','ATLS Cool Metal Color':'ATLS 冷色金属涂装','ATLS Orange Line':'ATLS 橙色线条涂装','ATLS Snowland Color':'ATLS 雪地涂装'};
Object.assign(names,{'Irradiated Valakkar Fang (Apex)':'辐照瓦拉卡之牙（顶级）','Irradiated Valakkar Fang (Adult)':'辐照瓦拉卡之牙（成年）','Irradiated Valakkar Fang (Juvenile)':'辐照瓦拉卡之牙（幼体）','Irradiated Valakkar Pearl (Grade AAA)':'辐照瓦拉卡珍珠（AAA 级）','Irradiated Valakkar Pearl (Grade AA)':'辐照瓦拉卡珍珠（AA 级）','Tevarin War Service Marker (Pristine)':'泰瓦林战争服役徽记（完好）','Large Artifact Fragment (Pristine)':'大型遗物碎片（完好）','DCHS-05 Orbital Positioning Comp-Board':'DCHS-05 轨道定位计算板','Yormandi Tongue':'约曼迪舌头','Yormandi Eye':'约曼迪眼球','Irradiated Kopion Horn':'辐照寇骈犬角','Sadaryx':'萨达里克斯','Monolith Armor Legs':'巨石护甲腿部','Monolith Armor Core':'巨石护甲躯干'});
for(const family of ['PWL','RGL','XTL'])for(const n of [1,2,3])names['RCMBNT-'+family+'-'+n]='RCMBNT-'+family+'-'+n+' 重组器模块';
const variants={'Wikelo War Special':'维克洛战斗特别版','Wikelo Work Special':'维克洛工业特别版','Wikelo Sneak Special':'维克洛隐形特别版','Wikelo Speedy Special':'维克洛竞速特别版','Wikelo Savior Special':'维克洛救援特别版','Wikelo Special':'维克洛特别版','Wikelo':'维克洛版'};
function zh(x){if(names[x.name])return names[x.name];const local=byId.get(x.uuid);if(local?.zh)return local.zh;let name=x.name||'未命名';for(const [en,cn] of Object.entries(variants))if(name.includes(en)){name=name.replace(en,cn);break;}return name;}
function item(x){const local=byId.get(x.uuid);return {uuid:x.uuid,name:x.name,zh:zh(x),slug:local?.permalink||null,thumbnail:local?.thumbnail||null,material_id:materials.get(x.name)?.id||null,source_url:x.web_url||x.web_item_link||null,amount:x.amount??null};}
const data=source.data.filter(m=>m.released===true&&!m.not_for_release&&!m.work_in_progress).map(m=>({id:m.uuid,name:m.title,zh:titles[m.title]||m.title,category:m.mission_type==='Wikelo - Vehicles'?'vehicles':m.title==='Wikelo Arrive to System'?'intro':m.title==='Very Hungry'?'supplies':m.debug_name.includes('Favours')?'currency':/Armor|Arm|Suit|Util|Molten|SuperHeavyCombat|GreyHeavyCombat|AD_Hush|_Battle/i.test(m.debug_name)?'armor':'weapons',version:m.version,source_url:m.web_url,orders:(m.hauling_orders||[]).map(o=>({...item(o),kind:o.kind,min:o.kind==='Resource'?o.min_scu:o.min_amount,max:o.kind==='Resource'?o.max_scu:o.max_amount,unit:o.kind==='Resource'?'SCU':'件',alternatives:(o.items||[]).map(item)})),reward_groups:(m.reward_groups||[]).map(g=>({index:g.group_index,weight:g.weight,owner_only:g.award_only_to_mission_owner,items:g.items.map(item)})),blueprints:(m.blueprints||[]).map(g=>({chance:g.drop_chance_percent,items:(g.items||[]).map(i=>({...item(i),recipe_id:db.prepare("SELECT id FROM industry_nodes WHERE kind='recipe' AND json_extract(payload,'$.raw.output_item_uuid')=? LIMIT 1").get(i.uuid)?.id||null,source_url:i.web_blueprint_link}))})),prerequisites:(m.prerequisite_groups||[]).map(g=>({required_count:g.required_count,missions:(g.missions||[]).map(x=>({id:x.uuid,name:x.title,zh:titles[x.title]||x.title})),excluded:(g.excluded_tags||[]).map(t=>t.name),tags:(g.required_tags||[]).map(t=>t.name)})),reputation:m.reputation_prerequisite||null,reputation_gain:m.reputation_gained||[],max_crime_stat:m.max_crime_stat,once_only:m.once_only,cost:m.cost,hidden_in_mobiglas:m.hidden_in_mobiglas}));
if(data.some(x=>x.zh===x.name))throw Error('缺少合约中文标题');if(new Set(data.map(x=>x.version)).size!==1)throw Error('不可混用版本');
const catalog={checked_at:source.checked_at,version:data[0].version,source:'Star Citizen Wiki API · 游戏任务提取数据',source_url:'https://api.star-citizen.wiki/missions',location_source:'https://starcitizen.tools/Wikelo',translation:'中文名称由本地资料库及本站整理；保留英文原名与 UUID。',stations:[{name:'达西站',en:'Wikelo Emporium Dasi Station',region:'赫斯顿 / Hurston'},{name:'赛洛站',en:'Wikelo Emporium Selo Station',region:'十字军 / Crusader'},{name:'金加站',en:'Wikelo Emporium Kinga Station',region:'微科 / microTech'}],data};
fs.writeFileSync('public/wikelo-data.json',JSON.stringify(catalog));console.log(JSON.stringify({missions:data.length,categories:Object.fromEntries([...new Set(data.map(x=>x.category))].map(k=>[k,data.filter(x=>x.category===k).length])),version:catalog.version}));db.close();

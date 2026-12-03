
        const LANG_STORAGE_KEY = "wb_ui_lang";
        const HANGAR_CACHE_KEY = "wb_hangar_data";
        const HANGAR_SYNC_DEBUG_CACHE_KEY = "wb_hangar_sync_debug";
        const HANGAR_EXTENSION_SEEN_KEY = "wb_hangar_extension_seen";
        const API_SHIPS_CACHE_KEY = "wb_api_ships_cache";
        const API_CONFIG_CACHE_KEY = "wb_api_config_cache";
        const API_CALCULATE_CACHE_KEY = "wb_api_calculate_cache";
        const API_CACHE_VERSION_KEY = "wb_api_cache_version";
        const API_CACHE_TTL_MS = 4 * 60 * 60 * 1000;
        const API_CALCULATE_CACHE_MAX_ENTRIES = 30;
        const HANGAR_EXTENSION_NAME = "风雪姬 WB 计算器助手";
        const HANGAR_EXTENSION_CHROME_URL = "https://chrome.google.com/webstore/detail/gienlgccialemgdojhnogcedclegjfoh";
        const HANGAR_EXTENSION_EDGE_URL = "https://microsoftedge.microsoft.com/addons/detail/aolgkpchkeakblgpfidcmokhhjbnipfe";
        const RSI_ACCOUNT_URL = "https://robertsspaceindustries.com/account/pledges";

        const I18N = {
            zh: {
                "meta.title": "星际公民 WB 升级路线计算器",
                "header.title": "🚀 星际公民 WB 路线计算器",
                "header.subtitle": "Warbond CCU Chain Optimizer",
                "lang.label": "语言",
                "lang.zh": "中文",
                "lang.en": "English",
                "tabs.ships": "选择起止飞船",
                "tabs.config": "计算参数",
                "tabs.manual": "手动 WB 数据",
                "tabs.hangar": "RSI 库存同步",
                "cards.ships.title": "选择起止飞船",
                "cards.ships.from": "起始飞船",
                "cards.ships.to": "目标飞船",
                "cards.config.title": "计算参数",
                "cards.config.timeLimit": "WB 限时 (最近X天内出过的优惠)",
                "cards.config.maxMsrp": "最高价格限制 ($)",
                "cards.config.mode": "计算规则",
                "cards.config.repriceCcu": "使用涨价 CCU",
                "cards.config.repriceCcuHint": "开启后，将把手动维护的涨价前旧价入口纳入计算。",
                "cards.config.repriceCcuOff": "不使用",
                "cards.config.repriceCcuOn": "使用",
                "cards.config.exclude": "排除飞船",
                "cards.config.excludeHint": "不可作为中间节点",
                "cards.manual.title": "手动 WB 数据",
                "cards.manual.add": "添加",
                "cards.manual.tip": "起始飞船 = 这张 CCU/WB 的起点；目标飞船 = 这张 CCU/WB 的终点；实付 = 这张 CCU/WB 实际支付的金额。",
                "cards.hangar.title": "RSI 库存同步",
                "cards.hangar.tip": "机库同步完成后，请点击「查看并导入」选择要参与计算的 CCU/WB；未导入的库存不会用于计算。",
                "cards.hangar.sync": "🔄 同步库存",
                "cards.hangar.import": "📋 查看并导入",
                "cards.hangar.clear": "🗑 清空已选",
                "cards.hangar.statusIdle": "未同步 · 需安装插件并在 RSI 官网登录",
                "result.mode.classic": "经典模式",
                "result.mode.graph": "图编辑器",
                "result.mode.title": "结果模式",
                "graph.error.selectShips": "请先在上方选择起始飞船和目标飞船。",
                "graph.title": "图编辑器",
                "graph.generate": "🔍 开始计算",
                "graph.generating": "计算中...",
                "graph.currentNode": "当前节点",
                "graph.unselected": "未选择",
                "graph.anchor.empty": "先点击开始计算，再点击图上的某个节点。",
                "graph.summary.title": "当前汇总",
                "graph.summary.totalCost": "主链总价",
                "graph.summary.directCost": "直升总价",
                "graph.summary.savings": "节省",
                "graph.validation.empty": "还没有图数据。",
                "graph.canvas.eyebrow": "画布",
                "graph.action.eyebrow": "节点操作",
                "graph.undo.default": "撤回上一步",
                "graph.undo.added": "撤回新增",
                "graph.redo.default": "重做上一步",
                "graph.redo.added": "重做新增",
                "graph.inspector.noSelection": "未选择节点",
                "graph.inspector.desc": "选中某个节点后，这里会给出更自然的下一步。",
                "graph.inspector.descShip": "这是特殊节点。推荐会优先把低花费、好衔接的候选排在前面。",
                "graph.inspector.descUpgrade": "推荐机制：只看当前输出飞船之后更高价值的候选，优先低花费、高性价比，并尽量保留中间可插入空间，同时排除画布里已有的同一段。",
                "graph.tab.recommend": "推荐",
                "graph.tab.manual": "手动",
                "graph.tab.auto": "自动",
                "graph.recommend.title": "推荐下一步",
                "graph.recommend.empty": "先选中一个节点。",
                "graph.recommend.loading": "正在整理下一步...",
                "graph.recommend.none": "当前没有可推荐的升级选择。",
                "graph.recommend.filterAll": "全部",
                "graph.recommend.filterWb": "只看 WB",
                "graph.recommend.showMore": "查看更多候选（{count}）",
                "graph.recommend.hideMore": "收起更多候选",
                "graph.manual.title": "手动选择",
                "graph.manual.hangar": "机库券",
                "graph.manual.hangarPlaceholder": "不使用机库券",
                "graph.manual.cost": "自定义花费（美元）",
                "graph.manual.costPlaceholder": "例如 10",
                "graph.manual.usedWb": "按 WB/折扣记录",
                "graph.manual.add": "手动添加为下一级",
                "graph.branch.delete": "删除当前分支及后续",
                "graph.auto.title": "自动到目标船",
                "graph.auto.build": "从这里自动计算",
                "graph.auto.calculating": "计算中...",
                "graph.targetShip": "目标船",
                "graph.option.chooseShip": "请选择飞船",
                "graph.leaf.nextStep": "下一步",
                "graph.node.fallback": "节点",
                "graph.node.type.start": "起点",
                "graph.node.type.end": "目标",
                "graph.node.type.discount": "WB / 折扣",
                "graph.node.type.standard": "标准 CCU",
                "graph.node.detail.start": "起始",
                "graph.node.detail.target": "目标",
                "graph.node.detail.direct": "直升",
                "graph.node.detail.savings": "节省",
                "graph.anchor.start": "起点",
                "graph.anchor.end": "终点",
                "graph.anchor.shipNode": "这是{role}节点。",
                "graph.anchor.edgeCounts": "当前连入 {incoming} 条，连出 {outgoing} 条。",
                "graph.anchor.shipHint": "从这里出发时，系统会优先给出更像“下一步”的少量推荐。",
                "graph.anchor.currentOutput": "当前落点：{ship}",
                "graph.anchor.sourcePaid": "来源：{source} · 实付 {cost}",
                "graph.anchor.expanded": "已展开",
                "graph.anchor.canExtend": "可延伸",
                "graph.node.cumCost": "累计花费:",
                "graph.node.cumSave": "累计节省:",
                "graph.suggestion.badge.easy": "最顺手",
                "graph.suggestion.badge.saving": "省钱点",
                "graph.suggestion.badge.standard": "标准 CCU",
                "graph.suggestion.badge.more": "更多",
                "graph.suggestion.desc.easy": "成本低，适合作为从当前节点继续往下走的一步。",
                "graph.suggestion.desc.saving": "{source} 可直接利用，适合优先吃掉便宜机会。",
                "graph.suggestion.desc.standard": "不依赖历史 WB，适合作为稳定可买的延伸方案。",
                "graph.suggestion.desc.more": "备用延伸方案，已自动排除画布里存在的同一段。",
                "graph.suggestion.add": "添加为下一级",
                "graph.suggestion.metric.target": "跳到",
                "graph.suggestion.metric.cost": "花费",
                "graph.suggestion.metric.savings": "节省",
                "graph.source.manualWb": "手动 WB",
                "graph.source.manualCcu": "手动 CCU",
                "graph.source.historyWb": "历史 WB",
                "graph.source.repriceCcu": "涨价 CCU",
                "graph.source.standardCcu": "标准 CCU",
                "graph.source.hangarWb": "库存 WB",
                "graph.source.hangarCcu": "库存 CCU",
                "graph.error.hostRequired": "图编辑器需要从首页读取当前设置。",
                "graph.error.baseSettings": "请先完成上方基础设置。",
                "graph.error.d3": "D3 资源还没有加载成功，图编辑器暂时无法渲染。",
                "graph.error.sameShip": "起始船和目标船不能相同。",
                "graph.error.seedFailed": "生成默认主链失败",
                "graph.error.selectNode": "请先选择一个节点。",
                "graph.error.noOutput": "当前节点没有可用的输出飞船。",
                "graph.error.candidatesFailed": "加载候选失败",
                "graph.error.candidateNotAttach": "这个候选不能直接接在当前节点后面。",
                "graph.error.noAppend": "没有可追加的节点。",
                "graph.error.manualMissing": "请先选择当前节点和手动目标船。",
                "graph.error.branchDeleteMissing": "请先选中一个新增分支节点。",
                "graph.error.autoMissing": "请先选择当前节点和自动目标船。",
                "graph.error.autoInvalid": "自动计算需要一个高于当前节点的目标船。",
                "graph.error.autoFailed": "自动计算失败",
                "graph.loading.seed": "正在生成默认主链...",
                "graph.loading.candidates": "正在为当前节点整理更自然的下一步...",
                "graph.loading.auto": "正在从当前节点自动计算到目标船...",
                "graph.validation.incomplete": "当前主链不完整，请撤回最近的新增操作或重新生成默认主链。",
                "graph.validation.branchComplete": "当前已有 {count} 个新增节点，主链仍然完整。你可以继续点节点做下一步。",
                "graph.validation.candidatesReady": "已为当前节点整理出 {count} 个可选延伸，但默认只展示更值得先看的几条。",
                "graph.validation.noCandidates": "当前节点没有更高价值的下一步候选。",
                "graph.ready": "图编辑器已就绪，会使用上方当前设置生成主链。",
                "graph.error.initFailed": "初始化失败",
                "graph.validation.contextChanged": "上方设置已经变化；如果要套用新设置，请重新生成默认主链。",
                "graph.fullscreen.enter": "⛶ 沉浸全屏",
                "graph.fullscreen.exit": "退出全屏",
                "mode.default": "自动最优",
                "mode.cheapest": "最省钱",
                "mode.prefer_hangar": "优先机库",
                "mode.no_hangar": "不使用机库",
                "modal.title": "📦 选择要导入的升级券",
                "modal.selectAll": "全选",
                "modal.clearAll": "取消全选",
                "modal.apply": "✅ 加入手动列表",
                "calc.start": "🔍 开始计算",
                "calc.loading": "计算中...",
                "ph.from": "搜索起始飞船...",
                "ph.to": "搜索目标飞船...",
                "ph.exclude": "搜索要排除的飞船...",
                "ph.manualFrom": "WB 起始飞船...",
                "ph.manualTo": "WB 目标飞船...",
                "ph.manualPrice": "实际支付金额 ($)",
                "dropdown.noMatch": "无匹配结果",
                "error.loadShips": "加载飞船失败: {msg}",
                "error.manualFrom": "请先选择 WB 起始飞船",
                "error.manualTo": "请选择 WB 目标飞船",
                "error.manualSame": "起始飞船与目标飞船不能相同",
                "error.manualMsrp": "起始飞船面值必须低于目标飞船",
                "error.manualPrice": "请输入有效的实际支付金额",
                "error.selectShips": "请完整选择起始与目标飞船",
                "error.calculateService": "计算服务异常",
                "manual.priceLabel": "实付",
                "manual.forceTitle": "开启后，计算将强制经过这条手动 WB",
                "manual.force": "强制",
                "result.noBetter": "没有比原价直升更优惠的路线",
                "result.directCost": "直接升级费用",
                "result.summary.direct": "标准升级费用",
                "result.summary.total": "优化后实付",
                "result.summary.savings": "总节省",
                "result.summary.seedToggle": "汇总金额包含种子船价格",
                "result.summary.seedToggleHint": "关闭后，汇总金额与累计总实付只显示后续补差，不含起始船价格。",
                "result.routeTitle": "📍 升级路线",
                "result.exportImage": "🖼 生成图片",
                "result.disableShip": "禁用此船",
                "result.disabledShip": "已禁用",
                "result.tag.hangarWb": "库存WB",
                "result.tag.hangarCcu": "库存CCU",
                "result.tag.manual": "手填",
                "result.tag.repriceCcu": "涨价CCU",
                "result.tag.ccu": "CCU",
                "result.step.original": "原价",
                "result.step.paid": "实付",
                "result.step.stepSavings": "本环节节省",
                "result.step.accumulated": "累计总实付",
                "result.step.currentMsrp": "当前船只面值",
                "image.noResult": "暂无可导出的结果",
                "image.generating": "生成中...",
                "image.success": "✅ 已生成",
                "image.failed": "生成失败，请重试。",
                "image.libMissing": "图片生成库加载失败，请刷新页面后重试",
                "image.titleFromTo": "升级路线：{from} → {to}",
                "image.titleSubtitle": "SC WB 路线快照",
                "image.disclaimer": "声明：本图片结果仅供参考，请以 RSI 当前活动页面为准。",
                "image.authorLabel": "作者",
                "image.authorName": "风吹风雨夜雨",
                "image.dateLabel": "生成日期",
                "image.qqLabel": "QQ群",
                "hangar.relative.justNow": "刚刚",
                "hangar.relative.min": "{n} 分钟前",
                "hangar.relative.hour": "{n} 小时前",
                "hangar.relative.day": "{n} 天前",
                "hangar.sync.connectingBtn": "⏳ 连接中...",
                "hangar.sync.connectingStatus": "正在连接插件...",
                "hangar.sync.pageBtn": "⏳ 第 {page} 页...",
                "hangar.sync.pageStatus": "同步中，正在读取第 {page} 页...",
                "hangar.sync.pluginError": "插件已连接，但读取库存失败，请确认已在 RSI 官网登录且插件权限正常",
                "hangar.sync.installNeededStatus": "未检测到插件，请先安装后再同步",
                "hangar.sync.extensionUnavailableStatus": "未检测到插件响应；如果刚安装插件，请先刷新当前页面后再同步",
                "hangar.sync.extensionUnavailableError": "未收到插件响应，请刷新页面后重试；若仍失败请检查插件权限和 RSI 登录状态",
                "hangar.sync.loginRequiredStatus": "插件已连接，但未检测到 RSI 登录状态，请先在 RSI 官网登录后再同步",
                "hangar.sync.identifyError": "插件已连接，但校验 RSI 登录状态失败，请稍后重试",
                "hangar.sync.unsupportedOriginStatus": "当前页面地址不在插件支持列表中，请改用 localhost、127.0.0.1 或正式站点访问",
                "hangar.sync.summary": "上次同步: {time}，共 {total} 条（WB: {wb} / CCU: {ccu}）",
                "hangar.sync.failed": "❌ {msg}",
                "hangar.login.title": "登录 RSI 后继续同步",
                "hangar.login.desc": "插件已经连接成功，但当前浏览器里没有检测到 RSI 登录状态。请先打开 RSI 官网完成登录，再回到此页面重新同步。",
                "hangar.login.openRsi": "打开 RSI 官网",
                "hangar.login.close": "我知道了",
                "hangar.modal.groupWb": "🟣 WB 升级券",
                "hangar.modal.groupCcu": "🔵 标准 CCU",
                "hangar.modal.added": "已添加",
                "hangar.selected.cost": "成本",
                "hangar.selected.forceTitle": "开启后，计算将强制经过这条库存升级券",
                "hangar.selected.force": "强制",
                "hangar.install.title": "安装库存同步插件",
                "hangar.install.desc": "未检测到插件响应。请确认已安装“风雪姬 WB 计算器助手”；如果刚安装完成，请刷新当前页面后再同步。你可以根据当前浏览器前往 Chrome 商店或 Edge 插件商店安装。",
                "hangar.install.nameLabel": "插件名称",
                "hangar.install.chrome": "前往 Chrome 商店安装",
                "hangar.install.edge": "前往 Edge 插件商店安装",
                "hangar.install.close": "我知道了",
                "footer.title": "使用说明与注意事项",
                "footer.notesTitle": "注意事项",
                "footer.communityTitle": "社群与支持",
                "footer.note1": "历史 WB 数据主要从 2025 年开始记录，2025 年之前的数据覆盖不完整，仅供参考。",
                "footer.note2": "当前计算结果会受到历史活动、手动 WB、机库库存等数据影响，结果仅代表当前条件下的推导方案。",
                "footer.note3": "当前算法暂未加入推荐权重 CCU 机制，部分链路可能与实际最优选择存在差异，请结合当前活动页面、个人库存和实际需求自行判断，勿直接照搬。",
                "footer.qqPrefix": "玩家交流群：QQ群",
                "footer.qqSuffix": "（萌新和老玩家都可加入，日常可交流配船、WB链路、挖矿、任务、跑商等玩法）。",
                "footer.invitePrefix": "邀请码",
                "footer.inviteSuffix": "（如果你愿意支持一下，可在注册或绑定时使用）。",
                "footer.shopPrefix": "闲鱼店铺（提供 CCU/WB/皮肤/整船等）",
                "footer.shopName": "风吹风雨夜雨",
            },
            en: {
                "meta.title": "StarCitien WB Upgrade Planner",
                "header.title": "🚀 StarCitien WB Route Planner",
                "header.subtitle": "Warbond CCU Chain Optimizer",
                "lang.label": "Language",
                "lang.zh": "Chinese",
                "lang.en": "English",
                "tabs.ships": "Ship Selection",
                "tabs.config": "Calculation Params",
                "tabs.manual": "Manual WB Data",
                "tabs.hangar": "RSI Hangar Sync",
                "cards.ships.title": "Select Start / Target Ship",
                "cards.ships.from": "Start Ship",
                "cards.ships.to": "Target Ship",
                "cards.config.title": "Calculation Params",
                "cards.config.timeLimit": "WB lookback window (days)",
                "cards.config.maxMsrp": "Max MSRP ($)",
                "cards.config.mode": "Solver Mode",
                "cards.config.repriceCcu": "Use Reprice CCU",
                "cards.config.repriceCcuHint": "When enabled, manually maintained old-price reprice entries are included in calculation.",
                "cards.config.repriceCcuOff": "Disabled",
                "cards.config.repriceCcuOn": "Enabled",
                "cards.config.exclude": "Excluded Ships",
                "cards.config.excludeHint": "Not usable as middle nodes",
                "cards.manual.title": "Manual WB Data",
                "cards.manual.add": "Add",
                "cards.manual.tip": "Start ship = the start of this CCU/WB; Target ship = the end of this CCU/WB; Paid = Amount actually paid for this CCU/WB.",
                "cards.hangar.title": "RSI Hangar Sync",
                "cards.hangar.tip": "After syncing your hangar, click View & Import to choose the CCU/WB items for calculations; unimported items are ignored.",
                "cards.hangar.sync": "🔄 Sync Hangar",
                "cards.hangar.import": "📋 View & Import",
                "cards.hangar.clear": "🗑 Clear Selected",
                "cards.hangar.statusIdle": "Not synced · install extension and log in on RSI website",
                "result.mode.classic": "Classic Mode",
                "result.mode.graph": "Graph Editor",
                "result.mode.title": "Result Mode",
                "graph.error.selectShips": "Please select both start and target ships above first.",
                "graph.title": "Graph Editor",
                "graph.generate": "🔍 Calculate",
                "graph.generating": "Generating...",
                "graph.currentNode": "Current Node",
                "graph.unselected": "None",
                "graph.anchor.empty": "Click Calculate first, then click a node on the graph.",
                "graph.summary.title": "Current Summary",
                "graph.summary.totalCost": "Main Chain Cost",
                "graph.summary.directCost": "Direct Cost",
                "graph.summary.savings": "Savings",
                "graph.validation.empty": "No graph data yet.",
                "graph.canvas.eyebrow": "Canvas",
                "graph.action.eyebrow": "Node Action",
                "graph.undo.default": "Undo Last Step",
                "graph.undo.added": "Undo Added Nodes",
                "graph.redo.default": "Redo Last Step",
                "graph.redo.added": "Redo Added Nodes",
                "graph.inspector.noSelection": "No Node Selected",
                "graph.inspector.desc": "After selecting a node, this panel offers a more natural next step.",
                "graph.inspector.descShip": "This is a special ship node. Lower-cost, easier-to-extend candidates are ranked first.",
                "graph.inspector.descUpgrade": "Recommendations only look at higher-value candidates after the current output ship, prioritizing lower spend, better value, and preserving more intermediate space while excluding duplicate segments already on the canvas.",
                "graph.tab.recommend": "Recommend",
                "graph.tab.manual": "Manual",
                "graph.tab.auto": "Auto",
                "graph.recommend.title": "Recommended Next Step",
                "graph.recommend.empty": "Select a node first.",
                "graph.recommend.loading": "Preparing next steps...",
                "graph.recommend.none": "There are no recommended upgrade choices right now.",
                "graph.recommend.filterAll": "All",
                "graph.recommend.filterWb": "WB Only",
                "graph.recommend.showMore": "Show More Candidates ({count})",
                "graph.recommend.hideMore": "Show Fewer Candidates",
                "graph.manual.title": "Manual Selection",
                "graph.manual.hangar": "Hangar Upgrade",
                "graph.manual.hangarPlaceholder": "Do Not Use Hangar Upgrade",
                "graph.manual.cost": "Custom Cost (USD)",
                "graph.manual.costPlaceholder": "e.g. 10",
                "graph.manual.usedWb": "Record as WB/discount",
                "graph.manual.add": "Add Manually As Next Level",
                "graph.branch.delete": "Delete This Branch And Following",
                "graph.auto.title": "Auto To Target Ship",
                "graph.auto.build": "Auto Calculate From Here",
                "graph.auto.calculating": "Calculating...",
                "graph.targetShip": "Target Ship",
                "graph.option.chooseShip": "Select ship",
                "graph.leaf.nextStep": "Next",
                "graph.node.fallback": "Node",
                "graph.node.type.start": "Start",
                "graph.node.type.end": "Target",
                "graph.node.type.discount": "WB / Discount",
                "graph.node.type.standard": "Standard CCU",
                "graph.node.detail.start": "Start",
                "graph.node.detail.target": "Target",
                "graph.node.detail.direct": "Direct",
                "graph.node.detail.savings": "Savings",
                "graph.anchor.start": "start",
                "graph.anchor.end": "target",
                "graph.anchor.shipNode": "This is the {role} node.",
                "graph.anchor.edgeCounts": "Incoming {incoming}, outgoing {outgoing}.",
                "graph.anchor.shipHint": "From here, the system prioritizes a few options that feel like natural next steps.",
                "graph.anchor.currentOutput": "Current output: {ship}",
                "graph.anchor.sourcePaid": "Source: {source} · Paid {cost}",
                "graph.anchor.expanded": "Expanded",
                "graph.anchor.canExtend": "Extendable",
                "graph.node.cumCost": "Total spend:",
                "graph.node.cumSave": "Total savings:",
                "graph.suggestion.badge.easy": "Easy Pick",
                "graph.suggestion.badge.saving": "Saving",
                "graph.suggestion.badge.standard": "Standard CCU",
                "graph.suggestion.badge.more": "More",
                "graph.suggestion.desc.easy": "Low cost, suitable as the next step from the current node.",
                "graph.suggestion.desc.saving": "{source} is directly usable, good for taking the cheaper opportunity first.",
                "graph.suggestion.desc.standard": "Does not depend on historical WB, suitable as a stable buyable extension.",
                "graph.suggestion.desc.more": "Backup extension option; duplicate segments already on the canvas are excluded.",
                "graph.suggestion.add": "Add As Next Level",
                "graph.suggestion.metric.target": "Target",
                "graph.suggestion.metric.cost": "Spend",
                "graph.suggestion.metric.savings": "Save",
                "graph.source.manualWb": "Manual WB",
                "graph.source.manualCcu": "Manual CCU",
                "graph.source.historyWb": "Historical WB",
                "graph.source.repriceCcu": "Reprice CCU",
                "graph.source.standardCcu": "Standard CCU",
                "graph.source.hangarWb": "Hangar WB",
                "graph.source.hangarCcu": "Hangar CCU",
                "graph.error.hostRequired": "Graph Editor must read the current settings from the home page.",
                "graph.error.baseSettings": "Please complete the settings above first.",
                "graph.error.d3": "D3 has not loaded successfully, so Graph Editor cannot render yet.",
                "graph.error.sameShip": "Start ship and target ship cannot be the same.",
                "graph.error.seedFailed": "Failed to generate default chain",
                "graph.error.selectNode": "Please select a node first.",
                "graph.error.noOutput": "The current node has no usable output ship.",
                "graph.error.candidatesFailed": "Failed to load candidates",
                "graph.error.candidateNotAttach": "This candidate cannot be attached directly after the current node.",
                "graph.error.noAppend": "No node can be appended.",
                "graph.error.manualMissing": "Please select the current node and a manual target ship first.",
                "graph.error.branchDeleteMissing": "Please select an added branch node first.",
                "graph.error.autoMissing": "Please select the current node and an auto target ship first.",
                "graph.error.autoInvalid": "Auto calculation needs a target ship above the current node.",
                "graph.error.autoFailed": "Auto calculation failed",
                "graph.loading.seed": "Generating default chain...",
                "graph.loading.candidates": "Preparing a more natural next step for the current node...",
                "graph.loading.auto": "Auto calculating from the current node to the target ship...",
                "graph.validation.incomplete": "The current main chain is incomplete. Undo the latest added action or regenerate the default chain.",
                "graph.validation.branchComplete": "{count} added nodes are present, and the main chain is still complete. You can keep clicking nodes for the next step.",
                "graph.validation.candidatesReady": "{count} extension candidates found for the current node. Only the most useful few are shown by default.",
                "graph.validation.noCandidates": "No higher-value next-step candidates are available for this node.",
                "graph.ready": "Graph Editor is ready and will use the current settings above to generate the main chain.",
                "graph.error.initFailed": "Initialization failed",
                "graph.validation.contextChanged": "The settings above have changed. Regenerate the default chain to apply them.",
                "graph.fullscreen.enter": "⛶ Focus Fullscreen",
                "graph.fullscreen.exit": "Exit Fullscreen",
                "mode.default": "Auto Best",
                "mode.cheapest": "Cheapest",
                "mode.prefer_hangar": "Prefer Hangar",
                "mode.no_hangar": "Ignore Hangar",
                "modal.title": "📦 Select Upgrades To Import",
                "modal.selectAll": "Select All",
                "modal.clearAll": "Clear",
                "modal.apply": "✅ Add To Manual List",
                "calc.start": "🔍 Calculate",
                "calc.loading": "Calculating...",
                "ph.from": "Search start ship...",
                "ph.to": "Search target ship...",
                "ph.exclude": "Search ships to exclude...",
                "ph.manualFrom": "WB start ship...",
                "ph.manualTo": "WB target ship...",
                "ph.manualPrice": "Amount paid ($)",
                "dropdown.noMatch": "No matching results",
                "error.loadShips": "Failed to load ships: {msg}",
                "error.manualFrom": "Please select WB start ship first",
                "error.manualTo": "Please select WB target ship",
                "error.manualSame": "Start ship and target ship cannot be the same",
                "error.manualMsrp": "Start ship MSRP must be lower than target ship",
                "error.manualPrice": "Please input a valid amount paid",
                "error.selectShips": "Please select both start and target ships",
                "error.calculateService": "Calculation service error",
                "manual.priceLabel": "Paid",
                "manual.forceTitle": "When enabled, solver will force this manual WB in path",
                "manual.force": "Force",
                "result.noBetter": "No route beats direct upgrade pricing",
                "result.directCost": "Direct upgrade cost",
                "result.summary.direct": "Direct Cost",
                "result.summary.total": "Optimized Paid",
                "result.summary.savings": "Total Savings",
                "result.summary.seedToggle": "Include seed ship price in totals",
                "result.summary.seedToggleHint": "When disabled, the summary totals and accumulated paid only show added spend after the starter ship.",
                "result.routeTitle": "📍 Upgrade Route",
                "result.exportImage": "🖼 Export Image",
                "result.disableShip": "Exclude This Ship",
                "result.disabledShip": "Excluded",
                "result.tag.hangarWb": "Hangar WB",
                "result.tag.hangarCcu": "Hangar CCU",
                "result.tag.manual": "Manual",
                "result.tag.repriceCcu": "Reprice CCU",
                "result.tag.ccu": "CCU",
                "result.step.original": "Original",
                "result.step.paid": "Paid",
                "result.step.stepSavings": "Step Saving",
                "result.step.accumulated": "Accumulated Paid",
                "result.step.currentMsrp": "Current MSRP",
                "image.noResult": "No result to export.",
                "image.generating": "Generating...",
                "image.success": "✅ Exported",
                "image.failed": "Failed to export image. Please try again.",
                "image.libMissing": "Image library failed to load. Refresh and try again.",
                "image.titleFromTo": "Upgrade Route: {from} → {to}",
                "image.titleSubtitle": "SC WB Route Snapshot",
                "image.disclaimer": "Disclaimer: This image is for reference only. Please verify with current RSI event pages.",
                "image.authorLabel": "Author",
                "image.authorName": "风吹风雨夜雨",
                "image.dateLabel": "Date",
                "image.qqLabel": "QQ Group",
                "hangar.relative.justNow": "just now",
                "hangar.relative.min": "{n} min ago",
                "hangar.relative.hour": "{n} hr ago",
                "hangar.relative.day": "{n} day ago",
                "hangar.sync.connectingBtn": "⏳ Connecting...",
                "hangar.sync.connectingStatus": "Connecting extension...",
                "hangar.sync.pageBtn": "⏳ Page {page}...",
                "hangar.sync.pageStatus": "Syncing, reading page {page}...",
                "hangar.sync.pluginError": "Extension connected, but hangar loading failed. Please confirm RSI login and extension permissions.",
                "hangar.sync.installNeededStatus": "Extension not detected. Install it before syncing.",
                "hangar.sync.extensionUnavailableStatus": "No extension response detected. If you just installed it, refresh this page before syncing again.",
                "hangar.sync.extensionUnavailableError": "Extension did not respond. Refresh the page and try again, then check extension permissions and RSI login status.",
                "hangar.sync.loginRequiredStatus": "Extension connected, but RSI login was not detected. Sign in on the RSI website before syncing.",
                "hangar.sync.identifyError": "Extension connected, but RSI login status verification failed. Please try again shortly.",
                "hangar.sync.unsupportedOriginStatus": "This page origin is not in the extension allowlist. Use localhost, 127.0.0.1, or the production site instead.",
                "hangar.sync.summary": "Last sync: {time}, total {total} (WB: {wb} / CCU: {ccu})",
                "hangar.sync.failed": "❌ {msg}",
                "hangar.login.title": "Sign in to RSI to continue",
                "hangar.login.desc": "The extension is connected, but no RSI login session was detected in this browser. Open the RSI website, sign in, then come back and sync again.",
                "hangar.login.openRsi": "Open RSI Website",
                "hangar.login.close": "Close",
                "hangar.modal.groupWb": "🟣 WB Upgrades",
                "hangar.modal.groupCcu": "🔵 Standard CCU",
                "hangar.modal.added": "Added",
                "hangar.selected.cost": "Cost",
                "hangar.selected.forceTitle": "When enabled, solver will force this hangar upgrade in path",
                "hangar.selected.force": "Force",
                "hangar.install.title": "Install Hangar Sync Extension",
                "hangar.install.desc": "No extension response was detected. Please confirm \"风雪姬 WB 计算器助手\" is installed; if you just installed it, refresh this page before syncing again. You can install it from the Chrome Web Store or Edge Add-ons based on your browser.",
                "hangar.install.nameLabel": "Extension Name",
                "hangar.install.chrome": "Open Chrome Web Store",
                "hangar.install.edge": "Open Edge Add-ons",
                "hangar.install.close": "Close",
                "footer.title": "Usage Notes",
                "footer.notesTitle": "Notes",
                "footer.communityTitle": "Community & Support",
                "footer.note1": "Historical WB records mainly start from 2025; coverage before 2025 is incomplete and for reference only.",
                "footer.note2": "Current results are affected by historical events, manual WB inputs, and hangar inventory data, and only represent a derived plan under the current conditions.",
                "footer.note3": "The current solver does not yet apply preferred-CCU weighting, so some routes may differ from the actual optimal choice. Please judge based on current event pages, your inventory, and your real needs rather than copying the result directly.",
                "footer.qqPrefix": "Community Group: QQ",
                "footer.qqSuffix": "(new and veteran players are welcome to chat about fitting, WB chains, mining, missions, and trading).",
                "footer.invitePrefix": "Referral Code",
                "footer.inviteSuffix": "(use it during registration/binding if you'd like to support).",
                "footer.shopPrefix": "Xianyu shop (CCU/WB/skins/full ships)",
                "footer.shopName": "风吹风雨夜雨",
            }
        };

        let currentLang = "zh";
        let lastSyncTimestamp = null;
        let latestResultData = null;
        let includeSeedShipPriceInTotals = false;
        let currentApiCacheVersion = null;

        let allShips = [];
        let fromShip = null;
        let toShip = null;

        let excludedShipIds = [];
        let manualWbItems = [];
        let selectedHangarItems = [];

        const {
            addTransientExcludedShip = (existingIds, shipId) => {
                const nextIds = Array.isArray(existingIds) ? existingIds.slice() : [];
                const normalizedId = Number(shipId);
                if (!Number.isInteger(normalizedId) || nextIds.includes(normalizedId)) {
                    return nextIds;
                }
                nextIds.push(normalizedId);
                return nextIds;
            },
            canQuickExcludeStepTarget = () => false,
            classifyHangarConnectResponse = (response) => {
                const normalizedCode = Number(response?.code);
                if (Number.isFinite(normalizedCode) && normalizedCode === 200) {
                    return {
                        state: "connected",
                        shouldOpenInstallModal: false,
                        messageKey: null,
                    };
                }
                if (!response || response.error === "timeout") {
                    return {
                        state: "unreachable",
                        shouldOpenInstallModal: true,
                        messageKey: "hangar.sync.extensionUnavailableStatus",
                    };
                }
                return {
                    state: "error",
                    shouldOpenInstallModal: false,
                    messageKey: "hangar.sync.pluginError",
                };
            },
            classifyHangarIdentifyResponse = (response) => {
                const normalizedCode = Number(response?.code);
                const payloadHandle = String(response?.payload?.handle || "").trim();
                const errorText = String(response?.error || response?.payload?.error || "").toLowerCase();

                if (!response || response.error === "timeout") {
                    return {
                        state: "error",
                        messageKey: "hangar.sync.identifyError",
                    };
                }
                if (normalizedCode === 200) {
                    return payloadHandle
                        ? { state: "logged_in", messageKey: null }
                        : { state: "login_required", messageKey: "hangar.sync.loginRequiredStatus" };
                }
                if (
                    (normalizedCode === 400 && errorText.includes("token not found")) ||
                    normalizedCode === 401 ||
                    normalizedCode === 403
                ) {
                    return {
                        state: "login_required",
                        messageKey: "hangar.sync.loginRequiredStatus",
                    };
                }
                return {
                    state: "error",
                    messageKey: "hangar.sync.identifyError",
                };
            },
            isHangarBridgeSupportedOrigin = () => true,
            computeDisplayedRouteMetrics = (result, fromShipMsrpCents, includeSeedShipPrice) => {
                const includeSeed = includeSeedShipPrice !== false;
                const seedCost = Math.max(0, Math.round(Number(fromShipMsrpCents || 0)));
                const directCostRaw = Math.max(0, Math.round(Number(result?.direct_cost || 0)));
                const totalCostRaw = Math.max(0, Math.round(Number(result?.total_cost || 0)));
                const totalSavings = Math.max(0, Math.round(Number(result?.total_savings || 0)));
                const directCost = includeSeed ? directCostRaw : Math.max(0, directCostRaw - seedCost);
                const totalCost = includeSeed ? totalCostRaw : Math.max(0, totalCostRaw - seedCost);
                return {
                    directCostCents: directCost,
                    totalCostCents: totalCost,
                    totalSavingsCents: totalSavings,
                    discountRateText: directCost > 0 ? (Math.round(((totalSavings / directCost) * 1000)) / 10).toFixed(1) : "0.0",
                    initialAccumulatedPaidCents: includeSeed ? seedCost : 0,
                };
            },
        } = window.WbResultHelpers || {};

        function t(key, vars = {}) {
            const dict = I18N[currentLang] || I18N.zh;
            let text = dict[key] || I18N.zh[key] || key;
            Object.keys(vars).forEach((name) => {
                text = text.replaceAll(`{${name}}`, vars[name]);
            });
            return text;
        }

        window.wbT = t;
        window.getWbCurrentLang = () => currentLang;

        function getApiCache(key) {
            try {
                const raw = localStorage.getItem(key);
                if (!raw) return null;
                const parsed = JSON.parse(raw);
                if (!parsed || typeof parsed !== "object") return null;
                const timestamp = Number(parsed.timestamp || 0);
                if (!timestamp || (Date.now() - timestamp) > API_CACHE_TTL_MS) return null;
                return parsed.data;
            } catch (e) {
                return null;
            }
        }

        function setApiCache(key, data) {
            try {
                localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data }));
            } catch (e) {
                // 缓存写入失败时不影响正常流程
            }
        }

        function getStoredApiCacheVersion() {
            try {
                return localStorage.getItem(API_CACHE_VERSION_KEY) || "";
            } catch (e) {
                return "";
            }
        }

        function setStoredApiCacheVersion(version) {
            try {
                localStorage.setItem(API_CACHE_VERSION_KEY, version);
            } catch (e) {
                // 缓存版本写入失败时不影响正常流程
            }
        }

        function normalizeApiCacheVersion(versionInfo) {
            return String(versionInfo?.cache_fingerprint || versionInfo?.cache_version || "").trim();
        }

        function clearVersionedApiCaches() {
            try {
                localStorage.removeItem(API_SHIPS_CACHE_KEY);
                localStorage.removeItem(API_CONFIG_CACHE_KEY);
                localStorage.removeItem(API_CALCULATE_CACHE_KEY);
            } catch (e) {
                // 缓存清理失败时继续走网络请求兜底
            }
        }

        function applyApiCacheVersion(versionInfo) {
            const nextVersion = normalizeApiCacheVersion(versionInfo);
            if (!nextVersion) return false;

            const previousVersion = getStoredApiCacheVersion();
            const changed = previousVersion !== nextVersion;
            if (changed) {
                clearVersionedApiCaches();
                setStoredApiCacheVersion(nextVersion);
            }
            currentApiCacheVersion = nextVersion;
            return changed;
        }

        async function syncApiCacheVersion() {
            try {
                const res = await fetch('/api/cache-version', { cache: 'no-store' });
                if (!res.ok) return null;
                const versionInfo = await res.json();
                applyApiCacheVersion(versionInfo);
                return versionInfo;
            } catch (e) {
                return null;
            }
        }

        function normalizeCacheValue(value) {
            if (Array.isArray(value)) {
                const normalized = value.map((item) => normalizeCacheValue(item));
                return normalized.sort((a, b) => {
                    const sa = JSON.stringify(a);
                    const sb = JSON.stringify(b);
                    if (sa < sb) return -1;
                    if (sa > sb) return 1;
                    return 0;
                });
            }
            if (value && typeof value === "object") {
                const obj = {};
                Object.keys(value).sort().forEach((key) => {
                    obj[key] = normalizeCacheValue(value[key]);
                });
                return obj;
            }
            return value;
        }

        function buildCalculateCacheKey(payload) {
            return JSON.stringify(normalizeCacheValue(payload));
        }

        function readCalculateCacheMap() {
            try {
                const raw = localStorage.getItem(API_CALCULATE_CACHE_KEY);
                if (!raw) return {};
                const parsed = JSON.parse(raw);
                return parsed && typeof parsed === "object" ? parsed : {};
            } catch (e) {
                return {};
            }
        }

        function writeCalculateCacheMap(cacheMap) {
            try {
                localStorage.setItem(API_CALCULATE_CACHE_KEY, JSON.stringify(cacheMap));
            } catch (e) {
                // 本地缓存空间不足时忽略，不影响计算功能
            }
        }

        function pruneCalculateCacheMap(cacheMap) {
            const now = Date.now();
            Object.keys(cacheMap).forEach((key) => {
                const item = cacheMap[key];
                const timestamp = Number(item?.timestamp || 0);
                if (!timestamp || (now - timestamp) > API_CACHE_TTL_MS) {
                    delete cacheMap[key];
                }
            });
        }

        function getCachedCalculateResult(payload) {
            const cacheMap = readCalculateCacheMap();
            pruneCalculateCacheMap(cacheMap);
            const key = buildCalculateCacheKey(payload);
            const hit = cacheMap[key];
            writeCalculateCacheMap(cacheMap);
            return hit?.data || null;
        }

        function setCachedCalculateResult(payload, data) {
            const cacheMap = readCalculateCacheMap();
            pruneCalculateCacheMap(cacheMap);
            const key = buildCalculateCacheKey(payload);
            cacheMap[key] = { timestamp: Date.now(), data };

            const keys = Object.keys(cacheMap);
            if (keys.length > API_CALCULATE_CACHE_MAX_ENTRIES) {
                keys
                    .sort((a, b) => (cacheMap[a].timestamp || 0) - (cacheMap[b].timestamp || 0))
                    .slice(0, keys.length - API_CALCULATE_CACHE_MAX_ENTRIES)
                    .forEach((k) => delete cacheMap[k]);
            }
            writeCalculateCacheMap(cacheMap);
        }

        function detectLanguage() {
            const saved = localStorage.getItem(LANG_STORAGE_KEY);
            if (saved && I18N[saved]) {
                return saved;
            }
            const browserLang = (navigator.language || "").toLowerCase();
            return browserLang.startsWith("zh") ? "zh" : "en";
        }

        function applyTranslations() {
            document.querySelectorAll("[data-i18n]").forEach((node) => {
                node.textContent = t(node.dataset.i18n);
            });
            document.querySelectorAll("[data-i18n-placeholder]").forEach((node) => {
                node.setAttribute("placeholder", t(node.dataset.i18nPlaceholder));
            });
            document.querySelectorAll("[data-i18n-title]").forEach((node) => {
                node.setAttribute("title", t(node.dataset.i18nTitle));
            });
            document.title = t("meta.title");
            const langSelect = document.getElementById("languageSelect");
            if (langSelect) {
                langSelect.value = currentLang;
            }
            document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
        }

        function setLanguage(lang, persist = true) {
            currentLang = I18N[lang] ? lang : "zh";
            if (persist) {
                localStorage.setItem(LANG_STORAGE_KEY, currentLang);
            }
            applyTranslations();
            refreshSelectedShipInputs();
            refreshShipClearButtons();
            renderExcludedTags();
            renderManualWb();
            renderSelectedHangar();
            refreshHangarStatusText();
            if (latestResultData) {
                renderResult(latestResultData, false);
            }
            window.WbGraphEditor?.refreshLanguage?.();
        }

        function setupLanguageSelector() {
            const langSelect = document.getElementById("languageSelect");
            if (!langSelect) return;
            langSelect.addEventListener("change", (event) => {
                setLanguage(event.target.value);
            });
        }

        function activateTab(tabId) {
            document.querySelectorAll(".tab-btn").forEach((btn) => {
                btn.classList.toggle("active", btn.dataset.tab === tabId);
            });
            document.querySelectorAll(".tab-panel").forEach((panel) => {
                panel.classList.toggle("active", panel.id === tabId);
            });
        }

        function setupTabs() {
            document.querySelectorAll(".tab-btn").forEach((btn) => {
                btn.addEventListener("click", () => activateTab(btn.dataset.tab));
            });
        }

        function buildCurrentCalculatePayload() {
            if (!fromShip || !toShip) {
                throw new Error(t("graph.error.selectShips"));
            }
            const timeLimit = parseInt(document.getElementById('timeLimit').value) || 365;
            const maxMsrp = parseInt(document.getElementById('maxMsrp').value) || 1000;
            const solveMode = document.getElementById('solveMode')?.value || 'default';
            const useRepriceCcu = document.getElementById('useRepriceCcu')?.value === '1';
            return {
                from_id: fromShip.id,
                to_id: toShip.id,
                time_limit_days: timeLimit,
                excluded_ship_ids: excludedShipIds.slice(),
                wb_max_msrp_cents: maxMsrp * 100,
                use_reprice_ccu: useRepriceCcu,
                manual_wb: manualWbItems.map(m => ({
                    ship_id: m.ship.id,
                    from_ship_id: m.from_ship.id,
                    warbond_price: m.price,
                    force_use: !!m.force_use
                })),
                hangar_items: selectedHangarItems.map(item => ({
                    from_ship_id: item.resolved_from_ship_id,
                    from_name: item.from_name,
                    from_name_zh: item.from_name_zh,
                    to_ship_id: item.resolved_to_ship_id,
                    to_name: item.to_name,
                    to_name_zh: item.to_name_zh,
                    price_cents: item.price_cents,
                    isWB: item.isWB,
                    force_use: item.force_use
                })),
                solve_mode: solveMode
            };
        }

        window.getWbGraphContext = function (options = {}) {
            const allowIncomplete = !!options.allowIncomplete;
            return {
                ships: allShips.slice(),
                fromShip,
                toShip,
                payload: allowIncomplete ? null : buildCurrentCalculatePayload(),
                formatCents,
                pickShipName,
            };
        };

        window.switchResultMode = function (mode) {
            const nextMode = mode === 'graph' ? 'graph' : 'classic';
            document.getElementById('classicResultPanel')?.classList.toggle('is-hidden', nextMode !== 'classic');
            document.getElementById('graphResultPanel')?.classList.toggle('is-hidden', nextMode !== 'graph');
            document.getElementById('classicModeBtn')?.classList.toggle('active', nextMode === 'classic');
            document.getElementById('graphModeBtn')?.classList.toggle('active', nextMode === 'graph');
            if (nextMode === 'graph') {
                hideError();
                window.WbGraphEditor?.refreshFromHost?.();
            }
        };

        document.addEventListener("DOMContentLoaded", async () => {
            currentLang = detectLanguage();
            setupLanguageSelector();
            setupTabs();
            applyTranslations();

            await syncApiCacheVersion();
            await loadShips();
            await loadConfig();

            setupDropdown("fromInput", "fromDropdown", handleFromSelect, () => getFromOptions(allShips));
            setupDropdown("toInput", "toDropdown", handleToSelect, () => getToOptions(allShips));
            setupDropdown("excludeInput", "excludeDropdown", handleExcludeSelect, () => getExcludeOptions(allShips));
            setupDropdown("manualWbFromInput", "manualWbFromDropdown", handleManualWbFromSelect, () => getAllOptions(allShips));
            setupDropdown("manualWbInput", "manualWbDropdown", handleManualWbSelect, () => getAllOptions(allShips));

            bindClearButton("fromInput", "fromClearBtn", () => {
                fromShip = null;
                validateToShip();
            });
            bindClearButton("toInput", "toClearBtn", () => {
                toShip = null;
            });
            bindClearButton("manualWbFromInput", "manualWbFromClearBtn", () => {
                tempManualWbFromShip = null;
            });
            bindClearButton("manualWbInput", "manualWbClearBtn", () => {
                tempManualWbShip = null;
            });
            initHangarFromCache();
            refreshShipClearButtons();
        });

        async function loadConfig() {
            try {
                let cfg = getApiCache(API_CONFIG_CACHE_KEY);
                if (!cfg) {
                    const res = await fetch('/api/config');
                    cfg = await res.json();
                    applyApiCacheVersion(cfg);
                    setApiCache(API_CONFIG_CACHE_KEY, cfg);
                }

                document.getElementById('maxMsrp').value = cfg.wb_max_msrp_dollars;

                // 按名字寻找要排除的飞船：支持英文名或中文名，不区分大小写且忽略多余空格
                cfg.excluded_ships.forEach(rawName => {
                    const searchName = rawName.trim().toLowerCase();
                    const ship = allShips.find(s =>
                        s.name.toLowerCase() === searchName ||
                        (s.name_zh && s.name_zh.trim().toLowerCase() === searchName)
                    );
                    if (ship && !excludedShipIds.includes(ship.id)) {
                        excludedShipIds.push(ship.id);
                    }
                });
                renderExcludedTags();
            } catch (e) {
                console.error("加载配置失败:", e);
            }
        }

        async function loadShips() {
            try {
                const cachedShips = getApiCache(API_SHIPS_CACHE_KEY);
                if (Array.isArray(cachedShips) && cachedShips.length > 0) {
                    allShips = cachedShips;
                    return;
                }

                const res = await fetch('/api/ships');
                allShips = await res.json();
                setApiCache(API_SHIPS_CACHE_KEY, allShips);
            } catch (e) {
                showError(t("error.loadShips", { msg: e.message }));
            }
        }

        function formatCents(c) {
            return '$' + (c / 100).toFixed(2);
        }

        function formatShipNameDisplay(name, nameZh, withSub = true) {
            if (currentLang === "en") {
                return name || nameZh || "";
            }
            if (nameZh && withSub && name) {
                return `${nameZh} <span style="color:var(--text-muted);font-size:0.8rem">${name}</span>`;
            }
            return nameZh || name || "";
        }

        function pickShipName(name, nameZh) {
            return currentLang === "en" ? (name || nameZh || "") : (nameZh || name || "");
        }

        function normalizeHangarShipName(value) {
            if (value === null || value === undefined) return "";
            return String(value).trim().toLowerCase().replace(/\s+/g, " ");
        }

        function findShipByHangarIdentity(nameValue) {
            if (!Array.isArray(allShips) || !allShips.length) return null;

            const normalizedName = normalizeHangarShipName(nameValue);
            if (!normalizedName) return null;

            return allShips.find((ship) =>
                normalizeHangarShipName(ship.name) === normalizedName ||
                normalizeHangarShipName(ship.name_zh) === normalizedName
            ) || null;
        }

        function enrichHangarItemWithShipNames(item) {
            const fromShip = findShipByHangarIdentity(item?.from_name);
            const toShip = findShipByHangarIdentity(item?.to_name);
            return {
                ...item,
                resolved_from_ship_id: fromShip?.id ?? null,
                resolved_to_ship_id: toShip?.id ?? null,
                from_name: item?.from_name || fromShip?.name || "",
                to_name: item?.to_name || toShip?.name || "",
                from_name_zh: fromShip?.name_zh || item?.from_name_zh || "",
                to_name_zh: toShip?.name_zh || item?.to_name_zh || ""
            };
        }

        function parseUpgradeShipNamesFromTitle(upgradeName) {
            const match = String(upgradeName || "").trim().match(/^Upgrade\s*-\s*(.+?)\s+to\s+(.+?)\s+(?:Warbond|Standard)\s+Edition$/i);
            if (!match) {
                return null;
            }
            return {
                from_name: match[1].trim(),
                to_name: match[2].trim(),
            };
        }

        function getFallbackDirectCostCents(data) {
            const targetMsrpCents = Number(data?.to_ship?.msrp_cents || 0);
            const seedShipMsrpCents = Number(data?.from_ship?.msrp_cents || 0);
            return includeSeedShipPriceInTotals
                ? targetMsrpCents
                : Math.max(0, targetMsrpCents - seedShipMsrpCents);
        }

        function getDisplayedMetrics(data) {
            if (!data?.result) {
                const fallbackDirectCostCents = getFallbackDirectCostCents(data);
                return {
                    directCostCents: fallbackDirectCostCents,
                    totalCostCents: fallbackDirectCostCents,
                    totalSavingsCents: 0,
                    discountRateText: "0.0",
                    initialAccumulatedPaidCents: includeSeedShipPriceInTotals
                        ? Number(data?.from_ship?.msrp_cents || 0)
                        : 0,
                };
            }
            return computeDisplayedRouteMetrics(
                data.result,
                data?.from_ship?.msrp_cents || 0,
                includeSeedShipPriceInTotals
            );
        }

        function renderResultToolbarHtml() {
            return `
                <div class="result-display-toolbar">
                    <div class="result-display-toggle" title="${t("result.summary.seedToggleHint")}">
                        <div class="result-display-toggle-copy">
                            <div class="result-display-toggle-title">${t("result.summary.seedToggle")}</div>
                            <div class="result-display-toggle-hint">${t("result.summary.seedToggleHint")}</div>
                        </div>
                        <label class="force-switch result-display-switch">
                            <input type="checkbox" ${includeSeedShipPriceInTotals ? "checked" : ""} onchange="toggleSeedShipPriceDisplay(this.checked)">
                            <span class="slider"></span>
                        </label>
                    </div>
                </div>
            `;
        }

        function getSelectedShipInputText(ship) {
            if (!ship) return "";
            if (currentLang === "en") {
                return ship.name || ship.name_zh || "";
            }
            return ship.name_zh ? `${ship.name_zh} / ${ship.name}` : ship.name;
        }

        function refreshSelectedShipInputs() {
            const fromInput = document.getElementById("fromInput");
            const toInput = document.getElementById("toInput");
            const manualFromInput = document.getElementById("manualWbFromInput");
            const manualToInput = document.getElementById("manualWbInput");

            if (fromInput && fromShip) fromInput.value = getSelectedShipInputText(fromShip);
            if (toInput && toShip) toInput.value = getSelectedShipInputText(toShip);
            if (manualFromInput && tempManualWbFromShip) manualFromInput.value = getSelectedShipInputText(tempManualWbFromShip);
            if (manualToInput && tempManualWbShip) manualToInput.value = getSelectedShipInputText(tempManualWbShip);
        }

        // ================= Dropdown 逻辑 =================
        function setupDropdown(inputId, dropdownId, onSelect, getOptionsGetter) {
            const input = document.getElementById(inputId);
            const dropdown = document.getElementById(dropdownId);

            input.addEventListener('focus', () => {
                renderDropdown(input.value, dropdown, getOptionsGetter(), onSelect, input);
            });

            input.addEventListener('input', () => {
                renderDropdown(input.value, dropdown, getOptionsGetter(), onSelect, input);
            });

            document.addEventListener('click', (e) => {
                if (!input.contains(e.target) && !dropdown.contains(e.target)) {
                    dropdown.classList.remove('open');
                }
            });
        }

        function refreshShipClearButtons() {
            const pairs = [
                ['fromInput', 'fromClearBtn'],
                ['toInput', 'toClearBtn'],
                ['manualWbFromInput', 'manualWbFromClearBtn'],
                ['manualWbInput', 'manualWbClearBtn'],
            ];

            pairs.forEach(([inputId, btnId]) => {
                const input = document.getElementById(inputId);
                const btn = document.getElementById(btnId);
                if (!input || !btn) return;
                const hasValue = !!input.value.trim();
                btn.classList.toggle('show', hasValue);
            });
        }

        function bindClearButton(inputId, clearBtnId, onClear) {
            const input = document.getElementById(inputId);
            const btn = document.getElementById(clearBtnId);
            if (!input || !btn) return;

            input.addEventListener('input', refreshShipClearButtons);

            btn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();

                input.value = '';
                if (typeof onClear === 'function') {
                    onClear();
                }

                refreshShipClearButtons();
                input.focus();
                input.dispatchEvent(new Event('input'));
            });
        }

        function renderDropdown(query, dropdown, options, onSelect, inputNode) {
            const q = query.trim().toLowerCase();
            const filtered = options.filter(s => {
                if (!q) return true;
                return s.name.toLowerCase().includes(q) || (s.name_zh && s.name_zh.toLowerCase().includes(q));
            });

            if (filtered.length === 0) {
                dropdown.innerHTML = `<div style="padding:10px;text-align:center;color:#64748b;font-size:0.85rem;">${t("dropdown.noMatch")}</div>`;
            } else {
                dropdown.innerHTML = filtered.map(s => `
                    <div class="ship-option" data-id="${s.id}">
                        <div>
                            <span class="zh">${currentLang === "en" ? (s.name || s.name_zh) : (s.name_zh || s.name)}</span>
                            ${currentLang === "zh" && s.name_zh ? `<span class="en">${s.name}</span>` : ''}
                        </div>
                        <span class="msrp">${formatCents(s.msrp_cents)}</span>
                    </div>
                `).join('');

                dropdown.querySelectorAll('.ship-option').forEach((el, index) => {
                    el.addEventListener('click', () => {
                        const ship = filtered[index];
                        onSelect(ship);
                        dropdown.classList.remove('open');
                    });
                });
            }
            dropdown.classList.add('open');
        }

        // 起点选项: MSRP 升序，过滤掉被排除的船和超出 MSRP 限制的船
        function getFromOptions(ships) {
            const maxMsrpCents = (parseInt(document.getElementById('maxMsrp').value) || 1000) * 100;
            let list = ships.filter(s => !excludedShipIds.includes(s.id));
            list = list.filter(s => s.msrp_cents <= maxMsrpCents);
            return list.slice().sort((a, b) => a.msrp_cents - b.msrp_cents);
        }

        // 终点选项: 过滤 > fromShip.msrp_cents，过滤掉超限额的，再过滤掉已经被排除的，最后降序
        function getToOptions(ships) {
            let list = ships.filter(s => !excludedShipIds.includes(s.id));
            if (fromShip) {
                list = list.filter(s => s.msrp_cents > fromShip.msrp_cents);
            }
            const maxMsrpCents = (parseInt(document.getElementById('maxMsrp').value) || 1000) * 100;
            list = list.filter(s => s.msrp_cents <= maxMsrpCents);

            return list.slice().sort((a, b) => b.msrp_cents - a.msrp_cents);
        }

        // 排除选项的备选: 不显示原本就被排除的，且不显示作为起点的和终点的
        function getExcludeOptions(ships) {
            return ships.filter(s => {
                if (fromShip && fromShip.id === s.id) return false;
                if (toShip && toShip.id === s.id) return false;
                if (excludedShipIds.includes(s.id)) return false;
                return true;
            }).sort((a, b) => a.msrp_cents - b.msrp_cents);
        }

        function getAllOptions(ships) {
            let list = ships.filter(s => !excludedShipIds.includes(s.id));
            return list.slice().sort((a, b) => a.msrp_cents - b.msrp_cents);
        }

        function validateToShip() {
            if (!toShip) return;
            const maxMsrpCents = (parseInt(document.getElementById('maxMsrp').value) || 1000) * 100;
            if ((fromShip && toShip.msrp_cents <= fromShip.msrp_cents) ||
                toShip.msrp_cents > maxMsrpCents ||
                excludedShipIds.includes(toShip.id)) {

                toShip = null;
                document.getElementById('toInput').value = '';
                refreshShipClearButtons();
            }
        }

        function validateFromShip() {
            if (!fromShip) return;
            if (excludedShipIds.includes(fromShip.id)) {
                fromShip = null;
                document.getElementById('fromInput').value = '';
                refreshShipClearButtons();
            }
        }

        document.getElementById('maxMsrp').addEventListener('input', validateToShip);

        // Select Handlers
        function handleFromSelect(ship) {
            fromShip = ship;
            document.getElementById('fromInput').value = getSelectedShipInputText(ship);
            refreshShipClearButtons();
            validateToShip();
        }

        function handleToSelect(ship) {
            toShip = ship;
            document.getElementById('toInput').value = getSelectedShipInputText(ship);
            refreshShipClearButtons();
        }

        function handleExcludeSelect(ship) {
            if (!excludedShipIds.includes(ship.id)) {
                excludedShipIds.push(ship.id);
                renderExcludedTags();
                validateFromShip();
                validateToShip();
            }
            document.getElementById('excludeInput').value = '';
        }

        let tempManualWbShip = null;
        let tempManualWbFromShip = null;

        function handleManualWbFromSelect(ship) {
            tempManualWbFromShip = ship;
            document.getElementById('manualWbFromInput').value = getSelectedShipInputText(ship);
            refreshShipClearButtons();
        }

        function handleManualWbSelect(ship) {
            tempManualWbShip = ship;
            document.getElementById('manualWbInput').value = getSelectedShipInputText(ship);
            refreshShipClearButtons();
        }

        // ================= Action =================
        function renderExcludedTags() {
            const container = document.getElementById('excludedTags');
            container.innerHTML = excludedShipIds.map(id => {
                const s = allShips.find(x => x.id === id);
                if (!s) return '';
                return `
                    <div class="excluded-tag">
                        ${pickShipName(s.name, s.name_zh)}
                        <span class="rm" onclick="removeExclude(${id})">✕</span>
                    </div>
                `;
            }).join('');
        }

        function removeExclude(id) {
            excludedShipIds = excludedShipIds.filter(x => x !== id);
            renderExcludedTags();
        }

        function addManualWb() {
            const priceInput = document.getElementById('manualWbPrice');
            const price = parseFloat(priceInput.value);

            if (!tempManualWbFromShip) return showError(t("error.manualFrom"));
            if (!tempManualWbShip) return showError(t("error.manualTo"));
            if (tempManualWbFromShip.id === tempManualWbShip.id) return showError(t("error.manualSame"));
            if (tempManualWbFromShip.msrp_cents >= tempManualWbShip.msrp_cents) return showError(t("error.manualMsrp"));
            if (isNaN(price) || price <= 0) return showError(t("error.manualPrice"));

            // Check duplicate by to-ship
            const exists = manualWbItems.findIndex(x => x.ship.id === tempManualWbShip.id);
            if (exists >= 0) {
                manualWbItems[exists].price = price;
                manualWbItems[exists].from_ship = tempManualWbFromShip;
                manualWbItems[exists].force_use = !!manualWbItems[exists].force_use;
            } else {
                manualWbItems.push({
                    from_ship: tempManualWbFromShip,
                    ship: tempManualWbShip,
                    price: price,
                    force_use: false
                });
            }

            tempManualWbShip = null;
            tempManualWbFromShip = null;
            document.getElementById('manualWbInput').value = '';
            refreshShipClearButtons();
            document.getElementById('manualWbFromInput').value = '';
            refreshShipClearButtons();
            priceInput.value = '';
            hideError();
            renderManualWb();
        }

        function renderManualWb() {
            const container = document.getElementById('manualWbList');
            container.innerHTML = manualWbItems.map(item => `
                <div class="manual-wb-row">
                    <div class="manual-wb-info">
                        <span class="ship-label">${pickShipName(item.from_ship.name, item.from_ship.name_zh)}</span>
                        <span class="ship-en">(${formatCents(item.from_ship.msrp_cents)})</span>
                        <span class="arrow">→</span>
                        <span class="ship-label">${pickShipName(item.ship.name, item.ship.name_zh)}</span>
                        <span class="ship-en">(${formatCents(item.ship.msrp_cents)})</span>
                    </div>
                    <div class="manual-wb-price-col">
                        ${t("manual.priceLabel")}: $${item.price.toFixed(2)}
                    </div>
                    <div class="force-toggle-wrap" title="${t("manual.forceTitle")}">
                        <label class="force-switch">
                            <input type="checkbox" ${item.force_use ? 'checked' : ''} onchange="toggleManualWbForceUse(${item.ship.id}, this.checked)">
                            <span class="slider"></span>
                        </label>
                        <span class="force-toggle-label">${t("manual.force")}</span>
                    </div>
                    <button class="btn-remove" onclick="removeManualWb(${item.ship.id})">&#x2715;</button>
                </div>
            `).join('');
        }

        function toggleManualWbForceUse(shipId, checked) {
            const item = manualWbItems.find((entry) => entry.ship.id === shipId);
            if (!item) return;
            item.force_use = !!checked;
        }

        function removeManualWb(id) {
            manualWbItems = manualWbItems.filter(x => x.ship.id !== id);
            renderManualWb();
        }

        // ================= 计算 =================
        async function calculate(options = {}) {
            hideError();
            if (!fromShip || !toShip) return showError(t("error.selectShips"));

            const shouldScroll = options.shouldScroll !== false;

            const btn = document.getElementById('calcBtn');
            btn.disabled = true;
            btn.innerHTML = `<span class="spinner" style="display:inline-block;margin-right:8px;"></span> ${t("calc.loading")}`;

            try {
                const payload = buildCurrentCalculatePayload();

                await syncApiCacheVersion();
                const localCached = getCachedCalculateResult(payload);
                if (localCached) {
                    renderResult(localCached, shouldScroll);
                    return;
                }

                const res = await fetch('/api/calculate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();
                if (!res.ok) throw new Error(data.error || t("error.calculateService"));

                setCachedCalculateResult(payload, data);
                renderResult(data, shouldScroll);
            } catch (e) {
                showError(e.message);
            } finally {
                btn.disabled = false;
                btn.innerHTML = t("calc.start");
            }
        }

        function renderResult(data, shouldScroll = true) {
            latestResultData = data;
            const sec = document.getElementById('resultSection');
            const res = data.result;
            const displayedMetrics = getDisplayedMetrics(data);
            const toolbarHtml = renderResultToolbarHtml();

            if (!res || res.total_savings <= 0) {
                sec.innerHTML = `
                ${toolbarHtml}
                <div class="card" style="text-align:center; padding:40px;">
                    <h2 style="font-size:2rem; margin-bottom:10px;">ℹ️</h2>
                    <h3 style="color:var(--text-primary)">${t("result.noBetter")}</h3>
                    <p style="margin-top:10px; color:var(--text-secondary)">${t("result.directCost")}: <strong style="color:var(--text-primary)">${formatCents(displayedMetrics.directCostCents)}</strong></p>
                </div>
            `;
                sec.style.display = 'block';
                if (shouldScroll) {
                    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                return;
            }

            let html = `
                ${toolbarHtml}
                <div class="summary-bar">
                    <div class="summary-item">
                        <div class="label">${t("result.summary.direct")}</div>
                        <div class="value" style="color:var(--text-muted)">${formatCents(displayedMetrics.directCostCents)}</div>
                    </div>
                    <div class="summary-item">
                        <div class="label">${t("result.summary.total")}</div>
                        <div class="value" style="color:var(--accent)">${formatCents(displayedMetrics.totalCostCents)}</div>
                    </div>
                    <div class="summary-item savings">
                        <div class="label">${t("result.summary.savings")}</div>
                        <div class="value" style="display:flex;align-items:center;justify-content:center;gap:8px;">
                            -$${(displayedMetrics.totalSavingsCents / 100).toFixed(2)}
                            <span style="font-size:0.75rem;background:var(--success);color:white;padding:2px 6px;border-radius:4px;vertical-align:middle;">${displayedMetrics.discountRateText}% OFF</span>
                        </div>
                    </div>
                </div>

                <div class="card">
                    <div class="step-header">
                        <div class="card-title" style="margin-bottom:0;">${t("result.routeTitle")}</div>
                        <div style="display:flex; gap:8px;">
                            <button class="btn export-image-btn result-action-btn" style="padding:6px 12px;font-size:0.8rem;" onclick="exportResultImage(this)">${t("result.exportImage")}</button>
                        </div>
                    </div>
                    
                    <div class="path-timeline" style="margin-top:20px;">
            `;

            let currentCost = displayedMetrics.initialAccumulatedPaidCents;

            res.steps.forEach((st, i) => {
                currentCost += st.actual_cost;

                let fromName = formatShipNameDisplay(st.from_name, st.from_name_zh, true);
                let toName = formatShipNameDisplay(st.to_name, st.to_name_zh, true);
                const canDisableShip = canQuickExcludeStepTarget(st, i, res.steps);
                const alreadyExcluded = excludedShipIds.includes(st.to_id);

                let tags = '';
                if (st.used_wb) {
                    if (st.wb_source === 'hangar_wb') {
                        tags += `<span class="tag tag-wb">${t("result.tag.hangarWb")}</span>`;
                    } else if (st.wb_source === 'hangar_ccu') {
                        tags += `<span class="tag tag-ccu" style="background:#5c6bc0;color:white;">${t("result.tag.hangarCcu")}</span>`;
                    } else if (st.wb_source === 'reprice_ccu') {
                        tags += `<span class="tag tag-wb">${t("result.tag.repriceCcu")}</span>`;
                    } else {
                        tags += `<span class="tag tag-wb">WB</span>`;
                        if (st.wb_source === 'manual') tags += `<span class="tag tag-manual">${t("result.tag.manual")}</span>`;
                    }
                } else {
                    tags += `<span class="tag tag-ccu" style="background: rgba(0, 0, 0, 0.05); color: var(--text-secondary);">${t("result.tag.ccu")}</span>`;
                }

                html += `
                    <div class="path-step">
                        <div class="dot"></div>
                        <div class="step-card ${st.used_wb ? 'has-wb' : ''}">
                            <div class="step-header">
                                <div class="step-ships">
                                    <span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;background:var(--bg-secondary);border-radius:6px;margin-right:8px;font-size:0.8rem;color:var(--accent)">${i + 1}</span>
                                    <span>${fromName} <span style="color:var(--text-muted);font-size:0.8rem;font-weight:600;">(${formatCents(st.from_msrp)})</span></span>
                                    <span style="color:var(--text-muted);margin:0 10px;">→</span>
                                    <span>${toName} <span style="color:var(--text-muted);font-size:0.8rem;font-weight:600;">(${formatCents(st.to_msrp)})</span></span>
                                </div>
                                <div class="step-tags">${tags}${canDisableShip ? `
                                    <button
                                        type="button"
                                        class="step-disable-btn${alreadyExcluded ? ' is-disabled' : ''}"
                                        ${alreadyExcluded ? 'disabled' : ''}
                                        title="${alreadyExcluded ? t("result.disabledShip") : t("result.disableShip")}"
                                        aria-label="${alreadyExcluded ? t("result.disabledShip") : t("result.disableShip")}"
                                        onclick="quickExcludeResultShip(${st.to_id})"
                                    >&times;</button>
                                ` : ''}</div>
                            </div>
                `;

                if (st.used_wb) {
                    html += `
                        <div class="step-details">
                            <div class="step-detail"><div class="label">${t("result.step.original")}</div><div class="val standard">${formatCents(st.standard_cost)}</div></div>
                            <div class="step-detail"><div class="label">${t("result.step.paid")}</div><div class="val">${formatCents(st.actual_cost)}</div></div>
                            <div class="step-detail"><div class="label">${t("result.step.stepSavings")}</div><div class="val savings">${formatCents(st.savings)}</div></div>
                            <div class="step-detail" style="border-left: 1px dashed var(--border); padding-left: 10px;"><div class="label">${t("result.step.accumulated")}</div><div class="val" style="color:var(--accent)">${formatCents(currentCost)}</div></div>
                            <div class="step-detail"><div class="label">${t("result.step.currentMsrp")}</div><div class="val">${formatCents(st.to_msrp)}</div></div>
                        </div>
                    `;
                } else {
                    html += `
                        <div class="step-details">
                            <div class="step-detail"><div class="label">${t("result.step.original")}</div><div class="val">${formatCents(st.standard_cost)}</div></div>
                            <div class="step-detail"><div class="label">${t("result.step.paid")}</div><div class="val">${formatCents(st.actual_cost)}</div></div>
                            <div class="step-detail"></div>
                            <div class="step-detail" style="border-left: 1px dashed var(--border); padding-left: 10px;"><div class="label">${t("result.step.accumulated")}</div><div class="val" style="color:var(--accent)">${formatCents(currentCost)}</div></div>
                            <div class="step-detail"><div class="label">${t("result.step.currentMsrp")}</div><div class="val">${formatCents(st.to_msrp)}</div></div>
                        </div>
                    `;
                }

                html += `</div></div>`;
            });

            html += `</div></div>`;

            sec.innerHTML = html;
            sec.style.display = 'block';
            if (shouldScroll) {
                sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }

        window.toggleSeedShipPriceDisplay = function (checked) {
            includeSeedShipPriceInTotals = !!checked;
            if (latestResultData) {
                renderResult(latestResultData, false);
            }
        }

        window.quickExcludeResultShip = async function (shipId) {
            const nextExcludedShipIds = addTransientExcludedShip(excludedShipIds, shipId);
            if (nextExcludedShipIds.length === excludedShipIds.length) {
                return;
            }
            excludedShipIds = nextExcludedShipIds;
            renderExcludedTags();
            validateFromShip();
            validateToShip();
            if (fromShip && toShip) {
                await calculate({ shouldScroll: false });
            } else if (latestResultData) {
                renderResult(latestResultData, false);
            }
        }

        function showError(msg) {
            const m = document.getElementById('errorMsg');
            m.innerText = "❌ " + msg;
            m.style.display = "block";
        }
        function hideError() {
            document.getElementById('errorMsg').style.display = "none";
        }

        window.exportResultImage = async function (btn) {
            const sec = document.getElementById("resultSection");
            if (!sec || sec.style.display === "none" || !sec.innerHTML.trim()) {
                return showError(t("image.noResult"));
            }

            if (typeof window.html2canvas !== "function") {
                return showError(t("image.libMissing"));
            }

            const oldText = btn.innerText;
            btn.disabled = true;
            btn.innerText = t("image.generating");
            let exportWrap = null;

            try {
                const fromName = latestResultData?.from_ship
                    ? pickShipName(latestResultData.from_ship.name, latestResultData.from_ship.name_zh)
                    : t("copy.startFallback");
                const toName = latestResultData?.to_ship
                    ? pickShipName(latestResultData.to_ship.name, latestResultData.to_ship.name_zh)
                    : t("copy.endFallback");
                const now = new Date();
                const pad = (v) => String(v).padStart(2, "0");
                const dateText = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

                const captureWidth = Math.max(760, sec.offsetWidth || 960);
                exportWrap = document.createElement("div");
                exportWrap.style.cssText = [
                    "position: fixed",
                    "left: -99999px",
                    "top: 0",
                    `width: ${captureWidth}px`,
                    "background: #ffffff",
                    "padding: 20px",
                    "box-sizing: border-box",
                    "font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif",
                    "color: #0f172a"
                ].join(";");

                const titleWrap = document.createElement("div");
                titleWrap.style.cssText = [
                    "margin-bottom: 14px",
                    "padding: 12px 14px",
                    "border: 1px solid #dbe3f0",
                    "border-left: 4px solid #5b4ee8",
                    "border-radius: 10px",
                    "background: linear-gradient(180deg, #ffffff, #f7f9ff)"
                ].join(";");

                const titleMain = document.createElement("div");
                titleMain.style.cssText = "font-size:23px;font-weight:700;line-height:1.25;color:#1e293b;";
                titleMain.textContent = t("image.titleFromTo", { from: fromName, to: toName });
                titleWrap.appendChild(titleMain);

                const titleSub = document.createElement("div");
                titleSub.style.cssText = "margin-top:6px;font-size:13px;color:#64748b;font-weight:600;";
                titleSub.textContent = t("image.titleSubtitle");
                titleWrap.appendChild(titleSub);

                exportWrap.appendChild(titleWrap);

                const resultClone = sec.cloneNode(true);
                resultClone.style.display = "block";
                resultClone.style.marginTop = "0";
                resultClone.querySelectorAll(".result-action-btn, .result-display-toolbar, .step-disable-btn").forEach((el) => el.remove());
                exportWrap.appendChild(resultClone);

                const footer = document.createElement("div");
                footer.style.cssText = "margin-top:14px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:13px;color:#475569;line-height:1.55;";
                footer.innerHTML = [
                    `<div>${t("image.disclaimer")}</div>`,
                    `<div>${t("image.authorLabel")}：${t("image.authorName")} ｜ ${t("image.dateLabel")}：${dateText} ｜ ${t("image.qqLabel")}：567712733</div>`
                ].join("");
                exportWrap.appendChild(footer);

                document.body.appendChild(exportWrap);

                await new Promise((resolve) => setTimeout(resolve, 60));
                const canvas = await window.html2canvas(exportWrap, {
                    backgroundColor: "#ffffff",
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    scrollX: 0,
                    scrollY: -window.scrollY
                });

                const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
                if (!blob) {
                    throw new Error("empty_blob");
                }

                const filename = `wb-route-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.png`;

                const url = URL.createObjectURL(blob);
                const link = document.createElement("a");
                link.href = url;
                link.download = filename;
                document.body.appendChild(link);
                link.click();
                link.remove();
                URL.revokeObjectURL(url);

                btn.innerText = t("image.success");
                setTimeout(() => {
                    btn.innerText = oldText;
                }, 1800);
            } catch (e) {
                showError(t("image.failed"));
                btn.innerText = oldText;
            } finally {
                btn.disabled = false;
                if (exportWrap && exportWrap.parentNode) {
                    exportWrap.parentNode.removeChild(exportWrap);
                }
            }
        }

        // ====== 📦 RSI 库存同步 ======
        let hangarItems = [];

        function buildHangarEntryKey(item) {
            // 只对“完全相同”的券去重：起点、终点、价格、WB 类型都相同才视为同一条。
            const normalizeIdentity = (idValue, nameValue) => {
                if (idValue !== undefined && idValue !== null && String(idValue).trim() !== "") {
                    return `id:${idValue}`;
                }
                const normalizedName = String(nameValue || "").trim().toLowerCase().replace(/\s+/g, " ");
                return normalizedName ? `name:${normalizedName}` : "unknown";
            };

            const fromId = normalizeIdentity(item?.from_ship_id, item?.from_name);
            const toId = normalizeIdentity(item?.to_ship_id, item?.to_name);
            const priceCents = Math.round(Number(item?.price_cents || 0));
            const isWB = item?.isWB ? 1 : 0;
            return `hangar_exact_${fromId}_${toId}_${priceCents}_${isWB}`;
        }

        function buildHangarSelectionKey(item) {
            const fromShipId = Number(item?.resolved_from_ship_id || item?.from_ship_id || 0);
            const toShipId = Number(item?.resolved_to_ship_id || item?.to_ship_id || 0);
            if (!fromShipId || !toShipId) {
                return "";
            }
            const priceCents = Math.round(Number(item?.price_cents || 0));
            const isWB = item?.isWB ? 1 : 0;
            return `${fromShipId}_${toShipId}_${priceCents}_${isWB}`;
        }

        function normalizeHangarItems(items) {
            if (!Array.isArray(items)) return [];
            const dedupedItems = new Map();

            items.forEach((item) => {
                const normalizedItem = enrichHangarItemWithShipNames({
                    ...item,
                    price_cents: Math.round(Number(item?.price_cents || 0)),
                    isWB: !!item?.isWB,
                    force_use: !!item?.force_use
                });
                const entryKey = buildHangarEntryKey(normalizedItem);
                const existingItem = dedupedItems.get(entryKey);
                if (existingItem) {
                    if (normalizedItem.force_use) {
                        existingItem.force_use = true;
                    }
                    return;
                }

                dedupedItems.set(entryKey, {
                    ...normalizedItem,
                    entry_key: entryKey
                });
            });

            return Array.from(dedupedItems.values());
        }

        function pickHangarDebugItemFields(item) {
            if (!item || typeof item !== "object") {
                return null;
            }
            const skuId = item.sku_id !== undefined ? item.sku_id : item.skuId;
            return {
                id: item.id !== undefined ? item.id : null,
                name: item.name || "",
                type: item.type || "",
                sku_id: skuId !== undefined ? skuId : null,
                msrp: item.msrp !== undefined ? item.msrp : null,
                price: item.price !== undefined ? item.price : null,
            };
        }

        function buildHangarSyncDebugCache(parseResult, timestamp) {
            const rawItems = Array.isArray(parseResult?.rawItems) ? parseResult.rawItems : [];
            const normalizedItems = Array.isArray(parseResult?.items) ? parseResult.items : [];
            const unresolvedItems = normalizedItems.filter((item) => !item.resolved_from_ship_id || !item.resolved_to_ship_id);

            return {
                timestamp,
                source: "pledges",
                page_count: Number(parseResult?.pageCount || 0),
                raw_upgrade_count: rawItems.length,
                normalized_upgrade_count: normalizedItems.length,
                unresolved_count: unresolvedItems.length,
                raw_items: rawItems,
                normalized_items: normalizedItems,
                unresolved_items: unresolvedItems,
            };
        }

        function saveHangarSyncDebugCache(parseResult, timestamp = Date.now()) {
            try {
                const debugPayload = buildHangarSyncDebugCache(parseResult, timestamp);
                localStorage.setItem(HANGAR_SYNC_DEBUG_CACHE_KEY, JSON.stringify(debugPayload));
            } catch (e) {
                // 诊断缓存写入失败不影响库存同步主流程
            }
        }

        function loadHangarCache() {
            try {
                const raw = localStorage.getItem(HANGAR_CACHE_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (e) { return null; }
        }

        function saveHangarCache(items, timestamp = Date.now()) {
            const normalizedItems = normalizeHangarItems(items);
            localStorage.setItem(HANGAR_CACHE_KEY, JSON.stringify({ timestamp, items: normalizedItems }));
        }

        function hasSeenHangarExtension() {
            try {
                return localStorage.getItem(HANGAR_EXTENSION_SEEN_KEY) === "1";
            } catch (e) {
                return false;
            }
        }

        function markHangarExtensionSeen() {
            try {
                localStorage.setItem(HANGAR_EXTENSION_SEEN_KEY, "1");
            } catch (e) {}
        }

        function formatRelativeTime(ts) {
            const diff = Math.floor((Date.now() - ts) / 1000);
            if (diff < 60) return t("hangar.relative.justNow");
            if (diff < 3600) return t("hangar.relative.min", { n: Math.floor(diff / 60) });
            if (diff < 86400) return t("hangar.relative.hour", { n: Math.floor(diff / 3600) });
            return t("hangar.relative.day", { n: Math.floor(diff / 86400) });
        }

        function refreshHangarStatusText() {
            const status = document.getElementById("hangarStatus");
            if (!status) return;
            if (!hangarItems.length || !lastSyncTimestamp) {
                status.textContent = t("cards.hangar.statusIdle");
                return;
            }
            const wbCount = hangarItems.filter(i => i.isWB).length;
            const ccuCount = hangarItems.filter(i => !i.isWB).length;
            status.textContent = t("hangar.sync.summary", {
                time: formatRelativeTime(lastSyncTimestamp),
                total: hangarItems.length,
                wb: wbCount,
                ccu: ccuCount
            });
        }

        function parseHangarHTML(htmlArray, options = {}) {
            const withDebug = !!options.withDebug;
            const items = [];
            const rawItems = [];
            htmlArray.forEach((html, pageIndex) => {
                const doc = new DOMParser().parseFromString(html, 'text/html');
                doc.querySelectorAll('ul.list-items > li').forEach((li, liIndex) => {
                    const priceEl = li.querySelector('.js-pledge-value');
                    const priceMatch = (priceEl ? priceEl.value : '').match(/([\d.]+)/);
                    const priceCents = priceMatch ? Math.round(parseFloat(priceMatch[1]) * 100) : 0;

                    li.querySelectorAll('.js-upgrade-data').forEach((el, upgradeIndex) => {
                        let data;
                        try { data = JSON.parse(el.value); } catch (e) { return; }
                        if (!data.name?.includes('Upgrade -')) return;
                        if (!data.match_items?.length || !data.target_items?.length) return;

                        const titleShips = parseUpgradeShipNamesFromTitle(data.name);
                        const titleFromShip = findShipByHangarIdentity(titleShips?.from_name);
                        const titleToShip = findShipByHangarIdentity(titleShips?.to_name);
                        const rawFromItem = data.match_items[0];
                        const rawToItem = data.target_items[0];
                        if (!titleFromShip || !titleToShip) {
                            if (withDebug) {
                                rawItems.push({
                                    page_index: pageIndex,
                                    list_index: liIndex,
                                    upgrade_index: upgradeIndex,
                                    pledge_price_cents: priceCents,
                                    upgrade_name: data.name || "",
                                    parse_error: titleShips ? "ship_not_found" : "title_not_supported",
                                    title_route: titleShips,
                                    parsed_item: {
                                        from_ship_id: rawFromItem.id,
                                        from_name: rawFromItem.name,
                                        to_ship_id: rawToItem.id,
                                        to_name: rawToItem.name,
                                        price_cents: priceCents,
                                        isWB: data.name.toLowerCase().includes('warbond')
                                    },
                                    match_items: data.match_items.map(pickHangarDebugItemFields),
                                    target_items: data.target_items.map(pickHangarDebugItemFields),
                                });
                            }
                            return;
                        }

                        const parsedItem = {
                            from_ship_id: titleFromShip.id,
                            from_name: titleFromShip.name,
                            to_ship_id: titleToShip.id,
                            to_name: titleToShip.name,
                            price_cents: priceCents,
                            isWB: data.name.toLowerCase().includes('warbond')
                        };

                        items.push(parsedItem);
                        if (withDebug) {
                            rawItems.push({
                                page_index: pageIndex,
                                list_index: liIndex,
                                upgrade_index: upgradeIndex,
                                pledge_price_cents: priceCents,
                                upgrade_name: data.name || "",
                                title_route: titleShips,
                                parsed_item: parsedItem,
                                match_items: data.match_items.map(pickHangarDebugItemFields),
                                target_items: data.target_items.map(pickHangarDebugItemFields),
                            });
                        }
                    });
                });
            });
            const normalizedItems = normalizeHangarItems(items);
            if (withDebug) {
                return {
                    items: normalizedItems,
                    rawItems,
                    pageCount: htmlArray.length,
                };
            }
            return normalizedItems;
        }

        function sendExtMessage(action, extra = {}, options = {}) {
            const timeoutMs = Number(options?.timeoutMs) > 0 ? Number(options.timeoutMs) : 8000;
            return new Promise((resolve) => {
                const timeoutId = setTimeout(() => {
                    window.removeEventListener('message', handler);
                    resolve({ code: 0, error: 'timeout' });
                }, timeoutMs);
                function handler(event) {
                    if (event.data?.direction === 'from-hangar-link-connect') {
                        clearTimeout(timeoutId);
                        window.removeEventListener('message', handler);
                        try { resolve(JSON.parse(event.data.message)); }
                        catch (e) { resolve({ code: 0 }); }
                    }
                }
                window.addEventListener('message', handler);
                window.postMessage({ direction: 'from-hangar-link', message: JSON.stringify({ action, ...extra }) }, '*');
            });
        }

        function openHangarInstallModal() {
            const modal = document.getElementById('hangarInstallModal');
            const chromeLink = document.getElementById('hangarInstallChromeLink');
            const edgeLink = document.getElementById('hangarInstallEdgeLink');
            const name = document.getElementById('hangarInstallName');
            if (chromeLink) {
                chromeLink.href = HANGAR_EXTENSION_CHROME_URL;
            }
            if (edgeLink) {
                edgeLink.href = HANGAR_EXTENSION_EDGE_URL;
            }
            if (name) {
                name.textContent = HANGAR_EXTENSION_NAME;
            }
            if (modal) {
                modal.style.display = 'flex';
            }
        }

        function closeHangarInstallModal() {
            const modal = document.getElementById('hangarInstallModal');
            if (modal) {
                modal.style.display = 'none';
            }
        }

        function openHangarLoginModal() {
            const modal = document.getElementById('hangarLoginModal');
            const link = document.getElementById('hangarLoginLink');
            if (link) {
                link.href = RSI_ACCOUNT_URL;
            }
            if (modal) {
                modal.style.display = 'flex';
            }
        }

        function closeHangarLoginModal() {
            const modal = document.getElementById('hangarLoginModal');
            if (modal) {
                modal.style.display = 'none';
            }
        }

        async function syncHangar() {
            const btn = document.getElementById('syncBtn');
            const status = document.getElementById('hangarStatus');
            const importBtn = document.getElementById('hangarImportBtn');
            btn.disabled = true;
            btn.innerHTML = t("hangar.sync.connectingBtn");
            status.textContent = t("hangar.sync.connectingStatus");
            try {
                if (!isHangarBridgeSupportedOrigin(window.location.origin)) {
                    status.textContent = t("hangar.sync.unsupportedOriginStatus");
                    openHangarInstallModal();
                    return;
                }

                // 只有用户主动点击“同步库存”时，才开始探测插件和展示安装引导。
                const connResp = await sendExtMessage('connect', {}, { timeoutMs: 2500 });
                const connStatus = classifyHangarConnectResponse(connResp, {
                    extensionSeenBefore: hasSeenHangarExtension()
                });

                if (connStatus.state === "unreachable") {
                    status.textContent = t(connStatus.messageKey);
                    if (connStatus.shouldOpenInstallModal) {
                        openHangarInstallModal();
                    }
                    return;
                }
                if (connStatus.state !== "connected") {
                    throw new Error(t(connStatus.messageKey || "hangar.sync.pluginError"));
                }
                markHangarExtensionSeen();

                const identifyResp = await sendExtMessage('identify', {}, { timeoutMs: 5000 });
                const identifyStatus = classifyHangarIdentifyResponse(identifyResp);
                if (identifyStatus.state === "login_required") {
                    status.textContent = t(identifyStatus.messageKey);
                    openHangarLoginModal();
                    return;
                }
                if (identifyStatus.state !== "logged_in") {
                    throw new Error(t(identifyStatus.messageKey || "hangar.sync.identifyError"));
                }

                const allPages = [];
                let page = 1;
                while (true) {
                    btn.innerHTML = t("hangar.sync.pageBtn", { page });
                    status.textContent = t("hangar.sync.pageStatus", { page });
                    const resp = await sendExtMessage('getPledgesPage', { page });
                    if (!resp || resp.error === 'timeout') {
                        throw new Error(t("hangar.sync.pluginError"));
                    }
                    if (resp.code !== 200 || !resp.payload) {
                        if (page === 1) {
                            throw new Error(t("hangar.sync.pluginError"));
                        }
                        break;
                    }
                    const html = resp.payload;
                    allPages.push(html);
                    if (!html.includes(`page=${page + 1}`) && !html.includes(`page='${page + 1}'`) && !html.includes(`page="${page + 1}"`)) break;
                    page++;
                    await new Promise(r => setTimeout(r, 400));
                }

                const selectedForceMap = new Map(
                    selectedHangarItems
                        .map((item) => [buildHangarSelectionKey(item), !!item.force_use])
                        .filter(([key]) => key)
                );
                const hangarParseResult = parseHangarHTML(allPages, { withDebug: true });
                hangarItems = hangarParseResult.items;
                selectedHangarItems = hangarItems
                    .filter((item) => selectedForceMap.has(buildHangarSelectionKey(item)))
                    .map((item) => ({
                        ...item,
                        force_use: selectedForceMap.get(buildHangarSelectionKey(item)) || false
                    }));
                lastSyncTimestamp = Date.now();
                saveHangarSyncDebugCache(hangarParseResult, lastSyncTimestamp);
                saveHangarCache(hangarItems, lastSyncTimestamp);
                refreshHangarStatusText();
                importBtn.style.display = hangarItems.length ? '' : 'none';
            } catch (e) {
                status.textContent = t("hangar.sync.failed", { msg: e.message });
            } finally {
                btn.disabled = false;
                btn.innerHTML = t("cards.hangar.sync");
            }
        }

        function openHangarModal() {
            if (!hangarItems.length) return;
            const addedKeys = new Set(selectedHangarItems.map(item => item.entry_key));

            function renderGroup(items, label, tagHtml) {
                if (!items.length) return '';
                let html = `<div class="modal-section-title">${label} (${items.length})</div>`;
                html += items.map(item => {
                    const key = item.entry_key;
                    const added = addedKeys.has(key);
                    const fromDisplay = formatShipNameDisplay(item.from_name, item.from_name_zh, true);
                    const toDisplay = formatShipNameDisplay(item.to_name, item.to_name_zh, true);
                    return `<label class="hangar-item${added ? ' added' : ''}">
                        <input type="checkbox" data-entry-key="${key}" ${added ? 'checked' : ''}>
                        <span class="item-ships">${fromDisplay} <span style="color:var(--text-muted)">→</span> ${toDisplay}</span>
                        <span class="item-price">$${(item.price_cents / 100).toFixed(2)}</span>
                        ${tagHtml}
                        ${added ? `<span style="color:var(--text-muted);font-size:0.72rem;white-space:nowrap">${t("hangar.modal.added")}</span>` : ''}
                    </label>`;
                }).join('');
                return html;
            }

            document.getElementById('hangarModalBody').innerHTML =
                renderGroup(hangarItems.filter(i => i.isWB), t("hangar.modal.groupWb"), '<span class="tag tag-wb">WB</span>') +
                renderGroup(hangarItems.filter(i => !i.isWB), t("hangar.modal.groupCcu"), '<span class="tag tag-ccu" style="background:rgba(0,0,0,0.05);color:var(--text-secondary)">CCU</span>');
            document.getElementById('hangarModal').style.display = 'flex';
        }

        function closeHangarModal() {
            document.getElementById('hangarModal').style.display = 'none';
        }

        function selectAllHangar(checked) {
            document.querySelectorAll('#hangarModalBody input[type=checkbox]')
                .forEach(cb => cb.checked = checked);
        }

        function applySelectedHangarItems() {
            const checkedKeys = new Set();
            document.querySelectorAll('#hangarModalBody input[type=checkbox]:checked').forEach(cb => {
                if (!cb.dataset.entryKey) return;
                checkedKeys.add(cb.dataset.entryKey);
            });

            // force_use 也按唯一键保留，避免多张相同 from/to 的券互相覆盖选择状态。
            const forceMap = new Map(
                selectedHangarItems.map(item => [item.entry_key, !!item.force_use])
            );

            selectedHangarItems = hangarItems
                .filter(item => checkedKeys.has(item.entry_key))
                .map(item => ({
                    ...item,
                    force_use: forceMap.get(item.entry_key) || false
                }));

            renderSelectedHangar();
            closeHangarModal();
        }

        function removeSelectedHangar(idx) {
            selectedHangarItems.splice(idx, 1);
            renderSelectedHangar();
        }

        function toggleHangarForceUse(idx, checked) {
            if (!selectedHangarItems[idx]) return;
            selectedHangarItems[idx].force_use = !!checked;
            saveHangarCache(hangarItems, lastSyncTimestamp || Date.now());
        }

        function clearSelectedHangarAll() {
            selectedHangarItems = [];
            renderSelectedHangar();
        }

        function renderSelectedHangar() {
            document.getElementById('selectedHangarList').innerHTML = selectedHangarItems.map((item, idx) => `
                <div class="manual-wb-row selected-hangar-row">
                    <div class="manual-wb-info">
                        <span class="ship-label">${formatShipNameDisplay(item.from_name, item.from_name_zh, true)}</span>
                        <span class="arrow">→</span>
                        <span class="ship-label">${formatShipNameDisplay(item.to_name, item.to_name_zh, true)}</span>
                    </div>
                    <div class="selected-hangar-price">
                        ${t("hangar.selected.cost")}: $${(item.price_cents / 100).toFixed(2)}
                        ${item.isWB ? '<span class="tag tag-wb" style="margin-left:5px;">WB</span>' : '<span class="tag tag-ccu" style="background:#5c6bc0;color:white;margin-left:5px;">CCU</span>'}
                    </div>
                    <div class="force-toggle-wrap" title="${t("hangar.selected.forceTitle")}">
                        <label class="force-switch">
                            <input type="checkbox" ${item.force_use ? 'checked' : ''} onchange="toggleHangarForceUse(${idx}, this.checked)">
                            <span class="slider"></span>
                        </label>
                        <span class="force-toggle-label">${t("hangar.selected.force")}</span>
                    </div>
                    <button class="btn-remove" onclick="removeSelectedHangar(${idx})">&#x2715;</button>
                </div>
            `).join('');
            const clearBtn = document.getElementById("hangarClearBtn");
            if (clearBtn) {
                clearBtn.style.display = selectedHangarItems.length ? '' : 'none';
            }
        }

        // 初始化：从缓存加载
        function initHangarFromCache() {
            const cache = loadHangarCache();
            if (!cache?.items?.length) return;
            hangarItems = normalizeHangarItems(cache.items);
            lastSyncTimestamp = cache.timestamp || Date.now();
            saveHangarCache(hangarItems, lastSyncTimestamp);
            document.getElementById('hangarImportBtn').style.display = '';
            refreshHangarStatusText();
        }

    

# CCU / WB 查询页 · 关系联络网与重构方向

> 双栏选券与手动升级链见 §6.11。单船商品快照及扩展共用工作台的最新状态见 §6.12。§1–6.10 保留前几轮的调查、截图和迁移依据。
> 行号以当前工作树为准；文件多为单行压缩风格，行号只用于定位，不代表逻辑段落。

---

## 0. 一句话概括

`/ccu` 是一个由 **1 个路由函数 + 9 个前端模块 + 1 个 Web Worker 引擎 + 1 个浏览器扩展 + 10 余个后端接口 + 6 类数据文件** 拼装出来的单页应用。它实际上承载了 **5 个标签页**，而真正复杂的是「升级规划器」（舰队联合规划）和「我的 WB / CCU 报价」（RSI 机库同步 + 库存 + 自定义报价）。模块之间主要靠 **全局 CustomEvent、隐藏 DOM 的 change 事件、localStorage** 三条暗线耦合，而不是显式的状态模型。

---

## 1. 阅读范围（文件清单与角色）

### 1.1 前端（`public/`）

| 文件 | 体积 | 角色 | 装载时机 |
| --- | --- | --- | --- |
| `app.js` | 57 KB | SPA 路由；`ccu()`（L183–225）生成页面骨架、3 个原生标签、旧版单路线规划器、我的报价表单；持有 `catalog / custom / lastPlan` 全局状态 | 入口 |
| `ccu-market.js` | 30 KB | 「官网标价与参考记录」标签：左栏船对价格草稿（原价／WB 切换、历史套用、原位改价 → 所选价格差额、保存到我的报价）、实查升级报价、历史价格（2026-12-07 起替换官网趋势）、玩家价格趋势/反馈 | `installCCUMarket` 同步调用 |
| `ship-price-history.mjs` | 8 KB | 服务端价格时间序列合并：官网快照、RSI 精确报价快照（2 个日期）、CCU Game 升级 SKU 转储（`details.raw.skus`，122 艘／2024-01 起逐次上架的 Standard／Warbond SKU）、历史升级记录、首发价 | `GET /api/ccu/ship-price-history?ids=` |
| `ship-price-history.js` | 8 KB | 左侧「历史价格」渲染：起始／目标船各一张按年月日排列的列表（常规价格、WB 价格），月日｜常规｜WB 三列、同一行的标题（历史价格 + 去掉厂商的船名）与图例（无「降价」项）、内滚（不显示滚动条）；每个价格可点选套用为上方该船的价格，并高亮当前所用 | 由 ccu-market 调用，每次换船对请求一次 |
| `ccu-price-draft.js` | 12 KB | 每艘船的价格草稿：单个 ⇄原价/WB 切换按钮、历史日期、手动价格（改价 = 价格文字原位变成输入框）→ `resolveShipPrice`、差额与报价换算；`localStorage` 键 `dsa-ccu-price-draft-v1`，事件 `dsa-ccu-price-draft`；价格控件渲染与委托事件 | 静态 import（ccu-market） |
| `ccu-workbench.js` | 15 KB | 右侧容器（2026-12-08）：小 tab「链条规划 / 我的机库 / 价格记录 / 商品快照」，默认链条规划（`DEFAULT_PANE`）；把其它顶部页签的**同一份 DOM** 在旧页签与右栏之间停靠／归还（不复制节点，输入、监听与结果不丢）；把各样式表的窄屏 `max-width` 媒体规则镜像成右栏的容器规则，停靠的工具按右栏宽度折叠；`openPane` 供跨工具入口使用；`notify()` 是页面顶部的悬浮提示（选券卡的操作结果、改价校验错误） | 静态 import（ccu-market、ccu-ticket-desk；`openPane` 给 app.js、inventory-ui.js） |
| `official-price-trend.js` | 4 KB | 官网 MSRP 差额趋势 SVG（读 `/official-price-history.json`） | **2026-12-07 起无调用**，待迁移收尾连同白名单、GITHUB-SNAPSHOT 移除 |
| `fleet-planner-ui.js` | 92 KB | 「升级规划器」：舰队联合规划全部 UI（输入、模式、排除、结果画布、同价换型、导出） | `import('/fleet-planner-ui.js')` 动态 |
| `fleet-canvas.js` | 18 KB | 结果画布：泳道、节点拖动、滚轮缩放、视图持久化 | 静态 import |
| `fleet-report.js` | 19 KB | HTML 快照导出 + 路线标签/指标/库存分配渲染 | 静态 import |
| `fleet-cost.js` | 3 KB | 费用代数：`{cents, variables}`、Pareto 支配、临界点 | 前后端共用 |
| `fleet-user-wb.js` | 7 KB | 自定义 WB 存取（`dsa-fleet-user-wb-v1`）、历史日期范围、首飞前后标签 | 前后端共用 |
| `sales-meta.js` | 2 KB | `normalizeOffer`：报价字段归一（属性/周期/在售状态/24h 过期） | 前后端共用 |
| `sales-ui.js` | 12 KB | 「CCU 报价查询」表格、筛选器注入、自定义报价的销售字段注入 | 同步调用 |
| `ownership.js` | 1 KB | 报价 → 是否已拥有（读库存 + 连接状态） | 由 sales-ui 调用 |
| `ccu-search.js` | 4 KB | 把 `<select>` 替换成可搜索 combobox（支持双向价格过滤） | 多处调用 |
| `search-model.js` | 3 KB | 通用模糊打分 | 共用 |
| `inventory-model.js` | 6 KB | CSV/JSON 导入解析、机库金额确认 | 纯函数 |
| `inventory-view.js` | 9 KB | 库存分组/节省/快照 HTML | 纯函数 |
| `inventory-ui.js` | 38 KB | 「我的机库」页（2026-12-10 按用户参考图重排，UI-22）：标题与两个主按钮（识别并同步 / 导出库存快照）、筛选、我的飞船机库与机库升级包两块，回购 / 其它资产 / 待核对 / 文件导入各折成一条；「我的飞船机库」「机库升级包」标题右侧各带一个录入按钮，表单在块内展开（UI-23）；`/ccu` 工作台模块用到时才加载（UI-24，扩展内置页不带它）；给 RSI 同步留两个槽（`[data-hangar-sync]`、`[data-hangar-sync-action]`）；另接收 `dsa-inventory-add-upgrade` 事件（/ccu 选券卡「加入机库」），按文件导入同一条校验写入库存 | `installInventory` 同步调用 |
| `rsi-sync.js` | 26 KB | RSI 机库同步：扩展握手、快照匹配分类、两舱合并提交；界面是机库页里的一条折叠条，主按钮放在标题行 | `installRSISync` 同步调用 |
| `ccu-browser-plan.js` | 2 KB | 正式站专用：把规划输入发给 Web Worker（`/ccu-engine/worker.js`） | 正式站按需 |
| `ccu-plan-worker.js` | 0.3 KB | Worker：调用 `plan` / `planFleet` | 同上 |
| `secondary-market.js` | 3 KB | 旧「玩家记录参考价」标签 | **已 import 但从未调用（死代码）** |
| `ships.js` | 8 KB | `shipPriceChangeNotice`（调价公告提示）等 | 共用 |
| `bilingual.js` / `localization.js` | 6 KB / 32 KB | DOM 文本翻译（`i18n-data.json` 4875 条）与字段词典 | 全局 |

### 1.2 后端（根目录 `.mjs`）

| 文件 | 角色 |
| --- | --- |
| `server.mjs` | HTTP 服务；CCU 相关路由集中在 L47–56（引擎文件）、L155–191（接口） |
| `fleet-planner.mjs`（988 行） | 联合规划求解器：输入归一 → 边（9 种 kind）→ 多场景求解 → 推荐/阈值/换型 |
| `planner.mjs` | 旧版单路线 DP 求解器；**UI 已不可达**（见 §4.1） |
| `fleet-workbook.mjs` | xlsx 导出；**仅测试调用** |
| `ccu-prices.mjs` | 船对官网价格（`officialPairPrices`）、24h 实查报价（`upgradePlanningObservations`）、历史 WB 合并、销售元数据 |
| `ccu-official-runtime.mjs` | 读取运行时 RSI 升级报价快照（`site-state/ccu/`，24h TTL） |
| `market-feedback.mjs` | 玩家价格反馈：SQLite `quotes/flags`，按贡献者+方向+日期去重 |
| `ship-price-changes.mjs` | 调价公告覆盖（当前仅勘探者 155→175） |
| `official-ship-observations.mjs` | RSI GetShipList 快照合并、规划目录补充 |
| `wb-refresh.mjs` / `wb-refresh-runtime.mjs` / `wb-refresh-delivery.py` | WB CCU 线索定时发现（常态 6h / 活动 30min）与交付 |
| `refresh-rsi-ccu-quotes.mjs`、`build-wb-history.py`、`wb_history_supplements.py` | 实查报价 / 历史 WB 库构建 |
| `ops/wbccu-verification.mjs`、`ops/ccu-official-runtime.mjs` | 每日 09:00 WBCCU 核验、服务器端报价采集 |

### 1.3 外部与数据

| 来源 | 内容 | 新鲜度机制 |
| --- | --- | --- |
| `storage/library.sqlite` → `ccu.catalog` | 258 船型 + 5326 条第三方快照报价（**全部 pricing_type=UNKNOWN、unverified**） | 重导入时更新 |
| `site-state/ccu/ccu-rsi-observations.json` | RSI 升级 graphql 实查 23,872 条（CCU 22,919 / WB 953） | **24h TTL**；最近 2026-11-21，当前已过期 → `upgrade-observations` 返回 0 行 |
| `sources/ccu-official-review.json` + `ccu-rsi-wb-history-*.json` | 历史 WB/CCU 1,283 条（940 official_observed WB、335 社区 WB、8 CCU）+ 规则证据 4 条 | 增量文件 |
| `sources/official-ships-observations.json` + `official-price-history/*.json` | 船体现行 MSRP、可购状态、4 次价格快照 | 随采集更新 |
| `sources/ship-price-changes.json` | 调价公告 | 人工维护 |
| `sources/ccu-flight-milestones.json` | 6 艘船首飞日期 → 历史报价「可飞前/后」标注 | 人工维护 |
| `sources/secondary-market.json` | 18 条 CNY 挂网标价（2026-10-24） | 手动 |
| `storage/market-feedback.sqlite` | 玩家反馈 | 实时 |
| RSI 官网（扩展） | 机库 + 回购两舱快照 | 用户点击同步 |
| TEST Squadron / Comm-Link | WB CCU 线索 | 定时任务 |

---

## 2. 页面解剖

### 2.1 装配顺序（`ccu()`，app.js L183–225）

1. `api('/api/ccu/catalog?scope=ships')` → `catalog`；读 `localStorage['dsa-quotes']` → `custom`。
2. 写入骨架：`.ccu-tabs`（planner / quotes / wb 三个按钮）+ `#planner`（含旧版 `.planner-layout` 表单）+ `#quotes` + `#wb`（含 `#custom-form`）。
3. `installInventory(catalog, invalidate)` → 向 **`#wb` 顶部**插入资产库存面板；向**隐藏的旧版表单**插入 `#use-inventory / #plan-objective / #plan-max-steps`。
4. `installRSISync(...)` → 再向 `#wb` 顶部插入 RSI 同步面板（最终位于库存面板之上）。
5. `installSalesFilters(...)` → 向 `#quotes` 注入属性/周期/状态筛选；向旧版表单注入 `#current-sale-only`；向 `#custom-form` 注入销售字段。
6. 绑定旧版表单事件（`#plan-form.onsubmit`、`#from/#to.onchange → preview()`）、导出、我的报价增删。
7. `installCCUSearch(catalog)` → 把旧版 `#from/#to` 变成搜索框（也在隐藏区域）。
8. 动态 `import('/fleet-planner-ui.js')`；期间把 `dsa-ccu-pair / dsa-select-start` 事件暂存，装载完成后重放。
9. `installCCUMarket(catalog)` → **前置**「官网标价与参考记录」标签、**后置**「玩家价格记录」标签，创建 `#market-overview` 并插到 `#planner` 之前。
10. `installFleetPlanner(...)` → 隐藏旧版 `.planner-layout`，向 `#planner` **前置** `.fleet-planner` 面板。
11. 若 URL 没有 `view=planner` 且没有同步 token → 默认切到「官网标价与参考记录」。

### 2.2 最终 DOM 结构（5 个标签）

```
.container
├─ .ccu-tabs  [官网标价与参考记录*] [升级规划器] [CCU 报价查询] [我的 WB / CCU 报价] [玩家价格记录]   (* 默认选中)
├─ #market-overview.ccu-tab.ccu-market           ← ccu-market.js
│   ├─ (report=true 时) #market-feedback-form     玩家价格记录提交表单 → POST /api/ccu/feedback
│   ├─ .market-columns
│   │   ├─ #market-official  左栏（固定）：船对卡片（两张船图作为卡片头部横幅，贴住卡片内缘、中间细缝相接），每艘船 .market-price（价格、单个
│   │   │   ⇄原价/WB 切换按钮、改价＝价格文字原位输入；手动价为紫色；价格下不显示日期）→ #market-baseline 所选价格差额
│   │   │   （操作行：#market-plan 用这组型号规划 → / #market-quote-save 保存到我的报价 / #market-draft-reset 恢复官网原价）→ [data-upgrade-observations]（24h 实查）
│   │   │   → .ship-price-history 两张可点选的日期列表（替换官网趋势 SVG）→ 来源
│   │   └─ .ccu-workbench.panel  右侧容器 = 右栏唯一的一张卡（2026-12-08，ccu-workbench.js；container-name: ccu-workbench）
│   │       ├─ .ccu-workbench-sentinel  零高度哨兵：滚到页头下沿以上 → 根节点加 .is-stuck（tab 行才有磨砂底）
│   │       ├─ .ccu-workbench-tabs [role=tablist]  卡片头部，sticky（--ccu-sticky-top = 页头下沿，脚本量出）：链条规划* / 我的机库 / 价格记录 / 商品快照   (* 默认 `DEFAULT_PANE`；URL `pane` 参数优先，其次 sessionStorage `dsa-ccu-workbench`)
│   │       └─ .ccu-workbench-pane ×5（紧接 tab 行下划线，内缩 22px；同时只显示一个；内容是其它页签的同一份 DOM，停靠时加 .is-docked；工具的外框卡在卡内拍平成分段，段间细线）
│   │           ├─ community：.market-community 玩家价格参考（常驻）：6 个筛选 → #market-trends（分组 SVG）+ #market-collected（CNY 采集）
│   │           ├─ planner：#planner > .fleet-planner（点顶部「升级规划器」即归还原位）
│   │           ├─ hangar：#wb 的两块子节点 .hangar（机库页，含两份块内录入表单）/ .hangar-quotes（我的报价，含「添加报价」表单）
│   │           ├─ snapshot：#quotes > .panel（首次停靠时发 window 事件 dsa-ccu-load-quotes → loadQuotes()）
│   │           └─ feedback：#market-feedback-form + .market-records
│   └─ .market-records  最近的玩家记录表（撤回/反馈有误）；默认在页底，右栏「反馈」打开时移入右栏
├─ #planner.ccu-tab                              ← 整页版本；下面的 .fleet-planner 在右栏「规划」打开时被移走，点本页签归还
│   ├─ .fleet-planner                             ← fleet-planner-ui.js（真实可见的规划器）
│   │   ├─ .fleet-intro
│   │   ├─ .fleet-input-grid
│   │   │   ├─ .fleet-ship-groups：#fleet-starts（起点船行）/ #fleet-targets（目标行）/ #fleet-price-notices
│   │   │   └─ 规划方式 panel：#fleet-mode-{selected|all|custom|reference}、#fleet-copy-inventory、
│   │   │       #fleet-stock-chooser、#fleet-history-window（#fleet-history-start/end、#fleet-history-quotes）、
│   │   │       #fleet-edges、#fleet-custom-list、#fleet-unresolved-custom、#fleet-exclusions、#fleet-custom-wb（表单）
│   │   ├─ .fleet-run：#fleet-calculate / #fleet-export-json / #fleet-error；#fleet-restriction
│   │   ├─ #fleet-results  → renderFleetWorkspace：策略卡 ×4 + 方案卡（fleet-canvas 泳道）+ 缺口 + 说明
│   │   └─ #fleet-evidence-details
│   └─ .planner-layout[hidden]                    ← 旧版单路线规划器（app.js），**隐藏但仍被绑定/注入**
│       ├─ #plan-form：#from/#to(+ccu-search)、#base-cost、#market、#use-inventory、#plan-objective、#plan-max-steps、#current-sale-only
│       ├─ #summary / #route / #export
│       └─ 计算口径 panel
├─ #quotes.ccu-tab[hidden]                        ← app.js + sales-ui.js（.panel 可被右栏「商品快照」移走）
│   └─ .panel：#quote-from/#quote-to/#quote-q + #quote-pricing/#quote-cadence/#quote-sale → #quote-results（renderSalesTable）
└─ #wb.ccu-tab[hidden]                            （三块子节点可被右栏「我的机库」移走）
    ├─ .hangar                                   ← inventory-ui.js（标题与导出、同步条槽、筛选、#inventory-fleet、#inventory-list、
    │                                              回购 / 其它资产 / 待核对 / 文件导入折叠条）+ rsi-sync.js 填入的 #rsi-sync-box；#inventory-fleet-block 内有 #inventory-add（录入整船），#inventory-upgrade-block 内有 #inventory-add-upgrade（录入升级包）
    ├─ .hangar-quotes：标题按钮「添加报价」+ #custom-form（默认收起）+ #custom-list   ← app.js（sales-ui.js 往表单注入周期与活动字段）
    └─ .hangar-quotes：#custom-count + #custom-list + #clear-quotes   ← app.js
```

---

## 3. 关系联络网

### 3.1 模块依赖（import 图）

```mermaid
graph LR
  subgraph app.js
    A[ccu 路由/骨架/旧规划器/我的报价]
  end
  A --> M[ccu-market.js]
  A --> S[sales-ui.js]
  A --> I[inventory-ui.js]
  A --> R[rsi-sync.js]
  A --> C[ccu-search.js]
  A -.动态.-> F[fleet-planner-ui.js]
  M --> H[ship-price-history.js 历史价格]
  H --> P[/official-price-history.json]
  H --> E[/api/ccu/fleet-evidence]
  M --> PD[ccu-price-draft.js 价格草稿]
  PD --> L[(localStorage dsa-ccu-price-draft-v1)]
  PD -. dsa-ccu-save-quote .-> CU[app.js custom → dsa-quotes 我的 WB / CCU 报价]
  M -. 2026-12-07 起不再调用 .-> T[official-price-trend.js]
  M --> C
  M --> SH[ships.js]
  S --> SM[sales-meta.js]
  S --> O[ownership.js]
  S --> SEA[search-model.js]
  I --> IM[inventory-model.js]
  I --> IV[inventory-view.js]
  R --> IM
  F --> FC[fleet-cost.js]
  F --> FR[fleet-report.js]
  F --> FU[fleet-user-wb.js]
  F --> CAN[fleet-canvas.js]
  F --> C
  F --> SH
  F --> SEA
  FR --> FC
  FR --> FU
  SM --> SEA
  subgraph 后端共用
    FC
    FU
    SM
  end
  BP[ccu-browser-plan.js] --> W[ccu-plan-worker.js]
  W --> P[planner.mjs]
  W --> FP[fleet-planner.mjs]
  FP --> FC
  FP --> FU
  P --> SM
```

要点：`fleet-cost.js / fleet-user-wb.js / sales-meta.js` 三个文件被 **浏览器与服务端同时引用**，是事实上的「领域内核」；`planner.mjs` 只剩 Worker 路径和 `/api/ccu/plan` 在用，而这两个入口在 UI 上都已不可达。

### 3.2 DOM 注入地图（谁往谁里面塞东西）

| 注入方 | 目标 | 内容 | 备注 |
| --- | --- | --- | --- |
| ccu-market.js | `.ccu-tabs` | prepend 官网标签按钮、append 玩家记录按钮 | 标签顺序由装载顺序决定 |
| ccu-market.js | `#planner` 之前 | `#market-overview` | 位置依赖 `#planner` 存在 |
| ccu-workbench.js | `.market-columns` 右栏 | `.ccu-workbench`（小 tab + 5 个面板），原 `.market-community` 移入「价格参考」面板 | 再把 `#planner > .fleet-planner`、`#wb` 三块子节点、`#quotes > .panel`、`#market-feedback-form` + `.market-records` 按当前小 tab **移动**进来；不新建第二份 |
| fleet-planner-ui.js | `#planner` | prepend `.fleet-planner`；隐藏 `.planner-layout` | CSS 另有 `#planner>.planner-layout[hidden]{display:none!important}` |
| inventory-ui.js | `#wb` 顶部 | `.hangar`（含两个同步槽） | |
| inventory-ui.js | **隐藏的** `#plan-form` | `#use-inventory / #plan-objective / #plan-max-steps` | 死控件 |
| rsi-sync.js | 机库页的 `[data-hangar-sync]` 与标题行的 `[data-hangar-sync-action]` | `#rsi-sync-box` 同步条 + `#rsi-sync-start` | 机库页不在时整条（含按钮）插在 `#wb` 顶部；在场时落在其标题下 |
| sales-ui.js | `#quotes .field-row` | 3 个筛选下拉 | |
| sales-ui.js | **隐藏的** `#plan-form` | `#current-sale-only` | 死控件 |
| sales-ui.js | `#custom-form` | 周期/状态/日期/来源链接字段 | |
| ccu-search.js | `#from/#to`、`#market-from/#market-to`、`#fleet-start-*/#fleet-target-*`、`#fleet-user-from/to` | 包裹成搜索框并隐藏原 select | 每次重绘都重新 install |

### 3.3 事件总线（无显式定义，靠约定）

| 事件 | 派发者 → 目标 | 载荷 | 监听者 → 行为 |
| --- | --- | --- | --- |
| `dsa-ccu-pair` | app.js renderQuotes「规划 →」→ **window** | {from,to} | fleet-planner-ui：重置为单起点单目标 → invalidate → draw；随后 app.js 自己点 `#fleet-calculate` |
| `dsa-ccu-pair` | sales-ui 表格「官网标价与参考记录 ↗」→ **document** | {from,to} | ccu-market：更新 `pairFrom/pairTo` → 右栏切到「价格参考」→ `show()`（切到官网标签） |
| `dsa-ccu-pair` | ccu-market `#market-plan` → **window** | {from,to} | fleet-planner-ui 重置起点/目标；同时 ccu-market 自己改旧版 `#from/#to` 并派发 change；2026-12-08 起不再切页签，改为右栏切到「规划」（`workbench.select`） |
| `dsa-select-start` | inventory-ui「用作起始船」→ **window** | 机库船行 | fleet-planner-ui：把该船设为唯一起点（带 ownedPledgeId） |
| `dsa-inventory-active` | inventory-ui `notify()` → window | {rows} | **当前无人监听**（只剩 sessionStorage 标记用途） |
| `dsa-inventory-changed` | inventory-ui `notify()` → window | — | fleet-planner-ui：150ms 防抖 → `refreshInventory()`（可能自动重算） |
| `dsa-hangar-synced` | rsi-sync `applySnapshot` → window | {bay} | fleet-planner-ui：同上防抖刷新 |
| `dsa-ccu-quotes-changed` | app.js `saveCustom` → window | — | fleet-planner-ui：invalidate + draw（把 `dsa-quotes` 注入为 `user-quote-*`） |
| `dsa-ccu-load-quotes` | ccu-workbench 首次停靠「商品快照」→ window | — | app.js：`loadQuotes()`（`GET /api/ccu/catalog?scope=offers`，只在未载入时请求） |
| `dsa-ccu-workbench` | ccu-workbench 每次切换小 tab → window | {pane} | 当前无监听者，供后续「tab 与船对进 URL」使用 |
| change（DOM） | app.js 旧版 `#from/#to` | — | ccu-market：同步到 `#market-from/#market-to`；app.js：`preview()` + 旧版 `invalidate()` |

**同名事件在两个层级派发、监听者互不相通**（window 派发不到 document 监听器，document 派发不冒泡到 window），这是目前最隐蔽的耦合点。

### 3.4 共享状态（散落在 4 处）

| 状态 | 位置 | 说明 |
| --- | --- | --- |
| `catalog`（船型/报价） | app.js 模块级变量 | quotes 标签懒加载后把 `data.offers` 挂回 `catalog.offers` |
| `custom`（我的报价） | app.js + `localStorage['dsa-quotes']`（≤100） | 舰队规划时经 `userPlannerQuotes` 转成 `user-quote-N` 注入 |
| 舰队自定义 WB | fleet-planner-ui `input.offers` + `localStorage['dsa-fleet-user-wb-v1']`（≤100） | **与上一行是两套独立存储、两套表单、两套校验** |
| 排除项 | `localStorage['dsa-fleet-excluded-upgrades']` | 跨会话 |
| 库存/船体/回购/其它 | `localStorage['dsa-inventory' | dsa-fleet | dsa-buybacks | dsa-buyback-fleet | dsa-buyback-other | dsa-hangar-other']` | 由 `commitRSIInventoryState` 原子写入，`dsa-inventory-before-sync` 做回滚备份 |
| RSI 连接 | `localStorage['dsa-rsi-connection']`（account_hash、complete、unmatched） | 24h 内视为已核验 |
| 当前船对 | app.js `#from/#to`（隐藏）、ccu-market `pairFrom/pairTo`、fleet `input.starts/targets`、URL `?from&to` | **四份副本**，只在部分路径同步 |
| 规划结果 | fleet-planner-ui 闭包（`result / resultInput / appliedPlans / visiblePlans / swapReviews`） | 每次重算整体重建 |
| 标签页 | `.ccu-tab[hidden]` + `[data-tab].active` | 选中标签不进 URL；`?view=planner`、`?sync=`/`#rsi-sync=` 只影响首次自动切换 |

### 3.5 数据流（用户动作 → 接口 → 文件）

| 动作 | 前端 | 接口 | 后端函数 | 数据文件 |
| --- | --- | --- | --- | --- |
| 打开页面 | app.js | `GET /api/ccu/catalog?scope=ships` | `catalogBody('ships')` | sqlite `ccu.catalog` + ship-price-changes + official-ships-observations + official-ship-notes；`enrichShipSales` 查 `details` |
| 打开报价查询 | app.js loadQuotes | `GET /api/ccu/catalog?scope=offers` | `normalizeOffer`（30s 缓存） | 同上（5326 条，全 UNKNOWN） |
| 切换船对（官网标签） | ccu-market loadPair | `GET /api/ccu/prices?from&to` | `officialPairPrices` | `details` 的 `raw.skus`（同日 Standard Edition 差额 → historical）、`ccu-rsi-observations`（24h 实查） |
| 历史价格（原官网趋势） | ship-price-history.mjs | `GET /api/ccu/ship-price-history?ids=` | 服务端合并 6 类来源 | `public/official-price-history.json`、`site-state/ccu/ccu-rsi-observations.json`、`sources/ccu-rsi-observations.json`、`details.raw.skus`、`sources/ccu-official-review.json`、`sources/ccu-rsi-wb-history-*.json`、`details.raw.curated_data` |
| 玩家价格趋势 | ccu-market loadMarket | `GET /api/ccu/feedback?…` | `feedbackApi` | `storage/market-feedback.sqlite` |
| 历史采集参考 | ccu-market loadCollected | `GET /api/ccu/secondary-market` | 静态 | `sources/secondary-market.json` |
| 提交/撤回反馈 | ccu-market | `POST /api/ccu/feedback[/:id/{withdraw|flag}]` | `feedbackApi` | 同上 + `market-feedback.secret`（贡献者令牌） |
| 联合计算 | fleet-planner-ui calculate | 本地：`POST /api/ccu/fleet-plan`；正式站：Web Worker（`/api/ccu/fleet-evidence` + `/api/ccu/upgrade-observations` 取公共数据，私有输入不出浏览器） | `planFleet` | `ccu-official-review.json` + `ccu-rsi-wb-history-*.json` + `ccu-flight-milestones.json` |
| 同价换型 | fleet-planner-ui requestSwap | 同上（`interactive:true, replacement`） | `replaceIntermediateShip` | 同上 |
| 官方证据 | fleet-planner-ui loadEvidence | `GET /api/ccu/fleet-evidence?summary=1` | 静态 | `ccu-official-review.json.records` |
| RSI 同步 | rsi-sync ↔ 扩展 | `window.postMessage`（`DSA_RSI_EXTENSION_V2`）→ `inventory.replaceFromRSI` | — | localStorage |
| 下载扩展 | rsi-sync | `GET /rsi-bridge.zip` | 静态 | `public/rsi-bridge.zip` |
| 导出 | fleet-planner-ui / inventory-ui | 无 | `fleetReportHTML / inventorySnapshotHTML` | 浏览器下载 |
| （死）旧版计算 | app.js `#plan-form` | `POST /api/ccu/plan` 或 Worker `single` | `plan` | — |
| （死）xlsx | — | `POST /api/ccu/fleet-export` | `fleetWorkbook` | 仅测试 |

### 3.6 求解引擎（`fleet-planner.mjs`）

```
输入（buildFleetPlannerInput）
  starts[]  {ship, quantity, unitCost|null, ownedPledgeId, insurance, preference}
  targets[] {ship, quantity, priority}
  inventory[] / buybacks[]（kind: owned|buyback，含 quantity/consumed/retained）
  offers[]（kind: user，来自两套自定义存储）
  allowedStandard[]（已授权的普通 CCU 方向，按目录差额估算）
  constraints {inventoryMode, requiredEdges, historyStart/End, allowWaiting, maxSteps, budget, autoStandard}
        │
        ▼ normalizeFleetInput
  catalog.ships（按 MSRP 升序的 DAG 节点）
  edges[] 9 种 kind：owned / buyback / official(近期实查，24h) / market / history(历史 WB/CCU，按日期窗) /
          scheduled / gap / standard(目录差额估算) / user
  每条边 value = {cents, variables{费用:X:1}}（未知价格为变量）
        │
        ▼ planFleet → 多个 scenario
  current（仅可执行边） · waiting（已公布活动） · historical（历史报价） · estimate（无库存参考）
  immediate（有近期实查时） · supplement（库存补齐建议） · custom-supplement（自定义补齐）
  每个 scenario：solutions[]（Pareto 非支配，含 routes[].edges[]、total/additional、usedEdges、purchases、unfulfilledTargets）、
              gaps[]、thresholds[]、flightPriceComparison（剔除可飞前旧价的对照）
  recommendations：total / inventoryCash / immediate
  限额：paths 200k、search 300k、dpStates 300k、display 40；候选 >6000 直接报错
        │
        ▼ 前端 fleetRepresentativePlans → 4 张策略卡
  累计成本最低 · 额外支出最低 · 近期 WB/CCU 规划 · 库存优先
```

双运行时：`fleet-planner.mjs` 同时被 `server.mjs`（本地/开发）和 `/ccu-engine/worker.js`（正式站）加载；`ccu-engine` 路由把根目录 `.mjs` 以 JS 形式暴露给浏览器。

### 3.7 外部系统

```
查询页或扩展内置库存页 ──点击「识别并同步」──▶ rsi-bridge（MV3，2.3.7）
                             │ 已登录的 RSI My Hangar 标签
                             ▼
                        同源 GraphQL 确认账号，分页读取机库、回购和可用的回购详情
                             │ snapshot {schema:1, bay:'all', rows[]}
                             ▼
                        rsi-sync.matchRSISnapshot → importInventory → commitRSIInventoryState

服务器 ──定时──▶ wb-refresh.mjs（Comm-Link RSS / TEST Squadron 表）→ sources/wb-refresh-status.json
       ──每日 09:00──▶ ops/wbccu-verification.mjs → site-state/ccu/ccu-rsi-observations.json（24h 有效）
       ──人工/脚本──▶ refresh-rsi-ccu-quotes.mjs、build-wb-history.py、wb_history_supplements.py
```

右侧「我的机库」、旧页签和内置页共用同步按钮。扩展按按钮本身识别用户点击，握手会报告是否支持标题栏按钮。浏览器工具栏里的 DSA 扩展图标可直接打开内置库存页。正式站、本地站与扩展页分别保存自己的库存。更新下载包运行 `node rsi-bridge/build-package.mjs --zip`。 [扩展安装与使用](../rsi-bridge/使用说明.md)

---

## 4. 关键发现（按影响排序）

### 4.1 旧版单路线规划器是「隐藏的活尸体」
- `fleet-planner-ui.js` L396 隐藏 `.planner-layout`，但 app.js 仍然：绑定 `#plan-form.onsubmit`（L197）、`#from/#to.onchange → preview()/invalidate()`（L196）、`renderPlan`（L227）、`getBrowserPlanner().single`（L202）、`/api/ccu/plan`。
- inventory-ui 向它注入 `#use-inventory/#plan-objective/#plan-max-steps`（L130 附近），sales-ui 注入 `#current-sale-only`，ccu-search 包装它的 `#from/#to`——**全部不可见、不可操作**，`getPlanInput()` 只服务这条死路径。
- 连带死代码：`planner.mjs`、`ccu-browser-plan.js` 的 `single`、`/api/ccu/plan`、`/ccu-engine/planner.mjs` 路由、`planner.test.mjs`。
- 但它的 `#from/#to` 仍是 ccu-market 的「同步总线」（§3.3 最后一行），所以不能简单删除。

### 4.2 同名事件跨层级、四份船对状态
- 「规划 →」只更新舰队规划器，不更新官网标签的 `pairFrom/pairTo`；「官网标价与参考记录 ↗」只更新官网标签，不更新规划器；「用作起始船」只更新规划器。用户在标签间来回时看到的船对可能不一致。
- 只有 `#market-plan` 一条路径同时更新两边，且依赖改隐藏 select 再派发 change 这种副作用。

### 4.3 两套「自定义报价」概念并存
| | 我的报价（app.js） | 舰队自定义 WB（fleet-planner-ui.js） |
| --- | --- | --- |
| 存储 | `dsa-quotes` | `dsa-fleet-user-wb-v1` |
| 字段 | type/price/note + 销售周期/状态/日期/来源 | from/to/price/type，WB 成本 ≤ 目录差额 |
| 入口 | 「我的 WB / CCU 报价」标签表单 | 「升级规划器」内的 `<details>` |
| 进入求解 | `userPlannerQuotes` → `user-quote-N` | `input.offers` → `user-wb-*` |
两者上限各 100 条，语义重叠（都是「我持有/已知的升级包」），用户需要理解两套规则。

### 4.4 标签页信息架构与导航语义错位
- 导航叫「CCU / WB 查询」，默认落在「官网标价与参考记录」（船对基准页），而核心工具「升级规划器」排第二。
- 「我的 WB / CCU 报价」实际内容是 RSI 同步 + 全部资产库存 + 自定义报价，名字只覆盖了最后一块。
- 「玩家价格记录」是官网标签的一个模式（`show(true)`），却做成独立标签按钮；官网标签里的「保存记录」按钮又会切到它。
- URL 状态各管一摊：`?view=planner` 决定是否自动切到官网标签；`?from&to` 只喂舰队规划器；`?target=` 只喂旧版隐藏表单的默认目标；`?sync=` / `#rsi-sync=` 传输令牌只影响是否自动切换；而当前选中哪个标签本身不进 URL。

### 4.5 数据可信度分层没有在界面上体现
- 5326 条第三方快照报价全部 `UNKNOWN/unverified`，在「CCU 报价查询」里与用户报价混排，默认参与规划（`includeMarket` 旧控件已不可达，舰队规划器默认 `includeMarket:false`）。
- 真正驱动规划的是：目录差额估算（每条边都有）、历史 WB（1,283 条）、24h 实查（当前 0 行，因快照 11-21 过期）、用户库存/自定义。用户看到的「报价」与「估算」在视觉上区分靠徽标文案，而不是结构。

### 4.6 领域模型缺口：没有「购买时价值 / 现行价值」的双时间轴
- 现有模型只有一种 MSRP（最新官方快照）+ 一条调价公告（`ship-price-changes.json`，仅勘探者）。历史 WB 记录里有 `from_msrp_at_sale / to_msrp_at_sale`，但只用于展示，求解器一律用现行 MSRP 计算 `standard` 差额。
- 对用户背景里的核心问题——**已购 CCU 在调价后「升级价值」变化、未购链条断裂**——目前只有：船卡上的调价提示（`shipPriceChangeNotice`）、`PRICE-04` 案例的人工规则（保留库存、限制同价/降价方向）。缺少「这枚 CCU 当年买时值多少、现在值多少、链条在哪一环断了」的显式表达。

### 4.7 代码形态与可维护性
- 四个 20–90 KB 的单行压缩风格文件承担了状态、渲染、事件、请求编排；`innerHTML` 整体重绘（`renderResult` 重建全部方案卡、`draw()` 重建全部输入行），每次重绘重新 `installCCUSearch`，靠 IntersectionObserver 做按需换型预取。
- 渲染与业务规则（如 WB ≤ 差额、$1,000 以上不可叠船、日期窗）分散在前端三处和后端两处，各有 subtly 不同的提示文案。
- `english` 在 install 时捕获一次；`.fleet-planner`、`#quote-results`、库存/同步面板都标了 `data-no-translate`，双语靠各模块自己的 `t()`，而骨架（app.js L185）是硬编码中文。

### 4.8 其它
- `installSecondaryMarket` 被 import 但从未调用；`dsa-inventory-active` 事件无监听者；`/api/ccu/fleet-export` 仅测试使用；`rsi-bookmark.js` 路由返回 404 但测试仍在跑。
- `app.js` L29 对 `/ccu` 不等待双语词典，首屏可能先中文后被 MutationObserver 替换。

---

## 5. 重构改良方向

### 5.1 原则
1. **一个状态源**：船对、库存、自定义升级、排除项、标签页都进一个带 schema 的 store（可序列化到 localStorage），模块只读写 store，不再互相派发语义事件。
2. **删除而不是隐藏**：旧版规划器整条链路（DOM、`planner.mjs`、`/api/ccu/plan`、Worker single、死控件）移除；`planner.mjs` 的 DP 可作为 `fleet-planner.mjs` 单起点单目标的特例保留在测试里。
3. **先分层再拆文件**：纯函数（归一、校验、费用代数、视图模型）→ 渲染（声明式模板）→ 副作用（请求、存储、postMessage）。当前 `fleet-cost / fleet-user-wb / sales-meta / inventory-model` 已经是纯层，应继续把 `normalizeFleetInput` 之前的输入构建也下沉成纯函数。
4. **可信度是一等公民**：每条边携带 `evidence: {kind, verifiedAt, ttl, source}`，UI 以统一图例呈现「实查 / 历史 / 估算 / 用户」四档，而不是靠徽标文案。
5. **领域概念对齐用户语言**：升级链（chain）、已持有升级（owned CCU）、待补步骤（gap）、购买时价值 vs 现行价值。

### 5.2 目标信息架构（建议）

```
/ccu                       默认 = 升级规划器（核心任务）
  ├─ 规划器                 起点船 / 目标船 / 库存模式 / 日期窗 / 排除 / 自定义 → 方案卡 + 画布
  ├─ 报价与价格              船对基准（原「官网标价与参考记录」）+ 玩家记录（作为子视图，不再是独立标签）
  ├─ 我的机库                RSI 同步 + 库存 + 回购 + 自定义升级（合并两套自定义）
  └─ 商品快照                原「CCU 报价查询」（默认折叠，明确标注「第三方快照 · 未核实」）
URL 单一来源：/ccu?view=plan|prices|hangar&from=&to=（标签与船对都进 URL，可分享/刷新恢复）
```

关键交互重排：
- 船对选择器做成一个共享组件，规划器 / 价格页 / 快照表共用同一 store 字段；「用这组型号规划」「规划 →」「用作起点船」都只是改 store，不再各自切换标签（切换标签交给显式导航）。
- 自定义升级只保留一种实体 `UpgradeOwnership {from,to,type,pricePaid,source,saleMeta?}`，「已持有」「已核实报价」「待购候选」用 `status` 区分。

### 5.3 领域模型升级（针对调价问题）

```ts
interface Ship { id; msrp: Money; msrpHistory: {at: Date; msrp: Money; source}[]; upgradeable: boolean }
interface UpgradeEdge {              // 一条「方向」，不是一次购买
  from: ShipId; to: ShipId;
  standardNow: Money;               // 现行目录差额
  offers: Offer[];                  // 实查 / 历史 / 第三方快照 / 玩家记录，各带 evidence
}
interface OwnedUpgrade {            // 一枚具体持有的 CCU/WB
  edge: UpgradeEdge; type: 'WB'|'CCU'|'UNKNOWN';
  paid: Money|null;                 // 实付
  valueAtPurchase?: {from: Money; to: Money; at: Date};   // 购买时两端 MSRP
  acquiredAt?: Date; insurance?: string; pledgeId?: string;
}
// 派生：valueDelta = standardNow − (valueAtPurchase.to − valueAtPurchase.from)
// 链条健康度：每个待补步骤标注 {executable | waiting | estimate | broken(方向不再递增 / 目标 ≥ $1,000)}
```
- 规划器输出增加「链条体检」：哪些步骤因调价变为降价/同价（不可叠）、哪些已购 CCU 的升级价值上升/缩水、哪些待购方向当前无证据。
- 历史价格 `official-price-history.json` 已有 4 个快照，可用来自动生成 `msrpHistory`；`ship-price-changes.json` 的公告可预告「即将断裂」的步骤。

### 5.4 数据层
- 把「公共规划数据」（船型、历史 WB、实查报价、里程碑）打成一个带 `generatedAt` 的 `/api/ccu/planning-data`，前端一次性拉取后本地求解（本地与正式站统一走 Worker，服务端不再接收私有库存）。
- 实查报价的 24h TTL 保留，但在 UI 上显示「上次实查：X 天前」而不是静默消失。
- 第三方快照报价默认不参与求解，仅作参考列；若要保留，需补 `pricing_type` 证据。

### 5.5 工程化
- 把 `app.js` 的 `ccu()`、`fleet-planner-ui.js`、`inventory-ui.js`、`rsi-sync.js`、`ccu-market.js` 拆为 `features/ccu/{store,planner,prices,hangar,snapshot}`，每个 feature 含 `model.ts`（纯）、`view`（模板）、`controller`（副作用）。
- 统一双语：所有文案进词典，去掉 `data-no-translate` 特例和 install 时捕获的 `english`。
- 测试迁移：`fleet-planner.test.mjs`（55 例）、`unified-inventory.test.mjs`（26 例）、`fleet-user-wb.test.mjs`（18 例）继续覆盖纯层；新增 store 层的「船对同步」「两套自定义合并」回归，替代当前靠浏览器全链路才能发现的 §4.2/§4.3 问题。
- 事件总线若保留，统一为 `window` 单一 `EventTarget` 并列出事件 schema；优先用 store 订阅替代。

### 5.6 分阶段落地建议
| 阶段 | 内容 | 风险 |
| --- | --- | --- |
| P0 清理 | 删除旧版规划器链路与死 import；`dsa-inventory-active` 等无效事件移除；fleet-export 路由决定去留 | 低（有回归覆盖） |
| P1 状态统一 | 引入 store；船对、标签页、自定义升级合并；事件改为 store 订阅 | 中（涉及 rsi-sync 原子提交逻辑，需保留回滚） |
| P2 IA 调整 | 默认标签、标签重命名、URL 方案、玩家记录并入价格页 | 中（正式站用户习惯） |
| P3 领域模型 | `msrpHistory / valueAtPurchase / 链条体检` | 中高（依赖历史数据完整度） |
| P4 拆文件 + 双语 + 模板化 | 纯/渲染/副作用分层 | 高（大文件重写） |

---

---

## 6. 小 tab 逐页交互层观察（2026-12-07 无头 Chrome 截图，1280 宽）

> 截图目录：`shots/`（工作区根目录，不在仓库内）。
> 复现脚本：`shots/capture-ccu-tabs.mjs`（CDP 驱动，`--no-sandbox`），预览用 `shots/preview-server.mjs`（直接 `createServer()`，不启动 wiki/WB 后台任务）。
> 「示例库存」= 向 localStorage 注入 3 条升级包 + 1 艘船 + 1 条规划器自定义 WB 后重载，仅用于观察有数据时的界面。

| tab | 文件 | 说明 |
| --- | --- | --- |
| 1 官网标价与参考记录（默认） | `ccu-tab1-overview.png` | 全新 profile 首屏 |
| 5 玩家价格记录 | `ccu-tab5-feedback.png` | = tab1 + 顶部反馈表单 |
| 2 升级规划器 | `ccu-tab2-planner.png` / `-open.png` / `-results.png` | 初始 / 折叠块全展开 / 无库存计算结果 |
| 2 升级规划器（示例库存） | `ccu-tab2-planner-seeded.png` / `-seeded-results.png` | 有库存时的输入与结果 |
| 3 CCU 报价查询 | `ccu-tab3-quotes.png` | 5,326 条快照首页（20/267 页） |
| 4 我的 WB / CCU 报价 | `ccu-tab4-wb-empty.png` / `-seeded.png` | 空态 / 示例库存 |

### 6.1 tab1 · 官网标价与参考记录
- 左栏：船对卡片（缩略图、MSRP、时钟 svg = 限时发售，仅有 `<title>` 提示）→ 「官网目录标准差额」大卡 → 实查报价区（过期即整块消失）→ 官网趋势 → 「旧 CCU 实际成本」输入 → 涨价前历史 → 来源。右栏：6 个筛选 → 趋势/空态 → 本站历史采集参考（CNY）。底部：最近的玩家记录。
- 问题：① 没有交换起点/目标；船对与其它 tab 不同步。② 「现在能不能买这个方向」没有固定位置，实查区过期后用户不知道存在。③ 「旧 CCU 实际成本」默认填历史差额，下方「按填写成本花费」只是回显输入；没有「调价前/后价值」表达。④ 右栏空数据仍可操作 6 个筛选；空态「+」与「保存记录」（实际是切到 tab5）语义混淆。⑤ CNY 采集与 USD 并列只靠一行小字。⑥ 「最近的玩家记录」与筛选分离。

### 6.2 tab5 · 玩家价格记录
- 整页 = tab1 全部内容 + 顶部表单（页高 2597px）。「提交型号」只读显示当前船对，表单内不能改船对；「报价属性 / 销售周期 / 具体版别」对个人记录者负担高；「保存这条记录」与右栏「保存记录」两种叫法。应作为 tab1 右栏的内联表单/抽屉。

### 6.3 tab2 · 升级规划器
- 三个名字：导航「CCU / WB 查询」/ tab「升级规划器」/ H1「舰队联合升级规划」。
- 输入区：① 「完成顺序」= 优先级、「使用条件」= 使用偏好、「排除自定义」= 排除升级包、「历年 WBCCU 数据」= 历史报价日期范围，命名不达意。② 「刷新已同步资产」放在「规划方式」标题旁，是库存动作；无库存时没有「去同步 / 去添加」CTA。③ 库存只有一个计数；示例中 4 件库存全部不适用于当前路线，UI 没有任何解释。④ 历史升级报价 1,175 条平铺，无分组、无「用于规划」动作。⑤ 排除项复选框排版缺陷：checkbox 居中悬在文字上方。⑥ 自定义 WB 列表混在「历史升级报价」折叠块内。
- 结果区：① 需手动「联合计算全部目标」，结果在输入区下方（展开态相距 ~1,500px），无自动滚动、无吸顶摘要。② 策略条 4 张卡实为 tab；三个策略数字完全相同时不提示「同一方案」；「近期 WB / CCU 规划」置灰只说「暂缺完整路线」。③ 画布节点状态（起点/中间/目标 × 待补齐/历史报价/库存）和「节省」标注清晰；但画布在嵌套滚动容器里，节点可拖动却不改变方案，「选中方案」作用不明。④ 节点没有回答「现在能不能买」：估算节点只写「估算」，历史节点有区间日期无「最近实查」。⑤ 费用明细 / 库存分配 / 待购清单默认折叠在画布下。

### 6.4 tab3 · CCU 报价查询
- 5,326 行全部「CCU · WB 属性未知 / 未确认 / 待核实 / 第三方商品快照」，每行约 200px，267 页；含调价后已失效的方向（乌鲁斯 $80 → 401 大 $55，节省 −$8.99）仍可点「规划 →」；无排序、无「仅可规划方向」过滤、无紧凑视图；「个人库存 / 官方销售状态」列每行重复同一句。

### 6.5 tab4 · 我的 WB / CCU 报价
- 实际三块：RSI 同步、资产库存、我的报价表单。① 未装扩展首屏即警示语气，「识别并同步」仍可点。② 空库存仍显示筛选条与「导出库存快照」。③ 空态「直接前往升级规划器」无链接。④ 「用作起始船」点击后无可见反馈（状态写到另一个 tab 的 `#fleet-error`）。⑤ 「原价差额 / 节省」只用现行目录价，无「购买时 vs 现行」。⑥ CSV 导入说明是整段列名文字墙。⑦ 「添加已知 WB / CCU」用普通 select（其它 tab 是可搜索框），字段混入「上次销售日期 / 结束日期 / 来源链接」（看到的报价字段，不是持有的升级包），与规划器内「添加自定义 WB / CCU」重复。⑧ 同一类「我的升级」有四个入口：库存表、手动录入、我的报价、规划器自定义。
- 2026-12-10 更新（UI-22）：这一页已按用户参考图重排为一张机库页（见下文 UI-22 一条）。⑥ 的导入说明连同文件导入一起折成一条；⑤ 的「原价差额」列删去，成本与数量分开写；其余几条（① 警示语气、② 空库存仍显示筛选与导出、③ 空态无链接、④ 用作起始船的反馈只切到规划、⑦ 普通下拉与报价字段、⑧ 四个入口）未在这次处理。

### 6.6 跨 tab（前端）
1. 船对 4 份副本，标签间不同步；2. 事件跨 window/document，「用作起始船」无反馈；3. 两套自定义报价；4. 默认落地页不是核心工具，tab5 是 tab1 的模式；5. 旧版规划器 DOM/事件仍被绑定（纯前端可删）；6. 反馈表单不能改船对。

### 6.7 新信息架构（用户 2026-12-07 指示）与第一步落地
- 目标：取消顶部大 tab 栏；各 tab 内容合理拆分、删减、合并进**右侧容器**，右侧容器用小 tab 切换；**左侧容器固定**并优化。迁移期间保留原 tab，完成后再一并移除。
- 左侧第一步（已本地实现，未发布）：用「历史价格」替换「官网价格趋势」——起始船／目标船各一张独立列表，按年月日排列，每行只有常规价格与 WB 价格（金色），无抬头、无表头（表头仅屏幕阅读器可见）、不加任何符号；价格首次变化的行只用颜色（橙＝涨价、绿＝降价），标题行只有一行：「历史价格 + 起始船名」在左表上方、目标船名在右表上方、色块图例（常规价／WB 价／涨价，「降价」项按反馈移除，降价行仍为绿色）靠右；船名去掉厂商（接口新增 `manufacturer_zh` 供前端裁掉「盾博尔」这类前缀）；窄屏堆叠时第二张表自带标题；浅色主题下金色单独指定（全局 `--gold` 在浅色下是深蓝）；两列各自内滚（限高 320px；`overscroll-behavior:contain` 只在真实超限时由 JS 加 `is-overflowed` 才生效，短列表悬停仍滚页面；不显示滚动条（`scrollbar-width:none` + `::-webkit-scrollbar{display:none}`，2026-12-07 按用户反馈取消常显 8px 滚动条；滚轮／触控板／键盘仍可内滚，列表 `tabindex=0`）；未滚到底时底部渐隐提示；`ResizeObserver` 跟随）；窄屏两列上下堆叠。
- 数据来源（2026-12-07 补齐）：`GET /api/ccu/ship-price-history?ids=` 在服务端合并 6 类来源并标出来源优先级 current > catalog > observed > sku > record > concept。其中 CCU Game 升级 SKU 转储（`details.raw.skus`，每次上架产生新 `cig_id`，故天然是一份逐次记录）提供 122 艘船 2024-01 起的 Standard／Warbond 价格；RSI 精确报价快照提供 2026-11-17、2026-11-21 两个全量日期；首发价提供 2017–2021 的锚点。上游数据集快照为 2026-10-23，尚未做定期归档，后续每次 `ships-sync` 只保留最新 `skus` 的话，新上架记录仍会累积（新 `cig_id`），但同 `cig_id` 的改价会覆盖。
- 右侧容器的小 tab 分组已于 2026-12-08 本地实现（§6.10；分组为 价格参考 / 规划 / 我的机库 / 商品快照 / 反馈，顶部页签暂留）。后续待做：船对单一 store、tab 与船对进 URL、移除顶部页签、旧版规划器与 official-price-trend 清理。

### 6.8 前端交互重构清单（不动后端）
- **A 信息架构**：4 tab（规划器 / 价格与记录 / 我的机库 / 商品快照），默认规划器；玩家记录并入价格页为内联表单；tab 与船对进 URL。
- **B 船对单一 store + 共享选择器**：「用这组型号 / 规划 → / 用作起始船」只改 store，并显式导航 + 可见反馈（高亮起点卡 / toast）。
- **C 自定义升级合一**：一种实体一张表单，销售字段作为可选「我看到的报价」。
- **D 规划器**：结果自动滚动 + 吸顶摘要；库存清单（每件标注「可用 / 不可用原因」）；策略条改为「方案切换」并提示「与 XX 相同」；画布去嵌套滚动；节点加「现在可购？/ 最近实查」徽标；修排除项排版。
- **E 报价查询**：紧凑表格、失效方向标记、按起点/目标聚合、重复状态合并为表头说明。
- **F 机库**：空态 CTA、按条件显示筛选/导出、扩展状态分级、导入向导（模板 + 字段说明折叠）。
- **G 反馈表单**：价格页内联，带船对选择器。
- **H 清理**：删除旧版规划器 DOM、事件、死控件（纯前端）。

## 附录 A · localStorage / sessionStorage 键
`dsa-quotes` · `dsa-fleet-user-wb-v1` · `dsa-fleet-excluded-upgrades` · `dsa-inventory` · `dsa-fleet` · `dsa-buybacks` · `dsa-buyback-fleet` · `dsa-buyback-other` · `dsa-hangar-other` · `dsa-inventory-before-sync` · `dsa-rsi-connection` · `dsa-appearance`；session：`dsa-inventory-active` · `dsa-ccu-workbench`（右栏当前小 tab）

## 附录 B · 接口一览
`GET /api/ccu/catalog?scope=ships|offers|full` · `GET /api/ccu/prices?from&to` · `GET /api/ccu/upgrade-observations` · `GET /api/ccu/fleet-evidence[?summary=1]` · `POST /api/ccu/fleet-plan` · `POST /api/ccu/fleet-export`（仅测试） · `POST /api/ccu/plan`（死） · `GET|POST /api/ccu/feedback[/:id/:action]` · `GET /api/ccu/secondary-market` · `GET /api/ccu/wb-refresh` · `GET /api/config` · `GET /rsi-bridge.zip` · `GET /ccu-engine/*`（正式站 Worker） · `GET /official-price-history.json`

## 附录 C · 相关文档
`docs/CCU-ROUTE-GAPS.md`（路线缺口核查流程）· `docs/UPDATE-CASES.md` PRICE-01~06 / CCU-01~04 / FB-01 / RSI-01 / UI-07~21 · `docs/RELEASE-20261118-PLANNER.md` · `MAINTENANCE.md` 2026-11-02～11-18 的规划器演进条目


### 6.9 左栏价格草稿：由用户决定“实际花了多少”（2026-12-07，已本地实现，未发布）
- 取代了「旧 CCU 实际成本」输入块与「节省」回显。价格直接标在每艘船型号下面并由用户控制，因为上游数据覆盖不到所有船／所有年份。
- 每艘船一个价格草稿 `{kind: regular|warbond, origin: current|history|manual, price?, date?}`，三个入口：
  1. **切换按钮（每艘船只有一个）**：图标显示当前所用 `⇄原价`／`⇄WB`，点一下切到另一种；WB = 最近一次有记录的 WB 价格（不显示日期），没有 WB 记录的船按钮禁用并用 title 说明原因。
  2. **历史价格列表点选**：点任一日期的常规／WB 价格即覆盖该船价格（列表内高亮当前所用；刷新后把选中的旧价格滚到可见处，页面不动）。要让两艘船用同一天的价格，在两张列表里各点一次（2026-12-08 按反馈移除原先折叠的「历史同日差额 · 一次套用到两艘船」整块：说明、小字、套用按钮与对应样式一并删除；接口的 historical 字段保持不变，只是前端不再读取）。
  3. **改价**：与切换按钮同一行；点一下价格文字原位变成输入框（同宽同高，不新增一行），回车／失焦保留，Esc 还原；原值未改动直接回车不算修改（保留原来源与颜色）；空值、负数、超过 100000 拒绝并在输入框标红。输入框沿用该价格的文字色。
- 价格下面不写任何文字（官网现价、WB、历史套用、手动都一样）：当前用哪个价格由切换按钮和历史列表里的高亮行表达。唯一例外是选了 WB 却没有记录可显示时的一行状态（「暂无 WB 价格记录」）。手动填写的价格只用紫色标出（深色 `#c9b8ff`／浅色 `#6b4fd0`，优先于 WB 金色）；存成报价时备注里写明「（手动）」。不设每艘船的「恢复」按钮：点切换按钮即用当前原价／最近 WB 重新覆盖手动价（旧整页差额卡上的「恢复官网原价」一次还原两艘船；新布局的选券卡自 2026-12-08 起不再放这个按钮）。
- 差额卡：默认显示「官网目录标准差额」；改价后显示「按所选价格的升级差额」及「比官网标准差额高／低 $X」。`#market-quote-save`「保存到我的报价 · CCU|WB $X」把当前两艘船所选价格存成「我的 WB / CCU 报价」的一条（`dsa-ccu-save-quote` 事件 → `app.js` 写 `dsa-quotes`，上限 100 条；起始船为 WB 则存 WB 类型；WB 报价高于该方向标准差额时禁用并在 title 说明）。这是「我的报价」表单与左栏的合并入口。
- 存储：`localStorage` 键 `dsa-ccu-price-draft-v1`（只存非默认项），变更广播 `dsa-ccu-price-draft`；「用这组型号规划」只在草稿非默认时把起始价作为 `unitCost`（`manualCost:true`）交给两个规划器，默认仍走库存自动成本。
- 验收：`shots/verify-price-draft.mjs` 57 项无头 Chrome 检查（切换、历史套用、原位改价、两列各点选同一天价格、左栏无「历史同日差额」块、保存报价并在「我的 WB / CCU 报价」列出、刷新恢复、两个规划器起始成本、无滚动条内滚、无 WB 船、浅深主题、船图头部横幅、控制台无错误）；单元测试 `ccu-price-draft.test.mjs` 8 项、`ship-price-history.test.mjs` 9 项。
- 修复记录：本轮发现 `public/ccu-market.css` 首行曾被截断写回（读取时单行超过 2000 字符被截断），丢失 65 条右栏规则（筛选、趋势、诱饵字段、记录表），已从 git HEAD 复原尾部并复核，未提交未发布。教训：读长行文件先核对是否被截断再写回。
- 后续：与右侧用户个人容器（我的机库／库）联动，把选定的价格／船对移动到自己的库；右侧小 tab 与旧 tab 移除见 6.7。
### 6.10 右侧容器：其余页签的功能并入右栏（2026-12-08，已本地实现，未发布）

**目标**（用户 2026-12-07 信息架构指示，见 §6.7）：顶部页签最终移除，除左栏价格卡以外的内容全部分拆／合并进右栏，用小 tab 切换。本轮是第一步：顶部 5 个页签一行代码逻辑不改，右栏新增小 tab 容器，把其余页签的功能并进来。

**按功能盘点要被合并的页面（前端控件 → 连接的后端与本机状态）**

| 小 tab | 来源页签 | 前端控件 | 连接的后端与本机状态 |
| --- | --- | --- | --- |
| 价格参考 `community` | 「官网标价与参考记录」右栏原有卡片 | 币种／版别／记录类型／销售周期／属性／时间 6 个筛选，`#market-trends` 分组图，`#market-collected` CNY 采集，`#market-refresh` | `GET /api/ccu/feedback`（分组统计）、`GET /api/ccu/secondary-market`；筛选条件存本机 |
| 规划 `planner` | 「升级规划器」 | 起点船行 `#fleet-starts`、目标行 `#fleet-targets`、规划方式 4 种（`#fleet-mode-*`）、刷新已同步资产、历年 WBCCU 日期窗、历史升级报价、排除项、自定义 WB 表单、`#fleet-calculate`、`#fleet-export-json`、结果画布 `#fleet-results`、证据明细 | 正式站 `/ccu-engine/*`（Web Worker），本地 `POST /api/ccu/fleet-plan`；`GET /api/ccu/fleet-evidence`；`dsa-fleet`、`dsa-fleet-user-wb-v1`、`dsa-fleet-excluded-upgrades`、`dsa-inventory` |
| 我的机库 `hangar` | 「我的 WB / CCU 报价」 | 标题「我的机库」：识别并同步、导出库存快照；RSI 同步条（下载扩展、安装说明、状态）；搜索 / 分类 / 属性 / 排序；我的飞船机库（成本、数量、节省、目录原价、保险、升级包数、用作起始船）；机库升级包（起点 → 目标、属性、成本、数量、节省；用不用由链条决定，没有勾选框）；回购记录、其它资产、待核对、CSV / JSON 导入各折成一条；「我的飞船机库」「机库升级包」「我的报价」三个块标题右侧各有一个带加号的按钮，点开在本块内展开表单；我的报价列表与清空 | | `/rsi-bridge.zip`（浏览器扩展，资产只留在当前浏览器）；`dsa-rsi-connection`、`dsa-inventory`、`dsa-buyback-*`、`dsa-hangar-other`；`dsa-quotes`（我的报价，规划器当 `user-quote-*` 用） |
| 商品快照 `snapshot` | 「CCU 报价查询」 | 起始／目标／搜索／属性／周期／状态 6 个筛选，`renderSalesTable` 分页表格（每页 20 行），每行「规划 →」「官网标价与参考记录 ↗」 | `GET /api/ccu/catalog?scope=offers`（第一次打开时才请求；2026-12-08 本地 5,327 条第三方快照，全部未核实）；我的报价一并列入 |
| 反馈 `feedback` | 「玩家价格记录」 | `#market-report` 表单（属性／周期／版别／单价／币种／类型／渠道／报价日期／涂装说明／诱饵字段）、`#market-report-list` 记录表（撤回、反馈有误） | `POST /api/ccu/feedback`、`POST /api/ccu/feedback/:id/:action`、`GET /api/ccu/feedback`；同浏览器同条件只计一条样本 |

盘点得到的三个事实决定了分组方式：① 五个页面里有三个其实是「同一件事的不同宽度」——「玩家价格记录」= 官网页 + 顶部一张表单，「CCU 报价查询」与「升级规划器」靠「规划 →」连成一条链；② 用户在左栏选好的船对与价格是规划、报价、反馈共同的输入，跳去别的页签会把它打断；③ 右栏原来只有一张卡片，1280 视口下宽 694px，放不下按整页设计的多列布局。因此按「用户要完成的事」分成 5 个小 tab，而不是照搬 5 个页签：价格参考（默认，改动最小）、规划、我的机库、商品快照、反馈。

**实现要点（`public/ccu-workbench.js`）**
- 同一份 DOM 停靠／归还，不复制：每个工具只有一份节点，右栏只把它从旧页签移到对应的 `.ccu-workbench-pane`（加 `.is-docked`，记下原父节点与后一个兄弟）；点顶部旧页签时在捕获阶段先归还原位，再由旧逻辑切换页签。输入、监听、计算结果、展开状态都跟着保留；两边同一时间只显示一处，移动过程不可见。规划器是动态 import 的，未挂载时面板显示「正在载入…」，`#planner` 子节点变化后自动停靠。
- 右栏是一张卡，tab 行是卡头（2026-12-08 按反馈二次调整）：根节点带 `panel` 类，沿用全站卡片外观；tab 行在卡片内侧顶部，下划线就是内容区的顶边，中间不留空。长内容滚动时 tab 行吸在页头下沿（脚本量出页头高度写入 `--ccu-sticky-top`；零高度哨兵 + `IntersectionObserver` 判断是否已吸住，吸住后才加磨砂底，静止时透明，与卡片渐变无缝）。停靠工具的外框卡——参考卡、报价面板、RSI 同步、库存、我的报价、规划器的起点／目标／规划方式／证据、反馈表单、最近记录——去掉边框、底色、圆角，成为同一张卡里的分段，段间 22px 留白加一条细线；更深一层的卡（统计块、WBCCU 日期窗、结果卡）不变。价格参考卡原来的标题「玩家价格参考」与 tab 重名，已去掉，只留「玩家反馈 · 未独立核实」徽标。
- 类名一律带 `ccu-workbench-` 前缀：站内已有一个 `.workbench-tabs` 组件（工业工作台页，自带吸顶、内边距和底色）。首版用了同名类，小 tab 因此继承了那套样式，看起来像浮在卡片外的一条（UI-09）。
- 右栏变窄后的排版不另写一套样式：运行时把每个样式表里的 `max-width` 媒体规则原位镜像成 `@container ccu-workbench (max-width: …)`，选择器用 `:where(.is-docked) :is(…)` 包住（零特异性，层叠顺序不变），只作用于停靠的节点。停靠的工具按右栏宽度折叠，效果与手机上一致；左栏卡片与旧页签不受影响（全站共镜像 145 条）。`min-width`、高度、指针等描述设备的规则不镜像。
- 记住小 tab：`sessionStorage` 键 `dsa-ccu-workbench`（刷新不跳回默认，关标签页即忘；默认是第一项「链条规划」`DEFAULT_PANE`，2026-12-08 由「价格记录」改为链条规划，并把「我的机库」提到第二位）；方向键／Home／End 切换，`role=tablist / tab / tabpanel`；中英文各自渲染并加 `data-no-translate`。
- 旧「玩家价格记录」整页模式保持原样：表单在两栏之上、记录在页底，此时右栏显示价格参考。
- 商品快照在右栏 ≤900px 时收起「上次销售时间」「个人库存／官方销售状态」两列（每行重复同一句）、船图与「官网标价与参考记录 ↗」按钮（左卡就在旁边），保留「来源与核对」；操作列 sticky，表格横向滚动时「规划 →」仍在视野内。整页表格不变。

**交互改动**

| 入口 | 原来 | 现在 |
| --- | --- | --- |
| 左栏「用这组型号规划 →」 | 切到顶部「升级规划器」整页 | 留在官网页，右栏切到「规划」并滚到容器顶部；要看整页仍可点顶部页签 |
| 报价表「规划 →」 | 切到「升级规划器」整页 | 在官网页：右栏切到「规划」；在旧页签：照旧切整页（`openPane`） |
| 库存「用作起始船」 | 切到「升级规划器」整页 | 同上；在右栏「我的机库」里点，直接切到右栏「规划」，起点船可见（原来点了没有可见反馈） |
| 报价表「官网标价与参考记录 ↗」 | 左卡换船对 | 左卡换船对，同时右栏回到「价格参考」 |
| 玩家参考空状态「保存记录」 | 切到「玩家价格记录」整页 | 右栏切到「反馈」，表单滚到可见处 |
| 「保存到我的报价」 | 只有一行提示 | 旧整页差额卡：提示后多一个「查看我的报价 →」，切到右栏「我的机库」。新布局的选券卡没有这个按钮（2026-12-08 起主按钮在「我的机库」下是「加入机库」，直接写入库存） |
| 顶部 5 个页签 | — | 行为、顺序、内容不变；被右栏借走的工具在点击时归还原位 |
| 报价表载入 | 第一次打开「CCU 报价查询」时请求 | 第一次打开右栏「商品快照」或旧页签时请求（`window` 事件 `dsa-ccu-load-quotes`） |

- 顺带修复 `ccu-market.js` 一处既有缺陷：`section` 上的 change 委托用 `el.id==='from'` 分支，对 `#market-from` 永远不成立，左栏换**起始**船时写进的是目标船（请求变成 `?from=原起点&to=新起点`，左卡停在「请选择原价递增的有效升级型号」），报价表「官网标价与参考记录 ↗」也因此失效。现按 `market-from`／`market-to` 分支。回归案例 CCU-03。
- 验收：`shots/verify-workbench.mjs` 55 项无头 Chrome 检查（结构、卡片头部几何：tab 行在卡内顶部且与左卡齐平、未继承站内工作台样式、下划线紧贴内容区、各面板外框卡已拍平、滚动吸顶与回到顶部、深色主题；左栏→规划、归还后输入保留、保存报价→我的机库、商品快照、反馈与旧整页模式、键盘、刷新恢复、`?view=planner`、1440／1024／768／390 × 5 个面板无横向溢出、英文界面、控制台无错误）；`shots/verify-price-draft.mjs` 57 项复跑（第 7 节改为「留在官网页、右侧停靠」）；单元测试 `ccu-workbench.test.mjs` 7 项，相关 9 个测试文件 91/91。
- 后续：与 §6.7／§6.8 一致——船对单一 store、tab 与船对进 URL、移除顶部页签、删除旧版规划器与 `official-price-trend.js`；左栏价格草稿与「我的机库」联动。

### 6.11 双栏选券与手动升级链（2026-12-08，本地验收稿）

桌面左栏固定在站点导航下，右侧工具独立切换。手机上下排列，可用「查看工具」和「选券」往返。

```text
顶部旧页签（供迁移核对）
┌──────────────────────┬────────────────────────────────┐
│ 起始船    ＋   目标船 │ 链条规划* | 我的机库 | 价格记录 | 商品快照 │
│ 原价 / WB，历史取值   │ 默认链条、机库、记录列表、商品快照 │
│ 船价差额 · 加入链条   ├────────────────────────────────┤
│ 券种与花费           │ 目标船名 ▾ · 已付 / 待投入 / 节省 / 原价               │
│ 待加入的路线 · 取消   │ 起始船 → 船 B〔图内循环键〕→ 船 C                  │
│ 历史价格 | 库存速览   │                 ↓                     │
│ 船名   原价    WB 价  │         船 E ← 船 D                   │
│ 日期   价格    价格   │             ↓                         │
│                      │        目标船（居中）                   │
└──────────────────────┴────────────────────────────────┘
```

**船价与券价。** 左栏的原价与 WB 价是船体估值。选择船对后，「花费」按 **目标船所选价格 − 起始船现价（目录原价）** 计算：目标端选原价推算为普通 CCU，选 WB 价（现行或历史）推算为 WB。起始船自己的 WB 价 / 历史价 / 手改价是它上一段的折扣价，不进入这一段的花费，也不影响券的价格来源；卡片对此不加注明（用户 2026-12-08 定的规则，此前是两艘船所选价格相减）。起始船的价格选择仍用于两处：历史表的高亮，以及链条里未持有起始船体的预计成本。选用库存、玩家记录或商品快照后，卡片采用该记录的单张券价和券种。再次调整任一船价会重新计算。

提交记录时，系统把目录价、点选的历史价和手动输入的价格分别记为现行、历史和自定义。最近一次 WB 船价按历史处理，除非同方向 24 小时内有可购且同价的实查券。旧记录缺少价格来源时继续保留其原始数据。附带涂装和自定义说明独立于价格来源，在记录表单里填写；选券卡自 2026-12-08 起不再放这三项输入，券带来的已持有、涂装和说明随记录带入。已知的上架 ID 随记录传递，用于去重和统计，玩家无需填写。旧记录沿用既有 SQLite 版别键。

**选券卡与滚动。** 大号差额和绿色主按钮并排，主按钮跟着右栏当前工具变化：链条规划「加入链条」、我的机库「加入机库」、价格记录「进入记录」（打开带入当前券价的记录表单）、商品快照「商品查询」（把报价表筛到这组船对）。卡内左侧只显示券种 CCU 或 WB，字号为 20～24px。数字左边只有一个词「花费」（英文 Cost，11px），数字放大到 31～40px；数字下方原先写券价来源和船价差额的小字已删除（2026-12-10，见 UI-22）。并排放不下时（手机），绿色按钮自己换到下一行靠右，「查看工具 ↓」横向撑满卡片（触屏 44px 高）。卡里不再有已持有 / 附带涂装 / 自定义内容、第二按钮和「恢复官网原价」：点任一船的 原价 / WB 切换就回到目录价，同时放下选中的券。操作结果（已加入机库。/ 已带入这张库存券。/ 校验错误）不写进卡片，而是用 `ccu-workbench.js` 的 `notify()` 弹在页面顶部居中的悬浮提示 `#dsa-notice`（吸顶页头下方，2.6 秒后淡出，错误 4.2 秒），卡片高度不变、页面不抖。原价 / WB 按钮与铅笔在同一行时贴齐选择框右端，两者一起换行时贴齐左端。默认不换行：船对网格是容器查询（`container: ccu-pair`），价格字号、切换按钮的字号与内边距、行内间距按列宽分三档收紧，七位价格（如 $120.00）在 1001px 以上的双栏窗口和 600px 以上的通栏都保持同一行；金额与切换按钮各有两艘船共用的最小宽度，再由 `syncPriceRows()` 在每次重绘、容器变宽变窄和字体就绪后统一判定——只有手机窄列（船对网格不足 336px）、四位数价格或约 1050px 以下的英文界面才换行，并且两艘船一起换、贴齐左端。铅笔图标 18px（触屏 20px），按钮本身仍是 32px / 40px。桌面左栏在高度不足时滚动，两张载具图片固定在栏顶，内部历史表格和库存速览沿用各自的滚动高度。手机按文档顺序浏览。历史图例与历史价格同排，切到库存速览会收起图例。

**船图上的前后选券。** 起始图左下角的箭头查看以这艘船为目标的上一段，目标图右下角的箭头查看从这艘船出发的下一段。已有的券保留当前链上选用的版本和单价。遇到路线中的缺口会带出两端型号，到了链首或链尾则打开另一端的选船框。箭头只切换左栏船对，按「加入链条」才写入规划。空着的一端在刷新后仍可继续选。

**左栏草稿与确认。** 左右两栏的「＋」都先把中间船带入左栏。以泰坦 → 木筏为例，选新星后，左栏显示泰坦 → 新星及待加入的完整路径。玩家可以改第一段的券价，点「加入链条」才一次写入两段并接回木筏。确认后原直达关系退出规划，机库中相同船对的真实券继续保存在机库。右栏更改起点、终点或选择「接回已有船」时，需要新增的券同样进入左栏草稿。取消恢复先前的船对，同一页刷新可继续草稿，切换链条或另选船对会放下草稿。

两栏选船菜单按目录原价从低到高排列。起始船菜单从低于目标船的最近价位打开，目标船菜单从高于起始船的最近价位打开。「＋」只列相邻两端之间可插入的型号。点选或按 Enter 带回左栏，Esc 关闭菜单。已有同向券时沿用选定版本，其次取已持有版本。新段有合适的最近 WB 报价时优先带入该报价，普通 CCU 采用目录差额。

**主线、锚点和升级券（UI-19 / UI-20）。** 左栏确认的是两个型号之间的先后关系。右栏把能顺序衔接的型号放进同一条主线。木筏 → 铁甲起初只有一段，插入水龟后成为木筏 → 水龟 → 铁甲。再次确认木筏 → 铁甲，会沿用已经细化的路线。系统只为实际相邻的两艘船匹配库存或估价。

再确认木筏 → 医疗水龟，两种水龟就占据同一位置。木筏和铁甲共用，只有水龟的船图右下角出现循环键。继续确认位于水龟与铁甲价位之间的型号时，两款水龟都接到这个新锚点。先细化后分叉，或先分叉再细化，均可接回同一终点。按 Tab 可聚焦切换键，按 Enter 或空格切换，点图片其余部分打开本段的船图菜单。

同一位置的已选型号共用前后相邻的路线位置。以实际存档为例，木筏之后可以选普通或医疗水龟。向任一款确认莱伦后，两条走法都依次经过莱伦、铁甲突袭。旧存档里若一款水龟直达铁甲突袭、另一款经过莱伦，刷新后会沿较细的后段接回。链上只选过一款水龟时，目录里的其他同价船不会自动出现。若一张持有的历史券直接从一个型号升级到另一个现价相同的型号，画布保留相邻的两艘船。

型号之间的实付和报价各归其船对。本地目录中两款水龟均为 $220，莱伦为 $400。若普通水龟 → 莱伦有 $5 的库存券，普通路线在这一段计入已付 $5。医疗水龟 → 莱伦缺券且没有另选报价时，这一段计入待投入 $180。莱伦之后的路线和费用仍可共用。以水龟为起算船时切换型号，起算位置也随所选水龟保留。

下图的船体与券价来自本地验收录入。木筏实付 $150，两款水龟的目录价均为 $220，铁甲目录价为 $600。

```mermaid
flowchart LR
    R[木筏] -->|已持有 $7.25 WB| T[水龟]
    R -->|已持有 $15 WB| M[医疗水龟]
    T -->|已持有 $5 WB| I[铁甲]
    M -. 待投入 $380 CCU .-> I
```

普通水龟路线已付 $162.25，待投入 $0，节省 $437.75。医疗水龟路线已付 $165，待投入 $380，预计节省 $55。再往机库录入一张医疗水龟 → 铁甲的 $12.50 WB，医疗路线立即变为已付 $177.50、待投入 $0、节省 $422.50。反复切换、刷新或查看其他链条都保留机库数量。

- 同价的候选型号共用一个位置，前后两段各按所选型号匹配。能排在已有型号之间的锚点，细化相邻的一段。独立起点和实际存在不同走向的分支沿已确认的关系连接。在船图菜单里可以选择可接回的型号。某段因调价只可能使用历史券时保留终点，费用待核。
- 在链尾往后续接会延伸终点。末段已有多个终点选项时，可在图上轮换。给其中一个终点再往后接，各选项都能接入新增后段。旧版存档若能从其他分支唯一确定被截掉的终点，打开时会恢复后段。存在多个可能终点时保留原选择。
- 库存按起始和目标的精确型号、升级方向与可用数量匹配。一段需要一张。回购、已使用或已保留的数量不能供这条链使用。选过的库存记录、上架版本或涂装优先，其余同方向库存优先采用已知的较低成本。已购券沿用实付，包括 $0 及调价后的反向券。实付未知时照样显示持有，相关金额留待核对。
- 缺券时按该段引用的报价或目录差额计入待投入。同一段有多个已保存的报价时，点到达船的船图，在「待购参考价」中切换。
- 「备选升级券」只出现在本段船图菜单中，来源是机库里起始型号、目标型号和方向都匹配的可用券。一种可用券直接用于本段，有第二种可用选择时才出现选择器，按实际单价和可用数量列出。选用某张券会重算金额并记住所选项。左栏正在查看同一船对时，花费也会同步。数量耗尽或进入回购后，系统重新匹配其余库存。

**玩家价格路径。** 船对决定右侧展示哪些玩家样本，左侧历史表继续提供船体估值。玩家可以沿三条路径操作。

- 记录自己的价格。点选券卡的「进入记录」或右栏的「记录我的价格」，表单带入船对、USD 券价及赠品。可改实付金额、币种、记录类型和日期。确认提交后，列表定位本人记录。当天同条件再次提交会更新原记录。
- 使用玩家报价。点 USD 记录的「加入链条」，确认这段路线并保存报价版本。有对应库存时，箭头显示实际使用的券及实付价。缺券时，记录金额进入待投入。同方向的其他报价可在该段的船图菜单里查看。
- 比较人民币报价。按 CNY、标价或实际花费筛选，展开「价格走势与采集参考」查看同条件样本的日中位数。换币种录入时填写原币金额。人民币参考保留原币种。

**旧「CCU 报价查询」的用途。** 右栏「商品快照」沿用该页的 `catalog?scope=offers` 按需查询，提供第三方留存的升级商品报价及本机私人报价。选中结果可带到左栏和规划器，当前购买资格另行核对。

**手动链与费用。** 计算范围从选定起算船到当前路线的终点。尚未连入的片段在画布上标「未接入」，单独展示。起算船优先采用指定船体的已付成本，其次取可用机库船体的实付。同型号有多笔不同成本时，可从「库存速览」选中具体船体再按「加入链条」。起算船待购时使用选定的船价或目录价。机库中实际匹配的券画实线，缺券画虚线，只有未持有项有彩色边框。点船图可更改起算点、比较附近船型、向前或向后加船、删除船或断开到达该船的一段。操作卡片在船图旁打开，点空白或按 Esc 收起。

实际已付为已持有的起算船与库存券的实付合计，待投入为其余步骤的报价合计，均按含信用点的美元等值计算。节省等于目标船原价减去已付与待投入，超支另标。有必要成本未知或待购报价因调价失效时，相应合计和节省留待核对。

每条箭头标注这一步的券价和券种。船图下显示从所选起始船累加到该船的折后成本和该船的目录原价；折后成本与原价相同（这一段没有用到折扣）或算不出来时，折后成本的数字和文字都不出现，只留原价（2026-12-09，UI-18，原先算不出来时显示「—」）。含待购成本的节点标作「预计折后」。船卡外框只标出未持有项，起始节点对应船体，其后节点对应这一段的券。

**顶行：起始船 → 终点船（2026-12-09，UI-15、UI-17）。** 链条规划最上面一行是「起始船」「终点船」两个搜索选框（复用左栏选券卡的 `ccu-search.js` 组件，中文 / English 都能搜），行尾是链条切换（「N 条链」，没有线框，与两个选框同一水平线；点开后在它下方挂出一块浮层，列出各链的名字与路线、当前那条带勾，最下面是「＋ 新建链条」；点浮层外面或按 Esc 收起，不推开下面的内容）。选框最宽 246px（这里的价格写成 $120.00，盾博尔 新星 / Nova · $120.00 连清除叉号一起放得下，更长的名称在框内滚动）。面板 530～659px 时两个选框并排、不显示箭头，链条切换挪到上一行（船名小标题那行）的行尾；不足 530px 时（双栏布局下窗口只有 900～1040px 时右栏只有 410～480px，以及手机）两个选框各占一行，链条切换在第一行小标题的行尾。无论多窄，链条切换都不单独占一行。两个选框显示当前链条（新路线还在定价的那一两秒里显示刚选的船对）：起始船是它起算的那艘，终点船是链尾。

**选框怎么改链条（UI-17、UI-19，规则在 `ccu-chain.js` 的 `planEnds`）。** 路线是从起算船到当前终点所经过的型号，包含尚需补券的步骤，两个选框始终显示它的第一艘和最后一艘船，链条怎么变都同步（UI-19）。链里只有一艘起始船、还没有券时，选起始船就是换起点。其余情况：清空终点，移除通往终点船的那段路线，链条退回上一艘船；清空起点，移除从起始船出发的那一段，起点改为下一艘船（链条只有一段时终点船独自留下，见下）；起点选得更高（目录价），移除出发船原价不高于新起点的所有前段；终点选得更低，移除到达船原价不低于新终点的所有后段；同价位的不同船算作之前或之后，因为差价为 0 的升级买不了；起点选得更低或终点选得更高，不移除。确认后移除对应的型号关系，机库仍可查看原有升级券。预览会根据保留的锚点重新计算后续路线，包括尚缺升级券的步骤。只要会移除段，就先在选框下方挂一张确认卡片，共三行：标题与「会移除 N 段」同一行，要移除的每段一行（两艘船不折行，券种、价格、是否已持有、实际库存备选数靠右，放不下时落到船名下面），「之后：A → B」与「取消」「确认移除」同一行；没有 ×，取消就是出口。点取消或 Esc 回到原样；其余情况不弹窗。**只有终点、没有起点（UI-18）。** 链条只有起始船和终点船两艘时清空起始船，终点船留在终点选框里等新的起始船（不再跳到起始船的位置），确认卡片写「之后：待选起始 → X」，链条列表里这条链写「待选起始 · 终点船 X」，画布上出现这艘终点船的船卡（标「目标船」；四格按它算，待投入就是它的原价）。点这张船卡挂出的小卡片只有「选起始船」「清空终点」两个操作。没有起始船时也能单独选或改终点船（提示「已选终点 X，再选起始船。」）；再选起始船会把这一段带入左栏，点「加入链条」后接上。等起始船期间，起始船候选只列目录价低于终点船的船，与终点候选只列高于起始船的船对称。缺的那一段（新起点到链头、链尾到新终点）交给左栏选券卡定价：卡片换成这组船对，默认带入最近 WB 船价推算的段，玩家按「加入链条」时接入（后台保留历史日期），现价 CCU 段（目标船现价 − 起始船现价）存入本段的待购参考价，点船图切换；复仇者泰坦 → 木筏为 $115 WB 与 $130 CCU。新选目标时按目录价筛选高于起始船的型号。已经规划的历史路线始终在两端选框显示实际的起止型号，包括现价已持平或倒挂的船对。

**状态与原入口。** 行尾的链条切换可展开选择或新建链条，每条先显示终点，再列出从起算点到终点的路线（顶行见上段）。本机 `dsa-ccu-chains-v2` 保存各链的起止型号、型号关系、参考报价、起算成本，以及每段选用的库存记录。首次读到旧 `dsa-ccu-chain-v1` 时将它作为第一条链，恢复可确定的型号关系，保留历史报价和成本。持有状态从机库重新读取。当次选券存于会话的 `dsa-ccu-selected-coupon-v2`，首次读取时兼容旧版选券草稿，`pane` URL 参数可直达右侧工具。库存速览读取与机库相同的已匹配、可用资产；回购、停用、已应用和保留的数量不作为可用券。读取及加入链条不会扣库存。旧的整页舰队联合规划器、导出、同步、快照和玩家记录入口仍可独立打开。移除顶部旧页签及清理相关死代码留待迁移确认。

**验收修正（2026-12-08 接手复核「左侧选券 → 记录此价格 → 提交玩家记录 → 列表中找到 → 加入链条」，桌面与手机各走一遍）。**

- 记录类型随券带出。从玩家记录带来的券再点「记录此价格」，记录类型沿用该记录（实际花费）；此前固定回到「所见标价」，而服务端按「同日同条件」判重时把记录类型算在条件里，重提会变成第二条（CCU-04）。
- 上下排列时的滚动落点。手机上表单远在左栏之下：「记录此价格」现在把表单滚到 tab 行下方（原来贴在屏幕底边，软键盘会盖住）；「加入链条」把工具本身滚到 tab 行下方（原来只落到卡片头部，链条图和箭头在首屏之外）；右栏卡片的 `scroll-margin` 扣除站内 800px 以下的 `html{scroll-padding-top:135px}`，「查看工具 ↓」不再多留约 108px 空白（UI-10）。并排布局的落点不变。
- 701～900px 的船图。高度封顶后两张图各自缩到 258px，在网格列里留下空白；现在撑满所在列并由 `object-fit` 裁切，列宽不足 258px 的手机保持不裁切的原比例（UI-11）。
- 左栏「历史价格」两张船价表的表头单元格（船名 / 原价 / WB 价）与表体单元格（日期、价格、空值横线、可点的历史价）一律居中，「暂无记录」提示同样居中（用户 2026-12-08 要求）。
- 右栏页签顺序改为「链条规划 / 我的机库 / 价格记录 / 商品快照」，链条规划是默认项（`DEFAULT_PANE`；URL `pane` 参数和会话里记住的选择仍优先，方向键顺序随页签）。带 `pane=community` 的链接、报价表里的「官网价格」跳转和「记录此价格」仍落到价格记录；停在链条规划时左栏不显示「记录此价格 →」，这是当时的规则，同日稍后被下一条取代（用户 2026-12-08 要求）。
- 价格行默认不换行（UI-12）。原因是三件控件按内容宽度决定是否折行，目标船的价格文字比起始船宽 1px，窗口宽度正好卡在临界值时只有目标船折行。现在按列宽分档收紧尺寸，两艘船共用最小宽度并统一判定；铅笔图标放大到 18px，按钮大小不变（用户 2026-12-08 要求）。
- 选券卡跟着右栏工具变化（UI-13）。绿色按钮的文案和动作随当前工具：加入链条 / 加入机库 / 进入记录 / 商品查询；移除卡里的已持有、附带涂装、自定义内容、第二按钮（记录此价格 / 保存到我的报价 / 筛选此船对）和「恢复官网原价」（任一船的 原价 / WB 切换即可回到目录价并放下选中的券）。「加入机库」通过 `dsa-inventory-add-upgrade` 事件走机库自己的导入校验，库存列表、链条和库存速览同时看到这张已持有的券。手机上的「查看工具 ↓」由文字链接改为常规按钮（38px 高）。旧整页布局里的 `#market-quote-save`、`#market-draft-reset` 保持原样，等迁移确认时一并处理（用户 2026-12-08 要求）。
- 选券卡二次调整（UI-14，用户 2026-12-08 要求）。「官网原价差额 / 所选价格差额 / 玩家券价…」这类标题不再占数字上方一行：数字左边只留「花费」（Cost），数字放大；券种与小字并排并与「花费」基线对齐，券种字号 18 → 20～24px，小字不变；价格来源挪到数字下方的小字。卡片里的状态文字（点「加入机库」后出现「已加入机库。」）会把卡片撑高一行、带动后面的内容抖动，改为顶部居中的悬浮提示（`notify()`，自动消失）；「查看工具 ↓」横向撑满卡片。顺带修了一处手机上的既有问题：右栏「我的机库」的库存表外层 `#inventory-list .inventory-scroll` 被紧凑规则设成 `overflow:visible`，一旦库里有券，456px 宽的表会把整页撑宽（Chrome 手机仿真下布局视口从 390 变 490）；现在在右栏容器内让它在自己的外层里横向滚动（`ccu-market.css`）。旧整页「我的 WB / CCU 报价」页签里的同一处没有动。
- 花费改为「目标船所选价格 − 起始船现价」（PRICE-06，用户 2026-12-08 要求）。此前是两艘船各自所选价格相减，起始船切到 WB 价会改掉花费；现在起始船切 WB / 历史价时花费不变，卡片不加注明（用户不要多余注释）。附带核对：助手此前说「RSI 的 WB 跨升级按两艘船 WB 价的差定价」，出自模型记忆、没有文档出处；2026-12-09 检索公开资料没有找到支持，社区资料只把 WB CCU 描述为活动期打折出售的升级包（折扣不固定）。本站对 WB 的估算因此只是「目标船 WB 价 − 起始船现价」这一约定，真实成交价以玩家记录、快照和已持有券的实付价为准。旧整页布局的「按所选价格的升级差额」与「我的 WB / CCU 报价」仍按两艘船所选价格计算，等迁移确认时一并处理。已持有券在涨价后的真实花费（亏钱券）不在本次范围。
- 链条规划顶行与四个数字（UI-15，用户 2026-12-09 要求）。原来的「目标船名 + N 条链 + 路线一行」换成「起始船 → 终点船」两个搜索选框（各不超过 246px）加行尾的链条切换（同日按反馈收束：去掉线框、与选框对齐；展开从占满一行改为挂在按钮下方的浮层，并修了浮层里链名被一起隐藏的问题）；「含信用点的美元等值 · 预计总成本 · 待投入」那行去掉，待投入提到与实际已付同级，四格依次为 实际已付 / 待投入 / 已节省（或预计节省）/ 目标船原价。选框选船即生成默认段：现价 CCU 为当前路线，最近 WB 价的 WB 段进备选（`ccu-market.js` 的 `getPair()` 多返回 `endWarbond` 与 `historyReady`，历史价格最多等 1.5 秒）。本地已实现，未提交未发布。
- 我的机库重排（UI-16，用户 2026-12-09 要求，不删减内容）。RSI 同步区压成一条：标题与两个按钮同一行，两段说明并排，「安装或更新扩展」与扩展状态一行；五个数字改为窄条（标签与数值同排，放不下才换行）；宽面板时四个筛选同一行、报价表单两列（船名不再被截断），窄面板时筛选 2×2，手机上搜索独占一行、三个下拉同排；面板不足 620px 时库存每行变成一张卡片（表头收起，字段名由 `inventory-ui.js` 写在单元格的 `data-label` 上，跟随页面语言），折叠的回购 / 其它资产表格保留列并横向滚动。1440 下面板从 2211px 降到约 1800px（不含船体卡），390 下从 5915px 降到约 2600px（不含船体卡）。
- 选框改链条、确认卡片与悬挂式船卡（UI-17，用户 2026-12-09 定的规则）。清空起点或终点会移除相邻的那一段券；起点选更高移除前面的段，终点选更低移除后面的段，起点更低或终点更高不移除；会移除时先弹确认卡片，只在会移除时弹（卡片收束成三行、没有 ×）。规则是 `ccu-chain.js` 里一个纯函数 `planEnds`（有单元测试），视图只负责把要移除的段找出来、挂卡片、删券、把缺的那一段交给左栏定价。同一次改动里：默认路线调换成「最近 WB 价为主、现价 CCU 为副」；点船图的操作卡片从模态弹窗（`showModal()`，带遮罩、挡住整页）改成挂在船卡旁的非模态卡片（`dialog.show()`，按船卡位置定位、跟随滚动、点外面或 Esc 收起）；顶行选框恢复清除叉号，价格改写成 $120.00 以放进 246px。用户两次反馈「链条的选择被挤到下面一行」，原因：双栏布局下窗口宽度在 900～1040px 时（左右两栏等分的 1000px 断点以下更窄）右栏只有 410～480px，落进了「520px 以下按手机排」的规则，链条切换被排到了单独一行。现在 530px 以上两个选框并排、不带箭头，链条切换在上一行（船名小标题那行）的行尾；530px 以下两个选框各占一行，链条切换在第一行小标题的行尾；无论多窄都不单独占一行。本地已实现，未提交未发布。
- 两艘船时清空起点、终点船可单独选（UI-18，用户 2026-12-09 报的问题）。此前链条只有一段时清空起始船，终点船会跳到起始船的位置，之后没有起始船也选不了终点船。现在 `planEnds` 对这种情况返回留下的终点（`target`，起始点为空），链条上多了一个可选字段 `target`（随链条保存），视图把它显示在终点选框里，并作为标着「目标船」的船卡画在画布上；没有起始船时选终点就是单独设终点，再选起始船时接上这一段。船卡上的折后成本只在有折扣时出现：与原价相同或算不出来时，数字和文字都不出现，只留原价。有单元测试和流程断言。本地已实现，未提交未发布。
- 加入高于终点的券后终点选框跟着链条（UI-19，用户 2026-12-09 报的问题）。此前「终点」有两套算法（画布用最后一艘船，选框用沿有效的券走到底的那艘），链条有缺口时就对不上。现在路线只有一个定义（从起算船沿券走到底，UI-20 起含接得上的缺券、不含「未接入」的片段），选框始终显示它的第一艘和最后一艘船；`planEnds` 改为作用在路线自己的券上并把剩下的券重新投影，视图里相应的补丁条件删掉，统一由 `save()` 的一条不变量处理。有单元测试和流程断言。本地已实现，未提交未发布。
- 缺券按 CCU 现价差额估算，路线不再卡住（UI-20，用户 2026-12-09 报的问题）。链条是 复仇者泰坦 → 木筏 时加一张起点高于终点船的券（仙女座 → 毛虫），此前木筏到仙女座标「缺券」、四格留空、提示「补齐后计算节省」。用户的口径：缺券指库存里没有这张券，没有的券仍按 CCU 价格计算。现在路线从起算船沿券走到底，没有券接着走时，起点高于最后一艘船的片段通过一张缺券接上，缺口按两艘船现价之差估算（木筏 → 仙女座 $50），四格照常算出，不另加提示行；之后从左栏把这段券加进来，缺口消失、金额不变。接不进路线的片段（起点不高于路线最后一艘船）画在路线后面并标「未接入」，不抢终点、不进金额。图例的「未持有」改写「缺券 / 未持有」，路线上的船卡提示「升级券缺券」。从左栏加一张直接到终点船的券（木筏 → 毛虫）仍进备选，因为终点船已经有一张来券，点「改用」切换。有单元测试和流程断言。本地已实现，未提交未发布。
- 连线标识与船卡统一，券没接入时顶部说出原因（UI-21，用户 2026-12-10）。连线只有一条规则：到下一艘船的那张券，库里有就是实线，没有就是虚线，颜色与船卡彩框是同一个变量；线上的字只有金额和券种（缺口那段写「$50 / CCU」），不写「缺券」。原先缺口单独用的提示色和「有 N 处缺券…」提示行删掉。券没有接入链条时（进了备选、重复、成环、方向买不了、信息不全），除了状态行，页面顶部居中再弹一条会淡出的提示说出原因，例如「德雷克 毛虫 已经有一张来券（RSI 星座 Mk IV 仙女座 →），没有接入。这张存为备选，可在链条下方改用。」。按用户再次明确的要求，删掉了「待购段含历史或参考报价，购买窗口和价格仍需核实。」这行说明小字；以后尽量不加说明小字，需要提醒时用会消失的顶部提示或只用图形标识。有流程断言。本地已实现，未提交未发布。
- 我的机库按用户的参考图重排（UI-22，用户 2026-12-10）。整页是一张机库页：标题「我的机库」带两个主按钮（识别并同步、导出库存快照）；RSI 同步折成一条，标题行写着状态的第一句，点「识别并同步」时自动展开；筛选一行（搜索 / 分类 / 属性 / 排序）；「我的飞船机库」「机库升级包」是两块卡片；回购记录、其它资产、待核对、文件导入、手动录入各折成一条；「添加已知 WB / CCU」是虚线折叠条，最后是「我的报价」。飞船一行：图占满整行的高度，船名、英文全名与数量，成本、数量、节省三个数（原「累计成本 $100.00 × 2」按用户要求拆成成本与数量两个数），再一行是目录原价、保险和从它出发的升级包数，右侧「用作起始船」。升级包一行的列是 起点 → 目标 / 属性 / 成本 / 数量 / 节省，「原价差额」列和「启用」勾选框都删去，起点旁带缩略图：一张券用不用由链条决定（它在不在这条链上），机库里不再有「启用」这个状态，旧数据里的停用标记在读取和同步时都清掉，原先被停用的券恢复成普通券。升级包的「手动录入」条改成「手动录入整船」（用户 2026-12-10：左栏选券卡已经能录 CCU / WB，但整船没有录入入口，左栏也放不下这个按钮）：表单是 船型 / 单件已付 / 数量 / 保险（未记录、LTI、120 至 1 个月），提交后走文件导入同一条校验（`importInventory`，`type:'ship'`），写成一条机库导出形状的船（`ship / name / type:'ship' / price / quantity / insurance / source:'用户机库导出'`，导入模型里的船体行这次补上 `insurance`），加入后表单清空、顶部弹出「已加入机库」。升级包一行不换行（同日用户要求）：「属性」列的表头与单元格带 `.hangar-type`，起点、目标船名各包一层 `.hangar-route-name`（一个船名不拆开），来源 · 保险整行 `.hangar-route-sub` 不折、每段用 `parts()` 包好；飞船卡的两行说明同样分段；英文界面里来源 · 保险只允许在「·」处折（否则最窄的表格会出横向滚动条）。原面板顶部的两段说明、船体卡里的说明句、回购记录里的「不计入已持有库存」都删了。布局按右栏实际宽度分档（样式写 `@media (max-width)`，由右栏镜像成容器规则）：≥760 图 170px；<760 图 140px；<680（左栏有规划器时笔记本窗口下的右栏）搜索独占一行、飞船图在左而按钮在图下、升级包每行一张卡片（字段名写在 `data-label`）；<520 表单单列；<500 标题在两个按钮上方、折叠条的状态换到第二行。每艘船的「成本」只写一个数：单一成本照写，几种成本并列时每段自成一体、不在数字中间折行。样式只用 `--panel / --line / --text / --muted / --accent`，扩展的库存页是同一套布局；UI-16 留在 `ccu-market.css` 里的机库样式整节删除。有流程断言。本地已实现，未提交未发布。
- 左栏选券卡的数字下面不再写小字（用户 2026-12-10，连说两次「不要随意加小字」）。「库存券价」「玩家券价 / 快照券价 / 自定义券价」「船价差额 $X」「可选历史船价或使用已购券记录」这一行的说明全部删除，卡里只剩「花费 + 数字」（券种和它右边的「现行 / 历史 / 来源记录」是用户此前要求并排对齐的，未动）。`.ccu-delta-note` 样式一并删除。流程改为断言「数字下面没有任何 `<small>`」。本地已实现，未提交未发布。
- 录入入口归入各自的块（UI-23，用户 2026-12-10）：页面底部的「手动录入整船」条和「添加已知 WB / CCU」虚线条都撤掉。「我的飞船机库」标题右侧是「＋ 录入整船」（船型 / 单件已付 / 数量 / 保险），「机库升级包」标题右侧是「＋ 录入升级包」（起始飞船 / 目标飞船 / 属性 / 单件已付 / 数量，写入一张已持有的券），「我的报价」标题右侧是「＋ 添加报价」（原 `#custom-form`，行为不变）。点按钮在块内展开表单并把焦点放到第一个字段，再点收起；`aria-expanded` 同步。两个机库表单共用一个提交处理：整船取导入结果的 `fleet`，升级包取 `accepted`，都走 `importInventory`。
- 扩展内置页修好（UI-24）：`inventory-ui.js` 不再静态引用 `ccu-workbench.js`（打包清单里没有它，整页打不开），改成用到时再加载，没有工作台的页面把提交结果写进表单里的状态行；`fleet-canvas.js` 补进 `rsi-bridge/build-package.mjs` 的清单；`rsi-bridge.test.mjs` 加守卫，清单里的模块静态 import 只能指向包里的文件。右栏四个页签的目标结构与交互见 `docs/CCU-WORKBENCH-IA.md`。
- 自动回归：`shots/verify-player-flow.mjs`（`desktop`、`mobile` 或 `width <像素>`）从空库走完整条流程并断言金额、来源、涂装、彩框、刷新、重提与撤回；选券卡改版后流程改为「进入记录 → 提交 → 列表加入链条 → 重提更新 → 撤回 → 从机库选起始船 → 加入机库 → 库存速览选用 → 备选与改用 → 商品查询 → 刷新」，并断言四个工具下主按钮的文案、卡里没有多余按钮、加入机库后库存与速览同步；二次调整后加了券种与「花费」基线对齐、英文 Cost、悬浮提示居中 / 卡片高度不变 / 约 3 秒消失、手机页面不被撑宽、「查看工具 ↓」撑满卡片；花费规则修改后加了「起始船切到自己的 WB 价花费不变、不加注明」「切回后花费仍是 $55」；顶行收束后加了「选框各不超过 246px」「链条切换没有线框并与选框同一水平线」「展开链条切换：浮层挂在按钮下方、不超出右栏、不推开下面的内容」「点浮层外面收起」；机库页重排后（UI-22）加了「标题与两个按钮、同步条、筛选、飞船、升级包、回购、手动录入、报价表单与列表都在、页面不被撑宽」「布局随面板宽度变化：筛选 4 格 / 3 格、升级包表格 / 卡片、表单 2 列 / 1 列、没有内容伸出面板」「识别并同步在标题区、与导出并排（窄屏在标题下方）」「字段名：属性 / 成本 / 数量 / 节省，没有原价差额」，并在流程末尾放进一艘导出的船检查飞船一行（2 艘、成本 $100.00、数量 2、目录原价与保险、图占满整行高度、裁切填满）；`shots/preview-isolated.mjs` 提供隔离反馈库的本地预览。

### 6.12 本轮交接（2026-12-08）

**停靠点**　本地工作区仍有未提交改动。打开 [新星 → 木筏的玩家价格页](http://127.0.0.1:8080/ccu?pane=community&from=154&to=226) 可继续验收。若本地预览已关闭，从仓库根目录运行 `node ../shots/preview-server.mjs`；要提交测试记录时改用 `node ../shots/preview-isolated.mjs`（同一端口，反馈写入临时目录里的隔离库，启动时打印库位置）。测试截图保存在工作区的 `../shots/ccu-player-flow-*.png`。

| 接手位置 | 文件 |
| --- | --- |
| 左栏船图、价格按钮换行、选券卡和手机排版 | `public/ccu-market.css`、`public/ccu-market.js` |
| 估值与券价来源、赠品、左栏向表单或链条传值 | `public/ccu-price-draft.js`、`public/ccu-ticket-desk.js` |
| 玩家价格列表、提交回读、筛选与上架去重 | `public/ccu-workbench.js`、`public/ccu-market.js`、`market-feedback.mjs` |
| 节点与箭头、持有状态、多链持久化与成本 | `public/ccu-chain-view.js`、`public/ccu-chain.js` |

**已验收**　191 项相关回归通过，Chrome 在 320 至 1440 像素的六档宽度量过选择框与按钮组的边缘。接手复核：`shots/verify-player-flow.mjs` 在 320、390（触屏仿真）、600、768、901、1024、1280、1440 八档宽度从空库走完「选历史 WB → 记录此价格 → 实付 $7.25 带涂装 → 列表首条 → 加入链条 → 改起始船成本 → 备选与改用 → 刷新 → 重提更新 → 撤回」，共 272 次断言全过；页签重排后脚本加了四项（页签顺序、默认停在链条规划、页签行不溢出、英文顺序），价格行修正后又加三项（默认同一行且两艘船一致、贴齐右端与铅笔尺寸、选历史 WB 后排法不变），复跑 320、390、768、1024、1280 五档全过；选券卡改版后同一流程在这五档全过；链条规划顶行与我的机库重排后同一流程在这五档全过；选框规则、确认卡片与悬挂式船卡之后同一流程在 320、390（触屏）、768、901、960、1000、1024、1170、1280 九档全过；两艘船时清空起点、终点船可单独选（UI-18）之后同一流程在这九档上轮九档共 882 次断言全过；UI-19（选框规则改为只认路线自己的券）之后按用户要求只跑波及的档位：1280 / 1170 / 1024 / 1000 / 960 / 901 各 102 项、768 为 105 项，共 717 次，390 / 320 没有重跑；UI-20（缺券按 CCU 现价差额估算）之后只跑 1280 一档 103 项全过；UI-21（连线标识统一、没接入时顶部提示）之后只跑 1280 一档 107 项全过；流程脚本开头核对 8080 端口的响应头 `x-dsa-preview: isolated`，不是隔离反馈库的预览就拒绝运行；相关 13 个单元测试文件 136/136（含 `notify()` 与新花费规则的测试）。以新星 → 木筏验证 $70 现行差额、$55 历史 WB、$7.25 带涂装的自填实付、直接入链、重载和撤回。也覆盖来源未知的旧涂装记录与人民币参考。完整检查见[更新回归清单](UPDATE-CHECKLIST.md)。

**下一步**　玩家价格流程已按交接走完并修正三处（见 6.11 末「验收修正」），等待用户确认；`shots/verify-price-draft.mjs` 与 `shots/verify-workbench.mjs` 仍按改版前的信息架构写断言（五个页签、差额卡旧文案、旧规划器入口），已不适用于本页，移除顶部旧页签时一并重写。确认迁移完成后，再逐项核对旧入口的报价查询、机库同步与导出、规划器、玩家记录等功能，并统一移除旧顶部页签、孤立事件和样式。工作区同时有其他模块的改动，后续提交需核对范围。正式站尚未发布本轮修改。

### 6.12 单船商品快照与扩展工作台（2026-12-11）

右侧「商品快照」独立挂载 `public/ccu-ship-snapshot.js`。网页顶部的「CCU 报价查询」仍由原入口负责，等待确认迁移完成后统一清理。选一艘可设起点或录入船体，选两艘按目录价格回填左栏，由底栏按钮保存心愿、加入路线或登记升级券。三艘以上支持整船批量录入。左栏明确指定的历史升级方向可直接带入查询。选中船型后可以从底栏跳转到尺寸沙盒，详见 §6.20。

`/api/ccu/ship-snapshot` 提供每个型号最近有记录的 WB 船价与日期。`public/ccu-ship-art.js` 提供一艘船或一对船的缩略图。`rsi-bridge/build-package.mjs` 随包复制目录中实际使用的本地图片、价格历史及相同的界面模块。扩展入口为 `rsi-bridge/inventory.html`，默认打开新工作台的机库页；舰队联合规划位于链条规划下方。玩家记录按当前船对匿名读取，提交在正式站进行。

参考图在工作区 `shots/ai-ref/out/ships.png`。验收截图在 `shots/ccu-single-ship-snapshot-desktop.png` 与 `shots/ccu-single-ship-snapshot-mobile.png`。

### 6.13 扩展公共资料手动更新（2026-12-11）

扩展内置页右上方的「更新资料库」更新船型、船图、带日期的价格、规划和市场参考。安装包与网站共用 `ccu-extension-data.mjs` 生成资料清单。正式站支持 `GET /api/ccu/extension-data` 时先按 ETag 查版本，再按型号与资料组取变化项。较旧的正式站通过公开目录、舰队报价、市场参考和价格快照提供更新。网页与扩展使用同一套价格历史合并规则。

已同步的公共资料由 `rsi-bridge/library-store.js` 存入扩展的 IndexedDB。个人机库与链条沿用原本的本地保存位置。资料更新和「识别并同步」可以独立使用。新增、改价、撤录、坏图和断网的自动回归在 `rsi-library-sync.test.mjs`。

### 6.14 在箭头上细化航段，用库存规划路线（2026-12-11）

网页和扩展共用 `public/ccu-chain-view.js`。有可插入型号的航段在箭头旁显示加号，桌面悬停或键盘聚焦时显示，触屏常显。竖直箭头两侧的价格和加号水平对齐。水平箭头和终点折线的横段上方显示价格，下方显示加号。选中间船只生成左侧草稿。按「加入链条」后，原航段拆成两段。取消、点空白或按 Esc 都能退出选择。点船图可设置起算点、删除船或断开到达这艘船的一段。切断后仍可手动接回。

「库存速览」选中船体或精确到批次的升级券，再按左侧「加入链条」确认。券出现在图下「规划用券」，单条可设为自动、指定库存或排除。超过当前终点的券在列表显示状态，需要改变终点时可点「用此券延伸」。

`public/ccu-stock-plan.js` 在玩家选定的锚点间比较库存券、当期报价和目录差额。「最优链」取最低累计成本。「库存优先」在同一条链共用的 $20 差额内，优先减少新增支出。已持有的同价或逆价升级按券上的实际方向接入。未有价格的指定券保留待核金额。策略、库存条目和删除记录跟随当前链条保存，网页和扩展各自使用自己的机库。

### 6.15 船图操作与中间船选单（2026-12-12）

- 箭头旁的「＋」与选船栏共用样式。桌面悬停在连线、金额或券种上，或用键盘聚焦时显示，触屏保留 44 × 44 像素的点击范围。两端价格之间没有可插入型号时，航段隐藏加号，选船栏保留灰色占位。
- 点船图直接把到达该船的航段和已选券价带回左侧。点链首显示首段，缺口带回两端型号。只有终点时可选起始船、比较船型或删除此船。重复点击船图、点外部、按 Esc 均可收起选单。
- 手动规划只在存在多个不同报价时显示「待购参考价」。`distinctStepQuotes` 按券种、价格和赠品文案分组，保留选中的来源。历史记录及真实库存批次不合并。使用库存券计价时不显示无效的待购切换。
- 规划器的选船框清空搜索词后恢复价格顺序，保留已选型号。清空起点或终点用选框的清除键。中间船搜索框保持在加号一侧，候选数变化只改变列表高度。选中间船后仍需左侧确认。

### 6.16 点船图选段与附近船型（2026-12-12）

- 网页与扩展 2.5.3 共用 `public/ccu-chain.js` 的 `shipLeg`、`nearbyShips` 和 `comparisonLeg`。打开船图时保留尚未确认的插船草稿或起始船体。点选列表中的另一艘船才会把候选船对带回选船栏。
- 「附近船型」采用当前船库的原价 `msrp`，包含同价与两侧各一档的所有其他船。过滤已归档或缺少有效原价的候选，按原价升序，打开时定位在参照船的价位。价差按候选船原价减去当前船原价计算，与累计成本、WB 报价分开。
- 选低价船时预览「候选船 → 当前船」，选高价船时预览「当前船 → 候选船」。同价优先沿用原起点，如果点的是链首则沿用下一艘船。没有可搭配的一端时留空待选。已在链中采用的历史券保留实际方向、批次和成本。比较和选船都不会写入链条，按「加入链条」才确定。
- 「断开此段」只在该段目标船上出现。删除中间船用「删除此船」。起点和终点保留向前、向后加船。

### 6.17 加入链条后的视图位置（2026-12-12）

- 网页和扩展 2.5.4 共用 `public/ccu-ticket-desk.js` 和 `public/ccu-chain-view.js`。从其他工具进入规划器、创建第一段时仍显示规划器顶部。继续编辑当前链条时不重复切换标签。
- 桌面以确认时画面中正在编辑的船为准。手机从选船栏确认后，回到离开画布前的船图位置。窗口高度不足时避开吸顶栏。同价换船跟随新型号，插入中间船跟随新船。
- 位置仅用于本次交互。船图在蛇形网格排好后恢复键盘焦点。刷新后保留已确认的路线，视图位置不写入库存、船价或链条存档。

### 6.18 触屏加号与价格对齐（2026-12-12）

- 网页与扩展 2.5.5 按 `(hover:none),(any-pointer:coarse)` 判断是否常显。桌面侧栏变窄时仍可悬停或用键盘聚焦显示。触屏跨行连接的加号和价格分列连线两侧，沿行间距中线对齐。
- `public/ccu-chain-view.js` 用折线两端的横坐标计算两个控件的位置。屏幕方向或输入设备变化时重新定位。`public/ccu-market.css` 在触屏布局预留 60 像素行距，44 像素高的按钮上下各留 8 像素。

### 6.19 桌面加号与悬停范围（2026-12-12）

- 网页和扩展 2.5.6 共用跨行布局。价格靠画布内侧，加号在连线另一侧，两者对齐行间中线。桌面按钮 36 × 36 像素，上下各留至少 10 像素。同排连接的加号中心在线下 24 像素。
- 在 `public/ccu-chain-view.js` 中，按 SVG 连线和完整标价的实际尺寸，把连线、文字和通往加号的区域连成一块悬停范围。鼠标从任一处移到加号，按钮持续显示。点加号或聚焦后按 Enter 打开选船框，点价格和连线不打开。键盘聚焦时和左侧加号共用单层提示框。触屏继续常显。

### 6.20 商品快照联动尺寸沙盒与终点折线（2026-12-12）

- 网页与扩展 2.5.7 在商品快照选中至少一艘船后显示「尺寸沙盒 ↗」。用新标签页打开 `/sandbox?ship=P-52+Merlin&ship=100i` 这样的地址。扩展使用正式站域名。链接只含英文船名，保留快照中的选择和筛选，不依赖升级报价。
- `public/sandbox-catalog-model.js` 按 `public/sandbox-catalog.json` 精确匹配并去重。首个有效型号用作基准，其他型号按宽度排开。未收录的型号和超过部署上限的数量在画布前提示。缺外形的船沿用沙盒的尺寸框。显式选船的链接优先于上次切换模式时的临时场景。
- `public/ccu-chain-view.js` 和 `public/ccu-market.css` 将终点折线的价格和加号恢复到横段中间。符号中心距线 16 像素，保持桌面悬停、键盘聚焦和触屏常显。普通竖线继续水平分列。

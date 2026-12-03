> **GitHub 线上源码版：** 运维脚本在本仓库 `ops/` 维护，发布入口见 [线上更新说明](../deployment/README.md)。本源码版不包含 Node 运行时或本机连接配置，运行需 Node.js 24+；下方保留原便携包和服务器使用说明。

# DSA 定时采集与运维后台 v0.3

适用于 DSA 星海档案。实现依据是 2026-11-16 《DSA 定时更新与本机后台需求记录》v0.3。服务端和 Windows 后台共用管理接口。当前交付可在独立环境试跑，正式服务器安装和定时启用由下文步骤单独进行。

## Windows 使用

1. 将 Windows x64 ZIP 整包解压到独立位置，再双击 `launch-local.cmd`。启动器等本机后台就绪后打开浏览器，命令窗口保留地址或具体错误。默认地址是 [本机后台](http://127.0.0.1:8765/)。包内自带 Node.js 24.22.3，适用于 64 位 Intel 或 AMD Windows，无需另装 Node.js。解压后让 `runtime`、`ui` 和启动器保留在同一目录。[Node.js 官方发行版](https://nodejs.org/en/download/archive/v24.22.3)
2. 首次启动没有远端时，页面显示未连接。设置、历史记录界面仍可访问。关闭启动窗口或浏览器后本机后台继续运行。注销或关机后 Windows 公网兜底停止，Linux 服务继续运行。启动日志在 `%LOCALAPPDATA%\DSA-Ops\launcher.log`。
3. 本机后台现可托管管理连接。首次配置仍使用已核验服务器、现有 SSH 密钥和管理口令；在 `%LOCALAPPDATA%\DSA-Ops\config.json` 中启用下文 `sshTunnel` 后，双击启动器即可自动建立连接，无需长期保留 PowerShell 窗口。连接进程退出时自动重试，网络或休眠恢复后重新同步记录。服务器上的固定采集任务独立运行。

   未启用托管连接时仍可手动转发，此方式需自己保持连接窗口运行。

   ```powershell
   ssh.exe -N -o ExitOnForwardFailure=yes -L 18092:127.0.0.1:8092 root@39.96.114.134
   ```

4. 在新 PowerShell 窗口，从解压目录准备配置与口令文件。管理口令只通过 SSH 下载到当前 Windows 用户目录。

   ```powershell
   $dsaOpsLocal = Join-Path $env:LOCALAPPDATA 'DSA-Ops'
   New-Item -ItemType Directory -Force -Path $dsaOpsLocal | Out-Null
   $dsaOpsConfig = Join-Path $dsaOpsLocal 'config.json'
   if (-not (Test-Path -LiteralPath $dsaOpsConfig)) {
       Copy-Item -LiteralPath '.\local-config.example.json' -Destination $dsaOpsConfig
   }
   scp.exe root@39.96.114.134:/etc/dsa-ops/management-token.txt (Join-Path $dsaOpsLocal 'management-token.txt')
   notepad.exe $dsaOpsConfig
   ```

5. 把 `remoteUrl` 填成 `http://127.0.0.1:18092`。可为 `publicUrls` 填写如下两个公开地址。保存后重新启动后台。

   ```json
   {
     "port": 8765,
     "pollMinutes": 5,
     "remoteUrl": "http://127.0.0.1:18092",
     "remoteTokenFile": "management-token.txt",
     "sshTunnel": {
       "enabled": true,
       "host": "39.96.114.134",
       "username": "root",
       "identityFile": "C:/Users/你的用户名/.ssh/dsa_domestic",
       "remotePort": 8092
     },
     "publicUrls": [
       { "label": "DSA 首页", "url": "https://scdsa.wiki/" },
       { "label": "公开健康接口", "url": "https://scdsa.wiki/api/health" }
     ]
   }
   ```

   `identityFile` 必须填写当前电脑上已经获准访问该服务器的私钥路径，压缩包不包含私钥或管理口令。使用现有主机指纹严格校验。首次使用其它电脑时先按正常 SSH 流程核对主机身份与访问权限，后台不会跳过主机校验。

   托管连接使用心跳保活，并按 2、5、10、30、60 秒逐步重试。口令或主机身份校验被拒绝时明确提示处理原因。已有且验证通过的转发会复用，关闭后台只结束它自行建立的连接。连接恢复后只重新读取记录，不会重复提交“立即更新”等操作。电脑关机期间本机连接停止，服务器继续按原计划执行。

日常到总览点**立即更新**。后台显示同一个服务端任务编号。重复点击会返回已有任务。任务记录可按日期、来源、触发方式和状态筛选，逐轮查看字段差异和日志。远端连接中断后会标明最后同步时间，已下载的记录仍可查看。点击**本机检查公网**只反映本机到公开地址的可达性。管理口令始终由本机服务读取，不进入浏览器。

## DSA 服务器部署

现有运行环境是 Ubuntu 24.04 LTS，服务账户 `dsa`，Node 路径 `/opt/node/v24.17.0/bin/node`。站点工作目录为 `/srv/dsa/current`，公开资料库随旧发布版本保留。新程序使用 `/opt/dsa-ops-v03`，记录和候选使用 `/var/lib/dsa-operations`，管理接口仅监听 `127.0.0.1:8092`。

### 先检查与安装

Windows 从已解压的交付包目录上传程序文件。以下操作只创建独立暂存目录。

```powershell
ssh.exe root@39.96.114.134 "umask 077; mkdir -p /root/dsa-ops-v03-staging"
scp.exe -r .\ops.mjs .\store.mjs .\scheduler.mjs .\adapters.mjs .\activity-verification.mjs .\rsi-news.mjs .\rsi-catalog.mjs .\rsi-event-content.mjs .\wiki-production.mjs .\content-checks.mjs .\commerce-check.mjs .\coverage.mjs .\site-coverage.mjs .\server.config.example.json .\systemd root@39.96.114.134:/root/dsa-ops-v03-staging/
```

Linux 上核对当前站点、Wiki 及备份任务和空间，记录当前发布点。应用健康应返回 `{"ok":true}`。空间或服务异常时先检查原服务。

```bash
readlink -f /srv/dsa/current
systemctl list-timers --all
systemctl show dsa.service dsa-wiki-refresh.service dsa-backup.timer -p ActiveState -p Result
curl -fsS --max-time 5 http://127.0.0.1:8080/api/health
df -h /srv/dsa /var/lib
cd /root/dsa-ops-v03-staging
sha256sum ops.mjs store.mjs scheduler.mjs adapters.mjs activity-verification.mjs rsi-news.mjs rsi-catalog.mjs rsi-event-content.mjs wiki-production.mjs content-checks.mjs commerce-check.mjs coverage.mjs site-coverage.mjs
```

对照交付包内文件的 SHA-256（Windows 可用 `Get-FileHash`）。接下来以 root 执行。初始配置关闭自动采集与计划运行，可先连后台核验。

```bash
install -d -m 0755 /opt/dsa-ops-v03
install -d -o root -g dsa -m 0750 /etc/dsa-ops
install -d -o dsa -g dsa -m 0700 /var/lib/dsa-operations /var/lib/dsa-reviewed
install -m 0644 ops.mjs store.mjs scheduler.mjs adapters.mjs activity-verification.mjs rsi-news.mjs rsi-catalog.mjs rsi-event-content.mjs wiki-production.mjs content-checks.mjs commerce-check.mjs coverage.mjs site-coverage.mjs /opt/dsa-ops-v03/
test -e /etc/dsa-ops/server.config.json || install -o root -g dsa -m 0640 server.config.example.json /etc/dsa-ops/server.config.json
if test ! -e /etc/dsa-ops/management-token.txt; then
  (umask 077; /opt/node/v24.17.0/bin/node -p 'require("node:crypto").randomBytes(32).toString("hex")' > /etc/dsa-ops/management-token.txt)
  chgrp dsa /etc/dsa-ops/management-token.txt
  chmod 0640 /etc/dsa-ops/management-token.txt
fi
install -m 0644 systemd/dsa-ops-v03.service /etc/systemd/system/dsa-ops-v03.service
systemd-analyze verify /etc/systemd/system/dsa-ops-v03.service
systemctl daemon-reload
systemctl start dsa-ops-v03.service
systemctl status dsa-ops-v03.service --no-pager
```

### 试运行与正式切换

先使用后台的**立即健康检查**，再查看活动与页面维护。Linux 的同一管理入口如下。

```bash
ops() { /opt/node/v24.17.0/bin/node /opt/dsa-ops-v03/ops.mjs --config /etc/dsa-ops/server.config.json "$@"; }
ops status
ops preview health
ops logs
ops activities
```

- **RSI 新闻**。将 `rsiNews.enabled` 和 `initialSources.rsiNews` 设为 `true`，重启独立服务后先执行 `ops preview rsiNews`。上游 robots、凭证拒绝、限流或人机验证会使该来源停止，已有数据继续可读。候选差异可查看来源和原值。确认当前网站确实从 `DSA_WIKI_STATE_DIR/news` 读缓存、该目录对服务账户可写且原新闻写入者已退出后，才设置 `rsiNews.publishDirectory`。当该值确认为 `/var/lib/dsa-wiki/news` 时，给独立服务添加精确的 `ReadWritePaths=/var/lib/dsa-wiki/news`。写入后会从 `verifyOrigin` 验证实际接口，失败时按哈希恢复原值。有后续改动时保留现场并报冲突。先验证一轮有变化的处理和一轮重复执行。
- **RSI 新船、目录价与销售标记**。既有 `commerce` 增量步骤可启用 `commerce.catalogEnabled=true`，将 `commerce.publishSnapshot` 配成 `/var/lib/dsa-wiki/official-ships.json`，`publicOrigin` 保持 `http://127.0.0.1:8080`。先确认站点已支持独立快照和 `sources/official-ships-observations.json` 备用记录，并完整返回 `/api/ccu/catalog?scope=ships`。服务账户需要目标文件所在目录的写入权限；systemd 只增补精确的 `ReadWritePaths=/var/lib/dsa-wiki`。采集复用来源访问规则和退避，全目录分页有上限；预览只生成候选。正式执行写入前保留完整哈希备份，写入后核对所有有效官方型号的目录价与检查时点，失败恢复，遇外部修改保留并报告。公开目录的 `purchasable` 不等于限量余货、精确升级或特定账户的结账资格。只读取目录中的素材链接，不请求机器人规则禁止的 `/media` 图片。新闻候选在活动期最多复用 5 分钟、平淡期最多 10 分钟，仍由原四个节点触发；新船、Drake、Kraken、Marauder 及限量销售标题进入本轮待核线索，未核对正文的日期与报价不作为事实发布。未启用时保留既有只读商城核验流程。
- **Wiki**。`wiki.enabled` 和 `initialSources.wiki` 同时打开才检查。使用既有采集器的请求限额、退避、分页和构建识别。只在确认同一周期无其他 Wiki 采集者后启用，避免重复请求。Wiki 的发现是证据，正式版本整体切换仍走现有版本发布流程。
- **官方活动正文与版本发现**。在既有 `commerce` 中启用 `officialEvents.enabled=true`，将 `officialEvents.publishSnapshot` 配为 `/var/lib/dsa-wiki/official-ship-notes.json`，站点需已支持该运行时资料覆盖。当前解析 IAE 2956 官方 FAQ 的公开 JSON-LD 正文，核对 CIG 作者、逐条日期、六个明确 UTC 波次和唯一官方型号后，更新对应型号的整船补货排期；保留其他手写译名和介绍。每个写入都独立备份并逐型号回读，失败恢复。该流程最多复用 5 分钟缓存、每轮最多 8 次正文或规则请求，沿用 RSI 的共同退避。它还读取公开 DevTracker 链接，最多核对 3 篇 CIG 版本正文，将准确 LIVE／PTU／EPTU 构建、发布时间、正文哈希与原文保存在独立 `official-version-candidate.json`；构建证据不自动替换游戏内数据或把 PTU 认作 LIVE。排期格式变化、型号不唯一或作者未核对时保留现有内容并记录待核，不以标题猜日期。运行时的两个公开 JSON 快照使用 0644 权限，避免运维服务与网页服务账户不同导致读回失败。
- **人工核验候选**。在 `reviewedDirectory` 保存 `reviewed.json` 和相对路径文件。清单格式为 `{"schema":1,"reviewedAt":"带时区的ISO时间","files":[{"path":"sources/official-news/page-1.json","beforeSha256":"现行SHA-256","sha256":"新文件SHA-256","source":"官方公告链接"}]}`。允许的路径是新闻索引、版本目录和活动目录。启用 `initialSources.incremental` 后，用 `ops preview incremental` 查看差异，再按需执行 `ops run incremental`。候选保存在独立 SQLite，`ops candidate` 查看，`ops export-candidate` 导出。导出含前值哈希、来源及时间，正式切换使用既有 `dsa-publish` 与 `dsa-verify`，以及目标页验证。
- **活动与版本**。可选配置 `eventsFile`，格式为 `{"schema":1,"events":[]}`。每条记录包括 `id`、`title`、`sourceUrl`、`checkedAt`、`timezone`、`status`、经确认的 `startsAt`、`endsAt`、`saleEndsAt`、`rewardEndsAt` 和关联页面。未知时间留空。官方新闻匹配出的活动和补丁进入待核验线索。
- **备份与整理**。已有反馈备份由原服务负责。取得批准的只读快照目录后才配置 `backupDirectory`，启用备份检查。快照用 SQLite 验证，首次部署以独立路径做恢复验证。清理只处理本项目运维状态目录中 `scratch/ops-*.tmp` 的已到期普通文件。启用 `retention.enabled` 前先预览。移动到保留区不释放空间，可用后台恢复，遇同名文件会保留两处状态并报冲突。

试跑通过、确认现有任务归属后，将 `scheduleEnabled` 改为 `true`。通过 `systemctl restart dsa-ops-v03.service` 加载配置。Linux 开机自启使用 `systemctl enable dsa-ops-v03.service`。无需创建额外 systemd timer 或 Codex 定时任务。用 `ops status` 核对下一轮时间，再核对首轮和重启后的日志。现有活动期同类任务的迁移应由维护者独立决定。

## 排程与任务操作

时间为北京时间。00:05 首轮增量。01:00 查看同一天 00:05 的任务编号，完整成功则跳过，未完成则等现有任务退出后补跑。09:00、17:00 增量正常运行。维护检查固定在 01:00、09:00、17:00。活动和版本线索随固定轮次核对。

当前正式机以服务器独立运维服务为唯一定期采集与维护入口。活动线索、站点、备份结果和留存按三个维护检查点核对。服务器的原反馈备份服务由 01:00 的 systemd 计时器启动，一天一次。

星河灯塔核验和 WBCCU 检查每天 09:00，周维护每周一 09:00，轮播每周四 17:00，月度复盘每月首个周一 17:00。所有检查沿用同一运行锁。WBCCU 的当日尝试会记入日志，保底或人工运行可继续处理其他步骤。缺少可用新增来源时，投稿、轮播、报价步骤核验现有证据并在后台显示待核，保留原记录。正式服务配置参考 `server.config.fixed-schedule.example.json`。采用该配置前先确认共享 Wiki 目录、旧生产者和新闻缓存读取路径。

本机后台中的「更新覆盖」展示内容类别、来源、数据位置、相关页面、最近尝试与成功时间。点击「查看记录」进入对应任务步骤。服务器可用 `ops coverage` 读取同一份记录。站点数据抽样与新内容生效分别记录，范围和待核事项见 [定时采集与页面覆盖对照](UPDATE-COVERAGE.md)。

打开分类或任务步骤里的「核实路径与结果」，可查本轮比对的来源、时间、方法及缺失字段。活动按官方公告 ID 复核已审排期，商城与 WBCCU 区分商品证据、公告线索和本站回读，星河灯塔抽查近期已留档的投稿。复核由原有步骤执行一次，WBCCU 仍只在北京时间 09:00 的轮次检查。证据验证通过只代表对应字段得到确认，页面发布按各步骤的生产读回结果另行记录。

```bash
ops run incremental
ops preview retention
ops pause
ops resume
ops retry 12
ops cancel 12
ops enable rsiNews
ops disable rsiNews
```

任务编号以后台实际显示为准。暂停只暂停后续计划任务，活动任务可在安全点取消。重试只跑未完成来源。计划轮次撞车时等待，积压只保留最近一轮。配置文件可修改来源组合，正式四个时间点按本版需求固定。

## 排障、升级和退回

- 看不到后续执行时，先核对北京时间、自动排程开关、暂停状态和运行中的任务。管理服务日志使用 `journalctl -u dsa-ops-v03.service -n 50 --no-pager`。上游失败时看对应来源的退避时间和最近一次有效数据。
- 若写入了缓存但页面未生效，先看该步的校验与回退结果。发现新闻写入日志和当前文件哈希不一致时，现场文件留待人工核实。试运行先验证同类路径，再重试失败范围。
- 升级前暂停调度、等当前轮安全结束、停止独立服务。在有足够磁盘空间的前提下备份 `/opt/dsa-ops-v03`、`/etc/dsa-ops`、`/var/lib/dsa-operations`，包括同目录 SQLite 相关文件。保管配置和口令的权限。将新代码放到新目录，用独立状态和端口先试。重新指向新代码后启动并查首轮。
- 退回程序时先核对旧代码能否读现有记录，通常直接切回上一份程序。数据需恢复时先把备份恢复到独立目录，用 `PRAGMA integrity_check` 和任务详情做检查。恢复正式新闻缓存须先核对当前哈希及后来修改。原站发布点用既有工具核验。

## 验收与覆盖范围

```powershell
.\runtime\node.exe --test *.test.mjs
```

本地验证使用隔离数据库和模拟来源。覆盖完整无变化、部分失败、未启动、运行重叠、来源退避、新闻写入回退重启、脱敏及授权、清理预览/恢复、断线日志、重连同步等链路。Chromium 实测桌面和 390 像素布局，验证了任务操作、筛选、日志翻页和断线状态。

当前自动发布适配范围为经过正式接口验证的 RSI 新闻索引、完整官方型号目录价与开发／购买标记，以及官方 FAQ 明确列出的限量整船波次。Marauder 官方文章和公开 Alexandria 正文持续核对中型战斗机、FLY NOW 和六项技术字段，正文与字段哈希进入持久来源登记；已核验的六项技术字段变化且格式明确时，自动用固定双语模板更新可替换的生成段落，保留人工原文、译名和补充段落，逐字段回读；不支持的新格式保留页面原值并生成待核差异。DevTracker 中的 CIG 版本正文保留准确构建与 LIVE／PTU／EPTU 环境证据，构建证据不自动替换游戏数据。Wiki 构建和任务复用既有共享证据与退避。具体 CCU 与 WB 报价、库存、购买资格、游戏内购买地点、自动翻译、Wikelo、攻略和社区素材仍需对应原始证据，后台保留来源缺口和待核项。数据库和任务状态持久保存，本地缓存有数量上限。全量历史运行日志的分级压缩、长期归档查询和实际大数据量对比仍待验证。


## 2026-11-21 官方视频与升级报价采集补充

沿用原四个时间节点，不创建额外调度。首页轮播在原维护任务中实际采集官网首页、当前官方活动与明确链接的新船专题；活动期按12小时到期，平淡期168小时。视频和配对封面需通过格式、尺寸、时长及文件完整性检查，发布到独立共享目录，并从站点读取清单和资源确认。旧视频、摄影与人工内容保留；Caddy 的 /hero-media/ 应转交已有 Node 资源白名单接口，不能继续只读发行包静态目录。

WBCCU 仍为每日09:00，启用官方公开精确报价路径。每次请求最多两个准确起点，生产整轮最多128次外部请求、250起点、8分钟，逐批保存断点，下一轮续核。先读robots与共用退避；遇拒绝、限流或验证停止同源。报价包含准确方向、SKU、USD税前金额、每个起点的实际核验时间与公开可售状态；不认定账户资格。只有公告索引的发现范围完成才记为发现完成，不当作价格证据，旧过期历史归档不阻断新路径。未覆盖、失败和账户条件各自保留状态。

服务器需配置 heroMedia 与 wbccuVerification 的独立发布目录及准确的本机读回地址。共享目录位于 DSA_WIKI_STATE_DIR，生产已核对为 /var/lib/dsa-wiki；本机后台的私有连接配置、管理口令和运行数据库不包含在此包中。最终实际核验结果以项目内2026-11-21记录与正式运行记录为准。

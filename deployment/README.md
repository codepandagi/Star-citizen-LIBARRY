# GitHub 线上更新

网站和运维代码统一保存在私有仓库 [XGx2/Star-citizen-LIBARRY](https://github.com/XGx2/Star-citizen-LIBARRY)。网站位于根目录，独立运维服务位于 `ops/`。后续先读取 GitHub 最新版本，在对齐的副本里修改和验证，再提交并按固定提交发布。F 盘原目录用于本机预览和同步保留。

## 发布入口

需要 Node.js 24+、已登录的 GitHub CLI，以及现有服务器 SSH 权限。在仓库根目录执行：

```sh
node deployment/bootstrap.mjs plan --ref main
node deployment/bootstrap.mjs publish --ref main
```

这个入口每次从 GitHub 当前固定提交取得发布程序并校验文件，再执行计划或发布。运维脚本和服务器更新器也来自同一提交。本机入口不存放 GitHub 令牌或服务器口令。

本机也提供 `F:\CODEX\work\dsa-cloud-release` 入口：`检查线上更新.cmd` 查看计划，`发布线上更新.cmd` 发布。可选的 `config.local.json` 只保存本机代理、主机和现有 SSH 密钥路径，留在本机；`runtime/gh.exe` 使用已经登录的官方 GitHub CLI。

`plan` 读取 GitHub 固定提交和服务器现状，生成差异与完整性清单；仅向独立暂存目录写入辅助文件。`publish` 只下载及上传需要改变的文件，在服务器校验后上线。也可指定 `--scope site` 或 `--scope ops`，以及 `--ref 完整提交号`。指定 `--gh 路径` 可使用已有的便携 GitHub CLI。SSH 主机、用户和现有密钥可通过 `--host`、`--user`、`--identity` 明确指定。

首次纳管需要 `--base 已审核的GitHub提交号`。服务器已有、仓库此前尚未收录的运维文件必须先核对，只有首次纳管可显式使用 `--adopt-existing-ops`。正常发布使用服务器上次成功收据，不再填写首次参数。

## 版本与保护

- 发布以固定 Git 提交为来源，下载时校验 Git blob 标识，打包后再校验 SHA-256。
- 正式文件与 GitHub 旧版本不一致时停止，先合并人工修订。代码发布默认保留 `storage/`、`site-state/`、服务器 `/etc` 配置、数据库和共享采集状态。
- 项目规则、回归记录、发布工具和 `docs/` 留在代码仓库作为运维文档，不当作网页程序覆盖正式目录。相同提交重复发布且没有变更时返回无变化，保留运行服务和原发布收据。
- 网站在新版本目录中验收，通过后原子切换 `/srv/dsa/current`。保留原启动器和既有发行版。
- 运维代码更新前记录暂停状态，暂停新增调度并等待正在运行的任务结束，再切换程序；成功或回退后恢复原暂停状态。
- 成功收据保存于 `/var/lib/dsa-deploy/source.json`，记录提交、网站版本及运维版本。暂存目录保留本轮差异、验收和回退证据。

现有北京时间 **00:05、01:00、09:00、17:00** 调度继续由独立运维服务执行。此入口负责代码更新，不增加采集定时任务。GitHub 登录仍使用本机既有凭据，服务器访问仍使用已有 SSH 权限。

## 失败处理

校验失败不切换版本。上线后健康检查失败则恢复本轮变更的程序和网站版本，保留配置、运行记录和原始错误。当前任务未结束、空间不足、权限错误或发现外部改动时停止并保留现场。根据暂存目录记录处理后，重新从当前 GitHub 提交和服务器状态生成新计划。

## 回归

```sh
node --test deployment/release.test.mjs
python3 -m unittest discover -s deployment -p 'test_server.py'
```

每次代码更新按受影响范围运行原有回归与正常入口验收。首次接通还要实际执行一次 GitHub 取版、增量校验、上线、正式域名读回和重复发布核对。

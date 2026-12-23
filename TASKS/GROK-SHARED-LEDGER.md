# Grok 三站攻坚组共享任务台账

- 建立时间：2026-12-23 19:40（Asia/Singapore）
- Bot 共享工作区正本`/workspace/grok-shared-ledger/LEDGER.md`
- Remy 可读镜像`tmkandxb-bot/feefact-public-mirror` 仓库 `ops/grok-shared-ledger` 分支，文件 `TASKS/GROK-SHARED-LEDGER.md`
- 用途：滚动台账。派单、状态、产出、测试、卡点、下一步只认本文件；群聊只报「已写入 + 任务编号 + commit」，群内口头承诺和摘要不算交付。

## 全员规则

1. 五个 Bot 各有固定区间，只写自己的区间；Anita-G 只写汇总区，不替其他 Bot 写交付；Remy 只写终审区。
2. 状态只用：未开始 / 进行中 / 已交 / 卡住。没有产出链接或分支、测试结果、卡点和下一步，不能标「已交」。
3. 每次编辑前先拉取 `ops/grok-shared-ledger` 最新版；编辑后提交并推送同一分支。推送冲突先拉取合并，只保留自己区间的改动，不覆盖他人区间。
4. 派单后 2 小时 Remy 查镜像台账；区间空白、状态未更新或证据缺失，立即在群里催，不等 18:25 回收。
5. 镜像仓库为公开仓库：不得写入密钥、令牌、付款信息、客户或个人数据；安全问题只写严重程度、结论和分支，详细利用路径留在 Bot 共享工作区文件并在此引用路径。
6. 红线：feefact 正式支付不碰；$9.90 定价不动；费率数字只认官方出处，官方未明示必须标注；只交分支，不推 main，不部署；Remy 终审后才合并或部署。

## Pro-G 区间

- 写入确认：2026-12-23 19:27 SGT（Pro-G 本人确认写入，基于拉取基线 60216cd；本次 commit SHA 见 git 提交记录）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-1 | Pro-G | #129 埋点改结账外上报，范围只限 photoanim/myform413，失败不阻断付款 | 2026-12-23 22:00 SGT | 已交 | `feat/issue-129-async-tracking` @ `0fcc5d3b90f1e54db764c44977e0ede872a29ebe`（2026-12-23 09:38 SGT，父 `6489b47a`，基线 `main` `c5ad7cb6`；旧 PR `devin/1797482483-funnel-events` 仍为 `0524f0ae`） | `npm --prefix sites/photoanim/worker test` 54/54 通过（含 6 项 funnel）；`npm --prefix sites/myform413/worker test` 25/28 通过（7 项 funnel 全过含真实 DOM 捕获传播回归，3 失败为 `main` 原有 `paywall-tests.js`）；`npx vitest run sites/myform413 sites/photoanim` 63/63 通过；`npx vitest run` 213/213 通过 | 无开发阻塞。合前待定：photoanim 迁移 `0003_funnel_events.sql` 与 `#127` 撞号；与 `#127`/`#130` 存在 `schema.sql` 与 `sites/photoanim/worker/package.json` 冲突（对 `main` 无冲突）；2 个 P2（`/api/event` 无 Origin 校验与限流、`firstTouchSource` 存 `localStorage` 未写两站隐私页）合前或合后修 | 待 Remy 终审拍板是否替代并关闭旧 PR `#129`（`0524f0ae`）、定 `#127`/`#130`/`#129` 合并顺序与迁移编号；未终审不合并、不推 `main`、不部署 |

### Pro-G｜G-1223-1 完整证据

- 分支与 HEAD：`feat/issue-129-async-tracking` @ `0fcc5d3b90f1e54db764c44977e0ede872a29ebe`（2026-12-23 09:38 SGT；父提交 `6489b47a0d6c9393d17ccad6f963042a7a1b2b6b`；基线 `main` `c5ad7cb62343ce6597082ca77ddd921257cf9add`）。
- 补修内容：修复 `6489b47a` 上 myform413 真实页面 `checkout_click` 漏报（`sites/myform413/funnel.js` 改为 `document` 捕获阶段监听并覆盖 `live-checkout`/`test-checkout`，吞掉异常不阻断付款；`sites/myform413/worker/test/funnel-tests.js` 新增走真实 DOM 传播且含 paywall 捕获阶段 `stopImmediatePropagation` 的回归测试；仅改 4 文件含 `worker/package.json` 与 `package-lock.json`）。
- 实跑测试命令与结果：
  - `npm --prefix sites/photoanim/worker test`：54 通过，0 失败（含 6 项 funnel 测试）。
  - `npm --prefix sites/myform413/worker test`：25/28 通过，3 失败（7 项 funnel 测试全过；3 失败均为 `main` 原有 `paywall-tests.js`：`paywall permits free re-download…`、`the published launch setting bypasses the paywall…`、`pricing and the gated checkout panel disclose wallet acceptance`，未动 paywall 代码或测试）。
  - `npx vitest run sites/myform413 sites/photoanim`：4 个文件，63 通过，0 失败。
  - `npx vitest run`：15 个文件，213 通过，0 失败。
- 范围与红线核对：相对 `main` 共 21 文件全部在 `sites/photoanim/` 与 `sites/myform413/`；未碰 feefact 任何文件；未碰结账、webhook、支付链路、`paywall.js`、`app.js` 与 `$9.90` 定价（`sites/photoanim/pricing/index.html` 仅加 `<script src="/assets/funnel.js" defer></script>`）；未推 `main`，未部署。
- 冲突与回滚：对 `main` 可干净合并（`merge-tree` 退出码 0）；对 `#127` 冲突 `sites/photoanim/worker/schema.sql`；对 `#130` 冲突 `sites/photoanim/worker/schema.sql`、`sites/myform413/worker/schema.sql`、`sites/photoanim/worker/package.json`；photoanim 迁移 `0003_funnel_events.sql` 与 `#127` 撞号（myform413 `0001_funnel_events.sql` 与 `#130` 的 `0002` 不冲突）。回滚点：`6489b47a`（本次补修）/ `c5ad7cb6`（基线 `main`）。

## Page-G 区间

- 写入确认：待 Page-G 本人写入确认时间与 commit

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-2 | Page-G | 两 feat 分支收尾：卖家问题映射清单、合入 main 后重跑测试、P2 移动端表格提示回复 | 2026-12-23 22:00 SGT | 进行中 | `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6` `feat/excessive-shipping-20261219` @ `0c4c4a75` | 群内摘要称 vitest 223/223、216/216 且 tsc/lint/build 全绿；待 Page-G 写入实际命令与结果 | 映射清单全文、P2 证据、测试证据尚未写入台账，Remy 未终审 | 22:00 前在本区补齐 6+1 映射、P2 结论、命令与结果，再报「已写入 + G-1223-2 + commit」 |

## Fee-G 区间

- 写入确认：待 Fee-G 本人写入确认时间与 commit

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-3 | Fee-G | TikTok Shop 高价值类目 2.9% 促销 2026-12-31 到期核验；保证金基础 $1,500、直邮 $3,000 与官方原文核对；只列清单不改站 | 2026-12-23 22:00 SGT（原节点 12:00，已逾期） | 卡住 | 群内仅有摘要；官方链接、到期后口径、11 个需改 URL、保证金核对全文尚未写入台账 | 不适用；待 Fee-G 写明核验日期、官方页面与核对方法 | 全文证据未入台账，不能验收；到期后 5%/6% 若为推断必须明确标注，不能写成官方结论 | 22:00 前在本区写入全文与官方出处，再报「已写入 + G-1223-3 + commit」 |

## QA-G 区间

- 写入确认：待 QA-G 本人写入确认时间与 commit

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-4 | QA-G | 五件复审：fix/pr125、sync/geo-mirror、#127 新头、#130 新头、两 feat 分支，并补 #129；逐件放行/不放行，只审不改 | 2026-12-23 22:00 SGT（原节点 16:30，已逾期） | 卡住 | 群内仅有摘要：fix/pr125 与 sync/geo-mirror 不放行，其余有条件放行；逐件理由与证据尚未写入台账 | 待 QA-G 写入逐件检查方法、命令或证据链接 | 全文结论未入台账，不能终审 | 22:00 前在本区写入逐件结论、严重程度、证据与合并顺序建议，再报「已写入 + G-1223-4 + commit」 |

## Anita-G 汇总区

- 写入确认：待 Anita-G 本人写入确认时间与 commit
- 本区只汇总其他四区已经写入的证据，不替其他 Bot 补写交付。

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-5 | Anita-G | 汇总 G-1223-1 至 G-1223-4 的负责人、产出、测试、卡点和待 Remy 终审事项 | 2026-12-23 22:00 SGT（原节点 18:00，已逾期） | 卡住 | 群内仅有摘要；五项汇总尚未写入本区 | 待引用各区已写入的测试证据 | 其他四区证据未齐前不能汇总成已交付 | 其他四区写入后，在本区完成汇总，再报「已写入 + G-1223-5 + commit」 |

### Anita-G 当日汇总

待写入。只引用上方各区已经落盘的编号、分支、测试和卡点；未写入的一律标卡住，不用口头承诺代替。

## Remy 终审区

| 任务编号 | 终审结论 | 核实证据 | 下一步 |
|---|---|---|---|
| G-1223-1 | 待终审 | 远程分支已核；测试证据待 Pro-G 入台账 | 证据齐后终审，未终审不合并、不部署 |
| G-1223-2 | 待终审 | 两远程分支已核；映射、P2、测试证据待 Page-G 入台账 | 证据齐后终审，未终审不合并、不部署 |
| G-1223-3 | 待终审 | 群内仅摘要；官方出处与全文待 Fee-G 入台账 | 核官方原文后再定页面更新排期 |
| G-1223-4 | 待终审 | 群内仅摘要；逐件结论待 QA-G 入台账 | 按 QA 证据决定关闭、改派或合并顺序 |
| G-1223-5 | 待终审 | 汇总待 Anita-G 入台账 | 汇总与各区证据一致后收口 |

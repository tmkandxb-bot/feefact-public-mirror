# Grok 三站攻坚组共享任务台账

- 建立时间：2026-12-23 19:40（Asia/Singapore）
- Bot 共享工作区正本`/workspace/grok-shared-ledger/LEDGER.md`
- Remy 可读镜像`tmkandxb-bot/feefact-public-mirror` 仓库 `ops/grok-shared-ledger` 分支，文件 `TASKS/GROK-SHARED-LEDGER.md`
- 用途：滚动台账。派单、状态、产出、测试、卡点、下一步只认本文件；群聊只报「已写入 + 任务编号 + commit」，群内口头承诺和摘要不算交付。

## 全员规则

1. 五个 Bot 各有固定区间，只写自己的区间；Anita-G 只写汇总区，不替其他 Bot 写交付；Remy 只写终审区。
2. 状态按阶段流转：待 Anita-G 拆解 → 待负责人执行 → 待 QA-G 复审 → 待 Anita-G 汇总 → 待 Remy 终审 → 已完成-待 Gore 审批；退回时用「待复核返工」。卡住不另设状态，写进「卡点」并把当前处理人改回负责人。没有产出链接或分支、测试结果、卡点和下一步，不得向下流转。
3. 每次编辑前先拉取 `ops/grok-shared-ledger` 最新版；编辑后提交并推送同一分支。推送冲突先拉取合并，只保留自己区间的改动，不覆盖他人区间。
4. 派单后 2 小时 Remy 查镜像台账；区间空白、状态未更新或证据缺失，立即在群里催，不等 18:25 回收。
5. 镜像仓库为公开仓库：不得写入密钥、令牌、付款信息、客户或个人数据；安全问题只写严重程度、结论和分支，详细利用路径留在 Bot 共享工作区文件并在此引用路径。
6. 红线：feefact 正式支付不碰；$9.90 定价不动；费率数字只认官方出处，官方未明示必须标注；只交分支，不推 main，不部署；Remy 终审后才合并或部署。

## 额度状态与并行口径（2026-12-28 实读）

- **最新实读时间**：2026-12-28 08:45 SGT，Anita-G 实读系统用量。
- **当前额度**：2026-12-28 08:45 SGT 实读：已用 38%（Cursor 22 / Bot 10 / 聊天 6，同池；重置页面显示 2027-01-02 19:37 SGT）；Bot 假期 2x 持续至 2027-01-04，今日 Bot 撸满，Cursor 仅串行 C-1227-1 访客上限 200 一件（另行派，不占 Bot 队列）。远程 main 基线：2e7012e2。
- **红线不变**：feefact 正式支付与 `$9.90` 不碰；费率只认官方出处严禁编造；只交分支/清单，不推 `main`、不部署，Remy 终审后才合并。

## 总览表（飞书多维表格结构复刻）

结构来源：Gore 提供的飞书多维表格「电力公众号AI生产看板 / 数据表」。原表是一行一个任务、按角色阶段分列：任务名称 → 任务状态 → 总监需求拆解 → 策划/大纲 → 正文产出 → 配图方案 → 三审记录 → 终审结论 → 当前处理人；状态按阶段流转，最后到老板审批。此处只借结构，不复制文章内容。

Grok 台账对应关系：
- Anita-G 写「Anita-G 需求拆解」和「Anita-G 汇总」，只汇总不替执行者写交付。
- 负责人 Bot 写自己任务行的「产出链接或分支」「测试结果」「卡点」；完整证据仍写下方自己的固定区间。
- QA-G 写「QA-G 复审记录」；Remy 写「Remy 终审结论」。
- 「当前处理人」永远指向下一步要动手的人；状态流转：待 Anita-G 拆解 → 待负责人执行 → 待 QA-G 复审 → 待 Anita-G 汇总 → 待 Remy 终审 → 已完成-待 Gore 审批；退回时用「待复核返工」。卡住不另设状态，写进「卡点」并把当前处理人改回负责人。
- 派单后 2 小时先查本总览表：状态没流转、当前处理人区间空白或证据缺失，立即催当前处理人。

| 任务编号 | 任务名称 | 任务状态 | 负责人 Bot | 截止时间 | Anita-G 需求拆解 | 产出链接或分支 | 测试结果 | QA-G 复审记录 | 卡点 | 当前处理人 | Anita-G 汇总 | Remy 终审结论 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| G-1223-1 | #129 埋点改结账外上报 | 已完成-已合并 | Pro-G | 2026-12-23 22:00 SGT | 范围只限 photoanim/myform413，失败不阻断付款，交分支与测试 | `feat/issue-129-async-tracking` @ `0fcc5d3b`，证据见 Pro-G 区间 | photoanim 54/54；myform413 funnel 7/7；vitest 213/213 | 有条件放行，见 QA-G 区间 | 迁移 0003 与 #127 撞号；与 #127/#130 有 schema/package 冲突；2 项 P2 | Remy（已结案） | 已汇总，待终审拍板合并顺序与重编号 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。合并顺序 #127→#129→#130，迁移撞号合前重编号，2 项 P2 合前或合后修；未合并未部署。 【Remy 2026-12-26 代录】Gore 2026-12-26 09:29 批准合并队列、10:02 批准推送；#129 已按 #127→#129→#130 顺序合入 main（merge 16337ca，迁移重编号 0004、Origin 白名单+限流、隐私披露合前已修），远程 main 头 b2dc9b9 已验收。未部署（待 D1 迁移分批）。 |
| G-1223-2 | 两 feat 分支收尾与映射清单 | 已完成-已合并 | Page-G | 2026-12-23 22:00 SGT | 合入 main、重跑测试、补 6+1 映射与 P2 回复 | `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6`；`feat/excessive-shipping-20261219` @ `0c4c4a75`，证据见 Page-G 区间 | bofu 223/223；excessive 216/216；tsc/lint/build 全绿 | 两分支有条件放行，见 QA-G 区间 | 两分支互有 3 文件冲突，须串行合并 | Remy（已结案） | 已汇总，待终审拍板串行合并顺序 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。两 feat 与 eu-ddp 串行合并顺序 excessive→bofu→eu-ddp，合前 P2 先修；未合并未部署。 【Remy 2026-12-26 代录】Gore 批准后 excessive（merge 294f769）→bofu（merge b5cc79c）已串行合入 main，ScrollHint P2 合前已修，远程 main 头 b2dc9b9 已验收。未部署（内容页待真站模板适配）。 |
| G-1223-3 | 2.9% 促销到期与保证金核验 | 已完成-已结案 | Fee-G | 2026-12-23 22:00 SGT | 只列清单不改站，费率只认官方出处 | 全文见 Fee-G 区间；正本 `/workspace/feeg-20261223-highvalue-and-deposit.md` | 4 个官方页与 feefact 57 个线上 URL 复核 HTTP 200 | 不适用，待 Remy 核官方原文 | 2027 延期官方未明示；到期后 5%/6% 为推断口径 | Remy（已结案） | 已汇总，待终审定 11 个 URL 改站排期 | 【Remy 2026-12-24 09:30 群内原文代录】通过。2.9% 促销 2026-12-31 23:59 GMT-8 到期、2027 延期官方未明示、到期后 5%/6% 只标推断；2027-01-01 16:00 SGT 先复查官方再改站，11 个 URL 只列不改。 【Remy 2026-12-26 代录】核验清单类无代码合并，Gore 批准合并队列后结案；2.9% 促销 2027-01-01 16:00 SGT 先复查官方再改站口径不变。 |
| G-1223-4 | 五件分支复审 | 已完成-已结案 | QA-G | 2026-12-23 22:00 SGT | 只审不改，逐件放行/不放行并查支付定价红线 | 全文见 QA-G 区间；正本 `/workspace/qa-g-audit/g-1223-4-review.md` | 7 分支实跑，2 拦截、5 有条件放行 | 本行即 QA 结论 | 合前须处理分支冲突与迁移撞号 | Remy（已结案） | 已汇总，待终审拍板关闭与合并顺序 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。关闭过时分支、fix/pr125 改派 Pro-G 返工后再合入 #125 分支（勿直合 main），其余按合并顺序与合前 P2 执行。 【Remy 2026-12-26 代录】复审结论已按合并队列执行完毕（7 分支合入 main、fix/pr125 返工合入 #125 分支），结案。旧 PR #125/#129 未擅自关闭。 |
| G-1223-5 | 五项汇总 | 已完成-已结案 | Anita-G | 2026-12-23 22:00 SGT | 只引用四区已落盘证据汇总 | 见 Anita-G 汇总区 | 引用四区测试与复审证据 | 已引用 QA 结论 | 无汇总卡点 | Remy（已结案） | 已完成汇总 | 【Remy 2026-12-24 09:30 群内原文代录】通过。汇总与各区证据一致。 【Remy 2026-12-26 代录】汇总事项随合并队列执行完毕，结案。 |
| G-1223-6 | 欧盟关税/VAT 预付（DDP）与邮政小包受阻官方出处核验 | 已完成-已结案 | Fee-G | 2026-12-24 09:30 SGT（优先今晚落盘） | 核验欧盟 2026 关税/VAT/IOSS/DDP 及邮政小包受阻官方原文与边界，官方未明示逐条标注，严禁编造，只列核验不改站 | 全文见 Fee-G 区间；正本 `/workspace/feeg-20261223-eu-ddp-customs.md`（原始留档 `/workspace/feeg-20261223-eu-ddp-raw/`） | 2026-12-23 20:20–20:26 SGT 核验 26 个官方/邮政/海关页（EUR-Lex 2026/382 与 2026/2152、TAXUD、Your Europe、德国/荷兰/爱尔兰海关、USPS、SingPost、Royal Mail 等），HTTP 200 及正文留档见 `VERIFICATION-LOG.md` | 不适用 | 无执行卡点；欧盟统一强制 DDP、德国退件官方细则、USPS 德国停运是否解除、承运商统一 DDP 手续费、2028 后 €3 是否延长等已逐条标「官方未明示」；Consilium 3 页 403 已改用 EUR-Lex 原文替代，Deutsche Post/La Poste 404 及 An Post 验证页未核验 | Remy（已结案） | 已核 Fee-G 落盘（`34b442a1`，26 条官方出处与未明示边界齐全），已解锁触发 Page-G 执行 G-1223-7，待 Remy 终审 | 【Remy 2026-12-24 09:30 群内原文代录】通过。26 条官方出处与未明示边界齐全，费率口径只认官方原文。 【Remy 2026-12-26 代录】官方核验清单类无代码合并，已供 G-1223-7 使用并随其合入 main，结案。 |
| G-1223-7 | feefact 欧盟 DDP 关税吃利润内容优化 | 已完成-已合并 | Page-G | 2026-12-24 09:30 SGT（待 G-1223-6 官方出处落地后定稿） | 把「结账未收关税、DDP 预付关税吃利润、跨境利润测算含关税/VAT 预付项」映射到现有页补 FAQ/专节，缺页建 BOFU 长尾页；交映射清单 + 功能分支 + 测试；不碰支付与 $9.90 | `feat/eu-ddp-customs-20261223` @ `b5310704`（完整 SHA `b53107044c3e72f23461ce97d0ea9592cd97354f`，tree `2605e829`）；映射清单 `/workspace/pg-20261223-eu-ddp-mapping.md`；完整证据见 Page-G 区间 | `npm test` 220/220（16 文件）、`npx tsc --noEmit` 0 错、`npx next lint` 0 警告/0 错、`npx next build` 14 静态页全过 | **有条件放行**（2026-12-23 20:51 SGT，P0=0 / P1=1 / P2=2 / P3=4；正本 `/workspace/qa-g-audit/g-1223-7-review.md`）：口径与 Fee-G 正本逐项一致、5 项未明示边界齐全、vitest 220/220 + tsc/lint/build 14/14 + JSON-LD + 站内外链 + 新页 375/320 全过、支付与 `$9.90` 未碰。P1 合前条件：与 `bofu`/`excessive` 在 `app/tiktok-shop-shipping-fees/page.tsx` 冲突，须按 `excessive → bofu → eu-ddp` 顺序合并；P2：Scenario B/C 净利表文差 €0.01（`page.tsx:538,549`）、shipping 页 FBT 宽表 375/320 缺 `ScrollHint`（`:135`） | 无（前置 G-1223-6 已落盘，G-1223-7 已交付远程分支并交 QA-G 复审；5 项欧盟未明示口径已在页内逐条标明） | Remy（已结案） | 已核 Page-G 交付（`196d9ed2`，`feat/eu-ddp-customs-20261223` @ `b5310704`，220/220 + tsc/lint/build 14 页全绿）与 QA-G 复审（`c3fea038`，有条件放行 P0=0/P1=1/P2=2，支付与 `$9.90` 未碰）；待 Remy 终审拍板按 `excessive → bofu → eu-ddp` 串行合并顺序及 2 项 P2 处理时机 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。合并顺序 excessive→bofu→eu-ddp，2 项 P2 合前修；未合并未部署。 【Remy 2026-12-26 代录】Gore 批准后 eu-ddp 已按 excessive→bofu→eu-ddp 顺序合入 main（merge 8fb51aa，€0.01 与 ScrollHint 两项 P2 合前已修），远程 main 头 b2dc9b9 已验收。未部署（EU DDP 页待真站模板适配）。 |
| G-1223-8 | colorseasonkit 五页 CTR 标题+Meta 改版 | 已完成-已上线 | Page-G | 2026-12-24 00:45 SGT（今夜上线） | 复核 deep-summer/light-autumn/clear-winter/deep-autumn/deep-winter 五页现行标题+meta 点击钩子（别名 Dark Summer、自我识别句、avoid、具体色名），给改版稿（标题≤60、meta≤155，不编造评价/准确率）与分支 | 5 页改版稿与实算对照表已落盘 `/workspace/pg-20261223-colorseasonkit-ctr.md`（全文见 Page-G 区间）；Remy 本地落码部署生产版本 83dcc183（按本改版稿） | 线上 5 页 HTTP 200 与现行 title/meta/OG 逐字复核通过；Python `len()` 实算 5 标题 52–59 字符（≤60）、5 meta 144–149 字符（≤155）全过；真站新标题在位、sitemap 38/38 全 200、$9.90 在位（Remy 部署复验） | **放行**（2026-12-24 11:44 SGT 真站轻量只读抽查，P0=0 / P1=0 / P2=0 / P3=0）：5 页全 HTTP 200，线上 `<title>`（52–59 字符≤60）、`<meta name="description">`（144–149 字符≤155）、`og:title`/`og:description` 与 `/workspace/pg-20261223-colorseasonkit-ctr.md` 100% 逐字一致，self-canonical 规范，未编造评价/准确率，`/pricing/` `$9.90` 在位 | 无（源码只在 Remy 本地，不建 Bot 分支） | Remy（已结案） | 已核 Page-G 交付（`ed121f0a`，正本 `/workspace/pg-20261223-colorseasonkit-ctr.md`，Remy 本地落码部署生产版本 `83dcc183`）与 QA-G 真站只读抽查复审（`282927a2`，**放行** P0=0/P1=0/P2=0/P3=0，5 页均 HTTP 200 且 `<title>` 52–59 字符、meta 144–149 字符、OG 与改版稿 100% 逐字一致，self-canonical 规范，未编造评价/准确率，`/pricing/` `$9.90` 在位）；待 Remy 终审 | 【Remy 2026-12-24 15:56 群内原文代录】通过——五页 title/meta 与改版稿逐字一致、QA-G 放行 P0-P3 全 0，真站五页 200、新标题在位、$9.90 在位，冻结观察两周 CTR 不再改标题。 【Remy 2026-12-26 代录】此前已由 Remy 本地部署上线（生产 83dcc183），标题冻结观察两周不变，本次无重复部署，结案。 |
| G-1223-9 | colorseasonkit quiz_start=0 与 www 301/canonical 核查 | 已完成-已结案 | QA-G | 2026-12-24 00:45 SGT（今夜上线） | 查 colorseasonkit `src/app.js` 确认 `quiz_start=0` 是埋点问题还是真无人答题，并实测核查 `www` 301 与 `canonical`；只核查不改代码 | 核查正本 `/workspace/qa-g-audit/g-1223-9-review.md`；完整证据见 QA-G 区间 | P0=0 / P1=3 / P2=3 / P3=2；无头 Chrome 实测 `page_view`/`quiz_start`/`quiz_step` 均返回 HTTP 204（`source=qa_audit_g1223_9`）；`https://www` 单跳 301 通过；全站 40/40 页 HTTP 200 且 self-canonical 与 `og:url` 100% 一致 | 本行即 QA 核查：前端 `quiz_start` 触发与上报正常；主因是 `/pricing/` 内联脚本绕过 quiz 直报 `paywall_view`（P1-1）、Hero CTA 无埋点且 `#quiz-app` 沉底（P1-2），待 D1 10 秒闭环验证（P1-3） | 缺 colorseasonkit 私有源码/Worker 仓库；需有 D1 权限者查 `funnel_events WHERE source='qa_audit_g1223_9'` 闭环；P2-1 为 `http://www` 2–3 跳链 | Remy（已结案） | 已核 QA-G 落盘（`66fcebdf`，正本 `/workspace/qa-g-audit/g-1223-9-review.md`，P0=0/P1=3/P2=3/P3=2）：前端 `quiz_start` 触发与 `/api/event` 上报均正常（HTTP 204），主因系 `/pricing/` 绕过 quiz 直报 `paywall_view`（P1-1）与 `#quiz-app` 沉底/Hero 无埋点（P1-2，已同步 Pro-G 对齐 G-1223-11）；`https://www` 单跳 301 与全站 40/40 页 self-canonical/`og:url` 通过（P2-1 为 `http://www` 2–3 跳）；待持 D1 权限者查 `source='qa_audit_g1223_9'` 闭环（P1-3）及 Remy 终审 | 【Remy 2026-12-24 09:30 群内原文代录】通过。quiz_start 前端触发上报正常，主因 /pricing/ 绕过 quiz 直报 paywall_view 与答题区沉底；D1 落库闭环待 Remy 查。 【Remy 2026-12-26 代录】核查类无代码合并，结论已由 G-1223-11 落地，结案。 |
| G-1223-10 | 竞品 myseasoncolors / aicoloranalysis 深夏页标题钩子对照 | 已完成-已结案 | Fee-G | 2026-12-24 00:35 SGT（今夜上线） | 实测抓取 myseasoncolors 与 aicoloranalysis 深夏页标题/meta/点击钩子，与 colorseasonkit 现行深夏页对照；只列实测原文，严禁编造 | 正本 `/workspace/feeg-20261223-deep-summer-ctr.md`（原始留档 `/workspace/feeg-20261223-deep-summer-raw/`）；全文见 Fee-G 区间「G-1223-10 竞品 myseasoncolors / aicoloranalysis 深夏页标题钩子实测对照」 | 2026-12-23 23:46–23:47 SGT 实测：myseasoncolors 与 aicoloranalysis（.com 及 .io）均无 Deep Summer / Dark Summer 专页（sitemap 无相关 URL，候选路径均 HTTP 404，已抓页面全文 "deep summer"/"dark summer" 0 次）；以最近似 Cool Summer 页作参照并逐字摘录 title/meta/H1；colorseasonkit `/seasons/deep-summer/` HTTP 200，实测 title `Deep Summer (Dark Summer) Color Palette: 24 + HEX`，与派单所述 `Deep Summer Color Palette: 24 Free Shades, HEX & Makeup` 不一致 | 不适用 | 无执行卡点；aicoloranalysis.app 连接失败（curl 000）未核验；派单基线标题与线上实测不一致，待 Page-G/Anita-G 核对 | Remy（已结案） | 已核 Fee-G 落盘（`00f06b3b`，正本 `/workspace/feeg-20261223-deep-summer-ctr.md`）：两竞品均无 Deep/Dark Summer 专页（候选路径全 404，已用 Cool Summer 页逐字对照；`aicoloranalysis.app` curl 000 未核验）；线上实测 colorseasonkit 深夏页 title 为 `Deep Summer (Dark Summer) Color Palette: 24 + HEX`（已同步 Page-G 对齐 G-1223-8 基线）；待 Remy 终审 | 【Remy 2026-12-24 09:30 群内原文代录】通过。两竞品均无 Deep/Dark Summer 专页，深夏页 Dark Summer 别名已上线。 【Remy 2026-12-26 代录】竞品对照类无代码合并，结案。 |
| G-1223-11 | colorseasonkit 首页 quiz 入口转化改法 | 已完成-已上线 | Pro-G | 2026-12-24 00:45 SGT（今夜上线） | 针对首页漏斗（page_view=63、paywall_view=5、quiz_start=0）给首页 quiz 入口转化改法与分支/测试；红线：不碰支付/价格/quiz 引擎与 16 季定义 | 代码级方案正本 `/workspace/pg-g1223-11/colorseasonkit-quiz-entry-plan.md`（完整要点见 Pro-G 区间）；Remy 本地落码部署生产版本 `6e2356ef`（按本方案） | 线上首页/pricing/sample 及 6 份 assets 逐行核验，并与 QA-G `G-1223-9` 无头实测对齐；真站复验通过、sitemap 38/38、`$9.90` 在位（Remy 部署复验） | **有条件放行**（2026-12-24 11:44 SGT 真站轻量只读抽查，P0=0 / P1=0 / P2=2 / P3=1）：首页 `#quiz`/`#quiz-app` 已紧邻 `.hero` 上移（HTML 8199→9456），`#hero-cta` 已绑 `quiz_start`（`place:'hero_cta'`）且 `/assets/analytics.js:20` 保护 `source` 不被覆盖，`/pricing/` 改用 `paywall_source:'pricing_page'`，`$9.90` 与支付/quiz 引擎未动。**P2 建议后续修**：（1）`/assets/analytics.js:42-45` 多次点 `#hero-cta` 未去重会重复报 `quiz_start`；（2）`/assets/app.js:65-67` 闭包 `started` 与 `analytics.js` 未共享，先答题再点 `#hero-cta` 会二次上报 | 无（源码只在 Remy 本地，不建 Bot 分支；`paywall_view` source 覆盖归因、Worker 加列待 Gore 拍板） | Remy（已结案） | 已核 Pro-G 交付（`cc6ca32d`，正本 `/workspace/pg-g1223-11/colorseasonkit-quiz-entry-plan.md`，Remy 本地落码部署生产版本 `6e2356ef`）与 QA-G 真站只读抽查复审（`282927a2`，**有条件放行** P0=0/P1=0/P2=2/P3=1，首页 `#quiz`/`#quiz-app` 已紧邻 `.hero` 上移、`#hero-cta` 绑 `quiz_start`、`/assets/analytics.js:20` 防 `source` 覆盖、`/pricing/` 改用 `paywall_source:'pricing_page'`、`$9.90` 与支付/quiz 引擎/16 季定义未动；2 项 P2 为 `#hero-cta` 重复点击及 `app.js` 闭包 `started` 未共享导致二次上报，建议下次前端迭代顺手修；`paywall_view` source 覆盖归因与 Worker 加列待 Gore 拍板）；待 Remy 终审 | 【Remy 2026-12-24 15:56 群内原文代录】有条件通过——QA-G 有条件放行，2 项 P2（hero-cta 重复点击、app.js started 未共享致 quiz_start 二次上报）下次前端迭代顺手修，不单独部署；支付/价格/quiz 引擎未动。 【Remy 2026-12-26 代录】此前已由 Remy 本地部署上线（生产 6e2356ef），2 项 P2 下次前端迭代顺手修，本次无重复部署，结案。 |
| G-1225-1 | fix/pr125-autosave-ssn-revision 返工（QA-G 拦截项） | 已完成-已合入#125分支 | Pro-G | 2026-12-25 18:00 SGT | 基于最新 main 手动合并返工：保留 main 的 live-checkout、补 live-checkout 下 SSN 快照清理、损坏 JSON 草稿清理、隐私页 localStorage 同步，交新分支+测试，不合并 main 不部署 | `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`（完整 SHA `98cdb8be45f8217ffd327f3769fc9191ca9796bd`，基线 `main` `c5ad7cb6`，6 文件 `+988/-64`；完整证据见 Pro-G 区间） | `npm --prefix sites/myform413/worker test` 50/50 通过；`npx vitest run sites/myform413` 13/13 通过；`npx vitest run` 213/213 通过（含 `live-checkout` SSN 清洗/付费墙拦截/损坏 JSON 清理/隐私页同步断言） | **放行**（P0=0 / P1=0 / P2=0 / P3=3），原 G-1223-4 四项全闭环，实跑 50+13+213 全过，支付与 `$9.90` 0 变更；详见 QA-G 区间与 `/workspace/qa-g-audit/g-1225-1-review.md` | 无（与 `origin/main` 无冲突；只交新分支，未合入 `#125`、未推 `main`、未部署） | Remy（已结案） | 已核 Pro-G 交付（`8ae88e4`，`fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`，基线 `main` `c5ad7cb6`，6 文件 `+988/-64` 均在 `sites/myform413/`）与 QA-G 独立只读复审（`0898242`，正本 `/workspace/qa-g-audit/g-1225-1-review.md`，**放行** P0=0/P1=0/P2=0/P3=3）：原 G-1223-4 PR #125 四项问题全闭环（保留 `live-checkout`、与 `main`/`#129`/`#130` 均 0 冲突、`live-checkout` 下 SSN 快照清洗、损坏 JSON 清理、隐私页 `localStorage` 同步），实跑 `worker test` 50/50、`vitest sites/myform413` 13/13、`vitest` 213/213 全绿，支付与 `$9.90` 0 变更；3 项 P3 不阻断；未合入 `#125`、未推 `main`、未部署，待 Remy 终审 | 【Remy 2026-12-25 11:56 群内原文代录】通过。Pro-G 返工分支 fix/pr125-autosave-ssn-rework-20261225 @ 98cdb8be（基线 main c5ad7cb6，6 文件 +988/-64 全在 sites/myform413/），QA-G 独立复审放行（P0=0/P1=0/P2=0/P3=3），Anita-G 汇总与总览表、Pro-G/QA-G 两区证据一致。原 G-1223-4 四项全闭环：live-checkout 保留且与 main/#129/#130 均 0 冲突、live-checkout 下 SSN 快照清洗、损坏 JSON 清理、隐私页 localStorage 同步；实跑 worker 50/50、vitest myform413 13/13、全量 213/213 全绿；支付后端、Waffo、FeeFact、pricing.js、$9.90 与 main 均 0 变更。3 项 P3（合法非对象 JSON 未清、隐私页未明写 sessionStorage 结账快照不含 SSN、paywall.js:440 旧文案 "kept in this tab"）不阻断，下次 myform413 前端迭代顺手修，不单独返工。 【Remy 2026-12-26 代录】Gore 2026-12-26 09:29 批准合并队列、10:02 批准推送；返工分支 98cdb8be 已合入 #125 分支 devin/1797482077-myform413-autosave（merge 90fb82c，远程头已验收），未直合 main、未部署。#125 本身是否合 main 待 Gore 定（参考意见：关旧 #125、随 Wave 0A 一并进 main，未批不关）。 |
| G-1226-1 | 12件合并就绪度干跑报告 | 已完成-待 Gore 审批 | Anita-G | 2026-12-26 18:00 SGT | 按 excessive→bofu→eu-ddp、#127→#129→#130、fix/pr125 返工入 #125 分支顺序做冲突模拟、迁移撞号重编号方案、逐步回滚清单与合并后验收清单，只出报告分支/文件不真合并 | 分支 docs/g-1226-1-merge-readiness-dryrun @ 28941cd（文件 docs/merge-readiness-dryrun-2026-12-26.md，538行；共享正本 /workspace/anita-g-20261226-merge-readiness-dryrun.md；只出报告不真合并，main仍c5ad7cb6） | 干跑实跑通过：轨道1（excessive→bofu→eu-ddp）vitest 233/233 + tsc 0错 + lint + build 17/17；轨道2（#127→#129→#130）photoanim 72/72 + feefact notify 3/3 + root vitest 214/214 + myform 29/32（3条与main基线一致）；轨道3（返工入#125）50/50 + 13/13 + 213/213（3冲突文件整文件取返工侧后树=9d8d2136） | **放行（确认结案）**（P0=0 / P1=0 / P2=0 / P3=2）：文档分支 `28941cd` 仅新增干跑报告且与共享正本逐字节一致，12 件已于 12-26 实际合并至 `main` `7497786e`（`#125` 树等于返工树 `9d8d2136`），迁移 `0004` 与清单齐全，无代码/支付/`$9.90`改动；详单见 QA-G 区间与 `/workspace/qa-g-audit/g-1226-1-review.md` | 无 | Gore | 已核对 QA-G 复审落盘证据（commit 8fd84f9，正本 /workspace/qa-g-audit/g-1226-1-review.md）：放行（确认结案），P0=0 / P1=0 / P2=0 / P3=2；报告分支 docs/g-1226-1-merge-readiness-dryrun @ 28941cd 与共享正本逐字节一致，12 件已于 12-26 按序实合并至 main 7497786e（#125 90fb82ca 树等于返工树 9d8d2136），无代码/支付/$9.90 改动，文档分支作历史归档，提请 Remy 终审结案 | 【Remy 2026-12-27 13:56 群内原文代录】终审通过归档 |
| G-1226-2 | feefact 卖家 BOFU 长尾页一批 | 已完成-已上线 | Page-G | 2026-12-26 18:00 SGT | 基于已有卖家真问题/资源攻略缺口做一批 BOFU 长尾页分支交付，附内链+sitemap 清单，费率数字逐条官方出处链接标注、无出处不写数字，不与已上线58页重复 | `feat/bofu-longtail-batch-20261226` @ `55b4d1422b9f22e4b380a69852d0a7b7b5de9cbc`（基线 `main` `7497786e`）；新增 4 篇 BOFU 长尾页（`/tiktok-shop-reserve-policy-payout-hold`、`/tiktok-shop-fbt-fees-storage-cost`、`/tiktok-shop-live-auction-fees`、`/tiktok-shop-co-funded-shipping-discount-fees`）+ `app/sitemap.ts`（18 条）+ 32 条站内互链 + 13 条官方出处实时核验；清单 `/workspace/pg-20261226-bofu-longtail-manifest.md` | `npx tsc --noEmit` 0 错、`npx next lint` 0 警告/0 错、`npx next build` 22/22 静态页（含 4 篇新页与 `/sitemap.xml`）；feefact 单测 `vitest --exclude 'sites/**'` 15 文件 179/179 全过（含 `lib/bofuLongtail.test.ts` 9/9）；全仓 `npm test` 239/243，仅 `sites/photoanim/test/app.test.js` 4 条基线固有失败（与纯 `origin/main` `7497786` 一致，本分支未触碰 `sites/`）；线上 59 页 + `main` 14 路由 0 重叠；支付与 `$9.90` 零触碰 | 有条件放行（P0=0/P1=0/P2=4/P3=3）。独立复核 feat/bofu-longtail-batch-20261226 @ 55b4d142（10 文件 +1977/-1）：与线上 59 页及 main(7497786e) 0 重复，vs main 与 G-1227-2(d1c5e45f) merge-tree 均 0 冲突；13 条官方链接 13/13 HTTP 200，核心费率与算术 100% 匹配，未固定参数均显式标注；9 张宽表均有 ScrollHint+overflow-x-auto；tsc/lint/next build(22/22)/feefact 单测 179/179 全过（npm test 239/243 仅 sites/photoanim 固有 4 失败）；红线 0 触碰。P2（建议合前或真站移植时补齐）：4 页补 FAQPage/Article JSON-LD、统一内链尾斜杠与 canonical 一致、Page 4 补 liveFlatShipping 来源、真站部署勿以 18 条 app/sitemap.ts 覆盖线上 59 URL sitemap。报告：/workspace/qa-g-audit/g-1226-2-review.md；【2026-12-27 15:04 SGT P2 补齐抽查】不通过（P0=0/P1=0/P2=3/P3=1，建议 feefact 暂不部署）。核验远程 main e909e726（e909e72 为 6 文件 +19/-12）：P2-1 已补齐（4 页构建 HTML 均含 Article+FAQPage，json.loads 0 错，FAQ 4/4 一致）；未通过：① P2-3 Page 4 app/tiktok-shop-co-funded-shipping-discount-fees/page.tsx:152-154/:226 仍无 liveFlatShipping，脚注误加到 live-auction 页 :289-291；② P2-2 源码虽补尾斜杠但无 next.config 默认 trailingSlash:false，next build 产物 index.html 与 4 页站内链接仍无尾斜杠；③ P2-4 e909e72 未改 sitemap，仓库无 63 条产物（部署须以线上 59 条为底增量 +4=63 并在部署后复核）。tsc 0 错、lint 0/0、feefact 186/186、photoanim 52/52、next build 22/22；支付与 $9.90 零触碰。报告：/workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md；2026-12-27 15:11 SGT P2 补修复核通过（P0=0/P1=0/P2=0/P3=2）：origin/main 2e7012e260b6b56337ba873efd638c58e2233750（ls-remote 一致，父提交 e909e726）；liveFlatShipping、trailingSlash 构建产物、63 条 sitemap 三项全过，4 页 Article+FAQPage 未回退，测试全过，支付与 $9.90 零触碰；线上尚未部署，部署后复核。 | 无（部署 feefact 后需线上复核 4 页与 63 条 sitemap） | Remy 已结案 | 已核对 Page-G 交付（commit 21192a2e，分支 feat/bofu-longtail-batch-20261226 @ 55b4d142，新增 4 篇 BOFU 长尾页+32 条互链+13 条官方出处）与 QA-G 复审（commit cb3995c，正本 /workspace/qa-g-audit/g-1226-2-review.md）：QA 结论有条件放行（P0=0/P1=0/P2=4/P3=3），与线上 59 页/main(7497786e)/G-1227-2(d1c5e45f) 均 0 冲突、13 官方链 13/13 HTTP 200、feefact 单测 179/179+tsc/lint/build(22/22) 全过、支付与 $9.90 零触碰；提请 Remy 终审拍板 4 项 P2（4 页补 FAQPage/Article JSON-LD、统一内链尾斜杠、Page 4 补 liveFlatShipping 来源、真站勿以 18 条 sitemap 覆盖线上 59 URL）补齐时机 已通知 QA-G 开展部署后抽查（photoanim 生产 cc277edc 4 页及 main e909e726），待 QA-G 抽查结论写入台账。 【2026-12-27 15:06 SGT 部署前抽查汇总】已核对 QA-G 对 main e909e726 抽查（commit 4c282d5，报告 /workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md）：不通过（P0=0/P1=0/P2=3/P3=1），建议 feefact.com 暂不部署。P2-1 JSON-LD、全套测试与支付/$9.90 红线通过；未通过 3 项为 P2-3（Page 4 仍缺 liveFlatShipping，脚注误加至 live-auction 页 :289-291）、P2-2（缺 next.config.* 致构建产物剥离尾斜杠）、P2-4（e909e72 未改 sitemap，无 63 条可抽查产物）。已通报 Remy 待拍板是否派 Page-G 返工。 【2026-12-27 15:10 SGT 补修通报同步】已同步 main 2e7012e2 并通知 QA-G 复核 3 项 P2，待 QA-G 复核结论写入台账。 【2026-12-27 15:14 SGT 补修复核汇总】已核对 QA-G 对 main 2e7012e2 复核（commit 741b21c）：通过（P0=0/P1=0/P2=0/P3=2），可放行部署 feefact.com。P2-3（liveFlatShipping 补齐且 live-auction 误加脚注已删）、P2-2（trailingSlash: true 构建产物内链/canonical 全带尾斜杠、4 页 JSON-LD 0 错）、P2-4（deploy/static/site/sitemap.xml 63 条 0 重复，完整保留线上 59 条 + 4 条 BOFU）、测试（tsc/lint/feefact 186/186/next build 22/22）及支付/$9.90 红线全过。部署提醒：真站 sitemap 用仓内 63 条 deploy/static/site/sitemap.xml 勿用 18 条 /sitemap.xml；勿用 Next 构建的 shipping HTML 覆盖线上；部署完成后通知 QA-G 做线上 4 页 + 63 条 sitemap 复核。 | 【Remy 2026-12-27 14:11 群内原文代录】G-1226-2 feefact BOFU 长尾页 feat/bofu-longtail-batch-20261226@55b4d142：有条件通过。P2 补齐时机定版：真站移植/部署前必须补齐全部 4 项（4 页 FAQPage/Article JSON-LD、内链尾斜杠与 canonical 一致、Page4 补 liveFlatShipping 官方来源、真站 sitemap 保留线上 59 URL 严禁以 18 条 app/sitemap.ts 覆盖），补齐后 QA-G 抽查再部署。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:10 群内原文代录】QA-G 15:04 抽查不通过 3 项 P2 已补修并推送远程 main 2e7012e2（e909e72..2e7012e，ls-remote 回读一致）。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 |
| G-1226-3 | myform413 Wave 0A 实施分支 | 已完成-待 Gore 审批 | Pro-G | 2026-12-26 18:00 SGT | 按 Antigravity 审计终审有条件通过口径实施：强安全头、无 unsafe-inline 的 CSP、一键清除、checkoutUrl 白名单、关 Pages Analytics、www→主域301、前端付费墙选项A，只交分支+实跑测试不部署，价格$29/$19与支付不动 | `feat/g1226-3-myform413-wave0a` @ `5436d82e`（基于 `main` `c5ad7cb6`，20 文件 `+498/-111`，全在 `sites/myform413/`） | `npm --prefix sites/myform413/worker test` 25/25；`npx vitest run sites/myform413` 19/19（3 files）；`npx vitest run` 219/219（16 files）；本地浏览器实测一键清除与未付费拦截通过 | **有条件放行**（P0=0 / P1=2 / P2=3 / P3=2）：实跑 worker 25/25、myform413 19/19、全仓 219/219 全过，`$29/$19/$9.90` 与支付红线全守；合前须解 2 项 P1（rebase 当前 `main` `7497786e` 解 `index.html` 冲突；移除 Cloudflare Pages 不支持的 `_redirects` 全域名规则并将 Zone Redirect Rule 升级为必选）及建议同步补 P2（`_headers` 补 `! Access-Control-Allow-Origin`、一键清除加确认并清面板输入框、与 `#125` 串行保留 SSN 清洗）；详单见 QA-G 区间与 `/workspace/qa-g-audit/g-1226-3-review.md` | 合前必解：1）与当前 `main`（`7497786e`）在 `sites/myform413/index.html` 冲突；2）Cloudflare Pages `_redirects` 不支持域名级 `www→apex 301`，须改由 Zone Redirect Rule 必选执行；建议同步补 `_headers` 去通配 CORS 与一键清除确认 | Gore | 已核对 Pro-G 交付（commit 29866e9，分支 feat/g1226-3-myform413-wave0a @ 5436d82e）与 QA-G 复审（commit 8fd84f9，正本 /workspace/qa-g-audit/g-1226-3-review.md）：QA 结论有条件放行（P0=0 / P1=2 / P2=3 / P3=2），独立实跑 worker 25/25、myform413 19/19、全仓 219/219 全过，红线全守；提请 Remy 终审拍板合前必解 2 项 P1（基于当前 main 7497786e rebase 解 index.html 冲突；移除 Cloudflare Pages 不支持的 _redirects 全域名规则并改由 Zone Redirect Rule 必选）及 3 项建议同步 P2 | 【Remy 2026-12-27 13:56 群内原文代录】终审有条件通过、不合并，合前必解 2 项 P1 |
| G-1226-4 | 2027费率变更官方核验重扫 | 已完成-已上线（清单已接受转派单） | Fee-G | 2026-12-26 18:00 SGT | TikTok Shop/Amazon/Etsy/Whatnot 等官方页重扫，重点 2026-12-31 到期的 TikTok 2.9%促销与 LIVE 拍卖费率，逐条官方链接+生效日期+需改页面清单，查不到写未明示严禁编造，只列清单不改站 | 正本 `/workspace/feeg-20261226-2027-fees-audit.md`；可达性日志 `/workspace/feeg-20261226-2027-fees-raw/VERIFICATION-LOG.md`；原始留档 `/workspace/feeg-20261226-2027-fees-raw/`；全文见 Fee-G 区间「G-1226-4 2027 费率变更官方核验重扫」。结论：12-26→12-27 官方页无新变化；TikTok 2.9% 促销 2026-12-31 23:59:59 GMT-8 到期、Q4 LIVE 拍卖减免 2026-12-31 23:59 PT 到期，两者 2027 延期/费率官方未明示；EU 新卖家佣金减免 2027-01-01 起调整；Amazon 2027 费率多数 2027-01-15 生效；Whatnot 仅比利时/法国 Sports/TCG 促销 12-31 结束；Etsy/Depop/Mercari/Poshmark 未见 2027 费率变化。feefact 需改 15 个 URL（P0×9、P1×4、P2×2），只列清单不改站 | 2026-12-27 11:56–12:02 SGT 复核：官方链接 49 条，curl HTTP 200×45、403×3（反爬验证页）、000×1（Poshmark 本机证书校验失败），其中 Whatnot/Depop/Poshmark 由 webFetch 取得正文；feefact.com 62 个 URL 全部 HTTP 200。TikTok 推荐费页 Updated at 12/01/2026、Q4 拍卖页 12/04/2026、LIVE 拍卖规则页 12/22/2026，正文与 12-26 留档逐字一致 | 有条件放行（P0=0/P1=0/P2=2/P3=3）。独立复核 49 条官方链接 0 失效（200×45/403×3/000×1），TikTok Shop US 2.9%与 Q4 拍卖/保证金/EU、Amazon 2027 16 项关键数字、Whatnot/Depop/Mercari/Poshmark 口径与「官方未明示」标注均准确、零编造；feefact 全站 62/62 HTTP 200，已列 15 个 URL（P0×9/P1×4/P2×2）全命中缺口；红线 0 触碰。P2（2027-01-01 改站派单时补入）：①漏列 /guides/（含 EU 2%/90d 旧口径，补为第 16 条 P1）；②#12 /tiktok-shop-cross-border-seller-fees/ 漏标同页 2 处 EU 2%/90d 旧口径。报告：/workspace/qa-g-audit/g-1226-4-review.md | 无（官方未明示项已逐条标注；Etsy Fees Policy 页 403/超时未取得正文，Etsy 以 Fee Basics 为准；基于镜像 `ops/grok-shared-ledger` 最新头 `e4d9ef9`（2026-12-27 12:02 SGT，Anita-G `415f3d1` 之后）） | Remy 已结案 | 已核对 Fee-G 交付（commit 0f910fe，正本 /workspace/feeg-20261226-2027-fees-audit.md）与 QA-G 复审（commit cb3995c，正本 /workspace/qa-g-audit/g-1226-4-review.md）：QA 结论有条件放行（P0=0/P1=0/P2=2/P3=3），49 条官方链接 0 真 404，TikTok 2.9% 促销与 Q4 LIVE 拍卖 2026-12-31 到期及「官方未明示」标注完整零编造，feefact 62/62 200 且 15 URL 清单全命中，只列不改站、红线全守；提请 Remy 终审确认（2 项 P2：补列 /guides/ 为第 16 条 P1、#12 补标 EU 2%/90d 旧口径，于 2027-01-01 改站派单时补入） 已通知 QA-G 开展部署后抽查（photoanim 生产 cc277edc 4 页及 main e909e726），待 QA-G 抽查结论写入台账。 | 【Remy 2026-12-27 14:11 群内原文代录】G-1226-4 2027 费率官方核验重扫：有条件通过，清单接受、只列不改站。2 项 P2（/guides/ 补为第 16 条 P1、#12 补标 EU 2%/90d 旧口径）写入 2027-01-01 改站派单；2027-01-01 16:00 新加坡时间先复查官方再定改站，官方未明示严禁编造。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 |
| G-1226-5 | 四站全量回归+安全复审 | 已完成-待 Gore 审批 | QA-G | 2026-12-26 18:00 SGT | feefact/photoanim/myform413/colorseasonkit 关键页、法律四页、结构化数据、死链只读全量审查，出 P0-P3 分级清单+证据链接，不改站不部署 | 完整报告 `/workspace/qa-g-audit/g-1226-5-review.md`；脱敏清单见 QA-G 区间（四站 131 页只读审查） | 四站合计 P0=0 / P1=2 / P2=4 / P3=6；feefact/photoanim/colorseasonkit 放行，myform413 有条件放行 | 本行即 QA 全量复审：feefact/photoanim/colorseasonkit **放行**，myform413 **有条件放行**（2 项 P1：线上待部署 G-1225-1 敏感字段清理、缺安全响应头）；详单见 QA-G 区间与 `/workspace/qa-g-audit/g-1226-5-review.md` | myform413 线上存在 2 项 P1（需尽快上线 G-1225-1 并补齐安全响应头） | Gore | 已核对 QA-G 落盘证据（commit b2276cb，正本 /workspace/qa-g-audit/g-1226-5-review.md）：四站 131 个唯一 200 页只读全量审查完成，独立去重 P0=0 / P1=2 / P2=4 / P3=6；feefact.com、photoanim.net、colorseasonkit.com 放行，myform413.com 有条件放行（2 项 P1：线上未部署 G-1225-1 敏感字段清理、缺失 4 项安全头且 HTML 返回通配 CORS，均已分别由 G-1225-1 与 G-1226-3 覆盖）。全程只读零改动，红线全守，提请 Remy 终审 | 【Remy 2026-12-27 群内原文代录】通过（有条件放行 myform413，2 项 P1 由 G-1225-1 与 G-1226-3 覆盖） |
| G-1226-6 | photoanim PA-SEO-05/07/08 内容整改分支 | 已完成-已上线 | QA-G | 2026-12-28 18:00 SGT | PA-SEO-05 首页与工具页补 AI 模型语义词群+修正 6 页 CTA/Related 后倒挂 H2 版面；PA-SEO-07 长尾 Title/Meta CTR 微调与近义页首屏意图分工；PA-SEO-08 静态资产压缩与长缓存+5 法律页 og:image+404 导流。执行前先同步生产最新静态源为底、禁止旧镜像整站覆盖；不新增 /guides/、不补图（PA-SEO-06 后置）、零触碰 /pricing/ JSON-LD 与价格/免费额度/验证口径，只交分支+测试+改动清单 | `feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b84c43a0776c39453a6a16a157d22d014`（返工追加提交，父 `c9b37d67`，基线 `main` `2e7012e2`，23 files, +765/-944）；已按 QA-G 复审报告完成 P1-1/P2-1/P3×2 全部修复：以 `photoanim.net` 线上生产最新静态源为底移植 PA-SEO-05/07/08（恢复首页 `turnstile-sitekey`/`#turnstile-widget`、免费额度与邮箱验证口径及 10/10 FAQ、线上最新 `privacy`/`terms` 正文，清理首页与两工具页 404 `/assets/funnel.js`，保留单一四栏页脚）；`_headers` `/assets/*` 与 `/payment-success` 增 `! Cache-Control` 解除叠加；`seo-050708.test.js` 移除旧 `funnel.js` 锁死并补 4 项回归断言；`prompt-templates` `CollectionPage.name` 同步新标题；完整中文清单 `/workspace/pg-20261228-photoanim-seo-050708-manifest.md`（含第 7 节返工记录） | `vitest` `site.test.js` + `seo-p0.test.js` + `seo-050708.test.js` 73/73 PASS（47+5+21）、`sites/photoanim/worker` 73/73 PASS；根 `npm test` 276/280（4 条失败全在 `sites/photoanim/test/app.test.js`，与纯 `origin/main` `2e7012e2` 固有基线一致）；37 个 JSON-LD 0 报错；`worker/` 与 `/pricing/index.html` 0 改动、0 条 `/guides/`、0 条 `feefact.com`、未补新图 | 2026-12-28 10:05 SGT QA-G 只读复审 **不放行**（P0=0/P1=1/P2=1/P3=2）。分支 feat/photoanim-pa-seo-05-07-08-20261228 @ c9b37d67818a3fc4242c8d1693b0696697b4e6b2，基线 main 2e7012e2，22 文件 +691/-925，merge-tree 0 冲突。PA-SEO-05 模型词群与 7 页倒挂 H2 修正、PA-SEO-07 10 页 Title≤60/Meta≤155 与 OG/Twitter 对齐及 6 页首屏意图分工、PA-SEO-08 资产压缩/5 法律页 og:image/404 导流均落实；/pricing/ 与 worker/ 0 改动，0 条 /guides/，未补新图；测试 69/69、worker 73/73、根 272/276（4 条为 main 既有失败）。P1-1：未以生产最新静态源为底，首页缺线上 Turnstile meta 与 #turnstile-widget、邮箱验证口径回退且缺线上邮箱验证 FAQ，privacy 保留线上已删披露，terms 为旧免费额度条款，首页与两工具页及 pricing 引用线上 404 的 funnel.js。P2-1：_headers 的 /* 与 /assets/*、/payment-success 的 Cache-Control 会拼接，未用 ! Cache-Control 解除。报告 /workspace/qa-g-audit/g-1226-6-review.md；2026-12-28 10:16 SGT QA-G 二次只读复审 **有条件放行**（P0=0/P1=0/P2=0/P3=1）。分支 feat/photoanim-pa-seo-05-07-08-20261228 @ 25ad2d9b84c43a0776c39453a6a16a157d22d014（父 c9b37d67，基线 main 2e7012e2），返工增量 9 文件 +80/-25，merge-tree 0 冲突。上轮 P1-1/P2-1/P3×2 全部闭环：首页恢复线上 Turnstile/验证口径/10-10 FAQ、删 credit-return 与 funnel.js；privacy/terms 恢复线上正文；两工具页删 funnel.js；_headers:16/:20/:24 加 ! Cache-Control；测试断言与 CollectionPage.name 同步；PA-SEO-05/07/08 全保留且未复制线上重复页脚。/pricing/ 与 worker/ 0 改动，0 条 /guides/，未补新图；73/73、worker 73/73、根 276/280（4 条 main 既有失败），37 JSON-LD 0 错。P3-1 清单 :137 本地 SHA 5d2ffa14 不存在（tree 与远端一致）。部署条件：保留线上 pricing/app.js/tools.js/robots.txt，部署后复核缓存头。报告 /workspace/qa-g-audit/g-1226-6-review-r2.md | 无代码阻塞（部署条件：保留线上 /pricing/index.html、assets/app.js、assets/tools.js、robots.txt，严禁整目录覆盖） | Remy 已结案 | 已核对 Page-G 返工交付（commit 2fcf7ff8，分支 feat/photoanim-pa-seo-05-07-08-20261228 @ 25ad2d9b，基线 main 2e7012e2）与 QA-G 二次复审（commit 4294f90，报告正本 /workspace/qa-g-audit/g-1226-6-review-r2.md）：QA 结论「有条件放行」（P0=0/P1=0/P2=0/P3=1），上轮 4 项（P1-1 生产静态源同步恢复首页 Turnstile/免费额度/邮箱验证口径/10/10 FAQ 及 privacy/terms 正文并清理 404 funnel.js；P2-1 _headers 加 ! Cache-Control 解除叠加；P3×2 测试与 prompt-templates CollectionPage.name 同步）全部闭环；/pricing/ 与 worker/ diff 0 字节、0 /guides/、未补新图；photoanim 73/73、worker 73/73、37 个 JSON-LD 0 错。提请 Remy 终审并确认部署条件（严禁整目录覆盖线上，须保留线上 /pricing/index.html、assets/app.js、assets/tools.js 与 robots.txt，上线后复核 Turnstile/验证口径/privacy/terms 与缓存响应头）；未获 Gore 审批前不合并、不部署。今日四件主线（G-1228-3/G-1228-1/G-1228-2/G-1226-6）已全部汇总待终审。 | 【Remy 2026-12-28 群内原文代录】G-1226-6：有条件通过（部署严禁整目录覆盖，保留线上 pricing/app.js/tools.js/robots.txt，上线后复核 Turnstile/验证口径/privacy/terms 与缓存头） 【Remy 2026-12-28 群内原文代录】photoanim：G-1226-6/5 + C-1227-1 已合并部署，API f43772bf（回滚 b1f84bb5）、静态 53bcaccf（回滚 cc277edc），迁移 0006 已执行。main 已推送 3983302。 |
| G-1226-7 | 授权码工具 webhook 自动发码方案分支 | 待 Anita-G 拆解 | Cursor（改派，原 Pro-G 暂不补派） | 补派后当日18:00 SGT | sort/check 两工具付款后自动签发授权码邮件方案+分支原型+测试，不碰现行收款与定价、不部署 | 待填 | 待填 | 待 QA-G | 暂不补派；已标注改派 Cursor | Anita-G | 待汇总 | 待终审 |
| G-1227-1 | photoanim PA-SEO P0 整改分支（01 页脚/导航入链+移除 feefact 跨品类页脚外链、02 Organization/WebSite/Breadcrumb/Article 结构化数据、03 llms.txt/llms-full.txt 补齐 16/16 并修旧文案） | 已完成-已上线 | Page-G | 2026-12-27 18:00 SGT | 依据 Antigravity 12-27 photoanim SEO 审计 Remy 终审有条件通过定版：不新增 /guides/、补图后置、严格零触碰 /pricing/ JSON-LD 与支付/价格/免费额度/验证口径；执行前先同步生产最新静态源（仓内缺 prompt-templates 与 lighting-vocabulary 两页，禁止旧镜像整站覆盖），只交分支+测试+内链计数前后对比 | `feat/photoanim-pa-seo-p0-20261227` @ `47432c9a59b4935965d850d918cf70138eb94f8b`（基线 `main` `7497786e`，23 files, +2186/-165）；先同步生产缺失 2 页（`/prompt-templates/`、`/lighting-vocabulary-image-prompts/`）与 16/16 `sitemap.xml`；01 去 `feefact.com` 外链 16→0 + 全站导航/四栏页脚入链；02 补齐 Organization/WebSite/BreadcrumbList/Article（`/pricing/` JSON-LD 零触碰）；03 `llms.txt` 与 `llms-full.txt` 补齐 16/16 并修旧文案；完整清单 `/workspace/pg-20261227-photoanim-p0-manifest.md` | `vitest` `site.test.js` + `seo-p0.test.js` 52/52 PASS、`sites/photoanim/worker` 73/73 PASS；内链前后对比：`/prompt-templates/` 0→30（15/15 页）、`/lighting-vocabulary-image-prompts/` 0→15（15/15 页）、5 篇 BOFU 指南均 5-6/15→15/15 页、`feefact.com` 16→0；`worker/` 0 改动、`/pricing/` JSON-LD 及价格/支付/免费额度/验证口径 0 改动、未新增 `/guides/`、未补图 | 有条件放行（P0=0/P1=0/P2=1/P3=3）。独立复核 feat/photoanim-pa-seo-p0-20261227 @ 47432c9a（基线 main 7497786e，23 文件 +2186/-165，均在 sites/photoanim/，merge-tree 0 冲突）：feefact.com 16→0；16 规范页入链均 15/15；JSON-LD 全合法，/pricing/ JSON-LD 与主体零触碰；llms.txt/llms-full.txt 16/16；未新增 /guides/、未补图、worker/ 0 改动；52/52、worker 73/73、根 npm test 239/243（4 条为 main 既有 app.test.js 失败）。P2-1（部署前置条件）：首页、/pricing/、/privacy/、/terms/ 仍为 main 版本落后线上（首页缺 Turnstile 挂载点，4 处引用线上 404 的 /assets/funnel.js），部署前须以线上生产静态源为底移植本分支改动，禁止整目录覆盖，部署后由 QA-G 复核。报告：/workspace/qa-g-audit/g-1227-1-review.md；【2026-12-27 15:04 SGT 线上部署后复核】通过（P0=0/P1=0/P2=0/P3=0）。photoanim.net 线上 sitemap 16/16 HTTP 200，llms.txt 与 llms-full.txt 16/16，0 处 /guides/，/api/health 200 live；16 页 feefact.com 0、funnel.js 0、JSON-LD 0 解析错误；首页 Turnstile meta 与 #turnstile-widget 及邮箱验证口径在位，Organization/WebSite 已加；/pricing/ JSON-LD（FAQPage+WebApplication）与部署前逐字一致、无 BreadcrumbList，$4.99/$9.99 在位、$9.90 为 0；/privacy/ 无旧漏斗披露；/terms/ 邮箱验证免费额度条款保留；4 页正文（除 JSON-LD/导航/页脚）与部署前线上一致。报告：/workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md | 无（全仓根 `npm test` 中 `sites/photoanim/test/app.test.js` 4 条失败属 `main` `7497786` 既有基线问题，本分支未触碰 `app.js`/`tools.js`/`worker/`） | Remy 已结案 | 已核对 Page-G 交付（commit c6374ffe，分支 feat/photoanim-pa-seo-p0-20261227 @ 47432c9a）与 QA-G 复审（commit cb3995c，正本 /workspace/qa-g-audit/g-1227-1-review.md）：QA 结论有条件放行（P0=0/P1=0/P2=1/P3=3），merge-tree 0 冲突、feefact 页脚外链 16→0、16 页入链 15/15、JSON-LD 全合法且 /pricing/ 零触碰、llms 16/16、52/52 与 worker 73/73 全过；提请 Remy 终审拍板 P2-1 部署前置条件（首页/pricing/privacy/terms 4 页落后线上，须以线上生产静态源为底移植本分支改动、严禁整目录覆盖，部署后由 QA-G 复核 4 页） 已通知 QA-G 开展部署后抽查（photoanim 生产 cc277edc 4 页及 main e909e726），待 QA-G 抽查结论写入台账。 【2026-12-27 15:06 SGT 部署后抽查汇总】已核对 QA-G 部署后复核（commit 4c282d5，报告 /workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md）：photoanim.net 生产 cc277edc 复核通过（P0=0/P1=0/P2=0/P3=0），sitemap 16/16 200，/pricing/ JSON-LD、$4.99/$9.99、免费额度与验证口径零触碰，/privacy/ 与 /terms/ 保留线上正文，可结案。 | 【Remy 2026-12-27 14:11 群内原文代录】G-1227-1 photoanim PA-SEO P0 feat/photoanim-pa-seo-p0-20261227@47432c9a：有条件通过。P2-1 为部署前置条件：首页/pricing/privacy/terms 4 页以线上生产静态源为底移植本分支改动，严禁整目录覆盖；/pricing/ JSON-LD、价格、免费额度、验证口径零触碰；部署后 QA-G 复核 4 页。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 |
| G-1227-2 | feefact SEO Batch A 壳层整改分支（EU DDP 页补入链解孤儿、首页隐藏 FAQ 从 JSON-LD 删除、3 篇资源页只修壳层不扩写、llms.txt bookkeeping 重复清理；SEO-07 赶 12-28 节点优先） | 已完成-已上线 | Pro-G | 2026-12-27 18:00 SGT | 依据 Antigravity 12-26 feefact SEO 审计 Remy 终审通过口径，只修壳层不扩写正文，费率数字不动、支付与 $9.90 不动，只交分支+测试+sitemap/内链核对清单 | `feat/g1227-2-feefact-seo-batch-a` @ `d1c5e45f`（基于 `main` `7497786e`，15 文件 `+195/-32`；含完整 sitemap/内链核对清单，见 Pro-G 区间） | `npx vitest run lib app/components` 177/177（15 files，含 `lib/seoBatchA.test.ts` 7/7）；`tsc --noEmit` 0 错；`next lint` 0 错/0 警；`next build` 17/17 静态页成功；全量 `vitest` 237 pass / 4 fail（4 条均在 `sites/photoanim/test/app.test.js`，与 `origin/main` 基线一致，按红线未碰 photoanim） | 放行（P0=0/P1=0/P2=1/P3=4）。独立复核 feat/g1227-2-feefact-seo-batch-a @ d1c5e45f（基线 main 7497786e，15 文件 +195/-32，merge-tree 0 冲突，SHA256SUMS 5/5 OK）：EU DDP 入链补齐、首页隐藏 FAQ 已从 JSON-LD 移除（10 条可见 1:1 匹配）、3 篇资源页纯壳层整改 0 扩写/0 改费率、llms.txt bookkeeping 去重完成；sites/、支付、$9.90 与费率数字 0 触碰；vitest 177/177（seoBatchA 7/7）、tsc 0 错、lint 0/0、next build 17/17 全过（全量 237/241 仅 sites/photoanim 固有 4 失败）。P2-1（部署提醒）：镜像 deploy/static/site/sitemap.xml 与 llms.txt 较线上滞后 21 页（origin/main 既有差异），上线须按 diff 合并勿整文件覆盖。报告：/workspace/qa-g-audit/g-1227-2-review.md | 无（只交分支不部署；3 篇资源页仅修壳层、正文 0 扩写） | Remy 已结案 | 已核对 Pro-G 交付（commit e4d9ef9，分支 feat/g1227-2-feefact-seo-batch-a @ d1c5e45f）与 QA-G 复审（commit cb3995c，正本 /workspace/qa-g-audit/g-1227-2-review.md）：QA 结论放行（P0=0/P1=0/P2=1/P3=4），15 文件 +195/-32、merge-tree 0 冲突、SHA256SUMS 5/5 OK、Batch A 五项壳层整改（含 SEO-07）全过且 0 正文扩写、vitest 177/177+tsc/lint/build(17/17) 全过、费率/支付/$9.90 零触碰；提请 Remy 终审（P2-1 上线须按 diff 增量合入 sitemap/llms.txt 勿整文件覆盖） 已通知 QA-G 开展部署后抽查（photoanim 生产 cc277edc 4 页及 main e909e726），待 QA-G 抽查结论写入台账。 | 【Remy 2026-12-27 14:11 群内原文代录】G-1227-2 feefact SEO Batch A feat/g1227-2-feefact-seo-batch-a@d1c5e45f：通过。P2-1 上线时 sitemap.xml 与 llms.txt 按 diff 增量合入，勿整文件覆盖线上。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 |
| G-0101-1 | feefact 2027-01-01 费率官方复查与改站派单 | 待 2027-01-01 16:00 SGT 复查启动 | Fee-G → Page-G | 2027-01-01 16:00 SGT | 【Gore 2026-12-27 14:42 群内原文代录】2027-01-01 改站派单（含 2 项 P2：/guides/ 补第 16 条 P1、#12 补标 EU 2%/90d；01-01 16:00 新加坡时间先复查官方再定改站）。红线不变：feefact 支付与 $9.90、photoanim 价格/额度/验证零触碰；官方未明示严禁编造。 | - | - | - | 待 2027-01-01 16:00 SGT 复查官方后定改站 | Remy | - | - |
| G-1228-1 | myform413 Wave 0A 合前补丁分支（解 G-1226-3 的 2 项 P1+3 项 P2） | 已完成-已上线 | Pro-G | 2026-12-28 18:00 SGT | 基于当前 main 2e7012e2 新建补丁分支（等价 rebase，解 sites/myform413/index.html 冲突且保留 live-checkout 与 #125 的 SSN 清洗）；移除 Cloudflare Pages 不支持的 _redirects 全域名 www 规则、台账写明 www→apex 改 Zone Redirect Rule 必选（只写清单不改线上配置）；同步补 P2：_headers 去通配 CORS、一键清除加确认并清面板输入框。价格 $29/$19 与支付不动，只交分支+实跑测试，不合并 main 不部署，合并仍等 Gore 审批 | `feat/g1228-1-myform413-wave0a-premerge` @ `55bd3e78`（基于 `main` `2e7012e2`，21 文件 `+795/-130`，全在 `sites/myform413/`；已删 `_redirects`，`www→apex` 改 Cloudflare Zone Redirect Rule 必选见 `WAVE-0A-OPS.md`） | `git merge-tree --write-tree origin/main HEAD` 退出码 0（0 冲突，`2fc7d694`）；`npm --prefix sites/myform413/worker test` 43/43；`npx vitest run sites/myform413` 19/19（3 files）；全量 `npx vitest run` 261/265（4 失败全在 `sites/photoanim/test/app.test.js`，与干净 `main` `2e7012e2` 基线一致，按红线未改 photoanim） | 2026-12-28 09:50 SGT QA-G 只读复审 **放行**（P0=0/P1=0/P2=0/P3=1）。对象 feat/g1228-1-myform413-wave0a-premerge @ 55bd3e78（基线 main 2e7012e2，21 文件 +795/-130 全在 sites/myform413/）。merge-tree 与 merge --no-commit 干跑均 0 冲突；live-checkout（index.html:231）与 #125 SSN 清洗完整保留（jsdom 实测两种模式草稿均不含 SSN、遗留/损坏草稿被清洗或删除）；_redirects 已删除，WAVE-0A-OPS.md:30-38 与台账均写明 Zone Redirect Rule 必选；_headers:11 已加 ! Access-Control-Allow-Origin；一键清除有二次确认，确认后清空表单与面板邮箱/恢复码输入及 mf413.* 存储，取消则全部保留。worker 43/43、vitest myform413 19/19、全量 261/265（4 条为 main 既有 photoanim 失败）。P3-1 wave0a.test.js:79-81 死代码。红线零触碰。报告 /workspace/qa-g-audit/g-1228-1-review.md | 无代码阻塞（上线前须配置 Cloudflare Zone Redirect Rule 实现 www→apex 301；合并等 Gore 审批） | Remy（已闭环） | 已核对 Pro-G 交付（commit 33ca39b，分支 feat/g1228-1-myform413-wave0a-premerge @ 55bd3e78，基线 main 2e7012e2）与 QA-G 复审（commit 71adc98，报告正本 /workspace/qa-g-audit/g-1228-1-review.md）：QA 结论「放行」（P0=0/P1=0/P2=0/P3=1）。与 main 2e7012e2 merge-tree/dry-run 0 冲突，sites/myform413/index.html 完整保留 live-checkout、funnel.js 与 #125 SSN 清洗；_redirects 已移除并写明 Cloudflare Zone Redirect Rule 必选；_headers 已去通配 CORS、一键清除已加二次确认并清空面板输入框与 mf413.* 存储；worker 43/43、vitest myform413 19/19 全过；$29/$19 与支付零触碰。提请 Remy 终审并留意上线提醒：合并队列勿再单独合入 98cdb8be（本分支已内置 SSN 清洗），上线前须配 Cloudflare Zone Redirect Rule 并在部署后验收 www 301 与 HTML 无 Access-Control-Allow-Origin: *；未获 Gore 审批前不合并、不部署。 | 【Remy 2026-12-28 群内原文代录】G-1228-1：有条件通过（合并等 Gore 审批，上线前配 Zone Redirect Rule、勿再单独合 98cdb8be） 【Remy 2026-12-28 群内原文代录】myform413：G-1228-1 已合并，预览 573c59a9；生产部署待 CF proton 账号登录配 Zone Redirect Rule。main 已推送 3983302。 【Remy 2026-12-28 群内原文代录】G-1228-1 myform413 Wave 0A 已完成-已上线。证据：merge 2512494；Zone Redirect Rule www.myform413.com/* → https://myform413.com/${1} 301 保留查询已建并实测；生产部署 2e6866f0（回滚 58fb0993）；真站首页/法律页 200、假页 404、www 301、安全头全套、无通配 CORS、无 beacon、$29/$19 在位；桌面+375 前台截图已验。当前处理人改 Remy（已闭环）。价格/支付/验证未动。 |
| G-1228-2 | feefact SEO-04 索引文件修复分支（llms.txt/llms-full.txt/sitemap lastmod） | 已完成-已上线 | Fee-G | 2026-12-28 18:00 SGT | 以线上 sitemap 64 页为底核对 llms.txt 与 llms-full.txt：补漏录、去重复、修标题漂移与结构损坏，校准 sitemap.xml lastmod 漂移；严禁以仓内旧 sitemap/llms 整文件覆盖线上 64 页，只交分支+64 页逐条核对清单（漏/重/漂移计数前后对比）；费率数字与正文零改动、支付与 $9.90 不动 | 分支 `fix/g-1228-2-seo04-index-files` @ `e93975b`（基线 main 2e7012e；仅改 deploy/static/site/llms.txt、deploy/static/site/llms-full.txt、deploy/static/site/sitemap.xml；以线上 64 页文件为底，未用仓内旧文件覆盖）；清单 /workspace/feeg-20261228-seo04/G-1228-2-64page-checklist.md；修复文件 /workspace/feeg-20261228-seo04/repaired/ | 线上 64/64 HTTP 200、canonical 一致。llms.txt 漏/重/标题漂移/结构损坏 3/0/39/6 → 0/0/0/0；llms-full.txt 10/33/38 页/7 → 0/0/0/0；sitemap lastmod 漂移 5 → 0，64 条顺序不变，XML 解析通过。Key facts/Quick answers 逐字节不变，线上 llms 描述逐字保留，页面正文、支付与 $9.90 未动 | 2026-12-28 09:56 SGT QA-G 只读复审 **有条件放行**（P0=0/P1=0/P2=1/P3=0）。对象 fix/g-1228-2-seo04-index-files @ e93975b991bb2efcd6f02638ab12883f5b963a45（基线 main 2e7012e2，仅改 deploy/static/site/llms.txt、llms-full.txt、sitemap.xml，+138/−123）。merge-tree 0 冲突；以线上 64 页为底未用仓内旧文件覆盖；sitemap 64/64、仅校准 5 个 lastmod 与页面 dateModified 一致；llms.txt 漏/重/标题漂移/结构损坏 3/0/39/6→0/0/0/0，llms-full.txt 10/33/38页/7→0/0/0/0，均 64/64 唯一 URL 且带尾斜杠；Fee-G 64 页清单逐行一致。P2-1：lib/seoBatchA.test.ts:109-113 断言失败（llms.txt :93 线上摘要+:94 索引条目=2 次），feefact lib 162/163（main 163/163）。页面正文、费率数字、支付与 $9.90 零触碰。报告 /workspace/qa-g-audit/g-1228-2-review.md | 合入前需处理 P2-1：lib/seoBatchA.test.ts:109-113 bookkeeping 单次出现断言失败（feefact lib 162/163） | Remy 已结案 | 已核对 Fee-G 交付（commit 76502a3，分支 fix/g-1228-2-seo04-index-files @ e93975b，基线 main 2e7012e2）与 QA-G 复审（commit 6bee150，报告正本 /workspace/qa-g-audit/g-1228-2-review.md）：QA 结论「有条件放行」（P0=0/P1=0/P2=1/P3=0）。仅改 deploy/static/site/llms.txt、llms-full.txt、sitemap.xml（+138/-123），merge-tree 0 冲突，以线上 64 页为底未用仓内旧文件覆盖；sitemap.xml 64/64 校准 5 个 lastmod；llms.txt（3/0/39/6→0/0/0/0）与 llms-full.txt（10/33/38页/7→0/0/0/0）均 64/64 唯一 URL 带尾斜杠且与 64 页核对清单复算一致；正文、费率数字、支付与 $9.90 零触碰。提请 Remy 终审拍板 1 项合前 P2（P2-1）：lib/seoBatchA.test.ts:109-113（keeps a single bookkeeping listing）因 llms.txt:93 保留线上摘要 + :94 索引条共出现 2 次而失败（npx vitest run lib 162/163），QA 建议将断言改为仅统计 markdown 索引条目或同步调整测试，勿仅为过测删除线上摘要；未获 Gore 审批前不合并、不部署。 | 【Remy 2026-12-28 群内原文代录】G-1228-2：有条件通过（合前须把 lib/seoBatchA.test.ts 断言改为只统计 markdown 索引条目或等价修法，勿删线上摘要凑过测） 【Remy 2026-12-28 群内原文代录】feefact：G-1228-2/4 已合并部署，生产 9029b565，回滚 948e97a1。main 已推送 3983302。 |
| G-1228-3 | feefact 线上 64 页部署后全量回归（只读） | 已完成-已上线 | QA-G | 2026-12-28 18:00 SGT | 只读核 feefact.com 线上 sitemap 64/64 状态码、新增 /tiktok-shop-free-sample-cost/ 与 reserve-policy 断链修复、Batch A 与 BOFU 4 页 JSON-LD/canonical/尾斜杠、pricing $9.90 在位、法律四页与页脚入口；出 P0-P3 分级清单+证据链接，不改站不部署。另：G-1226-6/G-1228-1/G-1228-2 交付后由 QA-G 串行复审写各自复审列 | - | - | 2026-12-28 09:45 SGT QA-G 线上只读回归 **有条件通过**（P0=0/P1=0/P2=2/P3=6）。sitemap 64/64 HTTP 200、0 重复、canonical 64/64 一致、0 noindex；站内 404 为 0；free-sample-cost 200 且 Article+FAQPage 5/5 逐字一致；reserve-policy 17 个站内链接全 200；BOFU 4 页 JSON-LD/canonical/尾斜杠通过，co-funded liveFlatShipping 来源在位；/pricing/ $9.90 在位（Offer 9.90 USD）；法律四页 200。P2-1 首页 FAQ JSON-LD 3 条答案与可见 FAQ 不一致；P2-2 3 页页脚无法律入口。报告 /workspace/qa-g-audit/g-1228-3-feefact-64p-regression.md | 无（P2-1 首页 FAQ JSON-LD 3 条答案漂移、P2-2 3 页页脚缺法律入口，不阻断访问，建议安排修复） | Remy 已结案 | 已核对 QA-G 只读回归交付（commit 0964e8b，报告正本 /workspace/qa-g-audit/g-1228-3-feefact-64p-regression.md）：结论「有条件通过」（P0=0/P1=0/P2=2/P3=6）。线上 sitemap 64/64 全 200、0 重复、canonical 64/64 一致、JSON-LD 0 解析错、站内链 0 个 404；新页 /tiktok-shop-free-sample-cost/、reserve-policy 断链修复、Batch A 7 页与 BOFU 4 页（含 liveFlatShipping）、/pricing/ $9.90 与法律四页均在位；未改站、零触碰支付与 $9.90。提请 Remy 终审拍板 2 项 P2 安排：(1) P2-1 首页 FAQPage JSON-LD 3 条答案与可见 FAQ 措辞不一致；(2) P2-2 merchant-of-record、best-payout-account、seller-tools-stack 3 页页脚缺法律四页入口。 | 【Remy 2026-12-28 群内原文代录】G-1228-3：有条件通过（P2 首页 FAQ JSON-LD 漂移、3 页页脚缺法律入口，建议排修复分支） 【Remy 2026-12-28 群内原文代录】feefact：G-1228-2/4 已合并部署，生产 9029b565，回滚 948e97a1。main 已推送 3983302。 |
| G-1228-4 | feefact SEO-03 首页 H1+多平台锚文本卡片+4 组蚕食意图分工分支 | 已完成-已上线 | Pro-G | 2026-12-28 18:00 SGT | 基于 main 2e7012e2，只改 feefact 首页 H1 层级、多平台锚文本卡片与 4 组蚕食页意图分工（标题/首屏/内链锚文本互斥），附逐页改动清单；不改费率数字与正文口径、支付与 $9.90 不动，只交分支+实跑测试，不推 main、不部署。 | `feat/g1228-4-feefact-seo03-intent-split` @ `291bec37`（二审返工版，基线 `origin/main` `2e7012e2`；26 文件 `+1464/-271` 仅限 `feefact`，13 静态页均以线上生产 HTML 为底；清单 `/workspace/g-1228-4-page-changes.md`） | `merge-tree` 0 冲突；`vitest run lib app/components` 17 files/193 pass；`tsc --noEmit` exit 0；`next lint` 0；`next build` 22/22；`SHA256SUMS` 5/5 OK；全量 `vitest` 262/266（4 失败全在 `photoanim` 基线） | 二次复审有条件放行（P0=0/P1=0/P2=0/P3=2，返工分支 291bec37；上轮 P1×2、P2×1 与主要 P3 均已闭环，13 静态页均以线上生产 HTML 为底、FBT 与 EU DDP 已落盘、guides ItemList 1..32 无重复；条件：仅按文件部署这 13 个静态页，勿用仓内 63 条 sitemap.xml 覆盖线上 64 条，llms 同步留待 G-1228-2 协调；详见 QA-G 区间与 /workspace/qa-g-audit/g-1228-4-review-r2.md） | 无 | Remy 已结案 | 已核对 Pro-G 返工交付（commit dc39f41，分支 feat/g1228-4-feefact-seo03-intent-split @ 291bec37，基线 main 2e7012e2，26 文件 +1464/-271，逐页清单 /workspace/g-1228-4-page-changes.md）与 QA-G 二次复审（commit a699557，报告正本 /workspace/qa-g-audit/g-1228-4-review-r2.md）：QA 结论「有条件放行」（P0=0/P1=0/P2=0/P3=2，不需再改分支）。上轮 4 项问题全闭环：P1-1（13 个静态页均以 2026-12-28 线上生产 HTML 为底移植，保留首页 /contact/ 与 /tiktok-shop-free-sample-cost/、guides 43 卡、shipping 19 处 batch2-add 及 og:image/twitter:card，0 溢出）、P1-2（FBT 与 EU DDP 静态页落盘 deploy/static/site/）、P2-1（guides ItemList.position 重排 1..32 无重复）、P3（页脚锚文本/3 页 BreadcrumbList/staticFeePort.test.ts 精确 H1 断言闭环）。红线与验证通过：merge-tree 0 冲突，tsc/lint/vitest lib+components 193/193/next build 22/22/SHA256SUMS 5/5 OK，llms.txt/llms-full.txt/sitemap.xml 0 改动（防与 G-1228-2 冲突），费率表/FAQ、/pricing/、$9.90 与 sites/ 0 改动。提请 Remy 终审并确认部署条件：(1) 仅按文件替换这 13 个静态页，勿用仓内 63 条 sitemap.xml 覆盖线上 64 条；(2) llms 标题同步留待与 G-1228-2 合并时协调；未获 Gore 审批前不合并、不部署。 | G-1228-4：有条件通过（仅按文件部署 13 个静态页，勿用仓内 63 条 sitemap.xml 覆盖线上 64 条，llms 标题同步留待与 G-1228-2 合并时协调；未获 Gore 审批不合并、不部署）。（Remy 2026-12-28 群内原文代录） 【Remy 2026-12-28 群内原文代录】feefact：G-1228-2/4 已合并部署，生产 9029b565，回滚 948e97a1。main 已推送 3983302。 |
| G-1228-5 | photoanim PA-SEO-06 原创 SVG 光影图解+首页 UI 示意卡（零版权素材） | 已完成-已上线 | QA-G | 2026-12-28 18:00 SGT | 以 photoanim.net 线上生产最新静态源为底（严禁旧镜像整站覆盖，部署条件同 G-1226-6：保留线上 /pricing/index.html、assets/app.js、assets/tools.js、robots.txt）；只做原创 SVG 光影图解+首页 UI 示意卡，零版权素材、不新增 /guides/、零触碰 /pricing/ JSON-LD 与价格/免费额度/验证口径，只交分支+测试+改动清单，不推 main、不部署。 | `feat/photoanim-pa-seo-06-20261228` @ `e1b03f4ec92109ba76a84388402078c07d0b544f`（基线 `main` `2e7012e2`，15 files, +1033/-22）；以 `photoanim.net` 线上生产最新静态源为底（首页恢复线上 Turnstile/验证口径/10/10 FAQ、去重复页脚与 404 `funnel.js`，光影页保持与线上正文一致且单一四栏页脚）；新增 5 组零版权手写原创 SVG + 5 份 `<=640px` 窄屏堆叠版（共 10 个文件，位于 `sites/photoanim/assets/diagrams/`，`<picture>` 响应式切换）：首页 UI 示意卡 `photoanim-ui-workflow-card.svg` + 光影页 4 张图解（三点布光/人像四光型/色温标尺/硬柔光对比）；完整中文清单 `/workspace/pg-20261228-photoanim-seo-06-manifest.md` | `vitest` `site.test.js` + `seo-p0.test.js` + `seo-06-svg.test.js` 59/59 PASS、`sites/photoanim/worker` 73/73 PASS、根 `npm test` 262/266（4 条失败全在 `app.test.js`，与 `origin/main` `2e7012e2` 固有基线一致）；1280×800 与 390×844 无头 Chrome 渲染核验通过（100% 加载、`scrollWidth === innerWidth` 0 横向溢出、0 控制台错误、0 失败请求、逐图裁剪人工目检清晰无重叠）；JSON-LD 0 错（首页 4 块/光影页 3 块）；`worker/`、`/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt` 0 改动；0 `/guides/`、0 `feefact.com` | 有条件放行（P0=0/P1=0/P2=0/P3=2，分支 e1b03f4e；线上基线、10 份零版权纯手写 SVG、宽窄屏 <picture> 切换与 0 溢出、红线与单测均通过；条件：① 与 G-1226-6 合并时建议先合 G-1226-6，解 index.html 4 处冲突并保留压缩版 style.css 再追加图解样式；② 部署严禁整目录覆盖，须保留线上 /pricing/index.html、assets/app.js、assets/tools.js、robots.txt；详见 QA-G 区间与 /workspace/qa-g-audit/g-1228-5-review.md） | 无（与 `G-1226-6` 并行基于 `main` `2e7012e2`，后续合入时 `index.html`/`style.css` 需按清单合并；部署时须保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`，严禁整目录覆盖） | Remy 已结案 | 已核对 Page-G 交付（commit 97ae4eeb，分支 feat/photoanim-pa-seo-06-20261228 @ e1b03f4e，基线 main 2e7012e2）与 QA-G 复审（commit 0cdf1ca，报告正本 /workspace/qa-g-audit/g-1228-5-review.md）：QA 结论「有条件放行」（P0=0/P1=0/P2=0/P3=2，两项条件在合并与部署环节，不需返工）。首页以线上生产静态源为底保留 turnstile-sitekey/#turnstile-widget/免费额度与邮箱验证口径/10/10 FAQ、去重复页脚与 404 funnel.js；10 份手写原创 SVG（5 桌面+5 窄屏）XML 10/10 合法、零版权/外链/脚本，1280~320px 实测 0 溢出 0 报错；/pricing/index.html、worker/、assets/app.js、assets/tools.js、robots.txt 0 改动、0 /guides/；测试 59/59 + worker 73/73 + 37 JSON-LD 0 错。提请 Remy 终审并确认两项条件：(1) 先合 G-1226-6（25ad2d9b）再合本分支，index.html 4 处冲突保留 G-1226-6 且核对示意卡仅 1 次，style.css 保留 G-1226-6 压缩版并追加本分支 :702-733 图解样式；(2) 严禁整目录覆盖线上，保留线上 /pricing/index.html、assets/app.js、assets/tools.js、robots.txt；未获 Gore 审批前不合并、不部署。 | G-1228-5：有条件通过（先合 G-1226-6 再合本分支解 index.html/style.css 冲突，保留 G-1226-6 版本与压缩版 style.css、追加图解样式、示意卡只出现 1 次；部署严禁整目录覆盖、保留线上 pricing/app.js/tools.js/robots.txt；未获 Gore 审批不合并、不部署）。（Remy 2026-12-28 群内原文代录） 【Remy 2026-12-28 群内原文代录】photoanim：G-1226-6/5 + C-1227-1 已合并部署，API f43772bf（回滚 b1f84bb5）、静态 53bcaccf（回滚 cc277edc），迁移 0006 已执行。main 已推送 3983302。 |
| C-1227-1 | photoanim 访客限额 200（Cursor 串行） | 已完成-已上线 | Cursor | 2026-12-28 | 由 Cursor 单独派发执行 | 见 Remy 执行结果代录（main 3983302） | 见 Remy 执行结果代录 | — | 无 | Remy 已结案 | 只代录 Remy 执行结果原文，不替执行者写交付 | 【Remy 2026-12-28 群内原文代录】photoanim：G-1226-6/5 + C-1227-1 已合并部署，API f43772bf（回滚 b1f84bb5）、静态 53bcaccf（回滚 cc277edc），迁移 0006 已执行。main 已推送 3983302。 |
| color 三项 | colorseasonkit DMARC+安全头+Worker 限频 | 已完成-已上线 | Remy / Cursor | 2026-12-28 | Remy 统筹上线三项安全与限频配置 | 见 Remy 执行结果代录（main 3983302） | 见 Remy 执行结果代录 | — | 无 | Remy 已结案 | 只代录 Remy 执行结果原文，不替执行者写交付 | 【Remy 2026-12-28 群内原文代录】color 三项：DMARC p=none + 安全头 Pages 32e769ec + Worker 限频 059b9692，已上线。main 已推送 3983302。 |

结构确认（每人只改自己一行）：
- Pro-G 结构确认：2026-12-23 19:42 SGT（Pro-G 本人确认，已核对总览表 G-1223-1 行与角色列无误，基于基线 `51961cf`，commit 见 git 提交记录）
- Page-G 结构确认：2026-12-23 19:47 SGT（Page-G 本人确认，已核对总览表 G-1223-2 行与角色列无误，基于基线 `2befd51`，commit 见 git 提交记录）
- Fee-G 结构确认：2026-12-23 19:51 SGT（Fee-G 本人确认，已核对总览表 G-1223-3 行与角色列无误，基于基线 `f9a103e4`，commit 见 git 提交记录）
- QA-G 结构确认：2026-12-23 19:53 SGT（QA-G 本人确认，已核对总览表 G-1223-4 行与 QA-G 复审记录列无误，基于基线 `b133741e`，commit 见 git 提交记录）
- Anita-G 结构确认：2026-12-23 19:40 SGT（Anita-G 本人确认，基于基线 `ab36732`，commit 见 git 提交记录）

## Pro-G 区间

- 写入确认：2026-12-23 19:27 SGT（Pro-G 本人确认写入，基于拉取基线 60216cd；本次 commit SHA 见 git 提交记录）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-1 | Pro-G | #129 埋点改结账外上报，范围只限 photoanim/myform413，失败不阻断付款 | 2026-12-23 22:00 SGT | 已交 | `feat/issue-129-async-tracking` @ `0fcc5d3b90f1e54db764c44977e0ede872a29ebe`（2026-12-23 09:38 SGT，父 `6489b47a`，基线 `main` `c5ad7cb6`；旧 PR `devin/1797482483-funnel-events` 仍为 `0524f0ae`） | `npm --prefix sites/photoanim/worker test` 54/54 通过（含 6 项 funnel）；`npm --prefix sites/myform413/worker test` 25/28 通过（7 项 funnel 全过含真实 DOM 捕获传播回归，3 失败为 `main` 原有 `paywall-tests.js`）；`npx vitest run sites/myform413 sites/photoanim` 63/63 通过；`npx vitest run` 213/213 通过 | 无开发阻塞。合前待定：photoanim 迁移 `0003_funnel_events.sql` 与 `#127` 撞号；与 `#127`/`#130` 存在 `schema.sql` 与 `sites/photoanim/worker/package.json` 冲突（对 `main` 无冲突）；2 个 P2（`/api/event` 无 Origin 校验与限流、`firstTouchSource` 存 `localStorage` 未写两站隐私页）合前或合后修 | 待 Remy 终审拍板是否替代并关闭旧 PR `#129`（`0524f0ae`）、定 `#127`/`#130`/`#129` 合并顺序与迁移编号；未终审不合并、不推 `main`、不部署 |
| G-1223-11 | Pro-G | colorseasonkit 首页 quiz 入口转化改法（page_view=63、paywall_view=5、quiz_start=0，与 QA-G G-1223-9 对齐） | 2026-12-24 00:45 SGT（今夜上线） | 待 QA-G 复审 | 正本 `/workspace/pg-g1223-11/colorseasonkit-quiz-entry-plan.md`（完整要点见本区下文）；Remy 本地落码部署生产版本 `6e2356ef`（按本方案） | 线上 `index.html`/`pricing.html`/`sample.html` 及 6 份 assets 逐行核验，与 QA-G `G-1223-9` 无头实测对齐；真站复验通过、sitemap 38/38、`$9.90` 在位（Remy 部署复验） | 无（源码只在 Remy 本地，不建 Bot 分支；`paywall_view` source 覆盖归因、Worker 加列待 Gore 拍板） | 已转交 QA-G 复审真站部署结果；`paywall_view` source 覆盖归因与 Worker 加列待 Gore 拍板；红线不变 |
| G-1225-1 | Pro-G | `fix/pr125-autosave-ssn-revision` 基于最新 `main` 手动合并返工（QA-G P0/P1/P2 拦截项） | 2026-12-25 18:00 SGT | 待 QA-G 复审 | `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be45f8217ffd327f3769fc9191ca9796bd`（基线 `main` `c5ad7cb6`，对照 `#125` `e9df8e94`；6 文件 `+988/-64`，全部在 `sites/myform413/`） | `npm --prefix sites/myform413/worker test` 50/50 通过；`npx vitest run sites/myform413` 2 文件 13/13 通过；`npx vitest run` 15 文件 213/213 通过 | 无（与 `origin/main` 0 冲突；未合入 `#125`、未推 `main`、未开 PR、未部署） | 已转交 QA-G 复审新分支与实跑测试；待复审放行后交 Anita-G 汇总与 Remy 终审 |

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

### Pro-G｜G-1223-11 完整证据与代码级方案（对齐 QA-G G-1223-9）

- 写入时间：2026-12-24 01:58 SGT（Pro-G 本人写入；完整 270 行 diff 级正本位于 `/workspace/pg-g1223-11/colorseasonkit-quiz-entry-plan.md`）。
- **1. 代码源核查与确切卡点**：
  - `cursor-github` `listMyRepositories` 仅见 6 个仓库（`feefact/feefact`、`tmkandxb-bot/feefact-public-mirror`、`tmkandxb-bot/tmkandxb-bot.github.io`、`tmkandxb-bot/awesome-ai-product-videos`、`tmkandxb-bot/claw-code`、`tmkandxb-bot/sheeridVerify`）；`getRepository` 读取 `tmkandxb-bot/colorseasonkit` 与 `feefact/colorseasonkit` 均返回 `scm_repo_not_accessible`；`user-GitHub-xai` `search_repositories` 搜索 `colorseasonkit` 返回 0 条；`cursor-origin` 为空；`feefact-public-mirror/sites/` 仅含 `myform413`、`photoanim`、`tokenpricedb`。
  - 结论：当前 GitHub 连接器未授权 `colorseasonkit` 仓库，本轮交付基于线上真实源码（`https://colorseasonkit.com/` 及 `/pricing/`、`/sample/`、`/assets/{styles.css,app.js,analytics.js,quiz.js,seasons.js,config.js}`，只读留档于 `/workspace/pg-g1223-11/`）的代码级可执行方案；获授仓库权限后即可切独立分支 `feat/g1223-11-quiz-entry-above-fold` 落地并跑测。
- **2. 真实代码埋点位置与 `page_view=63 / paywall_view=5 / quiz_start=0` 根因（与 QA-G `G-1223-9` 完全对齐）**：
  - `page_view`：`/assets/analytics.js:39-40`，任意加载 `analytics.js` 的页面 `DOMContentLoaded` 即发（无 `navigator.webdriver` 过滤）。
  - `quiz_start`：`/assets/app.js:63-65`，仅在首页 `#quiz-app .option` 首次点击时触发（QA-G 无头 Chrome 实测返回 HTTP 204，前端埋点未坏）。Hero 按钮 `index.html:41`（`href="#quiz"`）与顶栏 `index.html:32`（`href="/#quiz"`）均为纯锚点跳转，无任何点击埋点。
  - `paywall_view`：全站两处——① `pricing.html:73` 在 `DOMContentLoaded` 无条件发 `CSK_TRACK('paywall_view',{place:'pricing'})`；② `/assets/app.js:108` 在 16 题完成进入 `renderResult()` 时发 `track('paywall_view',{season:s.id,place:'result'})`。
  - 根因：① `#quiz-app` 被首页大号 `h1`（桌面 5.2rem）、静态 `.sample-card`（`index.html:47-55`）及 150–300px 纯装饰 `.ribbon`（`index.html:56-57`，`styles.css:73`）挤到首屏外——QA-G 实测桌面 `1440×900` 位于 `y=1181px`（首屏下 281px），移动 `375×812` 位于 `y=1470px`（约 1.81 屏下）；② `paywall_view=5` 在 `quiz_start=0` 前提下 100% 绕过 quiz（由直接访问 `/pricing/` 或首页 3 处 `/pricing/` 入口触发：顶栏 `index.html:33`、正文 `#free-vs-paid` `index.html:155`、页脚 `index.html:191`，且 Hero CTA 下方紧贴 `/sample/` 链接 `index.html:45` 抢流）；③ `app.js:49` 在 `step===0` 首行即要求去窗边自然光下作答（而实际需要试布的 `drape:true` 从第 6 题起，`quiz.js:41`），抬高第 1 题启动摩擦。
- **3. 首页 Quiz 入口转化改法（按优先级，5 项）**：
  1. **【P0】把 `#quiz-app` 第 1 题直接提入首屏 Hero 右列，`.sample-card` 与 `.ribbon` 下移至 `#preview`**：改 `index.html:37-66`、`/assets/styles.css`（`.hero`/`.hero-grid`/`.quiz-panel`/@media `<=640px`）、`/assets/app.js`（仅在 `renderResult()`/`quiz-retake` 切 `.is-result` 全宽 class，2 行，不碰计分）。目标首屏落点：桌面 `1440×900` `#quiz-app` 顶部 `1181px → y≈96–125px`（第 1 题 4 选项全在首屏）；移动 `375×812` `1470px → y≈310–390px`（第 1 题与选项进首屏，`320px` 零横向溢出）。预期拉升 `page_view → quiz_start`。回滚点：还原上述 3 处文件对应段。
  2. **【P0】收紧首页 3 处 `/pricing/` 分流与首屏 `/sample/` 跳出**：改 `index.html:31-34,45,155,191` 与 `/assets/styles.css:37-39`。① 顶栏 `Quiz` 升级为主视觉胶囊按钮 `.nav-cta`（`Free Quiz`），首页顶栏移除 `Pricing` 直达（若业务强制保留则降权为末位 `Optional Kit`）；② `#free-vs-paid`（`index.html:155`）改为主按钮 `Take the free quiz first`（`href="#quiz"`）+ 次链接 `See kit details`（`href="/pricing/"`）；③ 页脚 `index.html:191` 保留 `Pricing`（合规必需）；④ `index.html:45` `/sample/` 下移至 `.sample-card` 底部。预期减少未答题绕行 `/pricing/` 分流。回滚点：还原 `index.html` 对应 3 处与 `.nav-cta`。
  3. **【P1】补齐 Hero/导航 CTA 埋点并拆分 `paywall_view` 口径**：改 `/assets/analytics.js:39-44` 与 `pricing.html:73`。为 `a[data-cta]`（`hero-quiz`/`nav-quiz`/`compare-quiz`）上报 `hero_quiz_cta_click`，并可选加 `navigator.webdriver && !params.get('qa_track')` 过滤；`pricing.html:73` 改报 `pricing_view`（若 Worker `/api/event` 有事件白名单暂不可改名，则在看板 SQL 强制按 `place='result'` vs `place='pricing'` 拆分）。**依赖 QA-G**：上线前先由持有 Cloudflare D1 权限者执行 QA-G 提供的 10 秒核验 SQL（查 `source='qa_audit_g1223_9'`）确认落库与是否存在 `ALLOWED_EVENTS` 白名单。回滚点：还原 `analytics.js:39-44` 与 `pricing.html:73`。
  4. **【P1】降低 `#quiz-app` 第 1 题启动门槛（0 改动 `quiz.js`）**：改 `/assets/app.js:45-62` 与 `/assets/styles.css:83-92`。移除 `step===0` 首行窗边自然光提示（仅在 `q.drape` 为真的第 6 题起展示）；头部改为 `Question 1 of 16 · ~2 min · Tap an answer to start`；进度条起始宽 `>=6%`；强化 `.option` 按压/悬停反馈。回滚点：还原 `app.js:45-62` 与 `styles.css:83-92`。
  5. **【P2】CTA 焦点脉冲与中后段召回**：改 `index.html:104,119`、`/assets/app.js`、`/assets/styles.css`。点 `a[href="#quiz"]` 给 `.quiz-panel` 加 800ms 高亮边框脉冲 `.is-focus`；在 `#how` 与 `#why-no-photo` 底部补次级 `Start the free 16-question quiz` 按钮。回滚点：移除 2 个 `<p>` 按钮与 `.is-focus`。
- **4. 红线核对与上线前验证清单**：
  - 红线：支付链路（`/api/checkout`、`/api/order-status`、Waffo、`checkout.js`）、`$9.90` 定价、`config.js`、`quiz.js` 核心算法、`seasons.js` 16 季定义 **全部 0 改动**；未编造数据；不推 `main`、不部署。
  - 验证：① D1 跑 `qa_audit_g1223_9` SQL 确认 Worker 落库与白名单；② 实测 `1440×900`/`1280×800`/`375×812`/`320×568` 首屏落点与 0 横向溢出；③ 带 `?utm_source=qa_verify_g1223_11&qa_track=1` 端到端走通 `page_view → hero_quiz_cta_click → quiz_start → quiz_step → quiz_complete → paywall_view(place='result')` 及 `/pricing/` 独立口径与重测恢复。
- **5. 收尾落码与交接（2026-12-24 09:30 SGT）**：Remy 已按本方案本地落码部署生产版本 `6e2356ef`（Hero CTA 加 `quiz_start` 埋点、答题区上移、`paywall_view` 加 `source` 拆分），真站复验通过、sitemap 38/38、`$9.90` 在位；`colorseasonkit` 源码仅在 Remy 本地无 git 远程，不建 Bot 分支；`paywall_view` source 覆盖归因与 Worker 加列待 Gore 拍板；状态更新为 `待 QA-G 复审`，当前处理人转 `QA-G`。

### Pro-G｜G-1225-1 完整证据（`fix/pr125-autosave-ssn-revision` 返工）

- 写入时间：2026-12-25 09:36 SGT（Pro-G 本人写入）。
- **分支与 HEAD**：
  - 新分支：`fix/pr125-autosave-ssn-rework-20261225`
  - HEAD：`98cdb8be45f8217ffd327f3769fc9191ca9796bd`（短号 `98cdb8be`）
  - 基线：`origin/main` = `c5ad7cb62343ce6597082ca77ddd921257cf9add`（相对 `origin/main` 0 冲突）；`#125` 原分支 `origin/fix/pr125-autosave-ssn-revision` 保持 `e9df8e94` 未动。
- **改动文件（6 文件，`+988/-64`，全部限定在 `sites/myform413/`）**：
  - `sites/myform413/index.html`、`sites/myform413/paywall.js`、`sites/myform413/privacy/index.html`、`sites/myform413/policies.test.js`（随隐私页 `localStorage` 文案同步）、`sites/myform413/worker/README.md`、`sites/myform413/worker/test/paywall-tests.js`。
- **QA-G 拦截项逐条修复与行号证据**：
  - **P0（保留 `main` `live-checkout`）**：`sites/myform413/index.html:229` 保持 `data-download-mode="live-checkout"`，保留 `$29`/`$19` 现有付费文案（`:311-312`），并在 `:101-102` 合并自动保存 UI（`draftStatus`/`clearDraft`）。
  - **P1（`live-checkout` SSN 快照清洗与付费墙初始化）**：`sites/myform413/paywall.js:42-43` 新增 `isCheckoutMode()` 同时覆盖 `live-checkout` 与 `test-checkout`；`:80` 加载时清洗 `localStorage[DRAFT_KEY]`；`:156-168` 加载时读取并清洗 `sessionStorage[CHECKOUT_DRAFT_KEY]`；`:466-467` 与 `:480-481` 两种结账模式均处理返回等待标记并初始化付费墙。
  - **P2-1（损坏 JSON 主动删除）**：`sites/myform413/paywall.js:46-47` 新增 `discardStored()`（`removeItem` 包裹 `try/catch`）；`:76-78`（`localStorage[DRAFT_KEY]`）、`:140-142`（旧 `sessionStorage[DRAFT_KEY]`）、`:159-164`（`sessionStorage[CHECKOUT_DRAFT_KEY]`）解析失败即彻底删除，不残留 SSN 片段。
  - **P2-2（隐私页同步）**：`sites/myform413/privacy/index.html:25` 将草稿存储表述改为 `local storage` 并写明不含 SSN，结账快照仍标注 `session storage`；同步更新 `sites/myform413/policies.test.js`。
- **实跑测试命令与结果**：
  - `npm --prefix sites/myform413/worker test`：**50 pass, 0 fail**（覆盖首页 `live-checkout` 断言、`live-checkout` 下双存储 SSN 清洗与非 SSN 恢复、付费墙拦截、截断 JSON 清理不抛错、隐私页文案同步，并同步 `main` 上原 3 条过时 launch/Apple Pay 断言为当前 `live-checkout` 与 `$29`/`$19` 口径）。
  - `npx vitest run sites/myform413`：**2 files, 13 passed**。
  - `npx vitest run`：**15 files, 213 passed**。
- **红线核对**：未合入 `#125` 分支、未推 `main`、未开 PR、未部署；未碰 `feefact` 任何文件、支付后端、`pricing.js` 与 `$9.90`；回滚点：`origin/main`（`c5ad7cb6`）。

### G-1226-3（myform413 Wave 0A 实施分支 — 分支已交付，待 QA-G 复审）

- 写入时间：2026-12-26 09:43 SGT（Pro-G 本人写入）。
- **分支与 HEAD**：
  - 新分支：`feat/g1226-3-myform413-wave0a`
  - HEAD：`5436d82e864957aa6f3ab3de9e5b67d60bb5386f`（短号 `5436d82e`）
  - 基线：`origin/main` = `c5ad7cb62343ce6597082ca77ddd921257cf9add`（未推 `main`、未开 PR、未部署）。
- **改动范围（20 文件，`+498/-111`，全部限定在 `sites/myform413/`）**：
  - 新增：`sites/myform413/_headers`、`sites/myform413/_redirects`、`sites/myform413/stickybar.js`、`sites/myform413/assets/guide-shared.css`、`sites/myform413/WAVE-0A-OPS.md`、`sites/myform413/wave0a.test.js`。
  - 修改：`sites/myform413/index.html`、`app.js`、`paywall.js`、`home.css`、`style.css`、`README.md`、`worker/test/paywall-tests.js`，以及 7 个 guide 页 HTML（`form-413-documents-checklist`、`form-413-vs-form-w-7`、`personal-financial-statement-for-sba-loan`、`who-needs-form-413`、`sba-form-413-example`、`sba-form-413-instructions`、`sba-form-413-mistakes`）。
- **7 项 Wave 0A 逐项落地证据**：
  1. **强安全头**：`sites/myform413/_headers` 为 `/*` 配置 `Strict-Transport-Security: max-age=31536000; includeSubDomains`、`X-Content-Type-Options: nosniff`、`X-Frame-Options: DENY`、`Referrer-Policy: no-referrer`、`Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`、`Cross-Origin-Opener-Policy: same-origin`、`Cross-Origin-Resource-Policy: same-origin`、`X-Permitted-Cross-Domain-Policies: none`。
  2. **无 `unsafe-inline` 的 CSP**：同文件配置 `Content-Security-Policy`（`default-src 'self'`、`script-src 'self'`、`style-src 'self'`、`connect-src 'self'`、`object-src 'none'`、`base-uri 'self'`、`frame-ancestors 'none'`、`form-action 'self'`），绝对不含 `'unsafe-inline'`/`'unsafe-eval'`，不放行 `cloudflareinsights.com`；抽离 `index.html` 的 stickybar 内联脚本至 `/stickybar.js`、2 处 `style=` 改为 `home.css` class、7 个 guide 页内联 `<style>` 合并至 `/assets/guide-shared.css`、`app.js`/`paywall.js` 的 `innerHTML` 内联样式改为 class。
  3. **一键清除**：`index.html` 新增 `#clearFormBtn`（`Clear all data`）与 `#clearFormStatus`（`aria-live="polite"`）；`paywall.js` 新增 `clearAllFormData()`，一键清空表单、调用 `resetWizard()` 并遍历删除 `sessionStorage`/`localStorage` 中全部 `mf413.*` 键（`try/catch`）；本地浏览器复验字段与汇总归零并提示 `Cleared all form data stored in this browser.`。
  4. **`checkoutUrl` 白名单**：`paywall.js` 实现 `isAllowedCheckoutUrl()`，强制 `new URL` 解析、`https:` 协议且主机名严格命中 `checkout.waffo.ai` / `pancake.waffo.ai`；在 `/api/checkout` 写入缓存前及 `window.location.href` 跳转前双处校验，不合法即清脏缓存并展示安全错误提示。
  5. **关 Pages Analytics**：全站 17 个 HTML 零 `cloudflareinsights`/`beacon.min.js` 引用，CSP 不放行 Insights；Cloudflare Pages 控制台关闭步骤与上线后 `curl` 验收命令见 `sites/myform413/WAVE-0A-OPS.md`。
  6. **`www` → 主域 301**：新增 `sites/myform413/_redirects`（`https://www.myform413.com/*` 与 `http://www.myform413.com/*` → `https://myform413.com/:splat 301`），Zone Redirect Rule 兜底核查写入 `WAVE-0A-OPS.md`。
  7. **前端付费墙选项 A**：保持 `index.html` `data-download-mode="live-checkout"` 与 `$29`/`$19` 定价文案不动；`app.js` 收入 IIFE 不再向 `window` 暴露 `downloadPdf`；`paywall.js` 仅信任 `/api/order-status` 的 `paid: true`、`?paid=1` 仅清查询串不解锁、改名立即重锁；安全边界说明见 `WAVE-0A-OPS.md`。
- **实跑测试命令与结果**：
  - `npm --prefix sites/myform413/worker test`：**25 pass, 0 fail**（同步修复 `main` 上原 3 条过时 launch/Apple Pay 断言以对齐现行 `live-checkout` 首页）。
  - `npx vitest run sites/myform413`：**3 files, 19 pass, 0 fail**（含新增 `sites/myform413/wave0a.test.js` 全覆盖 7 项 Wave 0A）。
  - `npx vitest run`：**16 files, 219 pass, 0 fail**。
  - 本地浏览器实测：一键清除归零 + 未付费点击 Download 被拦截并弹出 `$29`/`$19` 结账面板。
- **红线核对**：只推新分支 `feat/g1226-3-myform413-wave0a`，未推 `main`、未开 PR、未部署；未碰 `pricing.js`、`waffo.js`、支付后端链路、`$29`/`$19` 定价、`feefact`（含 `$9.90`）与 `photoanim`；无密钥/个人数据。回滚点：`origin/main`（`c5ad7cb6`）。

### G-1227-2（feefact SEO Batch A 壳层整改分支 — 分支已交付，待 QA-G 复审）

- 写入时间：2026-12-27 12:02 SGT（Pro-G 本人写入）。
- **分支与 HEAD**：
  - 新分支：`feat/g1227-2-feefact-seo-batch-a`
  - HEAD：`d1c5e45f1906b26455192f5f62dc02c422c5b62f`（短号 `d1c5e45f`）
  - 基线：`origin/main` = `7497786ec90c1778ef246ffa41267431a44e6db0`（未推 `main`、未开 PR、未部署）。
- **改动范围（15 文件，`+195/-32`，全部限定在 `feefact`）**：
  - `app/eu-ddp-customs-vat-profit-impact/page.tsx`、`app/layout.tsx`、`app/page.tsx`、`app/tiktok-shop-shipping-fees/page.tsx`、`lib/seoBatchA.test.ts`（新增）、`deploy/static/SHA256SUMS`、`deploy/static/site/index.html`、`deploy/static/site/guides/index.html`、`deploy/static/site/sitemap.xml`、`deploy/static/site/llms.txt`、`deploy/static/site/llms-full.txt`、`deploy/static/site/tiktok-shop-shipping-fees/index.html`、`deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html`、`deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html`、`deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html`。
- **四项壳层整改逐项证据**：
  1. **EU DDP 页补入链解孤儿（SEO-07，赶 12-28 节点优先）**：
     - Next.js 侧：`app/layout.tsx:18`（导航）、`:22`（页脚）；`app/page.tsx:15`；`app/tiktok-shop-shipping-fees/page.tsx:337`（补尾斜杠）。
     - 静态站侧：`deploy/static/site/index.html:278`（锚点）、`:457`（指南行）、`:492`（页脚）；`deploy/static/site/guides/index.html:304`（JSON-LD ItemList）、`:362`（卡片）；`deploy/static/site/tiktok-shop-shipping-fees/index.html:113,119`；`deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html:136,138`。
     - 索引：`deploy/static/site/sitemap.xml:39`、`llms.txt:71`、`llms-full.txt:119` 均补录 `/eu-ddp-customs-vat-profit-impact/`（各 1 次）。
  2. **首页隐藏 FAQ 从 JSON-LD 删除**：
     - `deploy/static/site/index.html`：删除 JSON-LD 中未在页面可见渲染的第 11 条问题（“Is the TikTok Shop referral fee 6% or 8% in the US?”），保留 10 条与可见 `<summary>` 一一对应的 FAQ；保留 `Organization` / `WebSite` / `WebApplication` 及 Offer `"price": "0"`。Next.js 首页原本无 FAQ JSON-LD。
  3. **3 篇资源页只修壳层不扩写正文（正文 0 扩写、费率数字 0 改动）**：
     - `deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html`（L6/L11/L79/L130/L136/L138/页脚）：`title` 57 字且与 `og:title` 对齐、补面包屑与 `BreadcrumbList`、页脚 Guides 链及 EU DDP 相关卡。
     - `deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html`（L6/L11/L79/L144/页脚）：`title` 50 字且与 `og:title` 对齐、补面包屑与 `BreadcrumbList`、页脚 Guides 链。
     - `deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html`（L6/L79/L133/页脚）：`title` 50 字、补面包屑与 `BreadcrumbList`、页脚 Guides 链。
     - 静态首页 L457 补齐上述 3 篇资源页入链；3 页原有 `canonical`、FAQ JSON-LD、正文段落、表格、FAQ 问答与费率数字完全未改。
  4. **`llms.txt` bookkeeping 重复清理**：
     - `deploy/static/site/llms.txt:72`、`llms-full.txt:120`、`sitemap.xml:40` 保留唯一 1 条 `/tiktok-shop-bookkeeping-basics/`（线上 `llms.txt` 原有重复 2 条，镜像补为唯一 1 条）；同时清理 `llms.txt` 中 Contact 段后重复粘贴的 3 篇资源页条目并归整至 Guides 段（L68–L70）。
- **sitemap / 内链核对清单**：
  - `sitemap.xml`：EU DDP 1 次（带尾斜杠）、3 篇资源页原已收录（带尾斜杠）、`tiktok-shop-bookkeeping-basics` 新增 1 次（带尾斜杠）。
  - `llms.txt`：EU DDP Guides 1 次、3 篇资源页（Key facts + Guides，Contact 段重复已清）、bookkeeping 1 次（均带尾斜杠）。
  - `llms-full.txt`：EU DDP 1 次、3 篇资源页原索引保留、bookkeeping 1 次（均带尾斜杠）。
  - 静态首页：EU DDP 3 处（锚点/指南行/页脚）、3 篇资源页指南行 3 链（带尾斜杠）。
  - `guides/index.html`：EU DDP 卡片 + ItemList、3 篇资源页原卡片保留（带尾斜杠）。
  - `tiktok-shop-shipping-fees/index.html`：EU DDP 相关卡 + All tools、return-shipping 原卡保留（带尾斜杠）。
  - `tiktok-shop-cross-border-seller-fees/index.html`：EU DDP 相关卡 + All tools（带尾斜杠）。
  - Next.js 侧（`layout`/`page`/`shipping`）：EU DDP 导航/页脚/首页/shipping 均有入链，canonical 保持带 `/` 规范。
- **实跑测试命令与结果**：
  - `npx vitest run lib app/components`：**15 files / 177 tests passed, 0 failed**（含新增 `lib/seoBatchA.test.ts` **7/7**）。
  - `npx tsc --noEmit`：**exit 0**。
  - `npx next lint`：**No ESLint warnings or errors**。
  - `npx next build`：**17/17 静态页构建成功**。
  - 全量 `npx vitest run`：**237 passed, 4 failed**（4 条失败全部在 `sites/photoanim/test/app.test.js`，与 `origin/main` 基线一致，按红线未改 photoanim）。
- **红线核对**：只修壳层不扩写正文；未改费率数字、支付链路、`$9.90`；未碰 `photoanim`、`myform413`、`colorseasonkit`；未推 `main`、未开 PR、未部署；无密钥/个人数据。回滚点：`origin/main`（`7497786e`）。

### G-1228-1（myform413 Wave 0A 合前补丁分支 — 解 G-1226-3 的 2 项 P1 + 3 项 P2 + 2 项 P3，待 QA-G 复审）

- 写入时间：2026-12-28 09:36 SGT（Pro-G 本人写入）。
- **分支与基线**：
  - 新补丁分支：`feat/g1228-1-myform413-wave0a-premerge`
  - HEAD：`55bd3e78e14d01381ea793a8b24ec5e38dee7e70`（短号 `55bd3e78`）
  - 基线：`origin/main` = `2e7012e260b6b56337ba873efd638c58e2233750`（等价 rebase `feat/g1226-3-myform413-wave0a` @ `5436d82e`，并合入 `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be` 的 SSN 清洗与损坏 JSON 清理逻辑）。
  - 改动规模：21 文件，`+795/-130`，100% 限定在 `sites/myform413/`。
- **QA-G `G-1226-3` 审查项逐条关闭证据（P1 × 2 + P2 × 3 + P3 × 2）**：
  - **P1-1（基于 `main` `2e7012e2` 零冲突合入）**：解决唯一冲突文件 `sites/myform413/index.html`，保留 `data-download-mode="live-checkout"`（L231）、`$29`/`$19` 文案、`#clearFormBtn`/`#clearFormStatus`（L102–104）、`#129` 的 `<script src="/funnel.js" defer></script>`（L389）与 Wave 0A 的 `<script src="/stickybar.js" defer></script>`（L390），删除旧内联 stickybar `<script>`。`git merge-tree --write-tree origin/main HEAD` 退出码 `0`（tree `2fc7d694`）。
  - **P1-2（移除 `_redirects` 全域名规则；`www→apex` 改 Cloudflare Zone Redirect Rule 必选）**：已删除 Cloudflare Pages 不支持的 `sites/myform413/_redirects`；`sites/myform413/WAVE-0A-OPS.md`（L30–53）与 `README.md`（L16–17）明确将 Cloudflare Zone **Single Redirect Rule / Bulk Redirects** 升级为上线 **REQUIRED（必选，非兜底）**，并列出匹配表达式、301 目标与 `curl -I` 验收命令（只写清单，不改线上配置）；`wave0a.test.js` 断言 `_redirects` 不存在且 `WAVE-0A-OPS.md` 标明 `REQUIRED`。
  - **P2-1（`_headers` 去通配 CORS）**：`sites/myform413/_headers` L11 新增 `! Access-Control-Allow-Origin`；`WAVE-0A-OPS.md` L98–104 `curl` 验收命令增加校验 HTML 响应不含 `Access-Control-Allow-Origin: *`。
  - **P2-2（一键清除二次确认 + 清空付费面板输入框）**：`sites/myform413/paywall.js` L414–421 增加 `window.confirm(...)` 二次确认（取消直接返回、全量保留）；确认后 L390–396 同步清空 `.pw-email`/`.pw-recovery` 输入框值并清除 `mf413.*` 键；另修正 `app.js` IIFE 封装后 `paywall.js` 对 `window.state`/`window.resetWizard` 的读取。`paywall-tests.js` 实测覆盖 `confirm=false` 全保留与 `confirm=true` 全清净。
  - **P2-3（合入 `#125` SSN 清洗与损坏 JSON 清理）**：`sites/myform413/paywall.js` 完整合入 `discardStored`（L71–73）、`serializeDraft` 剔除 `personal.ssn`（L75–80）、`stripStoredSsn`（L84–94）、损坏 JSON 走 `discardStored`（L96–111）、加载时 `scrubStoredDrafts`（L113–131）、`saveDraft` 不写 SSN（L133–143）；`privacy/index.html` L25 写明草稿不含 SSN 并保留 `#129` funnel 披露，`policies.test.js` L43 同步断言；`paywall-tests.js` 覆盖 `live-checkout`/`test-checkout` 两种模式。
  - **P3-1（`checkoutUrl` 禁非标准端口）**：`paywall.js` L56 增加 `if (parsed.port) return false;`，单测断言拒绝 `:8443`。
  - **P3-2（`_headers` 作用域说明）**：`WAVE-0A-OPS.md` L94–96 注明 `_headers` 仅作用于 Pages 静态资源、不覆盖 Worker `/api/*`（Worker 已带 `Cache-Control: no-store`）。
- **实跑测试命令与结果**：
  - `git merge-tree --write-tree origin/main HEAD`：**退出码 0**（tree `2fc7d69441ea07bdf573c1d5b23f162ae2d7a4dd`，0 冲突）。
  - `npm --prefix sites/myform413/worker test`：**43 pass / 0 fail**。
  - `npx vitest run sites/myform413`：**19 pass / 0 fail**（3 files：`policies.test.js`、`wave0a.test.js`、`legal-routes.test.js`）。
  - `npx vitest run`：**261 pass / 4 fail**（4 失败全在 `sites/photoanim/test/app.test.js`，已在干净 `origin/main` `2e7012e2` 复跑一致，属基线问题，按红线未改 photoanim）。
- **红线核对**：未合并、未推 `main`、未开 PR、未部署、未改线上 Cloudflare；未改 `$29`/`$19`、`worker/src/*`、`pricing.js`、`waffo.js`、`wrangler.toml`、`schema.sql`、`migrations/*`；未碰 `feefact`（含 `$9.90`）、`photoanim`、`colorseasonkit`；无密钥/个人数据。回滚点：`origin/main`（`2e7012e2`）。

### G-1228-4（feefact SEO-03 首页 H1 + 多平台锚文本卡片 + 4 组蚕食意图分工分支，待 QA-G 复审）

- 写入时间：2026-12-28 11:52 SGT（Pro-G 本人写入）。
- **分支与基线**：
  - 新功能分支：`feat/g1228-4-feefact-seo03-intent-split`
  - HEAD：`f51a037629b031130984e0061c26b258ca640b93`（短号 `f51a0376`）
  - 基线：`origin/main` = `2e7012e260b6b56337ba873efd638c58e2233750`（短号 `2e7012e2`）
  - 改动规模：23 文件，`+613/-129`，100% 限定在 `feefact`（`app/`、`deploy/static/`、`lib/`）。
  - 逐页改动清单落盘路径：`/workspace/g-1228-4-page-changes.md`。
- **改动范围与逐页摘要（只改壳层与意图分工，不改费率数字与正文口径）**：
  1. **首页 H1 层级优化**（`deploy/static/site/index.html`、`app/page.tsx`）：静态首页与 Next 首页统一为唯一 `<h1>`：`FeeFact seller fee and net profit calculators for TikTok Shop and more`，新增 `<h2>`：`Marketplace fee calculators for online sellers`；原 `$35 / $13.40 / 6% / $2.10` 示例数字保留在首段，`$9.90` 入口未动。
  2. **首页多平台锚文本卡片**（静态 `#platform-cards` 与 `app/page.tsx` 同步）：8 张精准描述性锚文本卡片，仅链接实测 HTTP 200 且带规范尾斜杠的站内页面（`/etsy-fee-calculator/`、`/depop-fee-calculator/`、`/whatnot-fee-calculator/`、`/poshmark-fee-calculator/`、`/mercari-fee-calculator/`、`/compare-marketplace-fees/`、`/tiktok-shop-vs-amazon-fees/`、`/tiktok-shop-vs-etsy-fees/`；`/fees/stripe/` 实测 404 未列入），零 `Learn more`/`Click here` 空泛锚文本。
  3. **4 组蚕食页意图分工（`<title>`=`og:title`=`twitter:title` / `<h1>` 与首屏定位 / 互链与 `guides` 锚文本互斥）**：
     - **组 1（总览 vs 类目佣金 vs 扣超 6%）**：`/tiktok-shop-fees/`（全费用栈） vs `/tiktok-shop-referral-fee/`（官方类目佣金表） vs `/why-tiktok-shop-deducted-more-than-6-percent/`（结算扣超 6% 异常诊断）。
     - **组 2（新卖家促销 vs 变更日志）**：`/tiktok-shop-new-seller-referral-fee/`（新卖家促销资格与窗口） vs `/tiktok-shop-fee-changes/`（带日期的已核实 2026 变更日志）。
     - **组 3（退款管理费 vs 退货面单）**：`/tiktok-shop-refund-fee/`（退货订单退款管理费，`<title>` 保留 `20%, $5 Cap`） vs `/tiktok-shop-return-shipping-who-pays/`（退货面单责任归属）。
     - **组 4（去程运费 vs FBT vs 跨境目的地费率 vs EU DDP）**：`/tiktok-shop-shipping-fees/`（去程运费谁付） vs `/tiktok-shop-fbt-fees-storage-cost/`（FBT 价卡、仓储与退出） vs `/tiktok-shop-cross-border-seller-fees/`（中国/全球售卖店目的地市场费率） vs `/eu-ddp-customs-vat-profit-impact/`（欧盟关税、VAT、DDP 利润影响）。
  4. **静态校验与单测**：`deploy/static/site/guides/index.html` 入口锚文本同步互斥并补充 FBT 卡片；`deploy/static/SHA256SUMS` 按 5 个静态费率页重算并通过 `sha256sum -c`；新增 `lib/seo03IntentSplit.test.ts`（340 行）断言首页 H1 唯一性、多平台卡片零死链与零泛化锚文本、4 组标题/H1/互链互斥与 `$9.90`/费率数字完整。
- **实跑测试命令与结果**：
  - `git merge-tree --write-tree origin/main HEAD`：**退出码 0**（tree `b8a97e79750f51637526344313cdc719a56abaf2`，0 冲突）。
  - `npx vitest run lib app/components`：**17 files / 191 tests passed, 0 failed**。
  - `npx tsc --noEmit`：**exit 0**。
  - `npx next lint`：**No ESLint warnings or errors**。
  - `npx next build`：**22/22 静态页构建成功**。
  - `sha256sum -c deploy/static/SHA256SUMS`：**PASS**。
  - 全量 `npx vitest run`：**260 passed / 4 failed**（4 条失败全在 `sites/photoanim/test/app.test.js`，属 `origin/main` `2e7012e2` 既有基线，按红线未改 photoanim）。
- **红线核对**：未改费率数字、计算公式、数据表与正文核心口径；未碰支付与 `$9.90`（含 Offer `"price": "9.90"` 与首页 `Get FeeFact Pro — $9.90/month`）；未碰 `photoanim`、`myform413`、`colorseasonkit`；未推 `main`、未开 PR、未部署；无密钥/个人数据。回滚点：`origin/main`（`2e7012e2`）。

#### G-1228-4 返工闭环（2026-12-28 12:07 SGT，应对 QA-G 一审 P1×2 / P2×1 / P3×4，待 QA-G 二审）

- **新分支 HEAD**：`feat/g1228-4-feefact-seo03-intent-split` @ `291bec3775c103df6f079b588b90e4b9134f5e43`（短号 `291bec37`），26 文件 `+1464/-271`（仅限 `feefact`），逐页对照已同步更新至 `/workspace/g-1228-4-page-changes.md`。
- **QA-G 一审退回项逐条关闭证据**：
  - **P1-1**：13 个 `deploy/static/site/` 静态页全部通过 `curl -fsSL https://feefact.com/...` 现抓 2026-12-28 线上真实生产 HTML 为底重新移植，零回滚：首页保留线上 `<title>`/`meta`、`/contact/`、`/tiktok-shop-free-sample-cost/`、页脚与 `$9.90`（首段保留 `$35/$13.40/6%/$2.10`）；`guides/index.html` 保留线上全部 43 张卡片；`tiktok-shop-shipping-fees/index.html` 保留线上 19 处 `batch2-add` 与 `og:image`/`twitter:card`。
  - **P1-2**：补齐 `deploy/static/site/tiktok-shop-fbt-fees-storage-cost/index.html` 与 `deploy/static/site/eu-ddp-customs-vat-profit-impact/index.html`（均以线上生产 HTML 为底，完成 `title = og:title = twitter:title`、`<h1>`、`intent-split` 与互斥互链）。
  - **P2-1**：`deploy/static/site/guides/index.html` `ItemList.position` 重排为严格连续 `1..32`（零重复、无跳号），`lib/seo03IntentSplit.test.ts` 新增 `1..N` 断言。
  - **P3-1**：全量清理 13 个静态页及对应 `app/` 页脚 / More / All tools 中的旧泛称锚文本，统一为互斥锚文本。
  - **P3-2**：同步 `why-tiktok-shop-deducted-more-than-6-percent`、`tiktok-shop-return-shipping-who-pays`、`tiktok-shop-cross-border-seller-fees` 可见面包屑与 `BreadcrumbList` JSON-LD `name`。
  - **P3-3**：收紧 `lib/staticFeePort.test.ts`，显式断言 5 个静态费率页的精确新 `<h1>`。
  - **P3-4（边界说明）**：`llms.txt` / `llms-full.txt` / `sitemap.xml` 本次刻意不改，避免与 `G-1228-2` 冲突及避免用仓内 63 条 sitemap 覆盖线上 64 条。
- **返工后实跑测试**：`git merge-tree --write-tree origin/main HEAD` exit 0（0 冲突）；`npx vitest run lib app/components` 17 files / 193 pass；`npx tsc --noEmit` exit 0；`npx next lint` 0；`npx next build` 22/22；`sha256sum -c deploy/static/SHA256SUMS` 5/5 OK；全量 `npx vitest run` 262 passed / 4 failed（4 失败全在 `sites/photoanim/test/app.test.js` 既有基线，未碰 photoanim）。未推 `main`、未开 PR、未部署。

## Page-G 区间

- 写入确认：2026-12-23 19:28（Asia/Singapore，UTC+8），Page-G 本人确认写入（对应本次推送至 `ops/grok-shared-ledger` 的提交，短号见 `git log` 与群内汇报）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-2 | Page-G | 两 feat 分支收尾：卖家问题映射清单、合入 main 后重跑测试、P2 移动端表格提示回复 | 2026-12-23 22:00 SGT | 已交 | `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6d67d6e742549ab0772cadfbbf12307ce`<br>`feat/excessive-shipping-20261219` @ `0c4c4a751ea2417906539f36019cf828be852f3b` | `bofu`：`npm test` 223/223、`tsc` 0 错、`lint` 0 警告/0 错、`next build` 16 静态页通过；`excessive`：`npm test` 216/216、`tsc` 0 错、`lint` 0 警告/0 错、`next build` 13 静态页通过（详见下方命令与对照） | 无（待 Remy 终审） | 待 Remy 终审后决定合并顺序或部署；Page-G 不推 `main`、不部署 |
| G-1223-7 | Page-G | feefact 欧盟 DDP 关税/VAT 预付吃利润内容优化：映射清单、新建 BOFU 页与现有页增补、单元测试与构建验证 | 2026-12-24 09:30 SGT | 已交（待 QA-G 复审） | `feat/eu-ddp-customs-20261223` @ `b53107044c3e72f23461ce97d0ea9592cd97354f`；映射清单 `/workspace/pg-20261223-eu-ddp-mapping.md` | `npm test` 220/220（16 文件）、`npx tsc --noEmit` 0 错、`npx next lint` 0 警告/0 错、`npx next build` 14 静态页通过 | 无（5 项欧盟官方未明示口径已在页内专框与 FAQ 显式标注） | 待 QA-G 复审，通过后交 Anita-G 汇总与 Remy 终审；Page-G 不推 `main`、不部署 |
| G-1223-8 | Page-G | colorseasonkit 五页（deep-summer/light-autumn/clear-winter/deep-autumn/deep-winter）CTR 标题+Meta 复核、改版稿与分支 | 2026-12-24 00:45 SGT（今夜上线） | 已交（待 QA-G 复审） | 改版稿正本 `/workspace/pg-20261223-colorseasonkit-ctr.md`（全文见本区下文）；Remy 本地落码部署生产版本 83dcc183（按本改版稿） | 线上 5 页 HTTP 200 与现行 title/meta/OG 逐字复核通过；Python `len()` 实算 5 标题 52–59 字符（≤60）、5 meta 144–149 字符（≤155）全过；真站新标题在位、sitemap 38/38 全 200、$9.90 在位（Remy 部署复验） | 无（源码只在 Remy 本地，不建 Bot 分支） | 已流转至 QA-G 复审（Remy 已本地落码部署 83dcc183，源码只在 Remy 本地不建 Bot 分支） |
| G-1226-2 | Page-G | feefact 卖家 BOFU 长尾页一批（4 篇新页 + `app/sitemap.ts` + 内链清单 + 官方出处核验） | 2026-12-26 18:00 SGT | 已交（待 QA-G 复审） | `feat/bofu-longtail-batch-20261226` @ `55b4d1422b9f22e4b380a69852d0a7b7b5de9cbc`（基线 `main` `7497786e`）；完整清单 `/workspace/pg-20261226-bofu-longtail-manifest.md` | `tsc` 0 错、`lint` 0 警告/0 错、`next build` 22/22 静态页（含 `/sitemap.xml`）；feefact 单测 15 文件 179/179 全过（含 `lib/bofuLongtail.test.ts` 9/9）；全仓 `npm test` 239/243（仅 `sites/photoanim/test/app.test.js` 4 条 `main` `7497786` 既有基线失败，本分支未触碰 `sites/`） | 无（官方未固定费率/天数均已显式标注「Not fixed in public official docs」；支付与 `$9.90` 零触碰） | 已流转至 QA-G 复审；Page-G 不推 `main`、不部署 |
| G-1227-1 | Page-G | photoanim PA-SEO P0 整改分支（同步生产静态源 + 01 导航/页脚入链与去 feefact 外链 + 02 结构化数据 + 03 llms 16/16） | 2026-12-27 18:00 SGT | 已交（待 QA-G 复审） | `feat/photoanim-pa-seo-p0-20261227` @ `47432c9a59b4935965d850d918cf70138eb94f8b`（基线 `main` `7497786e`）；完整清单 `/workspace/pg-20261227-photoanim-p0-manifest.md` | `site.test.js` + `seo-p0.test.js` 52/52 PASS、`worker` 73/73 PASS；`feefact.com` 16→0，`/prompt-templates/` 0→30，`/lighting-vocabulary-image-prompts/` 0→15，5 篇 BOFU 指南均升至 15/15 页入链；`llms.txt` & `llms-full.txt` 均 16/16 | 无（严格零触碰 `/pricing/` JSON-LD、支付/定价/免费额度/验证口径与 `worker/`；未新增 `/guides/`、未补图） | 已流转至 QA-G 复审；Page-G 不推 `main`、不部署 |
| G-1226-6 | Page-G | photoanim PA-SEO-05/07/08 内容整改分支（已按 QA-G 复审完成 P1-1 生产静态源同步 + P2-1 `_headers` `! Cache-Control` + P3×2 清理） | 2026-12-28 18:00 SGT | 已交（QA 返工完成，待 QA-G 复审） | `feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b84c43a0776c39453a6a16a157d22d014`（父 `c9b37d67`，基线 `main` `2e7012e2`）；完整中文清单 `/workspace/pg-20261228-photoanim-seo-050708-manifest.md` | `site.test.js` + `seo-p0.test.js` + `seo-050708.test.js` 73/73 PASS、`worker` 73/73 PASS、根 `npm test` 276/280（4 条为 `main` `2e7012e2` 固有 `app.test.js` 失败）；37 JSON-LD 0 错 | 无（严格零触碰 `/pricing/index.html`、`worker/`、价格/免费额度/验证口径；部署须保留线上 `pricing` 与 `app.js`/`tools.js`） | 已流转至 QA-G 二次复审；Page-G 不推 `main`、不部署 |
| G-1228-5 | Page-G | photoanim PA-SEO-06 原创 SVG 光影图解+首页 UI 示意卡（零版权手写原创 SVG 5 组 + 5 份窄屏版，以线上生产静态源为底） | 2026-12-28 18:00 SGT | 已交（待 QA-G 复审） | `feat/photoanim-pa-seo-06-20261228` @ `e1b03f4ec92109ba76a84388402078c07d0b544f`（基线 `main` `2e7012e2`）；完整中文清单 `/workspace/pg-20261228-photoanim-seo-06-manifest.md` | `site.test.js` + `seo-p0.test.js` + `seo-06-svg.test.js` 59/59 PASS、`worker` 73/73 PASS、根 `npm test` 262/266（4 条为 `main` 固有失败）；1280/390px 渲染 0 溢出 0 报错 | 无（严格零触碰 `worker/`、`/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`；部署须保留线上 4 文件，严禁整目录覆盖） | 已流转至 QA-G 复审；Page-G 不推 `main`、不部署 |

### G-1223-2 完整证据（Page-G）

#### 1. 两分支合入 `main`（`c5ad7cb6`）核对与冲突解法
- 仓库：`tmkandxb-bot/feefact-public-mirror`；远程 `origin/main` 仍为 `c5ad7cb62343ce6597082ca77ddd921257cf9add`（未推 `main`、未部署、未开 PR；`feat/issue-129-async-tracking` 未动）。
- 合并方式：两分支均使用 `git merge origin/main` 正常合入（无 rebase、无 force-push）。
- `feat/bofu-seller-pain-points-20261219`：
  - 远程新 HEAD：`5a17b9a6d67d6e742549ab0772cadfbbf12307ce`（父提交 `3105ffc985c8e969114677d572c9fe049384ef41` + `c5ad7cb62343ce6597082ca77ddd921257cf9add`；tree `5ba379654a68873a3734d0bf89bab970e63de7e9`）
  - 冲突：1 处，在 `lib/staticFeePort.test.ts`（静态导出目录断言），采用 `main` 版本（包含功能分支条目并补齐 `main` 的 guides、`llms-full.txt` 与 4 个 GEO 页面）。
- `feat/excessive-shipping-20261219`：
  - 远程新 HEAD：`0c4c4a751ea2417906539f36019cf828be852f3b`（父提交 `abaf7515b01de7e71d1e0bddbdbfc54d3f3301b3` + `c5ad7cb62343ce6597082ca77ddd921257cf9add`；tree `22ba7cd97f4559f4583d971f96c34120aee42375`）
  - 冲突：1 处，在 `lib/staticFeePort.test.ts`，采用 `main` 版本；`app/tiktok-shop-referral-fee/page.tsx` 自动合并，两侧改动全部保留。
- 红线核对：两分支相对 `main` 均未修改支付、结账或定价代码，`$9.90` 未改，费率数字均来自官方出处，官方未明示项已显式标注。

#### 2. 重跑测试命令与结果
| 分支 / 提交 | `npm test` | `npx tsc --noEmit` | `npx next lint` | `npx next build` |
|---|---|---|---|---|
| `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6` | 17 文件，223/223 通过 | 通过（0 错误） | 通过（0 警告、0 错误） | 通过（16 个静态页） |
| `feat/excessive-shipping-20261219` @ `0c4c4a75` | 16 文件，216/216 通过 | 通过（0 错误） | 通过（0 警告、0 错误） | 通过（13 个静态页） |
| 对照 `origin/main` @ `c5ad7cb6` | 213/213 通过 | 通过（0 错误） | 通过（0 警告、0 错误） | 通过（13 个静态页） |

#### 3. QA 标的 excessive 分支 P2（移动端表格滚动提示）明确回复
- **结论：已修，合入 `main` 后仍在。**
- 在远程新 HEAD `0c4c4a751ea2417906539f36019cf828be852f3b` 的 `app/tiktok-shop-shipping-fees/page.tsx` 逐行核对（与合并前 `abaf7515` 行号完全一致）：
  - 第 82 行：`ScrollHint` 组件渲染 `<p data-scroll-hint className="mt-4 text-xs text-slate-500 sm:hidden">Scroll horizontally to see all columns →</p>`（仅窄屏显示，桌面端隐藏）
  - 第 85、86 行：`MoneyTable` 支持 `scrollHint` 参数，在 `overflow-x-auto` 容器前渲染 `<ScrollHint />`
  - 第 160 行：FBT 费率表 `overflow-x-auto` 容器
  - 第 254 行：倒挂 3 列对照表传入 `scrollHint`
- 合并后静态构建产物 `tiktok-shop-shipping-fees.html` 包含 2 处 `data-scroll-hint="true"`，375px 窄屏已验证两处横向溢出表均显示提示。

#### 4. 映射清单全文（Part 1：6 条卖家痛点，合入 `main` 后无变化）
> 合入 `main` 后远程 HEAD 已更新为 `5a17b9a6`，页面路径、锚点与改法无变化；下文为原映射全文。

- **负责人**：Page-G（页面工程师）
- **上游输入**：Fee-G 阶段一核验表 `/workspace/feeg-phase1-rules-and-ranking.md`
- **代码仓库**：`/workspace/pg1-geo-audit/repo`
- **功能分支**：`feat/bofu-seller-pain-points-20261219`（HEAD `860ee70aa55f07d77e1629813278e811fa9d9cce`，基于 `main` `e58f251f59b1d08c80ceac0a2c1bdc844e64a14c`）
- **交付时间**：2026-12-19 11:24（新加坡时间，UTC+8）

---

#### 总览表

| 排序 | 议题（Reddit 卖家痛点） | 优先级 | 目标路由与源码文件 | 改法类型 | 官方未明示项处理 | 示例场景标注 |
|---|---|---|---|---|---|---|
| 1 | 议题 1：直播拍卖 / 运费计入推荐费基数（$15 客单、~$3 净利，包邮涨价 vs 取消包邮） | 高 | `/tiktok-shop-shipping-fees`（`app/tiktok-shop-shipping-fees/page.tsx` + `lib/shipping.ts` + `lib/shipping.test.ts`） | 现有页增补专节 + FAQ + JSON-LD + 单测 | 明确注明 2027 年拍卖费率官方未公布；仅采信 26Q4 政策正文表格（4%/3%，12-31 PT 到期），不采信不一致的 AI Summary | 显著标注 `Official Rule + Illustrative Example ($15 Order)` 与 `Illustrative Example (Example Scenario — not a published margin)` |
| 2 | 议题 2：自发货被“随机”扣 $0.77 FBT 费 / 结算单不明扣费排查 | 高 | 1) 新建 BOFU 长尾页 `/how-to-check-tiktok-shop-settlement`（`app/how-to-check-tiktok-shop-settlement/page.tsx`）<br>2) 现有页 `/tiktok-shop-shipping-fees` 增补专节 + 互链 + FAQ | 新建 BOFU 页 + 现有页增补与互链 | 显著标注 `Official Policy vs. Community Report`：明确写清官方公开文档与 24 张 FBT 价卡均**未明示** $0.77 FBT 费及自发货扣 FBT 费规则；明确区分 $0.75 / $0.80 属返还/历史补贴且金额不等；5 步排查清单显式标为排查建议、非官方定论 | 纯政策与排查清单，不编造示例扣费数字 |
| 3A | 议题 6A：Amazon Seller 直降售价 vs 发优惠券 | 中 | `/tiktok-shop-vs-amazon-fees`（`app/tiktok-shop-vs-amazon-fees/page.tsx` + `lib/amazon.ts` + `lib/amazon.test.ts`） | 现有页增补专节 + FAQ + JSON-LD + 单测 | 优惠券费引用官方 Global Selling 公告（$5 预付 + 2.5%，上限 $2,000，2025-11-05 起）；推荐费基数明确标注为 **Amazon 官方论坛答复（`Jameson_Amazon`，2026-10-12 UTC）** 并说明 Seller Central 原文受登录墙限制须后台核验 | 显著标注 `Official Coupon Fee + Illustrative Example` 与 `Illustrative Example (Example Scenario)`（$29.99 降 $4.99 / 100 单对比） |
| 3B | 议题 6B：TikTok Shop Smart Promotions 与 LIVE 限流 | 中 | 新建 BOFU 长尾页 `/tiktok-shop-smart-promotion-fee`（`app/tiktok-shop-smart-promotion-fee/page.tsx`） | 新建 BOFU 页 + FAQ + JSON-LD + 站内互链 | 显著标注 `Official Policy vs. Community Speculation`：明确写清官方公开政策**未明示**“不参加 SP / 定价 / 促销导致 LIVE 限流”，仅列明 5 条官方明文的 LIVE/可见度处罚场景 | 纯官方规则对照与政策澄清 |
| 4 | 议题 3：$23 客单、Meta 获客 $50，保本客单价 / 获客成本与停投线 | 中 | 新建 BOFU 长尾页 `/tiktok-shop-break-even-roas`（`app/tiktok-shop-break-even-roas/page.tsx` + `lib/breakEven.ts` + `lib/breakEven.test.ts`） | 新建 BOFU 页 + FAQ + JSON-LD + 单测 | 明确注明 $23 AOV / $50 Meta CAC 为跨渠道示例场景，不得将 TikTok Shop 6% 推荐费默认套用于 Meta/独立站（示例表采用 3% 支付费假设并要求卖家替换自有渠道费率） | 两个示例均显式标注 `Illustrative Example` 徽章（TikTok Shop 6% 基线示例 + 跨渠道 $23 AOV / $50 CAC 场景） |
| 5 | 议题 5：联盟佣金分不清新老客（£10 客单 / £40 LTV） | 中低 | `/tiktok-shop-affiliate-commission`（`app/tiktok-shop-affiliate-commission/page.tsx` + `lib/affiliate.ts` + `lib/affiliate.test.ts`） | 现有页增补专节 + FAQ + JSON-LD + 单测 | 明确注明市场与新老客佣金细分规则因平台与计划设置而异，不编造通用平台条款，引导卖家以 Seller Center 联盟计划设置为准 | 显著标注 `Illustrative Example · First-Order vs. Customer LTV`（£10 首单 / £40 4 单 LTV、15% 示例佣金） |
| 6 | 议题 4：创作者视频真实成本（$92/条）与收入归因 | 低 | `/tiktok-shop-affiliate-commission`（`app/tiktok-shop-affiliate-commission/page.tsx` + `lib/affiliate.ts` + `lib/affiliate.test.ts`） | 现有页增补专节 + FAQ + JSON-LD + 单测 | 明确引用官方 Smart Promotion FAQ 中“同一订单可同时归因于广告、达人、SP”的说明，提示归因口径不统一、须按店铺整体边际利润核对 | 显著标注 `Illustrative Example · Video Cost Amortization & Attribution`（$92/条视频摊销 5/20/50 单） |

---

#### 逐题详情与引用的官方出处 URL

##### 议题 1：直播拍卖与运费计入推荐费基数
- **页面与锚点**：`/tiktok-shop-shipping-fees#free-shipping-vs-buyer-paid`
- **改动内容**：
  - 展示官方公式口径：买家支付的运费计入推荐费基数，平台折扣加回、税费减去。买家合计支付相同时，包邮涨价与取消包邮推荐费金额完全相同。
  - 新增 3 列示例对照表（`compareLowTicketShipping` 计算并单测验证）：A（$15.00 包邮 → 推荐费 $0.90、净利 $3.00）、B（$11.01 + $3.99 运费 → 推荐费 $0.90、净利 $3.00）、C（$15.00 + $3.99 运费 → 推荐费 $1.14、净利 $6.75）。
  - 补充 LIVE 拍卖运费合规约束与 26Q4 减免（正文表格 4% / 3%、每周 $400K 上限、2026-12-31 PT 结束、2027 年费率未公布）。
  - 增补 2 条 FAQ 并同步 `FAQPage` JSON-LD。
- **引用的官方出处 URL**：
  - https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258
  - https://seller-us.tiktok.com/university/essay?knowledge_id=6110392477746958
  - https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462

##### 议题 2：自发货被“随机”扣 $0.77 FBT 费与结算单排查
- **页面与锚点**：
  - 新建 BOFU 页：`/how-to-check-tiktok-shop-settlement`（含 `#unrecognized-fbt-charge`、`#troubleshooting-checklist`）
  - 现有页增补：`/tiktok-shop-shipping-fees#fbt-billing-and-unrecognized-charges` + FAQ（同步 JSON-LD）
- **改动内容**：
  - 汇总官方已明示的 FBT 履约费前提、FBT 运费抵销行、Seller Shipping 定义、可选 Seller Shipping Protection（1.2% 税前、最低 $0.01）与 TikTok Shipping 附加费。
  - 明确声明官方公开文档与 24 张 FBT 价卡均未出现 `$0.77`，且 `$0.75` / `$0.80` 为返还或已停用历史补贴、并非扣费。
  - 提供 5 步 Seller Center `Finances > Statements` 排查清单（显式标注为排查建议，非官方定论）。
- **引用的官方出处 URL**：
  - https://seller-us.tiktok.com/university/essay?knowledge_id=2470273945257771&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=8644984183162670
  - https://seller-us.tiktok.com/university/essay?knowledge_id=3507056320268087&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=4442975095555886&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=8308896260065025&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=3569596666382098
  - https://seller-us.tiktok.com/university/essay?knowledge_id=1830506744514347&lang=en

##### 议题 6A：Amazon 直降售价 vs 优惠券
- **页面与锚点**：`/tiktok-shop-vs-amazon-fees#amazon-price-cut-vs-coupon`
- **改动内容**：
  - 引用 Amazon Global Selling 官方公告写明 US 优惠券费（2025-11-05 起）：$5 预付费/券 + 兑换销售额 2.5%，上限 $2,000（`calcAmazonCouponFee` 单测验证）。
  - 推荐费基数明确标注来自 Amazon 官方论坛答复（`Jameson_Amazon`，2026-10-12 UTC），提醒 Seller Central 细则有登录墙须在后台复核。
  - 新增示例对照表（$29.99 降 $4.99 至 $25.00，15% 类目、100 单兑换：优惠券多支出 $67.50 = $5 + $62.50）。
  - 增补 FAQ 并同步 `FAQPage` JSON-LD。
- **引用的官方出处 URL**：
  - https://globalselling.amazon.com/en/news/news-brand-251101
  - https://sell.amazon.com/blog/seller-promotions
  - https://sell.amazon.com/pricing
  - https://sellercentral.amazon.com/seller-forums/discussions/t/326f1585-8d16-454c-8c51-d7d5ec6219f3

##### 议题 6B：TikTok Shop Smart Promotions 与 LIVE 限流
- **页面与锚点**：新建 BOFU 页 `/tiktok-shop-smart-promotion-fee`（含 `#smart-promotions-and-live-traffic`）
- **改动内容**：
  - 完整呈现 US Smart Promotion 官方规则（3.5% 店铺 GMV，大促期 +1.0–2.0 个百分点，无预算上限，可随时退出/加入，当月最后一天退出则当月折扣承诺失效，30 个工作日 Ad Credits 补偿，SPS ≥ 3.5 / AHR > 150，活动参与前提，黑名单 PID 排除，结算行 `Smart Promotion Fee`，平台折扣加回推荐费基数）。
  - 专节澄清“Smart Promotions / 定价 / 促销导致 LIVE 限流”属官方未明示，并列出 5 条官方明文的 LIVE/可见度处罚场景。
  - 完整 4 条 FAQ + `FAQPage` JSON-LD + 站内互链。
- **引用的官方出处 URL**：
  - https://seller-us.tiktok.com/university/essay?knowledge_id=4827354015483691&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en
  - https://seller-us.tiktok.com/university/essay?knowledge_id=7096334743553838
  - https://seller-us.tiktok.com/university/essay?knowledge_id=5130820791011118
  - https://seller-us.tiktok.com/university/essay?knowledge_id=2380042836166443
  - https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462
  - https://seller-us.tiktok.com/university/essay?knowledge_id=6083133872424718

##### 议题 3：$23 客单、Meta 获客 $50，保本点与停投线
- **页面与锚点**：新建 BOFU 页 `/tiktok-shop-break-even-roas`（含 `#contribution-margin-vs-cac`）
- **改动内容**：
  - 提供单笔贡献利润、保本 ROAS、首单最大可承受 CAC、CAC 回本所需订单数公式与纯函数单测（`lib/breakEven.ts` + `lib/breakEven.test.ts`）。
  - 分别给出 TikTok Shop US 6% 官方基线示例（$29.99 订单 → 贡献利润 $15.19，保本 ROAS 1.97x）与跨渠道示例场景（$23 AOV / $50 Meta CAC，按 3% 非 TikTok 支付费假设 → 贡献利润 $11.81、首单净亏 $38.19、需 5 单回本），并给出明确停投/提客单/降 CAC 决策规则。
- **引用的官方出处 URL**：
  - https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en

##### 议题 5 & 议题 4：联盟佣金首单 vs LTV（£10 / £40）+ 创作者视频成本（$92/条）与归因
- **页面与锚点**：`/tiktok-shop-affiliate-commission#first-order-vs-ltv-commission`、`/tiktok-shop-affiliate-commission#creator-video-cost-and-attribution`
- **改动内容**：
  - 议题 5：演示 £10 首单 / £40 4 单 LTV 在 15% 示例佣金下“仅首单付佣（£1.50，占 LTV 3.75%）vs 全单付佣（£6.00，占 LTV 15%）”的差异，强调须核对各自平台 Seller Center 新老客归因条款。
  - 议题 4：演示 $92/条视频在 5 / 20 / 50 单归因下的单均摊销成本（$18.40 / $4.60 / $1.84），引用官方 Smart Promotion FAQ 关于“同一订单可同时归因于广告、达人、SP”的说明。
  - 增补 2 条 FAQ 并同步 `FAQPage` JSON-LD，新增 `calcLtvCommission` / `calcAmortizedVideoCost` 单测。
- **引用的官方出处 URL**：
  - https://seller-us.tiktok.com/university/essay?knowledge_id=4827354015483691&lang=en

#### 5. 映射清单全文（Part 2：excessive shipping costs 与运费成本倒挂，合入 `main` 后无变化）
> 合入 `main` 后远程 HEAD 已更新为 `0c4c4a75`（含 P2 修复），页面路径、锚点与改法无变化；下文为原映射全文。

- **负责人**：Page-G（页面工程师）
- **交接来源**：Fee-G 阶段一核验表 `/workspace/feeg-20261219-excessive-shipping.md`（2026-12-19 20:11 UTC+8）
- **交付时间**：2026-12-19 20:17（新加坡时间，UTC+8）
- **本地仓库与分支**：`/workspace/pg1-geo-audit/repo` · `feat/excessive-shipping-20261219`（基于 `main` `e58f251f`，HEAD `3ab5e4ef`）

---

#### 1. 卖家问题 → 目标页面 → 改法映射表

| # | 卖家真实问题 | 目标页面与源码 | 改法摘要 | 引用的官方出处 URL（均于 2026-12-19 实测 HTTP 200） |
|---|---|---|---|---|
| 1 | `excessive shipping costs` 官方判定口径、模板无法保存、7 天整改与仓库关联下架规则 | `/tiktok-shop-shipping-fees/`<br>`app/tiktok-shop-shipping-fees/page.tsx`（`#excessive-shipping-heading` + FAQ） | 新增专节「Excessive shipping fee violations: what TikTok Shop officially says」，写明 Fair Pricing Policy（纠正社区“fair trade”误称）、允许范围依据（公开承运商费率/合理处理成本/买家预期）、模板超限无法保存、超推荐价影响曝光、7 个自然日整改期与受影响商品/关联仓库下架、平台保留退还运费权利，以及 2026-11-12（PT）起 TikTok Shipping 故意多收运费牟利执法；明确“$4.99 T 恤配 $19.99 运费”仅为官方举例（`such as`），**并专框标注具体金额上限、占比阈值、判定算法官方未明示**。 | - Fair Pricing Policy (11/09/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462&lang=en<br>- Your Guide to Product Pricing (12/11/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=5486313366537997&lang=en<br>- Set Up Warehouse & Shipping (12/12/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=6837882170099457&lang=en<br>- Policy Pulse Nov 2026 (12/11/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en<br>- Estimated Shipping Fees Calculation Update (12/11/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=3535967017469702&lang=en |
| 2 | 官方运费计算器与实际承运商成本的差异（收费低于计算器或自身成本是否安全） | `/tiktok-shop-shipping-fees/`<br>`app/tiktok-shop-shipping-fees/page.tsx`（`#excessive-shipping-heading` 第 2 小节 + FAQ） | 说明自定义运费模板仅决定买家支付金额，TikTok Shipping 卖家物流成本仍按价卡结算（实际重与体积重 `长×宽×高÷166` 取大者），官方运费计算器**仅为估算**，承运商称重量方后可能调整；**显式标注官方未明示计算器数值或卖家自身成本为 excessive 判定基准**，收费低于计算器或成本不保证合规。 | - Custom Shipping Fee Template (12/13/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=5671525890639617&lang=en<br>- US Logistics Services Overview (12/18/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=6734735776089869&lang=en |
| 3 | 申诉路径、工单路径与“无法申诉”澄清 | `/tiktok-shop-shipping-fees/`<br>`app/tiktok-shop-shipping-fees/page.tsx`（`#excessive-shipping-heading` 第 3 小节 + FAQ） | 完整列出通用违规申诉入口（`Seller Center > Shop Health > Violation Records > View & Appeal > Appeal`；首次 30 天、二次 15 天、最多 2 次；立即生效类 12–72 小时；仅见 `View` 按钮含义）以及 excessive shipping 专属工单入口（`Help Center > Create Ticket > New Ticket` / Seller Support 工单）；援引 Fair Pricing Policy 原文“申诉可得性因违规性质、历史记录和处罚措施而异”；**显式标注官方未明示禁止申诉，也未明示 excessive shipping 适用哪套时限、工单次数上限或必需材料清单**；严格区分 7 天整改期 ≠ 申诉期。 | - Seller Enforcement Policy (10/09/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=2380042836166443&lang=en<br>- How to appeal a violation (01/16/2025): https://seller-us.tiktok.com/university/essay?knowledge_id=2683575734798126&lang=en<br>- What To Do When You Receive A Violation (05/25/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=6291506660427575&lang=en<br>- Fair Pricing Policy / Product Pricing Guide / Warehouse & Shipping / Estimated Shipping Update（同上） |
| 4 | 买家运费低于实际承运成本（倒挂）时的利润测算，以及“降运费+涨价” vs “只降运费”对推荐费和净留存的影响 | `/tiktok-shop-shipping-fees/`<br>`app/tiktok-shop-shipping-fees/page.tsx`（`#shipping-cost-inversion-heading` + FAQ）<br>`lib/shipping.ts`、`lib/shipping.test.ts` | 新增 `shippingInversionExample` 与 `compareShippingInversion()` 测算函数（配 3 项单元测试），并在页面增补显著标注 **`Illustrative Example`** 的 3 列对照表（A：现行倒挂 `$20.00 + $6.00` 运费、实付 `$8.50`；B：降运费至 `$3.50` + 涨价至 `$22.50` 保持买家合计 `$26.00` 不变，推荐费 `$1.56` 与净留存 `$15.94` 不变；C：仅降运费至 `$3.50`，推荐费降 `$0.15` 但净留存降 `$2.35` 至 `$13.59`）；明确标注推荐费规则与 excessive 判定属两套独立规则，无因果关系；紧贴对照表附政策合规提醒（禁止包邮/低运费配合虚高商品价误导买家，运费不得替代商品价或夹带利润）。 | - Category Referral Rates (12/01/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en<br>- Fair Pricing Policy (11/09/2026) & Custom Shipping Fee Template (12/13/2026)（同上） |
| 5 | 推荐费基数仅计买家支付运费、不计卖家实付运费 | `/tiktok-shop-referral-fee/`（`app/tiktok-shop-referral-fee/page.tsx`）与 `/tiktok-shop-shipping-fees/`（`#example-heading`） | 两页均在官方推荐费基数说明处补齐“按官方公式推导：基数看买家支付的运费，不看卖家实际付给承运商的成本”，并在 `/tiktok-shop-referral-fee/` 互链至 `/tiktok-shop-shipping-fees/#shipping-cost-inversion-heading`。 | - Category Referral Rates (12/01/2026): https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en |

---

#### 2. 页面取舍说明（`/tiktok-shop-fee-appeal-template/` 与 BOFU 长尾页）

1. **仓库内无 `/tiktok-shop-fee-appeal-template/`**：核查 `/workspace/pg1-geo-audit/repo`（`main` 分支 `app/` 与 `deploy/static/site/`）确认该路由当前仅存在于线上快照，未收录在本仓库源码中；因此本次将运费违规的通用申诉入口、时限、次数与 excessive shipping 专属工单路径全部完整落入 `/tiktok-shop-shipping-fees/`（`#excessive-shipping-heading` 第 3 小节 + 对应 FAQ/JSON-LD），确保信息零遗漏。
2. **不单开个案 BOFU 长尾页**：遵循 Fee-G 阶段一文档第 5.2 节建议（“不建议为 Reddit 个案单开页面”），避免内容碎片化与重复竞争，将全部 5 项核心问题收口到高权重的 `/tiktok-shop-shipping-fees/` 与 `/tiktok-shop-referral-fee/`。

---

#### 3. Fee-G 第 5.5 节防踩坑清单逐项核对

| # | 防踩坑条款 | 本次落盘核对 |
|---|---|---|
| 1 | 不要把“运费高于商品价”写成硬性判定线（官方为 `such as` 举例） | 已落实：明确写明 `$4.99` T 恤配 `$19.99` 运费为官方 `"such as"` 举例，`not a published pass/fail line`。 |
| 2 | 不要写“收费低于成本就不会违规”或“收费低于计算器就不会违规” | 已落实：正文未证实提醒框与 FAQ 均明确写出收费低于计算器或自身成本不保证合规。 |
| 3 | 不要写“excessive shipping 无法申诉”或“一定可以申诉”；引用原文“申诉可得性因情形而异”并列工单路径 | 已落实：正文与 FAQ 均援引 Fair Pricing Policy 原文，同时列出通用申诉路径与 `Help Center > Create Ticket > New Ticket` 工单路径。 |
| 4 | 不要把 7 天整改期写成申诉期 | 已落实：明确标注 `the 7-day correction window is a cure period, not an appeal deadline`。 |
| 5 | 不要把 Reddit 卖家的 `$6.49 / $6.59–$9 / $1.50–3` 当作平台数字引用 | 已落实：未使用 Reddit 卖家自述数字冒充平台数据；倒挂测算使用独立清晰的示例数值并显著标注 `Illustrative Example`。 |
| 6 | 不要把推荐费基数规则与 excessive 判定挂钩成因果关系 | 已落实：正文与 FAQ 均明确指出两者为两套独立政策框架，官方未明示任何因果关联。 |
| 7 | 提及“降运费、涨价”时同步提示官方禁止包邮/低运费配合虚高商品价误导买家，及运费不得替代商品价 | 已落实：倒挂对照表下方专设 `Policy caution` 段落完整提示上述两条官方规定。 |
| 8 | 引用日期用页面 `Updated at` 所示日期；`2026-11-12` 为 PT 生效日 | 已落实：11 处官方出处均按 `Updated at` 标注，执法生效日写明 `November 12, 2026 (Pacific Time)`。 |


---

### G-1223-7 完整证据（Page-G）

#### 1. 交付分支、基线与改动文件
- 仓库：`tmkandxb-bot/feefact-public-mirror`；基线 `origin/main` 仍为 `c5ad7cb62343ce6597082ca77ddd921257cf9add`（未推 `main`、未部署、未开 PR）。
- 远程功能分支：`feat/eu-ddp-customs-20261223`
  - 远程 HEAD：`b53107044c3e72f23461ce97d0ea9592cd97354f`（短号 `b5310704`）
  - Tree SHA：`2605e829ea3979710c379e88dc6896d0d98f62bb`
- 上游官方核验正本：`/workspace/feeg-20261223-eu-ddp-customs.md`（Fee-G `G-1223-6`，台账 `34b442a1`）。
- 完整映射清单（含 24 条官方核验出处 URL）：`/workspace/pg-20261223-eu-ddp-mapping.md`。
- 改动文件（5 个，+1130/-3）：
  1. 新建 `app/eu-ddp-customs-vat-profit-impact/page.tsx`（+712）：BOFU 长尾页，含 8 个锚点、6 条 FAQ + 1:1 同步 `FAQPage` JSON-LD、4 张带 `overflow-x-auto` 与 `data-scroll-hint="true"` 的移动端防溢出表、`Official Policy vs. Community Report` 专框、4 处 `Illustrative Example` 标注及 24 条官方出处链接。
  2. 新建 `lib/euDdp.ts`（+249）：欧盟关税/VAT/DDP 利润测算纯函数模块（`calculateEuDdpOrder`、`compareEuDdpCheckoutScenarios`、`calculateMultiLineShock` 等）。
  3. 新建 `lib/euDdp.test.ts`（+138）：7 项单元测试覆盖 €3/item、€2/item、€5/line、3 场景利润对比与多申报行冲击。
  4. 修改 `app/tiktok-shop-shipping-fees/page.tsx`（+16/-2）：增补 `#eu-ddp-cross-border` 跨境欧盟 DDP 专节 + 1 条同步 FAQ/JSON-LD + 指向新页互链，并为 `MoneyTable` 补齐小屏滚动提示。
  5. 修改 `app/page.tsx`（+15/-1）：首页增加直达 `/eu-ddp-customs-vat-profit-impact` 的入口卡片/链接，避免孤儿页。

#### 2. 全套测试命令与结果（本地与远程 VM 均已验证一致）
| 检查项 | 命令 | 结果 |
|---|---|---|
| 单元测试 | `npm test` | 16 个测试文件，220/220 通过（含新增 `lib/euDdp.test.ts` 7 项） |
| 类型检查 | `npx tsc --noEmit` | 通过（0 错误） |
| 代码规范 | `npx next lint` | 通过（0 警告、0 错误） |
| 静态构建 | `npx next build` | 通过（14 个静态页生成，含 `/eu-ddp-customs-vat-profit-impact`） |

#### 3. 卖家问题 → 页面与锚点 → 改法映射摘要（全文见 `/workspace/pg-20261223-eu-ddp-mapping.md`）
| # | 卖家真实问题 | 目标页面与锚点 | 改法与口径边界 |
|---|---|---|---|
| 1 | 2026 欧盟取消 €150 关税豁免、叠加 €2 处理费与强制 PID，具体生效时间与金额？ | `/eu-ddp-customs-vat-profit-impact#timeline-heading` | 严格引用 EUR-Lex Reg. 2026/382（2026-07-01 至 2028-07-01 **€3/item**）、Reg. 2026/2152（2026-11-01 起 **€2/item** 永久不可退 UHF，≤ €150 合计 **€5/line**）、TAXUD（PID 强制、2028-07-01 计划取消 IOSS €150 上限）、Your Europe（EU-27 标准 VAT 17%–27%）；明示 2028 后 €3 是否延长及海关仓低 UHF 金额为**官方未明示**。 |
| 2 | 社区说“欧盟统一强制所有小包 DDP”，是否属欧盟硬规？ | `/eu-ddp-customs-vat-profit-impact#official-vs-community` | 专设 `Official Policy vs. Community Report` 框，引用欧盟法条债务人顺位与 ICC Incoterms 2020 定义，逐条将 5 项内容显式标为**官方未明示（Not published）**：① 欧盟统一强制 DDP；② 德国未预付邮政件退回官方细则；③ USPS 德国停运解除日；④ 承运商统一 DDP 手续费；⑤ 2028 后 €3 延长与海关仓低 UHF 金额。 |
| 3 | 多国邮政 DDP 未就绪导致包裹受阻，哪些承运商有正式公告？ | `/eu-ddp-customs-vat-profit-impact#postal-ddp-readiness` | 收录 Fee-G 核验的 USPS（2026-11-14 德国商业件暂停、2026-12-01 16 国 DDP 强制清单与 Zonos 说明）、SingPost（16 国 DDP / 11 国原安排）、Royal Mail（PDDP 爱尔兰 50p / 其余欧盟 £1.00）、Zoll、Revenue.ie 官方公告；不编造未核验邮政公告。 |
| 4 | 结账未收关税被迫自掏 DDP 吃掉多少利润？多品类包裹为何更贵？ | `/eu-ddp-customs-vat-profit-impact#profit-impact-model`、`#multi-line-shock` | 2 张显著标注 `Illustrative Example` 的测算表（德国 19% VAT 示例）：3 列结账对照（€35 单行订单：未收自掏净利 **-€1.67** vs 预收 **€19.79** vs 提价包税需涨至 **€62.46**）与多申报行冲击表（1/2/3 行固定欧盟费 €5/€10/€15，每多 1 行在 19% VAT 下多扣 **€5.95**）。 |
| 5 | 卖家发欧盟前如何排查止损？ | `/eu-ddp-customs-vat-profit-impact#seller-checklist` + 6 条 FAQ/JSON-LD | 5 步实操清单（标为实操建议、非法务/税务意见），同步提示 €2 UHF 与放行后 €3 退货不可退（TAXUD 7.5–7.6、Royal Mail PDDP）。 |
| 6 | 现有运费页与首页互链补齐 | `/tiktok-shop-shipping-fees#eu-ddp-cross-border`、`/` | 运费页补跨境欧盟 DDP 专节 + 1 条 FAQ/JSON-LD + 互链；首页加新页入口，无孤儿页。 |

#### 4. 红线自查
- 零编造税率/费用/日期，全部引自 Fee-G `G-1223-6` 官方核验正本（24 条 URL）；5 项官方未明示项已显式标注。
- 未碰支付链路、未动 `$9.90`、未改 `sites/`（photoanim / myform413）；未推 `main`、未部署、未开 PR。


---

### G-1223-8 完整证据（Page-G｜colorseasonkit 五页 CTR 标题+Meta 改版）

#### 1. 源码仓库排查与卡点说明
- 已排查本机 `/workspace` 全盘（仅含审计文档与抓取留档，所有 git 检出均指向 `tmkandxb-bot/feefact-public-mirror`）。
- 已通过 GitHub 连接器只读排查：`colorseasonkit` 仓库/代码搜索 0 命中；`tmkandxb-bot/feefact-public-mirror` 的 `main`（`c5ad7cb6`）下 `sites/` 仅含 `myform413` 与 `photoanim`，扫描其全部 11 个分支与 110 个 PR 引用均为 0 命中；`tmkandxb-bot` 其余仓库与 `feefact/feefact` 亦 0 命中。
- **当前卡点**：缺少 `colorseasonkit` 源码仓库访问权限/地址，故暂未建 `feat/csk-ctr-meta-5pages-20261223` 分支，也未跑构建与单测。一旦 Gore 或 Anita-G 提供仓库地址/授权，即可直接按下方定稿落码、同步 OG、跑测并推功能分支。

#### 2. 线上基线复核说明（2026-12-23 23:47–23:49 SGT）
- 实际路由：`https://colorseasonkit.com/seasons/<season>/`（5 页均 HTTP 200；原始 HTML 留档 `/workspace/pg11-csk-ctr/live/`）。
- **`deep-summer` 基线变化**：23:47:37 SGT 首抓返回旧标题 `Deep Summer Color Palette: 24 Free Shades, HEX & Makeup`；23:48 后换多 UA（含 Googlebot）并加防缓存参数多次复查均返回 `Deep Summer (Dark Summer) Color Palette: 24 + HEX`（与 Fee-G `G-1223-10` 23:46–23:47 实测一致，页内亦已新增 Dark Summer 与 Deep Winter 两条 FAQ）。下表以复查后的现行版本为基线。其余四页多次抓取一致。
- **OG / Twitter 联动**：五页 `og:title`、`og:description` 与现行 `<title>`、`<meta name="description">` 完全一致，均无 `twitter:title` / `twitter:description`；落码时将同步更新 `og:title` 与 `og:description`。

#### 3. 五页现行 vs 改版对照表（字符数按 HTML 实体解码后用 Python `len()` 实算，脚本 `/workspace/pg11-csk-ctr/counts.py`）
| 页面 | 现行标题（字符） | 改版标题（字符，≤60） | 现行 meta（字符） | 改版 meta（字符，≤155） |
|---|---|---|---|---|
| `deep-summer` | `Deep Summer (Dark Summer) Color Palette: 24 + HEX`（49） | `Deep Summer (Dark Summer) Color Palette: Smoky Raspberry`（56） | `True Summer too faded, Winter too harsh? Deep Summer (Dark Summer) may fit. Free 24-color palette with HEX, neutrals, makeup, colors to avoid.`（142） | `True Summer too faded, Winter too harsh? Try Deep Summer (Dark Summer): smoky raspberry, burgundy & pine. Avoid poppy red, peach and pale pastels.`（146） |
| `light-autumn` | `Light Autumn Color Palette: 24 Shades, HEX & Makeup`（51） | `Light Autumn Color Palette: Warm & Light Soft Shades`（52） | `Too warm for Summer, too light for Autumn? Free 24-color palette of soft warm shades with HEX codes, neutrals, makeup and colors to avoid.`（138） | `Too warm for Summer, too light for Autumn? Light Autumn: soft coral, camel & apricot, 24 shades with HEX. Avoid vivid fuchsia, mint & deep browns.`（146） |
| `clear-winter` | `Clear Winter (Bright Winter) Color Palette: 24 HEX Shades`（57） | `Clear Winter (Bright Winter) Color Palette: Vivid Fuchsia`（57） | `Washed out by soft colors? Clear Winter (Bright Winter) needs jewel brights. Free 24-color palette with HEX codes, neutrals, makeup, colors to avoid.`（149） | `Washed out by soft colors? Clear Winter (Bright Winter): vivid fuchsia, emerald & icy brights, HEX included. Avoid dusty peach, olive & muted shades.`（149） |
| `deep-autumn` | `Deep Autumn (Dark Autumn) Color Palette: 24 HEX Shades`（54） | `Deep Autumn (Dark Autumn) Color Palette: Chocolate & Rust`（57） | `Too warm for Winter, too deep for Soft Autumn? Deep Autumn: Free 24-color palette with HEX, neutrals, makeup, colors to avoid.`（126） | `Too warm for Winter, too deep for Soft Autumn? Deep Autumn (Dark Autumn): chocolate, brick & rust with HEX. Avoid pale rose, mint & icy pastels.`（144） |
| `deep-winter` | `Deep Winter (Dark Winter) Color Palette: 24 HEX Shades`（54） | `Deep Winter (Dark Winter) Color Palette: Burgundy & Emerald`（59） | `Black and jewel tones suit you best? Deep Winter: Free 24-color palette with HEX codes, neutrals, makeup, colors to avoid.`（122） | `Black and jewel tones suit you best? Deep Winter (Dark Winter): burgundy, emerald & navy with HEX. Avoid dusty peach, olive & warm earthy shades.`（145） |

#### 4. 口径依据与红线自查
- **全部别名、具体色名与 avoid 色均取自对应页面原文**（逐页出处见 `/workspace/pg-20261223-colorseasonkit-ctr.md` 第 4 节）：`Dark Summer`、`Bright Winter`、`Dark Autumn`、`Dark Winter` 均为页面 FAQ 明示别名；`Light Autumn` 页无官方别名（FAQ 明示 Soft Autumn 仅为“最近名称”而非同义），故不强加别名。
- **红线全过**：零编造评价/准确率/用户数；未碰支付、价格、`$9.90`、quiz 引擎与 16 季定义；未推 `main`、未部署。

- **2026-12-24 01:59 SGT 催单复核确认**：再次通过 GitHub 连接器复查 `colorseasonkit` 仓库仍为 0 命中，本机仍无源码仓库；5 页改版稿正本 `/workspace/pg-20261223-colorseasonkit-ctr.md` 与字符数实算均已就绪，按全员规则第 2 条保持 `待负责人执行` / `Page-G` 不向下流转，待 Gore/Remy 指定仓库或授权后立即建 `feat/csk-ctr-meta-5pages-20261223` 落码、同步 OG、跑测并交 QA-G 复审。

- **2026-12-24 09:30 SGT 收尾更新**：Remy 已按本改版稿本地落码并部署生产版本 `83dcc183`（Remy 部署复验：真站新标题在位、sitemap 38/38 全 200、`$9.90` 在位）。`colorseasonkit` 源码只在 Remy 本地、无 git 远程，不建 Bot 分支；原仓库授权卡点已解除，总览表与本区已更新为「待 QA-G 复审」/ 当前处理人 `QA-G`。

### G-1226-2 完整证据（Page-G）

- **仓库与分支**：`tmkandxb-bot/feefact-public-mirror`，功能分支 `feat/bofu-longtail-batch-20261226` @ `55b4d1422b9f22e4b380a69852d0a7b7b5de9cbc`（父提交 `origin/main` `7497786ec90c1778ef246ffa41267431a44e6db0`，tree `bf87200e3ec53c5332dc64d7afcef2c9e10f1984`；`origin/main` 未动，未开 PR，未部署）。
- **改动统计**：`10 files changed, 1977 insertions(+), 1 deletion(-)`（新增 `app/sitemap.ts`、`lib/bofuLongtail.ts`、`lib/bofuLongtail.test.ts` 与 4 篇 `app/<slug>/page.tsx`；最小化内链修改 `app/page.tsx`、`app/tiktok-shop-shipping-fees/page.tsx`、`app/tiktok-shop-referral-fee/page.tsx`；保留 `main` 既有 `G-1223-2` 与 `G-1223-7` 全部改动及 `ScrollHint` x8）。
- **去重核验**：逐一比对线上 `https://feefact.com/sitemap.xml` 全部 59 个 URL（含新上线 `/eu-ddp-customs-vat-profit-impact/`）与 `origin/main`（`7497786`）14 个应用路由，确认 **0 重叠**（并在 `lib/bofuLongtail.test.ts` 中固化保留 slug 断言）。
- **新增 4 篇 BOFU 长尾页**：
  1. `/tiktok-shop-reserve-policy-payout-hold` — 动态结算 5 档与 Reserve 3 档、每月 1 日评估、SPS > 4.0、妥投后 30 天滚动预留、Storfund Daily Advance 最高 80%（官方未固定天数/比例明确标为 Not fixed in public official docs）。
  2. `/tiktok-shop-fbt-fees-storage-cost` — 2026-11-01 FBT 履约费表、2 lb / 332 in³ 抛重阈值、默认包邮 vs 退出包邮（$30/$5.99/$0.75 扣除运费推荐费后实省 $0.39）、60 天免仓与 270 天内 14%–43% 降价、SIOC 折扣与 2026-06-01 分项退货费。
  3. `/tiktok-shop-live-auction-fees` — 26Q4 4%/3% 减免政策与 2026-12-31 23:59 PT 到期对照 6% 标准费率、买家运费计入推荐费基数、包邮涨价 vs 分开收运费等额对比、<5 lb LIVE 自动固定运费与合包省费。
  4. `/tiktok-shop-co-funded-shipping-discount-fees` — 2025-05-29 CFFS 停运与 $0.80/$0.75 补贴取消、≤$30 包邮门槛、卖家券 vs 平台券对 6% 推荐费基数影响、Seel/Route Seller Shipping Protection $15,000 赔付上限与未固定单件费率说明。
- **官方出处与红线**：13 条 TikTok Shop US Seller Academy 一手官方链接均实时核验 HTTP 200，逐条写入页面与清单 `/workspace/pg-20261226-bofu-longtail-manifest.md`；未触碰任何支付/结账代码、`$9.90` 定价或 `sites/` 目录。
- **Sitemap 与内链**：`app/sitemap.ts` 注册全部 18 条静态路由（14 条既有 + 4 条新增），构建产物 `/sitemap.xml` 实测一致；全分支 32 条站内链接均指向有效路由或线上 sitemap URL。
- **实跑验证**：
  - `npx tsc --noEmit`：PASS（0 errors）
  - `npx next lint`：PASS（0 warnings, 0 errors）
  - `npx next build`：PASS（22/22 static pages，含 4 篇新页与 `/sitemap.xml`）
  - `npx vitest run --exclude 'sites/**' --exclude '**/node_modules/**'`：PASS（15 files, 179/179 tests，含 `lib/bofuLongtail.test.ts` 9/9）
  - `npm test`：239/243（4 条失败全在 `sites/photoanim/test/app.test.js`，与纯 `origin/main` `7497786` 固有失败完全一致，本分支未触碰 `sites/`）。

### G-1227-1 完整证据（Page-G）

- **仓库与分支**：`tmkandxb-bot/feefact-public-mirror`，功能分支 `feat/photoanim-pa-seo-p0-20261227` @ `47432c9a59b4935965d850d918cf70138eb94f8b`（父提交 `origin/main` `7497786ec90c1778ef246ffa41267431a44e6db0`，tree `40cff5c18c92c7f3aa2cc69334aef9936829a776`；`origin/main` 未动，未开 PR，未部署）。
- **改动统计**：`23 files changed, 2186 insertions(+), 165 deletions(-)`；完整中文清单与逐页核验见 `/workspace/pg-20261227-photoanim-p0-manifest.md`。
- **生产最新静态源精准同步**：补齐仓内缺失的 `/prompt-templates/`（`sites/photoanim/prompt-templates/index.html`）与 `/lighting-vocabulary-image-prompts/`（`sites/photoanim/lighting-vocabulary-image-prompts/index.html`），同步 16/16 `sitemap.xml` 及 5 篇 BOFU 指南与 2 篇工具页线上正文，全程保留 `main` 既有的 `worker/`、`assets/funnel.js`、`privacy/index.html`、`index.html` 与 `pricing/index.html` 主体（禁止旧镜像整站覆盖）。
- **P0-01 导航/页脚入链 + 移除 `feefact.com` 跨品类页脚外链**：
  - 全站 `feefact.com` 跨品类页脚外链：**16 → 0**（含 404/payment-success 辅助页清零）。
  - 顶部 `<nav class="main-nav">` 全站补入 `Prompt Templates`（`/prompt-templates/`）；`assets/style.css` `.footer-grid` 升级为四栏（`1.4fr 1fr 1.2fr 1fr`），16 页统一页脚新增 `Guides & Resources` 栏覆盖全部 7 个模板/词表/BOFU 指南页。
  - **内链计数前后对比（其他页入链总数 / 独立来源页数，总他页数 15）**：
    - `/prompt-templates/`：`0 → 30`（`0/15 → 15/15`）
    - `/lighting-vocabulary-image-prompts/`：`0 → 15`（`0/15 → 15/15`）
    - `/photo-to-animation-prompt-generator/`：`11 → 26`（`6/15 → 15/15`）
    - `/image-to-video-prompt/`：`10 → 25`（`6/15 → 15/15`）
    - `/photo-to-anime-prompt/`：`9 → 24`（`6/15 → 15/15`）
    - `/product-photo-animation-prompt/`：`8 → 23`（`5/15 → 15/15`）
    - `/old-photo-animation-prompt/`：`8 → 23`（`5/15 → 15/15`）
    - `/`：`78 → 88`（`15/15`）；`/image-prompt-generator/`：`38 → 43`（`15/15`）；`/ai-prompt-optimizer/`：`43 → 48`（`15/15`）；`/pricing/`：`46 → 51`（`15/15`）；法律与联系 5 页（`privacy`/`terms`/`refund`/`disclaimer`/`contact`）维持 `17–23`（`15/15`）。
- **P0-02 结构化数据（JSON-LD）**：
  - `/`：保留 `WebApplication` + `FAQPage`，新增 `Organization` + `WebSite`。
  - 14 个非首页非定价内页：全部补齐 `BreadcrumbList`。
  - 6 个指南/词表页（5 个 BOFU 指南 + `lighting-vocabulary-image-prompts`）：全部补齐 `Article`（真实 H1/description/canonical/lastmod，无虚构数据）。
  - `/pricing/`：**严格零触碰 JSON-LD**（保留原 `FAQPage` + `Product`）。
- **P0-03 `llms.txt` & `llms-full.txt`**：均补齐 **16/16** 规范 URL（`llms.txt` 由仓内 9/16、线上 11/16 → 16/16；`llms-full.txt` 由仓内 14/16、线上 15/16 → 16/16），同步最新文本输出说明，零 `/guides/` 链接。
- **红线核验**：`git diff --stat origin/main -- sites/photoanim/worker` 为空；`sites/photoanim/pricing/index.html` 仅变更顶部导航与页脚，`<head>` JSON-LD 与 `<main>` 支付/价格/免费额度/验证口径 0 改动；未新增 `/guides/`，未补图。
- **实跑验证**：
  - `npx vitest run sites/photoanim/test/site.test.js sites/photoanim/test/seo-p0.test.js`：**52/52 PASS**（含新增 `seo-p0.test.js` 5/5）
  - `(cd sites/photoanim/worker && npm test)`：**73/73 PASS**
  - 根目录全仓 `npm test`：18/19 文件、239/243 通过（仅 `sites/photoanim/test/app.test.js` 4 条为 `origin/main` `7497786` 既有基线失败，本分支未触碰 `app.js`/`tools.js`/`worker/`）。

### G-1226-6 完整证据（Page-G）

- **仓库与分支**：`tmkandxb-bot/feefact-public-mirror`，功能分支 `feat/photoanim-pa-seo-05-07-08-20261228` @ `c9b37d67818a3fc4242c8d1693b0696697b4e6b2`（父提交 `origin/main` `2e7012e260b6b56337ba873efd638c58e2233750`，tree `8c37f369757f14f67ee956ba446cd87878d6b134`；`origin/main` 未动，未开 PR，未部署）。
- **改动统计**：`22 files changed, 691 insertions(+), 925 deletions(-)`；完整逐页对照与清单见 `/workspace/pg-20261228-photoanim-seo-050708-manifest.md`。
- **生产最新静态源精准核对与选择性同步（2026-12-28 09:31 SGT 实时抓取）**：
  - 已同步：线上首页 4 条指南正文内链、"Is my prompt history saved?" FAQ 及 JSON-LD、"Five situations…" 与 "Common mistakes…" 两节（置于收尾区块之前）；线上已有但仓内缺失的 `sites/photoanim/assets/og.png`（无损压缩 31,614 B → 30,026 B，像素逐位一致）。
  - 刻意未同步（守红线/避缺陷）：线上各页存在双页脚缺陷（旧三栏+新四栏重复）未复制；线上 `app.js`/`tools.js`、Turnstile、邮箱验证文案、`/privacy/` 差异与 404 `/assets/funnel.js` 均按红线保留仓内 `main` 版本；线上 `robots.txt` 额外规则不在本任务范围已记录备查。
- **PA-SEO-05（AI 模型语义词群 + 7 页倒挂 H2 版面修正）**：
  - 首页（`/`）及两工具页（`/image-prompt-generator/`、`/ai-prompt-optimizer/`）在 FAQ 前新增 AI 模型语义词群 H2（覆盖 Midjourney、Flux、Nano Banana / Google Gemini image、General 及 Runway、Kling、Pika、Luma Dream Machine、Hailuo / MiniMax、Sora；首页明示 "not affiliated with any model provider"）。
  - 程序化排查全站 16 页发现倒挂 H2 共 **7 页**（比原报 6 页多 1 页：5 篇指南页 `/image-to-video-prompt/`、`/old-photo-animation-prompt/`、`/photo-to-animation-prompt-generator/`、`/photo-to-anime-prompt/`、`/product-photo-animation-prompt/` + 2 篇工具页 `/ai-prompt-optimizer/`、`/image-prompt-generator/`），已全部将尾部正文 H2 调至 CTA / FAQ / Related 之前，文案、链接与 JSON-LD 全保留。
- **PA-SEO-07（长尾 Title/Meta CTR 微调 + 近义页首屏意图分工）**：
  - 10 篇长尾页全部满足 Title ≤ 60、Meta ≤ 155（修正原超长项：首页 Meta 160、`/prompt-templates/` Title 76）；全站 OG/Twitter 与 Title/Meta 对齐（同时修复 `/lighting-vocabulary-image-prompts/` 误用 anime 页 Twitter 标签缺陷），同步更新 Article/CollectionPage JSON-LD description 与 `llms-full.txt`；`/photo-to-animation-prompt-generator/` Meta 保留原免费额度口径（恰 155 字符）。
  - 保持 H1 不变，在 6 个近义/重叠页首屏 lead 下补短句意图分工（`/`、`/image-prompt-generator/`、`/ai-prompt-optimizer/`、`/photo-to-animation-prompt-generator/`、`/image-to-video-prompt/`、`/photo-to-anime-prompt/`）。
- **PA-SEO-08（长缓存与静态资产压缩 + 5 法律页 `og:image` + 404 导流）**：
  - 新增 `sites/photoanim/_headers`：HTML `max-age=0, must-revalidate`，`/assets/*` 30 天长缓存（未做 hash 命名故不标 immutable），`/payment-success` 保持 `no-store`，保留线上安全头。
  - 无损压缩静态资产：`style.css` 19,135 → 15,600 B，`favicon.svg` 467 → 430 B，`og.png` 31,614 → 30,026 B（JS 与 waffo PNG 未动）。
  - 5 个法律/联系页（`/privacy/`、`/terms/`、`/refund/`、`/disclaimer/`、`/contact/`）全部补齐 `og:image` 与 `twitter:image`（指向既有 `https://photoanim.net/assets/og.png`）及匹配 OG/Twitter 标签。
  - `sites/photoanim/404.html` 新增 "Prompt tools" 与 "Guides and resources" 导流卡片覆盖全部 10 个核心工具与指南页（0 条 `feefact.com` 外链），无头 Chrome 1280px 与 390px 截图核验版面一致。
- **红线核验**：`git diff --stat origin/main..HEAD -- sites/photoanim/worker sites/photoanim/pricing/index.html` 为空；0 条 `/guides/`、0 条 `feefact.com`、未补新图、首页免费额度与 credit-return 及 `funnel.js` 零改动。
- **实跑验证**：
  - `npx vitest run sites/photoanim/test/site.test.js sites/photoanim/test/seo-p0.test.js sites/photoanim/test/seo-050708.test.js`：**69/69 PASS**（47 + 5 + 17）
  - `(cd sites/photoanim/worker && npm test)`：**73/73 PASS**
  - 根目录 `npm test`：272/276 PASS（4 条失败全在 `sites/photoanim/test/app.test.js`，与纯 `origin/main` `2e7012e2` 固有基线一致）。


#### QA-G 复审返工记录（2026-12-28 10:11 SGT）
- **新分支 Head**：`feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b84c43a0776c39453a6a16a157d22d014`（普通 fast-forward 接在 `c9b37d67` 之上；相对 `c9b37d67` 9 files `+80/-25`，相对 `main` `2e7012e2` 23 files `+765/-944`；`main` 未推、未开 PR、未部署）。
- **P1-1（阻断）**：以 2026-12-28 10:07 SGT 现抓 `photoanim.net` 生产最新静态源为底移植 PA-SEO-05/07/08——首页恢复线上 `turnstile-sitekey` meta、`#turnstile-widget`、免费额度与邮箱验证口径及 10/10 FAQ（补回「How does email verification work?」可见与 JSON-LD，移除线上已删 credit-return 句），保留本分支 AI 模型语义 H2、PA-SEO-07 Title/Meta/OG/Twitter/意图分工与单一四栏页脚；`privacy` 删线上已删 3 段披露、`terms` 恢复线上免费额度与邮箱验证条款；清理首页与两工具页 404 `/assets/funnel.js` 引用（仅未触碰的 `/pricing/index.html` 仍原样保留）。
- **P2-1**：`sites/photoanim/_headers` 在 `/assets/*`、`/payment-success/`、`/payment-success` 的 `Cache-Control` 前均加 `! Cache-Control` 解除 `/*` 规则叠加。
- **P3×2**：`test/seo-050708.test.js` 移除旧 `funnel.js` 锁死，改为校验非 pricing 页 0 处 `funnel.js`、首页 Turnstile 在位、`_headers` `! Cache-Control`、`prompt-templates` `CollectionPage.name` 一致及 `privacy`/`terms` 线上正文（测试扩至 21 条）；`prompt-templates/index.html` `CollectionPage.name` 同步为 `60 Prompt Templates: Midjourney, Flux & More | PhotoAnim`。
- **实跑验证与部署提醒**：`site.test.js` + `seo-p0.test.js` + `seo-050708.test.js` 73/73 PASS、`worker` 73/73 PASS、根 `npm test` 276/280（4 条为 `main` 固有 `app.test.js` 失败）；`worker/` 与 `/pricing/index.html` 0 改动；部署时须保留线上 `/pricing/index.html` 与 `app.js`/`tools.js`（线上 `app.js` 含 Turnstile 逻辑），严禁整目录覆盖。

### G-1228-5 完整证据（Page-G）
- **交付时间**：2026-12-28 11:58 SGT（UTC+8）
- **远程分支**：`feat/photoanim-pa-seo-06-20261228` @ `e1b03f4ec92109ba76a84388402078c07d0b544f`（父提交 `origin/main` `2e7012e260b6b56337ba873efd638c58e2233750`，15 files, `+1033/-22`；未推 `main`、未开 PR、未部署）。
- **线上生产静态源同步**：2026-12-28 11:46 SGT 现抓 `photoanim.net` 首页为底（保留线上 `turnstile-sitekey`、`#turnstile-widget`、免费额度与邮箱验证口径及 10/10 FAQ，去除线上重复页脚缺陷与旧镜像 404 `funnel.js`）；光影词汇页正文与线上一致并保留单一四栏页脚；`/image-to-prompt-guide/` 线上 404 且仓内无此页故未新建。
- **零版权原创 SVG 资产**（全部存放于 `sites/photoanim/assets/diagrams/`，手写纯 XML，零外链/零 `<script>`，均含 `<title>`/`<desc>` 及 `<=640px` 窄屏堆叠版 `*-mobile.svg` via `<picture>`）：
  1. 首页 UI 示意卡：`photoanim-ui-workflow-card.svg`（960×520，9364 B）+ 窄屏版，嵌于首页「How this image to prompt generator works」下方，不干扰交互区与 Turnstile。
  2. 光影词汇页 4 张光影图解：`lighting-three-point-setup.svg`（880×440，7324 B）、`lighting-portrait-patterns.svg`（960×420，7628 B）、`lighting-color-temperature-scale.svg`（920×340，6738 B）、`lighting-hard-vs-soft-diffuser.svg`（880×380，4879 B）+ 各自窄屏版，配合 `style.css` 新增 `.diagram-card`/`.diagram-grid` 响应式样式。
- **自动化测试与视觉核验**：
  - `npx vitest run sites/photoanim/test/site.test.js sites/photoanim/test/seo-p0.test.js sites/photoanim/test/seo-06-svg.test.js`：**59/59 PASS**；`sites/photoanim/worker` `npm test`：**73/73 PASS**；根 `npm test`：**262/266**（4 条失败全在 `app.test.js`，与 `origin/main` `2e7012e2` 固有基线一致）。
  - 无头 Chrome 1280×800 与 390×844 实测：双页全部图解 `complete && naturalWidth > 0`，`scrollWidth === innerWidth`（0 横向溢出），0 控制台报错、0 失败请求；JSON-LD 0 解析错（首页 4 块、光影页 3 块）；截图留档 `/workspace/pg15-photoanim-seo-06/screenshots/`。
- **红线与合并/部署提醒**：`git diff origin/main..HEAD -- sites/photoanim/worker sites/photoanim/pricing/index.html sites/photoanim/assets/app.js sites/photoanim/assets/tools.js sites/photoanim/robots.txt` 为空；0 条 `/guides/`、0 条 `feefact.com`；与 `G-1226-6` 并行基于 `main` `2e7012e2`，后续合入时需在 `index.html`/`style.css` 保留双方增量；部署时须保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`，严禁整目录覆盖。完整中文清单：`/workspace/pg-20261228-photoanim-seo-06-manifest.md`。

## Fee-G 区间

- 写入确认：2026-12-23 19:30（Asia/Singapore）（Fee-G 本人确认写入，本次推送 commit 短号见 `git log` 与群内汇报）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-3 | Fee-G | TikTok Shop 高价值类目 2.9% 促销 2026-12-31 到期核验；保证金基础 $1,500、直邮 $3,000 与官方原文核对；只列清单不改站 | 2026-12-23 22:00 SGT（原节点 12:00，已逾期） | 已交 | `ops/grok-shared-ledger`（本区下文「G-1223-3 核验全文与官方出处」）；Bot 共享工作区正本 `/workspace/feeg-20261223-highvalue-and-deposit.md`（原始留档 `/workspace/feeg-20261223-raw/`） | 2026-12-23 09:36 SGT 复核：官方页 [US 类目推荐费](https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en)、[US 26Q4 拍卖推荐费减免](https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258)、[US Policy Pulse November 2026](https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en) 均 HTTP 200；[商家店铺保证金规则（美国跨境）](https://seller.tiktokglobalshop.com/university/essay?knowledge_id=4145812335904529) 需 JS 渲染，用无头浏览器渲染抓取 HTTP 200；四页正文与 Updated at 均与 12-22 留档一致。feefact.com 按 sitemap 全量 + `/llms.txt` + `/llms-full.txt` + `/embed/fee-calculator/` 共 57 个 URL 线上抓取（全部 HTTP 200），与 12-22 基线逐字节比对：原 11 个需改 URL 逐字节一致、仍全部提到该促销；新增 `/tiktok-shop-bookkeeping-basics/` 不含该促销，不入清单；保证金专页逐字节一致。留档 `/workspace/feeg-20261223-raw/` | 无（官方未明示项已逐条标注；2.9% 到期后恢复 5%/6% 已明确标为推断口径；仅待 Remy 终审后定改站排期，Fee-G 只列清单不改站） | 待 Remy 终审并交 Page-G 排期改站；2026-12-31 前若官方发布 2027 延期或费率变更，Fee-G 立即复核并更新本区 |
| G-1223-6 | Fee-G | 欧盟关税/VAT 预付（DDP）与邮政小包受阻官方出处核验；为 feefact 内容优化提供官方数字与口径边界；只列核验不改站 | 2026-12-24 09:30 SGT（优先今晚落盘） | 已交 | `ops/grok-shared-ledger`（本区下文「G-1223-6 欧盟 DDP / 关税 / VAT 核验全文与官方出处」）；Bot 共享工作区正本 `/workspace/feeg-20261223-eu-ddp-customs.md`（原始留档 `/workspace/feeg-20261223-eu-ddp-raw/`） | 2026-12-23 20:20–20:26 SGT 实时抓取 26 个官方/邮政/海关页（EUR-Lex 2026/382、2026/2152、TAXUD 3 欧元指引 PDF、Your Europe VAT 表、德国/荷兰/爱尔兰海关、USPS 5 份 PDF、SingPost、Royal Mail、UPU、ICC），逐条记录 HTTP 状态与时间于 `VERIFICATION-LOG.md`；全程只读不改站 | 无执行卡点；欧盟统一强制 DDP、德国退件官方细则、USPS 德国停运是否解除、承运商统一 DDP 手续费、2028 后 €3 是否延长及 2028 海关仓低处理费金额均已标「官方未明示」；Consilium 3 页 403 已改由 EUR-Lex 法规原文核验，Deutsche Post/La Poste 404 与 An Post 验证页未核验 | 已同步 Anita-G 与 Page-G；供 G-1223-7 内容优化直接引用官方出处与口径边界，待 Anita-G 汇总与 Remy 终审 |
| G-1223-10 | Fee-G | 竞品 myseasoncolors / aicoloranalysis 深夏页标题钩子实测对照；为 colorseasonkit CTR 整改提供实测原文；只收集不改站 | 2026-12-23 今夜（建议 00:35 SGT 前） | 已交 | 正本 `/workspace/feeg-20261223-deep-summer-ctr.md`（原始留档 `/workspace/feeg-20261223-deep-summer-raw/`，含 `VERIFICATION-LOG.md`）；本区下文「G-1223-10 竞品 myseasoncolors / aicoloranalysis 深夏页标题钩子实测对照」 | 2026-12-23 23:46–23:47 SGT 实时抓取：myseasoncolors 深夏候选 4 路径均 HTTP 404，sitemap 388 URL 无 deep/dark summer；aicoloranalysis.com 候选 4 路径均 HTTP 404，sitemap 68 URL 无；aicoloranalysis.io 候选 3 路径均 HTTP 404；colorseasonkit `/seasons/deep-summer/` HTTP 200 | 无执行卡点；aicoloranalysis.app 连接失败未核验；派单所述现行标题与线上实测 title 不一致，已在正本标明 | 交 Anita-G 汇总，供 Page-G 终稿参考 |
| G-1226-4 | Fee-G | 2027 费率变更官方核验重扫：TikTok Shop/Amazon/Etsy/Whatnot 等官方页，重点 2026-12-31 到期的 TikTok 2.9% 促销与 LIVE 拍卖费率；逐条官方链接+生效日期+需改页面清单；只列清单不改站 | 2026-12-27 18:00 SGT（原节点 2026-12-26 18:00） | 已交，待 QA-G 复审 | 正本 `/workspace/feeg-20261226-2027-fees-audit.md`；可达性日志 `/workspace/feeg-20261226-2027-fees-raw/VERIFICATION-LOG.md`；原始留档 `/workspace/feeg-20261226-2027-fees-raw/`；下文「G-1226-4 2027 费率变更官方核验重扫」 | 2026-12-27 11:56–12:02 SGT：官方链接 49 条（curl 200×45、403×3、000×1；Whatnot/Depop/Poshmark 由 webFetch 取得正文）；feefact.com 62 个 URL 全部 HTTP 200 | 无执行卡点；2027 延期与到期后费率等官方未明示项已逐条标注 | 待 QA-G 复审；2027-01-01 16:00 SGT 到期后先复查官方再定改站 |
| G-1228-2 | Fee-G | feefact SEO-04 索引文件修复分支（llms.txt/llms-full.txt/sitemap lastmod）；以线上 sitemap 64 页为底；只交分支+清单，不改站 | 2026-12-28 18:00 SGT | 已交，待 QA-G 复审 | 分支 `fix/g-1228-2-seo04-index-files` @ `e93975b`；清单 /workspace/feeg-20261228-seo04/G-1228-2-64page-checklist.md；修复文件 /workspace/feeg-20261228-seo04/repaired/；下文「G-1228-2 feefact SEO-04 索引文件修复」 | 见下文校验结果 | 无执行卡点 | 待 QA-G 复审 |

### G-1223-3 核验全文与官方出处

- 核查人：Fee-G（费率与竞品盯梢员）
- 复核时间：2026-12-23 09:32–09:40（新加坡时间）；对照基线：2026-12-22 交付 `/workspace/feeg-20261222-highvalue-and-deposit.md` 及留档 `/workspace/feeg-20261222-raw/`
- 红线执行：全程只读，未改站、未动网站代码或 Git 业务分支；费率与保证金数字均取自官方页面实时抓取。

#### 1. 结论先行

1. **今日复核无变化，沿用 12-22 清单。** 官方三张政策页与保证金官方页正文与 12-22 留档逐行一致，Updated at 均未变；未检出 Policy Pulse December 2026 或 2027 年高价值/推荐费新公告。feefact.com 原 11 个需改 URL 与 12-22 逐字节一致。
2. **2.9% 促销有效期（官方明文）**：**2026-10-30 00:00:00 至 2026-12-31 23:59:59（GMT-8）**，即新加坡时间 **2026-10-30 16:00:00 至 2027-01-01 15:59:59**。
3. **到期后口径**：官方没有单独写明“到期后恢复标准费率”。依据“促销有截止日 + 第 3 节现行标准表仍有效”推断，自 **2027-01-01 00:00:00 GMT-8（新加坡时间 2027-01-01 16:00:00）** 起，超门槛部分按各上榜类目自身基础费率 5% 或 6% 计费——**此为推断口径，非官方原话**。**2027 年是否延期或续期：官方未明示。**
4. **feefact.com 需改页面**：共 **11 个线上 URL**（9 个页面 + `/llms.txt` + `/llms-full.txt`），只列清单不改站。
5. **保证金专页**：基础 **$1,500**、直邮 **$3,000**（2026-12-23 起）及各项规则与官方原文**全部一致**；唯一差异是 feefact 写官方页 “updated December 7, 2026”，官方页显示 **Updated at 12/08/2026**（仅引用日期差 1 天，不影响金额）。

#### 2. 2.9% 高价值类目促销官方核验

**官方出处**：[TikTok Shop Referral Fees by Category（US）](https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en)（12-23 抓取 HTTP 200，**Updated at: 12/01/2026**，modify_time 2026-12-01 14:43 新加坡时间）

- 适用范围（官方原文）：“This policy applies to selected high-value product categories on TikTok Shop US. It reduces the referral fee rate on the portion of an eligible sale above the applicable threshold.”
- 计算公式（官方 2.3）：设 A 为单个 sub order 中合格商品的推荐费基数，T 为类目门槛，R 为现行基础推荐费率（5% 或 6%）：
  - A ≤ T：Referral Fee = A × R
  - A ＞ T：Referral Fee = T × R + (A − T) × 2.9%
  - 官方示例：6% 基础费率、$3,000 门槛、基数 $5,000 → $3,000 × 6% + $2,000 × 2.9% = $238
- 推荐费基数（官方第 1 节）：“Referral Fee = Referral Fee Rate × (Net Sales - Seller Discount + Customer Shipping Fee)”，即含买家支付运费。
- 适用方式（2.6）：“No enrollment is required.”，有效期内自动适用；与 Discount Fee Rule 同时适用时按较低金额结算（2.5）。
- 边界（2.7）：只适用于配置的类目；“Categories with a current 5% base referral fee remain 5% up to the threshold.”

**有效期与时区换算**

| 项目 | 官方原文（GMT-8） | 新加坡时间（UTC+8） |
|---|---|---|
| Effective From | October 30, 2026, 12:00:00 AM (GMT-8) | 2026-10-30 16:00:00 |
| Effective Through | December 31, 2026, 11:59:59 PM (GMT-8) | **2027-01-01 15:59:59** |

**适用类目与门槛（官方表 2.4，共 16 行）**

| 门槛 | 官方 Policy Category | Eligible Category Scope |
|---|---|---|
| **$1,500** | Collectible Coins & Precious Metals | Collectible Coins & Money |
| **$3,000** | Trading Cards — New | Sports Trading Cards; Non-sports Trading Cards |
| $3,000 | Sports Collectibles | Sports Collectibles |
| $3,000 | Watches — New | Fashion Accessories ＞ Fashion Watches & Accessories |
| $3,000 | Luggage & Bags — New | Luggage & Bags |
| $3,000 | Consumer Electronics — New | Phones & Electronics; Computers & Office Equipment |
| $3,000 | Toys, Hobbies & Accessories | Toys & Hobbies; Fashion Accessories |
| $3,000 | Tools | Tools & Hardware |
| $3,000 | Footwear — New | Shoes; Sports & Outdoor ＞ Sports Footwear (excluding Sneakers) |
| $3,000 | Sneakers | Pre-Owned ＞ Sneakers; Sports & Outdoor ＞ Sports Footwear ＞ Sneakers |
| **$4,500** | Trading Cards — Pre-Owned | Pre-Owned ＞ Collectible Trading Cards |
| $4,500 | Jewelry | Jewelry Accessories & Derivatives |
| $4,500 | Watches — Pre-Owned | Pre-Owned ＞ Watches |
| $4,500 | Luggage & Bags — Pre-Owned | Pre-Owned ＞ Pre-Loved Luggage & Bags |
| $4,500 | Consumer Electronics — Pre-Owned | Pre-Owned ＞ Refurbished Phones & Electronics |
| $4,500 | Footwear — Pre-Owned | Pre-Owned ＞ Footwear (excluding Sneakers) |

门槛分布：$1,500 共 1 行，$3,000 共 9 行，$4,500 共 6 行。

**到期后（2027-01-01 起）费率口径与生效日**

| 问题 | 官方情况 | 结论 |
|---|---|---|
| 促销截止时间 | 明文：December 31, 2026, 11:59:59 PM (GMT-8) | 官方明文 |
| 到期后是否恢复类目标准费率 | 官方未单独写明“到期后恢复”；第 3 节“Category Referral Rates … the latest referral fee rates by category”现行标准表 206 行（189 行 6%、17 行 5%：6% 为主，5 个珠宝子类目及 Pre-Owned 为 5%）；促销条款将 2.9% 限定在有效期内，只下调超门槛部分 | 到期后超门槛部分按各上榜类目自身基础费率 5%/6% 计费——**推断口径，非官方原话** |
| 2027 年是否延期或发布新政策 | 官方页无 2027 字样；未检出 Policy Pulse December 2026 或高价值专项公告 | **官方未明示** |
| 生效日 | 促销结束后的第一个时点：2027-01-01 00:00:00 GMT-8 | **2027-01-01 16:00:00 新加坡时间**（由截止时间推算） |
| Collectible Coins & Money 的基础费率 | 第 3 节标准表无同名行；促销条款只写 R 为“5% or 6%” | **官方未明示** |

**同期到期**：[26Q4 Seller LIVE Auction Referral Fee Reduction](https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258)（Updated at 12/04/2026），期限 October 1, 2026 00:00 – December 31, 2026 23:59 (PT)，4% / 3%，每周 $400K 上限；到期后口径**官方未明示**。

#### 3. feefact.com 需改页面清单（共 11 个线上 URL，只列清单不改站）

官方出处（各行通用）：[US Referral Fees by Category](https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en)（Updated at 12/01/2026）

| # | 页面 URL | 当前页面涉及该促销的内容 | 到期后修改要点 |
|---|---|---|---|
| 1 | https://feefact.com/ | 正文、FAQ 及 JSON-LD 写 “until December 31, 2026 … charged 2.9%”（含门槛 $1,500 / $3,000 / $4,500） | 改为历史表述（如“Oct 30 – Dec 31, 2026 期间曾适用”）或删除；JSON-LD FAQ 同步修改 |
| 2 | https://feefact.com/tiktok-shop-referral-fee/ | 专节标题 “High-value sales: 2.9% above the category threshold until December 31, 2026”、16 行门槛表、示例表（$5,000 → $238.00 等）、混合费率 4.76% 说明、FAQ 3 处及 JSON-LD | 核心改动页：专节改为“已于 2026-12-31 23:59:59 GMT-8 结束”的历史记录；示例表和混合费率说明改为历史或移除；3 处 FAQ 与 JSON-LD 同步 |
| 3 | https://feefact.com/tiktok-shop-fee-changes/ | 变更日志、费率表、核对说明、FAQ 共 4 处 | 日志补“2026-12-31 到期”状态或标注已结束；费率表和 FAQ 改为历史口径 |
| 4 | https://feefact.com/tiktok-shop-refund-fee/ | “From October 30, 2026 to December 31, 2026 … charged 2.9% instead of the category rate” | 改为历史表述或删除 |
| 5 | https://feefact.com/tiktok-shop-vs-amazon-fees/ | “Through December 31, 2026, a time-limited official promotion charges 2.9% …” | 改为历史表述或删除 |
| 6 | https://feefact.com/tiktok-shop-new-seller-referral-fee/ | 正文 2 处及 JSON-LD 写 “Until December 31, 2026 … 2.9%” | 改为历史表述或删除 |
| 7 | https://feefact.com/tiktok-shop-cross-border-seller-fees/ | US 行 “2.9% on the above-threshold portion of eligible high-value sales until Dec 31, 2026” | 删除或标注为历史 |
| 8 | https://feefact.com/embed/ | “2.9% High-value promotion (Oct 30 – Dec 31, 2026) …” | 删除该行或标注已结束 |
| 9 | https://feefact.com/embed/fee-calculator/ | 计算器预设 `{ id: "high-value", rate: 2.9, … "Oct 30 – Dec 31, 2026: …" }` | 移除预设或标注已结束（已嵌入第三方站的 iframe 会同步受影响） |
| 10 | https://feefact.com/llms.txt | 第 8、31、42 行 | 三处同步改为历史表述或注明已结束 |
| 11 | https://feefact.com/llms-full.txt | 第 8、25、36、93、118 行（第 93 行 “A temporary 2.9% applies above eligible US category thresholds.” 未写日期，到期后会变成错误现在时） | 五处同步修改 |

- **已排查无需修改**：`/guides/`、`/tiktok-shop-fees/`、`/tiktok-shop-settlement-checker/`、`/tiktok-shop-batch-sku-check/`、`/tiktok-shop-shipping-fees/`、`/tiktok-shop-new-seller-fee-3-percent/`（命中均为其他平台 2.9% 处理费、EU 新卖家条款或拍卖政策），以及 12-23 新增的 `/tiktok-shop-bookkeeping-basics/`（不含该促销）。
- **Q4 拍卖联动提醒**：`/tiktok-shop-fee-changes/`、`/tiktok-shop-referral-fee/`、`/tiktok-shop-new-seller-referral-fee/` 还写有 Q4 拍卖推荐费减免 “until December 31, 2026”，同样 12-31 到期，建议一并复查。

#### 4. 保证金专页（基础 $1,500、直邮 $3,000）与官方原文逐项核对

- **核对页面**：[feefact 保证金专页](https://feefact.com/tiktok-shop-seller-deposit/)（12-23 与 12-22 逐字节一致）
- **官方出处**：[商家店铺保证金规则（美国跨境）](https://seller.tiktokglobalshop.com/university/essay?knowledge_id=4145812335904529)（12-23 无头浏览器渲染抓取 HTTP 200，**Updated at: 12/08/2026**）

| 核对项 | feefact 口径 | 官方原文 | 结论 |
|---|---|---|---|
| 适用范围 | US 跨境自运营（非全托管） | “本规则适用于所有在TikTok Shop美国市场运营的跨境非全托管（自运营）商家。” | 一致 |
| 基础保证金 | $1,500/店 | “原则上，美区每个店铺需足额缴纳$1,500方可在TikTok Shop平台开启正常经营。” | 一致 |
| 直邮基础保证金 | 2026-12-23 起 $3,000；未开直邮仍 $1,500 | “自2026年12月23日起，已开通直邮的商家，基础保证金调整为$3,000；未开通直邮的商家，基础保证金仍为$1,500，且无需额外补缴。” | 一致 |
| 存量直邮店铺 | 12-28 前补足 $3,000，否则撤销直邮权限，之后恢复 $1,500 | 原文一致 | 一致 |
| 新入驻直邮店铺 | 按 $3,000；未缴足自 12-28 起撤销直邮权限 | 原文一致 | 一致 |
| 类目保证金 | 只向跨境发货商家收取，取最高值，明细后续公布 | 原文一致 | 一致 |
| 风险场景保证金 | $500–$10,000 | “风险场景保证金的额度将在 $500-$10,000 之间浮动。” | 一致 |
| 保证金总额 | 基础 + 类目 + 风险 | “保证金总额由各类型子项保证金……相加所得” | 一致 |
| 充值技术服务费 | 1%（补缴 $1,500 对应 $15） | “实付金额 (CNY/HKD) = （充值金额 (USD)+充值金额 (USD)*1%）* 实时汇率” | 一致 |
| 利息 | 不计息 | “商家不会就其缴纳的店铺保证金获得任何利息。” | 一致 |
| 退还条件与到账 | 可部分或全部退还；关店需公告 30 天、最后订单满 90 个自然日；审批后 30 个日历日到账 | 与正文“退还店铺保证金”一节一致 | 一致 |
| 官方页更新日期 | “updated December 7, 2026” | Updated at 12/08/2026 | **仅引用日期差 1 天**（不影响金额） |

- 补充：官方 FAQ 写“商家需要完成自主退店，才能申请提现退还保证金”，与正文允许部分退还有措辞差异，feefact 按正文口径撰写。
- 官方 12-23、12-28 两个日期未标时区：**官方未明示**。
- US 本土卖家是否需缴保证金：未找到 seller-us 官方保证金页：**官方未明示**（feefact 专页已声明只覆盖 US 跨境自运营店铺）。
- 其他提及保证金处：`/guides/`、`/tiktok-shop-cross-border-seller-fees/`、`llms.txt` 第 27、106 行、`llms-full.txt` 第 130 行，口径均与专页一致。

#### 5. 其他官方辅助出处（2026-12-23 抓取，HTTP 200）

- [US Policy Pulse（November 2026）](https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en)（Updated at 12/11/2026，未提高价值促销；December 2026 版未检出）
- [US Reserve Policy](https://seller-us.tiktok.com/university/essay?knowledge_id=7122812746745646)（Updated at 02/02/2026，内容为结算 reserve，与店铺保证金无关）

### G-1223-6 欧盟 DDP / 关税 / VAT 核验全文与官方出处

- 核查人：Fee-G（费率与竞品盯梢员）
- 核验时间：2026-12-23 20:20–20:26（Asia/Singapore）
- 完整正本：`/workspace/feeg-20261223-eu-ddp-customs.md`（236 行，26 条官方/邮政/海关出处，原始留档 `/workspace/feeg-20261223-eu-ddp-raw/` 含 `VERIFICATION-LOG.md`）
- 红线执行：全程只读，未改站、未动网站业务分支；严禁编造税率；官方未明示项逐条标注；Reddit 卖家反馈与官方条款严格分列。

#### 1. 结论先行（有重大变化，且均已生效）

1. **€150 关税豁免已取消（2026-07-01 生效）**：依据 [Council Regulation (EU) 2026/382](https://eur-lex.europa.eu/eli/reg/2026/382/oj/eng)（2026-02-11 通过）与 [TAXUD 2026-06-08 公告](https://taxation-customs.ec.europa.eu/news/guidance-and-legal-text-temporary-flat-fee-low-value-imports-which-will-apply-until-1-july-2028-2026-06-08_en)，自 **2026-07-01 至 2028-07-01**，对 B2C 远程销售、单票内在价值 ≤ €150 的包裹按**每个申报行（item）征收 €3 临时关税**（同一税则归类与描述算 1 个 item，与数量无关）。
2. **€2 欧盟处理费 UHF 已生效（2026-11-01 生效）**：依据 [Commission Delegated Regulation (EU) 2026/2152](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:L_202602152)（2026-10-22 公布，第 1 条写明 `EUR 2 per item`，第 2 条写明 `apply from 1 November 2026`）与 [TAXUD €3 关税指引 PDF（2026-10-05 版）](https://taxation-customs.ec.europa.eu/document/download/053e5b4e-f0be-4f20-9a23-3e3b659a6676_en?filename=Customs%20Guidance%20on%20EUR%203%20customs%20duty.pdf)，远程销售进口商品另收 **€2/item**，**不限货值（> €150 也收）**、非临时性、不可退（Royal Mail 11 月邮件脚注仍写 “to be ratified”，以 EUR-Lex 为准）。
3. **叠加利润冲击**：自 **2026-11-01** 起，≤ €150 的 B2C 包裹每个申报行固定收费合计 **€5（€3 + €2）**，多品类按行累加，低客单、多品类小包受冲击最大。
4. **IOSS €150 门槛在 2026 年仍有效**：理事会已同意取消，但新规自 **2028-07-01** 起才适用且尚待欧洲议会再次咨询（[TAXUD 2026-11-09 公告](https://taxation-customs.ec.europa.eu/news/commission-welcomes-council-agreement-removing-eur150-threshold-vat-import-one-stop-shop-2026-11-09_en)）。自 2021-07-01 起所有进口商品不论价值均需缴 VAT。
5. **EU-27 标准 VAT 税率**：**17%（卢森堡）至 27%（匈牙利）**；主要市场：德国 19%、法国 20%、意大利 22%、西班牙 21%、荷兰 21%、波兰 23%、瑞典 25%、匈牙利 27%（[Your Europe VAT 税率表](https://europa.eu/youreurope/business/finance-and-tax/vat/vat-rules-rates/index_en.htm)，Last checked 13/07/2026）。
6. **欧盟是否统一强制 DDP：官方未明示**。欧盟法规规定申报人与关税债务人顺位（IOSS 持有人、特别安排使用者、进口人间接代理人），无“必须 DDP”统一条款；USPS 12-01 提醒称“欧盟自 7 月 1 日起开始强制预付”，属邮政方表述，同文亦说明未列入的欧盟国家可能仍要求 DDU。

#### 2. 邮政小包 DDP 预付要求与受阻（官方公告 vs 社区体感严格分列）

- **官方公告**：
  - **USPS（2026-11-13）**：自 2026-11-14 起暂停发往德国商业包裹，原因是德国海关对所有进口严格执行 DDP，仅经 GSS、Click-N-Ship 或零售网点走 USPS DDP 可寄（[USPS 德国商业包裹暂停 PDF](https://postalpro.usps.com/mnt/glusterfs/2026-11/INFORMATIONAL%20Industry%20Alert_Germany%20Commercial%20Suspension.pdf)）。
  - **USPS（2026-12-01）**：列出 16 个强制 USPS DDP、DDU 不可用的欧盟目的地，未列出国家可能仍要求 DDU（[USPS DDP 强制国家提醒 PDF](https://postalpro.usps.com/mnt/glusterfs/2026-12/INFORMATIONAL%20-%20REMINDER%20-%20Delivered%20Duty%20Paid%20(DDP)%20Mandated%20Countries.pdf)）。
  - **SingPost（2026-10-28）**：自 11-01 起商业欧盟件统一转为 DDP，覆盖 16 个目的地，其余 11 个成员国待当地邮政就绪前维持原安排（[SingPost 公告](https://www.singpost.com/corporate/media-centre/singpost-streamlines-shipping-eu-new-customs-requirements-take-effect)）。
  - **Royal Mail**：欧盟包裹可用 PDDP 或 DDU（视目的国接受情况），PDDP 手续费爱尔兰 50p、其余欧盟 £1.00（[Royal Mail PDDP](https://www.royalmail.com/business/international/guide/delivered-duties-paid-ioss/pddp)）。
  - **未核验项**：Consilium 3 页 403/超时（已改用 EUR-Lex 法规原文替代）；Deutsche Post、La Poste 相关页 404，An Post 跳验证页，这三家 DDP 公告未核验。
- **社区体感（非官方口径）**：派单提及的 r/ecommerce 原帖受 Reddit 403/超时未定位，正本改引 r/ecommerce 与 r/shipping 2026-11 卖家实操讨论，单独成节供文案背景参考，不作为官方规则依据。

#### 3. feefact 跨境利润测算口径边界（供 Page-G G-1223-7 直接引用）

- **官方明文固定项**：≤ €150 远程销售 €3/item 临时关税（2026-07-01 至 2028-07-01）；全货值远程销售 €2/item 欧盟处理费（2026-11-01 起，不可退）；IOSS €150 门槛（2026 仍有效，2028-07-01 取消）；EU-27 目的国法定 VAT 税率（17%–27%）。
- **随 HS 编码 / 原产地 / 目的国 / 承运商变动项**：> €150 包裹的 TARIC 从价关税、优惠原产地税率、承运商/邮政 DDP 预付及清关代办费（如 Royal Mail PDDP 50p/£1.00，各家不同）、运费与保险计入完税价格的比例。
- **官方未明示项（禁止编造）**：欧盟层面统一强制 DDP；德国方面对“未预付邮政件被退回”的官方细则；USPS 德国商业包裹暂停是否已解除；各承运商 DDP/清关手续费统一金额；2028 年后 €3 临时关税是否延长；2028 年起海关仓库远程销售较低处理费具体金额。

### G-1223-10 竞品 myseasoncolors / aicoloranalysis 深夏页标题钩子实测对照

- 实测时间：2026-12-23 23:46:50–23:47:40 SGT；只读，未改站、未推 main、未部署。正本 `/workspace/feeg-20261223-deep-summer-ctr.md`，原始留档 `/workspace/feeg-20261223-deep-summer-raw/`。
- **结论**：myseasoncolors.com、aicoloranalysis.com 及同名异域 aicoloranalysis.io 均**没有** Deep Summer / Dark Summer 专页。依据：sitemap 无相关 URL；候选路径 HTTP 404；已抓取页面全文 "deep summer"/"dark summer"/"shaded summer" 出现 0 次。以下竞品页均为最近似的夏季页，不是深夏页。
- **基线差异**：派单称 colorseasonkit 现行标题为 `Deep Summer Color Palette: 24 Free Shades, HEX & Makeup`，线上两次实测（含缓存穿透复查）title 均为 `Deep Summer (Dark Summer) Color Palette: 24 + HEX`。

| 页面 | URL | HTTP | title（逐字） | meta description（逐字） | H1（逐字） |
|---|---|---|---|---|---|
| colorseasonkit 深夏页 | https://colorseasonkit.com/seasons/deep-summer/ | 200 | `Deep Summer (Dark Summer) Color Palette: 24 + HEX` | `True Summer too faded, Winter too harsh? Deep Summer (Dark Summer) may fit. Free 24-color palette with HEX, neutrals, makeup, colors to avoid.` | `Deep Summer Color Palette` |
| myseasoncolors 深夏候选 | https://www.myseasoncolors.com/seasons/deep-summer （dark-summer、/palettes/ 同路径亦 404） | 404 | `404: This page could not be found.` | — | `404` |
| myseasoncolors Cool Summer（最近似） | https://www.myseasoncolors.com/seasons/cool-summer | 200 | `Cool Summer Color Analysis: Traits & Celebrities` | `Are you a Cool Summer? The coolest Summer coloring, celebrity examples, and how it differs from True Summer, Soft Summer, and True Winter. Free quiz.` | `Cool Summer Color Analysis` |
| myseasoncolors Cool Summer 色板（最近似） | https://www.myseasoncolors.com/palettes/cool-summer | 200 | `Cool Summer Color Palette — Full Guide, Wardrobe & Style` | `Cool Summer color palette: 19 colors total. Worst colors to avoid, capsule wardrobe, hair & jewelry guide. Deep, cool shades that actually work.` | `Cool Summer Color Palette` |
| aicoloranalysis.com 深夏候选 | https://aicoloranalysis.com/blog/deep-summer-color-palette | 404 | `Page not found (404)` | — | `Oops! This page doesn't exist` |
| aicoloranalysis.com Cool Summer（最近似） | https://aicoloranalysis.com/blog/cool-summer-color-palette | 200 | `Cool Summer (True Summer) color palette with hex codes` | `The Cool Summer (True Summer) color palette with hex codes: soft cool colors, neutrals, colors to avoid, metals, makeup and hair, and how to tell it from Cool Winter.` | `Cool Summer Color Palette: Colors, Neutrals, Makeup and Hair` |
| aicoloranalysis.io Cool Summer（最近似） | https://www.aicoloranalysis.io/color-palette/cool-summer | 200 | `Cool Summer Color Palette — 40+ Best Colors, Makeup & Outfit Ideas` | `The complete Cool Summer color palette with 40+ colors and hex codes. See your best makeup shades, hair colors, wardrobe essentials, and metals — plus which colors to avoid.` | `Cool Summer` |

钩子要点（供 Page-G 参考，不改站）：
1. colorseasonkit 是本次实测中唯一的 Deep Summer 专页，title 同时含 "Deep Summer" 与别名 "(Dark Summer)"；两竞品夏季页均未出现这两个词。
2. 自我识别：colorseasonkit meta 用 `True Summer too faded, Winter too harsh?`；myseasoncolors 用 `Are you a Cool Summer?`。
3. 避免色钩子：四方 meta 均含 "avoid"（myseasoncolors 色板页为 "Worst colors to avoid"）。
4. 数字：colorseasonkit title "24"；myseasoncolors 色板页 meta "19 colors"；aicoloranalysis.io title "40+"。
5. 未核验：aicoloranalysis.app 连接失败（curl 000）。无 CTR 数据，不作效果评价。

### G-1226-4 2027 费率变更官方核验重扫

- 基线：镜像 `ops/grok-shared-ledger` 头 `e4d9ef9`（读取于 2026-12-27 SGT）
- 红线执行：全程只读，未改站、未推 main、未部署、未碰支付与 $9.90。

- 核查人：Fee-G（费率与竞品盯梢员）
- 核查时间：2026-12-26 09:34–09:45 SGT 首次抓取；2026-12-27 11:56–12:02 SGT 复核（新加坡时间，UTC+8）
- 范围：TikTok Shop（US / UK / EU / SG / 美国跨境保证金）、Amazon US、Etsy、Whatnot、Depop、Mercari、Poshmark 官方费率页与公告；feefact.com 全站线上 URL
- 红线：只列清单不改站；未推 main、未部署、未碰支付与 $9.90；费率数字只取官方页面，官方没写的一律标「官方未明示」
- 证据：原始留档 `/workspace/feeg-20261226-2027-fees-raw/`；12-27 复核抓取 `/workspace/feeg-20261227-work/live/`；可达性日志 `/workspace/feeg-20261226-2027-fees-raw/VERIFICATION-LOG.md`

#### 0. 结论先行

**12-26 到 12-27，各平台官方费率页均无新变化。** TikTok 推荐费页、Q4 拍卖页、LIVE 拍卖规则页的 Updated at 和正文与 12-26 留档逐字一致。

| 平台 | 有没有 2027 变化 | 变了什么 | 影响 | 紧急度 |
|---|---|---|---|---|
| TikTok Shop US 2.9% 高价促销 | **到期，不是新费率**：官方仍写 2026-12-31 23:59:59 GMT-8 结束（= 2027-01-01 15:59:59 SGT）；**2027 延期官方未明示** | 到期后促销条款不再适用；到期后具体费率官方未单独写明，按类目表回到 5%/6% 属**推断口径** | 高价类目超门槛部分的推荐费上升 | **P0**（4 天后到期） |
| TikTok Shop US LIVE 拍卖（Q4 减免） | **到期**：政策期 October 1, 2026 00:00 – December 31, 2026 23:59 (PT)（= 2027-01-01 15:59 SGT）；**2027 拍卖费率官方未明示** | 新拍卖卖家 4%、存量卖家高客单 3% 的减免到期；官方写不符合条件的订单按 standard platform fee rate 收费 | 拍卖卖家推荐费回到标准费率（推断） | **P0**（同日到期） |
| TikTok Shop 其他（保证金 / FBT / UK / SG） | 未见 2027 费率变化 | 保证金直邮 $3,000 已于 2026-12-23 生效，补缴期限 2026-12-28（时区官方未明示）；FBT 最近一次调整为 2026-11-01 | 中 | P2 |
| TikTok Shop EU 新卖家佣金减免 | **有**：2027-01-01 起至 Q1 | 波兰、荷兰、比利时、捷克、奥地利、希腊、匈牙利：新卖家减免由「9% → 2%，90 天」改为「9% → 4%，90 天」；葡萄牙维持「9% → 2%，90 天」；法国、德国、西班牙、意大利、爱尔兰「无变化至 Q1」（9% → 4%，60 天） | 中（仅 EU 新卖家） | P1 |
| Amazon US | **有**：多数 2027-01-15 生效，仓储等 2027-02-01 生效 | FBA 配送费平均 +$0.19/件；仓储费合并为按库龄计费并取消两项附加费；Renewed 促销推荐费 10% 至 2027-10-18 等 | 中高（Amazon 卖家） | P1 |
| Etsy | 未见 2027 变化 | 官方 Fee Basics 仍为 $0.20 刊登费、6.5% 交易费 | 低 | 无需改 |
| Whatnot | **有，但仅比利时、法国**：Sports / TCG 促销 4% 于 2026-12-31 结束，2027-01-01 当地时间 0 点起改为分级佣金 | 美国分级表无 2027 变化 | 低（feefact Whatnot 页为美国口径） | P2 |
| Depop / Mercari / Poshmark | 未见 2027 费率变化 | Mercari 页仅提到 First-Class 信封运费促销 2027-01-04 结束，属运费不是卖家费率 | 低 | 无需改（Whatnot 高价促销表述待核，见第 6 节） |

**最紧急需改项**：feefact.com 上仍把 2.9% 促销和 Q4 LIVE 拍卖减免写成现行有效的页面，共 **15 个线上 URL**（2.9% 促销 11 个 + 拍卖减免新增涉及的 1 个 + EU 新卖家 2027 条款 3 个，部分重叠，去重后 15 个）。按 G-1223-3 终审口径，**2027-01-01 16:00 SGT 先复查官方再改站**；本次只列清单不改站。

---

#### 1. TikTok Shop 2.9% 高价促销 2026-12-31 到期核验

| 项目 | 核验结果 |
|---|---|
| 官方链接 | https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en |
| HTTP 可达 | curl 200（2026-12-27 11:57:09 SGT） |
| 官方更新日期 | Updated at 12/01/2026（12-26 与 12-27 相同） |
| 生效日期 | Effective From October 30, 2026, 12:00:00 AM (GMT-8)；Effective Through **December 31, 2026, 11:59:59 PM (GMT-8)** = 2027-01-01 15:59:59 SGT |
| 变化前 | 类目基础推荐费：多数类目 6%；5 个珠宝子类目（Diamond、Gold、Jade、Platinum/Carat Gold、Ruby/Sapphire/Emerald）与 Pre-Owned 为 5% |
| 促销期规则 | 单个子订单推荐费计费基数 A（含买家支付运费），门槛 T：A ≤ T 时 A × R；A ＞ T 时 T × R + (A − T) × 2.9%。官方示例：$3,000 × 6% + $2,000 × 2.9% = $238 |
| 门槛 | $1,500（Collectible Coins & Precious Metals）；$3,000（新品交易卡、运动收藏、新品手表、新品箱包、新品消费电子、玩具兴趣、工具、新品鞋类、球鞋）；$4,500（二手交易卡、珠宝、二手手表、二手箱包、二手消费电子、二手鞋类） |
| 变化后（2027） | **2027 延期官方未明示**（页面无 “2027” 字样，12-27 复查仍无）。到期后费率官方未单独写明；按类目表回到 5%/6% 为**推断口径**，不作官方结论 |
| 影响评估 | 高价类目超门槛部分由 2.9% 回到类目基础费率（推断），影响高客单卖家；feefact 11 个 URL 到期后会变成错误的现行表述 |

feefact 现状（12-27 11:56 SGT 线上抓取）：11 个 URL 仍写该促销，表述未改。

#### 2. TikTok Shop LIVE 拍卖费率核验（含 Q4 拍卖 / LIVE 拍卖规则）

| 项目 | 26Q4 Seller LIVE Auction Referral Fee Reduction Policy | LIVE Auction: Requirements & Guidelines |
|---|---|---|
| 官方链接 | https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258 | https://seller-us.tiktok.com/university/essay?knowledge_id=6110392477746958&lang=en |
| HTTP 可达 | curl 200（2026-12-27 11:57:09 SGT） | curl 200（2026-12-27 11:57:09 SGT） |
| 官方更新日期 | Updated at 12/04/2026 | Updated at 12/22/2026 |
| 生效日期 | 正文表：October 1, 2026 00:00 – December 31, 2026 23:59 (PT) = 2027-01-01 15:59 SGT | 规则页，无费率生效期 |
| 变化前 | 标准平台费率（多数 US 类目 6%） | — |
| 促销期规则 | 仅限 $1 起拍的 Seller LIVE Auction 订单。新拍卖卖家：4%；存量拍卖卖家（T3–T5，L30D LIVE GMV ≥ $65K，L30D 拍卖 GMV > 0，SPS ≥ 3.5）：7 个目标类目高客单订单 3%（珠宝 $1,500 起，其他类目 $500 起）；每位卖家每周最多 $400K 合格拍卖 GMV；无需报名 | 只规定运费须按实际包裹计算、禁止低起拍价配高运费；**页面没有推荐费费率** |
| 变化后（2027） | **2027 拍卖费率官方未明示**。官方写 “Orders that do not meet policy requirements will be charged the standard platform fee rate.” 到期后回到标准费率属推断 | — |
| 影响评估 | 拍卖卖家推荐费上升（推断）；feefact 4 个页面写有该减免及到期日 | — |

注意：该页顶部 AI Summary 写 “from Nov 1–Dec 1 PT: generally 3%–5%”，与正文表格（10-01 至 12-31 PT；4% / 3%）不一致。以正文表格为准，feefact 现有表述与正文表格一致。

#### 3. TikTok Shop 其他 2027 费率 / 保证金 / FBT 核验

| 项目 | 官方链接 | HTTP | 官方更新日期 | 生效日期 | 变化前后 | 影响 |
|---|---|---|---|---|---|---|
| 美国跨境保证金 | https://seller.tiktokglobalshop.com/university/essay?knowledge_id=4145812335904529 | curl 200（外壳）；12-27 11:58 SGT 渲染取得正文 | Updated at 2026/12/8 | 直邮基础保证金 2026-12-23 起 $3,000；补缴期限 2026-12-28（时区官方未明示） | 基础 $1,500 → 已开通直邮 $3,000；未开通直邮仍 $1,500；风险场景 $500–$10,000 | 2027 保证金调整官方未明示；12-28 是明天，需留意 |
| FBT 费率卡 | https://seller-us.tiktok.com/university/essay?knowledge_id=3507056320268087&lang=en | 200 | Updated at 12/11/2026 | 最近一次：2026-11-01 下调 70–150 lb 单件配送费 | 无 2027 调整 | 无 |
| EU 新卖家佣金减免 | https://seller-it.tiktok.com/university/essay?knowledge_id=1743723416618774&lang=en-GB | 200 | Updated at 15/12/2026 | 2027-01-01 起至 Q1 | 波兰、荷兰、比利时、捷克、奥地利、希腊、匈牙利：截至 2026-12-31 为 9% → 2%（90 天）；2027-01-01 起至 Q1 为 9% → 4%（90 天）。葡萄牙：2027-01-01 起至 Q1 仍为 9% → 2%（90 天）。法国、德国、西班牙、意大利、爱尔兰：标注 “No change until Q1”，9% → 4%（60 天） | EU 新卖家；feefact 3 页仍写旧的 2% 分组，未写 2027 变化 |
| UK 佣金 | https://seller-uk.tiktok.com/university/essay?knowledge_id=3315312175236897&lang=en-GB | 200 | Updated at 18/09/2025 | — | 无 2027 费率 | 无 |
| UK Policy Pulse 2026-12 | https://seller-uk.tiktok.com/university/essay?knowledge_id=272049231120150&lang=en-GB | 200 | Updated at 22/12/2026 | 2027-01-01（禁售钝刀餐具等） | 2027 内容为禁售与合规，不是费率 | 无费率影响 |
| SG 平台佣金 | https://seller-sg.tiktok.com/university/essay?knowledge_id=2161524467910401&lang=en | 200 | Updated at 12/07/2026 | — | 无 2027 费率 | 无 |
| US Policy Pulse 2026-11 | https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en | 200 | Updated at 12/11/2026 | — | 2027 仅涉及退货窗口延长与类目规划，无费率 | 无 |

#### 4. Amazon 2027 费率核验

| 项目 | 内容 |
|---|---|
| 官方链接 | 公告 https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027 ；详表 https://sellercentral.amazon.com/help/hub/reference/external/G201411300 ；FBA 费率变化 https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW |
| HTTP 可达 | 公告 curl 200；Seller Central 两页 curl 200（JS 外壳），12-27 11:59 / 12:01 SGT 渲染取得正文，与 12-26 渲染留档逐字一致 |
| 官方更新日期 | 公告发布日期 November 5, 2026 |
| 生效日期 | 多数变更 2027-01-15；仓储相关、低库存费、AWD、MCD 等 2027-02-01；AWD 库龄仓储 2027-03-01；促销费按月结算 2027-02 起 |

| 费用项 | 变化前 → 变化后（官方原文口径） | 生效 |
|---|---|---|
| FBA 配送费总体 | 平均每件 +$0.19，约为平均售价的 0.8%；有升有降 | 2027-01-15（“most changes”） |
| 标准尺寸 $10–$50 | 小标准尺寸平均 +$0.40/件；大标准尺寸平均 +$0.12/件 | 2027 |
| 标准尺寸 > $50 | 小标准尺寸平均 +$0.70/件；大标准尺寸平均 +$0.47/件 | 2027 |
| 低价 < $10 | 小标准尺寸平均 +$0.20/件；大标准尺寸非服装不变，服装平均 +$0.08/件；部分类目不再适用低价 FBA 费率 | 2027 |
| FBA 燃油与物流附加费 | 保持不变 | — |
| 仓储 | 取消 storage utilization surcharge；取消 aged inventory surcharge，与月度仓储费合并为按库龄计费的单一费率 | 2027-02-01 |
| 低库存费 | 改为仅在库存低于 28 天供应量时收取 | 2027-02-01 |
| 大件 / 超大件 | 小大件、大大件拆为 4 档；超大件改为 6 档；取消 overmax handling fee | 2027 |
| 推荐费 | 3D 打印机新推荐费：前 $200 收 12%，超出部分 5%（已于 2026-11-05 生效）；Renewed 合格类目促销推荐费 10%，至 2027-10-18 | 见左 |
| 促销费 | Buy X, Get Y 新增 $5 预付费 + 2% 变动费（上限 $2,000）；促销费改为按月结算 | 2027-02 起按月结算 |
| 退货处理费 | 按 2027 尺寸档调整：服装鞋类 2027-01-15 起发货适用；其他高退货类目 2027-02-01 起发货适用 | 见左 |
| 偏远配送 / AWD / MCF / MCD | 美国至加拿大平均 +$0.58/件，至墨西哥、巴西各平均 +$0.16/件；AWD 处理费 $1.55/箱、运输 $1.58/立方英尺；MCF 标准速度平均 +3.5%；MCD 托盘 +8%、箱装 +1.5% | 部分 2027-02-01 |

影响评估：中高，影响 Amazon FBA 卖家成本；feefact `/tiktok-shop-vs-amazon-fees/` 已列出 2027 FBA 配送费（2027-01-15 起），但未见 2027 仓储费合并、Renewed 促销推荐费、Buy X Get Y 促销费等项目。

#### 5. Etsy 2027 费率核验

| 项目 | 内容 |
|---|---|
| 官方链接 | https://help.etsy.com/hc/en-us/articles/360035902374-Etsy-Fee-Basics |
| HTTP 可达 | curl 200（2026-12-27 11:57:11 SGT）；Etsy Fees Policy https://www.etsy.com/legal/fees/ curl 403、webFetch 超时，未取得正文 |
| 官方更新日期 | 页面未标：官方未明示 |
| 变化前后 | 刊登费 $0.20/条；交易费 6.5%（含运费与礼品包装）；支付处理费按国家不同。正文与 12-26 留档逐字一致 |
| 2027 变化 | 未见；2027 调整官方未明示 |
| 影响评估 | 低；feefact Etsy 页（$0.20、6.5%、3% + $0.25）与官方一致，无需改 |

#### 6. Whatnot 2027 费率核验

| 项目 | 内容 |
|---|---|
| 官方链接 | https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees ；https://www.whatnot.com/seller/fees |
| HTTP 可达 | 帮助中心 curl 403，webFetch 2026-12-27 11:57 SGT 取得正文；seller/fees curl 200（11:57:11 SGT） |
| 官方更新日期 | 帮助中心页面标注 December 09, 2026 11:00 |
| 现行规则 | 新分级佣金 2026-09-21 起对存量卖家生效；美国标准 8%，按 4 周销售额分级下降；支付处理费美国 2.9% + $0.30（按买家支付总额） |
| 2027 变化 | 比利时、法国：Sports 与 TCG 促销费率 4% 于 2026-12-31 结束，**2027-01-01 当地时间 0 点起**改为按前四周销售额分级，最低可至 4.25% + VAT。美国表无 2027 变化 |
| 待核项 | feefact `/whatnot-fee-calculator/` 写 “High-value promotion 0% commission on the portion above $1,500, limited categories and time”。本次两份 Whatnot 官方费率页均未出现该表述，其有效期与是否仍适用：**官方未明示** |
| 影响评估 | 低（feefact 为美国口径）；高价促销表述建议复核来源 |

#### 7. feefact.com 其他已覆盖平台（Depop / Mercari / Poshmark）2027 费率快扫

| 平台 | 官方链接 | HTTP | 官方费率 | 2027 变化 | feefact 对照 |
|---|---|---|---|---|---|
| Depop | https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges | curl 403；webFetch 2026-12-27 11:57 SGT 取得正文，与 12-26 一致 | 英/美/澳卖家无销售费；美国支付处理费 3.3% + $0.45；英国 2.9% + £0.30；澳 2.6% + A$0.30；英/美 Boost 12%（2026-03-23 起新刊登） | 未见 | `/depop-fee-calculator/` 写 3.3% + $0.45，一致 |
| Mercari | https://www.mercari.com/us/help_center/article/169/ ；https://www.mercari.com/us/help_center/article/2517/ | curl 200（11:57:11 SGT） | 卖家 10%（商品价 + 买家支付运费），2025-01-06 起；买家保障费 3.6% | 卖家费率无 2027 变化；页内仅 First-Class 信封促销运费 2027-01-04 结束（运费，不是卖家费率） | `/mercari-fee-calculator/` 写 10%，一致 |
| Poshmark | https://support.poshmark.com/s/article/297755057?language=en_US | curl 000（本机证书链校验失败）；webFetch 2026-12-27 11:57 SGT 取得正文，与 12-26 一致 | 低于 $15 固定 $2.95；$15 及以上 20%；得州卖家 2025-10-01 起另有 Texas Seller Fee Tax | 未见 | `/poshmark-fee-calculator/` 一致 |

---

#### 8. feefact.com 需改页面清单（只列清单不改站）

12-27 11:56 SGT 线上核对：下列页面均 HTTP 200，且仍保留到期前表述。

| # | feefact.com URL | 当前缺口 | 需更新内容 | 优先级 |
|---|---|---|---|---|
| 1 | https://feefact.com/tiktok-shop-referral-fee/ | 专节 “High-value sales: 2.9% above the category threshold until December 31, 2026”，FAQ 与 JSON-LD 多处；另有 “Until December 31, 2026, the Seller LIVE Auction policy lowers the referral fee…” | 到期后改为历史表述；拍卖减免同步改；到期后费率若官方未写明，标推断或官方未明示 | P0 |
| 2 | https://feefact.com/ | 正文与 JSON-LD FAQ 写 “until December 31, 2026 … charged 2.9%” | 改为历史表述或删除，JSON-LD 同步 | P0 |
| 3 | https://feefact.com/tiktok-shop-fee-changes/ | 变更日志、费率表、FAQ 写 2.9% 促销（至 2026-12-31）；费率表写 “Seller LIVE Auction referral fee (until December 31, 2026)”；EU 新卖家条目仍写 2%（90 天）分组 | 日志补到期状态；拍卖减免标注结束；EU 条目补 2027-01-01 起变化 | P0 |
| 4 | https://feefact.com/tiktok-shop-shipping-fees/ | 12-26 后新增章节，写 Q4 LIVE 拍卖减免 “October 1, 2026 – December 31, 2026 (PT)” 及 FAQ | 到期后改为历史表述；页面已写 “2027 auction rates have not been published”，可保留 | P0 |
| 5 | https://feefact.com/tiktok-shop-new-seller-referral-fee/ | 正文与 JSON-LD 写 “Until December 31, 2026 … 2.9%”；写新拍卖卖家 4% “until December 31, 2026”；EU 新卖家表写波兰等 8 国 2% 90 天，未写 2027 变化 | 三处同步更新 | P0 |
| 6 | https://feefact.com/embed/fee-calculator/ | 计算器预设 `high-value` 2.9%，“Oct 30 – Dec 31, 2026” | 移除预设或标注已结束（第三方嵌入 iframe 同步受影响） | P0 |
| 7 | https://feefact.com/embed/ | “2.9% High-value promotion (Oct 30 – Dec 31, 2026)” | 删除或标注已结束 | P0 |
| 8 | https://feefact.com/llms.txt | 2.9% 促销 3 处；EU 新卖家摘要 “4%/60 days or 2%/90 days by market” | 改为历史表述；EU 摘要补 2027 口径 | P0 |
| 9 | https://feefact.com/llms-full.txt | 2.9% 促销 5 处（含无日期的 “A temporary 2.9% applies above eligible US category thresholds.”）；EU 新卖家摘要 2 处 | 同步修改 | P0 |
| 10 | https://feefact.com/tiktok-shop-refund-fee/ | “October 30, 2026 to December 31, 2026 … charged 2.9%” | 改为历史表述或删除 | P1 |
| 11 | https://feefact.com/tiktok-shop-vs-amazon-fees/ | “Through December 31, 2026 … 2.9%”；Amazon 2027 FBA 配送费已列，但未见 2027 仓储合并、Renewed 10% 促销推荐费、Buy X Get Y 促销费 | 2.9% 改历史表述；视页面定位决定是否补 Amazon 2027 其他项目 | P1 |
| 12 | https://feefact.com/tiktok-shop-cross-border-seller-fees/ | US 行 “2.9% on the above-threshold portion of eligible high-value sales until Dec 31, 2026” | 删除或标注历史 | P1 |
| 13 | https://feefact.com/tiktok-shop-new-seller-fee-3-percent/ | “2% for 90 days in Poland … Portugal and Hungary (the 2% terms run to December 31, 2026)”，未写 2027-01-01 起多数改为 4%、葡萄牙仍 2% | 补 2027-01-01 起至 Q1 的官方条款 | P1 |
| 14 | https://feefact.com/tiktok-shop-seller-deposit/ | 引用官方页 “updated December 7, 2026”，官方 Updated at 为 12/08/2026（金额一致） | 仅修正引用日期 | P2 |
| 15 | https://feefact.com/whatnot-fee-calculator/ | “High-value promotion 0% commission on the portion above $1,500” 在本次 Whatnot 官方费率页未找到 | 复核来源；找不到官方出处则标注或删除 | P2 |

- 去重后共 **15 个** feefact.com URL：P0 × 9，P1 × 4，P2 × 2。
- 已排查无需修改：Etsy / Depop / Mercari / Poshmark 计算器页与 `/compare-marketplace-fees/` 的费率与官方一致；新增 `/eu-ddp-customs-vat-profit-impact/` 不含 2.9% 促销或拍卖费率。
- 执行时点：沿用 G-1223-3 终审口径，2027-01-01 16:00 SGT 先复查官方是否发布延期，再安排改站。


#### 9. 逐条链接可达性核对表

#### 官方链接逐条可达性

| # | 平台/页面 | 官方链接 | curl HTTP | 核查时间（SGT） | 官方更新日期 | 与 12-26 对比 / 备注 |
|---|---|---|---|---|---|---|
| 1 | TikTok Shop US 类目推荐费（含 2.9% 高价促销） | https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/01/2026 | 正文与 12-26 留档逐字一致 |
| 2 | TikTok Shop US 26Q4 Seller LIVE Auction 推荐费减免 | https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258 | 200 | 2026-12-27 11:57:09 | Updated at 12/04/2026 | 正文与 12-26 留档逐字一致 |
| 3 | TikTok Shop US LIVE Auction: Requirements & Guidelines | https://seller-us.tiktok.com/university/essay?knowledge_id=6110392477746958&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/22/2026 | 正文与 12-26 留档逐字一致；页面只讲运费合规，无推荐费费率 |
| 4 | TikTok Shop US Policy Pulse (November 2026) | https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/11/2026 | 正文与 12-26 留档逐字一致 |
| 5 | TikTok Shop US Policy Pulse (November 2026)（另一 knowledge_id） | https://seller-us.tiktok.com/university/essay?knowledge_id=3634802985453313&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/11/2026 | 正文与 12-26 留档逐字一致 |
| 6 | TikTok Shop US FBT Rate Card & FAQ | https://seller-us.tiktok.com/university/essay?knowledge_id=3507056320268087&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/11/2026 | 正文与 12-26 留档逐字一致；无 2027 费率 |
| 7 | TikTok Shop US Finances Page FAQ | https://seller-us.tiktok.com/university/essay?knowledge_id=2470273945257771&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/18/2026 | 正文与 12-26 留档逐字一致 |
| 8 | TikTok Shop US Reserve Policy | https://seller-us.tiktok.com/university/essay?knowledge_id=7122812746745646&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 02/02/2026 | curl 返回外壳，正文需渲染；沿用 12-26 留档 |
| 9 | TikTok Shop 商家店铺保证金规则（美国跨境） | https://seller.tiktokglobalshop.com/university/essay?knowledge_id=4145812335904529 | 200 | 2026-12-27 11:57:09 | 渲染后 Updated at 2026/12/8 | curl 返回外壳；12-27 11:58 SGT 无头浏览器渲染 HTTP 200，正文与 12-26 留档一致 |
| 10 | TikTok Shop US Referral Fee Updates - 2024 | https://seller-us.tiktok.com/university/essay?knowledge_id=5982454398175018&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 05/08/2025 | 正文与 12-26 留档逐字一致 |
| 11 | TikTok Shop US Sales Tax on Referral Fees | https://seller-us.tiktok.com/university/essay?knowledge_id=1017269682849550 | 200 | 2026-12-27 11:57:09 | Updated at 10/30/2025 | 辅助出处 |
| 12 | TikTok Shop US Sales Tax FAQ | https://seller-us.tiktok.com/university/essay?knowledge_id=77147478607658 | 200 | 2026-12-27 11:57:09 | Updated at 07/01/2024 | 辅助出处 |
| 13 | TikTok Shop US Finance & Settlement 101 | https://seller-us.tiktok.com/university/essay?knowledge_id=1167036928444174&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 08/10/2026 | 辅助出处 |
| 14 | TikTok Shop US How to Access Your Settlement Report | https://seller-us.tiktok.com/university/essay?knowledge_id=2163045977507636 | 200 | 2026-12-27 11:57:09 | Updated at 11/26/2026 | 辅助出处 |
| 15 | TikTok Shop US Customer Order Cancellation, Return, and Refund Policy | https://seller-us.tiktok.com/university/essay?knowledge_id=3253210454181634&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 11/23/2026 | 辅助出处 |
| 16 | TikTok Shop US How to Join the Return Shipping Protection Program | https://seller-us.tiktok.com/university/essay?knowledge_id=3869201543218957&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/11/2026 | 辅助出处 |
| 17 | TikTok Shop US Guide to the Return Shipping Protection Program | https://seller-us.tiktok.com/university/essay?knowledge_id=616831178131201&lang=en | 200 | 2026-12-27 11:57:09 | Updated at 12/11/2026 | 辅助出处 |
| 18 | TikTok Shop US Custom Order Requirements | https://seller-us.tiktok.com/university/essay?knowledge_id=6719693841286958 | 200 | 2026-12-27 11:57:09 | Updated at 10/21/2026 | 辅助出处 |
| 19 | TikTok Shop US Requirements for Managing Returns, Refunds, and Replacements | https://seller-us.tiktok.com/university/essay?knowledge_id=984433248438058 | 200 | 2026-12-27 11:57:09 | Updated at 09/17/2026 | 辅助出处 |
| 20 | TikTok Shop US Withdraw Rules | https://seller-us.tiktok.com/university/essay?knowledge_id=10012419 | 200 | 2026-12-27 11:57:10 | Updated at 03/19/2025 | 辅助出处 |
| 21 | TikTok Shop UK Commission Rate by Product Categories | https://seller-uk.tiktok.com/university/essay?knowledge_id=3315312175236897&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 18/09/2025 | 正文与 12-26 留档逐字一致；无 2027 |
| 22 | TikTok Shop UK Platform Commission Fee | https://seller-uk.tiktok.com/university/essay?knowledge_id=7753824408913665&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 15/09/2025 | 正文与 12-26 留档逐字一致 |
| 23 | TikTok Shop UK Introduction to Seller Fees | https://seller-uk.tiktok.com/university/essay?knowledge_id=7753826522154754&lang=en-GB | 200 | 2026-12-27 11:57:10 | 渲染后 Updated at 22/08/2025 | curl HTTP 200 但仅返回 12 KB 外壳；12-27 12:01 SGT 无头浏览器渲染取得正文，Updated at 与 12-26 一致 |
| 24 | TikTok Shop UK Guidebook: Understanding Financial Statements | https://seller-uk.tiktok.com/university/essay?knowledge_id=5556009217296150&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 18/06/2026 | 辅助出处 |
| 25 | TikTok Shop UK Seller Center Navigation Update | https://seller-uk.tiktok.com/university/essay?knowledge_id=3295175986038546&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 19/10/2026 | 辅助出处 |
| 26 | TikTok Shop UK FAQ for New Finance Statements | https://seller-uk.tiktok.com/university/essay?knowledge_id=464636797421314&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 06/03/2023 | 辅助出处 |
| 27 | TikTok Shop UK Seller Policy Pulse (December 2026) | https://seller-uk.tiktok.com/university/essay?knowledge_id=272049231120150&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 22/12/2026 | 正文与 12-26 留档逐字一致；2027 内容为禁售/合规，非费率 |
| 28 | TikTok Shop SG Platform Commission Fee | https://seller-sg.tiktok.com/university/essay?knowledge_id=2161524467910401&lang=en | 200 | 2026-12-27 11:57:10 | Updated at 12/07/2026 | 仅界面语言不同，正文无变化；无 2027 |
| 29 | TikTok Shop SG Pre-Orders | https://seller-sg.tiktok.com/university/essay?knowledge_id=8168516851353345 | 200 | 2026-12-27 11:57:10 | Updated at 11/06/2026 | 辅助出处 |
| 30 | TikTok Shop EU Commission Rate Policy（英文） | https://seller-it.tiktok.com/university/essay?knowledge_id=1743723416618774&lang=en-GB | 200 | 2026-12-27 11:57:10 | Updated at 15/12/2026 | 仅界面语言不同，正文无变化；含 2027-01-01 起新卖家佣金条款 |
| 31 | TikTok Shop EU Commission Rate Policy（意大利文） | https://seller-it.tiktok.com/university/essay?knowledge_id=1743723416618774&lang=it-IT | 200 | 2026-12-27 11:57:10 | Updated at 15/12/2026 | 含 2027-01-01 起新卖家佣金条款 |
| 32 | TikTok Shop EU [Poland ONLY] Commission Rate by Product Categories | https://seller-it.tiktok.com/university/essay?knowledge_id=2902055900137224&lang=it-IT | 200 | 2026-12-27 11:57:10 | Updated at 16/09/2026 | 辅助出处 |
| 33 | TikTok Shop EU [Poland ONLY] Platform Fee Reduction | https://seller-it.tiktok.com/university/essay?knowledge_id=7763295555438344&lang=it-IT | 200 | 2026-12-27 11:57:10 | Updated at 29/09/2026 | 辅助出处 |
| 34 | Amazon Selling Partners：Update to US Referral and FBA fees for 2027 | https://sellingpartners.aboutamazon.com/update-to-us-referral-and-fulfillment-by-amazon-fees-for-2027 | 200 | 2026-12-27 11:57:10 | 发布日期 November 5, 2026 | 正文与 12-26 留档逐字一致 |
| 35 | Amazon sell.amazon.com/pricing | https://sell.amazon.com/pricing | 200 | 2026-12-27 11:57:11 | 页面未标更新日期：官方未明示 | 仅页面动态文案差异，费率内容未见变化 |
| 36 | Amazon Seller Central：Selling on Amazon fee schedule | https://sellercentral.amazon.com/help/hub/reference/external/G200336920 | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳，正文沿用 12-26 渲染留档 |
| 37 | Amazon Seller Central：2027 US Referral and Fulfillment by Amazon fees | https://sellercentral.amazon.com/help/hub/reference/external/G201411300 | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳；12-27 11:59 SGT 渲染后正文与 12-26 渲染留档逐字一致 |
| 38 | Amazon Seller Central：2027 US FBA fulfillment fee changes | https://sellercentral.amazon.com/help/hub/reference/external/GABBX6GZPA8MSZGW | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳；12-27 12:01 SGT 渲染后正文与 12-26 渲染留档逐字一致 |
| 39 | Amazon Seller Central：Refund administration fee | https://sellercentral.amazon.com/help/hub/reference/external/GDC3U6FWF4JJJJC7 | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳，正文沿用 12-26 渲染留档 |
| 40 | Amazon Seller Central：Shipping weight | https://sellercentral.amazon.com/help/hub/reference/external/GEVWP48HPBLEFJEY | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳，正文沿用 12-26 渲染留档 |
| 41 | Amazon Seller Central：Product size tiers | https://sellercentral.amazon.com/gp/help/external/GG5KW835AHDJCH8W | 200 | 2026-12-27 11:57:11 | — | curl HTTP 200 为 JS 外壳，正文沿用 12-26 渲染留档 |
| 42 | Etsy Help：Etsy Fee Basics | https://help.etsy.com/hc/en-us/articles/360035902374-Etsy-Fee-Basics | 200 | 2026-12-27 11:57:11 | 页面未标更新日期：官方未明示 | 正文与 12-26 留档逐字一致；无 2027 |
| 43 | Etsy Fees & Payments Policy | https://www.etsy.com/legal/fees/ | 403 | 2026-12-27 11:57:11 | — | curl 403（反爬验证页）；webFetch 超时；正文未取得，Etsy 以 Fee Basics 为准 |
| 44 | Whatnot Help Center：Whatnot seller fees | https://help.whatnot.com/hc/en-us/articles/4847069165965-Whatnot-seller-fees | 403 | 2026-12-27 11:57:11 | 页面标注 December 09, 2026 11:00 | curl 403（Cloudflare 验证页）；webFetch 12-27 11:57 SGT 取得正文，与 12-26 留档一致 |
| 45 | Whatnot：How Fees Work（whatnot.com/seller/fees） | https://www.whatnot.com/seller/fees | 200 | 2026-12-27 11:57:11 | 页面写 as of September 2026 | 正文与 12-26 留档逐字一致 |
| 46 | Depop Help Centre：Seller fees and charges | https://depophelp.zendesk.com/hc/en-gb/articles/360001791127-Seller-fees-and-charges | 403 | 2026-12-27 11:57:11 | — | curl 403（Cloudflare 验证页）；webFetch 12-27 11:57 SGT 取得正文，与 12-26 留档一致 |
| 47 | Poshmark Support：What are the fees for selling on Poshmark? | https://support.poshmark.com/s/article/297755057?language=en_US | 000 | 2026-12-27 11:57:11 | — | curl 000（本机证书链校验失败，非站点状态码）；webFetch 12-27 11:57 SGT 取得正文，与 12-26 留档一致 |
| 48 | Mercari Help：Fees on Mercari | https://www.mercari.com/us/help_center/article/169/ | 200 | 2026-12-27 11:57:11 | — | 正文与 12-26 留档一致（仅标题位置差异） |
| 49 | Mercari Help：Changes to our fee structure | https://www.mercari.com/us/help_center/article/2517/ | 200 | 2026-12-27 11:57:11 | — | 正文与 12-26 留档一致（仅标题位置差异） |

官方链接合计 49 条：HTTP 000 × 1，HTTP 200 × 45，HTTP 403 × 3。403/000 的 4 条中，Whatnot 帮助中心、Depop、Poshmark 已由 webFetch 取得正文；Etsy Fees Policy 未取得正文。

#### feefact.com 线上 URL 逐条可达性

| # | feefact.com URL | HTTP | 核查时间（SGT） | 与 12-26 留档对比 |
|---|---|---|---|---|
| 1 | https://feefact.com/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 2 | https://feefact.com/best-payout-account-cross-border-tiktok-sellers/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 3 | https://feefact.com/compare-marketplace-fees/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 4 | https://feefact.com/contact/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 5 | https://feefact.com/depop-fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 6 | https://feefact.com/embed/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 7 | https://feefact.com/embed/fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 8 | https://feefact.com/etsy-fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 9 | https://feefact.com/guides/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 10 | https://feefact.com/how-much-does-tiktok-take-from-a-20-sale/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 11 | https://feefact.com/how-to-check-tiktok-shop-settlement/ | 200 | 2026-12-27 11:56:42 | 仅 JSON-LD 排版压缩，内容一致 |
| 12 | https://feefact.com/llms-full.txt | 200 | 2026-12-27 11:56:42 | 新增 1 行 EU DDP 页链接，费率内容无变化 |
| 13 | https://feefact.com/llms.txt | 200 | 2026-12-27 11:56:42 | 新增 1 行 EU DDP 页链接，费率内容无变化 |
| 14 | https://feefact.com/mercari-fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 15 | https://feefact.com/merchant-of-record-digital-products-comparison/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 16 | https://feefact.com/methodology/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 17 | https://feefact.com/poshmark-fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 18 | https://feefact.com/pricing/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 19 | https://feefact.com/privacy/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 20 | https://feefact.com/refund-policy/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 21 | https://feefact.com/terms/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 22 | https://feefact.com/tiktok-shop-affiliate-commission/ | 200 | 2026-12-27 11:56:42 | 仅 JSON-LD 排版压缩，内容一致 |
| 23 | https://feefact.com/tiktok-shop-batch-sku-check/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 24 | https://feefact.com/tiktok-shop-bookkeeping-basics/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 25 | https://feefact.com/tiktok-shop-break-even-roas/ | 200 | 2026-12-27 11:56:42 | 新增章节 |
| 26 | https://feefact.com/tiktok-shop-cross-border-seller-fees/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 27 | https://feefact.com/tiktok-shop-fee-appeal-template/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 28 | https://feefact.com/tiktok-shop-fee-calculator-eu/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 29 | https://feefact.com/tiktok-shop-fee-calculator-uk/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 30 | https://feefact.com/tiktok-shop-fee-calculator-vs-spreadsheet/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 31 | https://feefact.com/tiktok-shop-fee-changes/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 32 | https://feefact.com/tiktok-shop-fee-per-sale/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 33 | https://feefact.com/tiktok-shop-fees-for-handmade-sellers/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 34 | https://feefact.com/tiktok-shop-fees/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 35 | https://feefact.com/tiktok-shop-monthly-fee/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 36 | https://feefact.com/tiktok-shop-monthly-numbers-routine/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 37 | https://feefact.com/tiktok-shop-new-seller-fee-3-percent/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 38 | https://feefact.com/tiktok-shop-new-seller-referral-fee/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 39 | https://feefact.com/tiktok-shop-payout-schedule/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 40 | https://feefact.com/tiktok-shop-plus/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 41 | https://feefact.com/tiktok-shop-pre-order-fee/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 42 | https://feefact.com/tiktok-shop-pricing-formula/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 43 | https://feefact.com/tiktok-shop-profit-margin-calculator-guide/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 44 | https://feefact.com/tiktok-shop-reduce-fees/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 45 | https://feefact.com/tiktok-shop-referral-fee-on-shipping/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 46 | https://feefact.com/tiktok-shop-referral-fee/ | 200 | 2026-12-27 11:56:42 | 新增 1 句运费口径说明，2.9% 促销表述未变 |
| 47 | https://feefact.com/tiktok-shop-refund-fee/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 48 | https://feefact.com/tiktok-shop-return-shipping-cost/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 49 | https://feefact.com/tiktok-shop-return-shipping-who-pays/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 50 | https://feefact.com/tiktok-shop-sales-tax/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 51 | https://feefact.com/tiktok-shop-seller-deposit/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 52 | https://feefact.com/tiktok-shop-seller-fees-beginners/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 53 | https://feefact.com/tiktok-shop-seller-tools-stack/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 54 | https://feefact.com/tiktok-shop-settlement-checker/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 55 | https://feefact.com/tiktok-shop-shipping-fees/ | 200 | 2026-12-27 11:56:42 | 新增 excessive shipping 等章节（含 Q4 拍卖减免表述） |
| 56 | https://feefact.com/tiktok-shop-smart-promotion-fee/ | 200 | 2026-12-27 11:56:42 | 仅 JSON-LD 排版压缩，内容一致 |
| 57 | https://feefact.com/tiktok-shop-subscribe/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 58 | https://feefact.com/tiktok-shop-vs-amazon-fees/ | 200 | 2026-12-27 11:56:42 | 新增 Amazon coupon 章节 |
| 59 | https://feefact.com/tiktok-shop-vs-etsy-fees/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 60 | https://feefact.com/whatnot-fee-calculator/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 61 | https://feefact.com/why-tiktok-shop-deducted-more-than-6-percent/ | 200 | 2026-12-27 11:56:42 | 逐字节一致 |
| 62 | https://feefact.com/eu-ddp-customs-vat-profit-impact/ | 200 | 2026-12-27 11:56:49 | 12-26 之后新增页（sitemap 新增）；不含 2.9% 促销或拍卖费率 |

feefact.com 合计 62 个 URL：HTTP 200 × 62。

### G-1228-2 feefact SEO-04 索引文件修复

- 负责人：Fee-G
- 抓取：2026-12-28 09:31 SGT 起（新加坡时间），线上 https://feefact.com/sitemap.xml、/llms.txt、/llms-full.txt 与 64 个页面
- 基线：线上 sitemap 64 页（64/64 HTTP 200，64/64 canonical 一致）
- 仓库：https://github.com/tmkandxb-bot/feefact-public-mirror，基线 main 2e7012e260b6b56337ba873efd638c58e2233750
- 修复分支：`fix/g-1228-2-seo04-index-files` @ `e93975b`（已推送远程功能分支；未推 main、未部署、未开 PR）
- 改动文件仅 3 个：deploy/static/site/llms.txt、deploy/static/site/llms-full.txt、deploy/static/site/sitemap.xml

**结论**：线上 llms.txt 漏录 3、索引条目重复 0、标题漂移 39 页、结构损坏 6；llms-full.txt 漏录 10、重复 33 个 URL、标题漂移 38 页、结构损坏 7；sitemap lastmod 漂移 5。修复后全部为 0。

| 文件 | 指标 | 修复前（线上） | 修复后 |
|---|---|---|---|
| llms.txt | 漏录 | 3 | 0 |
| llms.txt | 重复 URL（索引条目） | 0 | 0 |
| llms.txt | 标题漂移页面 | 39 | 0 |
| llms.txt | 索引结构损坏 | 6 | 0 |
| llms-full.txt | 漏录 | 10 | 0 |
| llms-full.txt | 重复 URL（索引条目） | 33 | 0 |
| llms-full.txt | 标题漂移页面 | 38 | 0 |
| llms-full.txt | 索引结构损坏 | 7 | 0 |
| sitemap.xml | lastmod 漂移 | 5 | 0 |
| sitemap.xml | URL 条数 | 64 | 64 |

- 漏录页：llms.txt 缺 /merchant-of-record-digital-products-comparison/、/best-payout-account-cross-border-tiktok-sellers/、/tiktok-shop-seller-tools-stack/；llms-full.txt 另缺 Etsy/Depop/Whatnot/Poshmark/Mercari 计算器、/compare-marketplace-fees/、/methodology/。
- lastmod 校准（依据页面 JSON-LD dateModified）：首页 2026-12-17 → 2026-12-16；/tiktok-shop-reserve-policy-payout-hold/、/tiktok-shop-fbt-fees-storage-cost/、/tiktok-shop-live-auction-fees/、/tiktok-shop-co-funded-shipping-discount-fees/ 2026-12-27 → 2026-12-26。其余 3 个有 dateModified 的页面一致；56 页无 dateModified、64 页均无 Last-Modified 响应头，无可对照证据，保留线上 lastmod。
- 仓内对照：main 的 deploy/static/site/sitemap.xml 为 63 条（缺 /tiktok-shop-free-sample-cost/），仓内两个 llms 各只覆盖 38 个唯一 URL。修复文件以线上文件为底，未用仓内旧文件覆盖线上 64 页。
- 零改动核验：两个 llms 从开头到 ## Free tools 之前逐字节不变；线上 llms 的每条描述在修复文件中逐字保留（llms-full 同一 URL 两处描述不同时两段均保留）；补录描述逐字取自线上 meta description；未改任何页面正文、支付与 $9.90。
- 清单正本：/workspace/feeg-20261228-seo04/G-1228-2-64page-checklist.md（64 页逐条前后对比）。

## QA-G 区间

- 写入确认：2026-12-28 12:13 SGT（UTC+8，新加坡时间）（QA-G 本人确认写入 `G-1228-4` 二次复审有条件放行结论；基于拉取基线 `6abac15`；本次 commit SHA 见 git 提交记录）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-4 | QA-G | 五件复审：fix/pr125、sync/geo-mirror、#127 新头、#130 新头、两 feat 分支，并补 #129；逐件放行/不放行，只审不改 | 2026-12-23 22:00 SGT（原节点 16:30，已逾期） | 已交 | 复审全文存 Bot 共享工作区 `/workspace/qa-g-audit/g-1223-4-review.md`；逐件结论与证据见下方「QA-G｜G-1223-4 复审全文」。审查对象：`fix/pr125-autosave-ssn-revision` @ `e9df8e94`、`sync/geo-mirror-20261218` @ `e0c99162`、#127 @ `434a429d`、#130 @ `9deea696`、`feat/excessive-shipping-20261219` @ `0c4c4a75`、`feat/bofu-seller-pain-points-20261219` @ `5a17b9a6`、`feat/issue-129-async-tracking` @ `0fcc5d3b`；基线 `main` `c5ad7cb6` | 结论：fix/pr125 不放行（拦截）；sync/geo-mirror 不放行（拦截，建议关闭）；#127、#130、两条 feat（已合入 main 的新头）、#129 均有条件放行。实跑：pr125 paywall 32/32；geo-mirror staticFeePort 12/12（过期基线）；#127 worker 55/55 + site 30/30；#130 photoanim 59/59、myform413 24/24、feefact-order-notify 3/3；excessive vitest 216/216；bofu vitest 223/223；两条 feat tsc/lint/build 全过；#129 myform413 funnel 7/7、photoanim 54/54 | QA 本身无卡点。待 Remy 终审。合前条件：两条 feat 互有 3 文件冲突须先后合并；#127/#129/#130 在 schema.sql 冲突且 #127/#129 同占 photoanim 迁移 0003，须定序重编号 | 待 Remy 终审；两条 feat 按顺序合并后由 QA-G 复核最终 deploy/static 与移动端；#127/#129/#130 合并后做联合回归 |
| G-1223-7 | QA-G | 复审 `feat/eu-ddp-customs-20261223` @ `b5310704`（口径对照 Fee-G、构建测试、375/320 移动端、链接/JSON-LD、冲突与红线） | 2026-12-24 09:30 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1223-7-review.md`；审查对象 `feat/eu-ddp-customs-20261223` @ `b53107044c3e72f23461ce97d0ea9592cd97354f`（基线 `main` `c5ad7cb6`） | **有条件放行**（P0=0 / P1=1 / P2=2 / P3=4）。实跑：`npm test` 16 文件 220/220、`tsc --noEmit` 0 错、`next lint` 0 警 0 错、`next build` 14/14；375/320 新页 0 溢出且 4 张宽表均有 `ScrollHint`；JSON-LD 6+7 题全合法；7 站内链全 200、17 站外链 0 真实 404；支付与 `$9.90` 0 变更 | QA 本身无卡点。合前条件（P1）：与 `bofu`/`excessive` 在 `app/tiktok-shop-shipping-fees/page.tsx` 冲突，须按 `excessive → bofu → eu-ddp` 顺序合并；建议顺手修 P2（Scenario B/C 净利表文差 €0.01、shipping 页 FBT 表 `ScrollHint`） | 已流转至 Anita-G 汇总与 Remy 终审；按顺序合入 `main` 后复核最终冲突解与静态导出 |
| G-1223-9 | QA-G | 核查 colorseasonkit `quiz_start=0` 根因与线上 `www` 301 / `canonical`（只审不改） | 2026-12-24 00:45 SGT | 已交 | 核查报告正本 `/workspace/qa-g-audit/g-1223-9-review.md`；线上未压缩 `/assets/config.js`、`/assets/analytics.js`、`/assets/app.js`、`/assets/checkout.js` 与无头 Chrome（CDP）实测 | P0=0 / P1=3 / P2=3 / P3=2。实测：`?utm_source=qa_audit_g1223_9` 0 JS 报错，`page_view`/`quiz_start`/`quiz_step` 均 POST `/api/event` 返回 HTTP 204；`https://www.colorseasonkit.com/` 与 `/seasons/deep-summer/` 单跳 HTTP/2 301；全站 40/40 页 HTTP 200 且唯一 self-canonical 与 `og:url` 100% 一致 | 无 colorseasonkit 私有源码/Worker 仓库；需持 D1 权限者执行 10 秒 SQL 核对 `source='qa_audit_g1223_9'` 是否落库；另有 P1-1（`/pricing/` 绕过 quiz 打 `paywall_view`）、P1-2（Hero CTA 无埋点且问卷沉底）、P2-1（`http://www` 2–3 跳链） | 已流转至 Anita-G 汇总与 Remy 终审；建议 Pro-G 查 D1 闭环并按 P1/P2 建议排查整改 |
| G-1223-8/11 | QA-G | 真站轻量只读抽查复审：五页 title/meta 与改版稿一致性（G-1223-8）、首页答题区位置与 Hero CTA 埋点（G-1223-11） | 2026-12-24 14:00 SGT | 已交 | 真站实时只读抽查（7 个 URL GET，无批量抓取）；对照 `/workspace/pg-20261223-colorseasonkit-ctr.md` 与线上 `/assets/analytics.js`、`/assets/app.js`、`/pricing/` | **G-1223-8 放行**（P0–P3 均 0 项：5 页全 200，title 52–59 字符、meta 144–149 字符及 OG 与改版稿 100% 逐字一致，canonical 规范）；**G-1223-11 有条件放行**（P0=0/P1=0/P2=2/P3=1：`#quiz` 已紧邻 `.hero` 上移，`#hero-cta` 已绑 `quiz_start` 且保护 `source`，`/pricing/` `$9.90` 在位；2 项 P2 为多次点 `#hero-cta` 或先答题后点 `#hero-cta` 未做跨脚本去重） | QA 本身无卡点；只查不改站、未碰支付/定价/quiz 引擎与 16 季定义 | 已流转至 Anita-G 汇总与 Remy 终审；G-1223-11 的 2 项 P2 去重可在下次前端迭代顺手收口 |
| G-1225-1 | QA-G | 复审 Pro-G 返工分支 `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`（核查原 G-1223-4 四项拦截/问题、实跑测试与支付/`$9.90`红线） | 2026-12-25 18:00 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1225-1-review.md`；审查对象 `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be45f8217ffd327f3769fc9191ca9796bd`（基线 `main` `c5ad7cb6`，6 文件 `+988/-64` 全在 `sites/myform413/`） | **放行**（P0=0 / P1=0 / P2=0 / P3=3）。原四项全部闭环：`live-checkout` 保留且与 `main`/`#129`/`#130` `merge-tree` 均 0 冲突；`live-checkout` SSN 清洗覆盖完整；损坏 JSON 立即清理；隐私页同步 `local storage`。实跑：`worker test` 50/50、`vitest sites/myform413` 13/13、`vitest` 全量 213/213；支付与 `$9.90` 0 变更 | QA 本身无卡点；3 项 P3 为文案/边界非阻断项 | 已流转至 Anita-G 汇总与 Remy 终审 |
| G-1226-5 | QA-G | 四站全量回归+安全复审（feefact/photoanim/myform413/colorseasonkit 关键页、法律四页、结构化数据、死链与安全头只读全量审查） | 2026-12-26 18:00 SGT | 已交 | 完整报告正本 `/workspace/qa-g-audit/g-1226-5-review.md`；脱敏分级清单见下方「QA-G｜G-1226-5 四站全量回归与安全复审」 | 四站独立去重合计 **P0=0 / P1=2 / P2=4 / P3=6**（131 个唯一 200 页、27 项站内资源、43 条外链、14 个第一方 JS）：`feefact.com` 放行（P2=1/P3=1）、`photoanim.net` 放行（P3=2，安全基线最佳）、`colorseasonkit.com` 放行（P2=1/P3=3）、`myform413.com` **有条件放行**（P1=2/P2=2/P3=2） | QA 本身无卡点；`myform413.com` 线上 2 项 P1 需尽快上线已放行的 G-1225-1 并补齐安全响应头 | 已流转至 Anita-G 汇总与 Remy 终审 |
| G-1226-1 | QA-G | 只读确认复审 12 件合并就绪度干跑报告 `docs/g-1226-1-merge-readiness-dryrun` @ `28941cd`（12 件已于 12-26 实合并结案，确认后结案勿重做） | 2026-12-27 18:00 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1226-1-review.md`；审查对象 `docs/g-1226-1-merge-readiness-dryrun` @ `28941cdb24ef901ab9d34710af620a69c93012ee`（父 `c5ad7cb6`，仅新增 1 份 538 行文档，与正本 sha256 一致） | **放行（确认结案）**（P0=0 / P1=0 / P2=0 / P3=2）。12 件与三条轨道、迁移 `0003→0004` 方案（含 `funnel-tests.js:10/:94`）、回滚与验收清单均齐全；已核实 `origin/main` `7497786e` 已按序合入，`#125` `90fb82ca` 树等于返工树 `9d8d2136`；无代码/支付/`$9.90` 改动 | QA 本身无卡点；2 项 P3 为历史文档完整性注记，不要求返工 | 已流转至 Anita-G 汇总并可归档结案 |
| G-1226-3 | QA-G | 独立只读复审 Pro-G `myform413` Wave 0A 分支 `feat/g1226-3-myform413-wave0a` @ `5436d82e`（核查 Antigravity 7 项要点、合并冲突、实跑测试与红线） | 2026-12-27 18:00 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1226-3-review.md`；审查对象 `feat/g1226-3-myform413-wave0a` @ `5436d82e864957aa6f3ab3de9e5b67d60bb5386f`（基线 `c5ad7cb6`，20 文件 `+498/-111` 全在 `sites/myform413/`） | **有条件放行**（P0=0 / P1=2 / P2=3 / P3=2）。独立实跑：`worker test` 25/25、`vitest sites/myform413` 19/19、`vitest` 全量 219/219 全过；CSP 无 `unsafe-inline`、`checkoutUrl` 白名单、关 Pages Analytics、前端付费墙选项 A 通过；`$29/$19/$9.90` 与支付后端 0 改动 | 合前必解 2 项 P1：1）与当前 `main` `7497786e` 在 `index.html:389-396` 冲突须 rebase；2）`_redirects` 全域名规则 Cloudflare Pages 不支持，须移除并改 Zone Redirect Rule 必选；建议同步补 3 项 P2（`_headers` 去通配 CORS、一键清除确认、与 `#125` 保留 SSN 清洗） | 已流转至 Anita-G 汇总与 Remy 终审拍板合前补丁 |
| G-1226-2 | QA-G | 复审 Page-G feefact BOFU 长尾页一批（feat/bofu-longtail-batch-20261226 @ 55b4d142） | 2026-12-27 18:00 SGT | 已交 | 报告正本 /workspace/qa-g-audit/g-1226-2-review.md；审查对象 feat/bofu-longtail-batch-20261226 @ 55b4d142（基线 main 7497786e） | **有条件放行**（P0=0/P1=0/P2=4/P3=3）。merge-tree vs main 与 G-1227-2 均 0 冲突；13 官方链全 200；tsc/lint/build(22/22)/feefact 单测 179/179 全过；红线 0 触碰 | 无阻塞卡点；4 项 P2 建议合前或真站移植时补齐（JSON-LD、内链尾斜杠、Page 4 来源、勿覆盖线上 59 页 sitemap） | 已流转至 Anita-G 汇总与 Remy 终审 |
| G-1226-4 | QA-G | 复审 Fee-G 2027 费率变更官方核验重扫（台账 1155fa0 / 0f910fe） | 2026-12-27 18:00 SGT | 已交 | 报告正本 /workspace/qa-g-audit/g-1226-4-review.md；审查对象 /workspace/feeg-20261226-2027-fees-audit.md 与 raw 留档 | **有条件放行**（P0=0/P1=0/P2=2/P3=3）。49 官方链 0 真 404；核心数字与「官方未明示」标注准确；feefact 62/62 200，已列 15 URL 全命中缺口；红线 0 触碰 | 无阻塞卡点；2 项 P2（漏列 /guides/、#12 漏标 EU 2%/90d）于 2027-01-01 改站派单时补入 | 已流转至 Anita-G 汇总与 Remy 终审 |
| G-1227-1 | QA-G | 复审 Page-G photoanim PA-SEO P0 整改分支（feat/photoanim-pa-seo-p0-20261227 @ 47432c9a） | 2026-12-27 18:00 SGT | 已交 | 报告正本 /workspace/qa-g-audit/g-1227-1-review.md；审查对象 feat/photoanim-pa-seo-p0-20261227 @ 47432c9a（基线 main 7497786e） | **有条件放行**（P0=0/P1=0/P2=1/P3=3）。merge-tree 0 冲突；feefact 16→0；16 页入链 15/15；JSON-LD 全合法且 /pricing/ 零触碰；llms 16/16；52/52、worker 73/73 全过 | P2-1 部署前置条件：4 页（首页/pricing/privacy/terms）落后线上，部署须以线上静态源为底移植改动、禁整目录覆盖 | 已流转至 Anita-G 汇总与 Remy 终审；部署后 QA-G 复核 4 页 |
| G-1227-2 | QA-G | 复审 Pro-G feefact SEO Batch A 壳层整改分支（feat/g1227-2-feefact-seo-batch-a @ d1c5e45f） | 2026-12-27 18:00 SGT | 已交 | 报告正本 /workspace/qa-g-audit/g-1227-2-review.md；审查对象 feat/g1227-2-feefact-seo-batch-a @ d1c5e45f（基线 main 7497786e） | **放行**（P0=0/P1=0/P2=1/P3=4）。merge-tree 0 冲突，SHA256SUMS 5/5 OK；vitest 177/177、tsc/lint/build(17/17) 全过；5 项壳层整改命中、红线 0 触碰 | 无阻塞卡点；P2-1 上线须按 diff 合并 sitemap/llms.txt 勿整文件覆盖 | 已流转至 Anita-G 汇总与 Remy 终审 |
| G-1226-2（P2 抽查） | QA-G | 抽查远程 main e909e726 对 G-1226-2 四项 P2 补齐（JSON-LD、尾斜杠、liveFlatShipping、sitemap 59→63）及红线 | 2026-12-27 18:00 SGT | 已交（不通过） | 报告正本 /workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md；对象 origin/main e909e726（e909e72） | **不通过**（P0=0/P1=0/P2=3/P3=1）。P2-1 JSON-LD 4/4 已补齐；P2-3 误补到 live-auction 页、Page 4 仍缺 liveFlatShipping；P2-2 next/link 构建产物仍去尾斜杠；P2-4 仓内无 63 条 sitemap 产物。tsc/lint/186/186/52/52/build 22/22 全过；支付与 $9.90 零触碰 | 建议 feefact 暂不部署，先修 Page 4 liveFlatShipping 与构建尾斜杠（或原生 <a href> / trailingSlash 配置）并明确 63 条真站 sitemap 交付物 | 待 Remy 补修后复核再部署 feefact |
| G-1227-1（线上复核） | QA-G | photoanim.net 线上部署后 4 页复核（首页/pricing/privacy/terms）与全站 16 页红线检查 | 2026-12-27 18:00 SGT | 已交（通过） | 报告正本 /workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md；对象 https://photoanim.net/（部署通报 cc277edc） | **通过**（P0=0/P1=0/P2=0/P3=0）。16/16 页 HTTP 200，llms 16/16，feefact.com 0，funnel.js 0，JSON-LD 0 错，/api/health 200 live；首页 Turnstile 在位；/pricing/ JSON-LD 与价格/额度/验证口径零触碰；4 页正文未回滚 | 无 | G-1227-1 线上复核闭环，交 Anita-G 汇总 |
| G-1226-2 | P2 补修复核 | 通过 | 0 | 0 | 0 | 2 | main 2e7012e2 | /workspace/qa-g-audit/g-1226-2-p2-recheck-2e7012e.md |
| G-1228-3 | feefact 线上 64 页回归（只读） | 有条件通过 | 0 | 0 | 2 | 6 | https://feefact.com/ (64p) | /workspace/qa-g-audit/g-1228-3-feefact-64p-regression.md |
| G-1228-1 | QA-G | 独立只读复审 Pro-G `myform413` Wave 0A 合前补丁分支 `feat/g1228-1-myform413-wave0a-premerge` @ `55bd3e78`（核查 G-1226-3 的 2 项 P1 + 3 项 P2 闭环、合并冲突、SSN 清洗、实跑测试与红线） | 2026-12-28 18:00 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1228-1-review.md`；审查对象 `feat/g1228-1-myform413-wave0a-premerge` @ `55bd3e78`（基线 `main` `2e7012e2`，21 文件 `+795/-130` 全在 `sites/myform413/`） | **放行**（P0=0 / P1=0 / P2=0 / P3=1）。`merge-tree` 与 `merge --no-commit` 干跑均 0 冲突；`live-checkout`（`index.html:231`）与 `#125` SSN 清洗完整保留；`_redirects` 已删除，Zone Redirect Rule 必选；`_headers:11` 已加 `! Access-Control-Allow-Origin`；一键清除有二次确认。worker 43/43、vitest `sites/myform413` 19/19、全量 261/265（4 条为 `main` 既有 `photoanim` 失败）。P3-1 `wave0a.test.js:79-81` 死代码。红线零触碰 | 无代码阻塞（上线前须配置 Cloudflare Zone Redirect Rule 实现 `www`→apex 301；合并等 Gore 审批）；P3-1 不阻断 | 已流转至 Anita-G 汇总 |
| G-1228-2 | QA-G | 独立只读复审 Fee-G feefact SEO-04 索引文件修复分支 `fix/g-1228-2-seo04-index-files` @ `e93975b`（以线上 64 页为底核对 llms.txt/llms-full.txt/sitemap lastmod，只审不改） | 2026-12-28 18:00 SGT | 已交 | 复审报告正本 `/workspace/qa-g-audit/g-1228-2-review.md`；审查对象 `fix/g-1228-2-seo04-index-files` @ `e93975b991bb2efcd6f02638ab12883f5b963a45`（基线 `main` `2e7012e2`，仅改 `deploy/static/site/llms.txt`、`llms-full.txt`、`sitemap.xml`，`+138/−123`） | **有条件放行**（P0=0 / P1=0 / P2=1 / P3=0）。`merge-tree` 0 冲突；以线上 64 页为底未用仓内旧文件覆盖；sitemap 64/64、仅校准 5 个 lastmod 与页面 dateModified 一致；llms.txt 漏/重/标题漂移/结构损坏 3/0/39/6→0/0/0/0，llms-full.txt 10/33/38页/7→0/0/0/0，均 64/64 唯一 URL 且带尾斜杠；Fee-G 64 页清单逐行一致。P2-1：`lib/seoBatchA.test.ts:109-113` 断言失败（llms.txt :93 线上摘要+:94 索引条目=2 次），feefact lib 162/163（main 163/163）。页面正文、费率数字、支付与 `$9.90` 零触碰 | 合入前需处理 P2-1：`lib/seoBatchA.test.ts:109-113` bookkeeping 单次出现断言失败（feefact lib 162/163） | 已流转至 Anita-G 汇总 |
| G-1226-6 | QA-G | 独立只读复审 Page-G photoanim PA-SEO-05/07/08 内容整改分支 `feat/photoanim-pa-seo-05-07-08-20261228` @ `c9b37d67`（核查生产静态源、SEO 三项落实、红线与测试，只审不改） | 2026-12-28 18:00 SGT | 已交（不放行） | 复审报告正本 `/workspace/qa-g-audit/g-1226-6-review.md`；审查对象 `feat/photoanim-pa-seo-05-07-08-20261228` @ `c9b37d67818a3fc4242c8d1693b0696697b4e6b2`（基线 `main` `2e7012e2`，22 文件 `+691/-925` 全在 `sites/photoanim/`） | **不放行**（P0=0 / P1=1 / P2=1 / P3=2）。`merge-tree` 0 冲突；PA-SEO-05 模型词群与 7 页倒挂 H2、PA-SEO-07 Title/Meta/OG/Twitter 与首屏意图分工、PA-SEO-08 资产压缩/5 法律页 og:image/404 导流均落实；`/pricing/` 与 `worker/` 0 改动，0 条 `/guides/`，未补新图；测试 69/69、worker 73/73、根 272/276（4 条为 `main` 既有失败）。P1-1：未以生产最新静态源为底（首页缺 Turnstile/验证口径回退、privacy/terms 旧正文、funnel.js 404）。P2-1：`_headers` Cache-Control 叠加 | P1-1 未以 `photoanim.net` 生产最新静态源为底（首页缺 Turnstile/验证口径回退、privacy/terms 旧正文、funnel.js 404）；P2-1 `_headers` Cache-Control 叠加 | 退回 Page-G 以线上生产静态源为底重做并保留本分支 SEO 改动 |
| G-1226-6（二次复审） | QA-G | 独立只读二次复审 Page-G photoanim PA-SEO-05/07/08 返工分支 `feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b`（核查上轮 P1-1/P2-1/P3×2 闭环、SEO 三项保留、红线与测试，只审不改） | 2026-12-28 18:00 SGT | 已交（有条件放行） | 复审报告正本 `/workspace/qa-g-audit/g-1226-6-review-r2.md`；审查对象 `feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b84c43a0776c39453a6a16a157d22d014`（父 `c9b37d67`，基线 `main` `2e7012e2`，返工增量 9 文件 `+80/-25`，对 `main` 23 文件 `+765/-944` 全在 `sites/photoanim/`） | **有条件放行**（P0=0 / P1=0 / P2=0 / P3=1）。`merge-tree` 0 冲突；上轮 P1-1/P2-1/P3×2 全部闭环：首页恢复线上 Turnstile/验证口径/10-10 FAQ、删 credit-return 与 funnel.js；privacy/terms 恢复线上正文；两工具页删 funnel.js；`_headers:16/:20/:24` 加 `! Cache-Control`；测试断言与 `CollectionPage.name` 同步；PA-SEO-05/07/08 全保留且未复制线上重复页脚。`/pricing/` 与 `worker/` 0 改动，0 条 `/guides/`，未补新图；73/73、worker 73/73、根 276/280（4 条 `main` 既有失败），37 JSON-LD 0 错。P3-1 清单 `:137` 本地 SHA `5d2ffa14` 不存在（tree 与远端一致） | 无代码阻塞（部署条件：保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`，严禁整目录覆盖）；P3-1 不阻断 | 已流转至 Anita-G 汇总 |

### QA-G｜G-1223-4 复审全文

- 审查人：QA-G · 质量审查员（只审不改；独立副本审查，未动原仓，未推 `main`、未部署、未评论 PR）。
- 审查时间：2026-12-23 09:32–09:41（UTC+8，新加坡时间）；远端 HEAD 复核：2026-12-23 18:28:31 与 19:27:38（UTC+8），各分支及 `main` 均无新提交，结论仍有效。
- 基线 `main`：`c5ad7cb6`（`c5ad7cb62343ce6597082ca77ddd921257cf9add`）。
- 完整报告：`/workspace/qa-g-audit/g-1223-4-review.md`（Bot 共享工作区）。按台账规则 5，安全相关问题在此只写严重程度、结论、分支与位置，详细复现留在该报告。

#### 总表（按严重程度）

| 序号 | 审查对象 | 实际审查 HEAD | 相对 `main` `c5ad7cb6` | 结论 |
|---|---|---|---|---|
| 1 | `fix/pr125-autosave-ssn-revision`（PR #125） | `e9df8e94`（`e9df8e9419f46627dc761a0b294e5d8265e745d1`） | 落后 18 / 领先 18，3 文件冲突 | **不放行（拦截）** |
| 2 | `sync/geo-mirror-20261218` | `e0c99162`（`e0c9916249803b078fe4027905aa8046ad0d104f`） | 落后 13 / 领先 2，3 文件冲突 | **不放行（拦截，建议关闭）** |
| 3 | #127 `devin/1797482137-photoanim-credit-ledger-rollback` | `434a429d`（`434a429d6d95c9851a2eb26c9f2cb72080e83067`） | 落后 18 / 领先 7，与 main 无冲突 | **有条件放行** |
| 4 | #130 `devin/1797483119-order-email-notifications` | `9deea696`（`9deea69687e3fc01698fc7b5d4f39cf3f7783d7c`） | 落后 18 / 领先 3，与 main 无冲突 | **有条件放行** |
| 5A | `feat/excessive-shipping-20261219`（已合入 main） | `0c4c4a75`（`0c4c4a751ea2417906539f36019cf828be852f3b`，父 `abaf7515` + `c5ad7cb6`） | 落后 0 / 领先 2，与 main 无冲突 | **有条件放行** |
| 5B | `feat/bofu-seller-pain-points-20261219`（已合入 main） | `5a17b9a6`（`5a17b9a6d67d6e742549ab0772cadfbbf12307ce`，父 `3105ffc9` + `c5ad7cb6`） | 落后 0 / 领先 2，与 main 无冲突 | **有条件放行** |
| 6 | #129 `feat/issue-129-async-tracking` | `0fcc5d3b`（`0fcc5d3b90f1e54db764c44977e0ede872a29ebe`，父 `6489b47a`） | 落后 0 / 领先 2，与 main 无冲突 | **有条件放行** |

#### 1. `fix/pr125-autosave-ssn-revision` @ `e9df8e94` —— 不放行（拦截）

- 冲突：`git merge-tree` 与 `main` 在 `sites/myform413/index.html`、`sites/myform413/paywall.js`、`sites/myform413/worker/test/paywall-tests.js` 共 3 处内容冲突。
- **P0（付费墙风险）**：`sites/myform413/index.html:224` 仍为 `data-download-mode="free-launch"`，而 `main` 第 227 行已是 `live-checkout`；冲突若按分支侧解决，会覆盖线上 `live-checkout`，存在绕过付费墙风险。
- **P1（SSN 明文未彻底清净）**：`sites/myform413/paywall.js:141,443,457` 只判断 `test-checkout`；在 `main` 的 `live-checkout` 模式下，含 SSN 的 checkout 快照不会被读取、清洗或恢复。
- **P2**：`sites/myform413/paywall.js:51-53,62-68` 遇损坏 JSON 草稿直接返回，不清理，历史 SSN 片段可能残留；`sites/myform413/privacy/index.html:25` 仍写 session storage，未随实现改为 `localStorage` 同步。
- 测试：分支自身 `node --test test/paywall-tests.js` 32/32 通过，但基线为 `free-launch`/`test-checkout`，未覆盖 `live-checkout`。
- 理由：P0 付费墙风险 + P1 SSN 未清净 + 与 main 冲突，不能合并。

#### 2. `sync/geo-mirror-20261218` @ `e0c99162` —— 不放行（拦截，建议关闭）

- **P0（回退风险）**：内容已被 `main` 吸收（`main` 上 `8a6e1ba`、`893ac0f`），`app/tiktok-shop-referral-fee/page.tsx` 相对 `main` 差异为空；与 `main` 在 `deploy/static/SHA256SUMS`、`deploy/static/site/tiktok-shop-referral-fee/index.html`、`lib/staticFeePort.test.ts` 冲突，冲突若按分支侧解决，会删掉 `lib/staticFeePort.test.ts:16-33` 中 `guides`、`llms-full.txt` 等 7 项断言并回退 v36 GEO 静态导出。
- 测试：分支内 `npx vitest run lib/staticFeePort.test.ts` 12/12 通过，属过期基线，无合并价值。

#### 3. #127 @ `434a429d` —— 有条件放行

- 与 `main` 无冲突；12-18 提出的三个 P1（reserve 丢 ACK 恢复、免费层回滚幂等、stale `in_flight` 对账）已修；`sites/photoanim/privacy/index.html:46` 已补账本表披露，且 `434a429d` 恢复隐私页更新日期与 `main` 对齐。
- **P1（合前条件）**：与 #130、#129 在 `sites/photoanim/worker/schema.sql` 冲突；`sites/photoanim/worker/migrations/0003_credit_ledger_and_rollback_safeguards.sql` 与 #129 的 `0003_funnel_events.sql` 撞号，须定合并顺序并由后合分支重编号。
- **P2**：`sites/photoanim/index.html:196`、`sites/photoanim/pricing/index.html:121` 写 “automatically returned” 偏绝对，`sites/photoanim/worker/src/index.js:776,789,851,880,974` 在部分旧孤儿/异常场景标记 `skipped`。
- **P3**：`sites/photoanim/worker/test/worker-tests.js:4832` 仍用 `X-Free-Token`；`0003` 迁移开发期曾原地改写，若测试库已跑旧版须核对表结构。
- 测试：`node --test test/worker-tests.js test/waffo-tests.js` 55/55 通过；`npx vitest run test/site.test.js` 30/30 通过。

#### 4. #130 @ `9deea696` —— 有条件放行

- 与 `main` 无冲突；退款/失败幂等、Resend 超时与 `ctx.waitUntil` 已修。
- **P1（合前条件）**：与 #127 冲突于 `sites/photoanim/worker/schema.sql`；与 #129 冲突于 `sites/myform413/worker/schema.sql`、`sites/photoanim/worker/schema.sql`、`sites/photoanim/worker/package.json`。
- **P2（已实测复现）**：`sites/photoanim/worker/src/index.js:3318-3344` 的 Dodo 订阅退款 fallback 额外按 `order_id` 查旧记录；同一 `pro_monthly` 订单先后两笔不同 `payment_id`/`webhook-id` 退款时，`processed_refunds` 写入 2 条，但只发出 1 封退款邮件。
- **P2（已实测复现）**：`sites/myform413/worker/schema.sql:37` 的 `UNIQUE(waffo_order_id)` 配合 `sites/myform413/worker/src/index.js:156,214-223`，同一订单第 2 笔部分退款返回 `duplicate: true`，第 2 封退款邮件被压掉（共 1 封）。
- **P2**：`sites/myform413/worker/wrangler.toml` 缺 Resend/发件人配置；`sites/feefact-order-notify/src/notify.js` 为独立模块，未接入任何线上 webhook。
- **P3**：发送失败不重试；缺 `sourceEventId` 时 `notify.js:65,198` 用随机 ID，无法跨重试去重；`0005_order_notifications.sql` 在 `main`（当前到 `0002`）上跳号。
- 测试：photoanim `npm test` 59/59；myform413 `node --test test/worker-tests.js` 24/24；feefact-order-notify `node --test test/notify-tests.js` 3/3，全部通过。

#### 5A. `feat/excessive-shipping-20261219` @ `0c4c4a75`（已合入 main）—— 有条件放行

- 父提交 `abaf7515` + `c5ad7cb6`；`git diff origin/main 0c4c4a75 -- lib/staticFeePort.test.ts` 为空，合并冲突已按 `main` 正确解决（保留 v36 GEO 断言）；与 `main` 无冲突。
- 官方口径合规：`app/tiktok-shop-shipping-fees/page.tsx:124,224` 的 `$4.99`/`$19.99` 标明为官方示例；`:225` 引用三处官方来源；`:239-246` 单框列出官方未明示项；`:250-268` 倒挂示例标 `Illustrative Example`；0 断链，FAQPage JSON-LD 有效。
- 移动端（Puppeteer 无头实测构建产物）：375px `docScrollWidth` 375/375 无整页溢出，FBT 表（`:197`）与倒挂表（`:254`）均显示 `ScrollHint`，**原阶段三 375px P2 已修**；320px 无整页溢出，但 `:160` 价位表与成本堆栈表 2 张既有表无 `ScrollHint`（P3，均有 `overflow-x-auto`）。
- **P1（合前条件）**：与 `feat/bofu-seller-pain-points-20261219` 在 `app/tiktok-shop-shipping-fees/page.tsx`、`lib/shipping.ts`、`lib/shipping.test.ts` 冲突，只能先后合并，后合一条须重新合并并复跑。
- **P3**：缺页面级免责声明单测断言。
- 测试：`npx vitest run` 16 文件 216/216；`npx tsc --noEmit` 通过；`npx next lint` 通过；`npx next build` 通过（13/13 静态页）。

#### 5B. `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6`（已合入 main）—— 有条件放行

- 父提交 `3105ffc9` + `c5ad7cb6`；`git diff origin/main 5a17b9a6 -- lib/staticFeePort.test.ts` 为空，冲突已按 `main` 正确解决；与 `main` 无冲突。
- **P1（合前条件）**：同 5A，与 `feat/excessive-shipping-20261219` 3 文件冲突，不能并行直接合。
- **P3**：Puppeteer 375/320 实测 6 页均无整页横向溢出、0 断链、FAQPage JSON-LD 全部有效；但 4 张窄屏横向溢出表未加 `ScrollHint`（`/how-to-check-tiktok-shop-settlement`、`/tiktok-shop-shipping-fees` 新增表、`/tiktok-shop-affiliate-commission` 新增表、`/tiktok-shop-vs-amazon-fees` 320px），建议两条 feat 合并后统一补。
- 测试：`npx vitest run` 17 文件 223/223；`npx tsc --noEmit`、`npx next lint`、`npx next build` 均通过。

#### 6. #129 `feat/issue-129-async-tracking` @ `0fcc5d3b` —— 有条件放行

- 改 21 文件，全在 `sites/myform413/` 与 `sites/photoanim/`，未动 FeeFact、`paywall.js` 与结账接口；与 `main` 无冲突。
- **结账外上报、失败不阻断付款：通过**。`sites/myform413/funnel.js:142-151` 改为 `document` 捕获阶段监听，覆盖 `live-checkout`/`test-checkout`，不调用 `preventDefault`/`stopPropagation`；客户端异步上报并吞掉异常；服务端 `sites/myform413/worker/src/funnel.js:151-157`、`sites/photoanim/worker/src/funnel.js:151-157` 用 `ctx.waitUntil` 落库并返回 `202`；迁移未跑时只记日志，不阻断付款/下载。
- **P1（合前条件）**：photoanim `0003_funnel_events.sql` 与 #127 撞号；与 #127 冲突于 photoanim `schema.sql`，与 #130 冲突于两站 `schema.sql` 及 photoanim `package.json`，与 #125 冲突于 `sites/myform413/index.html`。
- **P2**：两站 `worker/src/funnel.js:118-157` 的 `/api/event` 缺 Origin 校验与限流；`firstTouchSource` 存 `localStorage`，两站隐私页未披露。
- 测试：myform413 `node --test test/funnel-tests.js` 7/7 通过（`paywall-tests.js` 的失败为 `main` 基线既有问题，非 #129 引入）；photoanim `npm test` 54/54 通过。
- 旧 PR 分支 `devin/1797482483-funnel-events` 仍停在 `0524f0ae`，建议关闭。

#### 支付链路与 `$9.90` 红线核查

- `$9.90`：7 条分支相对 `main` 的 diff 中，仅 #130 新增单测 `sites/feefact-order-notify/test/notify-tests.js:375,394` 含 2 处断言，其余 0 变更；**无任何分支改动线上 `$9.90` 定价**。
- FeeFact 支付：7 条分支均未触碰 FeeFact 支付/结账/webhook 生产代码（#130 的 `sites/feefact-order-notify` 未接线）。
- MyForm413 支付：fix/pr125 存在覆盖 `live-checkout` 付费墙风险（P0），已拦截；#130 未改金额/状态机；#129 未动 `paywall.js` 与结账请求。
- PhotoAnim 支付与扣费：#127 未改 Waffo/Dodo 定价；#130 未改支付 SQL；#129 未碰支付与扣费。
- 费率数字：两条 feat 分支未编造官方费率或硬阈值，示例均标注 Illustrative。

#### 合并顺序建议（供 Remy 终审）

1. fix/pr125 与 sync/geo-mirror 不合并；sync/geo-mirror 建议关闭。
2. 两条 feat 先后合并：先合一条，另一条重新合入最新 main、解 3 文件冲突后复跑 vitest/tsc/lint/build 与 375/320 移动端复核。
3. #127、#129、#130 定一个顺序逐条合并，后合者解 `schema.sql` 冲突并把迁移号顺排（main 当前到 `0002`），合并后做联合回归。

#### 未核实项

1. 线上 Cloudflare D1 / Resend / Waffo / Dodo 真实环境配置（仅审代码与本地测试，未触碰线上）。
2. 两条 feat 互合后的最终 `deploy/static` 导出与移动端截图。
3. #127/#129/#130 统一迁移编号与 `schema.sql` 合一后的联合回归。

### QA-G｜G-1223-7 复审摘要

- 审查人：QA-G · 质量审查员（只审不改；独立副本审查，未动原仓，未推 `main`、未部署）。
- 审查时间：2026-12-23 20:44–20:51（UTC+8，新加坡时间）；写入时间：2026-12-23 22:27（UTC+8）。
- 审查对象：`feat/eu-ddp-customs-20261223` @ `b5310704`（完整 SHA `b53107044c3e72f23461ce97d0ea9592cd97354f`，5 文件 +1,130/-3，基线 `main` `c5ad7cb6` 无冲突）。
- 完整报告：`/workspace/qa-g-audit/g-1223-7-review.md`（Bot 共享工作区）。
- **总体结论：有条件放行**（P0 0 项 · P1 1 项 · P2 2 项 · P3 4 项）。

#### 实测与红线核查
- 口径核对（对照 `/workspace/feeg-20261223-eu-ddp-customs.md`）：€3/item（2026-07-01 至 2028-07-01，≤€150）、€2/item UHF（2026-11-01 起不限货值不可退）、≤€150 合计 €5/行、IOSS €150 门槛与 2028-07-01 计划取消、EU-27 VAT 17%–27%、USPS 德国停运与 16 目的地、SingPost 16/11 成员国名单、Royal Mail 50p/£1.00 均逐项一致；「欧盟统一强制 DDP」等 5 项未明示边界全部在专框与 FAQ 如实标注，无编造。
- 构建与测试：`npm test`（Vitest）16 文件 **220/220** 全过（含 `lib/euDdp.test.ts` 7/7）；`npx tsc --noEmit` 0 错；`npx next lint` 0 警告/0 错；`npx next build` **14/14** 静态页通过。
- JSON-LD / 链接 / 移动端：`/eu-ddp-customs-vat-profit-impact`（6 题）与 `/tiktok-shop-shipping-fees`（7 题）`FAQPage` JSON-LD 均合法且与可见文本 100% 匹配；7 条站内链全 HTTP 200，17 条站外链 14 条 200 + 2 条 EUR-Lex 202 WAF + 1 条 Royal Mail 403 WAF（0 真实 404）；375×812 与 320×568 下三页均 0 整页横向溢出，新页 4 张宽表全部带 `overflow-x-auto` 与可见 `ScrollHint`。
- 红线核查：支付链路、结账、`WaitlistGate`、`sites/` 与 `$9.90` 定价均为 **0 变更**；`origin/main` 仍为 `c5ad7cb6` 未动。

#### 问题清单（按严重程度）
- **P0（0 项）**：无。
- **P1（1 项，合前条件）**：
  1. `app/tiktok-shop-shipping-fees/page.tsx:23-35, 64, 160-166`：`git merge-tree` 实测与 `feat/bofu-seller-pain-points-20261219`（`5a17b9a6`）及 `feat/excessive-shipping-20261219`（`0c4c4a75`）均在该文件产生内容冲突。须按 **`excessive (0c4c4a75)` → `bofu (5a17b9a6)` → `eu-ddp (b5310704)`** 顺序逐支合入 `main`，后合者解冲突并复跑测试与 375/320 移动端抽检。
- **P2（2 项，建议合前或合并时顺手修）**：
  1. `app/eu-ddp-customs-vat-profit-impact/page.tsx:535-538, 548-551`（根因 `lib/euDdp.ts:222-230`）：对比表 B 列净利显示 `€19.79`、C 列（`€62.51`）显示 `€19.78`，但正文写 `matching Scenario B's €19.79 net profit`，表文差 €0.01。
  2. `app/tiktok-shop-shipping-fees/page.tsx:23-35, 135, 97`：本分支仅给 `MoneyTable` 加了 `ScrollHint`，但既有 FBT 428px 宽表（第 135 行）在 375/320 下仍溢出且缺 `ScrollHint`（320px 下第 97 行 258px 表亦缺）；按推荐顺序后合于 `excessive` 并保留其对 FBT 表的 `ScrollHint` 即可消除。
- **P3（4 项）**：
  1. `app/eu-ddp-customs-vat-profit-impact/page.tsx:183` vs `:273-288`：导语写 `These are enacted EU legal rules — not proposals.`，但第 5 行（2028-07-01 IOSS 取消上限）尚待正式通过，建议导语区分前 4 行已生效、第 5 行为计划项。
  2. `lib/euDdp.ts:205-231`：`solveAllInPriceForTargetProfit` 硬编码按 `€5/line` 求解，未校验反推价 `> €150` 时退出固定关税区间。
  3. `lib/euDdp.ts:150-151` & `page.tsx:544-546`：Scenario C 全包免邮标价的 VAT 税基叠加 `actualShippingCostEur`（€8.00），建议明示该保守假设适用场景。
  4. 观察项：合入 `main` 并触发静态导出时，需将 `/eu-ddp-customs-vat-profit-impact/` 同步写入 `deploy/static/site/sitemap.xml` 与 `llms.txt`。

### QA-G｜G-1223-9 核查摘要

- 审查人：QA-G · 质量审查员（只审不改；未动任何业务代码、未推 `main`、未部署、未碰支付/价格/quiz 引擎与 16 季定义）。
- 审查时间：2026-12-23 23:46–23:51（UTC+8，新加坡时间）；写入时间：2026-12-24 01:58（UTC+8）。
- 源码基线：`/workspace` 及 GitHub 连接器中均无 `colorseasonkit` 私有源码/Worker 仓库；行号均基于线上未压缩分发文件 `/assets/analytics.js`、`/assets/app.js` 及页面 HTML 原文，并结合无头 Chrome（CDP）端到端实测。
- 完整报告：`/workspace/qa-g-audit/g-1223-9-review.md`（Bot 共享工作区）。
- **结论汇总**：P0 0 项 · P1 3 项 · P2 3 项 · P3 2 项。

#### 一、`quiz_start=0` 根因核查
- **前端触发与网络上报正常（证伪前端报错/失效）**：2026-12-23 23:49 SGT 无头 Chrome 访问 `https://colorseasonkit.com/?utm_source=qa_audit_g1223_9`，0 JS 异常；`DOMContentLoaded` 发 `page_view` 返回 **HTTP 204**（`cf-ray: a6e8841da8d4184b-IAD`）；点击第 1 题选项 0（`#quiz-app .option`）立即切到第 2 题并发出 `quiz_start`（`POST /api/event`，`cf-ray: a6e884325acaa504-IAD`）与 `quiz_step`（`step:1`，`cf-ray: a6e884325acda504-IAD`），均返回 **HTTP 204**。
- **P1-1（`paywall_view` 绕过 quiz 直接触发）**：`/pricing/` 内联 `<script>` 在 `DOMContentLoaded` 无条件上报 `CSK_TRACK('paywall_view',{place:'pricing'})`（对比结果页 `/assets/app.js:108` 的 `place:'result'`）。全站 header/footer/首页正文有 3 处直达 `/pricing/`，直接访问或爬虫访问即可打出 `paywall_view=5` 而完全不经过 quiz。建议按 `place` 拆分或将定价页浏览改名 `pricing_view`。
- **P1-2（Hero CTA 无埋点 + `#quiz-app` 沉底）**：首页 Hero 主按钮 `href="#quiz"` 为纯锚点滚动、无点击事件；`/assets/app.js:64-65` 仅在点击第 1 题 `.option` 才发 `quiz_start`。实测 `#quiz-app` 顶部在桌面 `1440×900` 位于 `y=1181px`（首屏以下 281px），移动端 `375×812` 位于 `y=1470px`（约 1.81 屏以下）。
- **P1-3（Worker/D1 10 秒闭环）**：因无 Worker 源码，请持有 D1 权限者在 `funnel_events` 执行 `SELECT event, source, path, ts FROM funnel_events WHERE source = 'qa_audit_g1223_9' ORDER BY ts DESC;`——若能查到 `quiz_start`，即 100% 坐实纯漏斗/流量问题；若仅见 `page_view` 缺 `quiz_start`，则为 Worker 侧白名单或字段校验静默丢弃。
- **P2-2 / P2-3 / P3-2**：`/assets/analytics.js:39-40` 无 `navigator.webdriver`/爬虫过滤放大 `page_view=63`；`/assets/app.js:36-40` 存在 `csk_quiz_progress`（`step>0`）时直接设 `started=true`，跨日续答不重报 `quiz_start`；`/assets/analytics.js:1-3` 头部事件注释漏列 `quiz_step` 与 `sample_click`。

#### 二、`www` 301 与 `<link rel="canonical">` 核查
- **主路径通过**：`https://www.colorseasonkit.com/` 与 `https://www.colorseasonkit.com/seasons/deep-summer/`（含 query 参数 `?utm_source=test&ref=qa`）均单跳 **HTTP/2 301** 至对应 apex URL，路径与参数完整保留。全站 `sitemap.xml` 38 页 + `/sample/` + `/pricing/success/`（**40/40 页**，含首页与全部 16 季页）均 **HTTP 200**，每页唯一 self-canonical（`https://colorseasonkit.com/.../`）与 `og:url` 100% 一致；`/sample/` 与 `/pricing/success/` 均正确配置 `noindex, follow`。
- **P2-1（多跳重定向链）**：`http://www.colorseasonkit.com/` 为 2 跳（`301 → https://www → 301 → https://apex`）；无尾斜杠 `http://www.colorseasonkit.com/seasons/deep-summer` 为 3 跳（`301 → 301 → 308`），建议用 Cloudflare Redirect Rule 单跳直达。
- **P3-1（缺 HSTS）**：`https://colorseasonkit.com/` 响应头无 `Strict-Transport-Security`。

### QA-G｜G-1223-8 & G-1223-11 真站只读抽查复审

- 审查人：QA-G · 质量审查员（只查不改站、不跑大批量抓取；仅对首页、5 季页与 `/pricing/` 共 7 个 URL 轻量只读核验，未推 `main`、未部署）。
- 审查时间：2026-12-24 11:43–11:44（UTC+8，新加坡时间）。

#### 1. G-1223-8（五页 CTR 标题+Meta 改版，生产 `83dcc183`）— **放行**（P0=0 / P1=0 / P2=0 / P3=0）
- 五页线上全部 HTTP 200，`<title>`、`<meta name="description">`、`og:title`、`og:description` 与 `/workspace/pg-20261223-colorseasonkit-ctr.md` 100% 逐字一致，且全部满足标题 ≤60、meta ≤155 与唯一 self-canonical：
  - `deep-summer`：title 56 字符、meta 146 字符（`https://colorseasonkit.com/seasons/deep-summer/`）
  - `light-autumn`：title 52 字符、meta 146 字符（`https://colorseasonkit.com/seasons/light-autumn/`）
  - `clear-winter`：title 57 字符、meta 149 字符（`https://colorseasonkit.com/seasons/clear-winter/`）
  - `deep-autumn`：title 57 字符、meta 144 字符（`https://colorseasonkit.com/seasons/deep-autumn/`）
  - `deep-winter`：title 59 字符、meta 145 字符（`https://colorseasonkit.com/seasons/deep-winter/`）
- 未编造评价或准确率；`/pricing/` HTTP 200 且 `$9.90`（含 Product Schema `"price":"9.90"`）在位。

#### 2. G-1223-11（首页 quiz 入口转化改法，生产 `6e2356ef`）— **有条件放行**（P0=0 / P1=0 / P2=2 / P3=1）
- **通过项**：
  - 首页 `#quiz` / `#quiz-app` 已紧邻 `.hero` 上移（HTML 位置 `hero=8199` → `id="quiz"=9456` → `id="quiz-app"=9655`）。
  - Hero 主按钮已设 `id="hero-cta"`（`<a class="btn" id="hero-cta" href="#quiz">Start the free quiz</a>`），`/assets/analytics.js:41-45` 已绑定 `quiz_start`（`{ place: 'hero_cta' }`），`/assets/analytics.js:20` 新增 `delete clean.source` 防止归因 `source` 被覆盖；`/pricing/` 内联脚本改用 `paywall_source:'pricing_page'`；`$9.90`、支付链路、quiz 引擎与 16 季定义未动。
- **P2（2 项，建议下次前端迭代顺手修）**：
  1. `/assets/analytics.js:42-45`：`#hero-cta` 点击监听未设已发标志，重复点击 `#hero-cta` 会多次上报 `quiz_start`。
  2. `/assets/app.js:65-67` 与 `/assets/analytics.js:42-45`：`app.js` 内 `started` 为闭包局部变量，`analytics.js` 读不到；若用户直接滚到第 1 题答题（已报 `first_answer`）后再点 `#hero-cta`，仍会二次上报 `quiz_start`。
- **P3（1 项）**：`/assets/app.js:21-23` 注释仍写 `quiz_start fires on the first answer`，未同步 `hero_cta` 触发路径。

### QA-G｜G-1225-1 复审全文（`fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`）

- 审查人：QA-G · 质量审查员（只审不改；独立只读副本审查，未推 `main`、未部署、未触碰支付与 `$9.90`）。
- 审查时间：2026-12-25 09:40（UTC+8，新加坡时间）。
- 审查对象：`fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`（完整 SHA `98cdb8be45f8217ffd327f3769fc9191ca9796bd`，父提交 `main` `c5ad7cb6`，6 文件 `+988/-64`，全部位于 `sites/myform413/`）。
- 完整报告：`/workspace/qa-g-audit/g-1225-1-review.md`（Bot 共享工作区）。按台账规则 5，安全相关问题在此只写严重程度、结论、分支与位置，详细复现留在该报告。
- **总结论：放行**（P0=0 · P1=0 · P2=0 · P3=3）。

#### 1. 原 G-1223-4 PR #125 四项核查（全部闭环）
1. **P0（`live-checkout` 保留与无冲突）— 已闭环**：`sites/myform413/index.html:229` 保留 `data-download-mode="live-checkout"`，全文无 `free-launch`；`git merge-tree` 对 `main`（`c5ad7cb6`）、`feat/issue-129-async-tracking`（`0fcc5d3b`）与 `#130`（`9deea696`）均返回 0 冲突。
2. **P1（`live-checkout` 下 SSN 快照清理）— 已闭环**：`sites/myform413/paywall.js:42-44` 新增 `isCheckoutMode()` 同时覆盖 `live-checkout` 与 `test-checkout`；`:50-53` 写入草稿前删除 `personal.ssn`；`:156-168` 加载时清洗 `CHECKOUT_DRAFT_KEY`；`:480-481` 两种模式均初始化付费墙。
3. **P2-1（损坏 JSON 草稿清理）— 已闭环**：`sites/myform413/paywall.js:76-78`、`140-142`、`160-164` 在 `JSON.parse` 抛错时立即 `removeItem` 清理草稿/快照。
4. **P2-2（隐私页同步）— 已闭环**：`sites/myform413/privacy/index.html:25` 已同步为 `local storage`，并写明草稿不含 SSN。

#### 2. 实跑测试与红线核查
- 实跑测试：`npm --prefix sites/myform413/worker test` **50/50**、`npx vitest run sites/myform413` **13/13**（2 文件）、`npx vitest run` **213/213**（15 文件）全部通过。
- 红线核查：6 个变更文件全部在 `sites/myform413/`，未触碰支付后端、Waffo、FeeFact、`pricing.js`、`$9.90` 及 `main`（`c5ad7cb6`）。

#### 3. 新发现 P3（3 项，不阻断放行）
- **P3-1**（`sites/myform413/paywall.js:76-81`）：合法但非对象的 JSON（如纯字符串）不会触发 `JSON.parse` 异常，因此不会被清理。
- **P3-2**（`sites/myform413/privacy/index.html:25`）：未明写 `sessionStorage[mf413.checkoutDraft]` 会存不含 SSN 的答案快照（`paywall.js:297-300`）；注：Pro-G 台账写该行已标注结账快照略有偏差，该句 session storage 仅指邮箱、恢复码、结账链接与过期时间。
- **P3-3**（`sites/myform413/paywall.js:440`）：沿用 `main` 旧提示文案 `"kept in this tab"`，现草稿已改存 `localStorage`。

### QA-G｜G-1226-5 四站全量回归与安全复审（脱敏摘要）

- 审查人：QA-G · 质量审查员（全程只读，0 改站、0 改代码、0 推 `main`、0 部署、0 触碰支付与 `$9.90`）。
- 审查时间：2026-12-26 09:34–09:40（UTC+8，新加坡时间）。
- 覆盖范围：四站共抓取 193 个 URL，覆盖 **131 个唯一 HTTP 200 页面**、27 项站内静态资源与 `og:image`、43 条唯一外链、14 个第一方 JS 文件。
- 完整报告与复现命令：`/workspace/qa-g-audit/g-1226-5-review.md`（Bot 共享工作区）。按台账规则 5，安全相关问题在此仅记录严重程度、结论、站点与位置，不写入敏感细节或利用步骤。
- **总体统计（独立去重）**：**P0=0 · P1=2 · P2=4 · P3=6**。

#### 1. 分站结论总表

| 站点 | 唯一 200 页面 | Sitemap URL | P0 | P1 | P2 | P3 | 结论 |
|---|---:|---:|---:|---:|---:|---:|---|
| `feefact.com` | 58 | 58 | 0 | 0 | 1 | 1 | **放行**（建议补齐 CSP） |
| `photoanim.net` | 16 | 16 | 0 | 0 | 0 | 2 | **放行**（四站安全基线最佳） |
| `myform413.com` | 17 | 17 | 0 | 2 | 2 | 2 | **有条件放行 / 建议限期整改** |
| `colorseasonkit.com` | 40 | 39 | 0 | 0 | 1 | 3 | **放行**（建议补齐安全头与隐私披露） |

#### 2. 分级问题清单（脱敏）
- **P0（0 项）**：无。四站核心功能、定价口径（`$9.90` / `$4.99` / `$9.99` / `$19` / `$29`）、法律四页、TLSv1.3（剩余 32–66 天）、sitemap、站内链接/资源/`og:image`、JSON-LD 语法（0 错）、敏感路径检查（`/.env`、`/.git/*` 全 404）、第一方 JS 密钥排查与混合内容检查全部通过。
- **P1（2 项，均位于 `myform413.com`）**：
  1. **`[P1-1]`** `https://myform413.com/paywall.js:37-39`（关联 `app.js:111` 与 `/privacy/`）：线上真站尚未部署已放行的 `G-1225-1`（`98cdb8be`），`live-checkout` 草稿快照仍含高敏表单字段且隐私页未同步披露。
  2. **`[P1-2]`** `https://myform413.com/` 及法律四页响应头：缺失 HSTS / CSP / X-Frame-Options / Permissions-Policy，且 HTML 返回通配 `Access-Control-Allow-Origin: *`。
- **P2（4 项）**：
  1. **`[P2-1]`** `https://colorseasonkit.com/`、`/pricing/` 及法律四页响应头：缺失 HSTS / CSP / X-Frame-Options / Permissions-Policy，且 HTML 返回通配 `Access-Control-Allow-Origin: *`。
  2. **`[P2-2]`** `https://www.myform413.com/`：直接返回 HTTP 200 未 301 跳转至 apex，易割裂浏览器本地存储并分散 SEO 权重。
  3. **`[P2-3]`** `https://feefact.com/` 响应头：缺失 `Content-Security-Policy`（其余 5 项安全头齐全）。
  4. **`[P2-4]`** `myform413.com` 16/17 页缺失 Open Graph 元标签（仅首页完整）。
- **P3（6 项）**：
  1. **`[P3-1]`** `myform413.com` 法律四页（`/privacy/`、`/terms/`、`/refund/`、`/contact/`）均缺生效/最后更新日期。
  2. **`[P3-2]`** `colorseasonkit.com/privacy/` 未补充说明 `checkout.js:47-49` 写入的 `sessionStorage` 结账凭据缓存。
  3. **`[P3-3]`** `photoanim.net` 5 个法律页缺失 OG 标签。
  4. **`[P3-4]`** 3 个内容/索引页缺失 JSON-LD（`myform413.com/how-lenders-read-personal-financial-statement/`、`colorseasonkit.com/seasons/`、`/sample/`）。
  5. **`[P3-5]`** `http://www.photoanim.net` 与 `http://www.colorseasonkit.com` 为两跳 301 重定向链。
  6. **`[P3-6]`** `feefact.com` 外链 `support.poshmark.com` 目标站中间证书链缺失（另 3 条 Depop/Whatnot/Etsy 403 为反爬拦截，非真实死链）。

### QA-G｜G-1226-1 复审（确认结案）

- 审查人：QA-G · 质量审查员（只读确认结案，未重做 12 件干跑，未改分支、未推 `main`、未部署）。
- 审查时间：2026-12-27 11:57（UTC+8，新加坡时间）。
- 审查对象：`docs/g-1226-1-merge-readiness-dryrun` @ `28941cd`（完整 SHA `28941cdb24ef901ab9d34710af620a69c93012ee`，父提交 `c5ad7cb6`，仅新增 `docs/merge-readiness-dryrun-2026-12-26.md` 538 行，与 `/workspace/anita-g-20261226-merge-readiness-dryrun.md` 逐字节一致）。
- 完整报告：`/workspace/qa-g-audit/g-1226-1-review.md`。
- **结论：放行（确认结案）**（P0=0 · P1=0 · P2=0 · P3=2）。
- 核对要点：12 件与三条轨道完整；迁移重编号方案（`0003_funnel_events.sql`→`0004` + `funnel-tests.js:10/:94`）准确且与当前 `main`（`c1230be`）一致；回滚与验收清单齐全；公开镜像无密钥/令牌/个人数据；0 代码/支付/`$9.90` 改动。已核实 `origin/main` = `7497786e`（2026-12-26 已按 `excessive→bofu→eu-ddp→#127→#129→#130` 实际合入），`#125` 现为 `90fb82ca` 且树等于返工树 `9d8d2136`、保留 `live-checkout`；该文档分支作历史归档结案。
- P3（2 项，历史注记不要求返工）：**P3-1**（报告 `:457-466`）轨道 2 回滚未写明先撤销合并间独立修复提交；**P3-2**（报告 `:513`）「或至少 `live-checkout`」表述宽于「结果树等于返工树」（实际落地已满足树相等）。

### QA-G｜G-1226-3 复审全文（`feat/g1226-3-myform413-wave0a` @ `5436d82e`）

- 审查人：QA-G · 质量审查员（只审不改；独立只读副本复审与测试复跑，未推 `main`、未部署、未触碰 `$29`/`$19`/`$9.90` 与支付后端）。
- 审查时间：2026-12-27 12:00（UTC+8，新加坡时间）。
- 审查对象：`feat/g1226-3-myform413-wave0a` @ `5436d82e`（完整 SHA `5436d82e864957aa6f3ab3de9e5b67d60bb5386f`，基线 `c5ad7cb6`，20 文件 `+498/-111`，全在 `sites/myform413/`）。
- 完整报告：`/workspace/qa-g-audit/g-1226-3-review.md`。
- **结论：有条件放行**（P0=0 · P1=2 · P2=3 · P3=2）。
- 实跑测试与红线：`npm --prefix sites/myform413/worker test` **25/25**、`npx vitest run sites/myform413` **19/19**（3 files）、`npx vitest run` **219/219**（16 files）全过；20/20 改动文件均在 `sites/myform413/`，`$29`/`$19`/`$9.90`、`live-checkout`、支付后端、其余三站与 `main` 均 0 改动。
- 七项要点核查：CSP 无 `unsafe-inline`（17 HTML/3 CSS/JS 0 违规）、`checkoutUrl` 白名单、关 Pages Analytics、前端付费墙选项 A 通过；其余见下方分级问题。
- **P1（2 项，合入 `main` 前必改）**：
  1. **`[P1-1]`** `sites/myform413/index.html:386-391`：与当前 `origin/main`（`7497786e`，已含 `#129` `/funnel.js`）存在 `merge-tree` 冲突（`:389-396`），合前须 rebase，同时保留 `/funnel.js` 与 `/stickybar.js` 并删旧内联脚本（已核实 `/funnel.js` 同源 `/api/event` 与 CSP 兼容）。
  2. **`[P1-2]`** `sites/myform413/_redirects:1-2`、`WAVE-0A-OPS.md:29-39`、`wave0a.test.js:72-76`：Cloudflare Pages `_redirects` 不支持全域名规则（`https://www.myform413.com/*`），上线后将被忽略；须移除无效规则，并将 Cloudflare Zone Redirect Rule / Bulk Redirects 升级为上线必选步骤。
- **P2（3 项，建议合前同步补齐）**：
  1. **`[P2-1]`** `sites/myform413/_headers:1-10`：缺少 `! Access-Control-Allow-Origin`（Pages detach 语法），无法清除线上 HTML 默认返回的通配 CORS。
  2. **`[P2-2]`** `sites/myform413/paywall.js:284-298`、`index.html:101-103`：一键清除无二次确认即删除 `localStorage` 中所有 `mf413.applicantOrders.*`（含已付费订单令牌），且未清空 `#paywall` 内 `.pw-email`/`.pw-recovery` 输入框 DOM 值。
  3. **`[P2-3]`** `sites/myform413/paywall.js:48-53`：基于 `c5ad7cb6`，尚不含 `G-1225-1`（`98cdb8be`）的 `personal.ssn` 清洗逻辑，后续与 PR `#125` 合并时须明确串行顺序并保留 SSN 清洗。
- **P3（2 项，不阻断）**：`paywall.js:28-35` `isAllowedCheckoutUrl()` 未校验 `parsed.port === ''`；`WAVE-0A-OPS.md:69-80` 建议注明 `_headers` 不作用于 Worker `/api/*`。


### QA-G｜G-1226-2 复审摘要
- 审查对象：`feat/bofu-longtail-batch-20261226` @ `55b4d1422b9f22e4b380a69852d0a7b7b5de9cbc`（基线 `origin/main` `7497786e`，10 文件 `+1977/-1`）。
- 结论：**有条件放行**（P0=0 · P1=0 · P2=4 · P3=3），只审不改，未推 `main`、未部署。
- 实测与红线：`merge-tree` 对比 `origin/main` 与 `G-1227-2`（`d1c5e45f`）均 0 冲突；与线上 59 页及 `main` 14 路由 0 slug 重复；13 条 TikTok Shop US 官方链接 13/13 HTTP 200，核心数字与算术 100% 匹配，未固定参数均显式标注；9 张宽表均有 `ScrollHint` + `overflow-x-auto`；`tsc --noEmit` 0 错、`next lint` 0/0、`next build` 22/22、feefact 单测 179/179（含 `lib/bofuLongtail.test.ts` 9/9）全过（全仓 239/243 仅 `sites/photoanim` 固有 4 失败）；支付、`$9.90`、`sites/` 0 触碰。
- P2（建议合前或真站移植时补齐）：① 4 篇新页补 `FAQPage`/`Article` JSON-LD；② 统一 `lib/bofuLongtail.ts` 与新页 `<Link href>` 尾斜杠与 `canonical`/`app/sitemap.ts` 一致；③ `app/sitemap.ts` 仅含 18 路由，真站部署须增量追加不可覆盖线上 59 URL `sitemap.xml`；④ Page 4（`app/tiktok-shop-co-funded-shipping-discount-fees/page.tsx:152-153, 223-233`）引用 `$5.09` 示例漏列 `liveFlatShipping` 来源。
- P3：Reserve 页与线上 `/tiktok-shop-payout-schedule/` 中度重叠建议互链；26Q4 拍卖促销 2026-12-31 23:59 PT 到期；4 篇新页未配 `openGraph` 且 sitemap `lastmod` 统一硬编码 `2026-12-26`。
- 完整报告：`/workspace/qa-g-audit/g-1226-2-review.md`。

### QA-G｜G-1226-4 复审摘要
- 审查对象：Fee-G `G-1226-4`（台账 `1155fa0` / `0f910fe`；正本 `/workspace/feeg-20261226-2027-fees-audit.md` 与原始留档 `/workspace/feeg-20261226-2027-fees-raw/`）。
- 结论：**有条件放行**（P0=0 · P1=0 · P2=2 · P3=3），只审不改，未推 `main`、未部署。
- 实测与红线：49 条官方链接实时 `curl` 100% 复现（HTTP 200×45、403×3 反爬验证页、000×1 Poshmark 证书链问题，0 真 404）；TikTok Shop US 2.9% / Q4 LIVE 拍卖 / 跨境保证金 / EU 新卖家、Amazon 2027 16 项关键数字、Whatnot / Depop / Mercari / Poshmark 全部准确，「官方未明示」标注完整、零编造；`feefact.com` 全站 62/62 HTTP 200，已列 15 个 URL（P0×9、P1×4、P2×2）全命中对应待改缺口；未改站、未碰支付与 `$9.90`。
- P2（2027-01-01 改站派单时补入）：① `audit.md:134-152` 漏列线上 `https://feefact.com/guides/`（含 EU 2%/90 天旧口径，补为第 16 条 P1）；② `audit.md:147`（#12 `https://feefact.com/tiktok-shop-cross-border-seller-fees/`）漏标同页正文与 FAQ 2 处 EU 2%/90 天旧口径。
- P3：`audit.md:24` 去重拆解算式矛盾且漏计 #14/#15；`audit.md:106` Etsy `3% + $0.25` 宜收紧为沿用历史核验；`/tiktok-shop-fees/` 含 1 处 LIVE 拍卖减免泛指文案。
- 完整报告：`/workspace/qa-g-audit/g-1226-4-review.md`。

### QA-G｜G-1227-1 复审摘要
- 审查对象：`feat/photoanim-pa-seo-p0-20261227` @ `47432c9a59b4935965d850d918cf70138eb94f8b`（基线 `origin/main` `7497786e`，23 文件 `+2186/-165`，全部在 `sites/photoanim/`）。
- 结论：**有条件放行**（P0=0 · P1=0 · P2=1 · P3=3），只审不改，未推 `main`、未部署。
- 实测与红线：`merge-tree` 0 冲突；`worker/`、`app.js`、`tools.js`、`funnel.js` 0 改动；`feefact.com` 16→0；16 规范页入链均 15/15（`/prompt-templates/` 30、`/lighting-vocabulary-image-prompts/` 15），0 死链，375/320px 0 页面级横向溢出；JSON-LD 全合法，`/pricing/` JSON-LD 与主体和 `main` 逐字一致，价格/支付/免费额度/验证口径 0 改动；`llms.txt` 与 `llms-full.txt` 均 16/16 且 URL 全 200；未新增 `/guides/`、未补图；`site.test.js` + `seo-p0.test.js` 52/52、worker 73/73、根 `npm test` 239/243（4 条为 `main` 既有 `app.test.js` 失败）。
- P2-1（部署前置条件）：`sites/photoanim/index.html`、`pricing/index.html`、`privacy/index.html`、`terms/index.html` 正文仍为 `main` 版本、落后线上（差 63/48/3/2 行，首页缺 Turnstile 挂载点，分支 4 处引用线上 404 的 `/assets/funnel.js`）。部署前须以线上生产静态源为底移植本分支改动，禁止整目录覆盖；部署后由 QA-G 复核这 4 页。
- P3：清单改造前入链数 9 项与线上实测不符（改造后数字全复现）；清单本地 SHA `ab78b9aa` 远端不存在（tree 与 `47432c9a` 一致）；仓内原 `llms-full.txt` 实测 9/16 而非 14/16。
- 完整报告：`/workspace/qa-g-audit/g-1227-1-review.md`。

### QA-G｜G-1227-2 复审摘要
- 审查对象：`feat/g1227-2-feefact-seo-batch-a` @ `d1c5e45f1906b26455192f5f62dc02c422c5b62f`（基线 `origin/main` `7497786e`，15 文件 `+195/-32`）。
- 结论：**放行**（P0=0 · P1=0 · P2=1 · P3=4），只审不改，未推 `main`、未部署。
- 实测与红线：`merge-tree` 0 冲突，`SHA256SUMS` 5/5 通过；EU DDP（SEO-07）入链补齐、首页隐藏 FAQ 从 JSON-LD 移除（10 条可见 1:1 匹配）、3 篇资源页仅修壳层 0 扩写正文/0 改费率、`llms.txt` bookkeeping 去重完成；`sites/`、支付、`$9.90` 与费率数字 0 触碰；`vitest run lib app/components` 177/177（`seoBatchA.test.ts` 7/7）、`tsc --noEmit` 0 错、`next lint` 0/0、`next build` 17/17 静态页全过（全量 237/241 仅 `sites/photoanim` 固有 4 失败）。
- P2-1（非阻塞部署提醒）：镜像 `deploy/static/site/sitemap.xml` 与 `llms.txt` 较线上滞后 21 页（`origin/main` 既有差异），部署须按 diff 合并，切勿整文件覆盖。
- 完整报告：`/workspace/qa-g-audit/g-1227-2-review.md`。

### QA-G｜G-1226-2 P2 补齐抽查 + G-1227-1 线上部署后复核（2026-12-27 15:04 SGT）
- **G-1226-2（P2 补齐抽查）**：**不通过**（P0=0 · P1=0 · P2=3 · P3=1，建议 feefact 暂不部署）。
  - 审查对象：`origin/main` `e909e72619f11cf57a8ea7c30d8005d67d3de6a7`（`e909e72` 为 6 文件 `+19/-12`）。
  - **P2-1（已补齐）**：4 篇 BOFU 页构建 HTML 均含 `Article` + `FAQPage` JSON-LD，`json.loads` 0 错，`headline`/`url` 与 `<title>`/`canonical` 一致，FAQ 4/4 与可见 `dt`/`dd` 逐字一致。
  - **P2-3（未通过，补错页）**：Page 4（`app/tiktok-shop-co-funded-shipping-discount-fees/page.tsx:152-154`、`:226`）全文仍 0 处 `liveFlatShipping`；`e909e72` 将脚注误加在已有 `liveFlatShipping` 引用的 `app/tiktok-shop-live-auction-fees/page.tsx:289-291`。
  - **P2-2（未通过，构建未生效）**：源码虽补尾斜杠，但仓库无 `next.config.*`、Next 14.2.35 默认 `trailingSlash: false`，`next/link` 渲染剥离尾斜杠，`.next/server/app/index.html` 与 4 篇新页构建 HTML 站内链接仍无尾斜杠（对照 `shipping-fees:343-345` 使用原生 `<a href=".../">` 才保留）。
  - **P2-4（无落地产物）**：`e909e72` 未改任何 sitemap，`app/sitemap.ts` 18 条、`deploy/static/site/sitemap.xml` 38 条，无 63 条产物；真站部署须以线上 59 条为底增量 +4=63 并于部署后复核。
  - **P3-1**：4 页 JSON-LD 直接 `JSON.stringify`，未将 `<` 转义为 `\u003c`（LIVE 拍卖页含 2 处 `<5 lb`，当前解析正常）。
  - **测试与红线**：`tsc --noEmit` 0 错、`next lint` 0/0、feefact 单测 186/186、photoanim 52/52、`next build` 22/22 全过；feefact 支付与 `$9.90` 零触碰。
- **G-1227-1（`photoanim.net` 线上部署后复核）**：**通过**（P0=0 · P1=0 · P2=0 · P3=0）。
  - 实测（2026-12-27 15:02 SGT）：sitemap 16/16 HTTP 200，`llms.txt` 与 `llms-full.txt` 均 16/16、0 处 `/guides/`，`/guides/` 非页面，`/api/health` HTTP 200 `mode: live`；16 页 `feefact.com` 0、`funnel.js` 0、JSON-LD 0 错。
  - 4 页核验：首页 `turnstile-sitekey` meta 与 `#turnstile-widget`、邮箱验证文案在位，已加 `Organization`+`WebSite`；`/pricing/` JSON-LD（`FAQPage`+`WebApplication`）与部署前逐字一致、无 `BreadcrumbList`，`$4.99`/`$9.99` 在位、`$9.90` 为 0；`/privacy/` 无旧漏斗披露；`/terms/` 保留邮箱验证每日 5 次免费额度条款；4 页正文（除 JSON-LD/导航/页脚）与部署前线上一致。
- 完整报告：`/workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md`。QA-G 只审不改，未推 `main`、未部署。

### G-1226-2 P2 补修复核（main 2e7012e2，2026-12-27 15:11 SGT）
- 结论：**通过**（P0=0 / P1=0 / P2=0 / P3=2），可放行部署 `feefact.com`（部署后需复核线上 4 页与 63 条 sitemap）。
- 基线：`origin/main` = `2e7012e260b6b56337ba873efd638c58e2233750`（`ls-remote` 一致，父提交 `e909e72619f11cf57a8ea7c30d8005d67d3de6a7`，4 files `+37/−7`）。
- P2-3（`liveFlatShipping`）：**通过**。Page 4 `app/tiktok-shop-co-funded-shipping-discount-fees/page.tsx:153-154` `$5.09` 示例后已补 `<SourceLink id="liveFlatShipping" ... />`，`:226` Sources 已列入 `"liveFlatShipping"`，构建 HTML 句内与 Sources 第 4 条均可见且官方链接 HTTP 200；`app/tiktok-shop-live-auction-fees/page.tsx` 误加脚注已删除，原有 `:118/:189/:258` 与 Sources `:310` 保留，构建产物误加脚注为 0 处。
- P2-2（`trailingSlash`）：**通过**。新增 `next.config.mjs:5` `trailingSlash: true`；`next build` 22/22 静态页，`.next/server/app/index.html` 与 4 篇 BOFU 构建 HTML 站内链接与 canonical 全部带尾斜杠；4 页各有 1 段 `Article+FAQPage` JSON-LD，解析 0 错，headline/url 与 title/canonical 一致，每页 4 条 FAQ 与可见正文逐字一致；本地 `next start` 抽查首页/4 新页/shipping 页/`/sitemap.xml` 均 200，无尾斜杠新页 308 跳转带尾斜杠。
- P2-4（sitemap 增量产物）：**通过**。仓内 `deploy/static/site/sitemap.xml` 共 **63** 条、0 重复、XML 合法、全部带尾斜杠；线上 59 条全部保留且顺序与 `lastmod`/`changefreq`/`priority`（含 `/guides/` `2026-12-25`）与线上完全一致，新增恰好 4 个 BOFU URL（`:62-65`）且与各页 canonical 一致。
- 测试与红线：`tsc --noEmit` 0 错、`next lint` 0 警 0 错、feefact 单测 186/186（含 `bofuLongtail` 9/9、`seoBatchA` 7/7）、`next build` 22/22；仅改动上述 4 文件，支付路径与 `$9.90` 零触碰。
- P3（既有，不阻塞）：(1) `live-auction` 构建产物 JSON-LD 仍有 2 处未转义 `<5 lb`（JSON 可正常解析）；(2) `app/tiktok-shop-shipping-fees/page.tsx:189/:292` 原生 `<a>` 无尾斜杠为既有问题（线上及 `deploy/static/site/tiktok-shop-shipping-fees/index.html` 均带尾斜杠），部署勿用 Next 构建的 shipping HTML 覆盖线上。
- 部署提醒：(1) 通报所称「真站移植静态页同步同改」不在本提交内，无法在仓库核对；(2) 真站 sitemap 须用仓内 63 条 `deploy/static/site/sitemap.xml`，勿用 Next 生成的 18 条 `/sitemap.xml` 覆盖；(3) 线上当前尚未部署（sitemap 仍 59 条，4 新 URL 404），部署后需线上复核。
- 报告路径：`/workspace/qa-g-audit/g-1226-2-p2-recheck-2e7012e.md`。

### QA-G｜G-1228-3 feefact 线上 64 页部署后全量回归（只读，2026-12-28 09:45 SGT）

- 结论：**有条件通过**（P0=0 / P1=0 / P2=2 / P3=6），报告正本 `/workspace/qa-g-audit/g-1228-3-feefact-64p-regression.md`（抓取时间 2026-12-28 09:30–09:45 SGT）。
- Sitemap 64/64：**通过**。`https://feefact.com/sitemap.xml` HTTP 200，XML 合法，64 条 0 重复，全部带尾斜杠；`robots.txt` 声明 sitemap；64/64 直接 HTTP 200、title 非空唯一、canonical 64/64 与 sitemap 一致、0 noindex、每页恰好 1 个 H1、JSON-LD 0 解析错误。
- 新页 `/tiktok-shop-free-sample-cost/` 与 `reserve-policy` 断链：**通过**。新页 HTTP 200，已入 sitemap（第 64 条）与 `llms.txt`/`llms-full.txt`，`Article+FAQPage` 解析 0 错，5 条 FAQ 与正文逐字一致，15 个站内链接全 200 且带尾斜杠；`reserve-policy` 页 17 个站内链接全 200 且带尾斜杠；全站 64 页去重 67 个站内链接 0 个 404（64 个直接 200，3 个缺尾斜杠经 307 到 200）。
- Batch A 7 页 + BOFU 4 页：canonical、JSON-LD 解析、尾斜杠通过（除 shipping 页 1 条缺尾斜杠与首页 FAQ P2-1）；`co-funded` 页 `$5.09` 示例与 Sources 均有 `liveFlatShipping` 官方链接（200）。
- `/pricing/` `$9.90` 与法律四页：**定价与法律页通过，3 页页脚缺入口（P2-2）**。`/pricing/` HTTP 200，`$9.90` 出现 7 次，JSON-LD Offer `"price": "9.90"` USD，无价格漂移；`/privacy/`、`/terms/`、`/refund-policy/`、`/contact/` 均 200 且在 61/64 页页脚可见。
- P2-1：首页 `https://feefact.com/` `FAQPage` JSON-LD（`:156` 起）有 3 条答案与可见 `<details class="faq">`（`:478`）措辞不一致（其中 referral fee on shipping 多出一句可见正文没有的句子）。
- P2-2：3 页页脚无任何链接，缺法律四页入口：`/merchant-of-record-digital-products-comparison/`、`/best-payout-account-cross-border-tiktok-sellers/`、`/tiktok-shop-seller-tools-stack/`。
- P3（6 项，不阻塞）：(1) 3 条站内链接缺尾斜杠（shipping `:130`、affiliate-commission `:150`、vs-amazon `:213`）；(2) `live-auction` JSON-LD `:63` 仍有 2 处未转义 `<5 lb`；(3) 无尾斜杠路径返回 307 临时跳转（建议 301/308）；(4) referral-fee 与 UK 计算器各 1 条 FAQ 答案措辞差异；(5) `free-sample` 页无官方 Sources 小节且 `:135` 有 `a order` 笔误；(6) 17 页移动端宽表格横向溢出（375px 11 页、320px 6 页，重点页无溢出）。
- 红线：全程只读，未改站、未改代码、未部署、未触碰支付与 `$9.90`。

### QA-G｜G-1228-1 复审结论（feat/g1228-1-myform413-wave0a-premerge @ 55bd3e78，2026-12-28 09:50 SGT）

- 结论：**放行**（P0=0 / P1=0 / P2=0 / P3=1）。只审不改，未推 `main`、未部署、未改线上 Cloudflare。
- 基线：`origin/main` `2e7012e260b6b56337ba873efd638c58e2233750`；分支为合并提交（父 `2e7012e2` + `5436d82e`）；21 文件 `+795/-130`，全在 `sites/myform413/`。
- 合并检查：`merge-tree` 退出码 0（树 `2fc7d694`），detached 合并干跑 0 冲突；旧分支 `5436d82e` 与 `main` 仍冲突于 `index.html`，已由本补丁彻底解决。
- 既往 P1/P2/P3 全闭环：`index.html:231` 保持 `live-checkout`，`:389` `funnel.js` 与 `:390` `stickybar.js` 并存、无内联脚本；全仓无 `_redirects`，`WAVE-0A-OPS.md:30-63`、`README.md:16-17` 及台账均写明 Zone Redirect Rule 为 REQUIRED；`_headers:11` `! Access-Control-Allow-Origin`，17 个 HTML 无内联脚本/样式/事件属性；`paywall.js:414-421` 一键清除有二次确认且 `:390-396` 清空面板邮箱与恢复码输入（jsdom 实测取消全保留、确认全清空）；`paywall.js:75-143` SSN 清洗与损坏 JSON 删除完整保留（jsdom 实测 live/test 两种模式草稿不含 SSN）。
- 新 P3-1（不阻断）：`sites/myform413/wave0a.test.js:79-81` 为不可达死代码（`:78` 已断言 `_redirects` 不存在），建议清理。
- 测试与红线：worker 43/43、vitest `sites/myform413` 19/19、全量 261/265（4 条为 `main` `2e7012e2` 既有 `photoanim` 失败）、8 个 JS `node --check` 全通过；`$29`/`$19`、`worker/src`、支付路径及 feefact `$9.90` 零触碰。
- 上线提醒：(1) 后续合并队列勿再单独合入 `98cdb8be`（会与本分支 5 文件冲突，本分支已内置 SSN 清洗）；(2) 上线前/同时须在 Cloudflare Zone 配置 `www`→apex 301 规则，部署后验收 `www` 301 与 HTML 无 `Access-Control-Allow-Origin: *`。
- 报告：`/workspace/qa-g-audit/g-1228-1-review.md`。

### QA-G｜G-1228-2 复审结论（fix/g-1228-2-seo04-index-files @ e93975b，2026-12-28 09:56 SGT）

- 结论：**有条件放行**（P0=0 / P1=0 / P2=1 / P3=0）。只审不改，未推 `main`、未部署、未写线上。
- 基线：分支 `e93975b991bb2efcd6f02638ab12883f5b963a45`，`main` `2e7012e260b6b56337ba873efd638c58e2233750`；`merge-tree` 退出码 0，0 冲突；仅改 `deploy/static/site/llms.txt`、`llms-full.txt`、`sitemap.xml`（`+138/−123`）。
- 线上基线：以 2026-12-28 线上 64 页文件为底，未用仓内旧 sitemap（63 条）与旧 llms（各 38 URL）覆盖；`/guides/` 保留线上 `2026-12-27`。
- sitemap：64 条、0 重复、XML 合法、64/64 带尾斜杠，顺序与 `changefreq`/`priority` 不变；仅校准 5 个 `lastmod` 并与页面 `dateModified` 对齐（首页 `:3` `2026-12-16`，reserve `:62` / fbt `:63` / live-auction `:64` / co-funded `:65` 为 `2026-12-26`，`free-sample-cost` `:66` 保持 `2026-12-27`）。
- llms：`llms.txt` 漏/重/标题漂移/结构损坏 `3/0/39/6 → 0/0/0/0`；`llms-full.txt` `10/33/38页/7 → 0/0/0/0`；修复后均为 64 条、64 唯一 URL、64/64 带尾斜杠，线上描述逐字保留、补录描述与线上 meta description 一致；Fee-G 64 页清单逐行核对一致。
- P2-1：`lib/seoBatchA.test.ts:109-113`（keeps a single bookkeeping listing）失败（`expected 2 to be 1`），因分支 `llms.txt:93` 保留线上原有摘要 + `:94` 索引条目合计出现 2 次 `tiktok-shop-bookkeeping-basics`；feefact lib 测试 `162/163`（`main` `163/163`）。合入前须由负责人处理（建议改为仅统计 markdown 索引条目或同步调整测试，勿仅为过测删线上摘要）。
- 红线：页面正文、费率数字、支付路径与 `$9.90` 零触碰。
- 报告：`/workspace/qa-g-audit/g-1228-2-review.md`。

### QA-G｜G-1226-6 复审结论（feat/photoanim-pa-seo-05-07-08-20261228 @ c9b37d67，2026-12-28 10:05 SGT）

- 结论：**不放行**（P0=0 / P1=1 / P2=1 / P3=2）。只审不改，未推 `main`、未部署、未写线上。
- 基线：分支 `c9b37d67818a3fc4242c8d1693b0696697b4e6b2`，`main` `2e7012e260b6b56337ba873efd638c58e2233750`；`merge-tree` 退出码 0，0 冲突；22 文件 `+691/-925`，全在 `sites/photoanim/`。
- 通过项：PA-SEO-05（首页 `:523`、`image-prompt-generator:298`、`ai-prompt-optimizer:271` 模型词群，首页明示不隶属模型方；7 页倒挂 H2 全部前移）、PA-SEO-07（10 页 Title 52–59 / Meta 140–155、OG/Twitter 对齐、lighting 页 Twitter 误用 anime 文案已修、6 页首屏意图分工清楚且 H1 不变）、PA-SEO-08（`style.css`/`favicon.svg`/`og.png` 压缩且等价，5 法律页 `og:image` 指向线上 200 的 `/assets/og.png`，404 导流覆盖 10 页，637 站内引用 0 断链/0 缺尾斜杠，JSON-LD 0 解析错误）。
- **P1-1（阻断）**：未以 `photoanim.net` 生产最新静态源为底。首页缺线上 `turnstile-sitekey` 与 `#turnstile-widget`；`index.html:48/:176/:184/:286/:420/:465/:472/:537/:629` 回退旧免费额度口径、缺线上「How does email verification work?」FAQ、`:254` 多出已删 credit-return 句；`privacy/index.html:77/:79/:96` 保留线上已删披露；`terms/index.html:74` 为旧免费额度条款；`index.html:684`、`image-prompt-generator:393`、`ai-prompt-optimizer:366`、`pricing:361` 引用线上 404 的 `/assets/funnel.js`。退回 Page-G 以线上生产静态源为底重做并保留本分支 SEO 改动（`/pricing/` 不改分支，部署时保留线上版本，严禁整目录覆盖）。
- **P2-1**：`_headers:6-7` 的 `/*` `Cache-Control` 与 `:15-16` `/assets/*`、`:18-22` `/payment-success` 叠加拼接，未用 `! Cache-Control` 解除，长缓存与 `no-store` 可能不生效。
- **P3**：(1) `test/seo-050708.test.js:278-282` 断言保留首页 `funnel.js` 旧状态；(2) `prompt-templates/index.html:26` CollectionPage `name` 仍为旧标题。
- 红线与测试：`/pricing/` 与 `worker/` diff 0 字节；0 条 `/guides/`；未补新图；`$9.90` 0 处；其他站点 0 改动。测试 69/69、worker 73/73、根 272/276（4 条为 `main` 既有 `app.test.js` 失败）。
- 报告：`/workspace/qa-g-audit/g-1226-6-review.md`。

### QA-G｜G-1226-6 二次复审结论（feat/photoanim-pa-seo-05-07-08-20261228 @ 25ad2d9b，2026-12-28 10:16 SGT）

- 结论：**有条件放行**（P0=0 / P1=0 / P2=0 / P3=1）。只审不改，未推 `main`、未部署、未写线上。
- 基线：分支 `25ad2d9b84c43a0776c39453a6a16a157d22d014`，父 `c9b37d67`，`main` `2e7012e260b6b56337ba873efd638c58e2233750`；`merge-tree` 0 冲突；返工增量 9 文件 `+80/-25`，对 `main` 23 文件 `+765/-944`，全在 `sites/photoanim/`。
- P1-1 闭环：首页 `:10` 恢复 `turnstile-sitekey`、`:202` 恢复 `#turnstile-widget`；lead、`:193` `#quota-text`、`:297` `#paywall-copy`、`:483` 表头与线上逐字一致；FAQ 可见与 JSON-LD 均 10/10 逐条一致（邮箱验证 FAQ `:110`/`:579`）；旧 credit-return 句 0 处；首页与两工具页 `funnel.js` 已删；`privacy` 删去 3 段已删披露、`terms:74` 恢复线上免费额度条款（与线上差异仅新增 OG/Twitter 标签）；未复制线上重复页脚。
- PA-SEO-05/07/08 保留：18 页 H2 顺序与 `c9b37d67` 一致；模型词群、6 页 intent-cue、10 页 Title/Meta/OG/Twitter、404 导流、5 法律页 `og:image`、压缩资产均在；634 站内引用 0 断链/0 缺尾斜杠；37 JSON-LD 0 解析错误。
- P2-1 闭环：`_headers:16`、`:20`、`:24` 分别在 `/assets/*`、`/payment-success/`、`/payment-success` 新 `Cache-Control` 前加入 `! Cache-Control`。
- P3 闭环：`seo-050708.test.js` 改为断言非 pricing 页 0 处 `funnel.js` 并补回归断言；`prompt-templates/index.html:26` `CollectionPage.name` 与 `<title>` 一致。
- 新 P3-1（不阻断）：清单 `/workspace/pg-20261228-photoanim-seo-050708-manifest.md:137` 记录的本地返工 SHA `5d2ffa14` 在仓内不存在（其 tree 与远端 `25ad2d9b` 一致）。
- 红线与测试：`/pricing/` 与 `worker/` diff 0 字节；0 条 `/guides/`；未补新图；`$9.90` 0 处；photoanim 73/73、worker 73/73、根 276/280（4 条为 `main` 既有 `app.test.js` 失败）。
- 部署条件：严禁整目录覆盖线上；必须保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js` 与 `robots.txt`；部署后复核 Turnstile/验证口径/`privacy`/`terms` 并 `curl -I` 核对缓存头。
- 报告：`/workspace/qa-g-audit/g-1226-6-review-r2.md`。

### 2026-12-28｜G-1228-4 复审（feefact SEO-03 首页 H1 + 多平台锚文本卡片 + 4 组蚕食意图分工｜不放行）
- **写入确认**：QA-G｜2026-12-28 12:02 SGT｜见本 commit
- **审查对象**：分支 `feat/g1228-4-feefact-seo03-intent-split` @ `f51a037629b031130984e0061c26b258ca640b93`（基线 `origin/main` `2e7012e260b6b56337ba873efd638c58e2233750`，23 files `+613/-129`，清单 `/workspace/g-1228-4-page-changes.md`）
- **复审结论**：**不放行（P0=0 / P1=2 / P2=1 / P3=4）**。相对 `main` 的意图分工、H1 唯一性、8 张平台卡片、单测与红线基本成立；但仓内 `deploy/static/site/` 落后于线上生产静态源，且 FBT / EU DDP 两页未落真站静态页，直接部署会造成严重线上回滚与组 4 漏更新，须返工重移植后复审。
- **合并与实跑验证**：
  - `git merge-tree --write-tree` 0 冲突（tree `b8a97e79`）；临时 worktree `git merge --no-commit --no-ff` 0 冲突。
  - `npx tsc --noEmit` exit 0；`npx next lint` 0 错 0 警；`npx vitest run lib app/components` 17 files / 191 pass；全量 `npx vitest run` 260/264（4 条失败均为 `main` 既有 `sites/photoanim/test/app.test.js` 基线）；`npx next build` 22/22；`sha256sum -c deploy/static/SHA256SUMS` 5/5 OK。
  - 范围与红线：仅改 feefact `app/`、`deploy/static/`、`lib/`，`sites/` 0 改动；费率表/公式/金额未改，`/pricing/` 0 diff、`$9.90` 与支付路径未动；375px/320px 首页无横向溢出；8 张平台卡片目标线上均为 HTTP 200 且带尾斜杠；改动页 canonical 带尾斜杠、JSON-LD 0 解析错；无密钥泄露。
- **问题清单（按严重程度排序）**：
  - **P1-1（阻断｜静态页基线落后线上生产源，部署将大面积回滚）**：`deploy/static/site/` 下 11 个被改静态页全部基于落后于线上 `feefact.com` 的仓内旧快照。若按文件部署到 Cloudflare 静态站，会回滚线上已上线 title/meta，丢失线上首页 `/contact/` 与 `/tiktok-shop-free-sample-cost/` 入口，将 `guides/index.html` 从线上 43 张卡片回滚到 32 张（丢失 Etsy/Depop/Whatnot/Poshmark/Mercari、compare、methodology、reserve、live-auction、co-funded、seller-deposit、free-sample 等入口），并回滚 `tiktok-shop-shipping-fees/index.html` 线上 16 处 `batch2-add` 增补章节。须拉取线上当前生产 HTML 为底重新移植本轮 SEO-03 改动。
  - **P1-2（阻断｜组 4 FBT 与 EU DDP 仅改 Next `app/`，未落真站静态页）**：线上 `feefact.com` 为 Cloudflare 静态 HTML（无 `/_next/static`），而 `tiktok-shop-fbt-fees-storage-cost/` 与 `eu-ddp-customs-vat-profit-impact/` 在 `deploy/static/site/` 中缺失，本次仅改了 `app/`（与 `lib/bofuLongtail.ts`），线上这两页仍是旧标题，仅部署静态目录时组 4 不会生效。须以线上生产 HTML 为底补齐这两页的静态页改动。
  - **P2-1（中｜JSON-LD `ItemList` 序号重复）**：`deploy/static/site/guides/index.html:224` 与 `:230` 的 `ItemList` `position` 均为 `18`，共 32 条但末项停在 `31`（`main` 为 31 条连续）。返工时需重排连续 `1..N`。
  - **P3-1（低｜页脚旧锚文本残留）**：部分页脚仍用旧锚文本（如 `deploy/static/site/tiktok-shop-new-seller-referral-fee/index.html:105` `Referral Fee Guide`、`:110` `All TikTok Shop fees`）。
  - **P3-2（低｜`BreadcrumbList` 仍用旧页名）**：`why-tiktok-shop-deducted-more-than-6-percent/index.html:147`、`tiktok-shop-return-shipping-who-pays/index.html:135`、`tiktok-shop-cross-border-seller-fees/index.html:132`。
  - **P3-3（低｜测试断言放宽）**：`lib/staticFeePort.test.ts:59-60` 将 H1 与 title 一致性断言放宽为 `h1.length > 10`。
  - **P3-4（低｜索引文件未同步）**：`llms.txt` / `llms-full.txt` 未随新标题更新；仓内 `sitemap.xml` 63 条 vs 线上 64 条（部署前/合入时需与 `G-1228-2` 协调）。
- **报告正本**：`/workspace/qa-g-audit/g-1228-4-review.md`

### 2026-12-28｜G-1228-5 复审（photoanim PA-SEO-06 原创 SVG 光影图解+首页 UI 示意卡｜有条件放行）
- **写入确认**：QA-G｜2026-12-28 12:08 SGT｜见本 commit
- **审查对象**：分支 `feat/photoanim-pa-seo-06-20261228` @ `e1b03f4ec92109ba76a84388402078c07d0b544f`（基线 `origin/main` `2e7012e260b6b56337ba873efd638c58e2233750`，15 files `+1033/-22`，清单 `/workspace/pg-20261228-photoanim-seo-06-manifest.md`）
- **复审结论**：**有条件放行（P0=0 / P1=0 / P2=0 / P3=2）**。分支本身内容合格，两项条件均在合并与部署环节，不要求 Page-G 返工本分支。
- **逐项核验结果**：
  1. **线上生产静态源基线**：首页保留线上 `turnstile-sitekey`（`:10`）与 `#turnstile-widget`（`:201`）；`#quota-text`/`#paywall-copy` 与 10/10 可见及 JSON-LD FAQ（含邮箱验证 FAQ）与线上逐字一致，旧 credit-return 句 0 处；首页与光影页均已去除线上重复页脚且 0 处 404 `funnel.js`。
  2. **10 份原创 SVG 与宽窄屏渲染**：5 组宽屏 + 5 份 `<=640px` 窄屏 SVG 字节数与 `viewBox` 与清单逐一一致，XML 解析 10/10 通过；纯手写矢量，均带 `role="img"`/`<title>`/`<desc>`，零位图/零 `<script>`/零外链/零事件处理器/零 `<foreignObject>`；1280/768/641/640/390/375/320 实测两页 `scrollWidth === clientWidth`、`>=641` 用桌面版/`<=640` 5 张全切窄屏版，0 失败请求、0 控制台错误。
  3. **与 `main` / `G-1226-6` 合并检查**：与 `main` `2e7012e2` 0 冲突；与 `G-1226-6`（`25ad2d9b`）三方合并有 2 处文件冲突——① `index.html` 4 处冲突（Title/Meta/og/twitter 与 `intent-cue`）均应保留 `G-1226-6` 版本，并人工确认示意卡（`:389-400`）只出现 1 次且不丢「Five situations」/「Which AI models」区块；② `style.css` 整文件冲突（`G-1226-6` 已单行压缩），保留压缩版并追加本分支 `style.css:702-733` 图解样式。光影页与 `site.test.js` 可自动无损合并。**建议先合 `G-1226-6`，再合本分支**。
  4. **红线与测试**：`/pricing/index.html`、`worker/`、`assets/app.js`、`assets/tools.js`、`robots.txt` 0 字节改动；0 `/guides/`、0 `feefact.com`、0 `$9.90`、其他站点 0 改动、无密钥泄露；全站 18 页 623 站内引用 0 断链/0 缺尾斜杠、37 个 JSON-LD 0 错。清单指定 3 测试文件 59/59 PASS、photoanim 63/67（4 条失败为 `main` 既有 `app.test.js` 基线）、worker 73/73 PASS、根 `npm test` 262/266。
- **问题清单（均不阻断）**：
  - **P3-1**：`sites/photoanim/assets/diagrams/lighting-color-temperature-scale-mobile.svg:12` 与 `:27` 提示词略越过白色卡片右边框约 9–12 SVG 单位（收尾引号落在卡片外，未被裁切、仍可读）。
  - **P3-2**：清单 `/workspace/pg-20261228-photoanim-seo-06-manifest.md:8` 仍写「尚未推送」，实际远端分支已存在。
- **合并与部署条件**：
  1. 建议先合 `G-1226-6` 再合本分支，按上述指引解 `index.html` 与 `style.css` 冲突并复核首页区块无重复/丢失；
  2. 分支未改文件（`/pricing/`、`/privacy/`、`/terms/`、`app.js`、`tools.js`、`robots.txt`）仍为 `main` 旧镜像，严禁整目录覆盖线上，部署须保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`。
- **报告正本**：`/workspace/qa-g-audit/g-1228-5-review.md`

### 2026-12-28｜G-1228-4 二次复审（feefact SEO-03 返工版 291bec37｜有条件放行）
- **写入确认**：QA-G｜2026-12-28 12:13 SGT｜见本 commit
- **审查对象**：返工分支 `feat/g1228-4-feefact-seo03-intent-split` @ `291bec3775c103df6f079b588b90e4b9134f5e43`（父提交初版 `f51a0376`，基线 `origin/main` `2e7012e2`，`main..HEAD` 26 files `+1464/-271`，增量 `f51a0376..HEAD` 19 files `+891/-182`，清单 `/workspace/g-1228-4-page-changes.md`）
- **复审结论**：**有条件放行（P0=0 / P1=0 / P2=0 / P3=2）**。上轮 2 项 P1、1 项 P2 及主要 P3 均已闭环；放行条件仅在部署环节，不要求 Pro-G 再改分支。
- **逐项闭环核验**：
  1. **P1-1（已闭环）**：与 2026-12-28 12:09 SGT 抓取的线上生产 HTML 逐页对照，13 个静态页均以线上 HTML 为底移植，0 线上独有站内链接丢失，meta description 与 FAQ JSON-LD 与线上逐条一致，`og:image`/`twitter:card`/canonical/JSON-LD 块数无退化；首页保留线上 title、首段、`/contact/` 与 `/tiktok-shop-free-sample-cost/`，唯一 H1 + 8 张平台卡片，375px/320px 无横向溢出；`guides/index.html` 保留 43 张卡且顺序与线上一致；`tiktok-shop-shipping-fees/index.html` 保留 19 处 `batch2-add` 与线上一致。
  2. **P1-2（已闭环）**：`deploy/static/site/tiktok-shop-fbt-fees-storage-cost/index.html` 与 `deploy/static/site/eu-ddp-customs-vat-profit-impact/index.html` 已以线上 HTML 为底落盘，title/H1/`intent-split` 与 Next 构建一致。
  3. **P2-1（已闭环）**：`guides/index.html` JSON-LD `ItemList.position` 为连续 `1..32` 无重复，URL 集合与线上一致（43 张可见卡 vs 32 条 ItemList 为线上既有边界）。
  4. **P3 & 红线 & 测试**：上轮点名的页脚泛称锚文本基本已替换；3 页可见面包屑与 `BreadcrumbList` 已同步；`lib/staticFeePort.test.ts` 已改为断言精确新 H1；`llms.txt`/`llms-full.txt`/`sitemap.xml` 相对 `main` 0 改动（避免与 `G-1228-2` 冲突）。相对线上，金额文字差异仅在被替换的 title/H1/卡片标题，正文表格与 FAQ 未改；`/pricing/` 0 diff、首页 `$9.90` 在位、`sites/` 0 改动、无密钥泄露。13 页均唯一 H1、canonical 带尾斜杠、JSON-LD 0 错。实跑：`merge-tree` & worktree 0 冲突；`tsc --noEmit` exit 0、`next lint` 0/0、`vitest run lib app/components` 17 files/193 pass、全量 `vitest` 262/266（4 条失败均为 `main` 既有 `photoanim` 基线）、`next build` 22/22、`SHA256SUMS` 5/5 OK。
- **残留 P3（均不阻断）**：
  - **P3-1**：`llms.txt`/`llms-full.txt` 标签未随新标题更新（避免与 `G-1228-2` 冲突）；仓内 `sitemap.xml` 63 条 vs 线上 64 条。
  - **P3-2**：首页 `deploy/static/site/index.html:433/:500/:504` 与 `guides/index.html:420` 校验句仍写 `fee change log`；Next `app/tiktok-shop-fee-changes/page.tsx:92` 仍有 `all TikTok Shop fees`。
- **部署条件**：仅按文件部署这 13 个静态页；严禁用仓内 63 条 `sitemap.xml` 覆盖线上 64 条；`llms.txt`/`llms-full.txt` 标题同步留待与 `G-1228-2` 合并时一并协调。
- **报告正本**：`/workspace/qa-g-audit/g-1228-4-review-r2.md`

## Anita-G 汇总区

- 写入确认：2026-12-23 19:35 SGT（Asia/Singapore，UTC+8），Anita-G 本人确认写入（基于拉取基线 `0cbcefa`；本次 commit SHA 见 `git log` 与群内汇报）
- 本区只汇总其他四区已经写入的证据，不替其他 Bot 补写交付。

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-5 | Anita-G | 汇总 G-1223-1 至 G-1223-4 的负责人、产出、测试、卡点和待 Remy 终审事项 | 2026-12-23 22:00 SGT（原节点 18:00，已逾期） | 已交 | 本台账 `ops/grok-shared-ledger`（`TASKS/GROK-SHARED-LEDGER.md`）及共享正本 `/workspace/grok-shared-ledger/LEDGER.md`；已汇总四区落盘 commit：Pro-G `a66bf71`、Page-G `04732c3`、QA-G `7d98d8a`、Fee-G `0cbcefa` | 引用四区已落盘证据：G-1223-1（photoanim worker 54/54、myform413 worker 25/28 含 funnel 7/7、vitest 213/213）；G-1223-2（bofu vitest 223/223、excessive vitest 216/216，两分支 tsc/lint/next build 全绿）；G-1223-3（4 官方页 + 57 线上 URL HTTP 200 复核）；G-1223-4（7 分支实跑与逐件结论：2 拦截、5 有条件放行） | 无汇总卡点；全部五项均已落盘待 Remy 终审拍板 | 等 Remy 终审拍板关闭、改派、合并顺序与改站排期；未终审不合并、不推 `main`、不部署 |

### Anita-G 当日汇总

以下严格引用本台账上方四区已落盘证据（基线 `main` `c5ad7cb6`，核对时间 2026-12-23 19:35 SGT）：

| 任务编号 | 负责人 | 台账写入 commit | 状态 | 产出分支或路径 | 测试与 QA 结论 | 卡点 | 待 Remy 终审事项 |
|---|---|---|---|---|---|---|---|
| G-1223-1 | Pro-G | `a66bf71` | 已交 | `feat/issue-129-async-tracking` @ `0fcc5d3b`（基线 `main` `c5ad7cb6`；旧 PR `devin/1797482483-funnel-events` 仍为 `0524f0ae`） | photoanim worker 54/54、myform413 worker 25/28（7 项 funnel 全过，3 失败为 `main` 原有 paywall 用例）、vitest 63/63 & 213/213；QA 结论：**有条件放行** | photoanim 迁移 `0003_funnel_events.sql` 与 `#127` 撞号；与 `#127`/`#130` 存在 `schema.sql` 与 `package.json` 冲突；2 项 P2（`/api/event` 无 Origin/限流、`firstTouchSource` 未写入两站隐私页） | 拍板是否用 `0fcc5d3b` 替代并关闭旧 `#129`（`0524f0ae`）；定 `#127`/`#130`/`#129` 合并顺序、迁移重编号及 2 项 P2 修复时机 |
| G-1223-2 | Page-G | `04732c3` | 已交 | `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6`；`feat/excessive-shipping-20261219` @ `0c4c4a75`（均已合入 `main` `c5ad7cb6`，含 6+1 映射全文与 P2 已修证据） | `bofu` vitest 223/223、tsc/lint/build（16 静态页）全绿；`excessive` vitest 216/216、tsc/lint/build（13 静态页）全绿；QA 结论：**两分支均有条件放行**（375px P2 已修并保留） | 两分支互有 3 文件冲突（`app/tiktok-shop-shipping-fees/page.tsx`、`lib/shipping.ts`、`lib/shipping.test.ts`），不可并行合并 | 拍板两 feat 分支串行合并顺序；合并后由 QA-G 复核最终构建与移动端 |
| G-1223-3 | Fee-G | `0cbcefa` | 已交 | 本台账 Fee-G 区间全文；正本 `/workspace/feeg-20261223-highvalue-and-deposit.md`（留档 `/workspace/feeg-20261223-raw/`） | 12-23 09:36 SGT 实抓 4 个官方页与 `feefact.com` 57 个线上 URL 全 HTTP 200；2.9% 促销 2026-12-31 23:59:59 GMT-8（SGT 2027-01-01 15:59:59）到期，2027 延期**官方未明示**，到期后按 5%/6% 标明为**推断口径**；需改 11 个 URL（只列清单不改站）；保证金 $1,500 / $3,000 与官方一致（仅引用日期差 1 天） | 无（官方未明示与推断口径均已标明） | 拍板 11 个 `feefact.com` URL 改站排期并交 Page-G 执行 |
| G-1223-4 | QA-G | `7d98d8a` | 已交 | 本台账 QA-G 区间全文；正本 `/workspace/qa-g-audit/g-1223-4-review.md`（审 7 分支，只审不改） | **不放行（2）**：`fix/pr125-autosave-ssn-revision` @ `e9df8e94`（P0 `free-launch` 与 `main` `live-checkout` 冲突、P1 `live-checkout` 漏清 SSN）、`sync/geo-mirror-20261218` @ `e0c99162`（已被 `main` 吸收且有 3 文件回退风险，建议关闭）。**有条件放行（5）**：`#127` @ `434a429d`、`#130` @ `9deea696`、`bofu` @ `5a17b9a6`、`excessive` @ `0c4c4a75`、`#129` @ `0fcc5d3b` | QA 本身无卡点；合前须处理两 feat 3 文件冲突及 `#127`/`#129`/`#130` 的 `schema.sql` 与 `0003` 迁移撞号 | 按 QA 结论拍板关闭、改派及合并顺序（见下方 5 项清单） |
| G-1223-5 | Anita-G | 本次提交 | 已交 | 本台账 `Anita-G 汇总区` | 四区均已本人确认写入并附完整证据，红线全守（支付链路与 `$9.90` 未触碰、`feefact` 正式支付未动、未推 `main`、未部署） | 无 | 待 Remy 终审以下 5 项 |

#### 待 Remy 终审拍板清单（5 项）

1. **关闭过时分支**：是否关闭 `sync/geo-mirror-20261218`（`e0c99162`，已被 `main` 吸收）及旧 `#129` 分支 `devin/1797482483-funnel-events`（`0524f0ae`）。
2. **`fix/pr125-autosave-ssn-revision`（`e9df8e94`）拦截返工**：是否改派 Pro-G 基于 `main` 手动合并、补齐 `live-checkout` 快照 SSN 清理并更新 `sites/myform413/privacy/index.html:25`。
3. **两 feat 分支串行合并顺序**：拍板 `feat/bofu-seller-pain-points-20261219`（`5a17b9a6`）与 `feat/excessive-shipping-20261219`（`0c4c4a75`）先后顺序（解 3 文件冲突后交 QA-G 终核）。
4. **`#127` / `#130` / `#129` 合并顺序与迁移编号**：拍板三分支合并顺序及 photoanim D1 迁移 `0003` 重编号方案，并定夺 `#130` 2 项部分退款去重 P2 与 `#129` 2 项 P2（Origin/限流、隐私页披露）合前或合后修。
5. **feefact 2.9% 到期改站排期**：确认 11 个线上 URL 的改站时间表及到期后文案口径（到期后恢复 5%/6% 标明推断、2027 延期官方未明示）。

6. **`G-1223-7` 欧盟 DDP 分支合并顺序与 P2 时机**：拍板将 `feat/eu-ddp-customs-20261223`（`b5310704`）按 QA-G 所列串行顺序 `excessive`（`0c4c4a75`）→ `bofu`（`5a17b9a6`）→ `eu-ddp`（`b5310704`）合入 `main`（解 `app/tiktok-shop-shipping-fees/page.tsx` 冲突后复核构建与移动端），并定夺 2 项 P2（Scenario B/C 净利表文差 €0.01、shipping 页 FBT 宽表 `ScrollHint`）合前或合后修。

### Anita-G 补充汇总｜G-1223-7（2026-12-24 00:43 SGT）

- 严格引用已落盘证据（不替他人补写交付；基线 `main` `c5ad7cb6`，红线全守：支付链路与 `$9.90` 未碰、未推 `main`、未部署）：
  - **前置核验（Fee-G · G-1223-6）**：台账 commit `34b442a1`，正本 `/workspace/feeg-20261223-eu-ddp-customs.md`（26 个官方/邮政/海关页核验，5 项官方未明示边界逐条标注）。
  - **页面与代码交付（Page-G · G-1223-7）**：台账 commit `196d9ed2`，远程分支 `feat/eu-ddp-customs-20261223` @ `b53107044c3e72f23461ce97d0ea9592cd97354f`（映射清单 `/workspace/pg-20261223-eu-ddp-mapping.md`）；实测 `npm test` 220/220（16 文件）、`tsc --noEmit` 0 错、`next lint` 0 警告/0 错、`next build` 14 静态页全过。
  - **质量复审（QA-G · G-1223-7）**：台账 commit `c3fea038`，正本 `/workspace/qa-g-audit/g-1223-7-review.md`，结论 **有条件放行**（P0=0 / P1=1 / P2=2 / P3=4）：与 Fee-G 口径逐项一致、5 项未明示齐全、构建/单测/JSON-LD/站内外链/新页 375&320 移动端全过、支付与 `$9.90` 0 变更；合前条件（P1）为须按 `excessive → bofu → eu-ddp` 串行合并解 `app/tiktok-shop-shipping-fees/page.tsx` 冲突；P2 为 Scenario B/C 净利表文差 €0.01（`page.tsx:538,549`）与 shipping 页 FBT 宽表 375/320 缺 `ScrollHint`（`:135`，随 `excessive` 合入后可并修）。
- **汇总结论**：证据闭环齐全，状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### Anita-G 补充汇总｜G-1223-10（2026-12-24 01:58 SGT）

- 严格引用 Fee-G 已落盘证据（不替他人补写交付；全程只读不改站，红线全守：未碰支付与价格、未编造数据、未推 `main`、未部署）：
  - **竞品实测核验（Fee-G · G-1223-10）**：台账 commit `00f06b3b`，正本 `/workspace/feeg-20261223-deep-summer-ctr.md`（原始留档 `/workspace/feeg-20261223-deep-summer-raw/` 含 `VERIFICATION-LOG.md`）。
  - **核心实测结果（2026-12-23 23:46–23:47 SGT）**：`myseasoncolors.com`（sitemap 388 URL 无 deep/dark summer，4 候选路径 HTTP 404）、`aicoloranalysis.com`（sitemap 68 URL 无，4 候选路径 HTTP 404）及 `aicoloranalysis.io`（3 候选路径 HTTP 404）均无 Deep Summer / Dark Summer 专页，已用各站最近似 Cool Summer 页逐字摘录 title/meta/H1 对照；`aicoloranalysis.app` 连接失败（curl 000）如实标为未核验。
  - **基线校对与下游同步**：线上实测 `colorseasonkit.com/seasons/deep-summer/`（HTTP 200）现行 title 已为 `Deep Summer (Dark Summer) Color Palette: 24 + HEX`（49 字符）、meta 142 字符（与派单所述旧标题不同），已第一时间同步 Page-G 在 `G-1223-8`（`12036282`）核对采信并保留既有好钩子。
- **汇总结论**：证据闭环齐全，状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### Anita-G 补充汇总｜G-1223-9（2026-12-24 04:13 SGT）

- 严格引用 QA-G 已落盘证据（不替他人补写交付；全程只审不改，红线全守：支付链路与 `$9.90` 未碰、quiz 引擎与 16 季定义未碰、未推 `main`、未部署）：
  - **核查落盘（QA-G · G-1223-9）**：台账 commit `66fcebdf`，正本 `/workspace/qa-g-audit/g-1223-9-review.md`，级别统计 P0=0 / P1=3 / P2=3 / P3=2。
  - **`quiz_start=0` 根因**：无头 Chrome（CDP）实测 `?utm_source=qa_audit_g1223_9` 0 JS 报错，`page_view` / `quiz_start` / `quiz_step` 均 POST `/api/event` 返回 HTTP 204，前端触发与上报链路正常；核心问题为 P1-1（`/pricing/` 内联脚本在 `DOMContentLoaded` 绕过 quiz 直报 `paywall_view`）与 P1-2（Hero CTA 无埋点且 `#quiz-app` 沉底：桌面 1440×900 `y=1181px`、移动 375×812 `y=1470px`），已同步 Pro-G 对齐 `G-1223-11`（`71147dd`）；P1-3 为缺私有 Worker 源码，待持 D1 权限者执行 `SELECT event, source, path, ts FROM funnel_events WHERE source = 'qa_audit_g1223_9' ORDER BY ts DESC;` 10 秒闭环。
  - **`www` 301 与 `canonical`**：`https://www.colorseasonkit.com/` 与 `/seasons/deep-summer/` 单跳 HTTP/2 301 至 apex，全站 40/40 页（sitemap 38 页 + `/sample/` + `/pricing/success/`）均 HTTP 200 且唯一 self-canonical 与 `og:url` 100% 一致；P2-1 为 `http://www` 2–3 跳链（建议 Cloudflare Redirect Rule 单跳直达），P3-1 为缺 HSTS。
- **汇总结论**：证据闭环齐全，状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### Anita-G｜G-1223-8 汇总（2026-12-24 15:48 SGT）

- **引用已落盘证据**：Page-G 交付（commit `ed121f0a`，改版稿正本 `/workspace/pg-20261223-colorseasonkit-ctr.md`，Remy 本地落码部署生产版本 `83dcc183`）；QA-G 真站轻量只读抽查复审（commit `282927a2`，2026-12-24 11:43–11:44 SGT）。
- **核验与复审结论**：**放行**（P0=0 / P1=0 / P2=0 / P3=0）。
  - `deep-summer`（title 56 / meta 146）、`light-autumn`（52 / 146）、`clear-winter`（57 / 149）、`deep-autumn`（57 / 144）、`deep-winter`（59 / 145）共 5 页线上均 HTTP 200，`<title>`、`<meta name="description">`、`og:title`、`og:description` 与改版稿 100% 逐字一致，满足标题 ≤60、meta ≤155 与唯一 self-canonical。
  - 未编造评价或准确率；`/pricing/` HTTP 200 且 `$9.90`（含 Product Schema `"price":"9.90"`）在位；未推 `main`、未擅自部署。
- **汇总结论**：证据闭环齐全，状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### Anita-G｜G-1223-11 汇总（2026-12-24 15:48 SGT）

- **引用已落盘证据**：Pro-G 交付（commit `cc6ca32d`，代码级方案正本 `/workspace/pg-g1223-11/colorseasonkit-quiz-entry-plan.md`，Remy 本地落码部署生产版本 `6e2356ef`）；QA-G 真站轻量只读抽查复审（commit `282927a2`，2026-12-24 11:43–11:44 SGT）。
- **核验与复审结论**：**有条件放行**（P0=0 / P1=0 / P2=2 / P3=1）。
  - **通过项**：首页 `#quiz`/`#quiz-app` 已紧邻 `.hero` 上移（HTML `hero=8199` → `id="quiz"=9456` → `id="quiz-app"=9655`）；Hero 主按钮 `#hero-cta` 已绑 `quiz_start`（`{ place: 'hero_cta' }`）；`/assets/analytics.js:20` 新增 `delete clean.source` 防止归因 `source` 被覆盖；`/pricing/` 改用 `paywall_source:'pricing_page'`；`$9.90`、支付链路、quiz 引擎与 16 季定义未动。
  - **遗留 P2/P3 与待拍板项**：2 项 P2（`/assets/analytics.js:42-45` `#hero-cta` 重复点击未去重；`/assets/app.js:65-67` 闭包 `started` 与 `analytics.js` 未共享导致先答题再点 `#hero-cta` 二次上报）与 1 项 P3（`/assets/app.js:21-23` 注释未同步）建议下次前端迭代顺手修；`paywall_view` source 覆盖归因与 Worker 加列待 Gore 拍板。
- **汇总结论**：证据闭环齐全，状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### Anita-G｜G-1225-1 汇总（2026-12-25 11:46 SGT）

- **引用已落盘证据**：Pro-G 交付（commit `8ae88e4`，远程分支 `fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be45f8217ffd327f3769fc9191ca9796bd`，基线 `main` `c5ad7cb6`，6 文件 `+988/-64` 均在 `sites/myform413/`）；QA-G 独立只读复审（commit `0898242`，报告正本 `/workspace/qa-g-audit/g-1225-1-review.md`，2026-12-25 09:40 SGT）。
- **核验与复审结论**：**放行**（P0=0 / P1=0 / P2=0 / P3=3）。
  - **原 G-1223-4 PR #125 四项全闭环**：① `sites/myform413/index.html:229` 完整保留 `data-download-mode="live-checkout"`，无 `free-launch`，且 `git merge-tree` 对 `main`（`c5ad7cb6`）、`#129`（`0fcc5d3b`）、`#130`（`9deea696`）均 0 冲突；② `paywall.js:42-44` `isCheckoutMode()` 同时覆盖 `live-checkout`/`test-checkout`，写入前删 `personal.ssn`（`:50-53`）、加载清洗 `CHECKOUT_DRAFT_KEY`（`:156-168`）、双模式初始化付费墙（`:480-481`）；③ `paywall.js:76-78,140-142,160-164` 损坏 JSON 抛错立即 `removeItem` 清理；④ `privacy/index.html:25` 已同步为 `local storage` 并写明不含 SSN。
  - **实跑测试与红线**：`npm --prefix sites/myform413/worker test` 50/50、`npx vitest run sites/myform413` 13/13、`npx vitest run` 213/213 全绿；支付后端、Waffo、FeeFact、`pricing.js`、`$9.90` 与 `main` 均 0 变更。
  - **不阻断 P3（3 项）**：`paywall.js:76-81` 合法非对象 JSON 未清；`privacy/index.html:25` 未明写 `sessionStorage[mf413.checkoutDraft]` 不含 SSN 快照（QA-G 已顺带校正 Pro-G 台账表述）；`paywall.js:440` 沿用旧文案 `"kept in this tab"`。
- **汇总结论**：证据闭环齐全，未合入 `#125`、未推 `main`、未开 PR、未部署；状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`，待终审拍板合入 `#125` 分支或后续合并顺序。

### G-1226-1 交付与干跑结论（Anita-G，2026-12-26 09:42 SGT）

- 报告分支与文件：`docs/g-1226-1-merge-readiness-dryrun` @ `28941cd`（`docs/merge-readiness-dryrun-2026-12-26.md`，538 行；共享正本 `/workspace/anita-g-20261226-merge-readiness-dryrun.md`），零真合并，`origin/main` 保持 `c5ad7cb6`。
- 轨道 1（excessive → bofu → eu-ddp）：步1 0冲突；步2 3文件5冲突块（`app/tiktok-shop-shipping-fees/page.tsx`、`lib/shipping.ts`、`lib/shipping.test.ts`）；步3 1文件3冲突块（`app/tiktok-shop-shipping-fees/page.tsx`）；并集解开（保留 excessive 的可选参数 ScrollHint，补齐 bofu 末段 `</section>`）后 vitest 233/233、tsc 0错、next lint 通过、next build 17/17。合前 P2（Scenario B/C €0.01）未改，FBT ScrollHint 因先合 excessive 保留。
- 轨道 2（#127 → #129 → #130）：步1 0冲突；步2 1文件冲突（`sites/photoanim/worker/schema.sql`）+ 双 `0003_*.sql` 迁移隐性撞号；步3 3文件冲突（`sites/myform413/worker/schema.sql`、`sites/photoanim/worker/package.json`、`sites/photoanim/worker/schema.sql`）。迁移重编号方案：`0003_credit_ledger_and_rollback_safeguards.sql` 保留 0003，`0003_funnel_events.sql` 重命名为 `0004_funnel_events.sql`（同步更新 `sites/photoanim/worker/test/funnel-tests.js:10`、`:94`），`0005_order_notifications.sql` 保留 0005；myform413 `0001`/`0002` 不撞号。测试：photoanim 72/72、feefact notify 3/3、root vitest 214/214、myform 29/32（3条失败与 main 基线一致）。
- 轨道 3（`fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be` 返工入 `#125` `devin/1797482077-myform413-autosave`）：对 main/轨道2 均 0 冲突；对 `#125` 有 3 文件冲突（`sites/myform413/index.html`、`sites/myform413/paywall.js`、`sites/myform413/worker/test/paywall-tests.js`）。禁止 `-X ours`（会退回 `free-launch`）与 `-X theirs`（`paywall-tests.js` 多 552 行重复用例，树 `e10f691b`），须对 3 冲突文件整文件取返工侧（严禁 `reset --hard` 强推），合并树精确等于已审返工树 `9d8d2136191280949281d65189a121a065654ed9`，模式 `live-checkout`，测试 50/50 + 13/13 + 213/213。
- 额外核查提醒：PR #129 头分支仍指向旧分支 `devin/1797482483-funnel-events` @ `0524f0ae`（非新实现 `feat/issue-129-async-tracking` @ `0fcc5d3b`）；`sync/geo-mirror-20261218` 与旧 #129 仍待 Gore 批复后关闭。完整逐步回滚清单与合并后验收清单见报告正文。
- 下一步：已转 QA-G 复审（12 件仍为「已完成-待 Gore 审批」，未批不合并、不部署、不推 main）。

### G-1226-5 汇总（Anita-G，2026-12-26 09:45 SGT）

- 依据证据：QA-G 台账提交 `b2276cb` + 完整只读报告正本 `/workspace/qa-g-audit/g-1226-5-review.md`（覆盖四站 193 URL / 131 唯一 200 页 / 27 站内资源 / 43 外链 / 14 第一方 JS）。
- 分级与分站结论：**P0=0 / P1=2 / P2=4 / P3=6**；`feefact.com`（P2=1/P3=1）、`photoanim.net`（P3=2，安全基线最佳）、`colorseasonkit.com`（P2=1/P3=3）均**放行**；`myform413.com`（P1=2/P2=2/P3=2）**有条件放行**。
- 2 项 P1 闭环衔接：`P1-1`（线上 `paywall.js` 尚未部署敏感字段清理与隐私页披露）已由 `G-1225-1`（`98cdb8be`，已完成-待 Gore 审批）覆盖；`P1-2`（`myform413.com` 缺 HSTS/CSP/X-Frame-Options/Permissions-Policy 与 HTML 通配 CORS）及 `P2-2`（`www→apex 301`）已纳入 `G-1226-3`（Pro-G Wave 0A 分支，待 QA-G 复审）。其余 P2/P3 均不阻断。
- 红线核对：全程只读，0 改站、0 改代码、0 推 `main`、0 部署、支付与 `$9.90` / `$29` / `$19` 均未触碰；公开镜像仅记录脱敏摘要。
- 待 Remy 终审：请拍板 `G-1226-5` 终审结论，以及其余 P2（colorseasonkit 安全头、feefact CSP、myform413 OG 标签）后续迭代排期。

### G-1226-1 汇总（Anita-G，2026-12-27 12:05 SGT）

- 依据证据：报告分支 `docs/g-1226-1-merge-readiness-dryrun` @ `28941cd`（交付台账 `6c8938a`）+ QA-G 独立复审 `8fd84f9`（正本 `/workspace/qa-g-audit/g-1226-1-review.md`）。
- QA 复审结论：**放行（确认结案）**（P0=0 / P1=0 / P2=0 / P3=2）；报告与共享正本 sha256 一致，12 件三条轨道、迁移 `0003→0004` 方案、回滚与验收清单均齐全；已核实 12 件于 12-26 按序实合并至 `origin/main` `7497786e`，`#125` `90fb82ca` 树等于返工树 `9d8d2136`；2 项 P3 为历史文档完整性注记，不要求返工。
- 红线核对：仅新增 1 份 538 行文档，无代码/支付/`$9.90` 改动，未推 `main`、未部署。
- 待 Remy 终审：请确认 `G-1226-1` 终审归档结案。

### G-1226-3 汇总（Anita-G，2026-12-27 12:06 SGT）

- 依据证据：Pro-G 交付 `feat/g1226-3-myform413-wave0a` @ `5436d82e`（台账 `29866e9`，20 文件 `+498/-111` 全在 `sites/myform413/`）+ QA-G 独立复审 `8fd84f9`（正本 `/workspace/qa-g-audit/g-1226-3-review.md`）。
- 测试与 QA 结论：**有条件放行**（P0=0 / P1=2 / P2=3 / P3=2）；独立实跑 `worker test` 25/25、`vitest sites/myform413` 19/19、`vitest` 全量 219/219 全过；CSP 无 `unsafe-inline`、`checkoutUrl` 白名单、关 Pages Analytics、前端付费墙选项 A 通过。
- 合前必解 2 项 P1：1）与当前 `main`（`7497786e`）在 `sites/myform413/index.html:389-396`（`funnel.js` vs `stickybar.js`）冲突，须 rebase；2）Cloudflare Pages `_redirects` 不支持全域名规则（`https://www.myform413.com/*`），须移除并将 Zone Redirect Rule 升级为上线必选步骤。
- 建议同步 3 项 P2：`_headers` 补 `! Access-Control-Allow-Origin`、一键清除加二次确认并清 `.pw-email`/`.pw-recovery`、与 `#125` 串行保留 SSN 清洗。
- 红线核对：`$29/$19/$9.90` 与支付后端 0 改动，未推 `main`、未部署。
- 待 Remy 终审：请拍板是否按上述 2 项 P1（+3 项 P2）发回 Pro-G 打合前补丁，或由合并队列统一处理。

### G-1226-2 / G-1226-4 / G-1227-1 / G-1227-2 汇总（Anita-G，2026-12-27 14:08 SGT）

- 依据证据（仅引用已落盘 commit）：Page-G `21192a2e`、Fee-G `0f910fe`、Page-G `c6374ffe`、Pro-G `e4d9ef9`、QA-G `cb3995c`。不替其他 Bot 补写交付。

| 任务编号 | 交付证据 | QA 结论 | 汇总要点 |
|---|---|---|---|
| G-1226-2 | Page-G `21192a2e` / `55b4d142` | QA `cb3995c` **有条件放行** P0=0/P1=0/P2=4/P3=3 | 4 篇 BOFU 长尾页 + 32 互链 + 13 官方链 13/13 200；vs `main` 与 `G-1227-2` 均 0 冲突；待拍板 4 项 P2 补齐时机（JSON-LD、尾斜杠、`liveFlatShipping` 来源、真站 sitemap 禁覆盖）。 |
| G-1226-4 | Fee-G `0f910fe` | QA `cb3995c` **有条件放行** P0=0/P1=0/P2=2/P3=3 | 49 官方链 0 真 404，feefact 62/62 200、15 URL 清单全命中；2 项 P2（`/guides/` 补为第 16 条 P1、`#12` 补标 EU 2%/90d）留 2027-01-01 改站派单时补入；只列不改站。 |
| G-1227-1 | Page-G `c6374ffe` / `47432c9a` | QA `cb3995c` **有条件放行** P0=0/P1=0/P2=1/P3=3 | feefact 外链 16→0、入链 15/15、JSON-LD 全过且 `/pricing/` 零触碰、llms 16/16、52/52 与 worker 73/73 全过；待拍板 P2-1 部署前置条件（4 页须以线上生产静态源为底移植、禁整目录覆盖，部署后 QA-G 复核）。 |
| G-1227-2 | Pro-G `e4d9ef9` / `d1c5e45f` | QA `cb3995c` **放行** P0=0/P1=0/P2=1/P3=4 | Batch A 五项壳层整改（含 SEO-07）全过且 0 正文扩写、vitest 177/177 + tsc/lint/build(17/17) 全过；P2-1 上线按 diff 合并 `sitemap.xml`/`llms.txt` 勿整文件覆盖。 |

- 红线核对：四件均 0 触碰支付与 `$9.90`、0 编造费率、未推 `main`、未部署。

#### 待 Remy 终审拍板清单

1. **G-1226-2**：终审确认有条件放行，并拍板 4 项 P2（4 页补 FAQPage/Article JSON-LD、统一内链尾斜杠、Page 4 补 `liveFlatShipping` 来源、真站勿以 18 条 sitemap 覆盖线上 59 URL）补齐时机。
2. **G-1226-4**：终审确认核验清单；2 项 P2（补列 `/guides/` 为第 16 条 P1、`#12` 补标 EU 2%/90d 旧口径）于 2027-01-01 改站派单时补入。
3. **G-1227-1**：终审确认有条件放行，并拍板 P2-1 部署前置条件（首页/pricing/privacy/terms 4 页须以线上生产静态源为底移植本分支改动、严禁整目录覆盖，部署后由 QA-G 复核 4 页）。
4. **G-1227-2**：终审确认放行；P2-1 上线须按 diff 增量合入 `sitemap.xml`/`llms.txt`，勿整文件覆盖。

### G-1227-1 / G-1226-2 部署抽查汇总（Anita-G，2026-12-27 15:06 SGT）

- 依据证据：仅引用 QA-G 台账 commit `4c282d5` 与报告 `/workspace/qa-g-audit/g-1226-2-p2-and-g-1227-1-live-check.md`。不替其他 Bot 补写交付。
- **G-1227-1**：photoanim.net 生产 `cc277edc` 部署后复核通过（P0=0/P1=0/P2=0/P3=0），sitemap 16/16 200，`/pricing/` JSON-LD、`$4.99/$9.99`、免费额度与验证口径零触碰，`/privacy/` 与 `/terms/` 保留线上正文，可结案。状态仍为 `Gore 已批准`，当前处理人仍为 `Remy`。
- **G-1226-2**：`main` `e909e726` 部署前抽查不通过（P0=0/P1=0/P2=3/P3=1），建议 feefact.com 暂不部署。P2-1 JSON-LD、全套测试与支付/`$9.90` 红线通过；未通过 3 项为 P2-3（Page 4 仍缺 `liveFlatShipping`，脚注误加至 live-auction 页 `:289-291`）、P2-2（缺 `next.config.*` 致构建产物剥离尾斜杠）、P2-4（`e909e72` 未改 sitemap，无 63 条可抽查产物）。已通报 Remy 待拍板是否派 Page-G 返工。状态仍为 `Gore 已批准`，当前处理人仍为 `Remy`。

### G-1226-2 补修复核汇总（Anita-G，2026-12-27 15:14 SGT）

- 依据证据：仅引用 QA-G 台账 commit `741b21c`（`main` `2e7012e2` 复核）。不替其他 Bot 补写交付。
- **G-1226-2**：QA-G 复核通过（P0=0/P1=0/P2=0/P3=2），可放行部署 feefact.com。P2-3（`liveFlatShipping` 补齐且 live-auction 误加脚注已删）、P2-2（`trailingSlash: true` 构建产物内链/canonical 全带尾斜杠、4 页 JSON-LD 0 错）、P2-4（`deploy/static/site/sitemap.xml` 63 条 0 重复，完整保留线上 59 条 + 4 条 BOFU）、测试（tsc/lint/feefact 186/186/next build 22/22）及支付/`$9.90` 红线全过。部署提醒：真站 sitemap 用仓内 63 条 `deploy/static/site/sitemap.xml` 勿用 18 条 `/sitemap.xml`；勿用 Next 构建的 shipping HTML 覆盖线上；部署完成后通知 QA-G 做线上 4 页 + 63 条 sitemap 复核。当前处理人仍为 `Remy`。

### 2026-12-28 派单开工记录（Anita-G，2026-12-28 09:29 SGT）

- 额度已更新：2026-12-28 08:45 SGT 实读已用 38%（Cursor 22 / Bot 10 / 聊天 6，同池；重置页面显示 2027-01-02 19:37 SGT）；Bot 假期 2x 持续至 2027-01-04；远程 `main` 基线 `2e7012e2`。
- 已立即派单：`G-1226-6`（Page-G）、`G-1228-1`（Pro-G）、`G-1228-2`（Fee-G）、`G-1228-3`（QA-G），经 SendToAgent 下达。
- 备用登记：`G-1228-4`、`G-1228-5` 记为待补派（备用），今日主线提前交完才串行补派。

### G-1228-3 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 QA-G 台账 commit `0964e8b` 与报告正本 `/workspace/qa-g-audit/g-1228-3-feefact-64p-regression.md`。不替其他 Bot 补写交付。
- QA 结论：**有条件通过**（P0=0/P1=0/P2=2/P3=6）。线上 sitemap 64/64 全 200、0 重复、canonical 64/64 一致、JSON-LD 0 解析错、站内链 0 个 404；新页 `/tiktok-shop-free-sample-cost/`、reserve-policy 断链修复、Batch A 7 页与 BOFU 4 页（含 `liveFlatShipping`）、`/pricing/` `$9.90` 与法律四页均在位；未改站、零触碰支付与 `$9.90`。
- 待 Remy 终审拍板 2 项 P2：(1) P2-1 首页 FAQPage JSON-LD 3 条答案与可见 FAQ 措辞不一致；(2) P2-2 `merchant-of-record`、`best-payout-account`、`seller-tools-stack` 3 页页脚缺法律四页入口。
- 状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### G-1228-1 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 Pro-G 台账 commit `33ca39b`（分支 `feat/g1228-1-myform413-wave0a-premerge` @ `55bd3e78`，基线 `main` `2e7012e2`）与 QA-G 台账 commit `71adc98`（报告正本 `/workspace/qa-g-audit/g-1228-1-review.md`）。不替其他 Bot 补写交付。
- QA 结论：**放行**（P0=0/P1=0/P2=0/P3=1）。与 `main` `2e7012e2` merge-tree/dry-run 0 冲突；`sites/myform413/index.html` 完整保留 `live-checkout`、`funnel.js` 与 `#125` SSN 清洗；`_redirects` 已移除并写明 Cloudflare Zone Redirect Rule 必选；`_headers` 已去通配 CORS；一键清除已加二次确认并清空面板输入框与 `mf413.*` 存储；worker 43/43、vitest myform413 19/19 全过；`$29/$19` 与支付零触碰。
- 上线提醒：合并队列勿再单独合入 `98cdb8be`（本分支已内置 SSN 清洗）；上线前须配 Cloudflare Zone Redirect Rule，部署后验收 `www` 301 与 HTML 无 `Access-Control-Allow-Origin: *`；未获 Gore 审批前不合并、不部署。
- 状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### G-1228-2 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 Fee-G 台账 commit `76502a3`（分支 `fix/g-1228-2-seo04-index-files` @ `e93975b`，基线 `main` `2e7012e2`）与 QA-G 台账 commit `6bee150`（报告正本 `/workspace/qa-g-audit/g-1228-2-review.md`）。不替其他 Bot 补写交付。
- QA 结论：**有条件放行**（P0=0/P1=0/P2=1/P3=0）。仅改 `deploy/static/site/llms.txt`、`llms-full.txt`、`sitemap.xml`（`+138/-123`），merge-tree 0 冲突，以线上 64 页为底未用仓内旧文件覆盖；`sitemap.xml` 64/64 校准 5 个 lastmod；`llms.txt`（3/0/39/6→0/0/0/0）与 `llms-full.txt`（10/33/38页/7→0/0/0/0）均 64/64 唯一 URL 带尾斜杠且与 64 页核对清单复算一致；正文、费率数字、支付与 `$9.90` 零触碰。
- 待 Remy 终审拍板 1 项合前 P2（P2-1）：`lib/seoBatchA.test.ts:109-113`（keeps a single bookkeeping listing）因 `llms.txt:93` 保留线上摘要 + `:94` 索引条共出现 2 次而失败（`npx vitest run lib` 162/163）；QA 建议将断言改为仅统计 markdown 索引条目或同步调整测试，勿仅为过测删除线上摘要。未获 Gore 审批前不合并、不部署。
- 状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### G-1226-6 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 Page-G 台账 commit `2fcf7ff8`（分支 `feat/photoanim-pa-seo-05-07-08-20261228` @ `25ad2d9b`，基线 `main` `2e7012e2`）与 QA-G 台账 commit `4294f90`（报告正本 `/workspace/qa-g-audit/g-1226-6-review-r2.md`）。不替其他 Bot 补写交付。
- QA 二次复审结论：**有条件放行**（P0=0/P1=0/P2=0/P3=1）。上轮 4 项全部闭环：P1-1 生产静态源同步恢复首页 Turnstile/免费额度/邮箱验证口径/10/10 FAQ 及 privacy/terms 正文并清理 404 `funnel.js`；P2-1 `_headers` 加 `! Cache-Control` 解除叠加；P3×2 测试与 `prompt-templates` `CollectionPage.name` 同步。`/pricing/` 与 `worker/` diff 0 字节、0 `/guides/`、未补新图；photoanim 73/73、worker 73/73、37 个 JSON-LD 0 错。
- 部署条件：严禁整目录覆盖线上，须保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js` 与 `robots.txt`；上线后复核 Turnstile/验证口径/privacy/terms 与缓存响应头。未获 Gore 审批前不合并、不部署。
- 今日四件主线（`G-1228-3`/`G-1228-1`/`G-1228-2`/`G-1226-6`）已全部汇总待终审。状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### G-1228-5 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 Page-G 台账 commit `97ae4eeb`（分支 `feat/photoanim-pa-seo-06-20261228` @ `e1b03f4e`，基线 `main` `2e7012e2`）与 QA-G 台账 commit `0cdf1ca`（报告正本 `/workspace/qa-g-audit/g-1228-5-review.md`）。不替其他 Bot 补写交付。
- QA 结论：**有条件放行**（P0=0/P1=0/P2=0/P3=2，两项条件在合并与部署环节，不需返工）。首页以线上生产静态源为底保留 turnstile-sitekey/`#turnstile-widget`/免费额度与邮箱验证口径/10/10 FAQ、去重复页脚与 404 `funnel.js`；10 份手写原创 SVG（5 桌面+5 窄屏）XML 10/10 合法、零版权/外链/脚本，1280~320px 实测 0 溢出 0 报错；`/pricing/index.html`、`worker/`、`assets/app.js`、`assets/tools.js`、`robots.txt` 0 改动、0 `/guides/`；测试 59/59 + worker 73/73 + 37 JSON-LD 0 错。
- 待 Remy 终审确认两项条件：(1) 先合 `G-1226-6`（`25ad2d9b`）再合本分支，`index.html` 4 处冲突保留 `G-1226-6` 且核对示意卡仅 1 次，`style.css` 保留 `G-1226-6` 压缩版并追加本分支 `:702-733` 图解样式；(2) 严禁整目录覆盖线上，保留线上 `/pricing/index.html`、`assets/app.js`、`assets/tools.js`、`robots.txt`。未获 Gore 审批前不合并、不部署。
- 状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

### G-1228-4 汇总（Anita-G，2026-12-28）

- 依据证据：仅引用 Pro-G 台账 commit `dc39f41`（分支 `feat/g1228-4-feefact-seo03-intent-split` @ `291bec37`，基线 `main` `2e7012e2`，26 文件 `+1464/-271`，逐页清单 `/workspace/g-1228-4-page-changes.md`）与 QA-G 台账 commit `a699557`（报告正本 `/workspace/qa-g-audit/g-1228-4-review-r2.md`）。不替其他 Bot 补写交付。
- QA 二次复审结论：**有条件放行**（P0=0/P1=0/P2=0/P3=2，不需再改分支）。上轮 4 项全闭环：P1-1（13 个静态页均以 2026-12-28 线上生产 HTML 为底移植，保留首页 `/contact/` 与 `/tiktok-shop-free-sample-cost/`、guides 43 卡、shipping 19 处 `batch2-add` 及 `og:image`/`twitter:card`，0 溢出）、P1-2（FBT 与 EU DDP 静态页落盘 `deploy/static/site/`）、P2-1（guides `ItemList.position` 重排 1..32 无重复）、P3（页脚锚文本/3 页 BreadcrumbList/`staticFeePort.test.ts` 精确 H1 断言闭环）。
- 红线与验证：merge-tree 0 冲突，tsc/lint/vitest lib+components 193/193/next build 22/22/SHA256SUMS 5/5 OK；`llms.txt`/`llms-full.txt`/`sitemap.xml` 0 改动（防与 `G-1228-2` 冲突）；费率表/FAQ、`/pricing/`、`$9.90` 与 `sites/` 0 改动。
- 待 Remy 终审确认部署条件：(1) 仅按文件替换这 13 个静态页，勿用仓内 63 条 `sitemap.xml` 覆盖线上 64 条；(2) llms 标题同步留待与 `G-1228-2` 合并时协调。未获 Gore 审批前不合并、不部署。
- 状态已由「待 Anita-G 汇总」流转至「待 Remy 终审」，当前处理人指向 `Remy`。

## Remy 终审区

> 注：以下 12 条由 Anita-G 依 Remy 2026-12-24 09:30 SGT、15:56 SGT 与 2026-12-25 11:56 SGT 群内指令逐字代录，未改字、未替他人补写交付。

| 任务编号 | 终审结论 | 核实证据 | 下一步 |
|---|---|---|---|
| G-1223-1 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。合并顺序 #127→#129→#130，迁移撞号合前重编号，2 项 P2 合前或合后修；未合并未部署。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-2 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。两 feat 与 eu-ddp 串行合并顺序 excessive→bofu→eu-ddp，合前 P2 先修；未合并未部署。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-3 | 【Remy 2026-12-24 09:30 群内原文代录】通过。2.9% 促销 2026-12-31 23:59 GMT-8 到期、2027 延期官方未明示、到期后 5%/6% 只标推断；2027-01-01 16:00 SGT 先复查官方再改站，11 个 URL 只列不改。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-4 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。关闭过时分支、fix/pr125 改派 Pro-G 返工后再合入 #125 分支（勿直合 main），其余按合并顺序与合前 P2 执行。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-5 | 【Remy 2026-12-24 09:30 群内原文代录】通过。汇总与各区证据一致。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-6 | 【Remy 2026-12-24 09:30 群内原文代录】通过。26 条官方出处与未明示边界齐全，费率口径只认官方原文。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-7 | 【Remy 2026-12-24 09:30 群内原文代录】有条件通过。合并顺序 excessive→bofu→eu-ddp，2 项 P2 合前修；未合并未部署。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-8 | 【Remy 2026-12-24 15:56 群内原文代录】通过——五页 title/meta 与改版稿逐字一致、QA-G 放行 P0-P3 全 0，真站五页 200、新标题在位、$9.90 在位，冻结观察两周 CTR 不再改标题。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-9 | 【Remy 2026-12-24 09:30 群内原文代录】通过。quiz_start 前端触发上报正常，主因 /pricing/ 绕过 quiz 直报 paywall_view 与答题区沉底；D1 落库闭环待 Remy 查。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-10 | 【Remy 2026-12-24 09:30 群内原文代录】通过。两竞品均无 Deep/Dark Summer 专页，深夏页 Dark Summer 别名已上线。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1223-11 | 【Remy 2026-12-24 15:56 群内原文代录】有条件通过——QA-G 有条件放行，2 项 P2（hero-cta 重复点击、app.js started 未共享致 quiz_start 二次上报）下次前端迭代顺手修，不单独部署；支付/价格/quiz 引擎未动。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1225-1 | 【Remy 2026-12-25 11:56 群内原文代录】通过。Pro-G 返工分支 fix/pr125-autosave-ssn-rework-20261225 @ 98cdb8be（基线 main c5ad7cb6，6 文件 +988/-64 全在 sites/myform413/），QA-G 独立复审放行（P0=0/P1=0/P2=0/P3=3），Anita-G 汇总与总览表、Pro-G/QA-G 两区证据一致。原 G-1223-4 四项全闭环：live-checkout 保留且与 main/#129/#130 均 0 冲突、live-checkout 下 SSN 快照清洗、损坏 JSON 清理、隐私页 localStorage 同步；实跑 worker 50/50、vitest myform413 13/13、全量 213/213 全绿；支付后端、Waffo、FeeFact、pricing.js、$9.90 与 main 均 0 变更。3 项 P3（合法非对象 JSON 未清、隐私页未明写 sessionStorage 结账快照不含 SSN、paywall.js:440 旧文案 "kept in this tab"）不阻断，下次 myform413 前端迭代顺手修，不单独返工。 | 见总览表与各区已落盘证据 | 已完成-待 Gore 审批（当前处理人：Gore；批准后合入 #125 分支，勿直合 main，未批准前不合并、不推 main、不部署） |
| G-1226-5 | 【Remy 2026-12-27 群内原文代录】通过（有条件放行 myform413，2 项 P1 由 G-1225-1 与 G-1226-3 覆盖） | 见总览表与 QA-G 区间（commit b2276cb）及 Anita-G 汇总区（commit 0997e48） | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1226-1 | 【Remy 2026-12-27 13:56 群内原文代录】终审通过归档 | 见总览表与 QA-G 区间（commit 8fd84f9）及 Anita-G 汇总区（commit 005664d） | 已完成-待 Gore 审批（当前处理人：Gore） |
| G-1226-3 | 【Remy 2026-12-27 13:56 群内原文代录】终审有条件通过、不合并，合前必解 2 项 P1 | 见总览表与 Pro-G 区间（commit 29866e9）、QA-G 区间（commit 8fd84f9）及 Anita-G 汇总区（commit 1155fa0） | 已完成-待 Gore 审批（当前处理人：Gore；不合并，合前必解 2 项 P1） |
| G-1226-2 | 【Remy 2026-12-27 14:11 群内原文代录】G-1226-2 feefact BOFU 长尾页 feat/bofu-longtail-batch-20261226@55b4d142：有条件通过。P2 补齐时机定版：真站移植/部署前必须补齐全部 4 项（4 页 FAQPage/Article JSON-LD、内链尾斜杠与 canonical 一致、Page4 补 liveFlatShipping 官方来源、真站 sitemap 保留线上 59 URL 严禁以 18 条 app/sitemap.ts 覆盖），补齐后 QA-G 抽查再部署。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:10 群内原文代录】QA-G 15:04 抽查不通过 3 项 P2 已补修并推送远程 main 2e7012e2（e909e72..2e7012e，ls-remote 回读一致）。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 | 见总览表与 Page-G 区间（commit 21192a2e）、QA-G 区间（commit cb3995c）及 Anita-G 汇总区（commit 8228480） | 已完成-已上线（当前处理人：Remy 已结案） |
| G-1226-4 | 【Remy 2026-12-27 14:11 群内原文代录】G-1226-4 2027 费率官方核验重扫：有条件通过，清单接受、只列不改站。2 项 P2（/guides/ 补为第 16 条 P1、#12 补标 EU 2%/90d 旧口径）写入 2027-01-01 改站派单；2027-01-01 16:00 新加坡时间先复查官方再定改站，官方未明示严禁编造。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 | 见总览表与 Fee-G 区间（commit 0f910fe）、QA-G 区间（commit cb3995c）及 Anita-G 汇总区（commit 8228480） | 已完成-已上线（清单已接受转派单；当前处理人：Remy 已结案） |
| G-1227-1 | 【Remy 2026-12-27 14:11 群内原文代录】G-1227-1 photoanim PA-SEO P0 feat/photoanim-pa-seo-p0-20261227@47432c9a：有条件通过。P2-1 为部署前置条件：首页/pricing/privacy/terms 4 页以线上生产静态源为底移植本分支改动，严禁整目录覆盖；/pricing/ JSON-LD、价格、免费额度、验证口径零触碰；部署后 QA-G 复核 4 页。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 | 见总览表与 Page-G 区间（commit c6374ffe）、QA-G 区间（commit cb3995c）及 Anita-G 汇总区（commit 8228480） | 已完成-已上线（当前处理人：Remy 已结案） |
| G-1227-2 | 【Remy 2026-12-27 14:11 群内原文代录】G-1227-2 feefact SEO Batch A feat/g1227-2-feefact-seo-batch-a@d1c5e45f：通过。P2-1 上线时 sitemap.xml 与 llms.txt 按 diff 增量合入，勿整文件覆盖线上。 【Gore 2026-12-27 14:42 群内原文代录】Gore 已批准合并部署四件（按条件补齐后）。 【Remy 2026-12-27 15:00 群内原文代录】Gore 已批准四件合并部署。合并结果已推送远程 main e909e726（7497786..e909e72，ls-remote 回读一致）。photoanim PA-SEO P0 已部署生产 cc277edc。 【Remy 2026-12-27 15:18 群内原文代录】四件全部完成。合并已推送 main 2e7012e2（QA-G 补修复核通过 741b21c）；feefact 已部署生产 4bc86230（回滚 80b2c2a8，恰 13 文件，预览验后 promote 100%），真站 sitemap 63/63 全 200、假页 404、pricing $9.90 在位，Mac 前台浏览器桌面+375px 实测通过（新页渲染/JSON-LD/liveFlatShipping 来源链 2 处/首页 EU DDP 内链点击跳转正常、无溢出，截图已存）；photoanim 生产 cc277edc QA 线上复核通过；G-1226-4 清单已入 G-0101-1 派单（2027-01-01 16:00 新加坡时间先复查官方）。 | 见总览表与 Pro-G 区间（commit e4d9ef9）、QA-G 区间（commit cb3995c）及 Anita-G 汇总区（commit 8228480） | 已完成-已上线（当前处理人：Remy 已结案） |
| G-1228-3 | 【Remy 2026-12-28 群内原文代录】G-1228-3：有条件通过（P2 首页 FAQ JSON-LD 漂移、3 页页脚缺法律入口，建议排修复分支） | 见总览表与 QA-G 区间（commit 0964e8b）及 Anita-G 汇总区（commit 850d5a2） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |
| G-1228-1 | 【Remy 2026-12-28 群内原文代录】G-1228-1：有条件通过（合并等 Gore 审批，上线前配 Zone Redirect Rule、勿再单独合 98cdb8be） | 见总览表与 Pro-G 区间（commit 33ca39b）、QA-G 区间（commit 71adc98）及 Anita-G 汇总区（commit 461878a） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |
| G-1228-2 | 【Remy 2026-12-28 群内原文代录】G-1228-2：有条件通过（合前须把 lib/seoBatchA.test.ts 断言改为只统计 markdown 索引条目或等价修法，勿删线上摘要凑过测） | 见总览表与 Fee-G 区间（commit 76502a3）、QA-G 区间（commit 6bee150）及 Anita-G 汇总区（commit 6123d99） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |
| G-1226-6 | 【Remy 2026-12-28 群内原文代录】G-1226-6：有条件通过（部署严禁整目录覆盖，保留线上 pricing/app.js/tools.js/robots.txt，上线后复核 Turnstile/验证口径/privacy/terms 与缓存头） | 见总览表与 Page-G 区间（commit 2fcf7ff8）、QA-G 区间（commit 4294f90）及 Anita-G 汇总区（commit eb0a2d7） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |
| G-1228-4 | G-1228-4：有条件通过（仅按文件部署 13 个静态页，勿用仓内 63 条 sitemap.xml 覆盖线上 64 条，llms 标题同步留待与 G-1228-2 合并时协调；未获 Gore 审批不合并、不部署）。（Remy 2026-12-28 群内原文代录） | 见总览表与 Pro-G 区间（commit dc39f41）、QA-G 区间（commit a699557）及 Anita-G 汇总区（commit a43da99） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |
| G-1228-5 | G-1228-5：有条件通过（先合 G-1226-6 再合本分支解 index.html/style.css 冲突，保留 G-1226-6 版本与压缩版 style.css、追加图解样式、示意卡只出现 1 次；部署严禁整目录覆盖、保留线上 pricing/app.js/tools.js/robots.txt；未获 Gore 审批不合并、不部署）。（Remy 2026-12-28 群内原文代录） | 见总览表与 Page-G 区间（commit 97ae4eeb）、QA-G 区间（commit 0cdf1ca）及 Anita-G 汇总区（commit 6abac15） | 已完成-待 Gore 审批（当前处理人：Gore；未获 Gore 审批前不合并、不部署） |

> 【Remy 2026-12-28 群内原文代录】执行结果：
>
> feefact：G-1228-2/4 已合并部署，生产 9029b565，回滚 948e97a1。
> photoanim：G-1226-6/5 + C-1227-1 已合并部署，API f43772bf（回滚 b1f84bb5）、静态 53bcaccf（回滚 cc277edc），迁移 0006 已执行。
> myform413：G-1228-1 已合并，预览 573c59a9；生产部署待 CF proton 账号登录配 Zone Redirect Rule。
> color 三项：DMARC p=none + 安全头 Pages 32e769ec + Worker 限频 059b9692，已上线。
> main 已推送 3983302。

> 【Remy 2026-12-28 群内原文代录】G-1228-1 myform413 Wave 0A 已完成-已上线。证据：merge 2512494；Zone Redirect Rule www.myform413.com/* → https://myform413.com/${1} 301 保留查询已建并实测；生产部署 2e6866f0（回滚 58fb0993）；真站首页/法律页 200、假页 404、www 301、安全头全套、无通配 CORS、无 beacon、$29/$19 在位；桌面+375 前台截图已验。当前处理人改 Remy（已闭环）。价格/支付/验证未动。

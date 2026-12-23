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

- 写入确认：2026-12-23 19:28（Asia/Singapore，UTC+8），Page-G 本人确认写入（对应本次推送至 `ops/grok-shared-ledger` 的提交，短号见 `git log` 与群内汇报）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-2 | Page-G | 两 feat 分支收尾：卖家问题映射清单、合入 main 后重跑测试、P2 移动端表格提示回复 | 2026-12-23 22:00 SGT | 已交 | `feat/bofu-seller-pain-points-20261219` @ `5a17b9a6d67d6e742549ab0772cadfbbf12307ce`<br>`feat/excessive-shipping-20261219` @ `0c4c4a751ea2417906539f36019cf828be852f3b` | `bofu`：`npm test` 223/223、`tsc` 0 错、`lint` 0 警告/0 错、`next build` 16 静态页通过；`excessive`：`npm test` 216/216、`tsc` 0 错、`lint` 0 警告/0 错、`next build` 13 静态页通过（详见下方命令与对照） | 无（待 Remy 终审） | 待 Remy 终审后决定合并顺序或部署；Page-G 不推 `main`、不部署 |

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

## Fee-G 区间

- 写入确认：待 Fee-G 本人写入确认时间与 commit

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-3 | Fee-G | TikTok Shop 高价值类目 2.9% 促销 2026-12-31 到期核验；保证金基础 $1,500、直邮 $3,000 与官方原文核对；只列清单不改站 | 2026-12-23 22:00 SGT（原节点 12:00，已逾期） | 卡住 | 群内仅有摘要；官方链接、到期后口径、11 个需改 URL、保证金核对全文尚未写入台账 | 不适用；待 Fee-G 写明核验日期、官方页面与核对方法 | 全文证据未入台账，不能验收；到期后 5%/6% 若为推断必须明确标注，不能写成官方结论 | 22:00 前在本区写入全文与官方出处，再报「已写入 + G-1223-3 + commit」 |

## QA-G 区间

- 写入确认：2026-12-23 19:28 SGT（UTC+8，新加坡时间）（QA-G 本人确认写入，基于拉取基线 04732c3；本次 commit SHA 见 git 提交记录）

| 任务编号 | 负责人 Bot | 任务 | 截止时间 | 状态 | 产出链接或分支 | 测试结果 | 卡点 | 下一步 |
|---|---|---|---|---|---|---|---|---|
| G-1223-4 | QA-G | 五件复审：fix/pr125、sync/geo-mirror、#127 新头、#130 新头、两 feat 分支，并补 #129；逐件放行/不放行，只审不改 | 2026-12-23 22:00 SGT（原节点 16:30，已逾期） | 已交 | 复审全文存 Bot 共享工作区 `/workspace/qa-g-audit/g-1223-4-review.md`；逐件结论与证据见下方「QA-G｜G-1223-4 复审全文」。审查对象：`fix/pr125-autosave-ssn-revision` @ `e9df8e94`、`sync/geo-mirror-20261218` @ `e0c99162`、#127 @ `434a429d`、#130 @ `9deea696`、`feat/excessive-shipping-20261219` @ `0c4c4a75`、`feat/bofu-seller-pain-points-20261219` @ `5a17b9a6`、`feat/issue-129-async-tracking` @ `0fcc5d3b`；基线 `main` `c5ad7cb6` | 结论：fix/pr125 不放行（拦截）；sync/geo-mirror 不放行（拦截，建议关闭）；#127、#130、两条 feat（已合入 main 的新头）、#129 均有条件放行。实跑：pr125 paywall 32/32；geo-mirror staticFeePort 12/12（过期基线）；#127 worker 55/55 + site 30/30；#130 photoanim 59/59、myform413 24/24、feefact-order-notify 3/3；excessive vitest 216/216；bofu vitest 223/223；两条 feat tsc/lint/build 全过；#129 myform413 funnel 7/7、photoanim 54/54 | QA 本身无卡点。待 Remy 终审。合前条件：两条 feat 互有 3 文件冲突须先后合并；#127/#129/#130 在 schema.sql 冲突且 #127/#129 同占 photoanim 迁移 0003，须定序重编号 | 待 Remy 终审；两条 feat 按顺序合并后由 QA-G 复核最终 deploy/static 与移动端；#127/#129/#130 合并后做联合回归 |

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

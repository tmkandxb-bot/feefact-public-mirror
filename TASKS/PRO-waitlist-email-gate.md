# Task PRO-waitlist-email-gate — 计算器 Pro 等待名单

## Remy 原话（2026-12-08）

> 新任务：feefact 加邮箱收集，按 Hubfluence 模式先收邮箱再卖。要求：1）计算器基础结果保持免费、不设门槛；2）看完整结算明细（逐行 breakdown）时要留邮箱，邮箱进 Pro 等待名单（已有名单机制就复用，没有就先提案再做）；3）留邮箱后引导到 Pro $9.90/月；4）费率数字一律不改，只动邮箱收集相关代码；5）做完先过 QA 与 Fee Watcher，报新头，不合并，等 Remy 终审。先确认收到并给排期。

## Remy 补充确认原话（2026-12-08）

> 「两件都定了：1）等待名单存 feefact-api 现有 KV：新建 POST /api/waitlist，邮箱存进 feefact-api 已在用的 KV（webhook 事件与权益查询都在用它），按邮箱做 key，存邮箱、来源、时间。不用新开 D1，不用 Resend Audience，不复用 /api/alerts（那是费率提醒登记，目的不同，不能混）。范围只改仓库 Next.js 计算器（BatchSkuProfit 与 Calculator 明细），基础汇总免费、展开完整逐行 breakdown 留邮箱，留完引导 Pro $9.90/月；src/live-calculator/ 里的线上脚本不用手改，走正常构建部署同步。2）验证码那句是两件任务串了：photoanim 的 send-code/verify-code 两步接口只属于 photoanim 邮箱验证码那件，feefact 等待名单不要验证码，留邮箱即解锁，不引入 photoanim 的接口。photoanim 那件仍等它自己的新头，别混在一起。按这个出提案和 PR，QA 与 Fee Watcher 照旧，不合并，等 Remy 终审。」

## Remy 最终更正原话（2026-12-08）

> 等待名单两件纠正+定稿：①存哪里：不新建后端，直接复用已上线的 POST https://feefact.com/api/waitlist（独立 waitlist Worker、KV 存储，字段 {email, source}，定价页表单已在调它）；前端按环境变量配接口地址。之前说的『新建 POST /api/waitlist 存 feefact-api KV』作废，以这条为准，PR 里不要再附新建接口的契约。②验证码：feefact 等待名单不要验证码，留邮箱即解锁，不加两步验证、不补发信地址；PR 只做仓库前端接线（基础结果免费、看完整逐行 breakdown 留邮箱、留完引导 Pro $9.90/月），不改费率、不动 live 脚本。另外 photoanim 验证码那件：接口做法 12 月 8 日派单时已定（POST /api/send-code 发 6 位码 + POST /api/verify-code 核对，Resend 从 verify@photoanim.net 发，D1 存哈希+过期，只认主流大厂邮箱），不用再等决定，直接按方案做，做完过 QA 与 Fee Watcher 报新头，不合并。两件分开。

以最终更正为准；PhotoAnim 验证码属于独立任务，不在本任务范围内。

## 范围

- 只改 Next.js 的 `BatchSkuProfit` 与 `Calculator` 的邮箱收集流程；不改费率数字，不手改 `src/live-calculator/`。
- 复用已上线的 `POST https://feefact.com/api/waitlist`，提交 `{email, source}`；可通过 `NEXT_PUBLIC_WAITLIST_URL` 覆盖完整地址。不新建后端，不改 Worker 或存储，不加验证码、两步验证或发信地址。

## 验收

- 基础汇总无需邮箱；完整逐行明细在邮箱成功提交后解锁，失败时不解锁，不要求验证码。解锁后引导至 Pro $9.90/月。
- QA 验证前端接线和解锁流程，Fee Watcher 确认费率未变；通过后报新头，不合并，等 Remy 终审。

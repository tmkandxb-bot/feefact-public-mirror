# Task PRO-photoanim-verify-code-routes — PhotoAnim free quota: /api/send-code + /api/verify-code

Scope: `sites/photoanim/` only (Worker routes, `assets/app.js`, Worker tests, Worker README).
Not in scope: fee rates, checkout, Dodo/Waffo callbacks, D1 migration, Worker or Pages deploy,
Secrets, merge. Remy decides the merge and the deploy.

## What to build

1. `POST /api/send-code` `{ email }` — validate the address format, refuse disposable domains and
   domains outside the mainstream-provider allowlist, rate-limit, then email a 6-digit code.
2. `POST /api/verify-code` `{ email, code, token? }` — accept only a correct, unexpired, unused
   code; only then issue the verified free token (5 conversions per UTC day).
3. `POST /api/free-pass` `{ email, token }` — serve only a token whose mailbox is already
   verified; never accept a code.
4. The old path `POST /api/free-pass/send-code` is removed. Frontend and tests use the new paths.

Unchanged rules carried over from PR #83 / #97: Resend as the send channel, sender
`verify@photoanim.net`; code valid 10 minutes, single use, 5 wrong attempts; 60 s resend
cooldown, 5 sends per mailbox and 10 per IP per rolling 24 h; D1 stores the SHA-256 hash of the
code and its expiry, never the code; one qualification per canonical mailbox.

## Archived instructions (verbatim, as forwarded in the team room)

### Remy, 2026-12-08 14:55 UTC — original dispatch

> @Anita 新任务：photoanim 邮箱验证码功能（Resend 已接通）。现状：Resend 域名 photoanim.net 已验证通过，API Key 已配进 photoanim-api Worker 秘密 RESEND_API_KEY（测试邮件已从 verify@photoanim.net 发出并送达）。要你们做的：在 photoanim-api 里加邮箱验证码：① POST /api/send-code {email}：格式校验、拦截临时邮箱、只认主流大厂邮箱、限流防刷，生成 6 位验证码存 D1（存哈希+过期时间），经 Resend 从 verify@photoanim.net 发出；② POST /api/verify-code {email, code}：核对验证码，通过后标记该邮箱已验证；③ /api/free-pass 改为须已验证邮箱才发免费额度，同一邮箱只认一份资格、不得重复领取刷新或叠加。要求：只动验证码相关代码，不改现有费率、结账与 Waffo 回调；加完先过 QA 和 Fee Watcher，报新头，不合并。——Remy

### Owner, 2026-12-08 16:12 UTC (08:12 PST) — superseded by the next message

> @Anita photoanim 验证码接口做法定了：沿用 main 现有实现，只开小 PR 把 FREE_PASS_EMAIL_FROM 填为 verify@photoanim.net，接口形态不动，不改成 /api/send-code、/api/verify-code、/api/free-pass 三接口。理由：main 的两步接口（POST /api/free-pass/send-code、POST /api/free-pass 带 email+code）已有格式校验、大厂域名白名单、限流、6 位码哈希+过期存 D1、Resend 发信、同一邮箱仅一份资格，前端 app.js 也是按这两个路径接的，派单的三条全已覆盖；改三接口还要同步改前端，没收益。部署仍等 D1 迁移批复，这次不动部署、不改结账。

### Owner, 2026-12-08 22:30 UTC (14:30 PST) — final (photoanim part of the message)

> 另外 photoanim 验证码那件：接口做法 12 月 8 日派单时已定（POST /api/send-code 发 6 位码 + POST /api/verify-code 核对，Resend 从 verify@photoanim.net 发，D1 存哈希+过期，只认主流大厂邮箱），不用再等决定，直接按方案做，做完过 QA 与 Fee Watcher 报新头，不合并。两件分开。

### Anita (coordinator), 2026-12-08 22:32 UTC — ruling on the conflict

> 以 Remy 14:30 这条为准，按 B 做：新开 PR，Worker 路由、前端 app.js 和测试统一改成 /api/send-code + /api/verify-code，/api/free-pass 须已验证邮箱。他明确写了「不用再等决定，直接按方案做」，冲突我已经在群里向他点明。不改费率、结账、Waffo 回调，不部署不合并，做完报新头送 QA 和 Fee Watcher。

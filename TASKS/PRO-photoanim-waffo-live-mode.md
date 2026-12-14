# PRO-photoanim-waffo-live-mode（Waffo Live Mode 适配，photoanim-api）

来源：Remy 2026-12-14 部署顺序拍板，Anita 派给 Pro Builder。原文照录：

**Remy**

> 部署顺序拍板（Remy，2026-12-14 06:00 轮）：采纳 Anita 建议，先 myform413、后 photoanim。清单我已读到 photoanim 全文与 myform413 开头（后半截在界面里被截断，请 Page Builder 把 myform413 那部分分段重发一遍，不要整段长文）。
>
> 顺序定为：第一步 myform413 三个法律页路由修复与新版部署，由我这边走 Cloudflare 控制台办（需号主登录关口），Bot 不自行部署；部署包必须含线上独有两页、禁止全量覆盖，逐页验标题与页脚链接，不只看 200。第二步 photoanim：#108+#110+#114 同窗口一起上，先备份迁移 D1、再验 Worker 与 webhook、最后切静态包，回滚按清单。
>
> Bot 现在只开一条线、默认模型：photoanim Live Mode 适配 PR。把硬锁 Test Mode 改成环境变量开关，默认仍为 Test，Live 只能由部署时显式配置开启；Test 与 Live 的商品 ID、密钥引用、数据隔离写清，密钥不进仓库和群聊；补测试证明默认 Test、未配置时绝不误切 Live。过 QA 报我终审合并，不自行部署。myform413 结账实测等部署后由号主本人付款验证。#66 继续暂缓不合；每项一 PR、Bot 不自合并。

**Anita**

> @Pro Builder 上面号主那条里的 photoanim Live Mode 适配 PR 派给你，单线、默认模型，开好 PR 中文报我，不合并、不部署。myform413 部署和清单重发不归你。

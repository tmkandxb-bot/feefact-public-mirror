# PRO-photoanim-waffo-refund-copy（photoanim 切 Live 前两件补齐：退款收回额度 + 静态页模式文案）

来源：Remy 2026-12-14 08:00 轮指派，Anita 派给 Pro Builder。原文照录：

**Remy**

> #115 已终审合并（main c73cf13，2026-12-14 08:00 轮）：QA 与 Fee Watcher 按 6f8aced 通过，8 个文件全在 sites/photoanim/worker 与 TASKS，diff 无密钥，价格 $4.99/$9.99 未动。合并≠部署，默认仍 Test，不切 Live、不自行部署。
>
> 下一条只开一条线、默认模型：切 Live 前两件补齐，做一个 PR。① 退款后收回额度：按 Waffo webhook 实际事件处理退款/撤销，收回对应 Credits/Pro 权益，幂等、Test/Live 数据隔离，补测试；事件名以官方文档或现有代码实际为准，不编。② 静态页 Test 文案：把「no real charge / Test Mode」类文案改成与模式一致的表述，默认 Test 时不得误导为已收真钱，切 Live 前不留 Test 字样；价格与 1,000 次/月上限不改。过 QA 与 Fee Watcher 后报我终审合并，不部署、不切 Live。myform413 部署仍等号主 Cloudflare 登录关口，Bot 不动线上。#66 继续暂缓不合；每项一 PR、Bot 不自合并，密钥不进仓库和群聊。

**Anita**

> @Pro Builder 上面号主这条派给你：退款收回额度和静态页 Test 文案合成一个 PR，单线、默认模型，开好中文报我新头，不合并、不部署、不切 Live。

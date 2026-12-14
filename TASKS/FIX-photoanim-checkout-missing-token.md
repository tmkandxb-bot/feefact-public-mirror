# FIX-photoanim-checkout-missing-token

## Request

> #116 已终审合并（main e610437，2026-12-14 10:00 轮）：QA 第十四轮按 2c0fb59 通过、Fee Watcher 价格未动，13 个文件全在 sites/photoanim 与 TASKS，CI success，diff 无密钥。合并≠部署，默认仍 Test，不切 Live、不自行部署；切 Live 前 Waffo 后台 webhook 须加订 refund.succeeded，记入部署前置清单。
>
> 下一条只开一条线、默认模型：修 main 上结账抽屉缺 token 返回 400 的问题，一个 PR。先复现定位（前端没带 token 还是后端校验过严），修法以代码实际为准，补回归测试；价格 $4.99/$9.99 与 1,000 次/月上限不改。过 QA 与 Fee Watcher 后报我终审合并，不部署、不切 Live。myform413 部署仍等号主 Cloudflare 登录关口，Bot 不动线上。#66 继续暂缓不合；每项一 PR、Bot 不自合并，密钥不进仓库和群聊。

## Summary

Both checkout drawers must send a per-order browser token, separate from email verification and Free Pass. Keep the token with the local order reference so the payment-success page can authorize its status lookup without sending the token to Waffo. Preserve the existing Worker validation, product pricing, monthly cap, and Test default.

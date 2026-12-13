# PRO-photoanim-waffo-prompt-sift（Waffo 审核任务三，photoanim-api）

来源：王力军 2026-12-12 群内派单（Anita 分给 Pro Builder），原文照录：

> 任务三（photoanim-api）：接入 Waffo Prompt Sift 内容安全检测，端点 https://api.waffo.ai/v1/actions/verification/scan-prompt，文档 https://docs.waffo.ai/api-reference/endpoints/content-safety/scan-prompt 。要求：生成前扫描（用户有文字输入扫输入，生成出的提示词交付前扫输出），只有 action=allow 才放行，review/block 给友好提示；每次转换记录保存检测返回的 requestId 以便审核抽查；密钥用现有 Waffo API Key 环境变量，不硬编码。另：给 waffotester@gmail.com 开通最高权益测试账号（审核要求）；Pro 每月 1,000 次封顶补上；结账切 Waffo 上面两个商品 ID，webhook 处理 order.completed 与 subscription.activated/payment_succeeded，验签用原始 body。

商品（同一派单）：

> PhotoAnim 店 STO_6xYJ8IRsLWPjiqVGFqDqmJ（slug photoanim）；Credits (200) PROD_5VD5zOHIJafp56MQjjzjD3，$4.99 一次性；Pro Monthly PROD_69F9bpRSDjxjPhIEMZJWwg，$9.99/月。

约束：每项一个 PR，中文说明改了什么、怎么验的；部署等王力军指令，不自行上线，不自合并。2026-12-13 补充：PR #108（条款/退款/页脚）须与本任务结账切换一起上线。

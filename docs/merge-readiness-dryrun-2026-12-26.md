# G-1226-1｜12 件合并就绪度干跑报告

- 执行：Anita-G 干跑（只读 / 本地临时目录）
- 时间：2026-12-26 09:32–09:40 SGT（UTC+8）
- 仓库：`tmkandxb-bot/feefact-public-mirror`
- 临时克隆：`/tmp/g1226-1-dryrun`（报告写完后删除）
- 基线：`origin/main` = `c5ad7cb62343ce6597082ca77ddd921257cf9add`
- 纪律：未合并进 `main`，未推 `main`，未推任何远端分支，未部署，未改支付链路，未改 `$9.90`。下文所有本地 commit 只存在于临时克隆，不是远端交付。

## 结论先行

三条合并轨道都可以在本地干跑完成，但都还不能直接合。全部 12 件仍是「已完成-待 Gore 审批」，未获 Gore 批准前不合并、不推 `main`、不部署。

| 轨道 | 顺序 | 干跑冲突 | 就绪判断 |
|---|---|---|---|
| 1 feefact 内容 | excessive → bofu → eu-ddp | 第 1 步 0 冲突；第 2 步 3 文件 / 5 个冲突块；第 3 步 1 文件 / 3 个冲突块 | 可按并集手工解。解完后 `npm test` 233/233、`tsc --noEmit` 0 错、`next lint` 0 警 0 错、`next build` 17/17。合前仍须处理 Remy 要求的 2 项 P2（Scenario B/C 差 €0.01；FBT 表 ScrollHint 在按 excessive 先合后已保留） |
| 2 后端 | #127 → #129 → #130 | 第 1 步 0 冲突；第 2 步 1 文件 `sites/photoanim/worker/schema.sql`；第 3 步 3 文件 | 冲突均可并集保留双方新增表。photoanim 迁移 `0003` 撞号，合前必须把 #129 的 `0003_funnel_events.sql` 重编号为 `0004`。#130 的 `0005` 可保持 |
| 3 myform413 #125 | 返工 `98cdb8be` 合入 #125 分支 | 返工对 `main`、对 track2 合成结果、对 #127/#129/#130 均为 0 冲突；返工对 #125 分支 3 文件冲突 | #125 的 PR 头就是 `e9df8e94`。三路合并若冲突块取旧分支侧，或使用 `-X ours`，会把 `live-checkout` 退回 `free-launch`。`-X theirs` 保住了 `live-checkout`，但把旧测试重复拼进 `paywall-tests.js`（相对返工 +552 行）。正确做法：3 个冲突文件整文件取返工侧，结果树等于返工树 `9d8d2136`，`live-checkout` 保留。禁止直合 `main` |

## 1. 远端身份核对

`git ls-remote` 实测（干跑结束前再次核对，远端未变）：

| 引用 | SHA |
|---|---|
| `refs/heads/main` | `c5ad7cb62343ce6597082ca77ddd921257cf9add` |
| `refs/heads/feat/excessive-shipping-20261219` | `0c4c4a751ea2417906539f36019cf828be852f3b` |
| `refs/heads/feat/bofu-seller-pain-points-20261219` | `5a17b9a6d67d6e742549ab0772cadfbbf12307ce` |
| `refs/heads/feat/eu-ddp-customs-20261223` | `b53107044c3e72f23461ce97d0ea9592cd97354f` |
| `refs/heads/devin/1797482137-photoanim-credit-ledger-rollback`（PR #127 头） | `434a429d6d95c9851a2eb26c9f2cb72080e83067` |
| `refs/heads/feat/issue-129-async-tracking`（#129 新实现） | `0fcc5d3b90f1e54db764c44977e0ede872a29ebe` |
| `refs/heads/devin/1797482483-funnel-events`（PR #129 当前头，旧实现） | `0524f0ae16702a25781c5fc9870314cdde7b50cf` |
| `refs/heads/devin/1797483119-order-email-notifications`（PR #130 头） | `9deea69687e3fc01698fc7b5d4f39cf3f7783d7c` |
| `refs/pull/125/head` | `e9df8e9419f46627dc761a0b294e5d8265e745d1` |
| `refs/heads/fix/pr125-autosave-ssn-revision` | `e9df8e9419f46627dc761a0b294e5d8265e745d1` |
| `refs/heads/devin/1797482077-myform413-autosave` | `e9df8e9419f46627dc761a0b294e5d8265e745d1` |
| `refs/heads/fix/pr125-autosave-ssn-rework-20261225` | `98cdb8be45f8217ffd327f3769fc9191ca9796bd` |
| `refs/heads/sync/geo-mirror-20261218` | `e0c9916249803b078fe4027905aa8046ad0d104f` |

GitHub API 只读结果：

- PR #125 打开未合并。`head.ref` = `devin/1797482077-myform413-autosave`，`head.sha` = `e9df8e94...`。因此 **#125 分支就是 `devin/1797482077-myform413-autosave`，且 `fix/pr125-autosave-ssn-revision` 指向同一提交 `e9df8e94`**。没有第三个不同的 #125 头。
- PR #127 打开未合并，头 `devin/1797482137-photoanim-credit-ledger-rollback` @ `434a429d`。
- PR #129 打开未合并，头仍是旧分支 `devin/1797482483-funnel-events` @ `0524f0ae`，**不是**新实现 `feat/issue-129-async-tracking` @ `0fcc5d3b`。合并 #129 新实现前，不能把 PR #129 当前头当成交付头。
- PR #130 打开未合并，头 `devin/1797483119-order-email-notifications` @ `9deea696`。

相对 `main` 的落后/领先（`git rev-list --left-right --count origin/main...branch`，左=落后，右=领先）：

| 分支 | 落后 | 领先 | 与 main 的 merge-base |
|---|---:|---:|---|
| excessive `0c4c4a75` | 0 | 2 | `c5ad7cb6` |
| bofu `5a17b9a6` | 0 | 2 | `c5ad7cb6` |
| eu-ddp `b5310704` | 0 | 1 | `c5ad7cb6` |
| #127 `434a429d` | 18 | 7 | `b7fd0a3f` |
| #129 新 `0fcc5d3b` | 0 | 2 | `c5ad7cb6` |
| #130 `9deea696` | 18 | 3 | `b7fd0a3f` |
| 返工 `98cdb8be` | 0 | 1 | `c5ad7cb6` |
| 旧 #125 `e9df8e94` | 18 | 18 | `b7fd0a3f` |
| geo-mirror `e0c99162` | 13 | 2 | `e58f251f` |
| 旧 #129 `0524f0ae` | 18 | 6 | `b7fd0a3f` |

## 2. 轨道 1：excessive → bofu → eu-ddp

本地分支 `dryrun/track1`，从 `origin/main` 起步。命令均为 `git merge --no-commit --no-ff`，冲突解开后才在本地提交，便于下一步。

### 2.1 第 1 步：合入 excessive `0c4c4a75`

```
git checkout -B dryrun/track1 origin/main
git merge --no-commit --no-ff origin/feat/excessive-shipping-20261219
```

结果：退出码 0。`Automatic merge went well; stopped before committing as requested`。

变更 4 文件，`+230/-9`：

- `app/tiktok-shop-referral-fee/page.tsx`
- `app/tiktok-shop-shipping-fees/page.tsx`
- `lib/shipping.test.ts`（新增）
- `lib/shipping.ts`

`git merge-tree --write-tree origin/main origin/feat/excessive-shipping-20261219` 退出码 0，树 `22ba7cd97f4559f4583d971f96c34120aee42375`。

本地提交 `bde28dd4bb552c689f7a646109bb14592b405c81`，父提交 `c5ad7cb6` + `0c4c4a75`。

### 2.2 第 2 步：再合 bofu `5a17b9a6`

```
git merge --no-commit --no-ff origin/feat/bofu-seller-pain-points-20261219
```

结果：退出码 1。

```
Auto-merging app/tiktok-shop-shipping-fees/page.tsx
CONFLICT (content): Merge conflict in app/tiktok-shop-shipping-fees/page.tsx
Auto-merging lib/shipping.test.ts
CONFLICT (add/add): Merge conflict in lib/shipping.test.ts
Auto-merging lib/shipping.ts
CONFLICT (content): Merge conflict in lib/shipping.ts
Automatic merge failed; fix conflicts and then commit the result.
```

冲突文件 3 个：

1. `app/tiktok-shop-shipping-fees/page.tsx`：内容冲突，3 个冲突块
2. `lib/shipping.test.ts`：add/add，1 个冲突块
3. `lib/shipping.ts`：内容冲突，1 个冲突块

`git merge-tree --write-tree --name-only HEAD origin/feat/bofu-seller-pain-points-20261219` 同样列出这 3 个文件，退出码 1。直接对比两分支 `excessive` × `bofu` 也是这 3 个文件。

#### 冲突块与原因

**`app/tiktok-shop-shipping-fees/page.tsx`**

- 冲突块 1，工作区冲突文件第 6–10 行：import 列表。HEAD（excessive）导入 `compareShippingInversion`、`shippingInversionExample`；bofu 导入 `compareLowTicketShipping`、`liveAuctionPolicy`、`lowTicketAuctionExample`。双方都改了同一条 import。
- 冲突块 2，第 119–124 行：HEAD 计算 `shippingInversionExample` / `compareShippingInversion`；bofu 计算 `compareLowTicketShipping(rate)`。`rate` 在第 103 行已定义为 `referralRates.verified`，保留 bofu 侧即可用。
- 冲突块 3，第 133–151 行：FAQ 数组末尾。HEAD 追加 4 条 excessive shipping FAQ；bofu 追加 3 条（免费改买家付运费是否省佣金、LIVE Auction 佣金、自配送出现 $0.77 FBT）。

双方后续专节已被自动合并同时保留：excessive 的 `#excessive-shipping-heading`、`#shipping-cost-inversion-heading`，以及 bofu 的 `#auction-shipping-heading`、`#fbt-unexpected-heading`。

**`lib/shipping.ts` 第 52–119 行**

双方都在 `compareSellerShippedWithFbt` 之后追加新导出。HEAD 追加 `compareShippingInversion`；bofu 追加 `liveAuctionPolicy`、`lowTicketAuctionExample`、`compareLowTicketShipping`。冲突标记之后第 120–121 行的 `  };` 与 `}` 是 HEAD 函数的收尾，不属于 bofu。

**`lib/shipping.test.ts` 第 2–69 行**

add/add。`main` 没有该文件（stage 1 不存在）。HEAD 是 excessive 的 `shipping fee profit math` 测试；bofu 是 `compareLowTicketShipping` 测试。冲突标记之后第 70–71 行 `  });` 与 `});` 关闭的是 HEAD 最后一个用例和 describe。

#### 手工解法

- import：合成一条，同时包含双方符号。干跑实际写成：
  `import { compareLowTicketShipping, compareSellerShippedWithFbt, compareShippingInversion, keptAfterShipping, liveAuctionPolicy, lowTicketAuctionExample, priceToKeep, referralRates, shippingExample, shippingInversionExample } from "../../lib/shipping";`
- 页面变量：两段都保留。
- FAQ：先保留 excessive 的 4 条，再保留 bofu 的 3 条。
- `lib/shipping.ts`：先完整保留 `compareShippingInversion`（含自己的 `};` 与 `}`），再追加 bofu 的三个导出（含它们自己的收尾）。不能把冲突后的收尾只留给后一侧，否则前一个函数不闭合。
- `lib/shipping.test.ts`：先完整保留 excessive 的 describe，再追加 bofu 的 describe；两条 import 合并为一条，避免文件中部再出现 import。

本地提交 `e6645d3102fec598a95903432ce785ab81e5d3ce`，树 `3b478c2fa4dca0e22cde5c399798a6c0c8eebbbf`。

解后 `npm test`：**17 files, 226 passed**。

### 2.3 第 3 步：再合 eu-ddp `b5310704`

```
git merge --no-commit --no-ff origin/feat/eu-ddp-customs-20261223
```

结果：退出码 1。

```
Auto-merging app/tiktok-shop-shipping-fees/page.tsx
CONFLICT (content): Merge conflict in app/tiktok-shop-shipping-fees/page.tsx
Automatic merge failed; fix conflicts and then commit the result.
```

只冲突 1 个文件：`app/tiktok-shop-shipping-fees/page.tsx`，3 个冲突块。自动带入的新增文件：`app/eu-ddp-customs-vat-profit-impact/page.tsx`、`lib/euDdp.ts`、`lib/euDdp.test.ts`，以及 `app/page.tsx` 的修改。

`origin/main` × eu-ddp 单独 merge-tree 退出码 0，树 `2605e829ea3979710c379e88dc6896d0d98f62bb`。冲突只在它叠到已经合入 excessive+bofu 的结果上时出现。

#### 冲突块

- 冲突块 1，第 83–95 行：`ScrollHint` / `MoneyTable`。HEAD 是 excessive 的可选 `scrollHint` 参数，`data-scroll-hint` 无 `="true"`。eu-ddp 侧让每个 `MoneyTable` 都渲染 `<ScrollHint />`，并写 `data-scroll-hint="true"`。若取 eu-ddp 侧，会丢掉 excessive 的按表开关，并可能改变已修好的滚动提示行为。
- 冲突块 2，第 134–153 行：FAQ。HEAD 已同时包含 excessive 4 条和 bofu 3 条；eu-ddp 追加 1 条 “How do EU DDP prepaid customs duties and VAT affect cross-border shipping profit?”。
- 冲突块 3，第 307–347 行：页尾专节。HEAD 是 bofu 的 `#free-shipping-vs-buyer-paid` 与 `#fbt-billing-and-unrecognized-charges`；eu-ddp 是 `#eu-ddp-cross-border`。冲突标记之后第 348 行的 `</section>` 是共用收尾，实际关闭的是 HEAD 最后一个 section `#fbt-billing-and-unrecognized-charges`，因为该关闭标签没有写在 HEAD 冲突块内部。

#### 手工解法

- 冲突块 1：**保留 HEAD（excessive）的 `ScrollHint` 可选参数版本**。解后第 212 行仍有 FBT 宽表前的 `<ScrollHint />`，与 excessive 分支第 197 行一致。这满足 QA-G G-1223-7 的 P2-2：先合 excessive 后，解冲突时保留它对 FBT 表的 `<ScrollHint />`。
- 冲突块 2：保留 HEAD 的 FAQ，再追加 eu-ddp 的 1 条。
- 冲突块 3：保留 HEAD 两个 section，**先补上 bofu 最后一个 section 的 `</section>`**，再追加 eu-ddp 的 `#eu-ddp-cross-border`，让冲突后原有的 `</section>` 关闭 eu-ddp section。

第一次并集后漏补这个关闭标签。本地提交 `ddacf54e1990ff8a92460061b103e739fec73805` 上：

- `npx tsc --noEmit` 退出码 2：`app/tiktok-shop-shipping-fees/page.tsx(325,6): error TS17008: JSX element 'section' has no corresponding closing tag.`
- `npx next lint` 打印同一解析错误。该次命令记录到的退出码是 0，但输出明确是 Error，不能当作通过。
- `npm test` 仍为 233/233，因为 vitest 不解析这段 JSX。

补上 `</section>` 后本地提交 `fd8909ed1555e2a3193c87aff315068a7e88ff6f`，树 `957deee69b445bb415e0fc7a7e7c8eead2681c4c`：

| 命令 | 结果 |
|---|---|
| `npm test` | 18 files，233 passed |
| `npx tsc --noEmit` | 退出码 0 |
| `npx next lint` | `✔ No ESLint warnings or errors`，退出码 0 |
| `npx next build` | 退出码 0，`Generating static pages (17/17)`，含 `/eu-ddp-customs-vat-profit-impact` |

### 2.4 合前 P2

Remy 对 G-1223-2 / G-1223-7：合前 P2 先修。

1. **Scenario B/C 净利差 €0.01**（QA-G G-1223-7 P2-1）。位置 `app/eu-ddp-customs-vat-profit-impact/page.tsx:535-538, 548-551`，`lib/euDdp.ts:205-231`。表内 Scenario C 为 €19.78，正文按 Scenario B 的 €19.79 表述。根因是 `solveAllInPriceForTargetProfit` 把连续解四舍五入为 62.51，回代后净利 19.78。建议：舍入后用 `calcEuDdpOrder` 校验，若低于目标则上调 €0.01；或改正文与表内实际值一致。本次干跑**没有改这处**，因为它不是冲突解的一部分，且本任务只出报告。
2. **FBT 宽表 ScrollHint**（P2-2）。在本次解法中，保留 excessive 后，合并结果第 212 行已有 `<ScrollHint />`。320px 下既有价位表缺提示仍是 QA 记录的 P3，不在本次合前硬条件里扩大处理。

## 3. 轨道 2：#127 → #129 → #130

本地分支 `dryrun/track2`。

### 3.1 第 1 步：#127 `434a429d`

`git merge --no-commit --no-ff origin/devin/1797482137-photoanim-credit-ledger-rollback`

退出码 0。自动合并 `sites/photoanim/index.html`、`pricing/index.html`、`privacy/index.html`、`test/site.test.js`。9 文件，`+2138/-213`。

`git merge-tree --write-tree origin/main origin/devin/1797482137-photoanim-credit-ledger-rollback` 退出码 0，树 `8e6d97e42942c81676c4fef27d3701a1ef37564a`。

本地提交 `e069ff7c7206353b6d4582728496b6a9e50ce27a`。新增 `sites/photoanim/worker/migrations/0003_credit_ledger_and_rollback_safeguards.sql`。

### 3.2 第 2 步：#129 新实现 `0fcc5d3b`

`git merge --no-commit --no-ff origin/feat/issue-129-async-tracking`

退出码 1。

```
Auto-merging sites/photoanim/worker/schema.sql
CONFLICT (content): Merge conflict in sites/photoanim/worker/schema.sql
```

冲突文件 1 个：`sites/photoanim/worker/schema.sql`，1 个冲突块，第 219–304 行。

- HEAD（#127）追加 `credit_ledger`、`pending_quota_rollbacks`、`credit_conversions`、`quota_reservations` 及索引。
- #129 追加独立表 `funnel_events` 及两个索引，注释写明不改 orders 或支付/webhook 表。

原因：两边都在 `schema.sql` 末尾追加不同表。

解法：两段都保留，先 #127 账本表，再 #129 `funnel_events`。

同时出现**文件名撞号，但 git 不报冲突**：#129 新增 `sites/photoanim/worker/migrations/0003_funnel_events.sql`，与已在树中的 `0003_credit_ledger_and_rollback_safeguards.sql` 并存。合并后目录为：

```
sites/photoanim/worker/migrations/0001_waffo.sql
sites/photoanim/worker/migrations/0002_waffo_refund_period.sql
sites/photoanim/worker/migrations/0003_credit_ledger_and_rollback_safeguards.sql
sites/photoanim/worker/migrations/0003_funnel_events.sql
```

本地提交 `173cea881555640ea07032ae46bd7cd5fd331ffa`。

### 3.3 第 3 步：#130 `9deea696`

`git merge --no-commit --no-ff origin/devin/1797483119-order-email-notifications`

退出码 1。冲突 3 文件：

```
CONFLICT (content): Merge conflict in sites/myform413/worker/schema.sql
CONFLICT (content): Merge conflict in sites/photoanim/worker/package.json
CONFLICT (content): Merge conflict in sites/photoanim/worker/schema.sql
```

1. `sites/myform413/worker/schema.sql` 第 40–85 行：HEAD 是 #129 的 `funnel_events`；#130 是 `order_notifications`。并集保留两张表。
2. `sites/photoanim/worker/package.json` 第 6–10 行：测试脚本冲突。
   - HEAD：`node --test test/worker-tests.js test/waffo-tests.js test/funnel-tests.js`
   - #130：`node --test test/worker-tests.js test/waffo-tests.js test/notify-tests.js test/notify-idempotency-tests.js`
   - 解法：合成 `node --test test/worker-tests.js test/waffo-tests.js test/funnel-tests.js test/notify-tests.js test/notify-idempotency-tests.js`
3. `sites/photoanim/worker/schema.sql` 第 219–330 行：HEAD 已含 #127 账本表和 #129 `funnel_events`；#130 追加 `order_notifications`。并集保留三组。

`sites/myform413/worker/src/index.js` 与 `sites/photoanim/worker/src/index.js` 自动合并成功。

本地提交 `27e9b7faf1d4d67b5c33ea22346578a09888b123`，树 `3e7d4de1ed2d765229ec4ea2e1f735c8a51fa6a4`。

合并后 photoanim 迁移目录：

```
0001_waffo.sql
0002_waffo_refund_period.sql
0003_credit_ledger_and_rollback_safeguards.sql
0003_funnel_events.sql
0005_order_notifications.sql
```

myform413 迁移目录：

```
0001_funnel_events.sql
0002_order_notifications.sql
```

`main` 上 myform413 没有 migrations 目录。#130 另增 `sites/feefact-order-notify/migrations/0001_order_notifications.sql`，独立目录，不与 photoanim 撞号。

### 3.4 合并后测试

| 命令 | 结果 |
|---|---|
| `npm --prefix sites/photoanim/worker test` | tests 72，pass 72，fail 0 |
| `npm --prefix sites/myform413/worker test`（未装 jsdom 时） | tests 26，pass 22，fail 4。其中 `test/funnel-tests.js` 因 `Cannot find package 'jsdom'` 失败，另 3 条是 main 上已有的过时 launch/Apple Pay 断言 |
| 同上，挂上已有 jsdom 后 | tests 32，pass 29，fail 3 |
| 对照 `origin/main` 的 `npm --prefix sites/myform413/worker test` | tests 21，pass 18，fail 3。失败名相同：`paywall permits free re-download...`、`the published launch setting bypasses the paywall...`、`pricing and the gated checkout panel disclose wallet acceptance` |
| `npm --prefix sites/feefact-order-notify test` | tests 3，pass 3，fail 0 |
| 根目录 `npm test` | 15 files，214 passed |

因此 track2 合成后的 myform413 3 条失败是 `main` 基线已有的过时断言，不是本次 schema 并集新引入。G-1225-1 返工把这 3 条改成了 `live-checkout` 与 `$29`/`$19` 口径；返工尚未进入 track2。

`sites/myform413/index.html` 在 track2 结果中仍是第 227 行 `data-download-mode="live-checkout"`。

### 3.5 迁移重编号方案

photoanim `sites/photoanim/worker/migrations/`：

| 来源 | 现文件名 | 建议新文件名 | 理由 |
|---|---|---|---|
| main | `0001_waffo.sql` | 保持 `0001_waffo.sql` | 已在 main |
| main | `0002_waffo_refund_period.sql` | 保持 `0002_waffo_refund_period.sql` | 已在 main |
| #127 | `0003_credit_ledger_and_rollback_safeguards.sql` | 保持 `0003_credit_ledger_and_rollback_safeguards.sql` | 合并顺序第一，占用 0003 |
| #129 | `0003_funnel_events.sql` | **改为 `0004_funnel_events.sql`** | 与 #127 同占 0003 |
| #130 | `0005_order_notifications.sql` | 保持 `0005_order_notifications.sql` | 已预留 0005；0004 让给 funnel 后编号连续。旧 #129 分支曾用 `0004_funnel_events_and_order_source.sql`，与这个空位一致 |

必须同步改的引用（实测检索）：

- `sites/photoanim/worker/test/funnel-tests.js:10`：`new URL('../migrations/0003_funnel_events.sql', import.meta.url)` → `0004_funnel_events.sql`
- `sites/photoanim/worker/test/funnel-tests.js:94`：用例名 `0003_funnel_events.sql migration applies cleanly without altering orders table` → 改为 `0004_...`
- `sites/photoanim/worker/migrations/0003_credit_ledger_and_rollback_safeguards.sql:3` 注释指向自身，保持 0003，不改。
- `sites/photoanim/worker/migrations/0005_order_notifications.sql:3` 注释指向自身，保持 0005。
- `sites/photoanim/worker/scripts/review-account.mjs` 未引用迁移文件名。
- README 只提到 `migrations/0001_waffo.sql` 与 `migrations/0002_waffo_refund_period.sql`，不引用 0003。

建议执行顺序（仅方案，本次未对任何线上 D1 执行）：

1. 已应用的 `0001_waffo.sql`、`0002_waffo_refund_period.sql` 不重跑。二者注释写明重跑会在 ALTER 上失败。
2. `0003_credit_ledger_and_rollback_safeguards.sql`
3. `0004_funnel_events.sql`（由 `0003_funnel_events.sql` 改名）
4. `0005_order_notifications.sql`

若使用 `wrangler d1 migrations apply`，必须先完成改名，否则两个 `0003` 前缀无法形成唯一顺序。若按文件注释使用 `wrangler d1 execute photoanim --remote --file=migrations/<file>`，也按上面顺序逐个执行，并在改名后使用新文件名。

myform413：

| 来源 | 文件 | 处理 |
|---|---|---|
| #129 | `sites/myform413/worker/migrations/0001_funnel_events.sql` | 保持 0001 |
| #130 | `sites/myform413/worker/migrations/0002_order_notifications.sql` | 保持 0002 |

无撞号。顺序：先 0001 funnel，再 0002 order notifications。测试引用 `sites/myform413/worker/test/funnel-tests.js:11` 指向 `0001_funnel_events.sql`，不用改。

feefact 通知：`sites/feefact-order-notify/migrations/0001_order_notifications.sql` 独立，保持。该目录属于 #130 通知实现。红线仍是不碰 feefact 正式支付；本次未执行任何迁移。

### 3.6 轨道 2 的 P2（不在本次干跑中修改）

Remy 对 G-1223-1：2 项 P2 合前或合后修。QA-G 对 #129 记录的 2 项 P2：

- `/api/event` 缺 Origin 校验与限流。
- `firstTouchSource` 存 `localStorage`（`photoanim.firstTouchSource`）未在两站隐私页披露。合并后的 photoanim 隐私页 local storage 列表未出现 firstTouchSource。

QA-G 对 #130 另记 2 项 P2：Dodo 订阅退款 fallback 按 `order_id` 可能压掉同订单第 2 笔独立退款通知；MyForm413 `webhook_refunds` 的 `UNIQUE(waffo_order_id)` 可能压掉同订单第 2 笔部分退款通知。以及 MyForm413 Resend 配置与 FeeFact webhook 接线未闭环。这些不改变本次冲突文件清单，但影响上线就绪，须在 Gore 批准后的实施窗口单独确认。

## 4. 轨道 3：返工合入 #125 分支

### 4.1 分支关系

- PR #125 头分支名：`devin/1797482077-myform413-autosave`
- 同 SHA 别名：`fix/pr125-autosave-ssn-revision` @ `e9df8e94`
- 返工：`fix/pr125-autosave-ssn-rework-20261225` @ `98cdb8be`，唯一父提交是 `main` `c5ad7cb6`
- 返工与旧 #125 的 merge-base 是 `b7fd0a3f`，互不为祖先。

下载模式：

| 引用 | 位置 | 值 |
|---|---|---|
| `origin/main` | `sites/myform413/index.html:227` | `live-checkout` |
| 旧 #125 `e9df8e94` | `sites/myform413/index.html:224` | `free-launch` |
| 返工 `98cdb8be` | `sites/myform413/index.html:229` | `live-checkout` |

### 4.2 返工对 main 与后续后端合成

| 命令对象 | 退出码 | 结果 |
|---|---:|---|
| `origin/main` × 返工 | 0 | 无冲突，树 `9d8d2136191280949281d65189a121a065654ed9` |
| 返工 × #127 | 0 | 无冲突 |
| 返工 × #129 新实现 | 0 | 无冲突 |
| 返工 × #130 | 0 | 无冲突 |
| track2 合成结果 `27e9b7fa` × 返工 | 0 | 无冲突，树 `f0c3047f89c2f00e907e34a53dbff8139def970d` |
| track1 合成结果 × 返工 | 0 | 无冲突，树 `950894e9f1e1cdefb4e2cb6853da0bb926fe65ca` |
| 旧 #125 × main | 1 | 3 文件冲突：`index.html`、`paywall.js`、`worker/test/paywall-tests.js` |

Remy 要求批准后合入 #125 分支，勿直合 main。即使返工对 main 干净，也不把直合 main 当作执行路径。

### 4.3 返工合入旧 #125：三路合并

```
git checkout -B dryrun/track3-125 origin/fix/pr125-autosave-ssn-revision
git merge --no-commit --no-ff origin/fix/pr125-autosave-ssn-rework-20261225
```

退出码 1。冲突 3 文件：

- `sites/myform413/index.html`：4 个冲突块，第 24–38、111–115、244–248、350–356 行。第 244–248 行直接对立：HEAD `free-launch`，返工 `live-checkout`。
- `sites/myform413/paywall.js`：11 个冲突块。返工侧加入 `isCheckoutMode()`（同时认 `test-checkout` 与 `live-checkout`）和 `discardStored`，并把只判断 `test-checkout` 的初始化改为 `isCheckoutMode()`。
- `sites/myform413/worker/test/paywall-tests.js`：2 个冲突块，第 85–89、101–107 行。返工侧断言首页为 `live-checkout`，并断言不存在 `free-launch`。

非冲突文件会自动带入 main 相对旧 #125 的后续内容。

### 4.4 三种落地方式对比

| 方式 | 本地结果 | 树 | `index.html` 下载模式 | 与返工树比较 |
|---|---|---|---|---|
| 三路合并后，3 个冲突文件整文件取返工侧（`git checkout --theirs`） | `dc1c32962df60ba4075cab2eca1e3d27091ead9b` | `9d8d2136191280949281d65189a121a065654ed9` | 第 229 行 `live-checkout` | `git diff` 为空，树相同 |
| `git merge --no-ff -X theirs` | `71273bcde955e3d095ea5f6e204e21181ace84b3` | `e10f691bf5f62fd940145d6c8c65b20cd2c76bf0` | 第 229 行 `live-checkout` | 仅 `paywall-tests.js` 不同，`+552/-0`。旧 free-launch 用例被重复保留，多个 test 名出现 2 次 |
| `git merge --no-ff -X ours` | `02ac39128d794ac346309a9621c083e466134d45` | `eb1911821b5bac9d55554ceefaa708cea3cdd960` | 第 233 行 `free-launch` | 冲突文件回到旧分支口径，**会退回 free-launch** |
| 本地 `git reset --hard origin/fix/pr125-autosave-ssn-rework-20261225` | HEAD 变为 `98cdb8be` | `9d8d2136` | 第 229 行 `live-checkout` | 树等于返工。但这会丢掉 #125 分支历史，若推远端就是改写该分支，必须另获批准，不能当作默认合入方式 |

`-X theirs` 的测试在本地为 76/76 通过，但这不能说明它等于已审查的返工。它多出的 552 行包含大量 `loadPage(..., 'free-launch')` 旧用例。QA-G 放行对象是返工树 `9d8d2136`，不是这个拼接树。

**建议：在 #125 分支上做普通三路合并，3 个冲突文件整文件采用返工 `98cdb8be` 版本，不要用 `-X ours`，不要用 `-X theirs` 代替整文件替换，不要 `reset --hard` 后强推。** 这样结果树等于已审查返工树，`live-checkout` 保留。

整文件取返工侧之后实测：

- `npm --prefix sites/myform413/worker test`：50/50
- `npx vitest run sites/myform413`：2 files，13 passed
- `npx vitest run`：15 files，213 passed

### 4.5 应关闭的过时分支

Remy G-1223-4：关闭过时分支。

| 分支 | SHA | 对 main 的 merge-tree | 说明 |
|---|---|---|---|
| `sync/geo-mirror-20261218` | `e0c99162` | 退出码 1，冲突 3 文件：`deploy/static/SHA256SUMS`、`deploy/static/site/tiktok-shop-referral-fee/index.html`、`lib/staticFeePort.test.ts` | 落后 13 / 领先 2。QA 判定内容已被 main 吸收，按分支侧解会回退 v36 GEO。建议关闭，不合入 |
| `devin/1797482483-funnel-events` | `0524f0ae` | 对 main 退出码 0 | 但它仍是 PR #129 的头。与新实现 `0fcc5d3b` 的 merge-tree 退出码 1，冲突 3 文件：`sites/myform413/worker/src/index.js`、`sites/photoanim/worker/schema.sql`、`sites/photoanim/worker/src/index.js`。建议关闭旧 PR 头，改用新实现分支。本次未关闭任何远端分支 |

## 5. 十二件就绪矩阵

| 编号 | Remy 终审 | 是否合并项 | 干跑/现状 | 就绪 |
|---|---|---|---|---|
| G-1223-1 | 有条件通过。顺序 #127→#129→#130，迁移撞号合前重编号，2 项 P2 合前或合后修 | 是 | 顺序干跑完成。冲突可并集。0003 撞号方案已给出，尚未在任何交付分支落地 | 待 Gore 审批；合前重编号未做 |
| G-1223-2 | 有条件通过。excessive→bofu→eu-ddp，合前 P2 先修 | 是 | 与 G-1223-7 同一轨道。第 2 步 3 文件冲突可并集 | 待 Gore 审批；€0.01 P2 未修 |
| G-1223-3 | 通过。2.9% 促销 2026-12-31 23:59 GMT-8 到期；2027 延期官方未明示；2027-01-01 16:00 SGT 先复查官方再改站；11 个 URL 只列不改 | 否 | 不进入合并轨道 | 等到 2027-01-01 16:00 SGT 复查，不改站 |
| G-1223-4 | 有条件通过。关闭过时分支；fix/pr125 返工后再合入 #125 分支，勿直合 main | 部分 | 过时分支仍在远端。返工合入 #125 的安全解法已干跑确认 | 待 Gore 审批后才能合入 #125 或关闭分支 |
| G-1223-5 | 通过。汇总与各区证据一致 | 否 | 无代码合并 | 无合并动作 |
| G-1223-6 | 通过。26 条官方出处与未明示边界齐全 | 否 | 无代码合并 | 无合并动作 |
| G-1223-7 | 有条件通过。顺序 excessive→bofu→eu-ddp，2 项 P2 合前修 | 是 | 第 3 步 1 文件 3 冲突块。FBT ScrollHint 因先合 excessive 而保留。€0.01 未修 | 待 Gore 审批；合前 P2 未全部完成 |
| G-1223-8 | 通过。生产 `83dcc183`，冻结观察两周 CTR，不再改标题 | 否，已上线 | 不合并 | 维持两周 CTR 冻结 |
| G-1223-9 | 通过。quiz_start 前端正常；D1 落库闭环待 Remy 查 | 否 | 本次无 D1 权限，未查 `funnel_events` | D1 闭环仍待有权限者查询 |
| G-1223-10 | 通过。两竞品无 Deep/Dark Summer 专页，深夏页别名已上线 | 否 | 无合并 | 无合并动作 |
| G-1223-11 | 有条件通过。生产 `6e2356ef`；2 项 P2 下次前端迭代顺手修，不单独部署 | 否，已上线 | 不单独部署 | 遗留 P2 不阻断 |
| G-1225-1 | 通过。返工 `98cdb8be` 放行；批准后合入 #125 分支，勿直合 main | 是，目标是 #125 分支 | 对 main 及 track2 干净；对 #125 有 3 文件冲突。整文件取返工侧后树等于返工，50/50、13/13、213/213 | 待 Gore 审批。3 项 P3 下次迭代顺手修 |

## 6. 逐步回滚清单

以下只在 Gore 批准并实际合并之后才适用。本次没有产生远端合并提交。

回滚顺序与合并顺序相反。

### 6.1 轨道 1

假设实际合并提交依次为 M1（excessive）、M2（bofu）、M3（eu-ddp）。

1. 若已部署静态站：先把 Cloudflare Pages 回滚到合并前部署。代码回滚不会自动回滚已发布的静态资源。
2. `git revert -m 1 <M3>`，撤销 eu-ddp 合并。
3. `git revert -m 1 <M2>`，撤销 bofu 合并。
4. `git revert -m 1 <M1>`，撤销 excessive 合并。
5. 每步后复跑 `npm test`、`npx tsc --noEmit`、`npx next lint`、`npx next build`。
6. 若第 3 步之后还有单独的冲突修复提交，先 revert 该修复提交，再 revert 合并提交。

RPO：内容页无数据库写入，回滚点是合并前的 `main` `c5ad7cb6` 或当时已部署版本。RTO：取决于 Pages 回滚，通常是一次部署切换；本次未测线上回滚耗时。

### 6.2 轨道 2

假设实际合并提交依次为 W1（#127）、W2（#129）、W3（#130）。

1. 先回滚 Worker 部署：`wrangler rollback` 或 Cloudflare 控制台回到合并前版本。代码 revert 不等于 Worker 已回滚。
2. `git revert -m 1 <W3>` 撤销 #130。
3. `git revert -m 1 <W2>` 撤销 #129。
4. `git revert -m 1 <W1>` 撤销 #127。
5. **D1 schema 不能靠 git revert 自动撤销。** 仓库中没有 down-migration 文件。新增表 `credit_ledger`、`pending_quota_rollbacks`、`credit_conversions`、`quota_reservations`、`funnel_events`、`order_notifications` 会留在库里。删除这些表会丢数据，必须先备份，且不能在未批准时执行。
6. 合并前应对 photoanim、myform413 的 D1 做备份。RPO 取决于备份时间点；迁移之后写入的新行，若恢复备份会丢失。RTO 取决于 D1 恢复方式，本次未实测。

### 6.3 轨道 3

1. 目标是 #125 分支，不是 main。回滚对象是合入 #125 的那个合并提交。
2. `git revert -m 1 <合入 #125 的 merge sha>`，把 #125 分支恢复到合入前的 `e9df8e94`。注意：回到 `e9df8e94` 会回到 `free-launch`，这只适用于“撤销这次返工合入”，不适用于把返工发布到生产。
3. 若误用 `reset --hard` 并已推送，不能靠普通 revert 找回被改写的分支头，需要用推送前记录的 SHA 恢复，且须批准。
4. 未部署则无 Pages/Worker 回滚。若以后从 #125 再合 main 并部署，再按部署回滚处理，并复查 `live-checkout`。

## 7. 合并后验收清单

仅在批准后的真实合并执行。本次干跑已在本地合成树上跑过其中一部分。

### 7.1 轨道 1

- `npm test`
- `npx tsc --noEmit`
- `npx next lint`
- `npx next build`
- 确认 `app/tiktok-shop-shipping-fees/page.tsx` 同时保留 excessive FAQ/倒挂专节、bofu LIVE auction / $0.77 专节、eu-ddp `#eu-ddp-cross-border` 与 EU DDP FAQ
- 确认 FBT 宽表前仍有 `<ScrollHint />`
- 确认合前已处理 Scenario C €0.01
- 线上抽查（部署获批后）：`https://feefact.com/tiktok-shop-shipping-fees/`、`https://feefact.com/eu-ddp-customs-vat-profit-impact/` 返回 HTTP 200，canonical 指向自身
- 确认 feefact 支付与 `$9.90` 未改

本次本地结果：233/233，tsc 0，lint 0，build 17/17。未做线上请求，未做 375/320 截图。

### 7.2 轨道 2

- `npm --prefix sites/photoanim/worker test`
- `npm --prefix sites/myform413/worker test`（需要 jsdom）
- `npm --prefix sites/feefact-order-notify test`
- 根目录 `npx vitest run`
- 确认 photoanim 迁移编号为 0001、0002、0003（credit ledger）、0004（funnel）、0005（order notifications），没有两个 0003
- 确认 `sites/photoanim/worker/schema.sql` 同时有 `credit_ledger`、`funnel_events`、`order_notifications`
- 确认 `sites/myform413/worker/schema.sql` 同时有 `funnel_events`、`order_notifications`
- 确认 `sites/myform413/index.html` 仍为 `live-checkout`
- D1 验收 SQL（有权限者执行，本次未执行）：
  - `SELECT name FROM sqlite_master WHERE type='table' AND name='funnel_events';`
  - `SELECT name FROM sqlite_master WHERE type='table' AND name IN ('credit_ledger','order_notifications');`
  - `SELECT COUNT(*) FROM funnel_events;`
- 支付后端行为与定价不在本次干跑中改动。#130 测试里出现的 `$9.90` 是通知标题断言字符串，不是定价文件修改。`sites/photoanim/pricing/index.html` 的 diff 只有账本说明一句和 `funnel.js` 脚本引用，价格按钮仍是原文。

本次本地结果：photoanim worker 72/72；notify 3/3；根 vitest 214/214；myform worker 在 jsdom 可用时 29/32，3 条失败与 main 基线相同。

### 7.3 轨道 3

- 合入后的 #125 分支树应等于 `98cdb8be` 的树 `9d8d2136191280949281d65189a121a065654ed9`，或至少 `sites/myform413/index.html` 为 `live-checkout`，且不存在 `data-download-mode="free-launch"`
- `npm --prefix sites/myform413/worker test` 期望 50/50
- `npx vitest run sites/myform413` 期望 13/13
- `npx vitest run` 期望 213/213
- 检查存储中不含 SSN：沿用返工测试中的 live-checkout 清洗用例
- 隐私页 `sites/myform413/privacy/index.html:25` 保持 local storage 且草稿不含 SSN
- 不直合 main，不部署

本次本地整文件取返工侧结果：50/50、13/13、213/213，模式为 `live-checkout`。

## 8. 红线核对

- 临时目录内的本地合并没有推送。
- 结束前 `git ls-remote`：`main` 仍为 `c5ad7cb6`，旧 #125 仍为 `e9df8e94`，返工仍为 `98cdb8be`。
- 轨道 1 diff 无 `$9.90`。
- 返工相对 main 的 diff 无 `$9.90`。
- 未部署，未关闭远端分支，未改台账。

## 9. 给后续落盘的证据摘要

- 报告文件：`/workspace/anita-g-20261226-merge-readiness-dryrun.md`
- 建议报告分支名：`docs/g-1226-1-merge-readiness-dryrun`（本次执行未创建、未推送该分支）
- 轨道 1 冲突：第 2 步 3 文件（`app/tiktok-shop-shipping-fees/page.tsx`、`lib/shipping.ts`、`lib/shipping.test.ts`），第 3 步 1 文件（`app/tiktok-shop-shipping-fees/page.tsx`）
- 轨道 2 冲突：第 2 步 1 文件（`sites/photoanim/worker/schema.sql`），第 3 步 3 文件（`sites/myform413/worker/schema.sql`、`sites/photoanim/worker/package.json`、`sites/photoanim/worker/schema.sql`）
- 轨道 3 冲突：返工 × #125 分支 3 文件（`sites/myform413/index.html`、`sites/myform413/paywall.js`、`sites/myform413/worker/test/paywall-tests.js`）
- 迁移：photoanim `0003_funnel_events.sql` → `0004_funnel_events.sql`；`0003_credit_ledger_and_rollback_safeguards.sql` 保持 0003；`0005_order_notifications.sql` 保持 0005

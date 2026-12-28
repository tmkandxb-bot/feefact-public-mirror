import type { Metadata } from "next";
import Link from "next/link";
import {
  bofuLongtailPages,
  bofuOfficialSources,
  bofuVerifiedOn,
  calcFbtChargeableWeightOz,
  calcFbtOptOutComparison,
  fbtPolicyRules,
  type OfficialSourceKey,
} from "../../lib/bofuLongtail";
import { fbtRateCard } from "../../lib/fbt";

const pageMeta = bofuLongtailPages[1];

export const metadata: Metadata = {
  title: pageMeta.title,
  description: pageMeta.description,
  alternates: { canonical: pageMeta.canonical },
  openGraph: { title: pageMeta.title, description: pageMeta.description, url: pageMeta.canonical },
  twitter: { title: pageMeta.title },
};

const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const num = "py-2 pl-4 text-right tabular-nums";
const badge =
  "inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200";
const policyBadge =
  "inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200";

const usd = (n: number) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function SourceLink({ id, label }: { id: OfficialSourceKey; label?: string }) {
  const src = bofuOfficialSources[id];
  return (
    <a className="font-medium text-indigo-700 underline" href={src.url} rel="noopener noreferrer" target="_blank">
      {label ?? src.title}
    </a>
  );
}

function ScrollHint() {
  return (
    <p data-scroll-hint="true" className="mt-4 text-xs text-slate-500 sm:hidden">
      Scroll horizontally to see all columns →
    </p>
  );
}

export default function FbtFeesStorageCostPage() {
  const sampleTiers = fbtRateCard.tiers.slice(0, 8);
  const compactExample = calcFbtChargeableWeightOz({
    actualWeightOz: 12,
    lengthIn: 8,
    widthIn: 6,
    heightIn: 4,
  });
  const bulkyExample = calcFbtChargeableWeightOz({
    actualWeightOz: 16,
    lengthIn: 12,
    widthIn: 10,
    heightIn: 6,
  });
  const optOut12 = calcFbtOptOutComparison({ itemPriceUsd: 12, weightOz: 10, units: 1, referralRate: 0.06 });
  const optOut22 = calcFbtOptOutComparison({ itemPriceUsd: 22, weightOz: 16, units: 1, referralRate: 0.06 });

  const related = bofuLongtailPages.filter((p) => p.slug !== pageMeta.slug);

  const faqs = [
    {
      q: "How many days of FBT storage are free on TikTok Shop US?",
      a: "The first 60 days of storage are free. Effective December 15, 2025, TikTok Shop reduced storage fees for inventory stored up to 270 days by 14%–43% (no timebound end date). Minimum chargeable volume is 0.001 cubic feet per SKU per day, calculated daily at 23:59 on both sellable and defective units.",
    },
    {
      q: "When does FBT use actual weight vs. dimensional weight?",
      a: "If a unit's actual weight is 2 lb or less AND its volume (Length × Width × Height) is 332 cubic inches or less, FBT bills on actual weight only. If either threshold is exceeded, FBT bills on the greater of actual weight or dimensional weight (L × W × H ÷ 166).",
    },
    {
      q: "Does opting out of FBT default free shipping actually save money on under-$30 orders?",
      a: "On a single-unit order under $30, opting out gives you a $0.75/unit reimbursement from TikTok Shop while the buyer pays $5.99 shipping (kept by TikTok). However, because buyer-paid shipping is included in the 6% referral fee base, referral fee rises by $0.36 ($5.99 × 6%), leaving a net fee reduction of only $0.39 per single-unit order — at the cost of charging buyers $5.99 at checkout.",
    },
    {
      q: "What happened to the $3.00 flat FBT Customer Returns Handling Fee?",
      a: "The flat $3.00/order Customer Returns Handling Fee ended May 31, 2026. Effective June 1, 2026, FBT replaced it with itemized per-unit processing, disposal, and Return-to-Merchant fees based on your return settings and final item disposition.",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([{ "@context": "https://schema.org", "@type": "Article", headline: pageMeta.title, description: pageMeta.description, url: pageMeta.canonical, dateModified: bofuVerifiedOn, author: { "@type": "Organization", name: "FeeFact", url: "https://feefact.com/" } }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]) }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className={policyBadge}>TikTok Shop US · FBT Rate Card Verified {bofuVerifiedOn}</span>
        <span className={badge}>Effective Nov 1, 2026</span>
      </div>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        TikTok Shop FBT Fulfillment Fees and Storage Cost
      </h1>

      <p className={body}>
        Fulfilled by TikTok (FBT) bundles pick, pack, packaging, and last-mile delivery into one per-unit fulfillment
        fee, but total FBT cost also depends on <strong>dimensional weight</strong>, <strong>60+ day storage</strong>,{" "}
        <strong>default no-threshold free shipping vs. opt-out</strong>, <strong>SIOC discounts</strong>, and{" "}
        <strong>itemized return handling</strong>. Every figure below is verified from the official{" "}
        <SourceLink id="fbtRateCard" label="FBT Rate Card & FAQ" /> (updated December 11, 2026).
      </p>
      <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">
        This page is the FBT rate card, storage cost and opt-out math. Who pays outbound shipping is on{" "}
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-shipping-fees/">TikTok Shop outbound shipping fees</Link>
        . EU duty and VAT margin is on{" "}
        <Link className="font-semibold text-indigo-700 underline" href="/eu-ddp-customs-vat-profit-impact/">EU DDP customs duty, VAT and profit impact</Link>.
      </p>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">1. Official FBT Fulfillment Fee Tiers (Up to 5 lb)</h2>
        <p className={body}>
          Per-unit fees drop sharply on multi-unit orders (2, 3, and 4+ units). Full 150 lb heavy-bulky tiers (updated
          November 1, 2026 for 70–150 lb single-unit items) are published in the{" "}
          <SourceLink id="fbtRateCard" label="official FBT Rate Card" />.
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Billable Weight Tier</th>
                <th className={num}>1 Unit</th>
                <th className={num}>2 Units</th>
                <th className={num}>3 Units</th>
                <th className={num}>4+ Units</th>
              </tr>
            </thead>
            <tbody>
              {sampleTiers.map((t) => (
                <tr key={t.label} className="border-b last:border-0">
                  <th scope="row" className="py-2 pr-4 font-medium text-slate-900">
                    {t.label}
                  </th>
                  <td className={num}>{usd(t.perUnit[0])}</td>
                  <td className={num}>{usd(t.perUnit[1])}</td>
                  <td className={num}>{usd(t.perUnit[2])}</td>
                  <td className={num}>{usd(t.perUnit[3])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">2. Chargeable Weight Trap: 2 lb &amp; 332 in³ Threshold</h2>
        <p className={body}>
          Under the official FBT shipping weight rule (<SourceLink id="fbtRateCard" label="Section C/E" />), items with
          actual weight <strong>≤ {fbtPolicyRules.actualWeightOnlyMaxLb} lb</strong> AND volume{" "}
          <strong>≤ {fbtPolicyRules.actualWeightOnlyMaxVolumeCuIn} in³</strong> pay on actual weight only. Exceed either
          threshold and FBT bills on <code>max(actual weight, L × W × H ÷ {fbtPolicyRules.dimWeightDivisor})</code>.
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Illustrative SKU</th>
                <th className={num}>Actual Wt</th>
                <th className={num}>Volume</th>
                <th className={num}>Billable Wt</th>
                <th className={num}>FBT 1-Unit Fee</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  Compact 8×6×4 in (actual-weight rule applies)
                </th>
                <td className={num}>{compactExample.actualWeightOz} oz</td>
                <td className={num}>{compactExample.volumeCuIn} in³</td>
                <td className={num}>{compactExample.chargeableWeightOz} oz ({compactExample.tierLabel})</td>
                <td className={`${num} font-semibold`}>{usd(compactExample.singleUnitFeeUsd)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  Bulky 12×10×6 in (dim weight triggers)
                </th>
                <td className={num}>{bulkyExample.actualWeightOz} oz</td>
                <td className={num}>{bulkyExample.volumeCuIn} in³</td>
                <td className={num}>{bulkyExample.chargeableWeightOz} oz ({bulkyExample.tierLabel})</td>
                <td className={`${num} font-semibold text-amber-800`}>{usd(bulkyExample.singleUnitFeeUsd)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          3. Default FBT Free Shipping vs. Opt-Out ($30 / $5.99 / $0.75 Math)
        </h2>
        <p className={body}>
          By default, all FBT units get <strong>$0-threshold free shipping</strong>. Sellers with low-priced SKUs can
          opt out (<SourceLink id="fbtRateCard" label="Section B" />): orders under{" "}
          <strong>${fbtPolicyRules.optOutThresholdUsd}</strong> then charge shoppers a fixed{" "}
          <strong>{usd(fbtPolicyRules.optOutShopperShippingFeeUsd)}</strong> shipping fee (collected by TikTok) and pay
          the seller a <strong>{usd(fbtPolicyRules.optOutSellerReimbursementPerUnitUsd)}/unit</strong> reimbursement
          (excluding creator samples and replacements). Because buyer-paid shipping enters the{" "}
          <SourceLink id="referralFee" label="6% US referral fee base" />, the net fee savings on a single-unit order
          under $30 is only <strong>$0.39</strong> ($0.75 reimbursement − $0.36 shipping referral fee):
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Illustrative Single-Unit Order</th>
                <th className={num}>Default FBT Net</th>
                <th className={num}>Opt-Out Buyer Total</th>
                <th className={num}>Opt-Out Ref Fee (6%)</th>
                <th className={num}>Opt-Out Net (+$0.75)</th>
                <th className={num}>Net Delta</th>
              </tr>
            </thead>
            <tbody>
              {[optOut12, optOut22].map((c) => (
                <tr key={c.itemPriceUsd} className="border-b last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                    {usd(c.itemPriceUsd)} item ({c.weightOz} oz)
                  </th>
                  <td className={num}>{usd(c.defaultFreeShipping.netAfterFeesUsd)}</td>
                  <td className={num}>{usd(c.optedOutUnder30.buyerPaysTotalUsd)}</td>
                  <td className={num}>{usd(c.optedOutUnder30.referralFeeUsd)}</td>
                  <td className={num}>{usd(c.optedOutUnder30.netAfterFeesUsd)}</td>
                  <td className={`${num} font-semibold text-emerald-700`}>
                    +{usd(c.sellerNetDeltaOptOutMinusDefaultUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          4. Storage, SIOC Discounts, Returns, Hub Placement &amp; Exit Fees
        </h2>
        <ul className="mt-4 list-disc space-y-2.5 pl-5 text-slate-700">
          <li>
            <strong>Storage fees (Section D):</strong> First <strong>60 days free</strong>. Effective December 15, 2025,
            storage fees for <strong>up to 270 days</strong> were reduced by <strong>14%–43%</strong> (no timebound end
            date); storage beyond 270 days unchanged. Minimum chargeable volume is{" "}
            <strong>0.001 cu ft per SKU per day</strong>, billed daily at <strong>23:59</strong> across both sellable
            and defective units. <em>Exact per-cubic-foot dollar tiers after day 60 are published as a rate-card image
            in the official FBT Rate Card article rather than fixed plain text — verify your SKU&apos;s age tier there.</em>
          </li>
          <li>
            <strong>SIOC discount (Section H):</strong> Certified Ship-In-Original-Container single-unit orders (≤ 50
            lb; longest side extended to <strong>&lt; 32 inches</strong> effective July 13, 2026) receive a fulfillment
            fee discount that increased by an additional <strong>$0.06–$0.70</strong> effective May 15, 2026. Multi-unit
            and multi-box Heavy Bulky orders are excluded.
          </li>
          <li>
            <strong>Customer Returns (Section G):</strong> The flat <strong>$3.00/order</strong> return handling fee
            ended May 31, 2026. Effective <strong>June 1, 2026</strong>, itemized per-unit processing, disposal, and
            Return-to-Merchant fees apply based on your settings and final disposition (exact parcel Return-to-Merchant
            cost varies by packed weight and dimensions).
          </li>
          <li>
            <strong>Hub Placement &amp; Incident Fees (Sections E &amp; F):</strong> Direct-to-FC inbound shipping has{" "}
            <strong>$0 hub placement fee</strong> when compliant; optional East/West/Mid/TX Hub routing varies by hub
            and shipment details. Non-compliant inbound bookings or routing trigger Incident Fees.
          </li>
          <li>
            <strong>Exit Inventory (Section G):</strong> Prior to the November 10, 2026 update, FBT freight exit
            shipments were <strong>$0.39/lb</strong>; parcel exit rates vary by weight/dimensions; seller own-carrier
            pickup incurs <strong>$0</strong> FBT exit shipping fee.
          </li>
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">Frequently Asked Questions</h2>
        <dl className="mt-4 space-y-4">
          {faqs.map((item) => (
            <div key={item.q} className="border-b pb-4 last:border-0 last:pb-0">
              <dt className="font-semibold text-slate-900">{item.q}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-slate-700">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">Sources &amp; Official References</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
          {(["fbtRateCard", "fbtIntro", "referralFee"] as const).map((k) => {
            const s = bofuOfficialSources[k];
            return (
              <li key={k}>
                <SourceLink id={k} /> — official page updated {s.updatedAt}, verified {s.verifiedOn}.
              </li>
            );
          })}
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold text-slate-900">Related Seller Fee Guides &amp; Calculators</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {related.map((p) => (
            <Link key={p.slug} href={p.path} className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50">
              <div className="font-semibold text-indigo-700">{p.shortTitle} →</div>
              <p className="mt-1 text-xs text-slate-600">{p.summary}</p>
            </Link>
          ))}
          <Link href="/tiktok-shop-shipping-fees/" className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50">
            <div className="font-semibold text-indigo-700">TikTok Shop outbound shipping fees →</div>
            <p className="mt-1 text-xs text-slate-600">Compare Seller Shipping, TikTok Shipping, and FBT side by side.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}

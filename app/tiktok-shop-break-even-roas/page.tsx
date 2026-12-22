import type { Metadata } from "next";
import Link from "next/link";
import { calcBreakEven, calcCacPayback, highCacIllustrativeScenario, tiktokBreakEvenExample } from "../../lib/breakEven";
import { formatMoney } from "../../lib/fees";

const title = "TikTok Shop Break-Even ROAS & Max CAC Guide (2026)";

export const metadata: Metadata = {
  title: `${title} | FeeFact`,
  description: "How to calculate break-even ROAS, per-order contribution margin, and maximum affordable CAC—including how to evaluate a $23 AOV vs. $50 CAC stop-loss scenario.",
  alternates: { canonical: "https://feefact.com/tiktok-shop-break-even-roas/" },
};

const referralSource = "https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en";
const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const link = "font-semibold text-indigo-700 underline";
const num = "py-2 pl-4 text-right tabular-nums";

const tiktokUnit = calcBreakEven(tiktokBreakEvenExample);
const highCacUnit = calcBreakEven({
  price: highCacIllustrativeScenario.price,
  productCost: highCacIllustrativeScenario.productCost,
  shippingCost: highCacIllustrativeScenario.shippingCost,
  feeRate: highCacIllustrativeScenario.examplePaymentFeeRate,
});
const highCacPayback = calcCacPayback(highCacUnit.contributionMargin, highCacIllustrativeScenario.cac);

const faqs = [
  {
    question: "How do you calculate break-even ROAS on TikTok Shop?",
    answer: "First calculate your per-order contribution margin: selling price minus platform referral fee (6% official US baseline for most categories), product cost (COGS), shipping/fulfillment cost, and any creator commission. Break-even ROAS equals selling price divided by contribution margin.",
  },
  {
    question: "What is my maximum affordable CAC on a first order?",
    answer: "To break even on the first order without relying on repeat purchases, your maximum customer acquisition cost (CAC) equals your per-order contribution margin. Spending more than that loses money on order one.",
  },
  {
    question: "If my AOV is $23 and my Meta ad CAC is $50, when should I stop spending?",
    answer: "At a $23 order value, even before COGS and shipping, a $50 CAC cannot break even on the first order. Unless you have verified repeat-purchase data showing customer lifetime contribution margin exceeds $50 within your cash payback window, you need to pause or cut spend, raise AOV/bundles, or lower CAC.",
  },
  {
    question: "Should I use TikTok Shop's 6% referral fee for Meta ads on my own store?",
    answer: "No. TikTok Shop's 6% US referral fee applies to TikTok Shop orders (most categories). For Meta ads sending traffic to an independent storefront, substitute your actual storefront and payment-processing fee rate instead.",
  },
];

const schema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map(faq => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

export default function BreakEvenRoasPage() {
  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700">Unit Economics · Profit Floor</p>
    <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
    <p className="mt-5 text-lg text-slate-600">Before you scale ads, know two numbers: how many dollars one order leaves after product, shipping, and platform fees (your contribution margin), and whether your customer acquisition cost (CAC) stays below it.</p>

    <section className={card} aria-labelledby="formula-heading">
      <h2 id="formula-heading" className="text-2xl font-bold">The core formulas</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700 leading-relaxed">
        <li><strong>Contribution margin per order</strong> = Selling price &minus; Platform/payment fee &minus; Product cost (COGS) &minus; Shipping/fulfillment &minus; Creator commission.</li>
        <li><strong>First-order max CAC</strong> = Contribution margin per order.</li>
        <li><strong>Break-even ROAS</strong> = Selling price &divide; Contribution margin per order.</li>
        <li><strong>Orders required to pay back CAC</strong> = ceil(CAC &divide; Contribution margin per order).</li>
      </ul>
    </section>

    <section className={card} aria-labelledby="tiktok-example-heading">
      <div className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 border border-indigo-200">Illustrative Example · TikTok Shop US (6% official baseline)</div>
      <h2 id="tiktok-example-heading" className="mt-3 text-2xl font-bold">Worked example: TikTok Shop US break-even ROAS</h2>
      <p className={body}>Using TikTok Shop US&apos;s verified <strong>6%</strong> referral fee for most categories (<a className={link} href={referralSource} rel="noopener noreferrer" target="_blank">TikTok Shop Academy: Category Referral Rates</a>, updated December 1, 2026) on an illustrative <strong>{formatMoney(tiktokBreakEvenExample.price)}</strong> order with <strong>{formatMoney(tiktokBreakEvenExample.productCost)}</strong> COGS and <strong>{formatMoney(tiktokBreakEvenExample.shippingCost)}</strong> shipping (no creator commission):</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Illustrative TikTok Shop break-even ROAS calculation</caption>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Selling price (example)</th><td className={num}>{formatMoney(tiktokUnit.price)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; TikTok Shop referral fee (6% official US baseline)</th><td className={num}>{formatMoney(tiktokUnit.platformFee)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Product cost (example COGS)</th><td className={num}>{formatMoney(tiktokBreakEvenExample.productCost)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Shipping / fulfillment (example)</th><td className={num}>{formatMoney(tiktokBreakEvenExample.shippingCost)}</td></tr>
          <tr className="border-b font-semibold"><th scope="row" className="py-2 font-semibold">Contribution margin (= Max first-order CAC)</th><td className={num}>{formatMoney(tiktokUnit.contributionMargin)}</td></tr>
          <tr className="font-semibold"><th scope="row" className="py-2 font-semibold">Break-even ROAS</th><td className={num}>{tiktokUnit.breakEvenRoas?.toFixed(2)}x</td></tr>
        </tbody>
      </table></div>
      <p className="mt-4 text-sm text-slate-600">Every cost except the 6% US referral rate is an illustrative assumption—plug in your own COGS, shipping, and affiliate commission.</p>
    </section>

    <section id="contribution-margin-vs-cac" className={card} aria-labelledby="cac-heading">
      <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">Illustrative Example · Cross-Channel Scenario ($23 AOV vs. $50 CAC)</div>
      <h2 id="cac-heading" className="mt-3 text-2xl font-bold">When CAC exceeds order value: $23 AOV and $50 Meta CAC</h2>
      <p className={body}>Sellers running paid social (such as Meta ads to a direct-to-consumer store) often face a stark gap: a <strong>{formatMoney(highCacIllustrativeScenario.price)}</strong> order value paired with a <strong>{formatMoney(highCacIllustrativeScenario.cac)}</strong> acquisition cost. <strong>Important channel note:</strong> do not automatically apply TikTok Shop&apos;s 6% referral fee to a non-TikTok storefront—use your actual channel and payment-processing fee rate instead (the table below uses an illustrative 3% processing fee assumption).</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Illustrative $23 AOV versus $50 CAC unit economics</caption>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Order value (illustrative AOV)</th><td className={num}>{formatMoney(highCacUnit.price)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Payment / channel fee (illustrative 3% non-TikTok assumption)</th><td className={num}>{formatMoney(highCacUnit.platformFee)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Product cost (illustrative example)</th><td className={num}>{formatMoney(highCacIllustrativeScenario.productCost)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Shipping cost (illustrative example)</th><td className={num}>{formatMoney(highCacIllustrativeScenario.shippingCost)}</td></tr>
          <tr className="border-b font-semibold"><th scope="row" className="py-2 font-semibold">Per-order contribution margin</th><td className={num}>{formatMoney(highCacUnit.contributionMargin)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">&minus; Customer acquisition cost (illustrative Meta CAC)</th><td className={num}>{formatMoney(highCacIllustrativeScenario.cac)}</td></tr>
          <tr className="border-b font-semibold text-rose-700"><th scope="row" className="py-2 font-semibold">Net profit / loss on order 1</th><td className={num}>&minus;{formatMoney(Math.abs(highCacPayback.firstOrderNet))}</td></tr>
          <tr className="font-semibold"><th scope="row" className="py-2 font-semibold">Orders needed per customer just to break even on CAC</th><td className={num}>{highCacPayback.ordersToBreakEven} orders</td></tr>
        </tbody>
      </table></div>
      <p className={body}><strong>Stop-loss decision rule:</strong> Because {formatMoney(highCacIllustrativeScenario.cac)} CAC is more than 4&times; the {formatMoney(highCacUnit.contributionMargin)} contribution margin in this illustrative scenario, the campaign cannot pay back on order one. Either (1) pause spend until creative/targeting brings CAC under your contribution margin, (2) raise AOV with bundles or minimum-order thresholds, or (3) confirm from real cohort data that repeat orders reliably deliver at least {highCacPayback.ordersToBreakEven} profitable orders per acquired customer inside your cash window.</p>
    </section>

    <section className="mt-12 max-w-3xl" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>
      {faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}
    </section>

    <p className="mt-12 text-sm text-slate-500">FeeFact is an independent tool, not affiliated with TikTok, ByteDance, or Meta. Related: <Link className={link} href="/tiktok-shop-referral-fee">TikTok Shop referral fee</Link> · <Link className={link} href="/tiktok-shop-shipping-fees">TikTok Shop shipping fees</Link> · <Link className={link} href="/tiktok-shop-affiliate-commission">TikTok Shop affiliate commission</Link> · <Link className={link} href="/tools/batch-sku-profit">Batch SKU profit calculator</Link></p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\u003c") }} />
  </main>;
}

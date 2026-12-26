import type { Metadata } from "next";
import Link from "next/link";

const title = "How to Check Your TikTok Shop Settlement Statement (2026)";

export const metadata: Metadata = {
  title: `${title} | FeeFact`,
  description: "How to read TikTok Shop Finances > Statements line by line, confirm official FBT and shipping charges, and troubleshoot unrecognized deductions on self-shipped orders.",
  alternates: { canonical: "https://feefact.com/how-to-check-tiktok-shop-settlement/" },
};

const sources = {
  financesFaq: "https://seller-us.tiktok.com/university/essay?knowledge_id=2470273945257771&lang=en",
  fbtIntro: "https://seller-us.tiktok.com/university/essay?knowledge_id=8644984183162670",
  fbtRateCard: "https://seller-us.tiktok.com/university/essay?knowledge_id=3507056320268087&lang=en",
  freeShippingFaq: "https://seller-us.tiktok.com/university/essay?knowledge_id=4442975095555886&lang=en",
  sellerShipping: "https://seller-us.tiktok.com/university/essay?knowledge_id=8308896260065025&lang=en",
  shippingProtection: "https://seller-us.tiktok.com/university/essay?knowledge_id=3569596666382098",
  tiktokShipping: "https://seller-us.tiktok.com/university/essay?knowledge_id=1830506744514347&lang=en",
} as const;

const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const link = "font-semibold text-indigo-700 underline";

const faqs = [
  {
    question: "Does TikTok Shop publish a $0.77 FBT fee for self-shipped orders?",
    answer: "No. TikTok Shop's published US documentation and 24 FBT rate-card tables do not state any $0.77 FBT fee or any rule charging FBT fulfillment fees on Seller Shipping orders. Official documentation states that FBT Fulfillment Fee (Debit) applies to FBT orders when delivered.",
  },
  {
    question: "Is a $0.77 charge related to the $0.75 FBT reimbursement or the old $0.80 subsidy?",
    answer: "No. Published TikTok Shop pages list a $0.75 per-unit reimbursement for FBT sellers who opt out of threshold-free shipping on non-qualifying orders (and discontinued May 29, 2025 Co-Funded Free Shipping subsidies of $0.75 per item for FBT and $0.80 per order for Seller/TikTok Shipping). Those are reimbursements or historical subsidies, not debits, and neither equals $0.77.",
  },
  {
    question: "What optional fee can automatically appear on Seller Shipping orders?",
    answer: "If a shop enrolls in the optional third-party Seller Shipping Protection Program (Seel/Route), TikTok Shop documentation states an initial service fee of 1.2% of the package's pre-tax item value (minimum $0.01) is automatically deducted from the seller balance per package after carrier pickup.",
  },
  {
    question: "How should I investigate an unrecognized fee line on my statement?",
    answer: "Open Finances > Statements in Seller Center, inspect the exact fee line name on the order detail, confirm whether that SKU was fulfilled by FBT or Seller Shipping, check whether Seller Shipping Protection or a refund/adjustment applies, and open a Seller Center support ticket with the order ID and statement screenshot if the line does not match published rates.",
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

function ScrollHint() {
  return <p data-scroll-hint className="mt-4 text-xs text-slate-500 sm:hidden">Scroll horizontally to see all columns →</p>;
}

export default function SettlementCheckPage() {
  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700">TikTok Shop US · Settlement Audit</p>
    <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
    <p className="mt-5 text-lg text-slate-600">When your payout is lower than expected, every deduction lives inside Seller Center&apos;s order-level statement breakdown. Here is what official TikTok Shop US rules say about FBT vs. self-shipped deductions, and how to investigate an unrecognized line item.</p>
    <p className="mt-3 text-sm text-slate-500">Official TikTok Shop US documentation checked December 18, 2026.</p>

    <section className={card} aria-labelledby="statement-structure">
      <h2 id="statement-structure" className="text-2xl font-bold">1. What your settlement statement shows (official rule)</h2>
      <p className={body}>Per <a className={link} href={sources.financesFaq} rel="noopener noreferrer" target="_blank">TikTok Shop Academy: Finances Page FAQ</a> (updated December 11, 2026), your settlement statement provides a detailed breakdown of how the settlement amount for each settled order is calculated, including revenue, refunds, fees, and adjustments.</p>
      <ScrollHint />
      <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Official TikTok Shop US fulfillment and shipping fee rules</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2 pr-4">Fulfillment / program</th><th scope="col" className="py-2 pr-4">Official published rule</th><th scope="col" className="py-2">Official source</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Fulfilled by TikTok (FBT)</th><td className="py-3 pr-4 text-slate-700">Requires enrolling in Seller Center &gt; Fulfilled by TikTok, setting up SKUs, and shipping inventory to FBT. Statement line <strong>FBT Fulfillment Fee (Debit)</strong> &ldquo;applies to all FBT orders&rdquo; and is deducted from revenue when orders are delivered (rate card effective Nov 1, 2026: from $4.28 for 1 unit up to 4 oz to $98.98 for 149+ to 150 lb). Storage, Hub, and VAS fees are automatically deducted from GMV once settled.</td><td className="py-3 align-top"><a className={link} href={sources.fbtRateCard} rel="noopener noreferrer" target="_blank">FBT Rate Card &amp; FAQ</a> · <a className={link} href={sources.fbtIntro} rel="noopener noreferrer" target="_blank">FBT Intro</a></td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">FBT shipping offset lines</th><td className="py-3 pr-4 text-slate-700">FBT statements can display <em>Customer Paid Shipping Fee (Credit)</em>, <em>TikTok Shop Shipping Incentives (Credit)</em>, and <em>Customer Shipping Fee Offset (Debit)</em> so the net shipping impact is zero (&ldquo;no net gain or loss&rdquo;).</td><td className="py-3 align-top"><a className={link} href={sources.fbtRateCard} rel="noopener noreferrer" target="_blank">FBT Rate Card &amp; FAQ</a></td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Seller Shipping (self-shipped)</th><td className="py-3 pr-4 text-slate-700">Sellers fulfill orders through their own chosen logistics carriers. Official documentation does not list an FBT fulfillment fee for Seller Shipping orders.</td><td className="py-3 align-top"><a className={link} href={sources.sellerShipping} rel="noopener noreferrer" target="_blank">Seller Shipping Overview</a></td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Seller Shipping Protection (optional)</th><td className="py-3 pr-4 text-slate-700">Optional third-party program (Seel/Route): initial service fee is <strong>1.2% of the package&apos;s pre-tax item value</strong> (minimum $0.01), automatically deducted from the seller balance per package after carrier pickup.</td><td className="py-3 align-top"><a className={link} href={sources.shippingProtection} rel="noopener noreferrer" target="_blank">Seller Shipping Protection</a></td></tr>
          <tr><th scope="row" className="py-3 pr-4 font-medium align-top">TikTok Shipping surcharges</th><td className="py-3 pr-4 text-slate-700">Overweight surcharges (&gt;50 lb $10.15; &gt;100 lb $79.99) and oversize surcharges ($10.15 / $79.99, effective Oct 5, 2026 PT), plus a warehouse mismatch handling fee ($1/unit, expected early 2027).</td><td className="py-3 align-top"><a className={link} href={sources.tiktokShipping} rel="noopener noreferrer" target="_blank">What is TikTok Shipping?</a></td></tr>
        </tbody>
      </table></div>
    </section>

    <section id="unrecognized-fbt-charge" className={card} aria-labelledby="unrecognized-heading">
      <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">Official Policy vs. Community Report</div>
      <h2 id="unrecognized-heading" className="mt-3 text-2xl font-bold">2. About community reports of a &ldquo;$0.77 FBT fee&rdquo; on self-shipped orders</h2>
      <p className={body}><strong>What official documentation says:</strong> Across TikTok Shop US&apos;s published FBT, Seller Shipping, Free Shipping, and Finances documentation—including all 24 published FBT rate-card tables checked on December 18, 2026—there is <strong>no published &ldquo;$0.77 FBT fee&rdquo;</strong> and <strong>no published rule</strong> stating that Seller Shipping orders are charged FBT fulfillment fees.</p>
      <p className={body}><strong>Do not confuse $0.77 with nearby reimbursement numbers:</strong> Official pages mention <strong>$0.75</strong> (the per-unit reimbursement for FBT sellers who opt out of threshold-free shipping on orders under $30, as well as the historical FBT Co-Funded Free Shipping subsidy discontinued May 29, 2025) and <strong>$0.80</strong> (the historical per-order Seller/TikTok Shipping subsidy discontinued May 29, 2025, per <a className={link} href={sources.freeShippingFaq} rel="noopener noreferrer" target="_blank">Free Shipping FAQ Guide</a>). Both are reimbursements or discontinued subsidies—not debits—and neither equals $0.77. Official docs also do not state whether having both FBT and self-shipped SKUs in the same shop can trigger an FBT debit on a self-shipped order.</p>
    </section>

    <section id="troubleshooting-checklist" className={card} aria-labelledby="checklist-heading">
      <div className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">Seller Troubleshooting Checklist (Not an Official Diagnosis)</div>
      <h2 id="checklist-heading" className="mt-3 text-2xl font-bold">3. Five-step checklist for any unrecognized deduction</h2>
      <ol className="mt-4 list-decimal space-y-3 pl-5 text-slate-700 leading-relaxed">
        <li><strong>Read the exact line-item name in Finances &gt; Statements.</strong> Open the order&apos;s settlement detail and check the literal label (is it actually labeled <em>FBT</em>, or is it a <em>Shipping</em>, <em>Protection</em>, or <em>Adjustment</em> line?).</li>
        <li><strong>Verify the order&apos;s fulfillment method.</strong> Confirm in the order details whether that specific SKU or sub-order was fulfilled via FBT (for example, if your shop holds mixed FBT and self-shipped inventory).</li>
        <li><strong>Check optional per-package services.</strong> Confirm whether your shop is enrolled in Seller Shipping Protection (1.2% of pre-tax item value, minimum $0.01 per package) or another add-on service.</li>
        <li><strong>Check for refunds, adjustments, or subsidy reversals.</strong> Look at whether the deduction is an adjustment or clawback from a prior order, return, or shipping incentive rather than a base fulfillment fee.</li>
        <li><strong>Open a Seller Center support ticket with evidence.</strong> If the line still cannot be mapped to any published fee schedule, submit the exact order ID, statement date, and line-item screenshot to Seller Center Support for an official written explanation.</li>
      </ol>
    </section>

    <section className="mt-12 max-w-3xl" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>
      {faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}
    </section>

    <p className="mt-12 text-sm text-slate-500">FeeFact is an independent tool, not affiliated with TikTok or ByteDance. Related: <Link className={link} href="/tiktok-shop-shipping-fees">TikTok Shop shipping &amp; FBT fees</Link> · <Link className={link} href="/tiktok-shop-referral-fee">TikTok Shop referral fee</Link> · <Link className={link} href="/tiktok-shop-refund-fee">TikTok Shop refund fee</Link> · <Link className={link} href="/tiktok-shop-smart-promotion-fee">TikTok Shop Smart Promotion fee</Link></p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\u003c") }} />
  </main>;
}

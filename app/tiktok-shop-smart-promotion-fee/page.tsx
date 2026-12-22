import type { Metadata } from "next";
import Link from "next/link";

const title = "TikTok Shop Smart Promotion Fee & LIVE Traffic Rules (2026)";

export const metadata: Metadata = {
  title: `${title} | FeeFact`,
  description: "Official US TikTok Shop Smart Promotion fee rules (3.5% store GMV, +1.0–2.0% during campaigns, opt-out anytime) and what official policies actually say about LIVE traffic reductions.",
  alternates: { canonical: "https://feefact.com/tiktok-shop-smart-promotion-fee/" },
};

const sources = {
  smartPromo: "https://seller-us.tiktok.com/university/essay?knowledge_id=4827354015483691&lang=en",
  referralFee: "https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en",
  policyPulse: "https://seller-us.tiktok.com/university/essay?knowledge_id=7096334743553838",
  liveWarnings: "https://seller-us.tiktok.com/university/essay?knowledge_id=5130820791011118",
  enforcement: "https://seller-us.tiktok.com/university/essay?knowledge_id=2380042836166443",
  fairPricing: "https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462",
  misleadingDiscount: "https://seller-us.tiktok.com/university/essay?knowledge_id=6083133872424718",
} as const;

const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const link = "font-semibold text-indigo-700 underline";

const faqs = [
  {
    question: "How much is the TikTok Shop US Smart Promotion fee?",
    answer: "Per TikTok Shop Academy's US Smart Promotion FAQ (updated December 13, 2026), Smart Promotion charges a fixed fee based on store GMV: 3.5% during non-campaign periods, with an increase of 1.0–2.0 percentage points during campaign periods. Confirm the active campaign rate in your Seller Center rate calendar.",
  },
  {
    question: "Can I opt out of Smart Promotions, and is there a budget cap?",
    answer: "Official documentation states you may opt out and opt in at any time, but if you are opted out on the last day of the month, that month's discount commitment is voided. Smart Promotion does not support setting a budget cap.",
  },
  {
    question: "Does opting out of Smart Promotions cause LIVE traffic throttling?",
    answer: "TikTok Shop's published policies do not state that opting out of Smart Promotions, or your pricing/promotion choices, causes LIVE traffic throttling. The Smart Promotion page only states that participating products can receive exposure across Shop Tab, Video, and LIVE. Published visibility reductions apply to policy violations such as prohibited items in LIVE, redirecting traffic off TikTok, fair-pricing violations, or misleading discount content.",
  },
  {
    question: "Does a Smart Promotion discount lower the referral fee base?",
    answer: "The Smart Promotion page does not state a referral-fee reduction. Under TikTok Shop US's referral fee formula, platform-funded discounts (Platform Discount) are added back into the referral fee calculation base, so platform-funded incentives do not shrink your referral fee.",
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

export default function SmartPromotionFeePage() {
  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700">TikTok Shop US · Promotions</p>
    <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
    <p className="mt-5 text-lg text-slate-600">Smart Promotion replaces the legacy Co-Funded Promotion (CFP) model for most US sellers with a store-GMV fee. Here are the official rules—and what official policies actually say about LIVE visibility.</p>
    <p className="mt-3 text-sm text-slate-500">Official TikTok Shop US documentation checked December 18, 2026.</p>

    <section className={card} aria-labelledby="sp-rules">
      <h2 id="sp-rules" className="text-2xl font-bold">Official US Smart Promotion rules</h2>
      <p className={body}>Source: <a className={link} href={sources.smartPromo} rel="noopener noreferrer" target="_blank">TikTok Shop Academy: US Smart Promotion Introduction / FAQ</a> (updated December 13, 2026).</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Official US Smart Promotion fee and eligibility rules</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2 pr-4">Rule</th><th scope="col" className="py-2">Official published detail</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Fee rate</th><td className="py-3 text-slate-700">Fixed fee based on store GMV: <strong>3.5% during non-campaign periods</strong>, with an increase of <strong>1.0–2.0 percentage points</strong> during campaign periods. Confirm active dates and rates in your Seller Center rate calendar.</td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Discount commitment</th><td className="py-3 text-slate-700">Platform distributes coupons, product incentives, and bonuses (bonuses fully funded by TikTok Shop). Platform-delivered discount rate is committed to be &ge; the fee rate you pay; any shortfall is compensated in Ad Credits within 30 business days after the cycle ends.</td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Eligibility</th><td className="py-3 text-slate-700">Shop Performance Score (SPS) &ge; 3.5 (or if no SPS, fewer than 3 prohibited-item/content violations in the past 30 days) and Account Health Rating (AHR) &gt; 150.</td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Opt-out &amp; budget cap</th><td className="py-3 text-slate-700">You can opt out and opt in at any time. If you are opted out on the last day of the month, that month&apos;s discount commitment is voided. <strong>No budget cap</strong> is supported.</td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Campaign prerequisite &amp; exclusions</th><td className="py-3 text-slate-700">Prerequisite for platform campaigns, Flash Sales, Premium Offers, and Weekly Promos (from April) and Brand Campaigns (from June) at no extra fee. Blacklisted PIDs do not receive SP discounts and (from June) are excluded from the SP fixed fee.</td></tr>
          <tr className="border-b"><th scope="row" className="py-3 pr-4 font-medium align-top">Statement label &amp; legacy CFP</th><td className="py-3 text-slate-700">Appears as <strong>Smart Promotion Fee</strong> on statements (legacy 2025 CFP appears as <em>Co-funded promotion service fee</em>; most sellers transitioned March 3, 2026). The SP discount shown on an order page is not equal to the seller&apos;s actual SP fee.</td></tr>
          <tr><th scope="row" className="py-3 pr-4 font-medium align-top">Referral fee base</th><td className="py-3 text-slate-700">The SP FAQ does not mention reducing referral fees. Under <a className={link} href={sources.referralFee} rel="noopener noreferrer" target="_blank">Category Referral Rates</a>, platform-funded discounts are added back to the referral fee base.</td></tr>
        </tbody>
      </table></div>
    </section>

    <section id="smart-promotions-and-live-traffic" className={card} aria-labelledby="live-traffic-heading">
      <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">Official Policy vs. Community Speculation</div>
      <h2 id="live-traffic-heading" className="mt-3 text-2xl font-bold">Do Smart Promotions or pricing trigger LIVE traffic throttling?</h2>
      <p className={body}><strong>Official status: Not stated in published policy.</strong> None of TikTok Shop US&apos;s published Smart Promotion, LIVE, or Seller Enforcement pages state that opting out of Smart Promotions, setting normal prices, or skipping promotions causes LIVE traffic throttling. The <a className={link} href={sources.smartPromo} rel="noopener noreferrer" target="_blank">Smart Promotion FAQ</a> only notes that enrolled products can receive exposure across Shop Tab, Video, and LIVE—it does not state a traffic penalty for opting out.</p>
      <p className={body}><strong>What official policies DO list as reasons for LIVE warnings or reduced visibility:</strong></p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700 leading-relaxed">
        <li><strong>Non-compliant products in LIVE setup:</strong> <a className={link} href={sources.policyPulse} rel="noopener noreferrer" target="_blank">Policy Pulse (May 2026, updated Dec 11, 2026)</a> notes prompts flagging &ldquo;potential traffic impacts&rdquo; when non-compliant products are added to a LIVE setup.</li>
        <li><strong>LIVE content violations &amp; off-platform redirection:</strong> <a className={link} href={sources.liveWarnings} rel="noopener noreferrer" target="_blank">Guide to LIVE Content Warnings</a> (updated Jun 29, 2026) details a three-tier system (reminder &rarr; warning with possible product removal / violation points &rarr; LIVE interruption) and explicitly states &ldquo;redirecting traffic outside TikTok is not allowed.&rdquo;</li>
        <li><strong>Shop/product visibility enforcement:</strong> <a className={link} href={sources.enforcement} rel="noopener noreferrer" target="_blank">Seller Enforcement Policy</a> (updated Oct 9, 2026) lists &ldquo;Temporarily reducing the visibility of the shop or its products&rdquo; and campaign restrictions as enforcement actions for policy violations.</li>
        <li><strong>Misleading pricing or excessive shipping:</strong> <a className={link} href={sources.fairPricing} rel="noopener noreferrer" target="_blank">Fair Pricing Policy</a> (updated Nov 9, 2026) states misleading prices, abnormally low prices, or excessive shipping fees can result in AHR points, listing removal, or temporary visibility reduction.</li>
        <li><strong>Mismatched or expired discount claims:</strong> <a className={link} href={sources.misleadingDiscount} rel="noopener noreferrer" target="_blank">Misleading Discount Content Guide</a> (updated Aug 31, 2026) requires discounts shown in content to match the product page and expired discount content to be updated or removed.</li>
      </ul>
    </section>

    <section className="mt-12 max-w-3xl" aria-labelledby="faq-heading">
      <h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>
      {faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}
    </section>

    <p className="mt-12 text-sm text-slate-500">FeeFact is an independent tool, not affiliated with TikTok or ByteDance. Related: <Link className={link} href="/tiktok-shop-referral-fee">TikTok Shop referral fee</Link> · <Link className={link} href="/tiktok-shop-vs-amazon-fees">TikTok Shop vs Amazon fees</Link> · <Link className={link} href="/how-to-check-tiktok-shop-settlement">How to check your settlement</Link> · <Link className={link} href="/tiktok-shop-break-even-roas">Break-even ROAS &amp; CAC</Link></p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\u003c") }} />
  </main>;
}

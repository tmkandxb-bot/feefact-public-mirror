import type { Metadata } from "next";
import Link from "next/link";
import {
  bofuLongtailPages,
  bofuOfficialSources,
  bofuVerifiedOn,
  calcDiscountAndShippingFeeImpact,
  coFundedDiscountRules,
  type OfficialSourceKey,
} from "../../lib/bofuLongtail";

const pageMeta = bofuLongtailPages[3];

export const metadata: Metadata = {
  title: pageMeta.title,
  description: pageMeta.description,
  alternates: { canonical: pageMeta.canonical },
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

export default function CoFundedShippingDiscountFeesPage() {
  const scenarios = [
    calcDiscountAndShippingFeeImpact({
      label: "Free shipping (seller absorbs $5.09 shipping)",
      listPriceUsd: 35,
      sellerShippingCostUsd: 5.09,
    }),
    calcDiscountAndShippingFeeImpact({
      label: "Buyer-paid $5.09 shipping (no coupon)",
      listPriceUsd: 35,
      buyerShippingUsd: 5.09,
      sellerShippingCostUsd: 5.09,
    }),
    calcDiscountAndShippingFeeImpact({
      label: "Seller-funded $5.00 coupon + Free shipping",
      listPriceUsd: 35,
      sellerDiscountUsd: 5,
      sellerShippingCostUsd: 5.09,
    }),
    calcDiscountAndShippingFeeImpact({
      label: "Platform-funded $5.00 voucher + Free shipping",
      listPriceUsd: 35,
      platformDiscountUsd: 5,
      sellerShippingCostUsd: 5.09,
    }),
  ];

  const related = bofuLongtailPages.filter((p) => p.slug !== pageMeta.slug);

  const faqs = [
    {
      q: "Does TikTok Shop Co-Funded Free Shipping (CFFS) still pay the $0.80 or $0.75 subsidy?",
      a: "No. Per the official Free Shipping FAQ Guide, TikTok Shop ended Co-Funded Free Shipping (CFFS) on May 29, 2025. The $0.80/order subsidy for TikTok Shipping and Seller Shipping and the $0.75/item FBT subsidy were both discontinued.",
    },
    {
      q: "Do I get extra visibility by setting my Free Shipping threshold at $0 instead of $30?",
      a: "No. The official Free Shipping FAQ explicitly confirms that sellers receive the exact same Free Shipping program benefits (Shop Tab, For You, Flash Deals, free shipping badge/filter) whether their shop-level threshold is set at $0 or $30. To opt out for TikTok Shipping or Seller Shipping, set the threshold above $30.",
    },
    {
      q: "Why did TikTok Shop charge a referral fee on a TikTok-funded voucher?",
      a: "Because the official formula is Referral Fee = Rate × (Customer Payment + Platform Discount − Tax). Platform-funded vouchers are added back into the fee base (and reimbursed to you in settlement), whereas seller-funded coupons lower Customer Payment and reduce the referral fee base.",
    },
    {
      q: "How much does Seller Shipping Protection cost per package?",
      a: "TikTok Shop's public Seller Shipping Protection article confirms that optional protection is provided by Seel or Route, automatically deducted per eligible package after carrier pickup, and caps reimbursements at $15,000 per package, but does not publish a single fixed per-package fee rate — check the live Terms & Conditions card in Seller Center before registering.",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([{ "@context": "https://schema.org", "@type": "Article", headline: pageMeta.title, description: pageMeta.description, url: pageMeta.canonical, dateModified: bofuVerifiedOn, author: { "@type": "Organization", name: "FeeFact", url: "https://feefact.com/" } }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]) }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className={policyBadge}>TikTok Shop US · Official Policy Verified {bofuVerifiedOn}</span>
        <span className={badge}>CFFS Ended May 29, 2025</span>
      </div>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        TikTok Shop Co-Funded Free Shipping Ended: Discount &amp; Voucher Fee Impact
      </h1>

      <p className={body}>
        Many outdated seller spreadsheets still deduct a <strong>$0.80</strong> or <strong>$0.75</strong> Co-Funded
        Free Shipping (CFFS) subsidy that no longer exists. Under TikTok Shop US&apos;s{" "}
        <SourceLink id="freeShippingFaq" label="Free Shipping FAQ Guide" />, CFFS ended on{" "}
        <strong>May 29, 2025</strong>. Here is what replaced it, how the <strong>$30 shop threshold</strong> works,
        and how seller coupons vs. platform vouchers change your{" "}
        <SourceLink id="referralFee" label="6% US referral fee" />.
      </p>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">1. What Changed When CFFS Ended (May 29, 2025)</h2>
        <ul className="mt-4 list-disc space-y-2.5 pl-5 text-slate-700">
          <li>
            <strong>TikTok Shipping &amp; Seller Shipping:</strong> The{" "}
            <strong>${coFundedDiscountRules.endedTikTokSellerShippingSubsidyUsd.toFixed(2)} per-order subsidy</strong>{" "}
            was discontinued. Sellers enrolled in the Free Shipping program cover shipping costs themselves (
            <SourceLink id="freeShippingFaq" label="Free Shipping FAQ" />).
          </li>
          <li>
            <strong>Fulfilled by TikTok (FBT):</strong> The{" "}
            <strong>${coFundedDiscountRules.endedFbtPerItemSubsidyUsd.toFixed(2)} per-item CFFS subsidy</strong> was
            discontinued; sellers pay the standard FBT fulfillment fee while shoppers keep free shipping benefits (see
            our{" "}
            <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-fbt-fees-storage-cost/">
              FBT Fees &amp; Opt-Out guide
            </Link>{" "}
            for the separate FBT no-threshold opt-out rule).
          </li>
          <li>
            <strong>The $30 threshold rule:</strong> Setting a shop-level Free Shipping threshold at{" "}
            <strong>$30 or less</strong> ($0 through $30) unlocks the <em>same</em> Shop Tab, For You, Flash Deals,
            creator broadcast, and Free Shipping badge/filter benefits. To avoid participation for TikTok Shipping or
            Seller Shipping, set your threshold <strong>above $30</strong> (
            <SourceLink id="freeShippingSetup" label="Free Shipping Setup Guide" />).
          </li>
        </ul>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          2. Seller Coupon vs. Platform Voucher vs. Free Shipping (6% Fee Math)
        </h2>
        <p className={body}>
          Official US formula: <code>Referral Fee = Rate × (Customer Payment + Platform Discount − Tax)</code> (
          <SourceLink id="referralFee" label="Referral Fees by Category" />). Using an illustrative{" "}
          <strong>$35.00</strong> list price and <strong>$5.09</strong> carrier cost (official 11 oz LIVE Standard
          Delivery example, <SourceLink id="liveFlatShipping" label="What Is TikTok Shipping LIVE Flat Rate" />):
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Illustrative Scenario</th>
                <th className={num}>Buyer Pays (Pre-Tax)</th>
                <th className={num}>Fee Base</th>
                <th className={num}>6% Ref Fee</th>
                <th className={num}>Net Before COGS</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.label} className="border-b last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                    {s.label}
                  </th>
                  <td className={num}>{usd(s.customerPaymentPreTaxUsd)}</td>
                  <td className={num}>{usd(s.referralFeeBaseUsd)}</td>
                  <td className={num}>{usd(s.referralFeeUsd)}</td>
                  <td className={`${num} font-semibold`}>{usd(s.netBeforeCogsUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-slate-600">
          <strong>Key takeaway:</strong> A <strong>$5.00 seller coupon</strong> trims your referral fee by $0.30 ($2.10
          → $1.80), but cuts your net payout by <strong>$4.70</strong>. A <strong>$5.00 TikTok-funded voucher</strong>{" "}
          keeps the referral fee at $2.10 (calculated on $35.00), while leaving your net payout{" "}
          <strong>$4.70 higher</strong> than self-funding the same $5.00 discount.
        </p>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          3. Watch Out for Optional Seller Shipping Protection Deductions
        </h2>
        <p className={body}>
          If you enroll in the optional{" "}
          <SourceLink id="sellerShippingProtection" label="Seller Shipping Protection Program" /> (for merchant-fulfilled
          packages via third-party providers <strong>Seel</strong> or <strong>Route</strong>), an automatic per-package
          service fee is deducted from your seller balance after carrier pickup and appears on Seller Center invoices.
          Eligible outbound losses (lost in transit, damage, delivered-but-not-received) are reimbursable up to{" "}
          <strong>$15,000 per package</strong>.
        </p>
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Not fixed in public official docs:</strong> The public Seller Shipping Protection article does not
          list a fixed per-package fee dollar amount or percentage. Check your Seller Center enrollment Terms &amp;
          Conditions card before activating it, and confirm whether your withdrawal completed (normally takes ~5
          seconds once submitted).
        </div>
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
          {(["freeShippingFaq", "freeShippingSetup", "referralFee", "liveFlatShipping", "sellerShippingProtection", "tiktokShipping"] as const).map(
            (k) => {
              const s = bofuOfficialSources[k];
              return (
                <li key={k}>
                  <SourceLink id={k} /> — official page updated {s.updatedAt}, verified {s.verifiedOn}.
                </li>
              );
            }
          )}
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
          <Link href="/tiktok-shop-refund-fee/" className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50">
            <div className="font-semibold text-indigo-700">TikTok Shop Refund Fee &amp; Return Shipping →</div>
            <p className="mt-1 text-xs text-slate-600">See how refund administration fees and returns impact net margin.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}

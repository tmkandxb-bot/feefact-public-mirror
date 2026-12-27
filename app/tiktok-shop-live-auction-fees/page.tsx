import type { Metadata } from "next";
import Link from "next/link";
import {
  bofuLongtailPages,
  bofuOfficialSources,
  bofuVerifiedOn,
  calcLiveAuctionMargin,
  liveAuctionRules,
  type OfficialSourceKey,
} from "../../lib/bofuLongtail";

const pageMeta = bofuLongtailPages[2];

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

export default function LiveAuctionFeesPage() {
  const sepShip6 = calcLiveAuctionMargin({
    winningBidUsd: 15,
    buyerShippingUsd: 5.09,
    sellerShippingCostUsd: 5.09,
    referralRate: liveAuctionRules.standardUsRate,
  });
  const freeShip6 = calcLiveAuctionMargin({
    winningBidUsd: 20.09,
    buyerShippingUsd: 0,
    sellerShippingCostUsd: 5.09,
    referralRate: liveAuctionRules.standardUsRate,
  });
  const sepShip4 = calcLiveAuctionMargin({
    winningBidUsd: 15,
    buyerShippingUsd: 5.09,
    sellerShippingCostUsd: 5.09,
    referralRate: liveAuctionRules.newAuctionSellerRate,
  });
  const highValue3 = calcLiveAuctionMargin({
    winningBidUsd: 600,
    buyerShippingUsd: 5.09,
    sellerShippingCostUsd: 5.09,
    referralRate: liveAuctionRules.existingHighValueRate,
  });
  const highValue6 = calcLiveAuctionMargin({
    winningBidUsd: 600,
    buyerShippingUsd: 5.09,
    sellerShippingCostUsd: 5.09,
    referralRate: liveAuctionRules.standardUsRate,
  });

  const related = bofuLongtailPages.filter((p) => p.slug !== pageMeta.slug);

  const faqs = [
    {
      q: "Does TikTok Shop charge referral fees on buyer-paid shipping in LIVE Auctions?",
      a: "Yes. Both the standard US Referral Fee policy and the 26Q4 Seller LIVE Auction Referral Fee Reduction Policy explicitly state: Referral Fee = Referral Fee Rate × (Customer Payment + Platform Discount − Tax), and the base includes the shipping fee paid by the customer.",
    },
    {
      q: "When does the 4% / 3% Q4 LIVE Auction referral fee reduction expire?",
      a: "The official policy period is October 1, 2026 00:00 through December 31, 2026 23:59 (PT). Unless TikTok Shop publishes a new 2027 incentive, standard category referral fees (6% for most US categories) apply afterward.",
    },
    {
      q: "Is it cheaper in referral fees to offer free shipping at a higher bid or charge shipping separately?",
      a: "If the buyer pays the exact same total amount (for example, $15.00 bid + $5.09 shipping vs. $20.09 bid with free shipping), the referral fee is identical because buyer-paid shipping is inside the referral fee base. Where LIVE sellers save real money is combining multiple winning bids from the same shopper into one <5 lb LIVE flat-rate package.",
    },
    {
      q: "How does TikTok Shipping LIVE Flat Rate work?",
      a: "Packages from LIVE orders weighing under 5 lbs (both actual and dimensional weight) automatically use weight-tier flat-rate pricing with no extra setup, whether shipping 1 order or multiple combined orders. Packages over 5 lbs use standard weight-and-distance rates.",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([{ "@context": "https://schema.org", "@type": "Article", headline: pageMeta.title, description: pageMeta.description, url: pageMeta.canonical, dateModified: bofuVerifiedOn, author: { "@type": "Organization", name: "FeeFact", url: "https://feefact.com/" } }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]) }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className={policyBadge}>TikTok Shop US · Verified {bofuVerifiedOn}</span>
        <span className={badge}>Q4 4%/3% Promo Ends Dec 31, 2026 23:59 PT</span>
      </div>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        TikTok Shop LIVE Auction Fees &amp; Flat-Rate Shipping Margin Guide
      </h1>

      <p className={body}>
        Low-AOV LIVE Auction sellers often get blindsided by two numbers: <strong>buyer-paid shipping is included in
        the referral fee base</strong>, and the{" "}
        <SourceLink id="auctionPromo" label="26Q4 Seller LIVE Auction Referral Fee Reduction" /> (4% / 3%) expires{" "}
        <strong>December 31, 2026 at 23:59 PT</strong>. Here is the exact official fee math plus how{" "}
        <SourceLink id="liveFlatShipping" label="TikTok Shipping LIVE Flat Rate" /> (&lt;5 lb combined bundles) protects
        your per-order margin.
      </p>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">1. Q4 2026 Auction Fee Reduction vs. Standard Rate</h2>
        <p className={body}>
          Official policy period: <strong>{liveAuctionRules.promoStartPt}</strong> to{" "}
          <strong>{liveAuctionRules.promoEndPt}</strong> (<SourceLink id="auctionPromo" label="Official Policy" />).
          No separate registration is required, but orders must use <strong>Seller LIVE Auction</strong> with a{" "}
          <strong>${liveAuctionRules.requiredStartingBidUsd} starting bid</strong>. Weekly cap:{" "}
          <strong>$400,000</strong> qualified LIVE Auction GMV per seller per week.
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[580px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Seller / Order Scenario</th>
                <th className="py-2 pr-4">Official Eligibility</th>
                <th className={num}>Referral Rate</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-900">
                  New Auction Sellers (Q4 promo)
                </th>
                <td className="py-2.5 pr-4 text-slate-700">
                  $1 starting bid; SPS ≥ 3.5 (or 0 / null); T0–T2 (L30D Live GMV &lt; $65K, excluding 3 consecutive
                  months of prior subsidies) or T3–T5 (≥ $65K) with $0 L30D auction GMV.
                </td>
                <td className={`${num} font-semibold text-emerald-700`}>4%</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-900">
                  Existing Auction Sellers — High-Value (Q4 promo)
                </th>
                <td className="py-2.5 pr-4 text-slate-700">
                  $1 starting bid; T3–T5 (L30D Live GMV ≥ $65K, L30D auction GMV &gt; 0, SPS ≥ 3.5) in 7 targeted
                  categories: <strong>$1,500+</strong> for Jewelry; <strong>$500+</strong> for Electronics,
                  Collectibles, Accessories, Tools, Bags, Shoes.
                </td>
                <td className={`${num} font-semibold text-emerald-700`}>3%</td>
              </tr>
              <tr>
                <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-900">
                  Standard US Rate (non-qualifying / after Dec 31, 2026 PT)
                </th>
                <td className="py-2.5 pr-4 text-slate-700">
                  Regular LIVE orders, auctions without $1 start, or orders after promo expiry (
                  <SourceLink id="referralFee" label="Referral Fees by Category" />).
                </td>
                <td className={`${num} font-semibold`}>6% (5% select fine jewelry / Pre-Owned)</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Note: The official policy page&apos;s top AI Summary mentions BFCM Nov 1–Dec 1 (3%–5%), whereas the official
          policy body table governs the full Oct 1 – Dec 31, 2026 PT window at 4% (New) and 3% (Existing high-value).
        </p>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          2. Worked Math: Free Shipping vs. Separate Shipping &amp; Post-Dec 31 Impact
        </h2>
        <p className={body}>
          Official formula: <code>Referral Fee = Rate × (Customer Payment + Platform Discount − Tax)</code>, including
          buyer-paid shipping (<SourceLink id="auctionPromo" label="Official Disclaimer" />). Using the official 11 oz
          LIVE Standard Delivery rate of <strong>$5.09</strong> (<SourceLink id="liveFlatShipping" label="Rate Card" />
          ):
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Illustrative Auction Scenario</th>
                <th className={num}>Fee Base</th>
                <th className={num}>Rate</th>
                <th className={num}>Referral Fee</th>
                <th className={num}>Net Before COGS</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  $15.00 bid + $5.09 buyer shipping (Standard 6%)
                </th>
                <td className={num}>{usd(sepShip6.referralFeeBaseUsd)}</td>
                <td className={num}>6%</td>
                <td className={num}>{usd(sepShip6.referralFeeUsd)}</td>
                <td className={`${num} font-semibold`}>{usd(sepShip6.netBeforeCogsUsd)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  $20.09 bid + Free shipping (Standard 6% — identical buyer total)
                </th>
                <td className={num}>{usd(freeShip6.referralFeeBaseUsd)}</td>
                <td className={num}>6%</td>
                <td className={num}>{usd(freeShip6.referralFeeUsd)}</td>
                <td className={`${num} font-semibold`}>{usd(freeShip6.netBeforeCogsUsd)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  $15.00 bid + $5.09 buyer shipping (Q4 New Seller 4%)
                </th>
                <td className={num}>{usd(sepShip4.referralFeeBaseUsd)}</td>
                <td className={num}>4%</td>
                <td className={num}>{usd(sepShip4.referralFeeUsd)}</td>
                <td className={`${num} font-semibold text-emerald-700`}>{usd(sepShip4.netBeforeCogsUsd)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  $600.00 Collectible + $5.09 shipping (Q4 High-Value 3%)
                </th>
                <td className={num}>{usd(highValue3.referralFeeBaseUsd)}</td>
                <td className={num}>3%</td>
                <td className={num}>{usd(highValue3.referralFeeUsd)}</td>
                <td className={`${num} font-semibold text-emerald-700`}>{usd(highValue3.netBeforeCogsUsd)}</td>
              </tr>
              <tr>
                <th scope="row" className="py-2.5 pr-4 font-medium text-slate-900">
                  $600.00 Collectible + $5.09 shipping (Post-Dec 31 Standard 6%)
                </th>
                <td className={num}>{usd(highValue6.referralFeeBaseUsd)}</td>
                <td className={num}>6%</td>
                <td className={num}>{usd(highValue6.referralFeeUsd)}</td>
                <td className={`${num} font-semibold text-amber-800`}>{usd(highValue6.netBeforeCogsUsd)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">3. Official LIVE Flat-Rate Shipping (&lt; 5 lbs) &amp; Bundling</h2>
        <p className={body}>
          Under <SourceLink id="liveFlatShipping" label="TikTok Shipping LIVE Flat Rate" />, packages under{" "}
          <strong>5 lbs</strong> (actual and dimensional weight) automatically qualify for weight-tier flat rates.
          Note: Peak-season Standard Delivery rate adjustments run <strong>October 5, 2026 – January 17, 2027 (PT)</strong>{" "}
          (Collection by TikTok / CBT rates remain unchanged). Combining multiple LIVE wins from the same shopper into
          one package dramatically cuts per-order shipping cost:
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Official Example Package</th>
                <th className={num}>CBT (LIVE)</th>
                <th className={num}>Std Delivery (LIVE)</th>
                <th className={num}>Std Non-LIVE (Zone 5)</th>
              </tr>
            </thead>
            <tbody>
              {liveAuctionRules.officialFlatRateExamples.map((row) => (
                <tr key={row.packageDesc} className="border-b last:border-0">
                  <th scope="row" className="py-2 pr-4 font-medium text-slate-900">
                    {row.packageDesc}
                  </th>
                  <td className={num}>{usd(row.cbtLiveUsd)}</td>
                  <td className={`${num} font-semibold`}>{usd(row.stdLiveUsd)}</td>
                  <td className={num}>{usd(row.stdNonLiveZone5Usd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Source: official flat-rate examples in <SourceLink id="liveFlatShipping" label="What Is TikTok Shipping LIVE Flat Rate" /> (official page updated 2026-12-11, verified {bofuVerifiedOn}).
        </p>
        <p className="mt-3 text-xs text-slate-500">
          You can also enable <strong>Capped shipping fee for LIVE orders</strong> in Seller Center; once a shopper hits
          the cap during a LIVE session, the seller covers remaining eligible shipping fees.
        </p>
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
          {(["auctionPromo", "auctionGuide", "liveFlatShipping", "referralFee"] as const).map((k) => {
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
          <Link href="/tiktok-shop-referral-fee/" className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50">
            <div className="font-semibold text-indigo-700">TikTok Shop Referral Fee by Category →</div>
            <p className="mt-1 text-xs text-slate-600">Full US 6% / 5% category table and high-value tier rules.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}

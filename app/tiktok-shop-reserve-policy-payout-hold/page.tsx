import type { Metadata } from "next";
import Link from "next/link";
import {
  bofuLongtailPages,
  bofuOfficialSources,
  bofuVerifiedOn,
  calcReserveCashflowImpact,
  reservePolicyRules,
  type OfficialSourceKey,
} from "../../lib/bofuLongtail";

const pageMeta = bofuLongtailPages[0];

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

export default function ReservePolicyPayoutHoldPage() {
  const scenarios = [0.1, 0.2, 0.3].map((rate) =>
    calcReserveCashflowImpact({
      monthlyDeliveredNetUsd: 20_000,
      illustrativeReserveRate: rate,
    })
  );

  const related = bofuLongtailPages.filter((p) => p.slug !== pageMeta.slug);

  const faqs = [
    {
      q: "Is a TikTok Shop Reserve the same as a Seller Deposit?",
      a: "No. A reserve is a temporary 30-day rolling hold taken out of each delivered order's earnings under the US Dynamic Settlement and Reserve Policy to cover potential returns or refunds. It is separate from cross-border store deposits.",
    },
    {
      q: "How long does TikTok Shop hold reserve funds?",
      a: "Under the official US Dynamic Settlement and Reserve Policy, reserve funds for each delivered order are retained for 30 days from the delivery date. Unused reserve funds are released after 30 days.",
    },
    {
      q: "Does TikTok Shop publish exact percentages for Reserve Level 1, Level 2, and Level 3?",
      a: "No. The public Dynamic Settlement and Reserve Policy confirms there are 3 reserve levels (Level 1, Level 2, Level 3) and 5 settlement tiers, but does not publish fixed reserve percentages or fixed day counts per tier. Check your assigned tier and level in Seller Center.",
    },
    {
      q: "When can my Settlement Tier or Reserve Level change?",
      a: "TikTok Shop evaluates shops on the 1st day of every month using Shop Performance Score (aim for SPS above 4.0), successfully delivered orders in the previous 15–45 days, and any temporary account restrictions. However, TikTok Shop can also place a shop into the Deferred Settlement Period or adjust reserve levels at any time during the month for security checks.",
    },
  ];

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([{ "@context": "https://schema.org", "@type": "Article", headline: pageMeta.title, description: pageMeta.description, url: pageMeta.canonical, dateModified: bofuVerifiedOn, author: { "@type": "Organization", name: "FeeFact", url: "https://feefact.com/" } }, { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }]) }} />
      <div className="flex flex-wrap items-center gap-2">
        <span className={policyBadge}>TikTok Shop US · Official Policy Verified {bofuVerifiedOn}</span>
        <span className={badge}>30-Day Rolling Reserve</span>
      </div>

      <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        TikTok Shop Reserve Policy &amp; Payout Holds: 30-Day Rolling Cash Impact
      </h1>

      <p className={body}>
        If your TikTok Shop settlement looks smaller than your net profit, check whether part of each delivered order is
        being held in <strong>Reserve</strong>. Under TikTok Shop US&apos;s{" "}
        <SourceLink id="reservePolicy" label="Dynamic Settlement and Reserve Policy" /> (updated July 31, 2026), every
        shop is assigned both a <strong>Settlement Tier</strong> (when earnings pay out) and a{" "}
        <strong>Reserve Level</strong> (the portion held for <strong>30 days from delivery</strong> to cover returns or
        refunds).
      </p>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">1. Official Rules at a Glance</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          <li>
            <strong>Monthly evaluation date:</strong> The <strong>1st day of every month</strong> (
            <SourceLink id="reservePolicy" label="Dynamic Settlement & Reserve Policy" />).
          </li>
          <li>
            <strong>Evaluation inputs:</strong> Shop Performance Score (<strong>SPS &gt; 4.0</strong> recommended for
            better terms), successfully delivered orders in the previous <strong>15–45 days</strong>, and temporary
            account restrictions (if any).
          </li>
          <li>
            <strong>Reserve hold window:</strong> <strong>30 days from the delivery date</strong> for each delivered
            order. Unused funds are released automatically after 30 days.
          </li>
          <li>
            <strong>5 Settlement Tiers &amp; 3 Reserve Levels:</strong> Introductory, Standard, Accelerated, Express,
            and Deferred settlement tiers; Reserve Level 1, Level 2, and Level 3.
          </li>
          <li>
            <strong>Optional Daily Advance:</strong> Eligible sellers can access up to <strong>80%</strong> of the
            shipment amount the day after shipment through third-party financing partner <strong>Storfund</strong> (
            <SourceLink id="reservePolicy" label="Policy Note" />).
          </li>
        </ul>

        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <strong>Not fixed in public official docs:</strong> TikTok Shop&apos;s public Dynamic Settlement and Reserve
          Policy does <em>not</em> publish fixed settlement day counts for each of the 5 tiers, fixed reserve
          percentages for Level 1 / Level 2 / Level 3, or Storfund&apos;s Daily Advance financing fee. Check your live
          Seller Center Finances tab (<SourceLink id="financesFaq" label="Finances Page FAQ" />) for the exact tier and
          reserve percentage currently assigned to your shop.
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">2. The 5 Official Settlement Tiers</h2>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Settlement Tier</th>
                <th className="py-2 pr-4">Official Scope</th>
                <th className="py-2">Publicly Fixed Day Count?</th>
              </tr>
            </thead>
            <tbody>
              {reservePolicyRules.settlementTiers.map((tier) => (
                <tr key={tier.name} className="border-b last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-900">
                    {tier.name}
                  </th>
                  <td className="py-2.5 pr-4 text-slate-700">{tier.who}</td>
                  <td className="py-2.5 text-slate-600">{tier.exactDaysInPublicDoc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">
          3. Illustrative Working-Capital Impact (30-Day Rolling Reserve)
        </h2>
        <p className={body}>
          Because TikTok Shop does not publish fixed percentages for Reserve Level 1, 2, or 3, the table below shows an{" "}
          <strong>illustrative cash-flow stress test</strong> on <strong>$20,000/month</strong> in net delivered order
          earnings across hypothetical 10%, 20%, and 30% reserve rates, alongside the official{" "}
          <strong>80% Daily Advance</strong> ceiling (<SourceLink id="reservePolicy" label="Source" />).
        </p>
        <ScrollHint />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b text-slate-500">
                <th className="py-2 pr-4">Illustrative Reserve Rate</th>
                <th className={num}>Monthly Delivered Net</th>
                <th className={num}>Held for 30 Days</th>
                <th className={num}>Paid at Settlement</th>
                <th className={num}>80% Daily Advance Ceiling*</th>
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s) => (
                <tr key={s.illustrativeReserveRate} className="border-b last:border-0">
                  <th scope="row" className="py-2.5 pr-4 font-semibold text-slate-900">
                    {Math.round(s.illustrativeReserveRate * 100)}% (illustrative)
                  </th>
                  <td className={num}>{usd(s.monthlyDeliveredNetUsd)}</td>
                  <td className={`${num} font-semibold text-amber-800`}>{usd(s.heldIn30DayReserveUsd)}</td>
                  <td className={num}>{usd(s.releasedAtSettlementUsd)}</td>
                  <td className={num}>{usd(s.dailyAdvanceMaxUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          *Illustrative working-capital model. Daily Advance eligibility and financing cost are set by Storfund based on
          business performance and are not fixed in public policy docs.
        </p>
      </section>

      <section className={card}>
        <h2 className="text-xl font-bold text-slate-900">4. Seller Checklist to Reduce Reserve Friction</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-700">
          <li>
            Keep your <strong>Shop Performance Score (SPS) above 4.0</strong> before the{" "}
            <strong>1st-of-month</strong> review (<SourceLink id="reservePolicy" label="Official Policy" />).
          </li>
          <li>
            Maintain steady delivered order volume across the rolling <strong>15–45 day</strong> lookback window and
            avoid temporary account restrictions that trigger a mid-month <strong>Deferred Settlement Period</strong>.
          </li>
          <li>
            Separate <strong>profitability</strong> (referral fee, shipping, COGS, returns) from{" "}
            <strong>cash timing</strong> (30-day reserve holds) when checking your{" "}
            <Link className="font-semibold text-indigo-700 underline" href="/tools/batch-sku-profit/">
              Batch SKU Profit calculator
            </Link>{" "}
            and{" "}
            <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-referral-fee/">
              US Referral Fee table
            </Link>
            .
          </li>
        </ol>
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
          {(["reservePolicy", "reservePolicyLegacy", "financesFaq"] as const).map((k) => {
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
          <Link href="/tools/batch-sku-profit/" className="rounded-xl border p-4 hover:border-indigo-300 hover:bg-slate-50">
            <div className="font-semibold text-indigo-700">Batch SKU Profit Calculator →</div>
            <p className="mt-1 text-xs text-slate-600">Check per-SKU net profit across your catalog before scaling ad spend.</p>
          </Link>
        </div>
      </section>
    </main>
  );
}

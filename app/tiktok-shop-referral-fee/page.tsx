import type { Metadata } from "next";
import { highValuePromo as promo, highValueThresholds, rates, sources, type SourceKey } from "../../lib/feeChanges";
import { baseExample, exceptions, highValueSales, referralFee, standardCategories, topLevelCategoryCount, verifiedOn } from "../../lib/referralFee";

const description = "TikTok Shop's US referral fee from the official table: 6% for most categories, 5% for five fine-jewelry sub-categories and Pre-Owned. UK and EU: 9%.";

const title = "TikTok Shop Official Category Referral Fee Rates";
const heading = "Official TikTok Shop Referral Fee by Category";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://feefact.com/tiktok-shop-referral-fee/" },
  openGraph: { title, description, url: "https://feefact.com/tiktok-shop-referral-fee/" },
  twitter: { title },
};

const link = "font-semibold text-indigo-700 underline";
const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const note = "mt-4 text-sm leading-relaxed text-slate-500";
const cell = "py-2 pr-4 align-top";
const num = "py-2 pl-4 text-right tabular-nums";
const tierNum = "py-2 pl-2 text-right tabular-nums sm:pl-4";
const percent = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;
const usd = (amount: number) => `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const usd0 = (amount: number) => `$${amount.toLocaleString("en-US")}`;

function Source({ id, children }: { id: SourceKey; children?: React.ReactNode }) {
  return <a className="underline" href={sources[id].url} rel="noopener noreferrer" target="_blank">{children ?? sources[id].title}</a>;
}

export default function ReferralFeePage() {
  const { us, uk, eu, auction } = rates;
  const promoPeriod = `${promo.from} to ${promo.through}`;
  const thresholdList = highValueThresholds.map(usd0).join(", ").replace(/, ([^,]*)$/, " or $1");
  const [lowTier, midTier, highTier] = highValueThresholds;
  const promoShort = `From ${promoPeriod}, the portion of an eligible product’s referral fee base above its category threshold (${thresholdList}) is charged ${percent(promo.rate)} in the categories TikTok lists`;
  const base = baseExample.item + baseExample.shipping - baseExample.sellerCoupon;
  const split = 5000;
  const over = split - midTier;
  const faqs = [
    { question: "Is the TikTok Shop referral fee 6% or 8% in the US?", answer: "6% for most categories, per TikTok's official published table dated December 1, 2026 (verified December 4, 2026). The 8% figure comes from a single August 2026 seller blog, is on no official table, and FeeFact could not verify it. On a $35.00 sale the referral fee is $2.10 at 6%; check your own rate line by line with the free Settlement Checker." },
    { question: "What is the TikTok Shop referral fee in the US?", answer: `${percent(us.standard)} for most categories. TikTok's published table, dated ${sources.usReferral.pageDate}, charges ${percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and for Pre-Owned. ${promoShort}.` },
    { question: "Is the referral fee the same for every category?", answer: `No. Of the ${topLevelCategoryCount} top-level US categories, ${standardCategories.length} have a base rate of ${percent(us.standard)} in every sub-category. Jewelry Accessories & Derivatives has five sub-categories at ${percent(us.jewelryAndPreOwned)}, and Pre-Owned is ${percent(us.jewelryAndPreOwned)}. ${promoShort}; up to the threshold the category rate still applies.` },
    { question: "What is the referral fee calculated on?", answer: "On customer payment plus platform discount, minus tax. TikTok's page states that this base includes the shipping fee paid by the customer." },
    { question: "What is the referral fee in the UK and EU?", answer: `The UK commission fee is ${percent(uk.standard)}, VAT included. The EU commission is ${percent(eu.standard)}, with ${percent(eu.electronics)} for the listed Electronics categories. Both markets publish reductions for eligible sellers.` },
    { question: "Does affiliate commission stack on top of the referral fee?", answer: "Yes. Creator commission is set by the seller and is charged separately from the referral fee." },
    { question: "How do I check the rate I am actually charged?", answer: "Divide the referral fee on a settlement line by its fee base and compare the result with the rate for that product's category. The Settlement Checker does this for every line of a settlement file." },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight">{heading}</h1>
    <p className="mt-5 text-lg text-slate-600">The US referral fee by category, how the fee base is worked out, and the UK and EU rates, taken only from TikTok Shop&apos;s own published pages.</p>
    <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">This page is the official category referral-fee table and fee-base rules. For the full seller fee stack, open <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-fees/">TikTok Shop 2026 full seller fee stack</a>. If a payout deducted more than 6%, use <a className="font-semibold text-indigo-700 underline" href="/why-tiktok-shop-deducted-more-than-6-percent/">why a TikTok Shop payout deducted more than 6%</a>.</p>
    <p className="mt-3 text-sm text-slate-500">Maintained by FeeFact · We re-verify rates monthly · Rates last verified: {verifiedOn}</p>

    <p className="mt-6 font-semibold leading-relaxed">The short answer: the US referral fee is {percent(us.standard)} for most categories, {percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and for Pre-Owned. Until {promo.through}, the portion of an eligible product’s referral fee base above its category threshold is charged {percent(promo.rate)} in the listed high-value categories. The UK and EU charge {percent(uk.standard)}.</p>

    <section className={card} aria-labelledby="six-or-eight" id="six-or-eight">
      <h2 className="text-2xl font-bold">Is the TikTok Shop referral fee 6% or 8% in the US?</h2>
      <p className={body}><strong>6%.</strong> That is the standard rate for most categories on TikTok&apos;s official published US table (page dated December 1, 2026; FeeFact last verified it on December 4, 2026). An 8% US rate circulates online, but it traces to a single August 2026 seller blog, appears on no official TikTok table we can check, and FeeFact could not verify it. Budget on 6% — and check your own settlement lines before believing either number.</p>
      <h3 className="mt-6 font-semibold">The evidence, in three layers</h3>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Official table.</strong> TikTok&apos;s <Source id="usReferral">US referral fee page</Source> lists 27 top-level categories: 25 charge 6% in every sub-category, five fine-jewelry sub-categories and Pre-Owned charge 5%. No category is listed at 8%.</li>
        <li><strong>The 8% claim.</strong> One seller blog in August 2026 reported an effective rate of 8% on settlement lines. A single report is not a rate change: no official page announced it, and the December 1, 2026 table still lists 6%.</li>
        <li><strong>Your own settlement.</strong> The deciding test is arithmetic on your lines: referral fee ÷ fee base. On a $35.00 sale the fee is $2.10 at 6% and would be $2.80 at 8% — a $0.70 difference per order. FeeFact&apos;s free <a className={link} href="/tiktok-shop-settlement-checker/">Settlement Checker</a> recomputes this for every line of your settlement CSV in your browser and flags lines charged above your category rate.</li>
      </ol>
      <p className={body}>Why do some sellers see more than 6% leave the order? Usually stacking, not a higher referral rate: creator commission is set by the seller and charged on top, buyer-paid shipping counts in the fee base, and refunded orders keep a refund administration fee of 20% of the referral fee (capped at $5 per SKU). The <a className={link} href="/">FeeFact profit calculator</a> models the official 6% next to a clearly labeled unconfirmed 8% scenario so you can see what the difference would cost — it does not present 8% as fact.</p>
    </section>

    <section className={card} aria-labelledby="table-heading">
      <h2 id="table-heading" className="text-2xl font-bold">US referral fee by category</h2>
      <p className={body}>The <Source id="usReferral">official US table</Source>, dated {sources.usReferral.pageDate}, lists {topLevelCategoryCount} top-level categories. {standardCategories.length} of them are charged {percent(us.standard)} in every sub-category. The other {exceptions.length} are the exceptions below.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Category</th><th scope="col" className={cell}>Applies to</th><th scope="col" className="py-2">Rate</th></tr></thead>
        <tbody>
          {exceptions.map(row => <tr key={row.category} className="border-b"><th scope="row" className={`${cell} font-semibold`}>{row.category}</th><td className={cell}>{row.detail}</td><td className="py-2 align-top">{percent(row.rate)}</td></tr>)}
          <tr><th scope="row" className={`${cell} font-semibold`}>The other {standardCategories.length} categories</th><td className={cell}>{standardCategories.join(", ")}.</td><td className="py-2 align-top">{percent(us.standard)}</td></tr>
        </tbody>
      </table></div>
      <p className={note}>The rate follows the category of each product, not the shop. If you sell across categories, check each one.</p>
    </section>

    <section className={card} aria-labelledby="base-heading">
      <h2 id="base-heading" className="text-2xl font-bold">How the referral fee is calculated</h2>
      <p className="mt-4 rounded-xl bg-slate-50 p-4 font-semibold">Referral fee = referral fee rate × (customer payment + platform discount − tax)</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Shipping counts.</strong> The official page states that the base includes the shipping fee paid by the customer. Derived from that formula, the base counts what the buyer pays for shipping — not what the seller actually pays the carrier (see the <a className={link} href="/tiktok-shop-shipping-fees/#shipping-cost-inversion-heading">shipping cost inversion example</a>).</li>
        <li><strong>Platform discounts count.</strong> A discount TikTok funds is added back to the base.</li>
        <li><strong>Tax does not count.</strong> It is subtracted from the base.</li>
      </ul>
      <p className={body}>Example: a {usd0(baseExample.item)} item with {usd0(baseExample.shipping)} shipping paid by the customer and a {usd0(baseExample.sellerCoupon)} coupon you fund gives a customer payment of {usd0(base)} before tax. At {percent(us.standard)} the referral fee is <strong>{usd(referralFee(base, us.standard))}</strong>. In a {percent(us.jewelryAndPreOwned)} category it is {usd(referralFee(base, us.jewelryAndPreOwned))}.</p>
      <p className={note}>The amounts in this example are ours, chosen to show the formula. The formula is from the <Source id="usReferral">official page</Source>.</p>
    </section>

    <section className={card} aria-labelledby="tier-heading">
      <h2 id="tier-heading" className="text-2xl font-bold">High-value sales: {percent(promo.rate)} above the category threshold until {promo.through}</h2>
      <p className={body}>The <Source id="usReferral">official US page</Source> carries a High-Value Product Referral Fee Promotion that runs from {promoPeriod}. In the categories it lists, the category rate ({percent(us.jewelryAndPreOwned)} or {percent(us.standard)}) applies up to the category threshold, and only the portion of the referral fee base above the threshold is charged {percent(promo.rate)}. For the threshold, use the eligible product’s referral fee base within a single sub-order, including shipping paid by the buyer—not its item price or the whole order total. It is applied automatically; no enrollment is needed. Categories that are not listed get no reduced tier.</p>
      <table className="mt-4 w-full text-left text-xs sm:text-sm">
        <thead><tr className="border-b align-bottom text-slate-500"><th scope="col" className="py-2 pr-2 sm:pr-4">Policy category</th><th scope="col" className="py-2 pr-2 sm:pr-4">Threshold</th><th scope="col" className="py-2">Eligible category scope</th></tr></thead>
        <tbody>{promo.categories.map(row => <tr key={row.category} className="border-b last:border-0"><th scope="row" className="py-2 pr-2 align-top font-normal sm:pr-4">{row.category}</th><td className="py-2 pr-2 align-top tabular-nums sm:pr-4">{usd0(row.threshold)}</td><td className="py-2 align-top">{row.scope}</td></tr>)}</tbody>
      </table>
      <p className={note}>Category names are as TikTok publishes them; its page says eligibility is decided by the category IDs configured in the platform. If a Discount Fee Rule also applies to the order, TikTok settles at the lower of the two fees.</p>
      <h3 className="mt-6 font-semibold">What the tier does to the fee</h3>
      <table className="mt-3 w-full text-left text-xs sm:text-sm">
        <thead><tr className="border-b align-bottom text-slate-500"><th scope="col" className="py-2">Referral fee base</th><th scope="col" className={tierNum}>{percent(us.standard)}, {usd0(midTier)} threshold</th><th scope="col" className={tierNum}>{percent(us.jewelryAndPreOwned)}, {usd0(highTier)} threshold</th><th scope="col" className={tierNum}>{percent(us.standard)}, not listed</th></tr></thead>
        <tbody>{highValueSales.map(sale => <tr key={sale} className="border-b last:border-0"><th scope="row" className="py-2 font-normal">{usd0(sale)}</th><td className={tierNum}>{usd(referralFee(sale, us.standard, midTier))}</td><td className={tierNum}>{usd(referralFee(sale, us.jewelryAndPreOwned, highTier))}</td><td className={tierNum}>{usd(referralFee(sale, us.standard))}</td></tr>)}</tbody>
      </table>
      <p className={note}>How the {usd0(split)} row at {percent(us.standard)} with a {usd0(midTier)} threshold is worked out, which is TikTok&apos;s own example: {percent(us.standard)} × {usd0(midTier)} + {percent(promo.rate)} × {usd0(over)} = {usd0(midTier * us.standard)} + {usd0(over * promo.rate)} = {usd0(referralFee(split, us.standard, midTier))}. The lowest threshold is {usd0(lowTier)}, for Collectible Coins &amp; Precious Metals. The other fee base amounts are examples.</p>
    </section>

    <section className={card} aria-labelledby="markets-heading">
      <h2 id="markets-heading" className="text-2xl font-bold">UK and EU rates</h2>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Market</th><th scope="col" className={cell}>Standard rate</th><th scope="col" className={cell}>Published exceptions</th><th scope="col" className="py-2">Source</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className={`${cell} font-normal`}>US</th><td className={cell}>{percent(us.standard)}</td><td className={cell}>See the category table above</td><td className="py-2 align-top"><Source id="usReferral">US referral fees</Source></td></tr>
          <tr className="border-b"><th scope="row" className={`${cell} font-normal`}>UK</th><td className={cell}>{percent(uk.standard)}, VAT included</td><td className={cell}>A lower rate can be available for eligible sellers; the page does not state it</td><td className="py-2 align-top"><Source id="ukCommission">UK commission rates</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>EU</th><td className={cell}>{percent(eu.standard)}, VAT included</td><td className={cell}>{percent(eu.electronics)} for the listed Electronics categories; a new-seller reduction</td><td className="py-2 align-top"><Source id="euCommission">EU commission policy</Source></td></tr>
        </tbody>
      </table></div>
      <p className={note}>The UK and EU call this fee a commission fee. The EU new-seller reduction is on our <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">new seller referral fee page</a>.</p>
    </section>

    <section className={card} aria-labelledby="reduced-heading">
      <h2 id="reduced-heading" className="text-2xl font-bold">A temporary US reduction: Seller LIVE Auction</h2>
      <p className={body}>Until December 31, 2026, the <Source id="usAuction">Seller LIVE Auction policy</Source> lowers the referral fee on auctions with a ${auction.startingBid} starting bid: {percent(auction.newSeller)} for qualifying new auction sellers and {percent(auction.existingSellerHighValue)} on high-value orders from existing sellers, up to {usd0(auction.weeklyCap)} of qualified auction sales per seller per week. It applies to auctions only. The dated entries are in the <a className={link} href="/tiktok-shop-fee-changes/">fee change log</a>.</p>
    </section>

    <section className={card} aria-labelledby="check-heading">
      <h2 id="check-heading" className="text-2xl font-bold">Check the rate on your own settlement</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li>Export your settlement file from Seller Center for the last full settlement period.</li>
        <li>Run it through the <a className={link} href="/tiktok-shop-settlement-checker/">Settlement Checker</a>. It works out the rate on every line. Your file stays in your browser.</li>
        <li>Compare each line with the rate for its category in the table above. Until {promo.through}, a sale above the threshold in a listed high-value category shows a blended rate between the two tiers: a {usd0(split)} sale at {percent(us.standard)} with a {usd0(midTier)} threshold works out at {percent(referralFee(split, us.standard, midTier) / split)}. Auction orders can carry the temporary rates above. If a line still does not match, raise it with Seller Center support and include the line.</li>
      </ol>
      <p className={note}>If a line works out near 8% after the checks above, treat it as a billing error to dispute with the line attached — the published rate for most categories is 6%, as set out in <a className="underline" href="#six-or-eight">6% or 8%: the evidence</a>.</p>
    </section>

    <section className={card} aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="text-2xl font-bold">Official sources</h2>
      <p className={body}>Read on {verifiedOn}, unless a later date is shown.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
        {(["usReferral", "ukCommission", "euCommission", "usAuction"] as const).map(id => <li key={id}><Source id={id} /> — page dated {sources[id].pageDate}{"readOn" in sources[id] ? `, read ${sources[id].readOn}` : ""}</li>)}
      </ul>
    </section>

    <section className="mt-14" aria-labelledby="faq-heading"><h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>{faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}</section>

    <div className={card}>
      <strong>Related FeeFact tools</strong>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/"><h3 className="font-semibold">Profit Calculator</h3><p className="mt-1 text-sm text-slate-500">Stack every fee and see what you keep, per sale and per month.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fee-changes/"><h3 className="font-semibold">TikTok Shop 2026 verified fee change log</h3><p className="mt-1 text-sm text-slate-500">Every verified fee change, dated, with its official source.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fees/"><h3 className="font-semibold">TikTok Shop 2026 full seller fee stack</h3><p className="mt-1 text-sm text-slate-500">The full breakdown of every fee a seller pays.</p></a>
      </div>
      <p className={note}>More: <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">TikTok Shop new-seller promo eligibility</a> · <a className="underline" href="/tiktok-shop-refund-fee/">TikTok Shop refund administration fee</a> · <a className="underline" href="/tiktok-shop-shipping-fees/">TikTok Shop outbound shipping fees</a> · <a className="underline" href="/tiktok-shop-settlement-checker/">Settlement Checker</a> · <a className="underline" href="/tiktok-shop-fee-calculator-uk/">UK Calculator</a> · <a className="underline" href="/tiktok-shop-fee-calculator-eu/">EU Calculator</a> · <a className="underline" href="/tiktok-shop-affiliate-commission/">Affiliate Commission</a> · <a className="underline" href="/how-to-check-tiktok-shop-settlement/">How to check your settlement</a> · <a className="underline" href="/tiktok-shop-live-auction-fees/">LIVE Auction Fees</a> · <a className="underline" href="/tiktok-shop-co-funded-shipping-discount-fees/">Free Shipping &amp; Discount Fees</a> · <a className="underline" href="/tiktok-shop-reserve-policy-payout-hold/">Reserve Policy &amp; Payout Holds</a></p>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

import type { Metadata } from "next";
import { rates, sources, type SourceKey } from "../../lib/feeChanges";
import { baseExample, exceptions, highValueSales, referralFee, standardCategories, topLevelCategoryCount, verifiedOn } from "../../lib/referralFee";

const description = "TikTok Shop's US referral fee from the official table: 6% for most categories, 5% for five fine-jewelry sub-categories and Pre-Owned, 3% above $10,000. UK and EU: 9%.";

export const metadata: Metadata = {
  title: "TikTok Shop Referral Fee by Category: Official Rates",
  description,
  alternates: { canonical: "https://feefact.com/tiktok-shop-referral-fee/" },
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
  const { us, uk, eu, auction, auctionBlackFriday: bfcm } = rates;
  const threshold = usd0(us.highValueThreshold);
  const base = baseExample.item + baseExample.shipping - baseExample.sellerCoupon;
  const rateText = (row: typeof exceptions[number]) => row.tiered ? `${percent(row.rate)} up to ${threshold}; ${percent(us.overTenThousand)} on the part above ${threshold}` : percent(row.rate);
  const [, collectibles, preOwned] = exceptions;
  const split = 15000;
  const over = split - us.highValueThreshold;
  const faqs = [
    { question: "What is the TikTok Shop referral fee in the US?", answer: `${percent(us.standard)} for most categories. TikTok's published table, dated ${sources.usReferral.pageDate}, charges ${percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and for Pre-Owned, and ${percent(us.overTenThousand)} on the part of a Collectibles or Pre-Owned sale above ${threshold}.` },
    { question: "Is the referral fee the same for every category?", answer: `No. Of the ${topLevelCategoryCount} top-level US categories, ${standardCategories.length} are charged ${percent(us.standard)} throughout. Jewelry Accessories & Derivatives has five sub-categories at ${percent(us.jewelryAndPreOwned)}, Pre-Owned is ${percent(us.jewelryAndPreOwned)}, and Collectibles and Pre-Owned drop to ${percent(us.overTenThousand)} above ${threshold}.` },
    { question: "What is the referral fee calculated on?", answer: "On customer payment plus platform discount, minus tax. TikTok's page states that this base includes the shipping fee paid by the customer." },
    { question: "What is the referral fee in the UK and EU?", answer: `The UK commission fee is ${percent(uk.standard)}, VAT included. The EU commission is ${percent(eu.standard)}, with ${percent(eu.electronics)} for the listed Electronics categories. Both markets publish reductions for eligible sellers.` },
    { question: "How do I check the rate I am actually charged?", answer: "Divide the referral fee on a settlement line by its fee base and compare the result with the rate for that product's category. The Settlement Checker does this for every line of a settlement file." },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight">TikTok Shop Referral Fee: The Official Rate for Every Category</h1>
    <p className="mt-5 text-lg text-slate-600">The US referral fee by category, how the fee base is worked out, and the UK and EU rates, taken only from TikTok Shop&apos;s own published pages.</p>
    <p className="mt-3 text-sm text-slate-500">Maintained by FeeFact · We re-verify rates monthly · Rates last verified: {verifiedOn}</p>

    <p className="mt-6 font-semibold leading-relaxed">The short answer: the US referral fee is {percent(us.standard)} for most categories, {percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and for Pre-Owned, and {percent(us.overTenThousand)} on the part of a Collectibles or Pre-Owned sale above {threshold}. The UK and EU charge {percent(uk.standard)}.</p>

    <section className={card} aria-labelledby="table-heading">
      <h2 id="table-heading" className="text-2xl font-bold">US referral fee by category</h2>
      <p className={body}>The <Source id="usReferral">official US table</Source>, dated {sources.usReferral.pageDate}, lists {topLevelCategoryCount} top-level categories. {standardCategories.length} of them are charged {percent(us.standard)} in every sub-category. The other {exceptions.length} are the exceptions below.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Category</th><th scope="col" className={cell}>Applies to</th><th scope="col" className="py-2">Rate</th></tr></thead>
        <tbody>
          {exceptions.map(row => <tr key={row.category} className="border-b"><th scope="row" className={`${cell} font-semibold`}>{row.category}</th><td className={cell}>{row.detail}</td><td className="py-2 align-top">{rateText(row)}</td></tr>)}
          <tr><th scope="row" className={`${cell} font-semibold`}>The other {standardCategories.length} categories</th><td className={cell}>{standardCategories.join(", ")}.</td><td className="py-2 align-top">{percent(us.standard)}</td></tr>
        </tbody>
      </table></div>
      <p className={note}>The rate follows the category of each product, not the shop. If you sell across categories, check each one.</p>
    </section>

    <section className={card} aria-labelledby="base-heading">
      <h2 id="base-heading" className="text-2xl font-bold">How the referral fee is calculated</h2>
      <p className="mt-4 rounded-xl bg-slate-50 p-4 font-semibold">Referral fee = referral fee rate × (customer payment + platform discount − tax)</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Shipping counts.</strong> The official page states that the base includes the shipping fee paid by the customer.</li>
        <li><strong>Platform discounts count.</strong> A discount TikTok funds is added back to the base.</li>
        <li><strong>Tax does not count.</strong> It is subtracted from the base.</li>
      </ul>
      <p className={body}>Example: a {usd0(baseExample.item)} item with {usd0(baseExample.shipping)} shipping paid by the customer and a {usd0(baseExample.sellerCoupon)} coupon you fund gives a customer payment of {usd0(base)} before tax. At {percent(us.standard)} the referral fee is <strong>{usd(referralFee(base, us.standard))}</strong>. In a {percent(us.jewelryAndPreOwned)} category it is {usd(referralFee(base, us.jewelryAndPreOwned))}.</p>
      <p className={note}>The amounts in this example are ours, chosen to show the formula. The formula is from the <Source id="usReferral">official page</Source>.</p>
    </section>

    <section className={card} aria-labelledby="tier-heading">
      <h2 id="tier-heading" className="text-2xl font-bold">Sales above {threshold}: Collectibles and Pre-Owned</h2>
      <p className={body}>In Collectibles and Pre-Owned, any part of a sale over {threshold} is charged {percent(us.overTenThousand)}. The first {threshold} is still charged the category rate.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-xs sm:text-sm">
        <thead><tr className="border-b align-bottom text-slate-500"><th scope="col" className="py-2">Sale</th><th scope="col" className={tierNum}>Collectibles</th><th scope="col" className={tierNum}>Pre-Owned</th><th scope="col" className={tierNum}>Most categories ({percent(us.standard)})</th></tr></thead>
        <tbody>{highValueSales.map(sale => <tr key={sale} className="border-b last:border-0"><th scope="row" className="py-2 font-normal">{usd0(sale)}</th><td className={tierNum}>{usd0(referralFee(sale, collectibles.rate, true))}</td><td className={tierNum}>{usd0(referralFee(sale, preOwned.rate, true))}</td><td className={tierNum}>{usd0(referralFee(sale, us.standard))}</td></tr>)}</tbody>
      </table></div>
      <p className={note}>How the {usd0(split)} Collectibles row is worked out: {percent(collectibles.rate)} × {threshold} + {percent(us.overTenThousand)} × {usd0(over)} = {usd0(us.highValueThreshold * collectibles.rate)} + {usd0(over * us.overTenThousand)} = {usd0(referralFee(split, collectibles.rate, true))}. Sale amounts are examples.</p>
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
      <p className={body}>Until December 31, 2026, the <Source id="usAuction">Seller LIVE Auction policy</Source> lowers the referral fee on auctions with a ${auction.startingBid} starting bid: {percent(auction.newSeller)} for qualifying new auction sellers and {percent(auction.existingSellerHighValue)} on high-value orders from existing sellers, up to {usd0(auction.weeklyCap)} of qualified auction sales per seller per week. From November 1 to December 1, 2026 a Black Friday reduction applies on top: on its peak days qualifying new and existing auction sellers both pay {percent(bfcm.peakDay)}, and qualifying high-value orders pay {percent(bfcm.highValue)} throughout. Both apply to auctions only. The dated entries are in the <a className={link} href="/tiktok-shop-fee-changes/">fee change log</a>.</p>
    </section>

    <section className={card} aria-labelledby="check-heading">
      <h2 id="check-heading" className="text-2xl font-bold">Check the rate on your own settlement</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li>Export your settlement file from Seller Center for the last full settlement period.</li>
        <li>Run it through the <a className={link} href="/tiktok-shop-settlement-checker/">Settlement Checker</a>. It works out the rate on every line. Your file stays in your browser.</li>
        <li>Compare each line with the rate for its category in the table above. A Collectibles or Pre-Owned sale above {threshold} shows a blended rate between the two tiers: a {usd0(split)} Collectibles sale works out at {percent(referralFee(split, collectibles.rate, true) / split)}. Auction orders can carry the temporary rates above. If a line still does not match, raise it with Seller Center support and include the line.</li>
      </ol>
      <p className={note}>Earlier versions of this page showed a second, higher US rate next to the published one. We could not find it on any official page, so it has been removed.</p>
    </section>

    <section className={card} aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="text-2xl font-bold">Official sources</h2>
      <p className={body}>All read on {verifiedOn}.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
        {(["usReferral", "ukCommission", "euCommission", "usAuction"] as const).map(id => <li key={id}><Source id={id} /> — page dated {sources[id].pageDate}</li>)}
      </ul>
    </section>

    <section className="mt-14" aria-labelledby="faq-heading"><h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>{faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}</section>

    <div className={card}>
      <strong>Related FeeFact tools</strong>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/"><h3 className="font-semibold">Profit Calculator</h3><p className="mt-1 text-sm text-slate-500">Stack every fee and see what you keep, per sale and per month.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fee-changes/"><h3 className="font-semibold">Fee Change Log</h3><p className="mt-1 text-sm text-slate-500">Every verified fee change, dated, with its official source.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fees/"><h3 className="font-semibold">All TikTok Shop Fees</h3><p className="mt-1 text-sm text-slate-500">The full breakdown of every fee a seller pays.</p></a>
      </div>
      <p className={note}>More: <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">New Seller Referral Fee</a> · <a className="underline" href="/tiktok-shop-refund-fee/">Refund Fee</a> · <a className="underline" href="/tiktok-shop-shipping-fees/">Shipping Fees</a> · <a className="underline" href="/tiktok-shop-settlement-checker/">Settlement Checker</a></p>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

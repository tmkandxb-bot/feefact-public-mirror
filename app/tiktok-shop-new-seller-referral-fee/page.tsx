import type { Metadata } from "next";
import { highValuePromo as promo, rates, sources, type SourceKey } from "../../lib/feeChanges";
import { euTiers, exampleOrders, extraSources, monthlyExample, newSellerSaving, verifiedOn } from "../../lib/newSeller";

const description = "What new TikTok Shop sellers pay, from official pages only: EU new sellers pay 4% for 60 days or 2% for 90 days by country; the US table has no new-seller rate.";

const title = "TikTok Shop New Seller Referral Fee: Official Rates";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://feefact.com/tiktok-shop-new-seller-referral-fee/" },
};

const link = "font-semibold text-indigo-700 underline";
const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const note = "mt-4 text-sm leading-relaxed text-slate-500";
const cell = "py-2 pr-4";
const num = "py-2 pl-4 text-right tabular-nums";
const percent = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;
const euro = (amount: number) => `€${amount.toFixed(2)}`;
const list = (items: readonly string[]) => `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

function Source({ id, children }: { id: SourceKey; children?: React.ReactNode }) {
  return <a className="underline" href={sources[id].url} rel="noopener noreferrer" target="_blank">{children ?? sources[id].title}</a>;
}
function Extra({ id, children }: { id: keyof typeof extraSources; children?: React.ReactNode }) {
  return <a className="underline" href={extraSources[id].url} rel="noopener noreferrer" target="_blank">{children ?? extraSources[id].title}</a>;
}

export default function NewSellerReferralFeePage() {
  const { us, uk, eu, auction } = rates;
  const electronics = euTiers.map(tier => newSellerSaving(monthlyExample.order, tier.rate, eu.electronics));
  const [tierOne, tierTwo] = euTiers;
  const tierText = (tier: typeof euTiers[number]) => `${percent(tier.rate)} for ${tier.days} calendar days in ${list(tier.countries)}`;
  const monthly = euTiers.map(tier => newSellerSaving(monthlyExample.order, tier.rate));
  const perMonth = (saving: number) => euro(saving * monthlyExample.orders);
  const usd0 = (amount: number) => `$${amount.toLocaleString("en-US")}`;
  const faqs = [
    { question: "Do new TikTok Shop sellers in the US pay a lower referral fee?", answer: `Not according to TikTok's published US table. When we read it on ${sources.usReferral.readOn} it listed ${percent(us.standard)} for most categories and ${percent(us.jewelryAndPreOwned)} for five jewelry sub-categories and Pre-Owned, plus a promotion until ${promo.through} that charges ${percent(promo.rate)} on the part of a sale above a category threshold in listed high-value categories. It has no new-seller rate. We found no official US page that publishes one, so this page does not state one.` },
    { question: "What is the new-seller commission rate in the EU?", answer: `Eligible new sellers who complete the qualifying mission pay ${tierText(tierOne)}, or ${tierText(tierTwo)}. The standard EU rate is ${percent(eu.standard)}. The rate follows the country of your shop.` },
    { question: "Is there a new-seller rate in the UK?", answer: `The UK commission page says a lower rate "can be available" for eligible sellers, including new sellers, but it does not publish the rate or how long it lasts. The standard UK rate is ${percent(uk.standard)}, VAT included. Check Seller Center for the rate applied to your shop.` },
    { question: "What happens when the EU new-seller period ends?", answer: `The standard rate for your category applies: ${percent(eu.standard)} for most categories, ${percent(eu.electronics)} for the listed Electronics categories. On a ${euro(monthlyExample.order)} order that is ${euro(monthly[0].standardFee)} at ${percent(eu.standard)}, against ${euro(monthly[0].fee)} at ${percent(tierOne.rate)} or ${euro(monthly[1].fee)} at ${percent(tierTwo.rate)}. Price for the standard rate from day one.` },
    { question: "How do I check the rate I am actually charged?", answer: "Divide the referral or commission fee on a settlement line by its fee base. In the US the base is customer payment plus platform discount, minus tax, and it includes shipping the buyer paid. The Settlement Checker does this for every line of a settlement file." },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
    <p className="mt-5 text-lg text-slate-600">What a new seller pays in the US, UK and EU, taken only from TikTok Shop&apos;s own published pages. Where no official page states a rate, we say so and leave the number out.</p>
    <p className="mt-3 text-sm text-slate-500">Maintained by FeeFact · We re-verify rates monthly · Rates last verified: {verifiedOn}</p>

    <p className="mt-6 font-semibold leading-relaxed">The short answer: the EU publishes a new-seller commission reduction, {percent(tierOne.rate)} for {tierOne.days} days or {percent(tierTwo.rate)} for {tierTwo.days} days depending on the country, against a {percent(eu.standard)} standard rate. The US published table has no new-seller rate: new US sellers pay the category rate, {percent(us.standard)} for most categories. The UK page mentions a lower rate for new sellers but does not publish it.</p>

    <section className={card} aria-labelledby="markets-heading">
      <h2 id="markets-heading" className="text-2xl font-bold">New-seller rates, market by market</h2>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Market</th><th scope="col" className={cell}>New-seller rate</th><th scope="col" className={cell}>How long</th><th scope="col" className={cell}>Standard rate</th><th scope="col" className="py-2">Source</th></tr></thead>
        <tbody>
          {euTiers.map(tier => <tr key={tier.days} className="border-b"><th scope="row" className={`${cell} font-normal`}>EU: {tier.countries.join(", ")}</th><td className={cell}>{percent(tier.rate)}</td><td className={cell}>{tier.days} calendar days</td><td className={cell}>{percent(eu.standard)}</td><td className="py-2"><Source id="euCommission">EU commission policy</Source></td></tr>)}
          <tr className="border-b"><th scope="row" className={`${cell} font-normal`}>US</th><td className={cell}>None in the published table</td><td className={cell}>Not applicable</td><td className={cell}>{percent(us.standard)} for most categories</td><td className="py-2"><Source id="usReferral">US referral fees</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>UK</th><td className={cell}>Not published</td><td className={cell}>Not published</td><td className={cell}>{percent(uk.standard)}, VAT included</td><td className="py-2"><Source id="ukCommission">UK commission rates</Source></td></tr>
        </tbody>
      </table></div>
      <p className={note}>The EU reduction is for eligible new sellers who complete the qualifying mission. The rate follows the country of the shop.</p>
    </section>

    <section className={card} aria-labelledby="eu-heading">
      <h2 id="eu-heading" className="text-2xl font-bold">EU: what the new-seller reduction saves per order</h2>
      <p className={body}>Commission is the rate times the order value. The saving is the gap between the standard {percent(eu.standard)} and your new-seller rate. Order values below are examples.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2">Order value</th><th scope="col" className={num}>At {percent(eu.standard)}</th>{euTiers.map(tier => <th key={tier.days} scope="col" className={num}>At {percent(tier.rate)} (saves)</th>)}</tr></thead>
        <tbody>{exampleOrders.map(order => <tr key={order} className="border-b last:border-0"><th scope="row" className="py-2 font-normal">{euro(order)}</th><td className={num}>{euro(newSellerSaving(order, eu.standard).fee)}</td>{euTiers.map(tier => { const { fee, saving } = newSellerSaving(order, tier.rate); return <td key={tier.days} className={num}>{euro(fee)} ({euro(saving)})</td>; })}</tr>)}</tbody>
      </table></div>
      <p className={body}>At {monthlyExample.orders} orders a month of {euro(monthlyExample.order)} each, the reduction saves <strong>{perMonth(monthly[0].saving)}</strong> a month at {percent(tierOne.rate)} and <strong>{perMonth(monthly[1].saving)}</strong> a month at {percent(tierTwo.rate)}. The saving stops when the {tierOne.days} or {tierTwo.days} days end.</p>
      <p className={note}>The table measures the saving against the standard {percent(eu.standard)}. The listed Electronics categories have a standard rate of {percent(eu.electronics)}, so the saving there is smaller: on a {euro(monthlyExample.order)} order, {euro(electronics[0].standardFee)} at {percent(eu.electronics)} against {euro(electronics[0].fee)} at {percent(tierOne.rate)} saves {euro(electronics[0].saving)}, and against {euro(electronics[1].fee)} at {percent(tierTwo.rate)} saves {euro(electronics[1].saving)}.</p>
    </section>

    <section className={card} aria-labelledby="us-heading">
      <h2 id="us-heading" className="text-2xl font-bold">US: no published new-seller rate</h2>
      <p className={body}>The <Source id="usReferral">US referral fee table</Source> lists two category rates: {percent(us.standard)} for most categories and {percent(us.jewelryAndPreOwned)} for five jewelry sub-categories and Pre-Owned. Until {promo.through} it also charges {percent(promo.rate)} on the part of a sale above a category threshold in listed high-value categories. None of these is a new-seller rate.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li>The <Extra id="usReferralUpdates">Referral Fee Updates</Extra> page says new sellers already enrolled in promotional plans continue on them. It gives no rate and no duration.</li>
        <li>The <Extra id="usSignUp">US seller sign-up page</Extra> advertises new-seller rewards and ad credits and states a {percent(us.standard)} commission.</li>
        <li>One published reduction does name new sellers: the <Source id="usAuction">Seller LIVE Auction policy</Source> charges qualifying new auction sellers {percent(auction.newSeller)} on auctions with a ${auction.startingBid} starting bid, until December 31, 2026. It applies to auctions only.</li>
      </ul>
      <p className={note}>Earlier versions of this page stated a US new-seller rate. We could not find it on any official US page, so it has been removed.</p>
    </section>

    <section className={card} aria-labelledby="mistakes-heading">
      <h2 id="mistakes-heading" className="text-2xl font-bold">Three mistakes new sellers make</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Pricing for the reduced rate.</strong> In the EU the reduction ends after {tierOne.days} or {tierTwo.days} days. Set prices that still work at {percent(eu.standard)}.</li>
        <li><strong>Assuming a rate that is not published.</strong> In the US, plan on the category rate in the official table. Treat any reward or ad credit as a bonus.</li>
        <li><strong>Not checking the settlement.</strong> Compare the fee on each settlement line with the rate you expect, using the <a className={link} href="/tiktok-shop-settlement-checker/">Settlement Checker</a>.</li>
      </ol>
    </section>

    <section className={card} aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="text-2xl font-bold">Official sources</h2>
      <p className={body}>Read on {verifiedOn}, unless a later date is shown.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
        {(["euCommission", "usReferral", "usAuction", "ukCommission"] as const).map(id => <li key={id}><Source id={id} /> — page dated {sources[id].pageDate}{"readOn" in sources[id] ? `, read ${sources[id].readOn}` : ""}</li>)}
        {(Object.keys(extraSources) as (keyof typeof extraSources)[]).map(id => <li key={id}><Extra id={id} /></li>)}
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
      <p className={note}>More: <a className="underline" href="/tiktok-shop-referral-fee/">Referral Fee Guide</a> · <a className="underline" href="/tiktok-shop-fee-calculator-eu/">EU Calculator</a> · <a className="underline" href="/tiktok-shop-fee-calculator-uk/">UK Calculator</a> · <a className="underline" href="/tiktok-shop-settlement-checker/">Settlement Checker</a> · <a className="underline" href="/tiktok-shop-affiliate-commission/">Affiliate Commission</a> · <a className="underline" href="/tiktok-shop-shipping-fees/">Shipping Fees</a> · <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">New Seller Referral Fee</a> · <a className="underline" href="/tiktok-shop-refund-fee/">Refund Fee</a></p>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

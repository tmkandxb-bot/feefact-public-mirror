import type { Metadata } from "next";
import { highValuePromo as promo, rates, sources, type SourceKey } from "../../lib/feeChanges";
import { euNewSellerRule, euTiers, exampleOrders, extraSources, monthlyExample, newSellerSaving, usNewSellerPromo, verifiedOn } from "../../lib/newSeller";

const description = "What new TikTok Shop sellers pay: US new sellers get 3% for 30 days after their first order (within 60 days of onboarding); EU new sellers get 4% for 60 days or 2% for 90 days by country.";

const title = "TikTok Shop New-Seller Promo Eligibility Rules";
const heading = "TikTok Shop New-Seller Promo Eligibility and Windows";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://feefact.com/tiktok-shop-new-seller-referral-fee/" },
  openGraph: { title, description, url: "https://feefact.com/tiktok-shop-new-seller-referral-fee/" },
  twitter: { title },
};

const link = "font-semibold text-indigo-700 underline";
const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const note = "mt-4 text-sm leading-relaxed text-slate-500";
const cell = "py-2 pr-4";
const num = "py-2 pl-4 text-right tabular-nums";
const percent = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;
const euro = (amount: number) => `€${amount.toFixed(2)}`;
const usd = (amount: number) => `$${amount.toFixed(2)}`;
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
  const usMonthly = newSellerSaving(monthlyExample.order, usNewSellerPromo.rate, usNewSellerPromo.standardRate);
  const perMonth = (saving: number) => euro(saving * monthlyExample.orders);
  const faqs = [
    { question: "Do new TikTok Shop sellers in the US pay a lower referral fee?", answer: `Yes. Eligible US new sellers qualify for a promotional ${percent(usNewSellerPromo.rate)} referral fee for ${usNewSellerPromo.days} days after their first order, provided that first order is placed within ${usNewSellerPromo.firstOrderWindowDays} days of onboarding (no published end date). Once the ${usNewSellerPromo.days}-day period ends, the standard published US category table applies: ${percent(us.standard)} for most categories and ${percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and Pre-Owned, plus a promotion until ${promo.through} that charges ${percent(promo.rate)} on the part of a sale above a category threshold in listed high-value categories.` },
    { question: "What is the new-seller commission rate in the EU?", answer: `For first-time EU sellers onboarding from ${euNewSellerRule.since} who complete the Seller Center mission (${euNewSellerRule.mission}), the rate is ${tierText(tierOne)}, or ${tierText(tierTwo)}. The standard EU rate is ${percent(eu.standard)} (VAT included). The rate follows the country of your shop.` },
    { question: "Is there a new-seller rate in the UK?", answer: `The UK commission page says a lower rate "can be available" for eligible sellers, including new sellers, but it does not publish the rate or how long it lasts. The standard UK rate is ${percent(uk.standard)}, VAT included. Check Seller Center for the rate applied to your shop.` },
    { question: "What happens when the EU new-seller period ends?", answer: `The standard rate for your category applies: ${percent(eu.standard)} (VAT included) for most categories, or ${percent(eu.electronics)} for properly categorized listed Electronics categories (including Beauty & Personal Care Electronics)—except in Poland, where listed Electronics categories dropped to ${percent(euNewSellerRule.polandElectronicsRate)} from ${euNewSellerRule.polandElectronicsSince} (Poland only). On a ${euro(monthlyExample.order)} order that is ${euro(monthly[0].standardFee)} at ${percent(eu.standard)}, against ${euro(monthly[0].fee)} at ${percent(tierOne.rate)} or ${euro(monthly[1].fee)} at ${percent(tierTwo.rate)}. Price for the standard rate from day one.` },
    { question: "How do I check the rate I am actually charged?", answer: "Divide the referral or commission fee on a settlement line by its fee base. In the US the base is customer payment plus platform discount, minus tax, and it includes shipping the buyer paid. The Settlement Checker does this for every line of a settlement file." },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight">{heading}</h1>
    <p className="mt-5 text-lg text-slate-600">What a new seller pays in the US, UK and EU, with exact eligibility windows and post-promo category rates.</p>
    <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">This page is new-seller promo eligibility and how long the reduced rate lasts. For dated 2026 rate changes, open the <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-fee-changes/">TikTok Shop 2026 verified fee change log</a>.</p>
    <p className="mt-3 text-sm text-slate-500">Maintained by FeeFact · We re-verify rates monthly · Rates last verified: {verifiedOn}</p>

    <p className="mt-6 font-semibold leading-relaxed">The short answer: eligible US new sellers pay a promotional {percent(usNewSellerPromo.rate)} referral fee for {usNewSellerPromo.days} days after their first order, provided that first order is placed within {usNewSellerPromo.firstOrderWindowDays} days of onboarding (no published end date); after that, the standard US category rate applies ({percent(us.standard)} for most categories, {percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and Pre-Owned). In the EU, first-time EU sellers onboarding from {euNewSellerRule.since} who complete the Seller Center mission ({euNewSellerRule.mission}) pay {percent(tierOne.rate)} for {tierOne.days} days or {percent(tierTwo.rate)} for {tierTwo.days} days depending on the country, against a {percent(eu.standard)} standard rate (VAT included). The UK page mentions a lower rate for new sellers but does not publish it.</p>

    <section className={card} aria-labelledby="markets-heading">
      <h2 id="markets-heading" className="text-2xl font-bold">New-seller rates, market by market</h2>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Market</th><th scope="col" className={cell}>New-seller rate</th><th scope="col" className={cell}>How long</th><th scope="col" className={cell}>Standard rate</th><th scope="col" className="py-2">Source</th></tr></thead>
        <tbody>
          {euTiers.map(tier => <tr key={tier.days} className="border-b"><th scope="row" className={`${cell} font-normal`}>EU: {tier.countries.join(", ")}</th><td className={cell}>{percent(tier.rate)}</td><td className={cell}>{tier.days} calendar days</td><td className={cell}>{percent(eu.standard)}, VAT included</td><td className="py-2"><Source id="euCommission">EU commission policy</Source></td></tr>)}
          <tr className="border-b"><th scope="row" className={`${cell} font-normal`}>US</th><td className={cell}>{percent(usNewSellerPromo.rate)}</td><td className={cell}>{usNewSellerPromo.days} days after first order (within {usNewSellerPromo.firstOrderWindowDays} days of onboarding; no published end date)</td><td className={cell}>{percent(us.standard)} for most categories ({percent(us.jewelryAndPreOwned)} jewelry / Pre-Owned)</td><td className="py-2"><Source id="usReferral">US referral fees</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>UK</th><td className={cell}>Not published</td><td className={cell}>Not published</td><td className={cell}>{percent(uk.standard)}, VAT included</td><td className="py-2"><Source id="ukCommission">UK commission rates</Source></td></tr>
        </tbody>
      </table></div>
      <p className={note}>The EU reduction applies to first-time EU sellers onboarding from {euNewSellerRule.since} who complete the Seller Center mission ({euNewSellerRule.mission}). The rate applies by shop country. In the US, the {percent(usNewSellerPromo.rate)} promotion runs for {usNewSellerPromo.days} days after your first order when placed within {usNewSellerPromo.firstOrderWindowDays} days of onboarding, with no published end date.</p>
    </section>

    <section className={card} aria-labelledby="eu-heading">
      <h2 id="eu-heading" className="text-2xl font-bold">EU: what the new-seller reduction saves per order</h2>
      <p className={body}>Commission is the rate times the order value. The saving is the gap between the standard {percent(eu.standard)} and your new-seller rate. Order values below are examples.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2">Order value</th><th scope="col" className={num}>At {percent(eu.standard)}</th>{euTiers.map(tier => <th key={tier.days} scope="col" className={num}>At {percent(tier.rate)} (saves)</th>)}</tr></thead>
        <tbody>{exampleOrders.map(order => <tr key={order} className="border-b last:border-0"><th scope="row" className="py-2 font-normal">{euro(order)}</th><td className={num}>{euro(newSellerSaving(order, eu.standard).fee)}</td>{euTiers.map(tier => { const { fee, saving } = newSellerSaving(order, tier.rate); return <td key={tier.days} className={num}>{euro(fee)} ({euro(saving)})</td>; })}</tr>)}</tbody>
      </table></div>
      <p className={body}>At {monthlyExample.orders} orders a month of {euro(monthlyExample.order)} each, the reduction saves <strong>{perMonth(monthly[0].saving)}</strong> a month at {percent(tierOne.rate)} and <strong>{perMonth(monthly[1].saving)}</strong> a month at {percent(tierTwo.rate)}. The saving stops when the {tierOne.days} or {tierTwo.days} days end.</p>
      <p className={note}>The table measures the saving against the standard {percent(eu.standard)} (VAT included). Properly categorized listed Electronics categories (including Beauty &amp; Personal Care Electronics) carry an effective commission of {percent(eu.electronics)}—except in Poland, where listed Electronics categories dropped to {percent(euNewSellerRule.polandElectronicsRate)} from {euNewSellerRule.polandElectronicsSince} (Poland only)—so the saving there is smaller: on a {euro(monthlyExample.order)} order at {percent(eu.electronics)} ({euro(electronics[0].standardFee)}), paying {percent(tierOne.rate)} ({euro(electronics[0].fee)}) saves {euro(electronics[0].saving)}, and paying {percent(tierTwo.rate)} ({euro(electronics[1].fee)}) saves {euro(electronics[1].saving)}.</p>
    </section>

    <section className={card} aria-labelledby="us-heading">
      <h2 id="us-heading" className="text-2xl font-bold">US: {percent(usNewSellerPromo.rate)} new-seller promotion ({usNewSellerPromo.days} days after first order)</h2>
      <p className={body}>Eligible US new sellers qualify for a promotional <strong>{percent(usNewSellerPromo.rate)} referral fee</strong> for <strong>{usNewSellerPromo.days} days after their first order</strong>, as long as that first order is placed <strong>within {usNewSellerPromo.firstOrderWindowDays} days of onboarding</strong>. TikTok Shop has <strong>no published end date</strong> for this promotion. On an example {usd(monthlyExample.order)} order in a {percent(us.standard)} category, {percent(usNewSellerPromo.rate)} is <strong>{usd(usMonthly.fee)}</strong> instead of {usd(usMonthly.standardFee)}, saving <strong>{usd(usMonthly.saving)}</strong> per order ({usd(usMonthly.saving * monthlyExample.orders)} across {monthlyExample.orders} orders during the {usNewSellerPromo.days}-day window).</p>
      <p className={body}>Once the {usNewSellerPromo.days}-day promotional window ends, the standard <Source id="usReferral">US referral fee table</Source> applies: {percent(us.standard)} for most categories and {percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and Pre-Owned. Until {promo.through} it also charges {percent(promo.rate)} on the part of a sale above a category threshold in listed high-value categories.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li>The <Extra id="usReferralUpdates">Referral Fee Updates</Extra> page confirms that new sellers enrolled in promotional plans continue on them; verify your exact start date and eligibility status in Seller Center because no program end date is published.</li>
        <li>The <Extra id="usSignUp">US seller sign-up page</Extra> also highlights new-seller onboarding rewards alongside the standard {percent(us.standard)} category commission.</li>
        <li>Separately, the <Source id="usAuction">Seller LIVE Auction policy</Source> charges qualifying new auction sellers {percent(auction.newSeller)} on auctions with a ${auction.startingBid} starting bid, until December 31, 2026. It applies to auctions only.</li>
      </ul>
      <p className={note}>Price for the standard {percent(us.standard)} (or {percent(us.jewelryAndPreOwned)}) category rate from day one so your margins still work after the {usNewSellerPromo.days}-day {percent(usNewSellerPromo.rate)} window ends.</p>
    </section>

    <section className={card} aria-labelledby="mistakes-heading">
      <h2 id="mistakes-heading" className="text-2xl font-bold">Three mistakes new sellers make</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Pricing for the reduced rate.</strong> In the US the {percent(usNewSellerPromo.rate)} promotion ends {usNewSellerPromo.days} days after your first order, and in the EU the reduction ends after {tierOne.days} or {tierTwo.days} days. Set prices that still work at {percent(us.standard)} (US) or {percent(eu.standard)} (EU).</li>
        <li><strong>Missing the eligibility window or mission.</strong> In the US, your first order must land within {usNewSellerPromo.firstOrderWindowDays} days of onboarding to trigger the {usNewSellerPromo.days}-day {percent(usNewSellerPromo.rate)} rate (no published end date, so confirm in Seller Center). In the EU, you must {euNewSellerRule.mission}.</li>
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
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fee-changes/"><h3 className="font-semibold">TikTok Shop 2026 verified fee change log</h3><p className="mt-1 text-sm text-slate-500">Every verified fee change, dated, with its official source.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-fees/"><h3 className="font-semibold">TikTok Shop 2026 full seller fee stack</h3><p className="mt-1 text-sm text-slate-500">The full breakdown of every fee a seller pays.</p></a>
      </div>
      <p className={note}>More: <a className="underline" href="/tiktok-shop-referral-fee/">TikTok Shop category referral fee table</a> · <a className="underline" href="/tiktok-shop-fee-calculator-eu/">EU Calculator</a> · <a className="underline" href="/tiktok-shop-fee-calculator-uk/">UK Calculator</a> · <a className="underline" href="/tiktok-shop-settlement-checker/">Settlement Checker</a> · <a className="underline" href="/tiktok-shop-affiliate-commission/">Affiliate Commission</a> · <a className="underline" href="/tiktok-shop-shipping-fees/">TikTok Shop outbound shipping fees</a> · <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">TikTok Shop new-seller promo eligibility</a> · <a className="underline" href="/tiktok-shop-refund-fee/">TikTok Shop refund administration fee</a></p>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

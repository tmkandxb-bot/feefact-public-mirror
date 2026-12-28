import type { Metadata } from "next";
import { changes, examples, feeAtRates, highValuePromo as promo, highValueThresholds, rates, sources, verifiedOn, type SourceKey } from "../../lib/feeChanges";
import { formatMoney } from "../../lib/fees";
import { euNewSellerRule, usNewSellerPromo } from "../../lib/newSeller";

const description = "A dated log of TikTok Shop fee changes and reported changes, verified against official tables. US referral 6%, UK/EU 9% — what changed and when.";

const title = "TikTok Shop Dated 2026 Verified Fee Change Log";
const heading = "Dated Log of Verified TikTok Shop Fee Changes";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://feefact.com/tiktok-shop-fee-changes/" },
  openGraph: { title, description, url: "https://feefact.com/tiktok-shop-fee-changes/" },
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

function Source({ id, children }: { id: SourceKey; children?: React.ReactNode }) {
  return <a className="underline" href={sources[id].url} rel="noopener noreferrer" target="_blank">{children ?? sources[id].title}</a>;
}

export default function FeeChangesPage() {
  const { us, auction, uk, eu } = rates;
  const [auctionStandard, auctionNew, auctionExisting] = feeAtRates(examples.auctionOrder, [us.standard, auction.newSeller, auction.existingSellerHighValue]);
  const [euStandard, euTierOne, euTierTwo] = feeAtRates(examples.euOrder, [eu.standard, eu.newSellerTierOne, eu.newSellerTierTwo]);
  const usd0 = (amount: number) => `$${amount.toLocaleString("en-US")}`;
  const thresholdList = highValueThresholds.map(usd0).join(", ").replace(/, ([^,]*)$/, " or $1");

  const faqs = [
    { question: "What is the TikTok Shop referral fee in the US right now?", answer: `When we last read it on ${sources.usReferral.readOn}, TikTok's published US table listed ${percent(us.standard)} for most categories and ${percent(us.jewelryAndPreOwned)} for five fine-jewelry sub-categories and for Pre-Owned. Eligible US new sellers also qualify for a promotional ${percent(usNewSellerPromo.rate)} rate for ${usNewSellerPromo.days} days after their first order placed within ${usNewSellerPromo.firstOrderWindowDays} days of onboarding (no published end date). From ${promo.from} to ${promo.through}, in the high-value categories it lists, the part of a sale above the category threshold (${thresholdList}) is charged ${percent(promo.rate)}.` },
    { question: "What do Official and Reported mean in this log?", answer: "Official means we read the rate or change on a TikTok Shop Seller University page, which is linked in the entry. Reported means sellers say they are being charged it, but we could not find it on an official page; it is listed strictly as an unconfirmed scenario, never as an official rate." },
    { question: "When does the Seller LIVE Auction fee reduction end?", answer: `It runs from October 1 to December 31, 2026 (Pacific Time). It covers auctions with a ${formatMoney(auction.startingBid)} starting bid: ${percent(auction.newSeller)} for qualifying new auction sellers and ${percent(auction.existingSellerHighValue)} for existing sellers on orders of ${usd0(auction.jewelryMinimum)} and up in jewelry or ${usd0(auction.otherMinimum)} and up in the other targeted categories, up to ${usd0(auction.weeklyCap)} of qualified auction sales per seller per week. Other orders stay at the standard rate.` },
    { question: "What changed in FBT fees on November 1, 2026?", answer: "TikTok lowered the fulfillment fee for single-unit items in the 70 lb to 150 lb tiers. The Exit Inventory Shipping Fee also changed in November 2026: the heading of TikTok's rate card page dates that change November 1, and the fee's own section dates it November 10. The per-unit rate card is on our shipping fees page." },
    { question: "Is there a pre-order fee on TikTok Shop US?", answer: `We could not find one on an official US page, so none is listed here. What the US pages do confirm is that eligible sellers can now switch Pre-Order and Made-to-Order on themselves, and that Pre-Order handling time can be set from 3 to 60 calendar days. TikTok Shop Singapore publishes a 1.09% pre-order service fee; that is a Singapore rate.` },
    { question: "What is the TikTok Shop commission in the UK and EU?", answer: `${percent(uk.standard)} in the UK and ${percent(eu.standard)} in the EU, both including VAT. Lower rates exist: in the EU, ${percent(eu.electronics)} for properly categorized listed Electronics (including Beauty & Personal Care Electronics)—except in Poland, where listed Electronics dropped to ${percent(euNewSellerRule.polandElectronicsRate)} from ${euNewSellerRule.polandElectronicsSince} (Poland only)—and ${percent(eu.newSellerTierOne)} for ${eu.newSellerTierOneDays} days (France, Germany, Spain, Italy, Ireland) or ${percent(eu.newSellerTierTwo)} for ${eu.newSellerTierTwoDays} days (Poland, Netherlands, Belgium, Czechia, Austria, Greece, Portugal, Hungary) for first-time EU sellers onboarding from ${euNewSellerRule.since} who complete the Seller Center mission (${euNewSellerRule.mission}). The UK page also lists lower rates for new sellers and some categories.` },
    { question: "How often is this log updated?", answer: `We re-verify rates monthly and add an entry whenever a change can be confirmed. The last verification was ${verifiedOn}.` },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <h1 className="text-4xl font-bold tracking-tight">{heading}</h1>
    <p className="mt-5 text-lg text-slate-600">Verified changes and seller reports, dated and labeled: <strong>Official</strong> means it is in TikTok&apos;s published tables; <strong>Reported</strong> means sellers say they were charged it, but TikTok has not confirmed it.</p>
    <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">This page is the dated log of verified TikTok Shop fee changes. For new-seller promo eligibility, open <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-new-seller-referral-fee/">TikTok Shop new-seller promo eligibility</a>.</p>
    <p className="mt-3 text-sm text-slate-500">Maintained by FeeFact · We re-verify rates monthly · Rates last verified: {verifiedOn}</p>
    <p className="mt-6 font-semibold leading-relaxed">The short answer: at the last verification on {verifiedOn}, the US published table still lists {percent(us.standard)} for most categories and UK/EU standard referral is {percent(uk.standard)}. Every change we verify is logged on this page.</p>

    <section className={card} aria-labelledby="log-heading">
      <h2 id="log-heading" className="text-2xl font-bold">Change log: what changed and when</h2>
      <p className={body}>Newest first. Each Official entry links to the TikTok Shop page it was read on.</p>
      <div className="mt-6 overflow-x-auto"><table className="block w-full text-left text-sm sm:table">
        <caption className="sr-only">Dated TikTok Shop fee changes with market, status and source</caption>
        <thead className="sr-only sm:not-sr-only sm:table-header-group"><tr className="border-b text-slate-500"><th scope="col" className={cell}>Date</th><th scope="col" className={cell}>Market</th><th scope="col" className={cell}>Change</th><th scope="col" className="py-2 text-right">Status</th></tr></thead>
        <tbody className="block sm:table-row-group">{changes.map(entry => <tr key={entry.date + entry.change} className="grid grid-cols-[auto_auto_1fr] border-b align-top last:border-0 sm:table-row">
          <td className={`${cell} whitespace-nowrap font-medium sm:font-normal`}>{entry.date}</td>
          <td className={cell}>{entry.market}</td>
          <td className={`${cell} order-last col-span-3 pt-0 sm:pt-2`}>{entry.change}{entry.status === "Official" ? <> <Source id={entry.source}>Source</Source>.</> : <> <span>Source: <a className="underline" href={entry.reportedSource.url} rel="noopener noreferrer" target="_blank">{entry.reportedSource.label}</a>.</span></>}</td>
          <td className="py-2 text-right">{entry.status}</td>
        </tr>)}</tbody>
      </table></div>
      <p className={note}>The full FBT rate card is on the <a className={link} href="/tiktok-shop-shipping-fees/">shipping fees page</a>. Think a rate changed? The fastest way to know for your account is to <a className={link} href="/tiktok-shop-settlement-checker/">audit your latest settlement</a> — it shows the rate you were actually charged, line by line.</p>
    </section>

    <section className={card} aria-labelledby="stack-heading">
      <h2 id="stack-heading" className="text-2xl font-bold">The TikTok Shop fee stack today</h2>
      <p className={body}>Where each fee stands after the changes above, as verified on {verifiedOn}.</p>
      <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Current TikTok Shop fees by market with official source</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className={cell}>Fee</th><th scope="col" className={cell}>Market</th><th scope="col" className={cell}>Published rate</th><th scope="col" className="py-2">Source</th></tr></thead>
        <tbody className="[&>tr]:border-b [&>tr]:align-top [&>tr:last-child]:border-0">
          <tr><th scope="row" className={`${cell} font-normal`}>Referral fee, most categories</th><td className={cell}>US</td><td className={cell}>{percent(us.standard)} of customer payment + platform discount − tax (buyer-paid shipping is included)</td><td className="py-2"><Source id="usReferral">Referral Fees by Category</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Referral fee, five fine-jewelry sub-categories and Pre-Owned</th><td className={cell}>US</td><td className={cell}>{percent(us.jewelryAndPreOwned)}</td><td className="py-2"><Source id="usReferral">Referral Fees by Category</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Referral fee, eligible new sellers (promotion)</th><td className={cell}>US</td><td className={cell}>{percent(usNewSellerPromo.rate)} for {usNewSellerPromo.days} days after first order placed within {usNewSellerPromo.firstOrderWindowDays} days of onboarding (no published end date); then standard category rate ({percent(us.standard)} most categories, {percent(us.jewelryAndPreOwned)} listed jewelry / Pre-Owned)</td><td className="py-2"><Source id="usReferral">Referral Fees by Category</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Referral fee, listed high-value categories, part of a sale above the category threshold ({thresholdList}), {promo.from} to {promo.through}</th><td className={cell}>US</td><td className={cell}>{percent(promo.rate)} (read {sources.usReferral.readOn})</td><td className="py-2"><Source id="usReferral">Referral Fees by Category</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Seller LIVE Auction referral fee (until December 31, 2026)</th><td className={cell}>US</td><td className={cell}>{percent(auction.newSeller)} for qualifying new auction sellers; {percent(auction.existingSellerHighValue)} for existing sellers on high-value orders (page read {sources.usAuction.readOn})</td><td className="py-2"><Source id="usAuction">Q4 auction policy</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>FBT fulfillment fee</th><td className={cell}>US</td><td className={cell}>Per unit, by billable weight and units in the order — see the <a className={link} href="/tiktok-shop-shipping-fees/">shipping fees page</a></td><td className="py-2"><Source id="usFbt">FBT Rate Card</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Package Signature Service (optional)</th><td className={cell}>US</td><td className={cell}>{formatMoney(rates.signatureService)} per package</td><td className="py-2"><Source id="usLogistics">Logistics &amp; Fulfillment</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Commission fee</th><td className={cell}>UK</td><td className={cell}>{percent(uk.standard)}, VAT included; lower rates for new sellers and some categories</td><td className="py-2"><Source id="ukCommission">UK commission rates</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Commission fee</th><td className={cell}>EU</td><td className={cell}>{percent(eu.standard)}, VAT included; {percent(eu.electronics)} for properly categorized listed Electronics (including Beauty &amp; Personal Care Electronics), except Poland: {percent(euNewSellerRule.polandElectronicsRate)} from {euNewSellerRule.polandElectronicsSince} (Poland only)</td><td className="py-2"><Source id="euCommission">EU commission policy</Source></td></tr>
          <tr><th scope="row" className={`${cell} font-normal`}>Commission fee, eligible new sellers</th><td className={cell}>EU</td><td className={cell}>{percent(eu.newSellerTierOne)} for {eu.newSellerTierOneDays} days (FR, DE, ES, IT, IE) or {percent(eu.newSellerTierTwo)} for {eu.newSellerTierTwoDays} days (PL, NL, BE, CZ, AT, GR, PT, HU), by country, for first-time EU sellers since {euNewSellerRule.since} who complete the Seller Center mission ({euNewSellerRule.mission})</td><td className="py-2"><Source id="euCommission">EU commission policy</Source></td></tr>
        </tbody>
      </table></div>
      <p className={note}>Related pages: <a className="underline" href="/tiktok-shop-refund-fee/">refund administration fee</a> · <a className="underline" href="/tiktok-shop-affiliate-commission/">affiliate commission</a> · <a className="underline" href="/tiktok-shop-fees/">all TikTok Shop fees</a>.</p>
    </section>

    <section className={card} aria-labelledby="examples-heading">
      <h2 id="examples-heading" className="text-2xl font-bold">Worked examples: what each change does to one order</h2>
      <p className={body}>The order amounts are examples; the rates are the published ones above. Each fee is the order amount times the rate.</p>

      <h3 className="mt-6 font-semibold">1. Seller LIVE Auction: a {formatMoney(examples.auctionOrder)} qualifying auction order</h3>
      <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Referral fee on an example auction order at the standard and reduced rates</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2">Seller</th><th scope="col" className={num}>Rate</th><th scope="col" className={num}>Referral fee</th><th scope="col" className={num}>Saved</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Standard rate (order does not qualify)</th><td className={num}>{percent(us.standard)}</td><td className={num}>{formatMoney(auctionStandard)}</td><td className={num}>—</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Qualifying new auction seller</th><td className={num}>{percent(auction.newSeller)}</td><td className={num}>{formatMoney(auctionNew)}</td><td className={num}>{formatMoney(auctionStandard - auctionNew)}</td></tr>
          <tr><th scope="row" className="py-2 font-normal">Existing seller, high-value order in a targeted category other than jewelry</th><td className={num}>{percent(auction.existingSellerHighValue)}</td><td className={num}>{formatMoney(auctionExisting)}</td><td className={num}>{formatMoney(auctionStandard - auctionExisting)}</td></tr>
        </tbody>
      </table></div>
      <p className={body}>The example assumes a category whose standard rate is {percent(us.standard)} and an auction that started at {formatMoney(auction.startingBid)}. The reduction applies automatically, is not retroactive, and stops at {usd0(auction.weeklyCap)} of qualified auction sales per week.</p>
      <p className={body}>High-value orders are {usd0(auction.jewelryMinimum)} and up in jewelry and {usd0(auction.otherMinimum)} and up in the other targeted categories; an order in a category outside that list is not high-value at any price.</p>

      <h3 className="mt-6 font-semibold">2. EU new seller: a {euro(examples.euOrder)} order</h3>
      <p className={body}>In a category with the standard {percent(eu.standard)} (VAT included) rate, the commission is <strong>{euro(euStandard)}</strong>. A first-time EU seller onboarding from {euNewSellerRule.since} who completes the Seller Center mission ({euNewSellerRule.mission}) pays <strong>{euro(euTierOne)}</strong> at {percent(eu.newSellerTierOne)} (France, Germany, Spain, Italy, Ireland; {eu.newSellerTierOneDays} days) or <strong>{euro(euTierTwo)}</strong> at {percent(eu.newSellerTierTwo)} (the other eight eligible countries; {eu.newSellerTierTwoDays} days). After the new-seller period, the category rate applies: {percent(eu.standard)} for most categories, or {percent(eu.electronics)} for eligible electronics (including Beauty &amp; Personal Care Electronics when properly categorized; Poland only: {percent(euNewSellerRule.polandElectronicsRate)} from {euNewSellerRule.polandElectronicsSince}).</p>
    </section>

    <section className={card} aria-labelledby="labels-heading">
      <h2 id="labels-heading" className="text-2xl font-bold">How we label and verify changes</h2>
      <p className={body}><strong>Official.</strong> We read it on a TikTok Shop Seller University page and link that page. If a page for another country states a rate, we log it for that country only.</p>
      <p className={body}><strong>Reported.</strong> Sellers say they were charged it, but no official category table confirms it. We include it strictly as an unconfirmed scenario, clearly labeled so you can check your own settlement rather than treating it as an official rate. One entry currently carries this label.</p>
      <p className={body}><strong>Left out.</strong> If we cannot find a number on an official page and cannot label it honestly, it is not on this page. Example: TikTok Shop Singapore publishes a 1.09% pre-order service fee (<Source id="sgCommission">Singapore commission page</Source>); we found no US page stating a pre-order fee, so the log lists none for the US. The US pages confirm only that eligible sellers can activate Pre-Order and Made-to-Order themselves and that Pre-Order handling time can be 3 to 60 calendar days (<Source id="usLogistics">Logistics &amp; Fulfillment</Source>).</p>
    </section>

    <section className={card} aria-labelledby="check-heading">
      <h2 id="check-heading" className="text-2xl font-bold">How to check the rate you are actually charged</h2>
      <ol className="mt-4 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
        <li>Open a recent settlement and pick one order.</li>
        <li>Work out the fee base: customer payment plus platform discount, minus tax. Include any shipping the buyer paid.</li>
        <li>If your category has one rate, divide the referral fee on that line by the base and compare the result with the table above. If two rates apply (a listed high-value category above its threshold, until {promo.through}), apply each rate to its part of the base, add the two fees, and compare the total with the settlement.</li>
        <li>If it does not match, check whether a temporary program applies to that order (for example the auction reduction) before raising it with TikTok Shop support.</li>
      </ol>
      <p className={note}>To do this for every line at once, use the <a className={link} href="/tiktok-shop-settlement-checker/">Settlement Checker</a>.</p>
    </section>

    <section className={card} aria-labelledby="sources-heading">
      <h2 id="sources-heading" className="text-2xl font-bold">Official sources</h2>
      <p className={body}>Read on {verifiedOn}, unless a later date is shown.</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-700">{Object.entries(sources).map(([id, source]) => <li key={id}><Source id={id as SourceKey} /> — page dated {source.pageDate}{"readOn" in source ? `, read ${source.readOn}` : ""}</li>)}</ul>
    </section>

    <section className="mt-14" aria-labelledby="faq-heading"><h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>{faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}</section>

    <div className="mt-10 rounded-2xl bg-slate-900 p-6 text-white sm:p-8"><strong>Fee-change alerts</strong><p className="mt-2 leading-relaxed">When TikTok changes a rate, we re-verify every number on FeeFact and note it here first. <a className="underline" href="/pricing/">FeeFact Pro</a> members can register interest in email alerts, which are not yet automated. Bookmark this page and check back after each settlement cycle.</p></div>

    <div className={card}>
      <strong>Related FeeFact tools</strong>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-settlement-checker/"><h3 className="font-semibold">Settlement Checker</h3><p className="mt-1 text-sm text-slate-500">Audit your settlement CSV line by line for wrong referral rates.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/"><h3 className="font-semibold">Profit Calculator</h3><p className="mt-1 text-sm text-slate-500">Stack every fee and see what you keep — per sale and per month.</p></a>
        <a className="block rounded-xl border p-4 hover:border-slate-900" href="/tiktok-shop-referral-fee/"><h3 className="font-semibold">TikTok Shop category referral fee table</h3><p className="mt-1 text-sm text-slate-500">The published rate for each category and what it is charged on.</p></a>
      </div>
      <p className={note}>All tools: <a className="underline" href="/">Profit Calculator + Settlement Checker</a> · <a className="underline" href="/tiktok-shop-settlement-checker/">Settlement Checker</a> · <a className="underline" href="/tiktok-shop-fee-calculator-uk/">UK Calculator</a> · <a className="underline" href="/tiktok-shop-fee-calculator-eu/">EU Calculator</a> · <a className="underline" href="/tiktok-shop-fees/">TikTok Shop 2026 full seller fee stack</a> · <a className="underline" href="/tiktok-shop-fee-changes/">TikTok Shop 2026 verified fee change log</a> · <a className="underline" href="/tiktok-shop-affiliate-commission/">Affiliate Commission</a> · <a className="underline" href="/tiktok-shop-shipping-fees/">TikTok Shop outbound shipping fees</a> · <a className="underline" href="/tiktok-shop-new-seller-referral-fee/">TikTok Shop new-seller promo eligibility</a></p>
    </div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

import type { Metadata } from "next";
import Link from "next/link";
import { fbtFeePerUnit, fbtRateCard, findFbtTier } from "../../lib/fbt";
import { verifiedOn } from "../../lib/feeChanges";
import { formatMoney } from "../../lib/fees";
import { compareLowTicketShipping, compareSellerShippedWithFbt, compareShippingInversion, keptAfterShipping, liveAuctionPolicy, lowTicketAuctionExample, priceToKeep, referralRates, shippingExample, shippingInversionExample } from "../../lib/shipping";

const title = "TikTok Shop Outbound Shipping Fees: Who Pays?";
const heading = "Who Pays Outbound Shipping on TikTok Shop Orders?";

export const metadata: Metadata = {
  title,
  description: "Who pays for shipping on TikTok Shop — buyer, seller or FBT — what each setup does to your profit, and what TikTok Shop officially says about excessive shipping fee violations and appeals.",
  alternates: { canonical: "https://feefact.com/tiktok-shop-shipping-fees/" },
  openGraph: { title, url: "https://feefact.com/tiktok-shop-shipping-fees/" },
  twitter: { title },
};

const referralSource = "https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en";
const officialSources = {
  fairPricing: {
    label: "Fair Pricing Policy",
    updated: "November 9, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462&lang=en",
  },
  productPricingGuide: {
    label: "Your Guide to Product Pricing",
    updated: "December 11, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=5486313366537997&lang=en",
  },
  warehouseShipping: {
    label: "Set Up Warehouse & Shipping",
    updated: "December 12, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6837882170099457&lang=en",
  },
  policyPulseNov2026: {
    label: "Policy Pulse (November 2026)",
    updated: "December 11, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6747273381791534&lang=en",
  },
  customShippingTemplate: {
    label: "Custom Shipping Fee Template",
    updated: "December 13, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=5671525890639617&lang=en",
  },
  estimatedShippingUpdate: {
    label: "TikTok Shipping Estimated Shipping Fees Calculation Update",
    updated: "December 11, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=3535967017469702&lang=en",
  },
  usLogisticsOverview: {
    label: "TikTok Shop US Logistics Services Overview",
    updated: "December 18, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6734735776089869&lang=en",
  },
  sellerEnforcement: {
    label: "Seller Enforcement Policy",
    updated: "October 9, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=2380042836166443&lang=en",
  },
  howToAppeal: {
    label: "How to appeal a violation",
    updated: "January 16, 2025",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=2683575734798126&lang=en",
  },
  whatToDoViolation: {
    label: "What To Do When You Receive A Violation",
    updated: "May 25, 2026",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6291506660427575&lang=en",
  },
} as const;
const extLink = "font-semibold text-indigo-700 underline";

function OfficialLink({ id }: { id: keyof typeof officialSources }) {
  const source = officialSources[id];
  return <a className={extLink} href={source.url} rel="noopener noreferrer" target="_blank">{source.label}</a>;
}
const percent = (rate: number, digits = 0) => `${(rate * 100).toFixed(digits).replace(/\.0$/, "")}%`;
const longDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const num = "py-2 pl-4 text-right tabular-nums";

function ScrollHint() {
  return <p data-scroll-hint className="mt-4 text-xs text-slate-500 sm:hidden">Scroll horizontally to see all columns →</p>;
}

function MoneyTable({ caption, columns, rows, scrollHint = true }: { caption: string; columns: string[]; rows: { label: string; values: string[]; total?: boolean }[]; scrollHint?: boolean }) {
  return <>{scrollHint ? <ScrollHint /> : null}<div className={`${scrollHint ? "mt-2" : "mt-6"} overflow-x-auto`}><table className="w-full text-left text-sm">
    <caption className="sr-only">{caption}</caption>
    <thead><tr className="border-b text-slate-500"><td />{columns.map(column => <th key={column} scope="col" className={num}>{column}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={row.label} className={`border-b last:border-0 ${row.total ? "font-semibold" : ""}`}>
      <th scope="row" className="py-2 font-normal">{row.label}</th>
      {row.values.map((value, index) => <td key={index} className={num}>{value}</td>)}
    </tr>)}</tbody>
  </table></div></>;
}

export default function ShippingFeesPage() {
  const { price, carrierCost, buyerShippingCharge, productCost, affiliateRate, itemWeightOz, pricePoints, orderVolume } = shippingExample;
  const rate = referralRates.verified;
  const buyerPaid = keptAfterShipping({ price, shippingCost: carrierCost, buyerShippingCharge });
  const freeShipping = keptAfterShipping({ price, shippingCost: carrierCost });
  const coveringPrice = priceToKeep(buyerPaid.kept, carrierCost);
  const freeShippingCost = Math.round((buyerPaid.kept - freeShipping.kept) * 100) / 100;
  const affiliate = Math.round(price * affiliateRate * 100) / 100;
  const fullStack = (kept: number) => Math.round((kept - productCost - affiliate) * 100) / 100;
  const breakEvenLift = fullStack(buyerPaid.kept) / fullStack(freeShipping.kept) - 1;
  const lowest = pricePoints[0];
  const highest = pricePoints[pricePoints.length - 1];

  const fbt = compareSellerShippedWithFbt();
  const exampleTier = findFbtTier(itemWeightOz / 16)!;
  const effective = longDate(fbtRateCard.effectiveDate);
  const { actualWeightOnly, dimensionalDivisor, maxItemLb, maxSideInches } = fbtRateCard;
  const twoUnitFee = fbtFeePerUnit(itemWeightOz / 16, 2)!;
  const inv = shippingInversionExample;
  const inversion = compareShippingInversion(inv);
  const lowTicket = compareLowTicketShipping(rate);

  const faqs = [
    { question: "Who pays for shipping on TikTok Shop?", answer: "It depends on how you set the listing up. With buyer-paid shipping, the buyer pays a shipping charge at checkout — but if your actual carrier cost is higher, you absorb the difference. With free shipping, you absorb the whole cost. Either way, your real shipping cost is a number from your carrier, not from TikTok." },
    { question: "Is free shipping worth offering?", answer: `Only if the price covers it. Free shipping shifts the full shipping charge onto your side of the order — in our example you absorb the full ${formatMoney(carrierCost)} carrier cost instead of a ${formatMoney(carrierCost - buyerShippingCharge)} shortfall under buyer-paid shipping, and keep ${formatMoney(freeShippingCost)} less per order after the referral fee. If the conversion lift does not pay for that difference, it is a discount you did not mean to give.` },
    { question: "What changes if I use Fulfilled by TikTok (FBT)?", answer: `Your own carrier cost is replaced by FBT's per-unit fulfillment fee, which covers picking, packing, packaging materials and delivery to the buyer. On the rate card effective ${effective}, the fee starts at ${formatMoney(fbtRateCard.tiers[0].perUnit[0])} per unit for a single-unit order of ${fbtRateCard.tiers[0].label} and depends on billable weight and how many units are in the order. The line item changes; the discipline does not — the fulfillment cost still has to be inside your price.` },
    { question: "How is FBT billable weight worked out?", answer: `If the item weighs ${actualWeightOnly.maxLb} lb or less and its length × width × height is ${actualWeightOnly.maxCubicInches} cubic inches or less, FBT bills on actual weight. Otherwise it bills on the greater of actual weight and dimensional weight (length × width × height in inches ÷ ${dimensionalDivisor}).` },
    { question: "Why does free shipping hurt low-priced items more?", answer: `Because shipping is a fixed cost per order while the price is not. A ${formatMoney(carrierCost)} shipping cost is ${percent(carrierCost / lowest, 1)} of a ${formatMoney(lowest)} item but only ${percent(carrierCost / highest, 1)} of a ${formatMoney(highest)} item.` },
    { question: "How do I find my real average shipping cost per order?", answer: "Take what you actually paid carriers over a recent period — a month is a good window — and divide it by the number of orders shipped in that same period. That average is your number: it already reflects your real weights, zones and surcharges." },
    { question: "What does TikTok Shop consider an excessive shipping fee?", answer: "Under the US Fair Pricing Policy (updated November 9, 2026), shipping fees must be fair, accurate, aligned with reasonable delivery costs, and within TikTok Shop's allowed range based on public carrier rates, reasonable handling costs, and customer expectations. TikTok Shop cites a $4.99 t-shirt with a $19.99 shipping fee as an illustrative example ('such as'), not a hard pass/fail line. Specific dollar caps, percentage thresholds, and the detection algorithm are not officially published." },
    { question: "If my buyer shipping charge is below my actual carrier cost or TikTok's shipping calculator, am I safe from a violation?", answer: "Not necessarily. TikTok Shop's shipping fee calculator is officially described as an estimate only, and TikTok Shop does not state that the calculator estimate or your own carrier invoice is the benchmark for excessive-shipping enforcement. Templates above the allowed range cannot be saved, and existing fees flagged as excessive trigger a warning with 7 calendar days to correct before product or warehouse-linked deactivation." },
    { question: "How do I appeal or dispute an excessive shipping fee violation?", answer: "TikTok Shop has not published a rule banning appeals for excessive shipping violations, but the Fair Pricing Policy notes that appeal availability may vary by violation, prior history, and enforcement action. General violation appeals run through Seller Center > Shop Health > Violation Records > View & Appeal (30 days for a first appeal, 15 days for a second, up to 2 appeals; 12–72 hours for immediate-enforcement violations). For excessive shipping specifically, TikTok Shop's pricing and warehouse guides also direct sellers to submit a ticket with supporting documentation via Help Center > Create Ticket > New Ticket. Which exact deadline, ticket limit, or document list applies to excessive shipping is not officially stated." },
    { question: "Does my actual carrier cost change the TikTok Shop referral fee?", answer: "No (derived from the official referral fee formula). TikTok Shop calculates the US referral fee on customer payment plus platform discount minus tax, which includes the shipping fee paid by the customer — not what you pay your carrier. Your actual carrier cost is a separate seller expense, and referral fee rules are separate from excessive shipping enforcement." },
    {
      question: "Does switching from free shipping to buyer-paid shipping save on the referral fee?",
      answer: "Only if the buyer pays less in total. Under TikTok Shop US official rules, the referral fee base includes buyer-paid shipping. If you lower a $15.00 free-shipping item to $11.01 + $3.99 buyer-paid shipping, the buyer still pays $15.00 and the 6% referral fee is still $0.90. The referral fee changes only when the buyer's total payment changes.",
    },
    {
      question: "What is the TikTok Shop LIVE Auction referral fee?",
      answer: "Under the 26Q4 Seller LIVE Auction Referral Fee Reduction Policy (October 1–December 31, 2026 PT, body table), qualifying $1 starting-bid LIVE Auction orders are 4% for new auction sellers and 3% for eligible existing T3–T5 auction sellers meeting volume and category thresholds (up to $400K/week eligible GMV). Non-qualifying orders pay the standard platform fee rate (6% in most US categories). 2027 auction rates have not been published.",
    },
    {
      question: "Why would a self-shipped order show an unexpected $0.77 FBT fee?",
      answer: "TikTok Shop's published US documentation and 24 FBT rate-card tables do not state a $0.77 FBT fee or any rule charging FBT fulfillment fees on Seller Shipping orders. Check the exact line-item name and fulfillment method in Finances > Statements, check whether Seller Shipping Protection (1.2% pre-tax, $0.01 min) or an adjustment applies, and open a Seller Center ticket if it cannot be matched to published rates.",
    },
    { question: "How do EU DDP prepaid customs duties and VAT affect cross-border shipping profit?", answer: "For B2C parcels up to €150 shipped into the EU, official EU fixed charges now total €5 per declaration line item (€3 temporary customs duty effective July 1, 2026 through July 1, 2028 plus €2 permanent non-refundable Union Handling Fee effective November 1, 2026), before destination VAT (17%–27% standard rates across EU-27) and carrier DDP fees. EU law does not publish a blanket EU-wide DDP mandate, but postal operators such as USPS (16 EU destinations) and SingPost (16 EU destinations) require prepaid DDP on key lanes — if your checkout does not collect duties and VAT upfront, paying DDP out of pocket comes directly out of your margin." },
  ];
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

  return <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700">TikTok Shop US</p>
    <h1 className="text-4xl font-bold tracking-tight">{heading}</h1>
    <p className="mt-5 text-lg text-slate-600">Shipping is the fee that is not called a fee. Whether the buyer pays it at checkout or you bury it in the price, it comes out of the same order — here is the math.</p>
    <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">This page is who pays outbound shipping on a TikTok Shop order. The FBT rate card is on <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-fbt-fees-storage-cost/">TikTok Shop FBT rate card and storage cost</a>. China-based seller market rates are on <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-cross-border-seller-fees/">TikTok Shop cross-border seller market rates</a>. EU duty and VAT margin is on <a className="font-semibold text-indigo-700 underline" href="/eu-ddp-customs-vat-profit-impact/">EU DDP customs duty, VAT and profit impact</a>.</p>
    <p className="mt-3 text-sm text-slate-500">Referral fee last verified: {verifiedOn} · FBT rate card effective {effective} · Excessive shipping rules verified December 19, 2026</p>
    <p className="mt-6 font-semibold leading-relaxed">The short answer: somebody always pays for shipping — if the buyer doesn&apos;t pay it at checkout, it comes out of your price. In the worked example on this page (a {formatMoney(price)} item with a {formatMoney(carrierCost)} actual shipping cost), charging the buyer leaves you {formatMoney(buyerPaid.kept)}; absorbing it yourself leaves {formatMoney(freeShipping.kept)}.</p>

    <section className={card} aria-labelledby="ways-heading">
      <h2 id="ways-heading" className="text-2xl font-bold">The three ways shipping gets paid</h2>
      <p className={body}><strong>1. Buyer-paid shipping.</strong> The buyer pays a shipping charge at checkout. But what the buyer pays and what the carrier charges you are two different numbers — if your actual cost is higher, the shortfall quietly comes out of your margin (see the example below).</p>
      <p className={body}><strong>2. Seller-funded free shipping.</strong> You absorb the full shipping cost. Listings with free shipping often convert better, which is a legitimate reason to offer it — but the cost has to live inside your price, not outside your math.</p>
      <p className={body}><strong>3. Fulfilled by TikTok (FBT).</strong> If you use FBT, per-unit fulfillment fees replace your own shipping cost in the profit math — one line item instead of another, not a free pass. The current rates are in the <a className="font-semibold text-indigo-700 underline" href="#fbt-heading">FBT rate table</a> below.</p>
    </section>

    <section className={card} aria-labelledby="example-heading">
      <h2 id="example-heading" className="text-2xl font-bold">Worked example: the same product, two shipping setups</h2>
      <p className={body}>Example product priced at <strong>{formatMoney(price)}</strong>, your actual carrier cost is <strong>{formatMoney(carrierCost)}</strong> per order (example — your cost is your number), and the referral fee is the verified US baseline of <strong>{percent(rate)}</strong>. TikTok Shop charges it on what the customer pays, <strong>including buyer-paid shipping</strong> (<a className="font-semibold text-indigo-700 underline" href={referralSource} rel="noopener noreferrer" target="_blank">TikTok Shop Academy: Category Referral Rates</a>), so it is <strong>{formatMoney(buyerPaid.referralFee)}</strong> on {formatMoney(buyerPaid.collected)} when the buyer pays shipping and <strong>{formatMoney(freeShipping.referralFee)}</strong> on {formatMoney(freeShipping.collected)} with free shipping. Derived from that official formula, the referral fee base counts the shipping paid by the buyer, not what the seller pays the carrier. The example assumes no platform discount or tax.</p>
      <MoneyTable caption="Buyer-paid shipping compared with free shipping" columns={[`A: Buyer pays ${formatMoney(buyerShippingCharge)} shipping`, "B: Free shipping"]} rows={[
        { label: "Collected from buyer", values: [formatMoney(buyerPaid.collected), formatMoney(freeShipping.collected)] },
        { label: `− Referral fee (${percent(rate)})`, values: [formatMoney(buyerPaid.referralFee), formatMoney(freeShipping.referralFee)] },
        { label: "− Your actual shipping cost (example)", values: [formatMoney(carrierCost), formatMoney(carrierCost)] },
        { label: "Kept, before product cost", values: [formatMoney(buyerPaid.kept), formatMoney(freeShipping.kept)], total: true },
      ]} />
      <p className={body}>Two things to notice. First, in setup A the buyer &quot;paid for shipping&quot; but not all of it: the {formatMoney(carrierCost - buyerShippingCharge)} gap between the {formatMoney(buyerShippingCharge)} charge and your {formatMoney(carrierCost)} cost still came out of your side. Second, free shipping costs the {formatMoney(buyerShippingCharge)} you stopped charging, less the {formatMoney(buyerPaid.referralFee - freeShipping.referralFee)} of referral fee you no longer pay on it — <strong>{formatMoney(freeShippingCost)} per order, {formatMoney(freeShippingCost * orderVolume)} across {orderVolume} orders</strong> — unless the price rises to cover it. To keep the same {formatMoney(buyerPaid.kept)} under free shipping you would need to price at about <strong>{formatMoney(coveringPrice)}</strong>: the same total the buyer paid in setup A, because the {percent(rate)} referral fee is charged on that total either way.</p>
    </section>

    <section className={card} aria-labelledby="price-points-heading">
      <h2 id="price-points-heading" className="text-2xl font-bold">The same {formatMoney(carrierCost)} shipping cost at four price points</h2>
      <p className={body}>Shipping is a fixed cost per order, so it bites hardest where the price is lowest. Same example shipping cost of {formatMoney(carrierCost)} per order; referral fee at the verified US baseline of <strong>{percent(rate)}</strong>. &quot;Kept&quot; is price minus referral fee minus shipping, before product cost, affiliate commission and ads.</p>
      <ScrollHint />
      <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Shipping cost as a share of price at four example prices</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className="py-2">Item price</th>{[`Referral fee ${percent(rate)}`, `Kept at ${percent(rate)}`, "Shipping as % of price"].map(column => <th key={column} scope="col" className={num}>{column}</th>)}</tr></thead>
        <tbody>{pricePoints.map(point => {
          const verified = keptAfterShipping({ price: point, shippingCost: carrierCost });
          return <tr key={point} className="border-b last:border-0"><th scope="row" className="py-2 font-normal">{formatMoney(point)}</th><td className={num}>{formatMoney(verified.referralFee)}</td><td className={num}>{formatMoney(verified.kept)}</td><td className={num}>{percent(carrierCost / point, 1)}</td></tr>;
        })}</tbody>
      </table></div>
      <p className={body}>At {formatMoney(lowest)}, shipping alone is {percent(carrierCost / lowest)} of the price — before the referral fee, before the product itself. This is why low-ticket sellers feel shipping first, and why the per-sale breakdown matters most under $20.</p>
    </section>

    <section className={card} aria-labelledby="break-even-heading">
      <h2 id="break-even-heading" className="text-2xl font-bold">Free shipping break-even: how many more orders do you need?</h2>
      <p className={body}>Free shipping only pays if the extra orders it brings cover what it costs. Take the same {formatMoney(price)} item and run the full stack: product cost <strong>{formatMoney(productCost)}</strong> (example — your number), <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-affiliate-commission">affiliate commission</a> {percent(affiliateRate)} = <strong>{formatMoney(affiliate)}</strong> (example — your rate), referral fee {percent(rate)} = <strong>{formatMoney(buyerPaid.referralFee)}</strong> with buyer-paid shipping or <strong>{formatMoney(freeShipping.referralFee)}</strong> with free shipping, shipping <strong>{formatMoney(carrierCost)}</strong> (example).</p>
      <MoneyTable scrollHint caption="Full cost stack with buyer-paid shipping and with free shipping" columns={[`A: Buyer pays ${formatMoney(buyerShippingCharge)} shipping`, "B: Free shipping"]} rows={[
        { label: "Collected from buyer", values: [formatMoney(buyerPaid.collected), formatMoney(freeShipping.collected)] },
        { label: `− Referral fee (${percent(rate)})`, values: [formatMoney(buyerPaid.referralFee), formatMoney(freeShipping.referralFee)] },
        { label: "− Shipping cost (example)", values: [formatMoney(carrierCost), formatMoney(carrierCost)] },
        { label: "− Product cost (example)", values: [formatMoney(productCost), formatMoney(productCost)] },
        { label: `− Affiliate commission ${percent(affiliateRate)} (example)`, values: [formatMoney(affiliate), formatMoney(affiliate)] },
        { label: "Kept per order", values: [formatMoney(fullStack(buyerPaid.kept)), formatMoney(fullStack(freeShipping.kept))], total: true },
      ]} />
      <p className={body}>To break even, order volume has to rise by {formatMoney(fullStack(buyerPaid.kept))} ÷ {formatMoney(fullStack(freeShipping.kept))} − 1 = <strong>about {percent(breakEvenLift)}</strong>. If free shipping lifts your orders by less than that, it is a discount you did not mean to give; if it lifts them by more, it pays. Run the same division with your own numbers before you change a single listing.</p>
    </section>

    <section className={card} aria-labelledby="fbt-heading">
      <h2 id="fbt-heading" className="text-2xl font-bold">Fulfilled by TikTok (FBT) rates</h2>
      <p className="mt-2 text-sm text-slate-500">TikTok Shop US rate card effective {effective}. Source: <a className="underline" href={fbtRateCard.source.url} rel="noopener noreferrer">{fbtRateCard.source.title}</a>.</p>
      <h3 className="mt-6 font-semibold">What the FBT fulfillment fee covers</h3>
      <p className={body}>With FBT, TikTok stores your inventory and ships each order for you. The fulfillment fee is charged <strong>per unit</strong> and covers <strong>fulfillment</strong> (picking, packing and packaging materials) and <strong>delivery</strong> to the buyer. It takes the place of the carrier cost you would pay when you ship an order yourself. Storage is billed separately and is not part of this table.</p>
      <h3 className="mt-6 font-semibold">How to read the table</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Find your billable weight.</strong> If the item weighs {actualWeightOnly.maxLb} lb or less and its length × width × height is {actualWeightOnly.maxCubicInches} cubic inches or less, that is its actual weight. Otherwise it is the greater of actual weight and dimensional weight (length × width × height in inches ÷ {dimensionalDivisor}).</li>
        <li><strong>Pick the column for the number of units in the order.</strong> Every price is per unit. Up to 15 lb, a multi-unit order costs less per unit than a single-unit order; above 15 lb, the price is the same for every order size.</li>
        <li><strong>Size limit.</strong> An item can weigh up to {maxItemLb} lb, with no side longer than {maxSideInches} inches.</li>
        <li>A few heavier tiers cost less than the tier just below them (for example {findFbtTier(81)!.label} at {formatMoney(fbtFeePerUnit(81)!)} versus {findFbtTier(80)!.label} at {formatMoney(fbtFeePerUnit(80)!)}). That is how the official card is published.</li>
      </ul>
      <ScrollHint />
      <div className="mt-6 max-h-[32rem] overflow-auto rounded-lg border max-sm:mt-2" tabIndex={0} role="region" aria-label="FBT fulfillment fee rate table, scrollable">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">FBT fulfillment fee per unit by billable weight and units in the order, effective {effective}</caption>
          <thead className="sticky top-0 bg-slate-100"><tr><th scope="col" className="px-4 py-2">Billable weight</th>{fbtRateCard.orderSizes.map(size => <th key={size} scope="col" className={`${num} pr-4`}>{size}<span className="block text-xs font-normal text-slate-500">per unit</span></th>)}</tr></thead>
          <tbody>{fbtRateCard.tiers.map(tier => <tr key={tier.label} className="border-t"><th scope="row" className="whitespace-nowrap px-4 py-2 font-normal">{tier.label}</th>{tier.perUnit.map((fee, index) => <td key={index} className={`${num} pr-4`}>{formatMoney(fee)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <h3 className="mt-8 font-semibold">Worked comparison: the same item, seller-shipped vs FBT</h3>
      <p className={body}>Same {formatMoney(price)} item as above, sold one per order with free shipping for the buyer. Say it weighs {itemWeightOz} oz packed and is small enough to bill on actual weight (example — use your own item). Shipping it yourself costs the {formatMoney(carrierCost)} example carrier cost. With FBT it falls in the <strong>{exampleTier.label}</strong> tier: <strong>{formatMoney(fbt.fbt.shippingCost)}</strong> for a single-unit order, from the rate card above.</p>
      <MoneyTable caption="Seller-shipped example compared with FBT for one order" columns={["Seller-shipped (example)", "FBT"]} rows={[
        { label: "Collected from buyer", values: [formatMoney(fbt.sellerShipped.collected), formatMoney(fbt.fbt.collected)] },
        { label: `− Referral fee (${percent(rate)})`, values: [formatMoney(fbt.sellerShipped.referralFee), formatMoney(fbt.fbt.referralFee)] },
        { label: "− Carrier cost (example)", values: [formatMoney(carrierCost), "—"] },
        { label: `− FBT fulfillment fee (${exampleTier.label}, 1 unit order)`, values: ["—", formatMoney(fbt.fbt.shippingCost)] },
        { label: "Kept, before product cost", values: [formatMoney(fbt.sellerShipped.kept), formatMoney(fbt.fbt.kept)], total: true },
      ]} />
      <p className={body}>In this example FBT leaves {formatMoney(Math.abs(fbt.difference))} {fbt.difference >= 0 ? "more" : "less"} per order — but only the FBT figure is a published rate. The {formatMoney(carrierCost)} is an example: put your own average carrier cost, plus what you spend on boxes and packing, in the seller-shipped column. If the buyer orders two of the item, FBT charges {formatMoney(twoUnitFee)} per unit ({formatMoney(twoUnitFee * 2)} for the order). FBT storage is charged separately, so add it for stock that sits.</p>
    </section>

    <section className={card} aria-labelledby="excessive-shipping-heading">
      <h2 id="excessive-shipping-heading" className="text-2xl font-bold">Excessive shipping fee violations: what TikTok Shop officially says</h2>
      <p className={body}>TikTok Shop regulates buyer-facing shipping charges under its US <OfficialLink id="fairPricing" /> (updated {officialSources.fairPricing.updated}; sellers sometimes refer to this informally as a &quot;fair trade&quot; policy, but the official policy name is the <strong>Fair Pricing Policy</strong>). Under that policy, shipping fees are treated as part of the overall product cost and must remain &quot;fair, accurate, and aligned with reasonable delivery costs&quot; across standard, pre-order, backorder, made-to-order, and custom handling time orders (<OfficialLink id="policyPulseNov2026" />, updated {officialSources.policyPulseNov2026.updated}).</p>

      <h3 className="mt-6 text-lg font-semibold text-slate-900">1. Official standard, example, and enforcement timeline</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Allowed range &amp; template save block.</strong> Shipping fees must fall within TikTok Shop&apos;s allowed range, determined based on public carrier rates, reasonable handling costs, and customer expectations of shipping costs (<OfficialLink id="fairPricing" />). When creating or editing a shipping template, if the fee exceeds that range, <strong>the template cannot be saved</strong> (<OfficialLink id="warehouseShipping" />, updated {officialSources.warehouseShipping.updated}). Setting a rate above the recommended range can also reduce visibility in search results and Shop Tab.</li>
        <li><strong>Official example (not a published threshold).</strong> The policy prohibits &quot;excessive or unconventional shipping fees, such as costs that are higher than the product price (for example, a $4.99 t-shirt with a $19.99 shipping fee)&quot; (<OfficialLink id="fairPricing" />; <OfficialLink id="productPricingGuide" />, updated {officialSources.productPricingGuide.updated}). That phrasing (&quot;such as&quot;) is an <strong>illustrative example, not a published pass/fail line</strong>.</li>
        <li><strong>7-calendar-day warning and deactivation.</strong> Existing shipping fees determined to be excessive, abnormal, or inconsistent with policy receive a <strong>warning with 7 calendar days to correct</strong>. If no action is taken within 7 days, TikTok Shop may deactivate affected products or listings — and the <OfficialLink id="warehouseShipping" /> and <OfficialLink id="productPricingGuide" /> guides state that <strong>all products linked to the affected warehouse may be deactivated</strong>. TikTok Shop also reserves the right to refund excessive shipping fees (<OfficialLink id="fairPricing" />). Note: the 7-day correction window is a cure period, <strong>not</strong> an appeal deadline.</li>
        <li><strong>No hiding product profit in shipping.</strong> Custom shipping fees must not be used to replace product price or carry product profit (<OfficialLink id="customShippingTemplate" />, updated {officialSources.customShippingTemplate.updated}). Beginning <strong>November 12, 2026 (Pacific Time)</strong> for TikTok Shipping orders (Standard Delivery, CBT, Express), TikTok Shop may determine a violation if a seller intentionally charges shoppers excessive shipping fees to generate profit — including setting unreasonable fees, providing inaccurate product weights, or improperly changing weights (<OfficialLink id="estimatedShippingUpdate" />, updated {officialSources.estimatedShippingUpdate.updated}).</li>
      </ul>

      <h3 className="mt-6 text-lg font-semibold text-slate-900">2. Shipping fee calculator vs. actual logistics cost</h3>
      <p className={body}>For TikTok Shipping, a custom shipping fee template only determines what the buyer pays at checkout; the seller&apos;s logistics cost is still settled on the applicable rate card, using the greater of actual weight and dimensional weight (length × width × height in inches ÷ 166) (<OfficialLink id="customShippingTemplate" />; <OfficialLink id="usLogisticsOverview" />, updated {officialSources.usLogisticsOverview.updated}). TikTok Shop explicitly states that its shipping fee calculator provides an <strong>estimate only</strong> and that final logistics charges may be adjusted after the carrier weighs and measures the package.</p>

      <h3 className="mt-6 text-lg font-semibold text-slate-900">3. Official appeal and support ticket paths</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>General violation appeal path.</strong> Under the <OfficialLink id="sellerEnforcement" /> (updated {officialSources.sellerEnforcement.updated}) and <OfficialLink id="howToAppeal" /> (updated {officialSources.howToAppeal.updated}), sellers appeal via <strong>Seller Center &gt; Shop Health &gt; Violation Records &gt; View &amp; Appeal &gt; Appeal</strong>. Standard timelines allow a first appeal within <strong>30 days</strong> of notification and a second appeal within <strong>15 days</strong> of a first rejection, capped at <strong>2 appeals per violation</strong> (immediate-enforcement violations carry a <strong>12–72 hour</strong> window depending on the violation). Under <OfficialLink id="whatToDoViolation" /> (updated {officialSources.whatToDoViolation.updated}), seeing only a &quot;View&quot; button means either a warning with no enforcement action taken or that the appeal/correction window has closed.</li>
        <li><strong>Excessive-shipping ticket path.</strong> Both <OfficialLink id="productPricingGuide" /> and <OfficialLink id="warehouseShipping" /> direct sellers who believe a blocked template or excessive-shipping warning is justified to submit a ticket with supporting documentation via <strong>Help Center &gt; Create Ticket &gt; New Ticket</strong>; the <OfficialLink id="estimatedShippingUpdate" /> likewise directs sellers to contact Seller Support in Seller Center with an explanation and supporting documentation.</li>
        <li><strong>Appeal availability varies.</strong> The <OfficialLink id="fairPricing" /> states that &quot;appeal availability may vary depending on the nature of the violation, prior history, and the enforcement action in question.&quot;</li>
      </ul>

      <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
        <p className="font-semibold">What TikTok Shop has NOT officially stated (unconfirmed)</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong>No published cap, ratio, or algorithm:</strong> TikTok Shop does not publish specific dollar limits, shipping-to-price percentage thresholds, or its excessive-shipping detection algorithm.</li>
          <li><strong>Calculator is not stated as a compliance benchmark:</strong> TikTok Shop does not state that charging less than the shipping calculator estimate — or less than your own carrier cost — prevents an excessive shipping violation.</li>
          <li><strong>No published rule banning appeals for excessive shipping:</strong> TikTok Shop has not published a blanket &quot;cannot appeal&quot; rule for excessive shipping, nor does it guarantee appeal eligibility. Which exact deadline applies to excessive shipping, whether support tickets have a count limit, and whether specific proofs (such as carrier invoices) are required are <strong>not officially stated</strong>.</li>
        </ul>
      </div>
    </section>

    <section className={card} aria-labelledby="shipping-cost-inversion-heading">
      <h2 id="shipping-cost-inversion-heading" className="text-2xl font-bold">Illustrative Example: When buyer shipping is lower than your actual carrier cost</h2>
      <p className={body}><strong>Illustrative Example (not published TikTok Shop rates or compliance thresholds).</strong> Sellers sometimes charge buyers less for shipping than their actual carrier cost, then wonder what happens to profit and referral fees if they lower buyer-facing shipping further. Note that referral fee calculation and excessive shipping enforcement are <strong>two separate policy frameworks</strong> — TikTok Shop does not state any causal link between the referral fee base and excessive shipping reviews.</p>
      <p className={body}>In this illustrative scenario, an item is priced at <strong>{formatMoney(inv.price)}</strong>, the buyer pays <strong>{formatMoney(inv.buyerShippingCharge)}</strong> shipping, your actual carrier cost is <strong>{formatMoney(inv.actualCarrierCost)}</strong> (a {formatMoney(inversion.currentShortfall)} shipping shortfall you already absorb), and the US baseline referral fee is <strong>{percent(inv.referralRate)}</strong> (<a className={extLink} href={referralSource} rel="noopener noreferrer" target="_blank">Category Referral Rates</a>, updated December 1, 2026). Compare keeping the setup as-is against lowering buyer shipping by {formatMoney(inversion.shippingCut)} to {formatMoney(inv.loweredShippingCharge)}:</p>
      <MoneyTable
        scrollHint
        caption="Illustrative comparison of cost-inverted buyer shipping vs. rebalancing shipping into item price or cutting shipping alone"
        columns={[
          `A: Current (${formatMoney(inv.price)} + ${formatMoney(inv.buyerShippingCharge)} ship)`,
          `B: Rebalance (${formatMoney(inversion.offsetPrice)} + ${formatMoney(inv.loweredShippingCharge)} ship)`,
          `C: Cut shipping only (${formatMoney(inv.price)} + ${formatMoney(inv.loweredShippingCharge)} ship)`,
        ]}
        rows={[
          { label: "Collected from buyer (referral fee base)", values: [formatMoney(inversion.current.collected), formatMoney(inversion.rebalanced.collected), formatMoney(inversion.cutOnly.collected)] },
          { label: `− Referral fee (${percent(inv.referralRate)})`, values: [formatMoney(inversion.current.referralFee), formatMoney(inversion.rebalanced.referralFee), formatMoney(inversion.cutOnly.referralFee)] },
          { label: "− Actual carrier cost (seller expense)", values: [formatMoney(inv.actualCarrierCost), formatMoney(inv.actualCarrierCost), formatMoney(inv.actualCarrierCost)] },
          { label: "Seller shipping shortfall (carrier − buyer paid)", values: [formatMoney(inversion.currentShortfall), formatMoney(inversion.loweredShortfall), formatMoney(inversion.loweredShortfall)] },
          { label: "Kept, before product cost", values: [formatMoney(inversion.current.kept), formatMoney(inversion.rebalanced.kept), formatMoney(inversion.cutOnly.kept)], total: true },
        ]}
      />
      <p className={body}><strong>Derived from the official formula:</strong> because the US referral fee is calculated on customer payment plus platform discount minus tax — which includes <strong>buyer-paid shipping</strong>, not your actual carrier cost — shifting {formatMoney(inversion.shippingCut)} from shipping into the item price (setup B) leaves the buyer&apos;s total ({formatMoney(inversion.rebalanced.collected)}), the referral fee ({formatMoney(inversion.rebalanced.referralFee)}), and what you keep ({formatMoney(inversion.rebalanced.kept)}) unchanged. Cutting buyer shipping without raising the item price (setup C) trims the referral fee by {formatMoney(inversion.cutOnlyReferralDiff)}, but reduces what you keep by <strong>{formatMoney(inversion.cutOnlyKeptDrop)} per order</strong>.</p>
      <p className={body}><strong>Policy caution:</strong> if you adjust shipping and item prices, keep both compliant with the <OfficialLink id="fairPricing" /> and <OfficialLink id="customShippingTemplate" /> rules — offering free or low shipping alongside an inflated product price to mislead buyers is prohibited, and shipping fees must reflect reasonable delivery costs rather than replacing product price or carrying product profit.</p>
    </section>

    <section className={card} aria-labelledby="margin-heading">
      <h2 id="margin-heading" className="text-2xl font-bold">Where shipping quietly eats the margin</h2>
      <p className={body}><strong>Pricing on referral fee alone.</strong> A {percent(rate)} fee sounds small; a {formatMoney(carrierCost)} shipping cost on a {formatMoney(price)} item is {percent(carrierCost / price)}. Sellers who price to cover &quot;the TikTok fee&quot; and treat shipping as an afterthought systematically underprice.</p>
      <p className={body}><strong>Returns.</strong> When an order is refunded, the outbound postage you already paid the carrier is generally gone. That is on top of TikTok&apos;s <a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-refund-fee">refund administration fee</a> (20% of the referral fee, capped at $5 per SKU in the US).</p>
      <p className={body}><strong>Weight and distance.</strong> Your real per-order cost depends on your product&apos;s weight, dimensions and where your buyers live. Use your own average from your carrier invoices — a network-wide &quot;typical shipping cost&quot; would be a made-up number, and we do not publish those.</p>
    </section>


    <section id="free-shipping-vs-buyer-paid" className={card} aria-labelledby="auction-shipping-heading">
      <div className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 border border-indigo-200">Official Rule + Illustrative Example ($15 Order)</div>
      <h2 id="auction-shipping-heading" className="mt-3 text-2xl font-bold">Free shipping with a higher price vs. charging shipping (including LIVE auctions)</h2>
      <p className={body}><strong>Official rule:</strong> Both <a className="font-semibold text-indigo-700 underline" href={referralSource} rel="noopener noreferrer" target="_blank">TikTok Shop Referral Fees by Category</a> (updated December 1, 2026) and the <a className="font-semibold text-indigo-700 underline" href={liveAuctionPolicy.sourceUrl} rel="noopener noreferrer" target="_blank">26Q4 Seller LIVE Auction Referral Fee Reduction Policy</a> (updated {liveAuctionPolicy.sourceUpdated}) explicitly state: <em>&ldquo;The Referral Fee calculation base includes the shipping fee paid by the customer.&rdquo;</em> Platform-funded discounts are added back to the base and taxes are subtracted.</p>
      <p className={body}><strong>What that means for your margin:</strong> As long as the buyer&apos;s total payment (item price + buyer-paid shipping) is the same, <strong>rolling shipping into a free-shipping price and charging shipping separately produce the exact same referral fee</strong>. The real profit difference comes from whether you absorb the carrier cost or pass it to the buyer.</p>
      <p className={body}><strong>Illustrative Example (Example Scenario — not a published margin):</strong> Consider a thin-margin {formatMoney(lowTicketAuctionExample.freeShippingPrice)} item with {formatMoney(lowTicketAuctionExample.productCost)} COGS and {formatMoney(lowTicketAuctionExample.carrierCost)} actual carrier cost at the official US {percent(rate)} referral fee baseline:</p>
      <MoneyTable
        scrollHint
        caption="Illustrative $15 order comparing free shipping versus buyer-paid shipping"
        columns={[
          "A: $15.00 Free shipping",
          "B: $11.01 + $3.99 buyer shipping",
          "C: $15.00 + $3.99 buyer shipping",
        ]}
        rows={[
          { label: "Buyer total (referral fee base)", values: [formatMoney(lowTicket.freeShipping.collected), formatMoney(lowTicket.sameTotalBuyerPaid.collected), formatMoney(lowTicket.unchangedPricePlusShipping.collected)] },
          { label: `− Referral fee (${percent(rate)} official US baseline)`, values: [formatMoney(lowTicket.freeShipping.referralFee), formatMoney(lowTicket.sameTotalBuyerPaid.referralFee), formatMoney(lowTicket.unchangedPricePlusShipping.referralFee)] },
          { label: "− Actual carrier cost (example)", values: [formatMoney(lowTicketAuctionExample.carrierCost), formatMoney(lowTicketAuctionExample.carrierCost), formatMoney(lowTicketAuctionExample.carrierCost)] },
          { label: "− Product cost (example COGS)", values: [formatMoney(lowTicketAuctionExample.productCost), formatMoney(lowTicketAuctionExample.productCost), formatMoney(lowTicketAuctionExample.productCost)] },
          { label: "Illustrative net profit per order", values: [formatMoney(lowTicket.freeShipping.net), formatMoney(lowTicket.sameTotalBuyerPaid.net), formatMoney(lowTicket.unchangedPricePlusShipping.net)], total: true },
        ]}
      />
      <p className={body}>Columns A and B both collect {formatMoney(lowTicket.freeShipping.collected)} from the buyer, so both pay <strong>{formatMoney(lowTicket.freeShipping.referralFee)}</strong> in referral fees and net <strong>{formatMoney(lowTicket.freeShipping.net)}</strong>. Only Column C raises the buyer&apos;s total payment to {formatMoney(lowTicket.unchangedPricePlusShipping.collected)}—increasing the referral fee by $0.24 while improving seller net profit by $3.75.</p>
      <h3 className="mt-6 font-semibold">LIVE Auction shipping compliance &amp; Q4 fee reduction (official rules)</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-slate-700">
        <li><strong>Shipping must reflect actual cost:</strong> Per <a className="font-semibold text-indigo-700 underline" href={liveAuctionPolicy.guidelinesUrl} rel="noopener noreferrer" target="_blank">LIVE Auction: Requirements &amp; Guidelines</a> (updated Dec 10, 2026) and the <a className="font-semibold text-indigo-700 underline" href={liveAuctionPolicy.fairPricingUrl} rel="noopener noreferrer" target="_blank">Fair Pricing Policy</a> (updated Nov 9, 2026), shipping fees must reflect actual package weight, dimensions, shipping method, and cost. Pairing a low starting bid with excessive shipping (such as a $1 bid + $20 shipping) or pairing free shipping with an inflated price to mislead buyers is prohibited.</li>
        <li><strong>26Q4 LIVE Auction reduction ({liveAuctionPolicy.window}):</strong> Per the body table of the <a className="font-semibold text-indigo-700 underline" href={liveAuctionPolicy.sourceUrl} rel="noopener noreferrer" target="_blank">26Q4 Seller LIVE Auction Referral Fee Reduction Policy</a> (updated {liveAuctionPolicy.sourceUpdated}), qualifying $1 starting-bid LIVE Auction orders automatically receive <strong>{percent(liveAuctionPolicy.newAuctionSellerRate)}</strong> for new auction sellers and <strong>{percent(liveAuctionPolicy.qualifyingExistingSellerRate)}</strong> for eligible existing T3–T5 sellers (L30D LIVE GMV &ge; $65K, L30D auction GMV &gt; 0, SPS &ge; 3.5) on high-ticket orders across 7 target categories, up to $400,000 qualifying auction GMV per seller per week. Non-qualifying orders pay the standard platform fee rate (6% in most US categories). This promotion ends December 31, 2026 23:59 PT; 2027 auction rates have not been published.</li>
      </ul>
    </section>

    <section id="fbt-billing-and-unrecognized-charges" className={card} aria-labelledby="fbt-unexpected-heading">
      <div className="inline-flex items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200">Official Policy vs. Community Report</div>
      <h2 id="fbt-unexpected-heading" className="mt-3 text-2xl font-bold">Seeing an unexpected FBT charge (such as &ldquo;$0.77&rdquo;) on a self-shipped order?</h2>
      <p className={body}><strong>Official rule:</strong> Per the <a className="font-semibold text-indigo-700 underline" href={fbtRateCard.source.url} rel="noopener noreferrer" target="_blank">FBT Rate Card &amp; FAQ</a>, <em>FBT Fulfillment Fee (Debit)</em> applies to FBT orders when delivered. Across TikTok Shop US&apos;s published documentation and all 24 FBT rate-card tables checked December 18, 2026, <strong>no &ldquo;$0.77 FBT fee&rdquo; is published</strong>, and no official rule states that Seller Shipping orders are charged FBT fulfillment fees.</p>
      <p className={body}>Do not assume a $0.77 line comes from nearby published figures: the official <strong>$0.75</strong> FBT opt-out reimbursement (and historical $0.75 FBT / $0.80 Seller Shipping subsidies discontinued May 29, 2025) are reimbursements or subsidies, not debits, and neither equals $0.77. If you see an unfamiliar deduction on a self-shipped order, follow our <Link className="font-semibold text-indigo-700 underline" href="/how-to-check-tiktok-shop-settlement#troubleshooting-checklist">5-step settlement statement troubleshooting checklist</Link> to inspect the exact line-item name, fulfillment method, optional Seller Shipping Protection (1.2% pre-tax, $0.01 min), or adjustments in Finances &gt; Statements.</p>
    </section>

    <section id="eu-ddp-cross-border" className={card} aria-labelledby="eu-ddp-heading">
      <h2 id="eu-ddp-heading" className="text-2xl font-bold">Shipping cross-border to the EU? Factor in prepaid duties &amp; VAT</h2>
      <p className={body}>Domestic US postage is only part of the picture if you also ship B2C parcels into the European Union. Under enacted EU rules (verified December 23, 2026), B2C consignments with intrinsic value up to €150 carry <strong>€5 per declaration line item</strong> in fixed EU charges — a temporary <strong>€3/item customs duty</strong> (July 1, 2026 – July 1, 2028) plus a permanent, non-refundable <strong>€2/item Union Handling Fee</strong> (from November 1, 2026, applying to all values including orders above €150) — on top of destination VAT (17%–27% standard rates across EU-27) and carrier DDP processing fees.</p>
      <p className={body}>While EU regulations do not publish a blanket EU-wide DDP mandate, postal DDP requirements vary by destination lane: USPS requires DDP on 16 EU and related destinations (and suspended commercial non-DDP parcels to Germany starting November 14, 2026), SingPost shifted 16 EU destinations to DDP on November 1, 2026, and Royal Mail offers PDDP or DDU depending on what the receiving country accepts. If your checkout does not collect VAT and duties upfront, shipping prepaid DDP out of pocket can turn a profitable order into a loss. <a className="font-semibold text-indigo-700 underline" href="/eu-ddp-customs-vat-profit-impact/">EU DDP customs duty, VAT and profit impact →</a></p>
    </section>

    <section className={card} aria-labelledby="related-shipping-guides">
      <h2 id="related-shipping-guides" className="text-xl font-bold">Related shipping &amp; fulfillment guides</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
        <li><a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-fbt-fees-storage-cost/">TikTok Shop FBT rate card and storage cost</a> — 60-day free storage, dim-weight threshold, $5.99/$0.75 opt-out math, and SIOC discounts.</li>
        <li><a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-cross-border-seller-fees/">TikTok Shop cross-border seller market rates</a> — destination-market rates for China-based and global-selling shops.</li>
        <li><a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-live-auction-fees/">TikTok Shop LIVE Auction Fees &amp; Flat-Rate Shipping</a> — Q4 4%/3% promo (ends Dec 31, 2026 PT) and &lt;5 lb LIVE bundle flat rates.</li>
        <li><a className="font-semibold text-indigo-700 underline" href="/tiktok-shop-co-funded-shipping-discount-fees/">Post-CFFS Free Shipping &amp; Discount Fee Impact</a> — $30 threshold rule, seller vs. platform coupons, and Seller Shipping Protection.</li>
      </ul>
    </section>

    <section className="mt-14" aria-labelledby="faq-heading"><h2 id="faq-heading" className="text-2xl font-bold">Frequently asked questions</h2>{faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}</section>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

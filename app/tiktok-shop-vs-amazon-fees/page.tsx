import type { Metadata } from "next";
import Link from "next/link";
import { amazonChecked, amazonCouponExample, amazonCouponFees, amazonDimensionalWeightOz, amazonClosingFeeCategories, amazonFba, amazonMediaClosingFee, amazonPlans, amazonReferralCategories, amazonRefundAdmin, amazonSources, calcAmazonCouponFee, calcAmazonReferralFee, compareFeeStacks, tiktokSources, vsAmazonExample, type FeeSource } from "../../lib/amazon";
import { highValuePromo as promo, highValueThresholds } from "../../lib/feeChanges";
import { fbtFeePerUnit, fbtRateCard } from "../../lib/fbt";
import { formatMoney, tiktokShopRefund as refund, tiktokShopUsReferral as referral } from "../../lib/fees";

const percent = (rate: number) => `${Number((rate * 100).toFixed(2))}%`;
const money = (amount: number) => formatMoney(amount);
const whole = (amount: number) => money(amount).replace(".00", "");

const tiktokRate = refund.standardReferralRate;
const { preOwned, reducedJewelry } = referral;
const thresholdList = highValueThresholds.map(whole).join(", ").replace(/, ([^,]*)$/, " or $1");
const { price, weightOz, packagedIn, amazonCategory, fbaTier } = vsAmazonExample;
const packaged = `${packagedIn.join(" × ")} inches`;
const { tiktok, amazon, difference } = compareFeeStacks();
const exampleTier = amazonFba.tiers.find(tier => tier.sizeTier === fbaTier.sizeTier && tier.weight === fbaTier.weight)!;
const surcharge = percent(amazonFba.surchargeRate);
const peakDates = amazonFba.periods.find(period => period.key === amazonFba.examplePeriod)!.label.replace(" (holiday peak)", "");
const { smallStandard, largeStandard } = amazonFba;
const volumeIn = packagedIn.reduce<number>((volume, side) => volume * side, 1);
const dimensionalOz = amazonDimensionalWeightOz(packagedIn).toFixed(1);
const dimensionalLb = (amazonDimensionalWeightOz(packagedIn) / 16).toFixed(2);
const sides = (limits: readonly number[]) => limits.join(" × ");
const share = percent(refund.adminShareOfReferral);
const cap = whole(refund.capPerSku);
const amazonShare = percent(amazonRefundAdmin.adminShareOfReferral);
const amazonCap = whole(amazonRefundAdmin.cap);
const [exemptA, exemptB] = refund.exemptions;
const couponExampleSales = amazonCouponExample.effectivePrice * amazonCouponExample.redeemedUnits;
const couponExampleFee = calcAmazonCouponFee(couponExampleSales);
const couponExampleReferral = Math.round(amazonCouponExample.effectivePrice * amazonCouponExample.categoryRate * 100) / 100;

export const metadata: Metadata = {
  title: "TikTok Shop vs Amazon Fees (2026) | FeeFact",
  description: `TikTok Shop's US referral fee is ${percent(tiktokRate)} for most categories; Amazon's depends on the category and is 15% in many popular ones, plus FBA fees. A side-by-side fee stack, a worked example and FAQ, from official rates.`,
  alternates: { canonical: "https://feefact.com/tiktok-shop-vs-amazon-fees/" },
};

const faqs = [
  { question: "Is TikTok Shop cheaper than Amazon for sellers?", answer: `On TikTok Shop vs Amazon fees as listed on this page, TikTok Shop's referral fee is lower: its US table lists ${percent(tiktokRate)} for most categories, while Amazon's table lists 15% for categories such as ${amazonCategory} and Toys and Games, and 8% for Consumer Electronics. That is not a verdict for every seller or category. Amazon's rate is lower in some price bands (Clothing and Accessories is 5% at $15.00 or less), and the total you pay also depends on fulfillment, advertising and any creator commission you choose to offer, so compare the full stack for your own product.` },
  { question: "Does Amazon charge a monthly fee to sell?", answer: `Amazon has two selling plans. The Professional plan is ${money(amazonPlans.professionalPerMonth)} per month when you have active listings, with no per-item fee. The Individual plan has no monthly subscription and charges ${money(amazonPlans.individualPerItem)} for each item sold. Referral fees apply on both plans.` },
  { question: "Do TikTok Shop and Amazon keep a fee when an order is refunded?", answer: `In most cases, with exceptions on each side. TikTok Shop keeps a refund administration fee of ${share} of the referral fee, capped at ${cap} per SKU, except on two kinds of refund: ${exemptA}, and ${exemptB}. On Amazon, when 100% of the product charges are refunded on a product that is not a book, music, video or DVD item, the fee is the lesser of ${amazonCap} or ${amazonShare} of the referral fee. For book, music, video and DVD items a full refund has a ${money(amazonRefundAdmin.fullRefundMediaFee)} refund administration fee, and a partial refund follows a separate rule. On this page's ${money(price)} example the fee is ${money(tiktok.refundAdmin)} on TikTok Shop and ${money(amazon.refundAdmin)} on Amazon.` },
  { question: "Is the referral fee charged on shipping the buyer pays?", answer: "Yes, on both platforms. TikTok Shop's referral fee base is customer payment plus platform discount minus tax, and it includes the shipping fee paid by the customer. Amazon's referral fee is calculated on the total sales price, which includes the item price and any delivery or gift-wrapping charges, excluding tax." },
  { question: "Are FBA fees higher during the holidays?", answer: `Yes. Amazon's holiday peak fulfillment fees apply from October 15, 2026 to January 14, 2027, and the fee is charged when the shipment leaves the fulfillment center. For a ${fbaTier.sizeTier.toLowerCase()} item of ${fbaTier.weight} priced ${amazonFba.priceBand}, the fee is ${money(exampleTier.peak2026)} during the peak, against ${money(exampleTier.nonPeak2026)} before it and ${money(exampleTier.nonPeak2027)} from January 15, 2027. Since ${amazonFba.surchargeSince}, a ${surcharge} fuel and logistics-related surcharge is added. It is calculated on the FBA fulfillment fee, not on the sale price, so it applies to the peak and 2027 rates, and to the 2026 non-peak rate only from that date.` },
  { question: "Does TikTok Shop's FBT fee depend on how many units are in the order?", answer: `Yes. You look up the Fulfilled by TikTok fee by billable weight and by the number of units in the order: 1, 2, 3, or 4 or more. The per-unit fee can fall or stay the same as the order gets larger. At ${fbaTier.weight} it is ${money(tiktok.fulfillment)} for 1 unit and ${money(fbtFeePerUnit(weightOz / 16, 4)!)} for 4 or more. At 4+ to 5 lb it is ${money(fbtFeePerUnit(5, 3)!)} for both 3 units and 4 or more, and for items over 15 lb the card lists the same fee for every order size. The worked example on this page uses the 1 unit rate.` },
  { question: "Which platform should I sell on?", answer: "TikTok Shop vs Amazon fees cannot answer that alone. They show what each platform takes from a sale; they do not show how many sales you will make or what you will spend on ads or creators to get them. Run your own price, weight and category through both stacks, then add your product, advertising and commission costs." },
  {
    question: "On Amazon US, is a straight price cut cheaper in fees than running a coupon?",
    answer: "On coupon fees alone, yes: per Amazon Global Selling's announcement effective November 5, 2025, US coupons charge a $5 fixed upfront fee per coupon plus 2.5% of redeemed coupon sales (up to a $2,000 cap). On referral fees, an October 12, 2026 Amazon Seller Forums reply (_Amazon account) states referral fees are calculated on the post-coupon price—meaning the same dollar discount carries the same referral fee either way, though sellers should confirm the current fee table inside Seller Central.",
  },
];
const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) };

function Source({ source }: { source: FeeSource }) {
  return <a className="text-indigo-700 underline" href={source.url} rel="noopener noreferrer" target="_blank">{source.title}</a>;
}

const card = "mt-10 rounded-2xl border bg-white p-6 sm:p-8";
const th = "py-3 pr-4 font-medium";
const td = "py-3 pr-4";
const body = "mt-4 leading-relaxed text-slate-600";
const note = "mt-3 text-sm text-slate-500";
const link = "text-indigo-700 underline";

const stack: { layer: string; tiktok: string; amazon: string }[] = [
  { layer: "Selling plan", tiktok: "No subscription fee is listed on the TikTok Shop fee pages cited here", amazon: `Professional: ${money(amazonPlans.professionalPerMonth)} per month. Individual: ${money(amazonPlans.individualPerItem)} per item sold` },
  { layer: "Referral fee", tiktok: `${percent(tiktokRate)} for most categories; ${percent(preOwned.rate)} for five jewelry sub-categories and pre-owned`, amazon: `Set by category: 15% in ${amazonCategory} and many others, 8% in Consumer Electronics. Minimum ${money(0.3)} per item in the five categories compared below` },
  { layer: "What the referral fee is charged on", tiktok: "Customer payment + platform discount − tax, including buyer-paid shipping", amazon: "Total sales price: item price plus delivery and gift-wrap charges, excluding tax" },
  { layer: "Closing fee", tiktok: "None listed", amazon: `${money(amazonMediaClosingFee)} per item in: ${amazonClosingFeeCategories.join(", ")}` },
  { layer: "Platform fulfillment", tiktok: "Fulfilled by TikTok (FBT): per-unit fee by billable weight and units in the order", amazon: `Fulfillment by Amazon (FBA): per-unit fee by size tier, shipping weight and price band, plus a ${surcharge} surcharge` },
  { layer: "Refund administration fee", tiktok: `${share} of the referral fee, capped at ${cap} per SKU; two kinds of refund are exempt`, amazon: `Full refund of a product that is not a book, music, video or DVD item: lesser of ${amazonCap} or ${amazonShare} of the referral fee. Full refund of those media items: ${money(amazonRefundAdmin.fullRefundMediaFee)}` },
  { layer: "Creator or affiliate commission", tiktok: "Optional; the seller sets the rate", amazon: "Not part of Amazon's selling fee schedule" },
];

function ScrollHint() {
  return <p data-scroll-hint className="mt-4 text-xs text-slate-500 sm:hidden">Scroll horizontally to see all columns →</p>;
}

export default function VsAmazonFeesPage() {
  return <main className="mx-auto max-w-5xl px-6 py-12 sm:py-16">
    <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700"><Link className="underline" href="/tiktok-shop-fees/">TikTok Shop fees</Link>, made clear</p>
    <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">TikTok Shop vs Amazon Fees (2026)</h1>
    <p className="mt-5 max-w-2xl text-lg text-slate-600">TikTok Shop vs Amazon fees on the same product: how much of the sale price does each platform keep?</p>
    <p className="mt-3 text-sm text-slate-500">Rates last verified: {amazonChecked} · US marketplaces</p>
    <p className="mt-8 max-w-3xl rounded-2xl border border-indigo-200 bg-indigo-50 p-6 leading-relaxed"><strong>The short answer:</strong> TikTok Shop charges a {percent(tiktokRate)} referral fee on its official US table for most categories, while Amazon&apos;s referral fee depends on the category and is 15% in many popular ones. On a {money(price)} {amazonCategory} item weighing {weightOz} oz and fulfilled by each platform, the referral and fulfillment fees come to {money(tiktok.total)} on TikTok Shop and about {money(amazon.total)} on Amazon. The Amazon figure uses the FBA holiday peak rate for shipments from {peakDates}.</p>

    <section className={card} aria-labelledby="stack-heading">
      <h2 id="stack-heading" className="text-2xl font-bold">TikTok Shop vs Amazon fees: the fee stack, side by side</h2>
      <p className={body}>Each platform takes several fees from one order. This TikTok Shop vs Amazon fees table lines up the layers that have a published rate or rule on both sides.</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm">
        <thead><tr className="border-b text-slate-500"><th scope="col" className={th}>Fee layer</th><th scope="col" className={th}>TikTok Shop US</th><th scope="col" className={th}>Amazon US</th></tr></thead>
        <tbody>{stack.map(row => <tr key={row.layer} className="border-b align-top last:border-0"><th scope="row" className={th}>{row.layer}</th><td className={td}>{row.tiktok}</td><td className={td}>{row.amazon}</td></tr>)}</tbody>
      </table></div>
      <p className={note}>Sources: <Source source={tiktokSources.referral} />, <Source source={tiktokSources.refund} />, <Source source={tiktokSources.fbt} />, <Source source={amazonSources.pricing} />, <Source source={amazonSources.feeSchedule} />, <Source source={amazonSources.refundAdmin} />, <Source source={amazonSources.fbaFees} />.</p>
    </section>

    <section className={card} aria-labelledby="referral-heading">
      <h2 id="referral-heading" className="text-2xl font-bold">Referral fees: one TikTok Shop rate against Amazon&apos;s category table</h2>
      <p className={body}>The referral fee is the percentage of the sale each platform keeps for the order itself. TikTok Shop&apos;s US table lists <strong className="text-slate-900">{percent(tiktokRate)} for most categories</strong>. Five jewelry sub-categories ({reducedJewelry.join(", ")}) and pre-owned categories are {percent(preOwned.rate)}. From {promo.from} to {promo.through}, in the high-value categories TikTok lists, the part of a sale above the category threshold ({thresholdList}) is charged {percent(promo.rate)}; up to the threshold the category rate still applies.</p>
      <p className={body}>Amazon sets the rate by category, and some categories change rate with the price. Here is what both platforms charge on the same {money(price)} sale in five Amazon categories:</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">TikTok Shop vs Amazon fees: referral fee on a {money(price)} sale, by Amazon category</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className={th}>Amazon category</th><th scope="col" className={th}>Amazon rate</th><th scope="col" className={th}>Amazon fee on {money(price)}</th><th scope="col" className={th}>TikTok Shop fee at {percent(tiktokRate)}</th></tr></thead>
        <tbody>{amazonReferralCategories.map(entry => <tr key={entry.category} className="border-b align-top last:border-0"><th scope="row" className={th}>{entry.category}</th><td className={td}>{entry.rule}</td><td className={td}>{money(calcAmazonReferralFee(price, entry))}</td><td className={td}>{money(tiktok.referral)}</td></tr>)}</tbody>
      </table></div>
      <p className={body}>These are five rows of Amazon&apos;s table, not all of it; look up your own category before you price. Amazon also applies a minimum referral fee of {money(0.3)} per item in these categories. TikTok Shop and Amazon do not use the same category names, so match your product to each table separately.</p>
      <p className={body}>Both platforms charge the referral fee on more than the item price. TikTok Shop&apos;s base is customer payment plus platform discount minus tax, and it includes shipping the customer pays. Amazon&apos;s base is the total sales price, which includes delivery and gift-wrap charges and excludes tax.</p>
      <p className={note}>Sources: <Source source={tiktokSources.referral} />; <Source source={amazonSources.pricing} />; <Source source={amazonSources.feeSchedule} />.</p>
    </section>

    <section className={card} aria-labelledby="example-heading">
      <h2 id="example-heading" className="text-2xl font-bold">Worked example: TikTok Shop vs Amazon fees on one {money(price)} item</h2>
      <p className={body}>The item is an illustration: a {amazonCategory} product sold for {money(price)}, not apparel, weighing {weightOz} oz and measuring {packaged} when packaged, one unit per order, no shipping charged to the buyer and no discount, stored and shipped by the platform (FBT on TikTok Shop, FBA on Amazon). Every rate applied to it is an official one.</p>
      <p className={body}>The size decides which fulfillment row applies. FBT bills this package on its actual weight, {weightOz} oz, because it is under {fbtRateCard.actualWeightOnly.maxLb} lb and {fbtRateCard.actualWeightOnly.maxCubicInches} cubic inches. On Amazon the 1 inch side is over the {smallStandard.maxSidesIn[2]} inch limit for small standard-size, so the item is large standard-size. Amazon bills large standard-size items on the greater of unit weight and dimensional weight; dimensional weight is length × width × height in inches divided by {amazonFba.dimensionalWeightDivisor}, in pounds. For this package that is {volumeIn} cubic inches ÷ {amazonFba.dimensionalWeightDivisor} = {dimensionalLb} lb, about {dimensionalOz} oz, which is below the {weightOz} oz unit weight, so Amazon bills on the unit weight. Both fees therefore come from the {fbaTier.weight} row. Source for the formula: <Source source={amazonSources.shippingWeight} /> (checked {amazonFba.dimensionalWeightChecked}).</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">TikTok Shop vs Amazon fees: referral and fulfillment fees on a {money(price)}, {weightOz} oz item, US marketplaces</caption>
        <thead><tr className="border-b text-slate-500"><td className={th} /><th scope="col" className={`${th} text-right`}>TikTok Shop (FBT)</th><th scope="col" className={`${th} text-right`}>Amazon (FBA)</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className={th}>Sale price</th><td className={`${td} text-right`}>{money(price)}</td><td className={`${td} text-right`}>{money(price)}</td></tr>
          <tr className="border-b"><th scope="row" className={th}>− Referral fee ({percent(tiktokRate)} / {percent(amazon.referralRate)})</th><td className={`${td} text-right`}>{money(tiktok.referral)}</td><td className={`${td} text-right`}>{money(amazon.referral)}</td></tr>
          <tr className="border-b"><th scope="row" className={th}>− Fulfillment fee, per unit</th><td className={`${td} text-right`}>{money(tiktok.fulfillment)}</td><td className={`${td} text-right`}>{money(amazon.fulfillment)}</td></tr>
          <tr className="border-b"><th scope="row" className={th}>− Fuel and logistics surcharge ({surcharge} of the FBA fee)</th><td className={`${td} text-right`}>—</td><td className={`${td} text-right`}>about {money(amazon.surcharge)}</td></tr>
          <tr className="border-b font-semibold"><th scope="row" className={th}>Left after these fees</th><td className={`${td} text-right`}>{money(tiktok.kept)}</td><td className={`${td} text-right`}>about {money(amazon.kept)}</td></tr>
          <tr><th scope="row" className={th}>Refund administration fee if the order is refunded in full (no TikTok Shop exemption applies)</th><td className={`${td} text-right`}>{money(tiktok.refundAdmin)}</td><td className={`${td} text-right`}>{money(amazon.refundAdmin)}</td></tr>
        </tbody>
      </table></div>
      <p className={body}>On this item TikTok Shop leaves about <strong className="text-slate-900">{money(difference)} more per unit</strong> after referral and fulfillment fees. Almost all of the gap is the referral fee: {money(tiktok.referral)} against {money(amazon.referral)}. The two fulfillment fees are close.</p>
      <p className={body}>What the table leaves out matters as much as what it shows:</p>
      <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-slate-600">
        <li><strong className="text-slate-900">Your own costs.</strong> Product cost, inbound freight, advertising, and any creator commission you set on TikTok Shop are not in the table.</li>
        <li><strong className="text-slate-900">Amazon&apos;s selling plan.</strong> The Professional plan&apos;s {money(amazonPlans.professionalPerMonth)} per month is not spread over the unit; on the Individual plan, subtract {money(amazonPlans.individualPerItem)} per item instead.</li>
        <li><strong className="text-slate-900">Other FBA charges.</strong> Amazon lists storage, returns processing, aged-inventory and inbound-placement fees separately. They depend on your inventory, so they are not in a per-unit example.</li>
        <li><strong className="text-slate-900">The date.</strong> The Amazon figures, about {money(amazon.total)} in fees and about {money(amazon.kept)} left, are a holiday peak example: they apply to units shipped from {peakDates}. The next section shows the rate before and after.</li>
        <li><strong className="text-slate-900">Surcharge rounding.</strong> Amazon publishes the {surcharge} rate but not how it rounds the surcharge per unit, so the Amazon totals are marked &quot;about&quot;.</li>
      </ul>
      <p className={note}>Sources: <Source source={tiktokSources.referral} /> ({percent(tiktokRate)}); <Source source={tiktokSources.fbt} /> ({fbaTier.weight}, 1 unit order, card effective November 1, 2026); <Source source={amazonSources.pricing} /> ({amazonCategory}, {percent(amazon.referralRate)}); <Source source={amazonSources.fbaFees} /> ({fbaTier.sizeTier.toLowerCase()}, {fbaTier.weight}, {amazonFba.priceBand}); <Source source={tiktokSources.refund} />; <Source source={amazonSources.refundAdmin} />.</p>
    </section>

    <section className={card} aria-labelledby="fulfillment-heading">
      <h2 id="fulfillment-heading" className="text-2xl font-bold">TikTok Shop vs Amazon fees for fulfillment: FBT against FBA</h2>
      <p className={body}>Both programs charge a fee per unit shipped, but they measure the unit differently.</p>
      <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-slate-600">
        <li><strong className="text-slate-900">FBT</strong> prices by billable weight and by how many units are in the order. TikTok Shop&apos;s card lists a per-unit fee for orders of 1, 2, 3 and 4 or more units. Items up to {fbtRateCard.maxItemLb} lb are eligible.</li>
        <li><strong className="text-slate-900">FBA</strong> prices by size tier, shipping weight and the item&apos;s price band (under $10, {amazonFba.priceBand}, over $50), with separate cards for apparel and dangerous goods. Since {amazonFba.surchargeSince}, a {surcharge} fuel and logistics-related surcharge is added. It is calculated on the FBA fulfillment fee, not on the sale price.</li>
      </ul>
      <p className={body}>Size tier changes the FBA fee at the same weight. A small standard-size item weighs up to {smallStandard.maxWeightOz} oz and measures at most {sides(smallStandard.maxSidesIn)} inches. A thicker item of the same weight is large standard-size as long as it stays within that tier&apos;s limits of {largeStandard.maxWeightLb} lb and {sides(largeStandard.maxSidesIn)} inches. The FBA rates below are for non-apparel items priced {amazonFba.priceBand}, before the surcharge:</p>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">FBA fulfillment fee per unit, non-apparel, item price {amazonFba.priceBand}, by period</caption>
        <thead><tr className="border-b text-slate-500"><th scope="col" className={th}>Size tier and shipping weight</th>{amazonFba.periods.map(period => <th key={period.key} scope="col" className={th}>{period.label}</th>)}</tr></thead>
        <tbody>{amazonFba.tiers.map(tier => <tr key={`${tier.sizeTier} ${tier.weight}`} className="border-b align-top last:border-0"><th scope="row" className={th}>{tier.sizeTier}, {tier.weight}</th>{amazonFba.periods.map(period => <td key={period.key} className={td}>{money(tier[period.key])}</td>)}</tr>)}</tbody>
      </table></div>
      <p className={body}>This TikTok Shop vs Amazon fees example uses one weight row. For FBT rates at every weight, and a comparison with shipping orders yourself, see <Link className={link} href="/tiktok-shop-shipping-fees">TikTok Shop shipping fees</Link>.</p>
      <p className={note}>Sources: <Source source={tiktokSources.fbt} />; <Source source={amazonSources.fbaFees} />; <Source source={amazonSources.sizeTiers} /> (size-tier limits effective through January 14, 2027).</p>
    </section>

    <section className={card} aria-labelledby="refund-heading">
      <h2 id="refund-heading" className="text-2xl font-bold">TikTok Shop vs Amazon fees on refunds: a similar rule on a different referral fee</h2>
      <p className={body}>When an order is refunded, the platform usually keeps part of the referral fee. TikTok Shop keeps a refund administration fee of {share} of the referral fee, capped at {cap} per SKU. Amazon&apos;s rate card depends on the product and on how much is refunded: when 100% of the product charges are refunded on a product that is not a book, music, video or DVD item, the fee is the lesser of {amazonCap} or {amazonShare} of the referral fee. For book, music, video and DVD items a full refund has a {money(amazonRefundAdmin.fullRefundMediaFee)} fee, and a partial refund follows a separate rule on Amazon&apos;s page.</p>
      <p className={body}>For a full refund of a non-media product the two rules are nearly the same, so the difference comes from the referral fee underneath. On the {money(price)} example the fee is {money(tiktok.refundAdmin)} on TikTok Shop and {money(amazon.refundAdmin)} on Amazon.</p>
      <p className={body}>TikTok Shop lists two refunds with no administration fee: {exemptA}, and {exemptB}. For the cap, monthly cost and who pays for return shipping, see <Link className={link} href="/tiktok-shop-refund-fee">TikTok Shop refund fee</Link>.</p>
      <p className={note}>Sources: <Source source={tiktokSources.refund} />, section &quot;Refunds and Returns&quot;; <Source source={amazonSources.refundAdmin} />.</p>
    </section>

    <section className={card} aria-labelledby="not-compared-heading">
      <h2 id="not-compared-heading" className="text-2xl font-bold">What this TikTok Shop vs Amazon fees page does not compare</h2>
      <p className={body}>Some costs have no official rate to put in a table, so this page does not give a number for them:</p>
      <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-slate-600">
        <li><strong className="text-slate-900">Creator commission.</strong> On TikTok Shop the seller sets the affiliate commission rate; there is no platform rate. It stacks on the referral fee on creator-driven orders. See <Link className={link} href="/tiktok-shop-affiliate-commission">TikTok Shop affiliate commission</Link>.</li>
        <li><strong className="text-slate-900">Advertising.</strong> Ad spend on either platform is your own choice and is not a platform fee rate.</li>
        <li><strong className="text-slate-900">Sales volume.</strong> A lower fee does not help if the product does not sell there. Fee tables say nothing about demand.</li>
      </ul>
      <p className={body}>FeeFact has no batch tool for TikTok Shop vs Amazon fees. To estimate TikTok Shop profit for a catalog rather than one item, use the <Link className={link} href="/tools/batch-sku-profit">batch SKU profit calculator</Link>, or start with the <Link className={link} href="/">TikTok Shop profit calculator</Link> using your real commission and ad numbers. Both tools cover TikTok Shop only; work out Amazon fees separately from the tables above.</p>
    </section>


    <section id="amazon-price-cut-vs-coupon" className="mt-10 rounded-2xl border bg-white p-6 sm:p-8" aria-labelledby="amazon-coupon-heading">
      <div className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 border border-indigo-200">Official Coupon Fee + Illustrative Example</div>
      <h2 id="amazon-coupon-heading" className="mt-3 text-2xl font-bold">Amazon price cut vs. coupon: how the fees compare</h2>
      <p className="mt-4 leading-relaxed text-slate-700"><strong>Official Amazon US coupon fee (effective {amazonCouponFees.effectiveDate}):</strong> Per <a className="font-semibold text-indigo-700 underline" href={amazonCouponFees.announcementUrl} rel="noopener noreferrer" target="_blank">Amazon Global Selling&apos;s Coupon Fee Adjustment announcement</a>, US coupons created on or after {amazonCouponFees.effectiveDate} incur a <strong>{money(amazonCouponFees.upfrontPerCoupon)} fixed upfront fee per coupon</strong> plus <strong>{percent(amazonCouponFees.redemptionSalesRate)} of redeemed coupon sales</strong>, capped at <strong>{money(amazonCouponFees.maxVariablePerCoupon)}</strong>. The upfront fee applies even with zero redemptions; canceling before launch carries no fee, while canceling mid-run charges the full fee. These fees are separate from your buyer discount budget (see also <a className="font-semibold text-indigo-700 underline" href={amazonCouponFees.promotionsGuideUrl} rel="noopener noreferrer" target="_blank">Amazon Seller Promotions Guide</a>; always confirm active fees inside Seller Central).</p>
      <p className="mt-4 leading-relaxed text-slate-700"><strong>Referral fee base (evidence note):</strong> Amazon&apos;s public <a className="font-semibold text-indigo-700 underline" href={amazonSources.pricing.url} rel="noopener noreferrer" target="_blank">Pricing page</a> states referral fees apply to total sales price, while Seller Central&apos;s detailed promotion fee table sits behind a login wall. In an <a className="font-semibold text-indigo-700 underline" href={amazonCouponFees.forumReplyUrl} rel="noopener noreferrer" target="_blank">Amazon Seller Forums reply ({amazonCouponFees.forumReplyDate}, username Jameson_Amazon)</a>, the reply states: <em>&ldquo;The referral fee is calculated on the total sales price after the coupon is applied.&rdquo;</em> Treat this as an official forum reply rather than a publicly readable fee-table excerpt, and confirm in Seller Central.</p>
      <p className="mt-4 leading-relaxed text-slate-700"><strong>Illustrative Example (Example Scenario):</strong> Reducing a {money(amazonCouponExample.listPrice)} item by {money(amazonCouponExample.discount)} so the buyer pays {money(amazonCouponExample.effectivePrice)} across {amazonCouponExample.redeemedUnits} units in a {percent(amazonCouponExample.categoryRate)} category:</p>
      <ScrollHint />
      <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm">
        <caption className="sr-only">Illustrative comparison of an Amazon straight price cut versus a coupon</caption>
        <thead><tr className="border-b text-slate-500"><td /><th scope="col" className="py-2 pl-4 text-right">Straight price cut ({money(amazonCouponExample.effectivePrice)})</th><th scope="col" className="py-2 pl-4 text-right">{money(amazonCouponExample.discount)} Coupon ({amazonCouponExample.redeemedUnits} redemptions)</th></tr></thead>
        <tbody>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Buyer pays per unit</th><td className="py-2 pl-4 text-right tabular-nums">{money(amazonCouponExample.effectivePrice)}</td><td className="py-2 pl-4 text-right tabular-nums">{money(amazonCouponExample.effectivePrice)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Referral fee per unit ({percent(amazonCouponExample.categoryRate)}, per forum reply)</th><td className="py-2 pl-4 text-right tabular-nums">{money(couponExampleReferral)}</td><td className="py-2 pl-4 text-right tabular-nums">{money(couponExampleReferral)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Coupon upfront fee (official US rule)</th><td className="py-2 pl-4 text-right tabular-nums">$0.00</td><td className="py-2 pl-4 text-right tabular-nums">{money(couponExampleFee.upfront)}</td></tr>
          <tr className="border-b"><th scope="row" className="py-2 font-normal">Coupon variable fee (2.5% &times; {money(couponExampleSales)} example sales)</th><td className="py-2 pl-4 text-right tabular-nums">$0.00</td><td className="py-2 pl-4 text-right tabular-nums">{money(couponExampleFee.variable)}</td></tr>
          <tr className="font-semibold"><th scope="row" className="py-2 font-semibold">Extra coupon fee over {amazonCouponExample.redeemedUnits} units</th><td className="py-2 pl-4 text-right tabular-nums">$0.00</td><td className="py-2 pl-4 text-right tabular-nums">{money(couponExampleFee.total)}</td></tr>
        </tbody>
      </table></div>
      <p className="mt-4 text-sm text-slate-600">Takeaway: under the forum reply&apos;s post-coupon referral-fee rule, a coupon only pays off if its green badge and search visibility generate enough extra conversion to cover the {money(amazonCouponFees.upfrontPerCoupon)} + {percent(amazonCouponFees.redemptionSalesRate)} coupon fee. For TikTok Shop&apos;s platform-managed promotion fees, see <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-smart-promotion-fee">TikTok Shop Smart Promotion fees</Link>.</p>
    </section>

    <section className="mt-14 max-w-3xl" aria-labelledby="faq-heading"><h2 id="faq-heading" className="text-2xl font-bold">TikTok Shop vs Amazon fees: frequently asked questions</h2>{faqs.map(faq => <div key={faq.question} className="mt-6"><h3 className="font-semibold">{faq.question}</h3><p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p></div>)}</section>

    <p className="mt-12 text-sm text-slate-500">Every rate in this TikTok Shop vs Amazon fees comparison was checked against the linked TikTok Shop and Amazon pages on {amazonChecked}. Both platforms change fees; confirm on the linked pages before you price.</p>
    <p className="mt-3 text-sm text-slate-500">FeeFact is an independent tool, not affiliated with TikTok, ByteDance or Amazon. Related: <Link className={link} href="/tiktok-shop-fees/">TikTok Shop fees</Link> · <Link className={link} href="/tiktok-shop-refund-fee">TikTok Shop refund fee</Link> · <Link className={link} href="/tiktok-shop-shipping-fees">TikTok Shop shipping fees</Link> · <Link className={link} href="/tiktok-shop-affiliate-commission">TikTok Shop affiliate commission</Link></p>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
  </main>;
}

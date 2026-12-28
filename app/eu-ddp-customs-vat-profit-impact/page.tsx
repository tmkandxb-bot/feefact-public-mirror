import type { Metadata } from "next";
import Link from "next/link";
import {
  calcEuDdpOrder,
  compareMultiLineImpact,
  euCustomsOfficial,
  euDdpExample,
  euOfficialSources,
  formatEur,
  solveAllInPriceForTargetProfit,
} from "../../lib/euDdp";

const title = "EU DDP Customs Duty, VAT & Cross-Border Profit";
const heading = "How EU DDP Customs Duty and VAT Hit Seller Profit";

const description =
  "How the EU's €3/item customs duty (July 1, 2026), €2/item Union Handling Fee (November 1, 2026), VAT, and postal DDP rules erode cross-border seller margins when duties are uncollected at checkout.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://feefact.com/eu-ddp-customs-vat-profit-impact/" },
  openGraph: {
    title,
    description,
    url: "https://feefact.com/eu-ddp-customs-vat-profit-impact/",
    type: "article",
    siteName: "FeeFact",
  },
  twitter: { title },
};

const card = "mt-8 rounded-2xl border bg-white p-6 sm:p-8";
const body = "mt-4 leading-relaxed text-slate-700";
const num = "py-2 pl-4 text-right tabular-nums";
const badge =
  "inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200";
const policyBadge =
  "inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-800 ring-1 ring-indigo-200";

function ScrollHint() {
  return (
    <p data-scroll-hint="true" className="mt-4 text-xs text-slate-500 sm:hidden">
      Scroll horizontally to see all columns →
    </p>
  );
}

export default function EuDdpCustomsProfitPage() {
  const {
    itemPriceEur,
    cogsEur,
    actualShippingCostEur,
    buyerShippingChargeEur,
    vatRate,
    vatDestinationLabel,
    paymentFeeRate,
    carrierDdpFeeEur,
    multiLineOrderPriceEur,
    multiLineCogsEur,
  } = euDdpExample;

  const uncollected = calcEuDdpOrder({
    itemPriceEur,
    shippingChargeToBuyerEur: 0,
    actualShippingCostEur,
    cogsEur,
    declarationLines: 1,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
    mode: "uncollected",
  });

  const collected = calcEuDdpOrder({
    itemPriceEur,
    shippingChargeToBuyerEur: buyerShippingChargeEur,
    actualShippingCostEur,
    cogsEur,
    declarationLines: 1,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
    mode: "collected",
  });

  const allInPrice = solveAllInPriceForTargetProfit({
    targetNetProfitEur: collected.netProfitEur,
    actualShippingCostEur,
    cogsEur,
    declarationLines: 1,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
  });

  const allIn = calcEuDdpOrder({
    itemPriceEur: allInPrice,
    shippingChargeToBuyerEur: 0,
    actualShippingCostEur,
    cogsEur,
    declarationLines: 1,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
    mode: "uncollected",
  });

  const multiLineRows = compareMultiLineImpact({
    itemPriceEur: multiLineOrderPriceEur,
    shippingChargeToBuyerEur: 0,
    actualShippingCostEur,
    cogsEur: multiLineCogsEur,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
  });

  const faqs = [
    {
      question: "What EU fixed customs charges apply to low-value B2C parcels in late 2026?",
      answer:
        "Two EU-level fixed charges are in force: a temporary €3 per item customs duty on B2C distance-sales consignments with intrinsic value up to €150 (effective July 1, 2026 through July 1, 2028 under Council Regulation (EU) 2026/382) and a permanent, non-refundable €2 per item Union Handling Fee on distance-sales imports of all values (effective November 1, 2026 under Commission Delegated Regulation (EU) 2026/2152). Together they total €5 per declaration line item on consignments up to €150, before destination VAT and any carrier DDP or clearance fee.",
    },
    {
      question: "Does the EU legally mandate DDP (Delivered Duty Paid) on all small parcels?",
      answer:
        "No blanket EU-wide DDP mandate is published in EU customs regulations. EU law defines who acts as declarant and customs debtor (IOSS holder first, then Special Arrangements user, then indirect customs representative of the importer, and the consumer only in rare cases). Whether DDP prepayment is mandatory depends on the destination country postal operator and your shipping channel — for example, USPS lists 16 EU and related destinations where DDP is required and DDU is no longer available, while noting that unlisted EU countries may continue to require DDU.",
    },
    {
      question: "Why does uncollected checkout tax and duty hurt multi-SKU EU orders so severely?",
      answer:
        "Because both the €3 temporary customs duty and the €2 Union Handling Fee are charged per declaration line item (distinct tariff classification, description, and origin), not per parcel. A €45 consignment up to €150 with 3 distinct item lines incurs €15 in fixed EU charges alone (€9 duty + €6 UHF), and those charges also enter the VAT taxable base. If you did not collect duties and VAT at checkout, every extra declaration line comes straight out of your gross margin.",
    },
    {
      question: "Is the IOSS €150 threshold still in effect in 2026?",
      answer:
        "Yes. In 2026, IOSS still covers only distance-sales consignments with intrinsic value up to €150. Although the EU Council agreed in November 2026 to remove the €150 IOSS threshold, the European Commission announced that the change will apply from July 1, 2028 and still requires European Parliament re-consultation and formal Council adoption.",
    },
    {
      question: "Are the €3 EU customs duty and €2 Union Handling Fee refundable if a buyer returns the order?",
      answer:
        "Under EU TAXUD guidance (sections 7.5 and 7.6), the €2 Union Handling Fee is non-refundable under nUCC Article 20(6), and for distance-sales goods up to €150 released for free circulation and later returned, the €3 customs duty can no longer be reclaimed by invalidating the customs declaration (general UCC Article 116 rules still apply, and Royal Mail PDDP explicitly states the €3 customs duty fee is not refundable).",
    },
    {
      question: "Which postal services have published official EU DDP changes or suspensions?",
      answer:
        "Verified carrier notices show uneven DDP readiness: USPS suspended commercial parcel services to Germany (such as Commercial ePacket, PMI/PMEI Dropship, and IPA) starting November 14, 2026 while allowing GSS, Click-N-Ship, and retail USPS DDP, and on December 1, 2026 reminded shippers that 16 EU and related destinations require DDP; SingPost transitioned commercial EU parcels to DDP across 16 destinations on November 1, 2026 while keeping prior arrangements for 11 member states; Royal Mail offers PDDP (50p Ireland, £1.00 rest of EU) or DDU depending on what the receiving country accepts.",
    },
  ];

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };

  return (
    <main className="mx-auto max-w-4xl px-6 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-500">
        <Link className="underline" href="/">Home</Link>
        {" · "}
        <Link className="underline" href="/tiktok-shop-shipping-fees/">TikTok Shop outbound shipping fees</Link>
        {" · "}
        <span>EU DDP customs &amp; VAT</span>
      </nav>
      <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-indigo-700">
        Cross-Border EU Customs &amp; Margin Guide
      </p>
      <h1 className="text-4xl font-bold tracking-tight">{heading}</h1>
      <p className="mt-5 text-lg text-slate-600">
        When your checkout does not collect EU customs duties and VAT upfront, shipping under
        prepaid DDP shifts every euro of the new EU fixed fees, import VAT, and carrier handling
        charges directly onto your margin.
      </p>
      <p className="mt-4 text-sm leading-relaxed text-slate-600 intent-split">
        This page is EU customs duty, VAT and DDP profit impact. Destination-market referral rates
        for China-based sellers are on{" "}
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-cross-border-seller-fees/">
          TikTok Shop cross-border seller market rates
        </Link>
        . Outbound shipping who-pays math is on{" "}
        <Link className="font-semibold text-indigo-700 underline" href="/tiktok-shop-shipping-fees/">
          TikTok Shop outbound shipping fees
        </Link>
        .
      </p>
      <p className="mt-3 text-sm text-slate-500">
        Official EU &amp; postal rules verified: {euCustomsOfficial.verifiedOn} · Sources: EUR-Lex,
        European Commission TAXUD, Your Europe, German/Irish/Dutch Customs, USPS, SingPost, Royal
        Mail
      </p>
      <p className="mt-6 font-semibold leading-relaxed">
        The short answer: for B2C distance-sales parcels with intrinsic value up to €150, official
        EU fixed charges are now{" "}
        <span className="text-indigo-700">€5 per declaration line item</span> (€3 temporary customs
        duty since July 1, 2026 + €2 permanent Union Handling Fee since November 1, 2026), stacked on
        top of destination VAT (17%–27% standard rates across EU-27) and carrier DDP fees. Consignments
        above €150 do not pay the €3 flat duty (normal TARIC rates apply) but still pay the €2/item
        Union Handling Fee.
      </p>

      <section className={card} aria-labelledby="timeline-heading">
        <span className={policyBadge}>Official EU Rules · Verified {euCustomsOfficial.verifiedOn}</span>
        <h2 id="timeline-heading" className="mt-3 text-2xl font-bold">
          Official EU customs, handling fee, PID &amp; VAT timeline
        </h2>
        <p className={body}>
          These are enacted EU legal rules — not proposals. Each line below cites primary EU
          legislation or official European Commission guidance verified on{" "}
          {euCustomsOfficial.verifiedOn}.
        </p>
        <ScrollHint />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Official EU cross-border B2C customs and VAT rules</caption>
            <thead>
              <tr className="border-b text-slate-500">
                <th scope="col" className="py-2 pr-4">Effective date</th>
                <th scope="col" className="py-2 pr-4">Rule / Charge</th>
                <th scope="col" className="py-2 pr-4">Scope &amp; official mechanics</th>
                <th scope="col" className="py-2">Primary source</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium whitespace-nowrap">
                  July 1, 2021
                </th>
                <td className="py-3 pr-4 font-medium">Import VAT on all goods &amp; IOSS</td>
                <td className="py-3 pr-4 text-slate-700">
                  No import VAT exemption exists regardless of value. Standard VAT rates across
                  EU-27 range from <strong>17% (Luxembourg) to 27% (Hungary)</strong> (reduced/zero
                  rates vary by product). IOSS currently covers consignments{" "}
                  <strong>≤ €150</strong> only: VAT collected at checkout, filed monthly, exempt
                  from import VAT at border.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.taxudIossThreshold} target="_blank" rel="noreferrer">TAXUD</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.yourEuropeVat} target="_blank" rel="noreferrer">Your Europe</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium whitespace-nowrap">
                  July 1, 2026 –<br />July 1, 2028
                </th>
                <td className="py-3 pr-4 font-medium">
                  €3 / item temporary customs duty (€150 exemption abolished)
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  Applies to B2C distance-sales consignments with intrinsic value{" "}
                  <strong>≤ €150</strong> (intrinsic value excludes separately stated shipping and
                  insurance). Charged <strong>per declaration line item</strong> (same tariff code,
                  description, and origin): e.g., 5 T-shirts = €3 (1 item); 1 T-shirt + 1 watch = €6
                  (2 items). H6/H7 may group same 6-digit HS items; H1 splits by 10-digit TARIC.
                  Cannot be reclaimed via declaration invalidation on returns after release.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.eurLex382} target="_blank" rel="noreferrer">Reg. 2026/382</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.taxudFlatFeeNews} target="_blank" rel="noreferrer">TAXUD FAQ</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium whitespace-nowrap">
                  November 1, 2026
                </th>
                <td className="py-3 pr-4 font-medium">
                  €2 / item Union Handling Fee (UHF)
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  Permanent (non-temporary), <strong>non-refundable</strong> fee of{" "}
                  <strong>€2 per declaration line item</strong> on distance-sales imports of{" "}
                  <strong>all values</strong> (including consignments &gt; €150). Combined with the
                  €3 duty, consignments ≤ €150 pay <strong>€5/line</strong>; consignments &gt; €150
                  pay normal TARIC ad valorem duty + €2/line UHF. Enters the VAT taxable base when
                  charged to the buyer at sale under IOSS.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.eurLex2152} target="_blank" rel="noreferrer">Reg. 2026/2152</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.taxudGuidancePdf} target="_blank" rel="noreferrer">Guidance PDF</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium whitespace-nowrap">
                  November 1, 2026
                </th>
                <td className="py-3 pr-4 font-medium">Mandatory Product Identifiers (PID)</td>
                <td className="py-3 pr-4 text-slate-700">
                  Distance-sales imports must declare Product Identifiers (voluntary from July 1,
                  2026). Royal Mail specifies M-PID and NS-PID are mandatory (S-PID optional; gifts
                  ≤ €45 exempt). USPS warns parcels missing required PIDs may be refused, returned
                  to sender, or penalized.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.taxudFlatFeeNews} target="_blank" rel="noreferrer">TAXUD</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.uspsPidNotice} target="_blank" rel="noreferrer">USPS PDF</a>
                </td>
              </tr>
              <tr className="align-top">
                <th scope="row" className="py-3 pr-4 font-medium whitespace-nowrap">
                  July 1, 2028
                </th>
                <td className="py-3 pr-4 font-medium">
                  Planned IOSS €150 threshold removal &amp; tariff transition
                </td>
                <td className="py-3 pr-4 text-slate-700">
                  EU Council agreed (Nov 2026) to remove the €150 IOSS ceiling from July 1, 2028
                  (pending European Parliament re-consultation and formal adoption). The €3 flat
                  duty transitions to normal TARIC rates unless extended by Commission proposal.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.taxudIossThreshold} target="_blank" rel="noreferrer">TAXUD 2026-11</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Note on private gifts: Private C2C gifts valued at ≤ €45 remain exempt from import duties
          and taxes when qualifying conditions are met (German Customs). Commercial B2C orders do
          not qualify.
        </p>
      </section>

      <section
        id="official-vs-community"
        className="mt-8 rounded-2xl border border-amber-200 bg-amber-50/60 p-6 sm:p-8"
        aria-labelledby="policy-vs-community-heading"
      >
        <span className={badge}>Official Policy vs. Community Report</span>
        <h2 id="policy-vs-community-heading" className="mt-3 text-2xl font-bold text-slate-900">
          What EU law actually requires vs. what is not published officially
        </h2>
        <p className={body}>
          Seller forums frequently summarize late-2026 shipping friction as &quot;the EU now mandates
          DDP on every small parcel.&quot; Here is the exact boundary between verified official
          publications and items that remain <strong>unspecified / not published</strong> by EU
          authorities:
        </p>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-relaxed text-slate-700">
          <li>
            <strong>EU-wide blanket DDP mandate — Not published by EU authorities:</strong>{" "}
            Reviewed EU regulations and TAXUD guidance define the <em>declarant and customs debtor</em>{" "}
            hierarchy (IOSS holder → Special Arrangements user → indirect customs representative of
            the importer → consumer only in rare cases), not a blanket EU-wide DDP mandate. Under{" "}
            <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.iccIncoterms} target="_blank" rel="noreferrer">ICC Incoterms 2020</a>,
            DAP puts import clearance on the buyer while DDP puts it on the seller. In practice,
            whether DDP is mandatory depends on the <strong>destination postal operator and carrier lane</strong>.
          </li>
          <li>
            <strong>Unpaid postal parcels returned by Germany — German official notice not verified:</strong>{" "}
            USPS officially confirmed suspending commercial parcel services to Germany starting
            November 14, 2026 due to strict DDP enforcement, and community sellers report unpaid
            postal parcels being returned. However, no official German Customs or Deutsche Post
            return-policy notice was verifiable as of {euCustomsOfficial.verifiedOn}.
          </li>
          <li>
            <strong>USPS Germany commercial suspension end date — Not published:</strong> USPS&apos;s
            December 1, 2026 notice estimates a drop-ship DDP solution &quot;within 90 days&quot;
            without a confirmed lifting date.
          </li>
          <li>
            <strong>Uniform carrier DDP or DDU clearance fee — Not published:</strong> Fees vary by
            carrier and DDP vendor (e.g., Royal Mail publishes 50p Ireland / £1.00 rest of EU for
            PDDP; USPS charges no USPS DDP fee itself but its DDP provider Zonos includes a fee in
            quotes; Ireland Revenue&apos;s €10 DDU admin fee example is explicitly marked
            illustrative).
          </li>
          <li>
            <strong>Post-July 1, 2028 €3 extension &amp; warehouse UHF discount — Not published:</strong>{" "}
            The Commission &quot;may propose&quot; extending the €3 duty if the EU Customs Data Hub
            is not ready, and the lower UHF amount for EU customs-warehouse distance sales from July
            1, 2028 has not yet been set.
          </li>
        </ul>
      </section>

      <section id="postal-ddp-readiness" className={card} aria-labelledby="postal-heading">
        <span className={policyBadge}>Verified Carrier &amp; Customs Notices</span>
        <h2 id="postal-heading" className="mt-3 text-2xl font-bold">
          Why postal DDP readiness is fragmented across Europe
        </h2>
        <p className={body}>
          Small sellers are caught in the middle because major origin posts have rolled out DDP only
          on select EU lanes while other destination posts still require DDU or have suspended
          commercial non-DDP streams.
        </p>
        <ScrollHint />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <caption className="sr-only">Verified postal operator and customs notices on EU DDP</caption>
            <thead>
              <tr className="border-b text-slate-500">
                <th scope="col" className="py-2 pr-4">Carrier / Authority</th>
                <th scope="col" className="py-2 pr-4">Notice date</th>
                <th scope="col" className="py-2 pr-4">Verified official status</th>
                <th scope="col" className="py-2">Source</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium">USPS (Germany)</th>
                <td className="py-3 pr-4 whitespace-nowrap">Nov 13, 2026</td>
                <td className="py-3 pr-4 text-slate-700">
                  Suspended commercial parcel services to Germany effective{" "}
                  <strong>November 14, 2026</strong> (Commercial ePacket, PMI/PMEI Presort &amp;
                  Dropship, IPA Packets &amp; M-bags) citing German customs&apos; strict DDP
                  enforcement. Only GSS, Click-N-Ship, or retail USPS DDP remains available;
                  solution estimated within 90 days.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.uspsGermanySuspension} target="_blank" rel="noreferrer">USPS PDF</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium">USPS (EU-wide)</th>
                <td className="py-3 pr-4 whitespace-nowrap">Dec 1, 2026 &amp; current</td>
                <td className="py-3 pr-4 text-slate-700">
                  Requires USPS DDP (DDU unavailable) for 16 EU/related destinations (AT, BE, DK,
                  EE, FI, DE, IT, MT, MC, NL, LU, PT, SK, ES, SE, FR &amp; territories). Explicitly
                  notes unlisted EU countries may lack DDP capability and still require DDU. USPS
                  charges no DDP service fee itself, but its DDP provider (Zonos) charges a fee
                  included in the quote.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.uspsDdpMandated} target="_blank" rel="noreferrer">Reminder PDF</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.uspsPrepaid} target="_blank" rel="noreferrer">USPS Guide</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium">SingPost</th>
                <td className="py-3 pr-4 whitespace-nowrap">Oct 28, 2026</td>
                <td className="py-3 pr-4 text-slate-700">
                  Effective <strong>November 1, 2026</strong>, shifted commercial EU parcels to DDP
                  for 16 destinations. The remaining 11 EU member states (BG, HR, CZ, EL, HU, IE,
                  LV, LT, PL, RO, SI) remain on prior arrangements until their postal operators are
                  ready.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.singPostEu} target="_blank" rel="noreferrer">SingPost</a>
                </td>
              </tr>
              <tr className="border-b align-top">
                <th scope="row" className="py-3 pr-4 font-medium">Royal Mail</th>
                <td className="py-3 pr-4 whitespace-nowrap">Nov 2026 &amp; current</td>
                <td className="py-3 pr-4 text-slate-700">
                  Offers PDDP or DDU &quot;provided one or either option is accepted by the
                  receiving country.&quot; Published PDDP handling fee: <strong>50p</strong>{" "}
                  (Ireland), <strong>£1.00</strong> (rest of EU). LU, ES, and EE PDDP capped at ≤
                  €150. Incomplete data may cause DDU delivery or return to the UK if DDU is not
                  available.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.royalMailPddp} target="_blank" rel="noreferrer">PDDP Guide</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.royalMailNovUpdate} target="_blank" rel="noreferrer">Nov Notice</a>
                </td>
              </tr>
              <tr className="align-top">
                <th scope="row" className="py-3 pr-4 font-medium">German &amp; Irish Customs</th>
                <td className="py-3 pr-4 whitespace-nowrap">Jun–Nov 2026</td>
                <td className="py-3 pr-4 text-slate-700">
                  German Customs (Zoll) confirms €3/category (from July 1, 2026) + €2/category UHF
                  (from November 1, 2026, all values), noting carriers typically clear and advance
                  taxes unless the shop handles VAT via IOSS. Ireland Revenue confirms shipping,
                  handling, and insurance enter the VAT base and €3×2 + €2×2 applies on a 2-item ≤
                  €150 parcel.
                </td>
                <td className="py-3 whitespace-nowrap">
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.zollGuide} target="_blank" rel="noreferrer">Zoll</a>{" "}·{" "}
                  <a className="font-semibold text-indigo-700 underline" href={euOfficialSources.revenueIreland} target="_blank" rel="noreferrer">Revenue.ie</a>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="profit-impact-model" className={card} aria-labelledby="model-heading">
        <span className={badge}>Illustrative Example · Official EU Fixed Fees + Destination VAT</span>
        <h2 id="model-heading" className="mt-3 text-2xl font-bold">
          Worked profit impact: uncollected DDP vs. checkout-collected IOSS/DDP
        </h2>
        <p className={body}>
          Suppose a seller ships a single-line <strong>{formatEur(itemPriceEur)}</strong> order (≤
          €150) to <strong>{vatDestinationLabel}</strong> with illustrative assumptions of{" "}
          {formatEur(cogsEur)} COGS, {formatEur(actualShippingCostEur)} actual outbound shipping, a{" "}
          {(paymentFeeRate * 100).toFixed(0)}% payment processing fee, and an illustrative{" "}
          {formatEur(carrierDdpFeeEur)} carrier DDP processing fee. Official EU fixed charges are{" "}
          <strong>€5.00</strong> (€3.00 temporary duty + €2.00 UHF). Replace the 19% VAT rate with
          your actual EU destination rate (17%–27% standard) and your carrier&apos;s real DDP fee.
        </p>
        <ScrollHint />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">
              Illustrative comparison of uncollected DDP, checkout-collected IOSS/DDP, and all-in
              repriced EU orders
            </caption>
            <thead>
              <tr className="border-b text-slate-500">
                <th scope="col" className="py-2 pr-4">Line item (Illustrative Example)</th>
                <th scope="col" className={num}>A. Uncollected DDP<br />(Seller absorbs)</th>
                <th scope="col" className={num}>B. Collected at checkout<br />(IOSS / DDP)</th>
                <th scope="col" className={num}>C. All-in repriced<br />(Target same profit)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">Item price (intrinsic value)</th>
                <td className={num}>{formatEur(uncollected.itemPriceEur)}</td>
                <td className={num}>{formatEur(collected.itemPriceEur)}</td>
                <td className={num}>{formatEur(allIn.itemPriceEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">Total paid by buyer at checkout</th>
                <td className={num}>{formatEur(uncollected.buyerPaidEur)}</td>
                <td className={num}>{formatEur(collected.buyerPaidEur)}</td>
                <td className={num}>{formatEur(allIn.buyerPaidEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">
                  EU fixed charges (€3 duty + €2 UHF, 1 line)
                </th>
                <td className={num}>-{formatEur(uncollected.euFixed.totalFixedEur)}</td>
                <td className={num}>Pass-through ({formatEur(collected.euFixed.totalFixedEur)})</td>
                <td className={num}>-{formatEur(allIn.euFixed.totalFixedEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">
                  Destination VAT (19% Germany example)
                </th>
                <td className={num}>-{formatEur(uncollected.vatEur)}</td>
                <td className={num}>Pass-through ({formatEur(collected.vatEur)})</td>
                <td className={num}>-{formatEur(allIn.vatEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">
                  Carrier DDP fee (illustrative assumption)
                </th>
                <td className={num}>-{formatEur(uncollected.carrierDdpFeeEur)}</td>
                <td className={num}>-{formatEur(collected.carrierDdpFeeEur)}</td>
                <td className={num}>-{formatEur(allIn.carrierDdpFeeEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">
                  Actual outbound shipping &amp; COGS
                </th>
                <td className={num}>-{formatEur(actualShippingCostEur + cogsEur)}</td>
                <td className={num}>-{formatEur(actualShippingCostEur + cogsEur)}</td>
                <td className={num}>-{formatEur(actualShippingCostEur + cogsEur)}</td>
              </tr>
              <tr className="border-b">
                <th scope="row" className="py-2 font-normal">
                  Payment processing fee (3% illustrative)
                </th>
                <td className={num}>-{formatEur(uncollected.paymentFeeEur)}</td>
                <td className={num}>-{formatEur(collected.paymentFeeEur)}</td>
                <td className={num}>-{formatEur(allIn.paymentFeeEur)}</td>
              </tr>
              <tr className="font-semibold">
                <th scope="row" className="py-2">Seller net profit</th>
                <td className={num + " text-rose-700"}>{formatEur(uncollected.netProfitEur)}</td>
                <td className={num + " text-emerald-700"}>{formatEur(collected.netProfitEur)}</td>
                <td className={num + " text-emerald-700"}>{formatEur(allIn.netProfitEur)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Illustrative calculation basis: VAT taxable base = item price + shipping in customs value
          (€8.00) + €5.00 EU fixed charges, reflecting TAXUD Guidance §9.2 and Ireland Revenue&apos;s
          note that shipping, handling, and UHF enter the VAT base. In Scenario A, shipping an
          already-paid €35.00 order DDP out of pocket turns a healthy product into a{" "}
          <strong>{formatEur(uncollected.netProfitEur)} net loss</strong>. In Scenario C, matching
          Scenario B&apos;s {formatEur(collected.netProfitEur)} net profit with an all-in sticker
          price requires raising the EU price from {formatEur(itemPriceEur)} to{" "}
          <strong>{formatEur(allIn.itemPriceEur)}</strong>.
        </p>

        <h3 id="multi-line-shock" className="mt-10 text-xl font-bold">
          Multi-line parcel shock: why 3 SKUs cost €15 in fixed EU charges alone
        </h3>
        <p className={body}>
          Because both the €3 temporary duty and €2 UHF are assessed{" "}
          <strong>per declaration line item</strong> (not per parcel), a{" "}
          {formatEur(multiLineOrderPriceEur)} uncollected-DDP order (illustrative COGS{" "}
          {formatEur(multiLineCogsEur)}, shipping {formatEur(actualShippingCostEur)}, 19% Germany
          VAT example) loses an extra <strong>€5.95</strong> (€5.00 fixed EU fee + €0.95 VAT on that
          fee) for every additional tariff line in the box:
        </p>
        <ScrollHint />
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <caption className="sr-only">
              Illustrative multi-line declaration impact on a EUR 45 uncollected DDP parcel
            </caption>
            <thead>
              <tr className="border-b text-slate-500">
                <th scope="col" className="py-2 pr-4">Declaration lines (≤ €150 parcel)</th>
                <th scope="col" className={num}>€3 duty + €2 UHF</th>
                <th scope="col" className={num}>19% VAT (example)</th>
                <th scope="col" className={num}>Total seller DDP cost</th>
                <th scope="col" className={num}>Seller net profit</th>
              </tr>
            </thead>
            <tbody>
              {multiLineRows.map((row) => (
                <tr key={row.euFixed.declarationLines} className="border-b last:border-0">
                  <th scope="row" className="py-2 font-medium">
                    {row.euFixed.declarationLines}{" "}
                    {row.euFixed.declarationLines === 1 ? "line item" : "line items"}
                  </th>
                  <td className={num}>{formatEur(row.euFixed.totalFixedEur)}</td>
                  <td className={num}>{formatEur(row.vatEur)}</td>
                  <td className={num}>{formatEur(row.sellerOutOfPocketCustomsEur)}</td>
                  <td
                    className={
                      num +
                      " font-semibold " +
                      (row.netProfitEur < 0 ? "text-rose-700" : "text-slate-900")
                    }
                  >
                    {formatEur(row.netProfitEur)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="seller-checklist" className={card} aria-labelledby="checklist-heading">
        <h2 id="checklist-heading" className="text-2xl font-bold">
          5-step operational checklist before shipping to the EU
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Operational workflow guidance for sellers — confirm legal/tax filing obligations with a
          qualified customs broker or EU VAT advisor.
        </p>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-relaxed text-slate-700">
          <li>
            <strong>Audit your EU destinations against your carrier&apos;s DDP list:</strong> Check
            whether each EU country in your checkout requires DDP on your postal service (e.g.,
            USPS&apos;s 16 DDP-mandated destinations and Germany commercial suspension, SingPost&apos;s
            16 DDP destinations, or Royal Mail&apos;s PDDP/DDU matrix). Disable shipping to lanes
            where your checkout cannot collect duties and your carrier blocks DDU.
          </li>
          <li>
            <strong>Collect VAT and duties at checkout instead of absorbing them silently:</strong>{" "}
            For consignments ≤ €150, register or use a marketplace/intermediary IOSS setup for VAT
            and pass through the €5/line EU fixed charges + carrier DDP fee transparently at
            checkout, or bake the full landed cost into EU-specific pricing.
          </li>
          <li>
            <strong>Count declaration lines per order:</strong> Remember that 5 identical T-shirts
            under one tariff code count as 1 item (€5 fixed), whereas 3 distinct tariff lines count
            as 3 items (€15 fixed). Watch H6/H7 vs. H1 declaration splitting on mixed-SKU carts.
          </li>
          <li>
            <strong>Include mandatory Product Identifiers (PID) and clean HS codes:</strong> Since
            November 1, 2026, missing PIDs (such as M-PID and NS-PID) can trigger postal refusal,
            return to sender, or penalties.
          </li>
          <li>
            <strong>Re-price free-shipping thresholds and return buffers:</strong> Both the €2 UHF
            and (after release) the €3 temporary duty are non-refundable on standard B2C returns, so
            uncollected return losses compound quickly on low-AOV SKUs.
          </li>
        </ol>
      </section>

      <section id="official-sources" className={card} aria-labelledby="sources-heading">
        <h2 id="sources-heading" className="text-2xl font-bold">
          Official sources verified on {euCustomsOfficial.verifiedOn}
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-700">
          <li>
            <a className="text-indigo-700 underline" href={euOfficialSources.eurLex382} target="_blank" rel="noreferrer">Council Regulation (EU) 2026/382 (EUR-Lex)</a>{" "}
            — €3/item temporary customs duty on ≤ €150 B2C imports (July 1, 2026 – July 1, 2028).
          </li>
          <li>
            <a className="text-indigo-700 underline" href={euOfficialSources.eurLex2152} target="_blank" rel="noreferrer">Commission Delegated Regulation (EU) 2026/2152 (EUR-Lex)</a>{" "}
            — €2/item permanent Union Handling Fee from November 1, 2026.
          </li>
          <li>
            <a className="text-indigo-700 underline" href={euOfficialSources.taxudGuidancePdf} target="_blank" rel="noreferrer">European Commission TAXUD Customs Guidance PDF (Oct 5, 2026)</a>,{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.taxudFlatFeeNews} target="_blank" rel="noreferrer">TAXUD News &amp; FAQ (Jun 8, 2026)</a>, and{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.access2Markets} target="_blank" rel="noreferrer">Access2Markets (Jun 30, 2026)</a>.
          </li>
          <li>
            <a className="text-indigo-700 underline" href={euOfficialSources.taxudIossThreshold} target="_blank" rel="noreferrer">TAXUD IOSS €150 Threshold Agreement (Nov 9, 2026)</a>{" "}&amp;{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.yourEuropeVat} target="_blank" rel="noreferrer">Your Europe EU-27 Standard VAT Rates (checked Jul 13, 2026)</a>.
          </li>
          <li>
            <a className="text-indigo-700 underline" href={euOfficialSources.uspsGermanySuspension} target="_blank" rel="noreferrer">USPS Germany Commercial Suspension Alert (Nov 13, 2026)</a>,{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.uspsDdpMandated} target="_blank" rel="noreferrer">USPS DDP-Mandated Countries Reminder (Dec 1, 2026)</a>,{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.singPostEu} target="_blank" rel="noreferrer">SingPost EU DDP Transition (Oct 28, 2026)</a>, and{" "}
            <a className="text-indigo-700 underline" href={euOfficialSources.royalMailPddp} target="_blank" rel="noreferrer">Royal Mail PDDP Guide</a>.
          </li>
        </ul>
      </section>

      <section className="mt-14" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-2xl font-bold">
          Frequently asked questions
        </h2>
        {faqs.map((faq) => (
          <div key={faq.question} className="mt-6">
            <h3 className="font-semibold">{faq.question}</h3>
            <p className="mt-2 leading-relaxed text-slate-600">{faq.answer}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 rounded-2xl border bg-slate-50 p-6" aria-labelledby="related-heading">
        <h2 id="related-heading" className="text-lg font-bold">
          Related FeeFact guides &amp; tools
        </h2>
        <div className="mt-3 flex flex-wrap gap-6 text-sm font-semibold text-indigo-700">
          <Link className="underline" href="/tiktok-shop-shipping-fees/">
            TikTok Shop outbound shipping fees →
          </Link>
          <Link className="underline" href="/tiktok-shop-cross-border-seller-fees/">
            TikTok Shop cross-border seller market rates →
          </Link>
          <Link className="underline" href="/tools/batch-sku-profit">
            Batch SKU profit calculator →
          </Link>
          <Link className="underline" href="/">
            FeeFact home →
          </Link>
        </div>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}
      />
    </main>
  );
}

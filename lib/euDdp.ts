const roundCents = (amount: number) => Math.round(Number((amount * 100).toPrecision(15))) / 100;

/**
 * Official EU customs duty, Union Handling Fee (UHF), PID, and VAT facts.
 * Every figure below was verified against primary EU / customs / postal publications on 2026-12-23.
 */
export const euCustomsOfficial = {
  verifiedOn: "2026-12-23",
  lowValueThresholdEur: 150,
  temporaryDutyPerItemEur: 3,
  temporaryDutyEffectiveDate: "2026-07-01",
  temporaryDutyEndDate: "2028-07-01",
  unionHandlingFeePerItemEur: 2,
  uhfEffectiveDate: "2026-11-01",
  pidMandatoryDate: "2026-11-01",
  iossThresholdRemovalDate: "2028-07-01",
  combinedLowValueFixedPerItemEur: 5,
  euVatStandardRateRange: { min: 0.17, max: 0.27 },
  giftExemptionThresholdEur: 45,
} as const;

export const euOfficialSources = {
  eurLex382: "https://eur-lex.europa.eu/eli/reg/2026/382/oj/eng",
  eurLex2152: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=OJ:L_202602152",
  taxudFlatFeeNews: "https://taxation-customs.ec.europa.eu/news/guidance-and-legal-text-temporary-flat-fee-low-value-imports-which-will-apply-until-1-july-2028-2026-06-08_en",
  taxudCustomsReform: "https://taxation-customs.ec.europa.eu/customs/eu-customs-reform_en",
  taxudGuidancePdf: "https://taxation-customs.ec.europa.eu/document/download/053e5b4e-f0be-4f20-9a23-3e3b659a6676_en?filename=Customs%20Guidance%20on%20EUR%203%20customs%20duty.pdf",
  access2Markets: "https://trade.ec.europa.eu/access-to-markets/en/news/eu-applies-eu3-customs-duty-item-low-value-e-commerce-consignments",
  taxudIossThreshold: "https://taxation-customs.ec.europa.eu/news/commission-welcomes-council-agreement-removing-eur150-threshold-vat-import-one-stop-shop-2026-11-09_en",
  taxudIossInfographic: "https://taxation-customs.ec.europa.eu/document/download/b9e0299f-39b4-49ff-a9b2-a086221a07df_en?filename=03_vat_infographics_functionality_of_the_ioss.pdf",
  yourEuropeVat: "https://europa.eu/youreurope/business/finance-and-tax/vat/vat-rules-rates/index_en.htm",
  europarlUhf: "https://www.europarl.europa.eu/pdfs/news/expert/2026/9/press_release/20260911IPR47456/20260911IPR47456_en.pdf",
  zollGuide: "https://www.zoll.de/EN/Private-individuals/Postal_consignments_internet_order/Shipments-from-a-non-EU-country/Duties-and-taxes/duties-and-taxes_node.html",
  zollPressRelease: "https://www.zoll.de/SharedDocs/Pressemitteilungen/DE/Sonstiges/2026/z32_wegfall_zollfreigrenze_ab_20260701_gzd.html",
  revenueIreland: "https://www.revenue.ie/en/customs/individuals/union-handling-fee/how-the-fee-applies.aspx",
  dutchCustoms: "https://www.douane.nl/en/themes/import-and-export/import/e-commerce/paying-import-duties-for-e-commerce/",
  uspsPrepaid: "https://www.usps.com/international/prepaid-import-duties.htm",
  uspsGermanySuspension: "https://postalpro.usps.com/mnt/glusterfs/2026-11/INFORMATIONAL%20Industry%20Alert_Germany%20Commercial%20Suspension.pdf",
  uspsDdpMandated: "https://postalpro.usps.com/mnt/glusterfs/2026-12/INFORMATIONAL%20-%20REMINDER%20-%20Delivered%20Duty%20Paid%20(DDP)%20Mandated%20Countries.pdf",
  uspsPidNotice: "https://postalpro.usps.com/mnt/glusterfs/2026-10/INFORMATIONAL%20-%20European%20Union%20Requirements%20for%20Product%20Identifiers%20Effective%20November%201%202026.pdf",
  uspsJulyFees: "https://postalpro.usps.com/mnt/glusterfs/2026-07/INFORMATIONAL%20-%20New%20EU%20Customs%20Fees%20-%20Starting%20July%201,%202026_0.pdf",
  singPostEu: "https://www.singpost.com/corporate/media-centre/singpost-streamlines-shipping-eu-new-customs-requirements-take-effect",
  royalMailPddp: "https://www.royalmail.com/business/international/guide/delivered-duties-paid-ioss/pddp",
  royalMailNovUpdate: "https://app.serviceinfo.royalmail.com/e/es?s=90329847&e=92977",
  upuCustoms: "https://www.upu.int/en/Postal-Solutions/Programmes-Services/Postal-Supply-Chain/Customs",
  iccIncoterms: "https://academy.iccwbo.org/incoterms/article/incoterms-2020-dap-or-ddp/",
} as const;

/**
 * Illustrative cross-border EU order assumptions (not a published platform margin).
 * Uses Germany's statutory 19% standard VAT rate (Your Europe, last checked 2026-07-13) as an example destination;
 * sellers must substitute their actual destination country VAT rate (17%–27% across EU-27) and carrier DDP fee.
 */
export const euDdpExample = {
  itemPriceEur: 35,
  cogsEur: 12,
  actualShippingCostEur: 8,
  buyerShippingChargeEur: 8,
  vatRate: 0.19,
  vatDestinationLabel: "Germany (19% standard VAT)",
  paymentFeeRate: 0.03,
  carrierDdpFeeEur: 1.5,
  multiLineOrderPriceEur: 45,
  multiLineCogsEur: 15,
} as const;

export interface EuFixedChargesResult {
  appliesFlatDuty: boolean;
  declarationLines: number;
  temporaryDutyEur: number;
  uhfEur: number;
  totalFixedEur: number;
}

/**
 * Official EU per-line fixed customs charges for B2C distance-sales imports:
 * - Intrinsic value <= EUR 150: EUR 3/item temporary duty (2026-07-01 to 2028-07-01) + EUR 2/item UHF (from 2026-11-01) = EUR 5/line.
 * - Intrinsic value > EUR 150: EUR 0 flat duty (normal TARIC ad valorem duty applies instead) + EUR 2/item UHF.
 */
export function calcEuFixedCharges({
  intrinsicValueEur,
  declarationLines,
}: {
  intrinsicValueEur: number;
  declarationLines: number;
}): EuFixedChargesResult {
  if (intrinsicValueEur < 0) throw new RangeError("intrinsicValueEur must be non-negative.");
  if (!Number.isInteger(declarationLines) || declarationLines < 1) {
    throw new RangeError("declarationLines must be an integer >= 1.");
  }
  const appliesFlatDuty = intrinsicValueEur <= euCustomsOfficial.lowValueThresholdEur;
  const temporaryDutyEur = appliesFlatDuty
    ? roundCents(euCustomsOfficial.temporaryDutyPerItemEur * declarationLines)
    : 0;
  const uhfEur = roundCents(euCustomsOfficial.unionHandlingFeePerItemEur * declarationLines);
  return {
    appliesFlatDuty,
    declarationLines,
    temporaryDutyEur,
    uhfEur,
    totalFixedEur: roundCents(temporaryDutyEur + uhfEur),
  };
}

export interface EuDdpOrderInput {
  itemPriceEur: number;
  shippingChargeToBuyerEur: number;
  actualShippingCostEur: number;
  cogsEur: number;
  declarationLines?: number;
  vatRate: number;
  paymentFeeRate: number;
  carrierDdpFeeEur: number;
  mode: "uncollected" | "collected";
}

export interface EuDdpOrderResult {
  mode: "uncollected" | "collected";
  itemPriceEur: number;
  buyerPaidEur: number;
  euFixed: EuFixedChargesResult;
  vatTaxableBaseEur: number;
  vatEur: number;
  paymentFeeEur: number;
  carrierDdpFeeEur: number;
  sellerOutOfPocketCustomsEur: number;
  netProfitEur: number;
  netMarginOnItemPricePct: number;
}

/**
 * Models cross-border EU B2C order profit under two checkout setups:
 * - "uncollected": buyer pays only item + shippingChargeToBuyerEur; seller pays EU fixed charges, import VAT, and carrier DDP fee out of pocket.
 * - "collected": buyer pays item + shippingChargeToBuyerEur + EU fixed charges + VAT at checkout (IOSS/DDP pass-through); seller absorbs only payment fee and any unrecovered carrier DDP fee.
 */
export function calcEuDdpOrder(input: EuDdpOrderInput): EuDdpOrderResult {
  const {
    itemPriceEur,
    shippingChargeToBuyerEur,
    actualShippingCostEur,
    cogsEur,
    declarationLines = 1,
    vatRate,
    paymentFeeRate,
    carrierDdpFeeEur,
    mode,
  } = input;

  const euFixed = calcEuFixedCharges({ intrinsicValueEur: itemPriceEur, declarationLines });
  const shippingInVatBase = shippingChargeToBuyerEur > 0 ? shippingChargeToBuyerEur : actualShippingCostEur;
  const vatTaxableBaseEur = roundCents(itemPriceEur + shippingInVatBase + euFixed.totalFixedEur);
  const vatEur = roundCents(vatTaxableBaseEur * vatRate);

  if (mode === "uncollected") {
    const buyerPaidEur = roundCents(itemPriceEur + shippingChargeToBuyerEur);
    const paymentFeeEur = roundCents(buyerPaidEur * paymentFeeRate);
    const sellerOutOfPocketCustomsEur = roundCents(euFixed.totalFixedEur + vatEur + carrierDdpFeeEur);
    const netProfitEur = roundCents(
      buyerPaidEur - cogsEur - actualShippingCostEur - paymentFeeEur - sellerOutOfPocketCustomsEur
    );
    const netMarginOnItemPricePct = itemPriceEur > 0 ? roundCents((netProfitEur / itemPriceEur) * 100) : 0;
    return {
      mode,
      itemPriceEur,
      buyerPaidEur,
      euFixed,
      vatTaxableBaseEur,
      vatEur,
      paymentFeeEur,
      carrierDdpFeeEur,
      sellerOutOfPocketCustomsEur,
      netProfitEur,
      netMarginOnItemPricePct,
    };
  }

  const buyerPaidEur = roundCents(
    itemPriceEur + shippingChargeToBuyerEur + euFixed.totalFixedEur + vatEur
  );
  const paymentFeeEur = roundCents(buyerPaidEur * paymentFeeRate);
  const sellerOutOfPocketCustomsEur = roundCents(carrierDdpFeeEur);
  const netProfitEur = roundCents(
    itemPriceEur + shippingChargeToBuyerEur - cogsEur - actualShippingCostEur - paymentFeeEur - carrierDdpFeeEur
  );
  const netMarginOnItemPricePct = itemPriceEur > 0 ? roundCents((netProfitEur / itemPriceEur) * 100) : 0;
  return {
    mode,
    itemPriceEur,
    buyerPaidEur,
    euFixed,
    vatTaxableBaseEur,
    vatEur,
    paymentFeeEur,
    carrierDdpFeeEur,
    sellerOutOfPocketCustomsEur,
    netProfitEur,
    netMarginOnItemPricePct,
  };
}

/**
 * Solves for the all-in sticker price (free shipping & duties/VAT absorbed by seller)
 * needed to keep targetNetProfitEur on a <= EUR 150 consignment.
 */
export function solveAllInPriceForTargetProfit({
  targetNetProfitEur,
  actualShippingCostEur,
  cogsEur,
  declarationLines = 1,
  vatRate,
  paymentFeeRate,
  carrierDdpFeeEur,
}: {
  targetNetProfitEur: number;
  actualShippingCostEur: number;
  cogsEur: number;
  declarationLines?: number;
  vatRate: number;
  paymentFeeRate: number;
  carrierDdpFeeEur: number;
}): number {
  const denom = 1 - paymentFeeRate - vatRate;
  if (denom <= 0) throw new RangeError("1 - paymentFeeRate - vatRate must be positive.");
  const fixedEur = euCustomsOfficial.combinedLowValueFixedPerItemEur * declarationLines;
  const numerator =
    targetNetProfitEur +
    cogsEur +
    (actualShippingCostEur + fixedEur) * (1 + vatRate) +
    carrierDdpFeeEur;
  // Round the sticker price up to the next cent: rounding down can leave net
  // profit a cent below target once VAT and payment fees are rounded per line.
  return Math.ceil(Number(((numerator / denom) * 100).toPrecision(15))) / 100;
}

/**
 * Compares uncollected DDP profit across different declaration line counts (e.g. 1, 2, 3 lines)
 * on the same <= EUR 150 order value.
 */
export function compareMultiLineImpact(
  baseInput: Omit<EuDdpOrderInput, "declarationLines" | "mode">,
  lineCounts: readonly number[] = [1, 2, 3]
): EuDdpOrderResult[] {
  return lineCounts.map((declarationLines) =>
    calcEuDdpOrder({ ...baseInput, declarationLines, mode: "uncollected" })
  );
}

export function formatEur(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  return `${sign}€${Math.abs(amount).toFixed(2)}`;
}

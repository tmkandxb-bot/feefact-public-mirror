import { fbtFeePerUnit, findFbtTier } from "./fbt";

export const bofuVerifiedOn = "2026-12-26";

export type OfficialSourceKey =
  | "reservePolicy"
  | "reservePolicyLegacy"
  | "financesFaq"
  | "fbtRateCard"
  | "fbtIntro"
  | "auctionPromo"
  | "auctionGuide"
  | "liveFlatShipping"
  | "referralFee"
  | "freeShippingFaq"
  | "freeShippingSetup"
  | "sellerShippingProtection"
  | "tiktokShipping";

export interface OfficialSource {
  readonly title: string;
  readonly url: string;
  readonly updatedAt: string;
  readonly verifiedOn: string;
  readonly note: string;
}

export const bofuOfficialSources: Record<OfficialSourceKey, OfficialSource> = {
  reservePolicy: {
    title: "TikTok Shop US Dynamic Settlement and Reserve Policy",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=3995852763531009&lang=en",
    updatedAt: "2026-07-31",
    verifiedOn: bofuVerifiedOn,
    note: "Monthly evaluation on 1st of month, SPS > 4.0 target, 15-45 day delivered orders, 5 settlement tiers, 3 reserve levels, 30-day reserve hold, Daily Advance up to 80% via Storfund.",
  },
  reservePolicyLegacy: {
    title: "TikTok Shop US Reserve Policy (Redirect Notice)",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=7122812746745646&lang=en",
    updatedAt: "2026-02-02",
    verifiedOn: bofuVerifiedOn,
    note: "Official redirect page pointing sellers to Dynamic Settlement and Reserve Policy (knowledge_id=3995852763531009).",
  },
  financesFaq: {
    title: "TikTok Shop US Finances Page FAQ",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=2470273945257771&lang=en",
    updatedAt: "2026-12-11",
    verifiedOn: bofuVerifiedOn,
    note: "Seller Center Finances tab and statement line-item lookup.",
  },
  fbtRateCard: {
    title: "TikTok Shop US FBT Rate Card & Frequently Asked Questions",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=3507056320268087&lang=en",
    updatedAt: "2026-12-11",
    verifiedOn: bofuVerifiedOn,
    note: "FBT fulfillment rate card (Nov 1, 2026 update), 60-day free storage, Dec 15, 2025 storage discounts (14%-43% up to 270 days), opt-out ($30 threshold, $5.99 buyer fee, $0.75/unit reimbursement), chargeable weight <= 2 lb & <= 332 in3, SIOC discount (+$0.06-$0.70, <32 in), customer returns itemized June 1, 2026.",
  },
  fbtIntro: {
    title: "Fulfilled by TikTok (FBT) Overview",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=8644984183162670&lang=en",
    updatedAt: "2026-12-10",
    verifiedOn: bofuVerifiedOn,
    note: "Official FBT service scope and onboarding overview.",
  },
  auctionPromo: {
    title: "26Q4 Seller LIVE Auction Referral Fee Reduction Policy",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258&lang=en",
    updatedAt: "2026-12-04",
    verifiedOn: bofuVerifiedOn,
    note: "Oct 1 - Dec 31, 2026 23:59 PT: $1 starting bid required; 4% New Auction Sellers, 3% Existing Auction Sellers on high-value items ($1,500 Jewelry / $500 6 other categories); $400K/week GMV cap; confirms buyer-paid shipping is in referral fee base.",
  },
  auctionGuide: {
    title: "LIVE Auction: Requirements & Guidelines",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6110392477746958&lang=en",
    updatedAt: "2026-12-10",
    verifiedOn: bofuVerifiedOn,
    note: "Official LIVE Auction compliance and listing requirements.",
  },
  liveFlatShipping: {
    title: "What Is TikTok Shipping LIVE Flat Rate",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6744662208792321&lang=en",
    updatedAt: "2026-12-11",
    verifiedOn: bofuVerifiedOn,
    note: "Automatic flat-rate shipping for LIVE packages < 5 lbs; > 5 lbs weight + distance; Peak season Standard Delivery Oct 5, 2026 - Jan 17, 2027 PT (CBT unchanged); official flat-rate examples and LIVE capped shipping fee.",
  },
  referralFee: {
    title: "TikTok Shop Referral Fees by Category (US)",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=5988482086864682&lang=en",
    updatedAt: "2026-12-01",
    verifiedOn: bofuVerifiedOn,
    note: "Formula: Referral Fee = Referral Fee Rate x (Customer Payment + Platform Discount - Tax). Standard US rate 6% for most categories (5% for select fine jewelry / Pre-Owned).",
  },
  freeShippingFaq: {
    title: "TikTok Shop US Free Shipping FAQ Guide",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=4442975095555886&lang=en",
    updatedAt: "2026-05-13",
    verifiedOn: bofuVerifiedOn,
    note: "CFFS ended May 29, 2025: $0.80/order TikTok/Seller Shipping subsidy and $0.75/item FBT subsidy discontinued; <= $30 shop threshold gets full Free Shipping program benefits; > $30 opts out for TikTok/Seller Shipping.",
  },
  freeShippingSetup: {
    title: "Free Shipping Page Feature Guide",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=6000583631226666&lang=en",
    updatedAt: "2026-12-11",
    verifiedOn: bofuVerifiedOn,
    note: "Seller Center configuration for shop-level Free Shipping thresholds and reporting metrics.",
  },
  sellerShippingProtection: {
    title: "How to Join the Seller Shipping Protection",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=3569596666382098&lang=en",
    updatedAt: "2026-09-18",
    verifiedOn: bofuVerifiedOn,
    note: "Optional third-party shipping protection via Seel or Route; automatic per-package deduction after carrier pickup; reimbursements capped at $15,000 per package; exact fee rate varies by program terms.",
  },
  tiktokShipping: {
    title: "What is TikTok Shipping?",
    url: "https://seller-us.tiktok.com/university/essay?knowledge_id=1830506744514347&lang=en",
    updatedAt: "2026-12-16",
    verifiedOn: bofuVerifiedOn,
    note: "Official TikTok Shipping overview and standard weight/distance shipping structure.",
  },
};

export interface BofuPageMeta {
  readonly slug: string;
  readonly path: string;
  readonly canonical: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: string;
  readonly summary: string;
}

export const bofuLongtailPages: readonly BofuPageMeta[] = [
  {
    slug: "tiktok-shop-reserve-policy-payout-hold",
    path: "/tiktok-shop-reserve-policy-payout-hold/",
    canonical: "https://feefact.com/tiktok-shop-reserve-policy-payout-hold/",
    title: "TikTok Shop Reserve Policy & Payout Holds: 30-Day Rolling Cash Impact",
    shortTitle: "Reserve policy & 30-day payout holds",
    description:
      "How TikTok Shop US Dynamic Settlement Tiers and 30-day Reserve Levels hold seller earnings, how monthly reviews work on the 1st, and how to model cash flow.",
    summary:
      "5 settlement tiers, 3 reserve levels, 30-day hold from delivery, SPS > 4.0 review rules, and working-capital math.",
  },
  {
    slug: "tiktok-shop-fbt-fees-storage-cost",
    path: "/tiktok-shop-fbt-fees-storage-cost/",
    canonical: "https://feefact.com/tiktok-shop-fbt-fees-storage-cost/",
    title: "TikTok Shop FBT Fees & Storage Cost: 2026 Rate Card, Opt-Out & SIOC",
    shortTitle: "FBT fees, storage & free-shipping opt-out",
    description:
      "Complete 2026 Fulfilled by TikTok (FBT) cost breakdown: fulfillment rate card, 60-day free storage, chargeable weight formula, $5.99/$0.75 opt-out math, SIOC, and returns.",
    summary:
      "FBT fulfillment tiers, 60-day free storage, 2 lb / 332 in3 dim-weight threshold, and default free shipping vs. opt-out math.",
  },
  {
    slug: "tiktok-shop-live-auction-fees",
    path: "/tiktok-shop-live-auction-fees/",
    canonical: "https://feefact.com/tiktok-shop-live-auction-fees/",
    title: "TikTok Shop LIVE Auction Fees & Flat-Rate Shipping Margin Guide (2026)",
    shortTitle: "LIVE auction fees & flat-rate shipping",
    description:
      "TikTok Shop LIVE Auction referral fees (Q4 4%/3% reduction ending Dec 31, 2026 PT vs. 6% standard), buyer-paid shipping in the fee base, and <5 lb LIVE flat-rate shipping.",
    summary:
      "Q4 4%/3% auction promo (ends Dec 31, 2026 PT), buyer shipping in fee base, and <5 lb LIVE bundle shipping savings.",
  },
  {
    slug: "tiktok-shop-co-funded-shipping-discount-fees",
    path: "/tiktok-shop-co-funded-shipping-discount-fees/",
    canonical: "https://feefact.com/tiktok-shop-co-funded-shipping-discount-fees/",
    title: "TikTok Shop Co-Funded Free Shipping Ended: Discount & Voucher Fee Impact",
    shortTitle: "Post-CFFS free shipping & discount fees",
    description:
      "After TikTok Shop ended Co-Funded Free Shipping ($0.80/$0.75 subsidies) on May 29, 2025, see how $30 free shipping thresholds, seller coupons, and platform vouchers affect referral fees.",
    summary:
      "CFFS sunset ($0.80/$0.75 ended), $30 threshold rule, seller vs. platform coupon referral-fee math, and Seller Shipping Protection.",
  },
];

const round2 = (n: number) => Math.round(n * 100) / 100;

// ---------------------------------------------------------------------------
// 1. Reserve Policy & Payout Hold
// ---------------------------------------------------------------------------

export const reservePolicyRules = {
  evaluationDayOfMonth: 1,
  recommendedSpsMin: 4.0,
  deliveredOrderLookbackDays: { min: 15, max: 45 },
  reserveHoldDaysFromDelivery: 30,
  dailyAdvanceMaxRate: 0.8,
  dailyAdvancePartner: "Storfund",
  settlementTiers: [
    {
      name: "Introductory Settlement Period",
      who: "Newly onboarded sellers or sellers on probation.",
      exactDaysInPublicDoc: "Not fixed in public policy article (shown in Seller Center).",
    },
    {
      name: "Standard Settlement Period",
      who: "Default tier automatically assigned to sellers out of probation.",
      exactDaysInPublicDoc: "Not fixed in public policy article (shown in Seller Center).",
    },
    {
      name: "Accelerated Settlement Period",
      who: "Faster settlement than Standard; eligibility based on shop performance.",
      exactDaysInPublicDoc: "Not fixed in public policy article (shown in Seller Center).",
    },
    {
      name: "Express Settlement Period",
      who: "Quickest settlement tier available; assigned based on shop performance.",
      exactDaysInPublicDoc: "Not fixed in public policy article (shown in Seller Center).",
    },
    {
      name: "Deferred Settlement Period",
      who: "Applied at any time during the month while platform or seller security checks are underway.",
      exactDaysInPublicDoc: "Not fixed; depends on completion of security checks.",
    },
  ],
  reserveLevels: ["Level 1", "Level 2", "Level 3"] as const,
} as const;

export interface ReserveCashflowResult {
  monthlyDeliveredNetUsd: number;
  illustrativeReserveRate: number;
  heldIn30DayReserveUsd: number;
  releasedAtSettlementUsd: number;
  dailyAdvanceMaxUsd: number;
}

/**
 * Illustrative cash-flow model for a 30-day rolling reserve hold.
 * Because TikTok Shop does not publish fixed percentages for Level 1/2/3 in the
 * public Dynamic Settlement and Reserve Policy article, callers pass an
 * illustrative reserve rate (e.g. 0.1, 0.2, 0.3) to stress-test working capital.
 */
export function calcReserveCashflowImpact(input: {
  monthlyDeliveredNetUsd: number;
  illustrativeReserveRate: number;
}): ReserveCashflowResult {
  const held = round2(input.monthlyDeliveredNetUsd * input.illustrativeReserveRate);
  const released = round2(input.monthlyDeliveredNetUsd - held);
  const advanceMax = round2(input.monthlyDeliveredNetUsd * reservePolicyRules.dailyAdvanceMaxRate);
  return {
    monthlyDeliveredNetUsd: round2(input.monthlyDeliveredNetUsd),
    illustrativeReserveRate: input.illustrativeReserveRate,
    heldIn30DayReserveUsd: held,
    releasedAtSettlementUsd: released,
    dailyAdvanceMaxUsd: advanceMax,
  };
}

// ---------------------------------------------------------------------------
// 2. FBT Fees, Storage & Opt-Out
// ---------------------------------------------------------------------------

export const fbtPolicyRules = {
  freeStorageDays: 60,
  storageDiscountRange: { minRate: 0.14, maxRate: 0.43, upToDays: 270, effectiveDate: "2025-12-15" },
  minChargeableVolumeCuFtPerSkuDay: 0.001,
  storageBillingTime: "23:59 daily",
  optOutThresholdUsd: 30,
  optOutShopperShippingFeeUsd: 5.99,
  optOutSellerReimbursementPerUnitUsd: 0.75,
  actualWeightOnlyMaxLb: 2,
  actualWeightOnlyMaxVolumeCuIn: 332,
  dimWeightDivisor: 166,
  siocExtraDiscountMinUsd: 0.06,
  siocExtraDiscountMaxUsd: 0.70,
  siocMaxWeightLb: 50,
  siocMaxLongestSideInches: 32,
  oldFlatReturnHandlingFeeUsd: 3.0,
  itemizedReturnEffectiveDate: "2026-06-01",
  exitFreightPerLbBeforeNov10Usd: 0.39,
} as const;

export interface FbtChargeableWeightResult {
  actualWeightOz: number;
  volumeCuIn: number;
  dimWeightOz: number;
  usesActualOnlyRule: boolean;
  chargeableWeightOz: number;
  tierLabel: string;
  singleUnitFeeUsd: number;
}

export function calcFbtChargeableWeightOz(input: {
  actualWeightOz: number;
  lengthIn: number;
  widthIn: number;
  heightIn: number;
}): FbtChargeableWeightResult {
  const volumeCuIn = round2(input.lengthIn * input.widthIn * input.heightIn);
  const dimWeightLb = volumeCuIn / fbtPolicyRules.dimWeightDivisor;
  const dimWeightOz = round2(dimWeightLb * 16);
  const actualWeightLb = input.actualWeightOz / 16;
  const usesActualOnlyRule =
    actualWeightLb <= fbtPolicyRules.actualWeightOnlyMaxLb &&
    volumeCuIn <= fbtPolicyRules.actualWeightOnlyMaxVolumeCuIn;
  const chargeableWeightOz = usesActualOnlyRule
    ? round2(input.actualWeightOz)
    : round2(Math.max(input.actualWeightOz, dimWeightOz));
  const chargeableWeightLb = chargeableWeightOz / 16;
  const tier = findFbtTier(chargeableWeightLb);
  const singleUnitFeeUsd = fbtFeePerUnit(chargeableWeightLb, 1);
  if (!tier || singleUnitFeeUsd === undefined) {
    throw new RangeError("Chargeable weight exceeds FBT 150 lb limit.");
  }
  return {
    actualWeightOz: round2(input.actualWeightOz),
    volumeCuIn,
    dimWeightOz,
    usesActualOnlyRule,
    chargeableWeightOz,
    tierLabel: tier.label,
    singleUnitFeeUsd,
  };
}

export interface FbtOptOutComparison {
  itemPriceUsd: number;
  weightOz: number;
  units: number;
  referralRate: number;
  defaultFreeShipping: {
    buyerPaysTotalUsd: number;
    referralFeeUsd: number;
    fbtFulfillmentTotalUsd: number;
    netAfterFeesUsd: number;
  };
  optedOutUnder30: {
    buyerPaysTotalUsd: number;
    referralFeeUsd: number;
    fbtFulfillmentTotalUsd: number;
    fbtReimbursementTotalUsd: number;
    netAfterFeesUsd: number;
  };
  sellerNetDeltaOptOutMinusDefaultUsd: number;
}

export function calcFbtOptOutComparison(input: {
  itemPriceUsd: number;
  weightOz: number;
  units?: number;
  referralRate?: number;
}): FbtOptOutComparison {
  const units = input.units ?? 1;
  const referralRate = input.referralRate ?? 0.06;
  const orderMerchandise = round2(input.itemPriceUsd * units);
  const fbtPerUnit = fbtFeePerUnit(input.weightOz / 16, units);
  if (fbtPerUnit === undefined) {
    throw new RangeError("Weight exceeds FBT 150 lb limit.");
  }
  const fbtTotal = round2(fbtPerUnit * units);

  // Default FBT: free shipping (buyer pays $0 shipping)
  const defaultRefFee = round2(orderMerchandise * referralRate);
  const defaultNet = round2(orderMerchandise - defaultRefFee - fbtTotal);

  // Opted-out FBT for orders under $30: buyer pays $5.99 shipping (kept by TikTok),
  // referral fee base includes buyer-paid shipping per official referral fee formula,
  // seller receives $0.75/unit reimbursement.
  const qualifiesForOptOutShipping = orderMerchandise < fbtPolicyRules.optOutThresholdUsd;
  const buyerShipping = qualifiesForOptOutShipping ? fbtPolicyRules.optOutShopperShippingFeeUsd : 0;
  const reimbursement = qualifiesForOptOutShipping
    ? round2(fbtPolicyRules.optOutSellerReimbursementPerUnitUsd * units)
    : 0;
  const optOutBuyerTotal = round2(orderMerchandise + buyerShipping);
  const optOutRefFee = round2(optOutBuyerTotal * referralRate);
  const optOutNet = round2(orderMerchandise - optOutRefFee - fbtTotal + reimbursement);

  return {
    itemPriceUsd: round2(input.itemPriceUsd),
    weightOz: input.weightOz,
    units,
    referralRate,
    defaultFreeShipping: {
      buyerPaysTotalUsd: orderMerchandise,
      referralFeeUsd: defaultRefFee,
      fbtFulfillmentTotalUsd: fbtTotal,
      netAfterFeesUsd: defaultNet,
    },
    optedOutUnder30: {
      buyerPaysTotalUsd: optOutBuyerTotal,
      referralFeeUsd: optOutRefFee,
      fbtFulfillmentTotalUsd: fbtTotal,
      fbtReimbursementTotalUsd: reimbursement,
      netAfterFeesUsd: optOutNet,
    },
    sellerNetDeltaOptOutMinusDefaultUsd: round2(optOutNet - defaultNet),
  };
}

// ---------------------------------------------------------------------------
// 3. LIVE Auction Fees & Flat-Rate Shipping
// ---------------------------------------------------------------------------

export const liveAuctionRules = {
  promoStartPt: "2026-10-01 00:00 PT",
  promoEndPt: "2026-12-31 23:59 PT",
  requiredStartingBidUsd: 1,
  newAuctionSellerRate: 0.04,
  existingHighValueRate: 0.03,
  standardUsRate: 0.06,
  weeklyGmvCapUsd: 400_000,
  minSpsForEligibility: 3.5,
  t3LiveGmvThresholdUsd: 65_000,
  highValueJewelryThresholdUsd: 1_500,
  highValueOtherSixCategoriesThresholdUsd: 500,
  highValueCategories: [
    "Jewelry (Jewelry Accessories & Derivatives)",
    "Electronics (Phones & Electronics; Computers & Office Equipment)",
    "Collectibles (Toys & Hobbies)",
    "Accessories (Fashion Accessories)",
    "Tools (Tools & Hardware)",
    "Bags (Luggage & Bags; Pre-Owned Pre-Loved Luggage & Bags)",
    "Shoes (Shoes; Pre-Owned Footwear; Sports Footwear)",
  ] as const,
  liveFlatRateMaxWeightLb: 5,
  peakSeasonStandardDeliveryStartPt: "2026-10-05",
  peakSeasonStandardDeliveryEndPt: "2027-01-17",
  officialFlatRateExamples: [
    { packageDesc: "2 oz (0.01 cu ft), 1 order", cbtLiveUsd: 3.39, stdLiveUsd: 3.69, stdNonLiveZone5Usd: 3.63 },
    { packageDesc: "11 oz (0.08 cu ft), 1 order", cbtLiveUsd: 4.79, stdLiveUsd: 5.09, stdNonLiveZone5Usd: 4.93 },
    { packageDesc: "1 lb (0.08 cu ft), 5 combined orders", cbtLiveUsd: 5.59, stdLiveUsd: 7.19, stdNonLiveZone5Usd: 6.33 },
    { packageDesc: "4 lb (0.3 cu ft), 8 combined orders", cbtLiveUsd: 5.59, stdLiveUsd: 7.19, stdNonLiveZone5Usd: 8.20 },
    { packageDesc: "4 lb (0.3 cu ft), 16 combined orders", cbtLiveUsd: 5.59, stdLiveUsd: 7.19, stdNonLiveZone5Usd: 8.20 },
  ] as const,
} as const;

export interface LiveAuctionMarginResult {
  winningBidUsd: number;
  buyerShippingUsd: number;
  sellerShippingCostUsd: number;
  referralRate: number;
  referralFeeBaseUsd: number;
  referralFeeUsd: number;
  netBeforeCogsUsd: number;
}

export function calcLiveAuctionMargin(input: {
  winningBidUsd: number;
  buyerShippingUsd: number;
  sellerShippingCostUsd: number;
  referralRate: number;
  platformDiscountUsd?: number;
}): LiveAuctionMarginResult {
  const platformDiscount = input.platformDiscountUsd ?? 0;
  const referralFeeBaseUsd = round2(input.winningBidUsd + input.buyerShippingUsd + platformDiscount);
  const referralFeeUsd = round2(referralFeeBaseUsd * input.referralRate);
  // Seller receives winning bid + buyer-paid shipping + platform discount, pays referral fee + actual carrier cost
  const grossInflow = round2(input.winningBidUsd + input.buyerShippingUsd + platformDiscount);
  const netBeforeCogsUsd = round2(grossInflow - referralFeeUsd - input.sellerShippingCostUsd);
  return {
    winningBidUsd: round2(input.winningBidUsd),
    buyerShippingUsd: round2(input.buyerShippingUsd),
    sellerShippingCostUsd: round2(input.sellerShippingCostUsd),
    referralRate: input.referralRate,
    referralFeeBaseUsd,
    referralFeeUsd,
    netBeforeCogsUsd,
  };
}

// ---------------------------------------------------------------------------
// 4. Co-Funded Free Shipping Sunset, Seller Discounts & Voucher Fee Impact
// ---------------------------------------------------------------------------

export const coFundedDiscountRules = {
  cffsSunsetDate: "2025-05-29",
  endedTikTokSellerShippingSubsidyUsd: 0.80,
  endedFbtPerItemSubsidyUsd: 0.75,
  freeShippingProgramMaxThresholdUsd: 30,
  sellerShippingProtectionProviders: ["Seel", "Route"] as const,
  sellerShippingProtectionCapPerPackageUsd: 15_000,
  standardUsReferralRate: 0.06,
} as const;

export interface DiscountShippingScenarioResult {
  label: string;
  listPriceUsd: number;
  sellerDiscountUsd: number;
  platformDiscountUsd: number;
  buyerShippingUsd: number;
  sellerShippingCostUsd: number;
  customerPaymentPreTaxUsd: number;
  referralFeeBaseUsd: number;
  referralFeeUsd: number;
  sellerGrossInflowUsd: number;
  netBeforeCogsUsd: number;
}

export function calcDiscountAndShippingFeeImpact(input: {
  label: string;
  listPriceUsd: number;
  sellerDiscountUsd?: number;
  platformDiscountUsd?: number;
  buyerShippingUsd?: number;
  sellerShippingCostUsd: number;
  referralRate?: number;
}): DiscountShippingScenarioResult {
  const sellerDiscount = input.sellerDiscountUsd ?? 0;
  const platformDiscount = input.platformDiscountUsd ?? 0;
  const buyerShipping = input.buyerShippingUsd ?? 0;
  const rate = input.referralRate ?? coFundedDiscountRules.standardUsReferralRate;

  // Customer Payment (pre-tax) = List Price - Seller Discount - Platform Discount + Buyer Shipping
  const customerPaymentPreTaxUsd = round2(
    input.listPriceUsd - sellerDiscount - platformDiscount + buyerShipping
  );
  // Official Formula: Referral Fee = Rate x (Customer Payment + Platform Discount - Tax)
  const referralFeeBaseUsd = round2(customerPaymentPreTaxUsd + platformDiscount);
  const referralFeeUsd = round2(referralFeeBaseUsd * rate);
  // Seller receives Customer Payment + Platform Discount (reimbursed by TikTok)
  const sellerGrossInflowUsd = round2(customerPaymentPreTaxUsd + platformDiscount);
  const netBeforeCogsUsd = round2(sellerGrossInflowUsd - referralFeeUsd - input.sellerShippingCostUsd);

  return {
    label: input.label,
    listPriceUsd: round2(input.listPriceUsd),
    sellerDiscountUsd: round2(sellerDiscount),
    platformDiscountUsd: round2(platformDiscount),
    buyerShippingUsd: round2(buyerShipping),
    sellerShippingCostUsd: round2(input.sellerShippingCostUsd),
    customerPaymentPreTaxUsd,
    referralFeeBaseUsd,
    referralFeeUsd,
    sellerGrossInflowUsd,
    netBeforeCogsUsd,
  };
}

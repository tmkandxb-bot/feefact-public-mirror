import { describe, expect, it } from "vitest";
import {
  bofuLongtailPages,
  bofuOfficialSources,
  calcDiscountAndShippingFeeImpact,
  calcFbtChargeableWeightOz,
  calcFbtOptOutComparison,
  calcLiveAuctionMargin,
  calcReserveCashflowImpact,
  liveAuctionRules,
} from "./bofuLongtail";

// Existing live sitemap slugs (58 URLs) + 3 in-flight branch slugs checked for 0 overlap
const reservedSlugs = new Set([
  "tiktok-shop-fees",
  "tiktok-shop-referral-fee",
  "tiktok-shop-settlement-checker",
  "tiktok-shop-batch-sku-check",
  "how-to-check-tiktok-shop-settlement",
  "tiktok-shop-fee-appeal-template",
  "tiktok-shop-fee-calculator-uk",
  "tiktok-shop-fee-calculator-eu",
  "tiktok-shop-refund-fee",
  "tiktok-shop-vs-amazon-fees",
  "tiktok-shop-fee-changes",
  "tiktok-shop-affiliate-commission",
  "tiktok-shop-shipping-fees",
  "tiktok-shop-new-seller-referral-fee",
  "tiktok-shop-fee-per-sale",
  "tiktok-shop-seller-fees-beginners",
  "tiktok-shop-plus",
  "tiktok-shop-subscribe",
  "tiktok-shop-payout-schedule",
  "tiktok-shop-reduce-fees",
  "tiktok-shop-smart-promotion-fee",
  "tiktok-shop-pre-order-fee",
  "tiktok-shop-monthly-fee",
  "tiktok-shop-break-even-roas",
  "tiktok-shop-pricing-formula",
  "tiktok-shop-cross-border-seller-fees",
  "why-tiktok-shop-deducted-more-than-6-percent",
  "tiktok-shop-return-shipping-who-pays",
  "tiktok-shop-seller-deposit",
  "tiktok-shop-fee-calculator-vs-spreadsheet",
  "how-much-does-tiktok-take-from-a-20-sale",
  "tiktok-shop-profit-margin-calculator-guide",
  "tiktok-shop-referral-fee-on-shipping",
  "tiktok-shop-new-seller-fee-3-percent",
  "tiktok-shop-return-shipping-cost",
  "tiktok-shop-fees-for-handmade-sellers",
  "tiktok-shop-vs-etsy-fees",
  "tiktok-shop-monthly-numbers-routine",
  "tiktok-shop-bookkeeping-basics",
  "tiktok-shop-seller-tools-stack",
  "tiktok-shop-sales-tax",
  "eu-ddp-customs-vat-profit-impact",
]);

describe("bofuLongtail metadata & official sources", () => {
  it("registers 4 unique slugs with zero overlap against live and in-flight pages", () => {
    expect(bofuLongtailPages).toHaveLength(4);
    const seen = new Set<string>();
    for (const page of bofuLongtailPages) {
      expect(seen.has(page.slug)).toBe(false);
      seen.add(page.slug);
      expect(reservedSlugs.has(page.slug)).toBe(false);
      expect(page.path).toBe(`/${page.slug}/`);
      expect(page.canonical).toBe(`https://feefact.com/${page.slug}/`);
      expect(page.title.length).toBeGreaterThan(20);
      expect(page.description.length).toBeGreaterThan(50);
    }
  });

  it("ensures every official source uses an https TikTok Shop Seller Academy URL", () => {
    const entries = Object.values(bofuOfficialSources);
    expect(entries.length).toBeGreaterThanOrEqual(10);
    for (const src of entries) {
      expect(src.url.startsWith("https://seller-us.tiktok.com/university/essay?knowledge_id=")).toBe(true);
      expect(src.title.length).toBeGreaterThan(5);
      expect(src.updatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(src.verifiedOn).toBe("2026-12-26");
    }
  });
});

describe("calcReserveCashflowImpact", () => {
  it("computes 30-day rolling reserve hold, immediate release, and 80% Daily Advance ceiling", () => {
    const res = calcReserveCashflowImpact({
      monthlyDeliveredNetUsd: 20_000,
      illustrativeReserveRate: 0.2,
    });
    expect(res.heldIn30DayReserveUsd).toBe(4_000);
    expect(res.releasedAtSettlementUsd).toBe(16_000);
    expect(res.dailyAdvanceMaxUsd).toBe(16_000);
  });
});

describe("FBT chargeable weight & opt-out comparison", () => {
  it("uses actual weight only when <= 2 lb and <= 332 cu in", () => {
    const small = calcFbtChargeableWeightOz({
      actualWeightOz: 12,
      lengthIn: 8,
      widthIn: 6,
      heightIn: 4, // 192 cu in <= 332
    });
    expect(small.usesActualOnlyRule).toBe(true);
    expect(small.chargeableWeightOz).toBe(12);
    expect(small.tierLabel).toBe("8+ to 12 oz");
    expect(small.singleUnitFeeUsd).toBe(4.7);
  });

  it("applies dimensional weight (L*W*H/166) when volume exceeds 332 cu in", () => {
    const bulky = calcFbtChargeableWeightOz({
      actualWeightOz: 16,
      lengthIn: 12,
      widthIn: 10,
      heightIn: 6, // 720 cu in > 332 -> 720/166 = 4.337 lb = 69.4 oz
    });
    expect(bulky.usesActualOnlyRule).toBe(false);
    expect(bulky.chargeableWeightOz).toBeCloseTo(69.4, 1);
    expect(bulky.tierLabel).toBe("4+ to 5 lb");
    expect(bulky.singleUnitFeeUsd).toBe(7.66);
  });

  it("shows net opt-out delta on a $12 single-unit 8-12 oz order ($0.75 reimbursement minus $0.36 shipping referral fee = +$0.39)", () => {
    const cmp = calcFbtOptOutComparison({
      itemPriceUsd: 12,
      weightOz: 10,
      units: 1,
      referralRate: 0.06,
    });
    expect(cmp.defaultFreeShipping.referralFeeUsd).toBe(0.72);
    expect(cmp.defaultFreeShipping.fbtFulfillmentTotalUsd).toBe(4.7);
    expect(cmp.defaultFreeShipping.netAfterFeesUsd).toBe(6.58);

    expect(cmp.optedOutUnder30.buyerPaysTotalUsd).toBe(17.99);
    expect(cmp.optedOutUnder30.referralFeeUsd).toBe(1.08);
    expect(cmp.optedOutUnder30.fbtReimbursementTotalUsd).toBe(0.75);
    expect(cmp.optedOutUnder30.netAfterFeesUsd).toBe(6.97);
    expect(cmp.sellerNetDeltaOptOutMinusDefaultUsd).toBe(0.39);
  });
});

describe("calcLiveAuctionMargin", () => {
  it("proves referral fee is identical when buyer total payment is equal (free shipping vs. buyer-paid shipping)", () => {
    const buyerPaid = calcLiveAuctionMargin({
      winningBidUsd: 15,
      buyerShippingUsd: 5.09,
      sellerShippingCostUsd: 5.09,
      referralRate: liveAuctionRules.standardUsRate,
    });
    const freeShipHigherBid = calcLiveAuctionMargin({
      winningBidUsd: 20.09,
      buyerShippingUsd: 0,
      sellerShippingCostUsd: 5.09,
      referralRate: liveAuctionRules.standardUsRate,
    });
    expect(buyerPaid.referralFeeBaseUsd).toBe(20.09);
    expect(buyerPaid.referralFeeUsd).toBe(freeShipHigherBid.referralFeeUsd);
    expect(buyerPaid.netBeforeCogsUsd).toBe(freeShipHigherBid.netBeforeCogsUsd);
  });

  it("compares Q4 4% New Auction Seller rate vs. 6% standard post-Dec 31 rate", () => {
    const q4 = calcLiveAuctionMargin({
      winningBidUsd: 25,
      buyerShippingUsd: 5.09,
      sellerShippingCostUsd: 5.09,
      referralRate: liveAuctionRules.newAuctionSellerRate,
    });
    const postDec31 = calcLiveAuctionMargin({
      winningBidUsd: 25,
      buyerShippingUsd: 5.09,
      sellerShippingCostUsd: 5.09,
      referralRate: liveAuctionRules.standardUsRate,
    });
    expect(q4.referralFeeUsd).toBe(1.2);
    expect(postDec31.referralFeeUsd).toBe(1.81);
    expect(Number((q4.netBeforeCogsUsd - postDec31.netBeforeCogsUsd).toFixed(2))).toBe(0.61);
  });
});

describe("calcDiscountAndShippingFeeImpact", () => {
  it("lowers referral fee base for seller-funded discounts but NOT for platform-funded vouchers", () => {
    const sellerCoupon = calcDiscountAndShippingFeeImpact({
      label: "Seller-funded $5 coupon",
      listPriceUsd: 35,
      sellerDiscountUsd: 5,
      sellerShippingCostUsd: 5.09,
    });
    const platformCoupon = calcDiscountAndShippingFeeImpact({
      label: "Platform-funded $5 voucher",
      listPriceUsd: 35,
      platformDiscountUsd: 5,
      sellerShippingCostUsd: 5.09,
    });
    expect(sellerCoupon.customerPaymentPreTaxUsd).toBe(30);
    expect(sellerCoupon.referralFeeBaseUsd).toBe(30);
    expect(sellerCoupon.referralFeeUsd).toBe(1.8);

    expect(platformCoupon.customerPaymentPreTaxUsd).toBe(30);
    expect(platformCoupon.referralFeeBaseUsd).toBe(35);
    expect(platformCoupon.referralFeeUsd).toBe(2.1);
    // Seller keeps $4.70 more when TikTok funds the $5 voucher instead of the seller
    expect(Number((platformCoupon.netBeforeCogsUsd - sellerCoupon.netBeforeCogsUsd).toFixed(2))).toBe(4.7);
  });
});

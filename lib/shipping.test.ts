import { describe, expect, it } from "vitest";
import { compareLowTicketShipping, compareSellerShippedWithFbt, compareShippingInversion, keptAfterShipping, priceToKeep, shippingExample, shippingInversionExample } from "./shipping";

describe("shipping fee profit math", () => {
  it("counts buyer-paid shipping in the referral fee base, not seller carrier cost", () => {
    const lowCarrier = keptAfterShipping({ price: 20, shippingCost: 5, buyerShippingCharge: 6 });
    const highCarrier = keptAfterShipping({ price: 20, shippingCost: 9, buyerShippingCharge: 6 });
    expect(lowCarrier.collected).toBe(26);
    expect(lowCarrier.referralFee).toBe(1.56);
    expect(highCarrier.referralFee).toBe(lowCarrier.referralFee);
    expect(highCarrier.kept).toBe(15.44);
  });

  it("keeps the existing worked example and FBT comparison intact", () => {
    const buyerPaid = keptAfterShipping({
      price: shippingExample.price,
      shippingCost: shippingExample.carrierCost,
      buyerShippingCharge: shippingExample.buyerShippingCharge,
    });
    expect(buyerPaid.collected).toBe(33.98);
    expect(buyerPaid.referralFee).toBe(2.04);
    expect(buyerPaid.kept).toBe(27.14);
    expect(priceToKeep(buyerPaid.kept, shippingExample.carrierCost)).toBe(33.98);

    const fbt = compareSellerShippedWithFbt();
    expect(fbt.sellerShipped.kept).toBeGreaterThan(0);
    expect(fbt.fbt.kept).toBeGreaterThan(0);
  });

  it("models buyer shipping vs actual carrier cost inversion and rebalancing", () => {
    const result = compareShippingInversion(shippingInversionExample);
    expect(result.shippingCut).toBe(2.5);
    expect(result.offsetPrice).toBe(22.5);
    expect(result.currentShortfall).toBe(2.5);
    expect(result.loweredShortfall).toBe(5);

    // A: $20.00 + $6.00 shipping, $8.50 actual carrier cost -> 6% of $26.00 = $1.56 referral fee -> $15.94 kept
    expect(result.current).toEqual({ collected: 26, referralFee: 1.56, shippingCost: 8.5, kept: 15.94 });

    // B: $22.50 + $3.50 shipping -> same $26.00 buyer total -> identical referral fee and kept amount
    expect(result.rebalanced).toEqual({ collected: 26, referralFee: 1.56, shippingCost: 8.5, kept: 15.94 });

    // C: $20.00 + $3.50 shipping -> $23.50 buyer total -> $1.41 referral fee ($0.15 lower), $13.59 kept ($2.35 lower)
    expect(result.cutOnly).toEqual({ collected: 23.5, referralFee: 1.41, shippingCost: 8.5, kept: 13.59 });
    expect(result.cutOnlyReferralDiff).toBe(0.15);
    expect(result.cutOnlyKeptDrop).toBe(2.35);
  });
});


describe("compareLowTicketShipping", () => {
  it("produces the exact same referral fee and net when buyer total is unchanged ($15.00)", () => {
    const { freeShipping, sameTotalBuyerPaid, unchangedPricePlusShipping } = compareLowTicketShipping(0.06);
    expect(freeShipping.collected).toBe(15);
    expect(sameTotalBuyerPaid.collected).toBe(15);
    expect(freeShipping.referralFee).toBe(0.9);
    expect(sameTotalBuyerPaid.referralFee).toBe(0.9);
    expect(freeShipping.net).toBe(3);
    expect(sameTotalBuyerPaid.net).toBe(3);
    expect(unchangedPricePlusShipping.collected).toBe(18.99);
    expect(unchangedPricePlusShipping.referralFee).toBe(1.14);
    expect(unchangedPricePlusShipping.net).toBe(6.75);
  });

  it("supports the Q4 LIVE Auction 4% rate as a parameter", () => {
    const res = keptAfterShipping({ price: 15, shippingCost: 3.99, referralRate: 0.04 });
    expect(res.referralFee).toBe(0.6);
    expect(res.kept).toBe(10.41);
  });
});

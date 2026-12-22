import { describe, expect, it } from "vitest";
import { compareLowTicketShipping, keptAfterShipping } from "./shipping";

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

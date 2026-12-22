import { describe, expect, it } from "vitest";
import { calcBreakEven, calcCacPayback, highCacIllustrativeScenario, tiktokBreakEvenExample } from "./breakEven";

describe("calcBreakEven", () => {
  it("computes TikTok Shop 6% baseline break-even ROAS and max CAC", () => {
    const res = calcBreakEven(tiktokBreakEvenExample);
    expect(res.platformFee).toBe(1.8);
    expect(res.contributionMargin).toBe(15.19);
    expect(res.maxCac).toBe(15.19);
    expect(res.breakEvenRoas).toBe(1.97);
  });

  it("computes the $23 AOV / $50 CAC illustrative payback scenario", () => {
    const unit = calcBreakEven({
      price: highCacIllustrativeScenario.price,
      productCost: highCacIllustrativeScenario.productCost,
      shippingCost: highCacIllustrativeScenario.shippingCost,
      feeRate: highCacIllustrativeScenario.examplePaymentFeeRate,
    });
    expect(unit.platformFee).toBe(0.69);
    expect(unit.contributionMargin).toBe(11.81);
    const payback = calcCacPayback(unit.contributionMargin, highCacIllustrativeScenario.cac);
    expect(payback.firstOrderNet).toBe(-38.19);
    expect(payback.ordersToBreakEven).toBe(5);
  });

  it("returns null breakEvenRoas when contribution margin is non-positive", () => {
    const unit = calcBreakEven({ price: 10, productCost: 8, shippingCost: 3, feeRate: 0.06 });
    expect(unit.contributionMargin).toBe(-1.6);
    expect(unit.breakEvenRoas).toBeNull();
  });
});

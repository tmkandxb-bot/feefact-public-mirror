import { describe, expect, it } from "vitest";
import { amazonDimensionalWeightOz, amazonFba, amazonReferralCategories, amazonStandardSizeTier, calcAmazonCouponFee, calcAmazonReferralFee, calcAmazonRefundAdminFee, compareFeeStacks } from "./amazon";

const category = (name: string) => amazonReferralCategories.find(entry => entry.category === name)!;

describe("calcAmazonReferralFee", () => {
  it("applies the category rate", () => {
    expect(calcAmazonReferralFee(29.99, category("Home and Kitchen"))).toBe(4.5);
    expect(calcAmazonReferralFee(29.99, category("Consumer Electronics"))).toBe(2.4);
  });
  it("applies the price thresholds", () => {
    const clothing = category("Clothing and Accessories");
    expect([15, 15.01, 20, 20.01].map(price => clothing.rateAt(price))).toEqual([0.05, 0.1, 0.1, 0.17]);
    const beauty = category("Beauty, Health, and Personal Care");
    expect([10, 10.01].map(price => beauty.rateAt(price))).toEqual([0.08, 0.15]);
  });
  it("applies the $0.30 minimum", () => {
    expect(calcAmazonReferralFee(1.5, category("Home and Kitchen"))).toBe(0.3);
  });
  it("rejects invalid prices", () => {
    expect(() => calcAmazonReferralFee(-1, category("Home and Kitchen"))).toThrow(RangeError);
  });
});

describe("calcAmazonRefundAdminFee", () => {
  it("is the lesser of $5 or 20% of the referral fee", () => {
    // Amazon's own example: $10.00 at 15% is a $1.50 referral fee and a $0.30 administration fee.
    expect(calcAmazonRefundAdminFee(1.5)).toBe(0.3);
    expect(calcAmazonRefundAdminFee(40)).toBe(5);
  });
});

describe("compareFeeStacks", () => {
  it("matches the published rates on the page example", () => {
    const { tiktok, amazon, difference } = compareFeeStacks();
    expect(tiktok).toEqual({ referral: 1.8, fulfillment: 4.7, total: 6.5, kept: 23.49, refundAdmin: 0.36 });
    expect(amazon).toEqual({ referral: 4.5, referralRate: 0.15, fulfillment: 4.48, surcharge: 0.16, total: 9.14, kept: 20.85, refundAdmin: 0.9 });
    expect(difference).toBe(2.64);
  });
  it("uses the holiday peak FBA card", () => {
    expect(amazonFba.examplePeriod).toBe("peak2026");
  });
});

describe("amazonDimensionalWeightOz", () => {
  it("divides the package volume in cubic inches by 139 to get pounds", () => {
    expect(amazonDimensionalWeightOz([9, 6, 1])).toBeCloseTo(6.22, 2);
    expect(amazonDimensionalWeightOz([6.3, 6.2, 4.8]) / 16).toBeCloseTo(1.3, 1);
    expect(amazonDimensionalWeightOz([16.6, 13.3, 7.7]) / 16).toBeCloseTo(12.2, 1);
  });

  it("refuses an example whose dimensional weight is above its unit weight", () => {
    expect(() => compareFeeStacks({ price: 29.99, weightOz: 12, packagedIn: [12, 10, 4], amazonCategory: "Home and Kitchen", fbaTier: { sizeTier: "Large standard", weight: "8+ to 12 oz" } } as never)).toThrow(RangeError);
  });
});

describe("amazonStandardSizeTier", () => {
  it("puts the worked example in large standard because its shortest side is over 0.75 inch", () => {
    expect(amazonStandardSizeTier(12, [9, 6, 1])).toBe("Large standard");
    expect(amazonStandardSizeTier(12, [9, 6, 0.75])).toBe("Small standard");
  });

  it("applies the weight and side limits of both tiers in any side order", () => {
    expect(amazonStandardSizeTier(16, [0.75, 15, 12])).toBe("Small standard");
    expect(amazonStandardSizeTier(16.1, [15, 12, 0.75])).toBe("Large standard");
    expect(amazonStandardSizeTier(320, [18, 14, 8])).toBe("Large standard");
    expect(amazonStandardSizeTier(12, [18.5, 6, 1])).toBeUndefined();
    expect(amazonStandardSizeTier(321, [9, 6, 1])).toBeUndefined();
  });
});

describe("calcAmazonCouponFee", () => {
  it("charges $5 upfront plus 2.5% of redeemed coupon sales", () => {
    expect(calcAmazonCouponFee(0)).toEqual({ upfront: 5, variable: 0, total: 5, capped: false });
    expect(calcAmazonCouponFee(2500)).toEqual({ upfront: 5, variable: 62.5, total: 67.5, capped: false });
  });

  it("caps the variable coupon fee at $2,000", () => {
    expect(calcAmazonCouponFee(100_000)).toEqual({ upfront: 5, variable: 2000, total: 2005, capped: true });
  });

  it("rejects invalid sales inputs", () => {
    expect(() => calcAmazonCouponFee(-10)).toThrow(RangeError);
  });
});

import { describe, expect, it } from "vitest";
import { euNewSellerRule, euTiers, newSellerSaving, usNewSellerPromo } from "./newSeller";

describe("newSellerSaving", () => {
  it("matches the official EU tiers and US 3% new-seller promo", () => {
    expect(euTiers.map(({ rate, days, countries }) => [rate, days, countries.length])).toEqual([[0.04, 60, 5], [0.02, 90, 8]]);
    expect(usNewSellerPromo.rate).toBe(0.03);
    expect(usNewSellerPromo.days).toBe(30);
    expect(usNewSellerPromo.firstOrderWindowDays).toBe(60);
    expect(usNewSellerPromo.endDate).toBeNull();
    expect(euNewSellerRule.polandElectronicsRate).toBe(0.05);
  });
  it.each([[35, 0.04, 1.4, 3.15, 1.75], [35, 0.02, 0.7, 3.15, 2.45], [100, 0.04, 4, 9, 5]])("order %s at %s", (order, rate, fee, standardFee, saving) => {
    expect(newSellerSaving(order, rate)).toEqual({ fee, standardFee, saving });
  });
  it("computes US 3% new-seller savings against the 6% standard rate", () => {
    expect(newSellerSaving(35, usNewSellerPromo.rate, usNewSellerPromo.standardRate)).toEqual({ fee: 1.05, standardFee: 2.1, saving: 1.05 });
    expect(newSellerSaving(100, usNewSellerPromo.rate, usNewSellerPromo.standardRate)).toEqual({ fee: 3, standardFee: 6, saving: 3 });
  });
  it("rejects invalid input", () => {
    expect(() => newSellerSaving(-1, 0.04)).toThrow(RangeError);
  });
});

import { describe, expect, it } from "vitest";
import { euTiers, newSellerSaving } from "./newSeller";

describe("newSellerSaving", () => {
  it("matches the official EU tiers", () => {
    expect(euTiers.map(({ rate, days, countries }) => [rate, days, countries.length])).toEqual([[0.04, 60, 5], [0.02, 90, 8]]);
  });
  it.each([[35, 0.04, 1.4, 3.15, 1.75], [35, 0.02, 0.7, 3.15, 2.45], [100, 0.04, 4, 9, 5]])("order %s at %s", (order, rate, fee, standardFee, saving) => {
    expect(newSellerSaving(order, rate)).toEqual({ fee, standardFee, saving });
  });
  it("rejects invalid input", () => {
    expect(() => newSellerSaving(-1, 0.04)).toThrow(RangeError);
  });
});

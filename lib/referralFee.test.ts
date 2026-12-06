import { describe, expect, it } from "vitest";
import { rates } from "./feeChanges";
import { exceptions, referralFee, standardCategories, topLevelCategoryCount } from "./referralFee";

describe("referralFee", () => {
  it("covers the 27 top-level categories of the official table", () => {
    expect([standardCategories.length, exceptions.length, topLevelCategoryCount]).toEqual([25, 2, 27]);
  });
  it.each([[50, 0.06, undefined, 3], [50, 0.05, undefined, 2.5], [3000, 0.06, 3000, 180], [5000, 0.06, 3000, 238], [4000, 0.06, 3000, 209], [12000, 0.05, 4500, 442.5], [15000, 0.06, undefined, 900]])("base %s at %s threshold %s", (base, rate, threshold, fee) => {
    expect(referralFee(base, rate, threshold)).toBe(fee);
  });
  it("uses only published US rates", () => {
    expect(exceptions.map(row => row.rate)).toEqual([rates.us.jewelryAndPreOwned, rates.us.jewelryAndPreOwned]);
  });
  it("rejects invalid input", () => {
    expect(() => referralFee(-1, 0.06)).toThrow(RangeError);
  });
});

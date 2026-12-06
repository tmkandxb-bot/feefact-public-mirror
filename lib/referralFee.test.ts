import { describe, expect, it } from "vitest";
import { rates } from "./feeChanges";
import { exceptions, referralFee, standardCategories, topLevelCategoryCount } from "./referralFee";

describe("referralFee", () => {
  it("covers the 27 top-level categories of the official table", () => {
    expect([standardCategories.length, exceptions.length, topLevelCategoryCount]).toEqual([24, 3, 27]);
  });
  it.each([[50, 0.06, false, 3], [50, 0.05, false, 2.5], [10000, 0.06, true, 600], [15000, 0.06, true, 750], [25000, 0.05, true, 950], [25000, 0.06, false, 1500]])("base %s at %s tiered %s", (base, rate, tiered, fee) => {
    expect(referralFee(base, rate, tiered)).toBe(fee);
  });
  it("uses only published US rates", () => {
    expect(exceptions.map(row => row.rate)).toEqual([rates.us.jewelryAndPreOwned, rates.us.standard, rates.us.jewelryAndPreOwned]);
  });
  it("rejects invalid input", () => {
    expect(() => referralFee(-1, 0.06)).toThrow(RangeError);
  });
});

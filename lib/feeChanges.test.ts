import { describe, expect, it } from "vitest";
import { changes, examples, feeAtRates, highValueFee, highValuePromo, highValueThresholds, rates, sources } from "./feeChanges";

describe("fee change log", () => {
  it("cites a source for every Official entry", () => {
    for (const entry of changes) {
      if (entry.status === "Official") expect(entry.source && sources[entry.source]).toBeTruthy();
      else expect(entry.source).toBeUndefined();
    }
  });

  it("logs the seller-reported 8% claim separately from the published rate", () => {
    expect(changes.filter(entry => entry.status === "Reported")).toEqual([{
      date: "Aug 4, 2026",
      market: "US",
      change: "Some sellers report referral fees rising to 8% for most non-food categories from August 4, 2026. TikTok's published category table still shows 6% (last verified December 6, 2026); unconfirmed — reported, not official.",
      status: "Reported",
      reportedSource: {
        label: "Delzonic 2026-08-28",
        url: "https://delzonic.com/blogs/tiktok-shop-fee-increase-2026/",
      },
    }]);
    expect(rates.us.standard).toBe(0.06);
  });

  it("works the page examples to the cent", () => {
    expect(feeAtRates(examples.usOrder, [rates.us.standard, rates.us.jewelryAndPreOwned])).toEqual([2.1, 1.75]);
    expect(feeAtRates(examples.auctionOrder, [rates.us.standard, rates.auction.newSeller, rates.auction.existingSellerHighValue])).toEqual([36, 24, 18]);
    expect(feeAtRates(examples.euOrder, [rates.eu.standard, rates.eu.newSellerTierOne, rates.eu.newSellerTierTwo])).toEqual([9, 4, 2]);
  });
  it("charges 2.9% only on the part above the category threshold (official examples)", () => {
    expect(highValuePromo.categories).toHaveLength(16);
    expect(highValueThresholds).toEqual([1500, 3000, 4500]);
    expect(highValueFee(5000, 0.06, 3000)).toBe(238);
    expect(highValueFee(4000, 0.06, 3000)).toBe(209);
    expect(highValueFee(3000, 0.06, 3000)).toBe(180);
    expect(() => highValueFee(-1, 0.06, 3000)).toThrow(RangeError);
  });
});

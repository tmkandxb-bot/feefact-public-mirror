import { describe, expect, it } from "vitest";
import {
  calcEuDdpOrder,
  calcEuFixedCharges,
  compareMultiLineImpact,
  euCustomsOfficial,
  euDdpExample,
  formatEur,
  solveAllInPriceForTargetProfit,
} from "./euDdp";

describe("EU DDP customs & VAT profit impact", () => {
  it("applies EUR 3 duty + EUR 2 UHF = EUR 5 per line for <= EUR 150 consignments", () => {
    expect(calcEuFixedCharges({ intrinsicValueEur: 35, declarationLines: 1 })).toEqual({
      appliesFlatDuty: true,
      declarationLines: 1,
      temporaryDutyEur: 3,
      uhfEur: 2,
      totalFixedEur: 5,
    });
    expect(calcEuFixedCharges({ intrinsicValueEur: 150, declarationLines: 3 })).toEqual({
      appliesFlatDuty: true,
      declarationLines: 3,
      temporaryDutyEur: 9,
      uhfEur: 6,
      totalFixedEur: 15,
    });
  });

  it("drops the EUR 3 flat duty above EUR 150 while retaining the EUR 2/line UHF", () => {
    expect(calcEuFixedCharges({ intrinsicValueEur: 150.01, declarationLines: 2 })).toEqual({
      appliesFlatDuty: false,
      declarationLines: 2,
      temporaryDutyEur: 0,
      uhfEur: 4,
      totalFixedEur: 4,
    });
  });

  it("rejects invalid intrinsic value or line counts", () => {
    expect(() => calcEuFixedCharges({ intrinsicValueEur: -1, declarationLines: 1 })).toThrow(RangeError);
    expect(() => calcEuFixedCharges({ intrinsicValueEur: 50, declarationLines: 0 })).toThrow(RangeError);
    expect(() => calcEuFixedCharges({ intrinsicValueEur: 50, declarationLines: 1.5 })).toThrow(RangeError);
  });

  it("models the worked example: uncollected DDP vs checkout-collected IOSS/DDP", () => {
    const uncollected = calcEuDdpOrder({
      itemPriceEur: euDdpExample.itemPriceEur,
      shippingChargeToBuyerEur: 0,
      actualShippingCostEur: euDdpExample.actualShippingCostEur,
      cogsEur: euDdpExample.cogsEur,
      declarationLines: 1,
      vatRate: euDdpExample.vatRate,
      paymentFeeRate: euDdpExample.paymentFeeRate,
      carrierDdpFeeEur: euDdpExample.carrierDdpFeeEur,
      mode: "uncollected",
    });

    // Buyer pays €35.00; VAT base = 35 + 8 + 5 = €48.00; 19% VAT = €9.12; payment fee = €1.05;
    // out-of-pocket customs = 5 + 9.12 + 1.50 = €15.62; net profit = 35 - 12 - 8 - 1.05 - 15.62 = -€1.67
    expect(uncollected.buyerPaidEur).toBe(35);
    expect(uncollected.vatTaxableBaseEur).toBe(48);
    expect(uncollected.vatEur).toBe(9.12);
    expect(uncollected.paymentFeeEur).toBe(1.05);
    expect(uncollected.sellerOutOfPocketCustomsEur).toBe(15.62);
    expect(uncollected.netProfitEur).toBe(-1.67);

    const collected = calcEuDdpOrder({
      itemPriceEur: euDdpExample.itemPriceEur,
      shippingChargeToBuyerEur: euDdpExample.buyerShippingChargeEur,
      actualShippingCostEur: euDdpExample.actualShippingCostEur,
      cogsEur: euDdpExample.cogsEur,
      declarationLines: 1,
      vatRate: euDdpExample.vatRate,
      paymentFeeRate: euDdpExample.paymentFeeRate,
      carrierDdpFeeEur: euDdpExample.carrierDdpFeeEur,
      mode: "collected",
    });

    // Buyer pays 35 + 8 + 5 + 9.12 = €57.12; payment fee 3% = €1.71;
    // net profit = 35 + 8 - 12 - 8 - 1.71 - 1.50 = €19.79
    expect(collected.buyerPaidEur).toBe(57.12);
    expect(collected.vatEur).toBe(9.12);
    expect(collected.paymentFeeEur).toBe(1.71);
    expect(collected.netProfitEur).toBe(19.79);
  });

  it("solves for the all-in sticker price that matches collected-checkout profit", () => {
    const targetNetProfitEur = 19.79;
    const allInPrice = solveAllInPriceForTargetProfit({
      targetNetProfitEur,
      actualShippingCostEur: euDdpExample.actualShippingCostEur,
      cogsEur: euDdpExample.cogsEur,
      declarationLines: 1,
      vatRate: euDdpExample.vatRate,
      paymentFeeRate: euDdpExample.paymentFeeRate,
      carrierDdpFeeEur: euDdpExample.carrierDdpFeeEur,
    });

    const verified = calcEuDdpOrder({
      itemPriceEur: allInPrice,
      shippingChargeToBuyerEur: 0,
      actualShippingCostEur: euDdpExample.actualShippingCostEur,
      cogsEur: euDdpExample.cogsEur,
      declarationLines: 1,
      vatRate: euDdpExample.vatRate,
      paymentFeeRate: euDdpExample.paymentFeeRate,
      carrierDdpFeeEur: euDdpExample.carrierDdpFeeEur,
      mode: "uncollected",
    });

    // Exact solution is EUR 62.5128...; rounding down to EUR 62.51 would net
    // EUR 19.78 after per-line VAT/payment rounding, so the price rounds up.
    expect(allInPrice).toBe(62.52);
    expect(verified.netProfitEur).toBe(targetNetProfitEur);
  });

  it("shows step-function profit erosion across 1, 2, and 3 declaration lines", () => {
    const rows = compareMultiLineImpact({
      itemPriceEur: euDdpExample.multiLineOrderPriceEur,
      shippingChargeToBuyerEur: 0,
      actualShippingCostEur: euDdpExample.actualShippingCostEur,
      cogsEur: euDdpExample.multiLineCogsEur,
      vatRate: euDdpExample.vatRate,
      paymentFeeRate: euDdpExample.paymentFeeRate,
      carrierDdpFeeEur: euDdpExample.carrierDdpFeeEur,
    });

    expect(rows.map((r) => r.euFixed.totalFixedEur)).toEqual([5, 10, 15]);
    // Each extra line adds €5 fixed charge + €0.95 VAT (19% of €5) = €5.95 extra out-of-pocket cost
    expect(Number((rows[0].netProfitEur - rows[1].netProfitEur).toFixed(2))).toBe(5.95);
    expect(Number((rows[1].netProfitEur - rows[2].netProfitEur).toFixed(2))).toBe(5.95);
  });

  it("formats positive and negative euro amounts cleanly", () => {
    expect(formatEur(19.79)).toBe("€19.79");
    expect(formatEur(-1.67)).toBe("-€1.67");
    expect(euCustomsOfficial.combinedLowValueFixedPerItemEur).toBe(5);
  });
});

import { fbtFeePerUnit } from "./fbt";

const roundCents = (amount: number) => Math.round(Number((amount * 100).toPrecision(15))) / 100;

// Verified TikTok Shop US baseline referral fee.
export const referralRates = { verified: 0.06 } as const;

// Everything in `shippingExample` is an illustration, not a published rate.
export const shippingExample = {
  price: 29.99,
  carrierCost: 4.8,
  buyerShippingCharge: 3.99,
  productCost: 10,
  affiliateRate: 0.1,
  itemWeightOz: 12,
  pricePoints: [9.99, 19.99, 29.99, 49.99],
  orderVolume: 500,
} as const;

// Illustrative Example only (not published TikTok Shop rates or policy thresholds):
// buyer shipping is below actual carrier cost, compared against two ways of lowering buyer shipping.
export const shippingInversionExample = {
  price: 20,
  buyerShippingCharge: 6,
  loweredShippingCharge: 3.5,
  actualCarrierCost: 8.5,
  referralRate: referralRates.verified,
} as const;

/** What is left of one order after the referral fee and the shipping or fulfillment cost, before product cost. Assumes no platform discount or tax. */
export function keptAfterShipping({ price, shippingCost, buyerShippingCharge = 0, referralRate = referralRates.verified }: { price: number; shippingCost: number; buyerShippingCharge?: number; referralRate?: number }) {
  const collected = roundCents(price + buyerShippingCharge);
  // US referral fee base = customer payment + platform discount − tax, which includes buyer-paid shipping.
  const referralFee = roundCents(collected * referralRate);
  return { collected, referralFee, shippingCost, kept: roundCents(collected - referralFee - shippingCost) };
}

/** Item price that keeps `targetKept` when the seller absorbs shipping (no separate buyer shipping charge), so the referral fee applies to the item price. */
export function priceToKeep(targetKept: number, shippingCost: number, referralRate: number = referralRates.verified) {
  return roundCents((targetKept + shippingCost) / (1 - referralRate));
}

/** Seller-shipped (example carrier cost) vs FBT for the same single-unit order. */
export function compareSellerShippedWithFbt({ price, carrierCost, itemWeightOz } = shippingExample) {
  const fbtFee = fbtFeePerUnit(itemWeightOz / 16);
  if (fbtFee === undefined) throw new RangeError("Item is above the FBT weight limit.");
  const sellerShipped = keptAfterShipping({ price, shippingCost: carrierCost });
  const fbt = keptAfterShipping({ price, shippingCost: fbtFee });
  return { sellerShipped, fbt, difference: roundCents(fbt.kept - sellerShipped.kept) };
}

/**
 * Illustrative comparison when buyer-paid shipping is below actual carrier cost:
 * A) Current setup (cost-inverted shipping),
 * B) Lower buyer shipping + raise item price by the same amount (buyer total unchanged),
 * C) Lower buyer shipping while keeping item price unchanged (buyer total drops).
 * Derived from the official US referral fee formula; assumes no platform discount or tax.
 */
export function compareShippingInversion({
  price,
  buyerShippingCharge,
  loweredShippingCharge,
  actualCarrierCost,
  referralRate = referralRates.verified,
}: {
  price: number;
  buyerShippingCharge: number;
  loweredShippingCharge: number;
  actualCarrierCost: number;
  referralRate?: number;
} = shippingInversionExample) {
  const shippingCut = roundCents(buyerShippingCharge - loweredShippingCharge);
  const offsetPrice = roundCents(price + shippingCut);
  const current = keptAfterShipping({ price, shippingCost: actualCarrierCost, buyerShippingCharge, referralRate });
  const rebalanced = keptAfterShipping({ price: offsetPrice, shippingCost: actualCarrierCost, buyerShippingCharge: loweredShippingCharge, referralRate });
  const cutOnly = keptAfterShipping({ price, shippingCost: actualCarrierCost, buyerShippingCharge: loweredShippingCharge, referralRate });
  return {
    shippingCut,
    offsetPrice,
    currentShortfall: roundCents(actualCarrierCost - buyerShippingCharge),
    loweredShortfall: roundCents(actualCarrierCost - loweredShippingCharge),
    current,
    rebalanced,
    cutOnly,
    cutOnlyKeptDrop: roundCents(current.kept - cutOnly.kept),
    cutOnlyReferralDiff: roundCents(current.referralFee - cutOnly.referralFee),
  };
}

export const liveAuctionPolicy = {
  window: "October 1, 2026 – December 31, 2026 (PT)",
  newAuctionSellerRate: 0.04,
  qualifyingExistingSellerRate: 0.03,
  weeklyGmvCap: 400_000,
  sourceUrl: "https://seller-us.tiktok.com/university/essay?knowledge_id=6219480922474258",
  sourceUpdated: "December 4, 2026",
  guidelinesUrl: "https://seller-us.tiktok.com/university/essay?knowledge_id=6110392477746958",
  fairPricingUrl: "https://seller-us.tiktok.com/university/essay?knowledge_id=8519326693148462",
} as const;

// Illustrative low-ticket scenario ($15 order, ~$3 thin margin) for comparing free shipping vs buyer-paid shipping.
export const lowTicketAuctionExample = {
  freeShippingPrice: 15.0,
  sameTotalBuyerPaidPrice: 11.01,
  buyerShippingCharge: 3.99,
  carrierCost: 3.99,
  productCost: 7.11,
} as const;

export function compareLowTicketShipping(referralRate: number = referralRates.verified) {
  const { freeShippingPrice, sameTotalBuyerPaidPrice, buyerShippingCharge, carrierCost, productCost } = lowTicketAuctionExample;
  const freeShipping = keptAfterShipping({ price: freeShippingPrice, shippingCost: carrierCost, referralRate });
  const sameTotalBuyerPaid = keptAfterShipping({ price: sameTotalBuyerPaidPrice, shippingCost: carrierCost, buyerShippingCharge, referralRate });
  const unchangedPricePlusShipping = keptAfterShipping({ price: freeShippingPrice, shippingCost: carrierCost, buyerShippingCharge, referralRate });
  const net = (kept: number) => roundCents(kept - productCost);
  return {
    freeShipping: { ...freeShipping, net: net(freeShipping.kept) },
    sameTotalBuyerPaid: { ...sameTotalBuyerPaid, net: net(sameTotalBuyerPaid.kept) },
    unchangedPricePlusShipping: { ...unchangedPricePlusShipping, net: net(unchangedPricePlusShipping.kept) },
  };
}

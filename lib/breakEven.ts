const roundCents = (amount: number) => Math.round(Number((amount * 100).toPrecision(15))) / 100;

export interface BreakEvenInput {
  price: number;
  productCost: number;
  shippingCost: number;
  feeRate: number;
  otherOrderCost?: number;
}

export function calcBreakEven({ price, productCost, shippingCost, feeRate, otherOrderCost = 0 }: BreakEvenInput) {
  if (![price, productCost, shippingCost, feeRate, otherOrderCost].every(v => Number.isFinite(v) && v >= 0) || price === 0) {
    throw new RangeError("Inputs must be finite non-negative numbers and price must be > 0.");
  }
  const platformFee = roundCents(price * feeRate);
  const contributionMargin = roundCents(price - platformFee - productCost - shippingCost - otherOrderCost);
  const breakEvenRoas = contributionMargin > 0 ? roundCents(price / contributionMargin) : null;
  return {
    price,
    platformFee,
    contributionMargin,
    contributionMarginRate: contributionMargin / price,
    maxCac: contributionMargin,
    breakEvenRoas,
  };
}

export function calcCacPayback(contributionMargin: number, cac: number) {
  if (!Number.isFinite(contributionMargin) || !Number.isFinite(cac) || cac < 0) {
    throw new RangeError("Contribution margin and CAC must be finite numbers (CAC >= 0).");
  }
  const firstOrderNet = roundCents(contributionMargin - cac);
  const ordersToBreakEven = contributionMargin > 0 ? Math.ceil(cac / contributionMargin) : null;
  return { firstOrderNet, ordersToBreakEven };
}

// Illustrative TikTok Shop US example (6% verified baseline referral fee)
export const tiktokBreakEvenExample = {
  price: 29.99,
  productCost: 8.5,
  shippingCost: 4.5,
  feeRate: 0.06,
} as const;

// Illustrative cross-channel scenario ($23 AOV, $50 Meta CAC — not a TikTok Shop rate)
export const highCacIllustrativeScenario = {
  price: 23.0,
  productCost: 6.0,
  shippingCost: 4.5,
  examplePaymentFeeRate: 0.03,
  cac: 50.0,
} as const;

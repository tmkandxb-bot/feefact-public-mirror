// New-seller commission rates. Every rate, day count and country is from the official page in
// `sources` (lib/feeChanges.ts) or `extraSources`. If no official page states a rate, it is left out.
import { rates } from "./feeChanges";

export { verifiedOn } from "./feeChanges";

export const extraSources = {
  usReferralUpdates: { title: "TikTok Shop US: Referral Fee Updates", url: "https://seller-us.tiktok.com/university/essay?knowledge_id=5982454398175018&lang=en" },
  usSignUp: { title: "TikTok Shop US seller sign-up page", url: "https://seller-us.tiktok.com/account/register" },
} as const;

const { eu, us } = rates;

export const usNewSellerPromo = {
  rate: 0.03,
  standardRate: us.standard,
  days: 30,
  firstOrderWindowDays: 60,
  endDate: null as string | null,
  eligibility: "30 days after your first order, if that first order is placed within 60 days of onboarding (no published end date)",
} as const;

export const euNewSellerRule = {
  since: "June 15, 2026",
  mission: "accept the Seller Center mission and list at least 5 in-stock products within 15 days",
  polandElectronicsRate: 0.05,
  polandElectronicsSince: "October 1, 2026",
} as const;

export const euTiers = [
  { rate: eu.newSellerTierOne, days: eu.newSellerTierOneDays, countries: ["France", "Germany", "Spain", "Italy", "Ireland"] },
  { rate: eu.newSellerTierTwo, days: eu.newSellerTierTwoDays, countries: ["Poland", "Netherlands", "Belgium", "Czechia", "Austria", "Greece", "Portugal", "Hungary"] },
] as const;

// Order values are illustrations, not published figures.
export const exampleOrders = [20, 35, 50, 100] as const;
export const monthlyExample = { order: 35, orders: 100 } as const;

const roundCents = (value: number) => Math.round(value * 100) / 100;

/** Commission on an order at a rate, and the saving against the standard rate. */
export function newSellerSaving(order: number, rate: number, standard: number = eu.standard) {
  if (![order, rate, standard].every(value => Number.isFinite(value) && value >= 0)) throw new RangeError("Order and rates must be finite non-negative numbers.");
  const fee = roundCents(order * rate);
  const standardFee = roundCents(order * standard);
  return { fee, standardFee, saving: roundCents(standardFee - fee) };
}

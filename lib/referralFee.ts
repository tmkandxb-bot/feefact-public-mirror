// US referral fee by category. Every category, rate and the fee-base formula is from the official
// page `sources.usReferral` (lib/feeChanges.ts), read on `verifiedOn`. If the page does not state it, it is left out.
import { rates } from "./feeChanges";

export { verifiedOn } from "./feeChanges";

const { us } = rates;

// Top-level categories where every listed sub-category is charged the standard rate.
export const standardCategories = [
  "Automotive & Motorcycle", "Baby & Maternity", "Beauty & Personal Care", "Books, Magazines & Audio",
  "Computers & Office Equipment", "Fashion Accessories", "Food & Beverages", "Furniture", "Health",
  "Home Improvement", "Home Supplies", "Household Appliances", "Kids' Fashion", "Kitchenware", "Luggage & Bags",
  "Menswear & Underwear", "Pet Supplies", "Phones & Electronics", "Shoes", "Sports & Outdoor",
  "Textiles & Soft Furnishings", "Tools & Hardware", "Toys & Hobbies", "Womenswear & Underwear",
] as const;

export const reducedJewelry = ["Diamond", "Gold", "Jade", "Platinum, Carat Gold", "Ruby, Sapphire & Emerald"] as const;

export const exceptions = [
  { category: "Jewelry Accessories & Derivatives", detail: `${reducedJewelry.join("; ")}. Its other sub-categories are charged the standard rate.`, rate: us.jewelryAndPreOwned, tiered: false },
  { category: "Collectibles", detail: "All four sub-categories.", rate: us.standard, tiered: true },
  { category: "Pre-Owned", detail: "All twelve sub-categories.", rate: us.jewelryAndPreOwned, tiered: true },
] as const;

export const topLevelCategoryCount = standardCategories.length + exceptions.length;

// Amounts below are illustrations, not published figures.
export const baseExample = { item: 48, shipping: 5, sellerCoupon: 3 } as const;
export const highValueSales = [500, 5000, 10000, 15000, 25000] as const;

const roundCents = (value: number) => Math.round(value * 100) / 100;

/** Referral fee on a fee base. With `tiered`, the part above the threshold is charged the high-value rate. */
export function referralFee(base: number, rate: number, tiered = false) {
  if (![base, rate].every(value => Number.isFinite(value) && value >= 0)) throw new RangeError("Base and rate must be finite non-negative numbers.");
  if (!tiered || base <= us.highValueThreshold) return roundCents(base * rate);
  return roundCents(us.highValueThreshold * rate + (base - us.highValueThreshold) * us.overTenThousand);
}

// US referral fee by category. Every category, rate and the fee-base formula is from the official
// page `sources.usReferral` (lib/feeChanges.ts), read on `verifiedOn`. If the page does not state it, it is left out.
import { highValueFee, rates } from "./feeChanges";

export { verifiedOn } from "./feeChanges";

const { us } = rates;

// Top-level categories where every listed sub-category is charged the standard rate.
export const standardCategories = [
  "Automotive & Motorcycle", "Baby & Maternity", "Beauty & Personal Care", "Books, Magazines & Audio", "Collectibles",
  "Computers & Office Equipment", "Fashion Accessories", "Food & Beverages", "Furniture", "Health",
  "Home Improvement", "Home Supplies", "Household Appliances", "Kids' Fashion", "Kitchenware", "Luggage & Bags",
  "Menswear & Underwear", "Pet Supplies", "Phones & Electronics", "Shoes", "Sports & Outdoor",
  "Textiles & Soft Furnishings", "Tools & Hardware", "Toys & Hobbies", "Womenswear & Underwear",
] as const;

export const reducedJewelry = ["Diamond", "Gold", "Jade", "Platinum, Carat Gold", "Ruby, Sapphire & Emerald"] as const;

export const exceptions = [
  { category: "Jewelry Accessories & Derivatives", detail: `${reducedJewelry.join("; ")}. Its other sub-categories are charged the standard rate.`, rate: us.jewelryAndPreOwned },
  { category: "Pre-Owned", detail: "All twelve sub-categories.", rate: us.jewelryAndPreOwned },
] as const;

export const topLevelCategoryCount = standardCategories.length + exceptions.length;

// Amounts below are illustrations, not published figures.
export const baseExample = { item: 48, shipping: 5, sellerCoupon: 3 } as const;
export const highValueSales = [1000, 3000, 5000, 10000, 15000] as const;

const roundCents = (value: number) => Math.round(value * 100) / 100;

/** Referral fee on a fee base. With `threshold`, the part above it is charged the high-value promotional rate. */
export function referralFee(base: number, rate: number, threshold?: number) {
  if (![base, rate].every(value => Number.isFinite(value) && value >= 0)) throw new RangeError("Base and rate must be finite non-negative numbers.");
  return threshold === undefined ? roundCents(base * rate) : highValueFee(base, rate, threshold);
}

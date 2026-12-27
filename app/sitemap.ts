import type { MetadataRoute } from "next";
import { bofuLongtailPages, bofuVerifiedOn } from "../lib/bofuLongtail";

const BASE_URL = "https://feefact.com";

// Every static route present on origin/main (7497786), including the routes merged
// from G-1223-2 (bofu seller pain points) and G-1223-7 (EU DDP customs/VAT).
const staticRoutes = [
  "/",
  "/fees/stripe/",
  "/eu-ddp-customs-vat-profit-impact/",
  "/how-to-check-tiktok-shop-settlement/",
  "/tiktok-shop-affiliate-commission/",
  "/tiktok-shop-break-even-roas/",
  "/tiktok-shop-fee-changes/",
  "/tiktok-shop-new-seller-referral-fee/",
  "/tiktok-shop-referral-fee/",
  "/tiktok-shop-refund-fee/",
  "/tiktok-shop-shipping-fees/",
  "/tiktok-shop-smart-promotion-fee/",
  "/tiktok-shop-vs-amazon-fees/",
  "/tools/batch-sku-profit/",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${bofuVerifiedOn}T00:00:00Z`);
  const baseEntries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${BASE_URL}${route}`,
    lastModified,
  }));
  const bofuEntries: MetadataRoute.Sitemap = bofuLongtailPages.map((page) => ({
    url: page.canonical,
    lastModified,
  }));
  return [...baseEntries, ...bofuEntries];
}

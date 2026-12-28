import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");

const EU_DDP = "/eu-ddp-customs-vat-profit-impact";
const EU_DDP_SLASH = "/eu-ddp-customs-vat-profit-impact/";
const RESOURCE_PAGES = [
  {
    file: "deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html",
    canonical: "https://feefact.com/tiktok-shop-cross-border-seller-fees/",
    path: "/tiktok-shop-cross-border-seller-fees/",
  },
  {
    file: "deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html",
    canonical: "https://feefact.com/why-tiktok-shop-deducted-more-than-6-percent/",
    path: "/why-tiktok-shop-deducted-more-than-6-percent/",
  },
  {
    file: "deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html",
    canonical: "https://feefact.com/tiktok-shop-return-shipping-who-pays/",
    path: "/tiktok-shop-return-shipping-who-pays/",
  },
] as const;

function jsonLdBlocks(html: string) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
    JSON.parse(match[1]),
  );
}

function inboundFiles() {
  return [
    "app/layout.tsx",
    "app/page.tsx",
    "app/tiktok-shop-shipping-fees/page.tsx",
    "deploy/static/site/index.html",
    "deploy/static/site/guides/index.html",
    "deploy/static/site/tiktok-shop-shipping-fees/index.html",
    "deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html",
    "deploy/static/site/llms.txt",
    "deploy/static/site/llms-full.txt",
    "deploy/static/site/sitemap.xml",
  ];
}

describe("SEO Batch A shell fixes", () => {
  it("gives the EU DDP page multiple in-site inbound links so it is not an orphan", () => {
    const hits = inboundFiles().filter((file) => {
      const text = read(file);
      return text.includes(EU_DDP) || text.includes(EU_DDP_SLASH);
    });
    expect(hits.length).toBeGreaterThanOrEqual(6);
    expect(read("deploy/static/site/sitemap.xml").match(/eu-ddp-customs-vat-profit-impact/g)).toHaveLength(1);
    expect(read("deploy/static/site/llms.txt").match(/eu-ddp-customs-vat-profit-impact/g)).toHaveLength(1);
    expect(read("app/eu-ddp-customs-vat-profit-impact/page.tsx")).toContain(
      'canonical: "https://feefact.com/eu-ddp-customs-vat-profit-impact/"',
    );
  });

  it("keeps homepage JSON-LD valid and free of FAQ entries missing from the visible page", () => {
    const html = read("deploy/static/site/index.html");
    const blocks = jsonLdBlocks(html);
    expect(blocks.map((block) => block["@type"])).toEqual([
      "Organization",
      "WebSite",
      "WebApplication",
      "FAQPage",
    ]);
    const faq = blocks.find((block) => block["@type"] === "FAQPage");
    const visible = new Set([...html.matchAll(/<summary>(.*?)<\/summary>/g)].map((match) => match[1]));
    expect(faq.mainEntity.length).toBeGreaterThan(0);
    for (const item of faq.mainEntity) {
      expect(visible.has(item.name)).toBe(true);
    }
    expect(html).not.toContain("Is the TikTok Shop referral fee 6% or 8% in the US?");
    expect(blocks.find((block) => block["@type"] === "WebApplication").offers).toMatchObject({
      price: "0",
      priceCurrency: "USD",
    });
    expect(read("app/page.tsx")).not.toContain("FAQPage");
  });

  it.each(RESOURCE_PAGES)("keeps $path shell metadata, crumbs, links and JSON-LD intact", ({ file, canonical, path }) => {
    const html = read(file);
    expect(html).toContain(`<link rel="canonical" href="${canonical}">`);
    expect(html).toMatch(/<title>[^<]{10,60}<\/title>/);
    expect(html).toContain('name="description"');
    expect(html).toContain('property="og:title"');
    expect(html).toContain('property="og:description"');
    expect(html).toContain(`property="og:url" content="${canonical}"`);
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/guides/"');
    expect(html).toContain('href="/"');
    const blocks = jsonLdBlocks(html);
    expect(blocks.some((block) => block["@type"] === "FAQPage")).toBe(true);
    expect(blocks.some((block) => block["@type"] === "BreadcrumbList")).toBe(true);
    const faq = blocks.find((block) => block["@type"] === "FAQPage");
    for (const item of faq.mainEntity) {
      expect(html).toContain(`<h3>${item.name}</h3>`);
    }
    expect(read("deploy/static/site/sitemap.xml")).toContain(canonical);
    expect(read("deploy/static/site/guides/index.html")).toContain(`href="${path}"`);
    expect(read("deploy/static/site/index.html")).toContain(`href="${path}"`);
  });

  it("keeps a single bookkeeping listing in llms.txt and llms-full.txt", () => {
    for (const file of ["deploy/static/site/llms.txt", "deploy/static/site/llms-full.txt"]) {
      const text = read(file);
      // Count only markdown index entries; the prose summary above the
      // index also links the page and must not count as a duplicate listing.
      const matches =
        text.match(/\]\(https:\/\/feefact\.com\/tiktok-shop-bookkeeping-basics\/\)/g) ?? [];
      expect(matches.length).toBe(1);
    }
    expect(read("deploy/static/site/sitemap.xml").match(/tiktok-shop-bookkeeping-basics/g)).toHaveLength(1);
  });

  it("does not disturb the $9.90 Pro price or payment copy", () => {
    expect(read("deploy/static/site/pricing/index.html")).toContain("$9.90/month");
    expect(read("deploy/static/site/pricing/index.html")).toContain('"price": "9.90"');
    expect(read("deploy/static/site/index.html")).toContain("Get FeeFact Pro — $9.90/month");
    expect(read("deploy/static/site/llms.txt")).toContain("$9.90/month");
    expect(read("app/components/WaitlistGate.tsx")).toContain("Pro — $9.90/month");
  });
});

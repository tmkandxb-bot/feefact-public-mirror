import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");

const GENERIC_ANCHORS = [/learn more/i, /click here/i, /read more/i];

const PLATFORM_CARDS = [
  { href: "/etsy-fee-calculator/", needle: "Etsy fee calculator" },
  { href: "/depop-fee-calculator/", needle: "Depop fee calculator" },
  { href: "/whatnot-fee-calculator/", needle: "Whatnot fee calculator" },
  { href: "/poshmark-fee-calculator/", needle: "Poshmark fee calculator" },
  { href: "/mercari-fee-calculator/", needle: "Mercari fee calculator" },
  { href: "/compare-marketplace-fees/", needle: "Marketplace fee comparison" },
  { href: "/tiktok-shop-vs-amazon-fees/", needle: "TikTok Shop vs Amazon" },
  { href: "/tiktok-shop-vs-etsy-fees/", needle: "TikTok Shop vs Etsy" },
] as const;

type GroupPage = {
  slug: string;
  staticFile?: string;
  nextFile?: string;
  title: string;
  h1: string;
  intentNeedle: string;
  outbound: { href: string; anchor: string }[];
};

const GROUPS: { name: string; pages: GroupPage[] }[] = [
  {
    name: "fee stack vs referral table vs payout diagnosis",
    pages: [
      {
        slug: "tiktok-shop-fees",
        staticFile: "deploy/static/site/tiktok-shop-fees/index.html",
        title: "TikTok Shop Fees 2026: Complete Seller Fee Stack",
        h1: "TikTok Shop Fees in 2026: The Complete Seller Fee Stack",
        intentNeedle: "full 2026 TikTok Shop seller fee stack",
        outbound: [
          { href: "/tiktok-shop-referral-fee/", anchor: "TikTok Shop category referral fee table" },
          { href: "/why-tiktok-shop-deducted-more-than-6-percent/", anchor: "why a TikTok Shop payout deducted more than 6%" },
        ],
      },
      {
        slug: "tiktok-shop-referral-fee",
        staticFile: "deploy/static/site/tiktok-shop-referral-fee/index.html",
        nextFile: "app/tiktok-shop-referral-fee/page.tsx",
        title: "TikTok Shop Official Category Referral Fee Rates",
        h1: "Official TikTok Shop Referral Fee by Category",
        intentNeedle: "official category referral-fee table",
        outbound: [
          { href: "/tiktok-shop-fees/", anchor: "TikTok Shop 2026 full seller fee stack" },
          { href: "/why-tiktok-shop-deducted-more-than-6-percent/", anchor: "why a TikTok Shop payout deducted more than 6%" },
        ],
      },
      {
        slug: "why-tiktok-shop-deducted-more-than-6-percent",
        staticFile: "deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html",
        title: "Why a TikTok Shop Payout Deducted More Than 6%",
        h1: "Why a TikTok Shop Settlement Deducted More Than 6%",
        intentNeedle: "diagnoses why a settlement payout is lower than price minus 6%",
        outbound: [
          { href: "/tiktok-shop-fees/", anchor: "TikTok Shop 2026 full seller fee stack" },
          { href: "/tiktok-shop-referral-fee/", anchor: "TikTok Shop category referral fee table" },
        ],
      },
    ],
  },
  {
    name: "new-seller promo vs dated fee-change log",
    pages: [
      {
        slug: "tiktok-shop-new-seller-referral-fee",
        staticFile: "deploy/static/site/tiktok-shop-new-seller-referral-fee/index.html",
        nextFile: "app/tiktok-shop-new-seller-referral-fee/page.tsx",
        title: "TikTok Shop New-Seller Promo Eligibility Rules",
        h1: "TikTok Shop New-Seller Promo Eligibility and Windows",
        intentNeedle: "new-seller promo eligibility",
        outbound: [{ href: "/tiktok-shop-fee-changes/", anchor: "TikTok Shop 2026 verified fee change log" }],
      },
      {
        slug: "tiktok-shop-fee-changes",
        staticFile: "deploy/static/site/tiktok-shop-fee-changes/index.html",
        nextFile: "app/tiktok-shop-fee-changes/page.tsx",
        title: "TikTok Shop Dated 2026 Verified Fee Change Log",
        h1: "Dated Log of Verified TikTok Shop Fee Changes",
        intentNeedle: "dated log of verified TikTok Shop fee changes",
        outbound: [{ href: "/tiktok-shop-new-seller-referral-fee/", anchor: "TikTok Shop new-seller promo eligibility" }],
      },
    ],
  },
  {
    name: "refund administration fee vs return-label responsibility",
    pages: [
      {
        slug: "tiktok-shop-refund-fee",
        staticFile: "deploy/static/site/tiktok-shop-refund-fee/index.html",
        nextFile: "app/tiktok-shop-refund-fee/page.tsx",
        title: "TikTok Shop Refund Administration Fee (20%, $5 Cap)",
        h1: "TikTok Shop Refund Administration Fee on Returned Orders",
        intentNeedle: "refund administration fee TikTok keeps",
        outbound: [{ href: "/tiktok-shop-return-shipping-who-pays/", anchor: "who pays the TikTok Shop return shipping label" }],
      },
      {
        slug: "tiktok-shop-return-shipping-who-pays",
        staticFile: "deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html",
        title: "Who Pays the TikTok Shop Return Shipping Label?",
        h1: "Who Pays the Return Shipping Label on TikTok Shop?",
        intentNeedle: "who pays the return shipping label",
        outbound: [{ href: "/tiktok-shop-refund-fee/", anchor: "TikTok Shop refund administration fee" }],
      },
    ],
  },
  {
    name: "outbound shipping vs FBT vs cross-border vs EU DDP",
    pages: [
      {
        slug: "tiktok-shop-shipping-fees",
        staticFile: "deploy/static/site/tiktok-shop-shipping-fees/index.html",
        nextFile: "app/tiktok-shop-shipping-fees/page.tsx",
        title: "TikTok Shop Outbound Shipping Fees: Who Pays?",
        h1: "Who Pays Outbound Shipping on TikTok Shop Orders?",
        intentNeedle: "who pays outbound shipping",
        outbound: [
          { href: "/tiktok-shop-fbt-fees-storage-cost/", anchor: "TikTok Shop FBT rate card and storage cost" },
          { href: "/tiktok-shop-cross-border-seller-fees/", anchor: "TikTok Shop cross-border seller market rates" },
          { href: "/eu-ddp-customs-vat-profit-impact/", anchor: "EU DDP customs duty, VAT and profit impact" },
        ],
      },
      {
        slug: "tiktok-shop-fbt-fees-storage-cost",
        staticFile: "deploy/static/site/tiktok-shop-fbt-fees-storage-cost/index.html",
        nextFile: "app/tiktok-shop-fbt-fees-storage-cost/page.tsx",
        title: "TikTok Shop FBT Rate Card, Storage and Opt-Out",
        h1: "TikTok Shop FBT Fulfillment Fees and Storage Cost",
        intentNeedle: "FBT rate card, storage cost and opt-out math",
        outbound: [
          { href: "/tiktok-shop-shipping-fees/", anchor: "TikTok Shop outbound shipping fees" },
          { href: "/eu-ddp-customs-vat-profit-impact/", anchor: "EU DDP customs duty, VAT and profit impact" },
        ],
      },
      {
        slug: "tiktok-shop-cross-border-seller-fees",
        staticFile: "deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html",
        title: "TikTok Shop Cross-Border Destination Fee Rates",
        h1: "Which TikTok Shop Rate Applies to Cross-Border Sellers?",
        intentNeedle: "destination-market rates for China-based",
        outbound: [
          { href: "/eu-ddp-customs-vat-profit-impact/", anchor: "EU DDP customs duty, VAT and profit impact" },
          { href: "/tiktok-shop-shipping-fees/", anchor: "TikTok Shop outbound shipping fees" },
        ],
      },
      {
        slug: "eu-ddp-customs-vat-profit-impact",
        staticFile: "deploy/static/site/eu-ddp-customs-vat-profit-impact/index.html",
        nextFile: "app/eu-ddp-customs-vat-profit-impact/page.tsx",
        title: "EU DDP Customs Duty, VAT & Cross-Border Profit",
        h1: "How EU DDP Customs Duty and VAT Hit Seller Profit",
        intentNeedle: "EU customs duty, VAT and DDP profit impact",
        outbound: [
          { href: "/tiktok-shop-cross-border-seller-fees/", anchor: "TikTok Shop cross-border seller market rates" },
          { href: "/tiktok-shop-shipping-fees/", anchor: "TikTok Shop outbound shipping fees" },
        ],
      },
    ],
  },
];

function headingLevels(html: string) {
  return [...html.matchAll(/<h([1-6])\b/gi)].map((match) => Number(match[1]));
}

function extractTitle(html: string) {
  return html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
}

function extractOgTitle(html: string) {
  return (
    html.match(/property="og:title" content="([^"]+)"/)?.[1] ??
    html.match(/content="([^"]+)" property="og:title"/)?.[1] ??
    ""
  );
}

function extractTwitterTitle(html: string) {
  return html.match(/name="twitter:title" content="([^"]+)"/)?.[1] ?? "";
}

function extractH1(html: string) {
  return html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1] ?? "";
}

describe("SEO-03 homepage H1, platform cards, and intent split", () => {
  it("keeps a single homepage H1 with coherent heading order and no logo H1", () => {
    const html = read("deploy/static/site/index.html");
    const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    expect(h1s).toHaveLength(1);
    expect(h1s[0][1]).toContain("FeeFact seller fee and net profit calculators");
    expect(h1s[0][1]).toContain("TikTok Shop");
    expect(html).not.toMatch(/<h1[^>]*>\s*(?:<[^>]+>)*\s*FeeFact\s*(?:<[^>]+>)*\s*<\/h1>/i);
    const levels = headingLevels(html);
    expect(levels[0]).toBe(1);
    for (let i = 1; i < levels.length; i += 1) {
      expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
    }
    const nextHome = read("app/page.tsx");
    expect(nextHome.match(/<h1\b/g)).toHaveLength(1);
    expect(nextHome).toContain("FeeFact seller fee and net profit calculators for TikTok Shop and more");
  });

  it("adds descriptive multi-platform cards that point at trailing-slash in-site paths", () => {
    const html = read("deploy/static/site/index.html");
    const nextHome = read("app/page.tsx");
    expect(html).toContain('id="platform-cards"');
    for (const card of PLATFORM_CARDS) {
      expect(card.href.endsWith("/")).toBe(true);
      expect(html).toContain(`href="${card.href}"`);
      expect(html).toContain(card.needle);
      expect(nextHome).toContain(card.href);
      expect(nextHome).toContain(card.needle);
    }
    const cardBlock = html.match(/id="platform-cards"[\s\S]*?<\/div>/)?.[0] ?? "";
    for (const pattern of GENERIC_ANCHORS) {
      expect(cardBlock).not.toMatch(pattern);
      expect(nextHome).not.toMatch(pattern);
    }
    expect(html).not.toContain('href="/fees/stripe/"');
    expect(nextHome).not.toContain("/fees/stripe");
  });

  it("keeps each cannibal group mutually exclusive on title, H1, intent copy, and anchors", () => {
    for (const group of GROUPS) {
      const titles = group.pages.map((page) => page.title);
      const h1s = group.pages.map((page) => page.h1);
      expect(new Set(titles).size).toBe(titles.length);
      expect(new Set(h1s).size).toBe(h1s.length);

      for (const page of group.pages) {
        expect(page.title.length).toBeGreaterThanOrEqual(45);
        expect(page.title.length).toBeLessThanOrEqual(65);
        if (page.staticFile) {
          const html = read(page.staticFile);
          expect(extractTitle(html)).toBe(page.title);
          expect(extractOgTitle(html)).toBe(page.title);
          expect(extractTwitterTitle(html)).toBe(page.title);
          expect(extractH1(html)).toBe(page.h1);
          expect(html).toContain(page.intentNeedle);
          expect(html).toContain("intent-split");
          for (const link of page.outbound) {
            expect(html).toContain(`href="${link.href}"`);
            expect(html.toLowerCase()).toContain(link.anchor.toLowerCase());
          }
        }
        if (page.nextFile) {
          const source = read(page.nextFile);
          if (page.slug === "tiktok-shop-refund-fee") {
            expect(source).toContain("TikTok Shop Refund Administration Fee");
            expect(source).toContain("${share}");
            expect(source).toContain("${cap}");
          } else if (page.slug === "tiktok-shop-fbt-fees-storage-cost") {
            expect(read("lib/bofuLongtail.ts")).toContain(page.title);
          } else {
            expect(source).toContain(page.title);
          }
          expect(source).toContain(page.h1);
          expect(source).toContain(page.intentNeedle);
          expect(source).toContain("intent-split");
          for (const link of page.outbound) {
            expect(source).toContain(link.href);
            expect(source.toLowerCase()).toContain(link.anchor.toLowerCase());
          }
        }
      }

      const anchorsByTarget = new Map<string, Set<string>>();
      for (const page of group.pages) {
        for (const link of page.outbound) {
          const set = anchorsByTarget.get(link.href) ?? new Set<string>();
          set.add(link.anchor.toLowerCase());
          anchorsByTarget.set(link.href, set);
        }
      }
      const canonicalAnchors = [...anchorsByTarget.values()].map((set) => {
        expect(set.size).toBe(1);
        return [...set][0];
      });
      expect(new Set(canonicalAnchors).size).toBe(canonicalAnchors.length);
    }
  });

  it("keeps homepage and guides inbound anchors aligned with each target intent", () => {
    const home = read("deploy/static/site/index.html");
    const guides = read("deploy/static/site/guides/index.html");
    const expected = [
      ["/tiktok-shop-fees/", "TikTok Shop 2026 full seller fee stack"],
      ["/tiktok-shop-referral-fee/", "TikTok Shop category referral fee table"],
      ["/why-tiktok-shop-deducted-more-than-6-percent/", "Why a TikTok Shop payout deducted more than 6%"],
      ["/tiktok-shop-new-seller-referral-fee/", "TikTok Shop new-seller promo eligibility"],
      ["/tiktok-shop-refund-fee/", "TikTok Shop refund administration fee"],
      ["/tiktok-shop-return-shipping-who-pays/", "Who pays the TikTok Shop return shipping label"],
      ["/tiktok-shop-shipping-fees/", "TikTok Shop outbound shipping fees"],
      ["/tiktok-shop-fbt-fees-storage-cost/", "TikTok Shop FBT rate card and storage cost"],
      ["/tiktok-shop-cross-border-seller-fees/", "TikTok Shop cross-border seller market rates"],
      ["/eu-ddp-customs-vat-profit-impact/", "EU DDP customs duty, VAT and profit impact"],
    ] as const;
    for (const [href, anchor] of expected) {
      expect(home).toContain(`href="${href}"`);
      expect(home.toLowerCase()).toContain(anchor.toLowerCase());
    }
    for (const [href, anchor] of expected) {
      if (guides.includes(`href="${href}"`)) {
        expect(guides.toLowerCase()).toContain(anchor.toLowerCase());
      } else {
        expect(home).toContain(`href="${href}"`);
      }
    }
  });

  it("does not disturb key fee figures, $9.90 pricing, or homepage JSON-LD", () => {
    const home = read("deploy/static/site/index.html");
    expect(home).toContain("$13.40");
    expect(home).toContain("$2.10");
    expect(home).toContain("6%");
    expect(home).toContain("Get FeeFact Pro — $9.90/month");
    const pricing = read("deploy/static/site/pricing/index.html");
    expect(pricing).toContain("$9.90/month");
    expect(pricing).toContain('"price": "9.90"');
    const blocks = [...home.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
      JSON.parse(match[1]),
    );
    expect(blocks.map((block) => block["@type"])).toEqual(["Organization", "WebSite", "WebApplication", "FAQPage"]);
    expect(blocks.find((block) => block["@type"] === "WebApplication").offers).toMatchObject({
      price: "0",
      priceCurrency: "USD",
    });
    expect(read("deploy/static/site/tiktok-shop-referral-fee/index.html")).toContain("$238.00");
    expect(read("deploy/static/site/tiktok-shop-refund-fee/index.html")).toContain("$0.42");
    expect(read("deploy/static/site/tiktok-shop-shipping-fees/index.html")).toContain("$14.14");
  });

  it("keeps all 13 transplanted static pages and live-only production markers", () => {
    const pages = [
      "deploy/static/site/index.html",
      "deploy/static/site/guides/index.html",
      "deploy/static/site/tiktok-shop-fees/index.html",
      "deploy/static/site/tiktok-shop-referral-fee/index.html",
      "deploy/static/site/tiktok-shop-new-seller-referral-fee/index.html",
      "deploy/static/site/tiktok-shop-fee-changes/index.html",
      "deploy/static/site/tiktok-shop-refund-fee/index.html",
      "deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html",
      "deploy/static/site/tiktok-shop-shipping-fees/index.html",
      "deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html",
      "deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html",
      "deploy/static/site/tiktok-shop-fbt-fees-storage-cost/index.html",
      "deploy/static/site/eu-ddp-customs-vat-profit-impact/index.html",
    ];
    for (const file of pages) expect(read(file).length).toBeGreaterThan(1000);
    const home = read("deploy/static/site/index.html");
    expect(home).toContain('href="/contact/"');
    expect(home).toContain('href="/tiktok-shop-free-sample-cost/"');
    expect(home).toContain("Free TikTok Shop Profit Calculator: US, UK &amp; EU | FeeFact");
    const guides = read("deploy/static/site/guides/index.html");
    expect((guides.match(/class="toolcard"/g) ?? []).length).toBeGreaterThanOrEqual(43);
    expect(guides).toContain('href="/methodology/"');
    expect(guides).toContain('href="/tiktok-shop-reserve-policy-payout-hold/"');
    expect(guides).toContain('href="/tiktok-shop-live-auction-fees/"');
    expect(guides).toContain('href="/tiktok-shop-co-funded-shipping-discount-fees/"');
    expect(guides).toContain('href="/tiktok-shop-seller-deposit/"');
    expect(guides).toContain('href="/tiktok-shop-free-sample-cost/"');
    expect(guides).toContain('href="/tiktok-shop-fbt-fees-storage-cost/"');
    const itemList = JSON.parse(guides.match(/<script type="application\/ld\+json">\s*(\{[\s\S]*?"@type": "ItemList"[\s\S]*?\})\s*<\/script>/)![1]);
    const positions = itemList.itemListElement.map((item: { position: number }) => item.position);
    expect(positions).toEqual(positions.map((_: number, index: number) => index + 1));
    expect(new Set(positions).size).toBe(positions.length);
    expect(positions.at(-1)).toBe(positions.length);
    const shipping = read("deploy/static/site/tiktok-shop-shipping-fees/index.html");
    expect((shipping.match(/batch2-add/g) ?? []).length).toBeGreaterThanOrEqual(16);
    expect(shipping).toContain("og:image");
    expect(shipping).toContain("twitter:card");
  });

  it("clears old generic footer anchors on the 13 static pages and matching app routes", () => {
    const generic = [
      "Referral Fee Guide",
      "All TikTok Shop fees",
      "All TikTok Shop Fees",
      ">Fee Change Log<",
      ">Shipping Fees<",
      ">New Seller Referral Fee<",
    ];
    const files = [
      "deploy/static/site/index.html",
      "deploy/static/site/guides/index.html",
      "deploy/static/site/tiktok-shop-fees/index.html",
      "deploy/static/site/tiktok-shop-referral-fee/index.html",
      "deploy/static/site/tiktok-shop-new-seller-referral-fee/index.html",
      "deploy/static/site/tiktok-shop-fee-changes/index.html",
      "deploy/static/site/tiktok-shop-refund-fee/index.html",
      "deploy/static/site/tiktok-shop-return-shipping-who-pays/index.html",
      "deploy/static/site/tiktok-shop-shipping-fees/index.html",
      "deploy/static/site/tiktok-shop-cross-border-seller-fees/index.html",
      "deploy/static/site/why-tiktok-shop-deducted-more-than-6-percent/index.html",
      "deploy/static/site/tiktok-shop-fbt-fees-storage-cost/index.html",
      "deploy/static/site/eu-ddp-customs-vat-profit-impact/index.html",
      "app/page.tsx",
      "app/tiktok-shop-referral-fee/page.tsx",
      "app/tiktok-shop-new-seller-referral-fee/page.tsx",
      "app/tiktok-shop-fee-changes/page.tsx",
      "app/tiktok-shop-refund-fee/page.tsx",
      "app/tiktok-shop-shipping-fees/page.tsx",
      "app/tiktok-shop-fbt-fees-storage-cost/page.tsx",
      "app/eu-ddp-customs-vat-profit-impact/page.tsx",
    ];
    for (const file of files) {
      const text = read(file);
      for (const phrase of generic) expect(text).not.toContain(phrase);
    }
  });
});

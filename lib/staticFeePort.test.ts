import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changes } from "./feeChanges";
import { returnShippingSources } from "./returnShipping";

const root = join(process.cwd(), "deploy/static");
const manifest = readFileSync(join(root, "SHA256SUMS"), "utf8");
const pages = [
  ["tiktok-shop-referral-fee", ["2.9%", "$1,500", "$3,000", "$4,500", "$238.00", "Referral fee base</th>", "within a single sub-order"]],
  ["tiktok-shop-new-seller-referral-fee", ["60 days", "90 days", "France", "Poland"]],
  ["tiktok-shop-fee-changes", ["2.9%", "$400,000", "No fee change is stated", "7%"]],
  ["tiktok-shop-refund-fee", ["$416.67", "$500.00", "$0.42", "return-shipping", 'href="/tiktok-shop-batch-sku-check/"']],
  ["tiktok-shop-shipping-fees", ["$14.14", "$10.39", "$4.59", "FBT"]],
] as const;

describe("static fee page handoff", () => {
  it("ships the five fee routes, the pricing route, and the synced embed, home, llms, sitemap, and v36 GEO pages", () => {
    expect(readdirSync(join(root, "site")).sort()).toEqual([
      "embed",
      "guides",
      "how-to-check-tiktok-shop-settlement",
      "index.html",
      "llms-full.txt",
      "llms.txt",
      "pricing",
      "sitemap.xml",
      "eu-ddp-customs-vat-profit-impact",
      "tiktok-shop-cross-border-seller-fees",
      "tiktok-shop-fbt-fees-storage-cost",
      "tiktok-shop-fees",
      "tiktok-shop-return-shipping-who-pays",
      "why-tiktok-shop-deducted-more-than-6-percent",
      ...pages.map(([route]) => route),
    ].sort());
    expect(manifest.trim().split("\n")).toHaveLength(pages.length);
  });

  it.each([
    ["tiktok-shop-refund-fee", "return-shipping"],
    ["tiktok-shop-shipping-fees", "fbt-heading"],
  ])("%s offsets the in-page destination below the sticky header", (route, target) => {
    const html = readFileSync(join(root, "site", route, "index.html"), "utf8");
    if (route !== "tiktok-shop-refund-fee") expect(html).toContain(`href="#${target}"`);
    expect(html).toContain(`id="${target}"`);
    expect(html).toContain(`#${target} { scroll-margin-top:`);
  });

  it.each(pages)("%s is self-contained and carries the merged figures", (route, figures) => {
    const path = `site/${route}/index.html`;
    expect(readdirSync(join(root, "site", route))).toEqual(["index.html"]);
    const html = readFileSync(join(root, path), "utf8");
    expect(html.toLowerCase().startsWith("<!doctype html>")).toBe(true);
    expect(manifest).toContain(`${createHash("sha256").update(html).digest("hex")}  ${path}\n`);
    expect(
      html.includes(`href="https://feefact.com/${route}/" rel="canonical"`) ||
        html.includes(`rel="canonical" href="https://feefact.com/${route}/"`),
    ).toBe(true);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
    expect(title).toMatch(/^TikTok Shop .+/);
    expect(title.length).toBeLessThan(60);
    const expectedH1: Record<string, string> = {
      "tiktok-shop-referral-fee": "Official TikTok Shop Referral Fee by Category",
      "tiktok-shop-new-seller-referral-fee": "TikTok Shop New-Seller Promo Eligibility and Windows",
      "tiktok-shop-fee-changes": "Dated Log of Verified TikTok Shop Fee Changes",
      "tiktok-shop-refund-fee": "TikTok Shop Refund Administration Fee on Returned Orders",
      "tiktok-shop-shipping-fees": "Who Pays Outbound Shipping on TikTok Shop Orders?",
    };
    expect(html.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]).toBe(expectedH1[route]);
    expect(html.match(/>Related FeeFact tools<\/strong>/g)).toHaveLength(1);
    const liveVerifiedOn = "December 4, 2026";
    expect(html).toContain(`aria-label="✓ Rates verified ${liveVerifiedOn}"`);
    const [month, ...date] = liveVerifiedOn.split(" ");
    expect(html).toContain(`✓ Rates verified ${month.slice(0, 3)}<span class="badge-month-suffix">${month.slice(3)}</span> ${date.join(" ")}`);
    expect(html).toContain(".badge-month-suffix { display:none; }");
    expect(html).toContain(`Rates last verified ${liveVerifiedOn}.`);
    expect(html).toMatch(new RegExp(`last verified: (?:<!-- -->)?${liveVerifiedOn}`, "i"));
    expect(html).not.toMatch(/November (21|29), 2026/);
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];
    expect(scripts[0]).toBe('<script type="application/ld+json">');
    if (route === "tiktok-shop-fee-changes") expect(scripts).toContain("<script>");
    else expect(scripts).toEqual(['<script type="application/ld+json">']);
    let officialHtml = html;
    if (route === "tiktok-shop-fee-changes") {
      const reportedRows = html.match(/<tr\b[^>]*>(?:(?!<\/tr>)[\s\S])*?>Reported<\/td><\/tr>/g) ?? [];
      const reportedEntries = changes.filter(entry => entry.status === "Reported");
      expect(reportedRows).toHaveLength(reportedEntries.length);
      for (const [index, entry] of reportedEntries.entries()) {
        const row = reportedRows[index];
        expect(row).toContain(`>${entry.date}</td>`);
        expect(row).toContain("8%");
        expect(row).toContain("Reported");
        expect(row).toContain(entry.reportedSource.label);
        officialHtml = officialHtml.replace(row, "");
      }
      expect(html).toContain("One entry currently carries this label.");
    }
    expect(officialHtml).not.toMatch(/\/_next\//);
    if (route === "tiktok-shop-referral-fee") {
      expect(officialHtml).toContain("unconfirmed 8%");
      // 8% is confined to the six-or-eight section, its FAQ, its JSON-LD entry, and the
      // settlement-check note that links back to that section and calls a near-8% line a billing error.
      const eightRegions = [
        /<section\b[^>]*\bid="six-or-eight"[\s\S]*?<\/section>/,
        /<h3 class="font-semibold">Is the TikTok Shop referral fee 6% or 8% in the US\?<\/h3><p class="mt-2 leading-relaxed text-slate-600">[\s\S]*?<\/p>/,
        /"name": "Is the TikTok Shop referral fee 6% or 8% in the US\?"[\s\S]*?"text": "(?:\\.|[^"])*"/,
        /<p class="mt-4 text-sm leading-relaxed text-slate-500">If a line works out near 8%[\s\S]*?href="#six-or-eight"[\s\S]*?<\/p>/,
      ];
      let outside = officialHtml;
      for (const pattern of eightRegions) {
        const chunk = officialHtml.match(pattern)?.[0];
        expect(chunk).toBeTruthy();
        outside = outside.replace(chunk ?? "", "");
      }
      expect(outside).not.toMatch(/(?<![\d.])8%/i);
      const json = JSON.parse(officialHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
      const plain = `${officialHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ")} ${json.mainEntity.map((item: { name: string; acceptedAnswer: { text: string } }) => `${item.name} ${item.acceptedAnswer.text}`).join(" ")}`;
      for (const sentence of plain.split(/(?<=[.!?])\s+/)) {
        if (!/(?<![\d.])8%/i.test(sentence)) continue;
        expect(sentence).not.toMatch(/\b8%\s+(?:is|as)\s+(?:the\s+)?(?:official|standard)\b/i);
        expect(sentence).not.toMatch(/\b(?:official|standard)\s+(?:us\s+|referral\s+|published\s+)*(?:fee|rate)\s+(?:is|of|:)\s+8%/i);
        expect(sentence).not.toMatch(/\b(?:official|standard)\s+8%\b/i);
      }
    } else if (route !== "tiktok-shop-fee-changes") {
      expect(officialHtml).not.toMatch(/(?<![\d.])8%/i);
    }
    for (const figure of figures) expect(html).toContain(figure);
  });

  it("keeps one fee-change alerts CTA with a link to pricing", () => {
    const html = readFileSync(join(root, "site/tiktok-shop-fee-changes/index.html"), "utf8");
    expect(html.match(/>Fee-change alerts<\/strong>/g)).toHaveLength(1);
    expect(html).toMatch(/Fee-change alerts<\/strong>[^\n]+href="\/pricing\/">FeeFact Pro/);
  });

  it("renders the refund return-shipping table citation with the policy update date", () => {
    const html = readFileSync(join(root, "site/tiktok-shop-refund-fee/index.html"), "utf8");
    expect(html).toContain(`(updated <!-- -->${returnShippingSources.policy.updated}<!-- -->).`);
  });

  it("keeps the referral commission FAQ in sync with its JSON-LD without an unverified range", () => {
    const html = readFileSync(join(root, "site/tiktok-shop-referral-fee/index.html"), "utf8");
    const question = "Does affiliate commission stack on top of the referral fee?";
    const answer = "Yes. Creator commission is set by the seller and is charged separately from the referral fee.";
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    expect(html).toContain(`${question}</h3><p class="mt-2 leading-relaxed text-slate-600">${answer}</p>`);
    expect(json.mainEntity.find(({ name }: { name: string }) => name === question).acceptedAnswer.text).toBe(answer);
    expect(html).not.toMatch(/5[–-]20%/);
  });

  it("documents the US 3% new-seller promo conditions and Poland electronics exception", () => {
    const newSellerHtml = readFileSync(join(root, "site/tiktok-shop-new-seller-referral-fee/index.html"), "utf8");
    expect(newSellerHtml).toContain("no published end date");
    expect(newSellerHtml).toContain("Poland");
    expect(newSellerHtml).not.toContain("has no new-seller rate");
    const feeChangesHtml = readFileSync(join(root, "site/tiktok-shop-fee-changes/index.html"), "utf8");
    expect(feeChangesHtml).toContain("Reported");
    expect(feeChangesHtml).toContain("8%");
  });
});

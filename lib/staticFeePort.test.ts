import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { verifiedOn } from "./feeChanges";

const root = join(process.cwd(), "deploy/static");
const manifest = readFileSync(join(root, "SHA256SUMS"), "utf8");
const pages = [
  ["tiktok-shop-referral-fee", ["2.9%", "$1,500", "$3,000", "$4,500", "$238.00", "Referral fee base</th>", "within a single sub-order"]],
  ["tiktok-shop-new-seller-referral-fee", ["60 days", "90 days", "France", "Poland"]],
  ["tiktok-shop-fee-changes", ["2.9%", "$400,000", "No fee change is stated", "for most categories, or <!-- -->7%<!-- --> for eligible electronics"]],
  ["tiktok-shop-refund-fee", ["$416.67", "$500.00", "$0.42", "return-shipping", 'href="/tiktok-shop-batch-sku-check/"']],
  ["tiktok-shop-shipping-fees", ["$14.14", "$10.39", "$4.59", "FBT"]],
] as const;

describe("static fee page handoff", () => {
  it("ships only the five directory routes", () => {
    expect(readdirSync(join(root, "site")).sort()).toEqual(pages.map(([route]) => route).sort());
    expect(manifest.trim().split("\n")).toHaveLength(pages.length);
  });

  it.each([
    ["tiktok-shop-refund-fee", "return-shipping"],
    ["tiktok-shop-shipping-fees", "fbt-heading"],
  ])("%s offsets the in-page destination below the sticky header", (route, target) => {
    const html = readFileSync(join(root, "site", route, "index.html"), "utf8");
    expect(html).toContain(`href="#${target}"`);
    expect(html).toContain(`id="${target}"`);
    expect(html).toContain(`#${target} { scroll-margin-top:`);
  });

  it.each(pages)("%s is self-contained and carries the merged figures", (route, figures) => {
    const path = `site/${route}/index.html`;
    expect(readdirSync(join(root, "site", route))).toEqual(["index.html"]);
    const html = readFileSync(join(root, path), "utf8");
    expect(html.toLowerCase().startsWith("<!doctype html>")).toBe(true);
    expect(manifest).toContain(`${createHash("sha256").update(html).digest("hex")}  ${path}\n`);
    expect(html).toContain(`href="https://feefact.com/${route}/" rel="canonical"`);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain(`✓ Rates verified ${verifiedOn}`);
    expect(html).toContain(`Rates last verified ${verifiedOn}.`);
    expect(html).toMatch(new RegExp(`last verified: (?:<!-- -->)?${verifiedOn}`, "i"));
    expect(html).not.toMatch(/November (21|29), 2026/);
    expect(html.match(/<script\b[^>]*>/g)).toEqual(['<script type="application/ld+json">']);
    expect(html).not.toMatch(/\/_next\/|(?<![\d.])8%|\b3% (?:promo|[·—] new seller)/i);
    for (const figure of figures) expect(html).toContain(figure);
  });
});

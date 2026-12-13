import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const site = fileURLToPath(new URL(".", import.meta.url));

it("links to both policies and support in every MyForm413 footer", () => {
  const pages = readdirSync(site, { recursive: true }).filter((path) => path.endsWith(".html"));
  expect(pages.length).toBeGreaterThan(0);

  for (const path of pages) {
    const html = readFileSync(join(site, path), "utf8");
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? "";
    expect(footer, path).toContain('href="/terms/"');
    expect(footer, path).toContain('href="/refund/"');
    expect(footer, path).toContain('Questions or support: <a');
    expect(footer, path).toContain('href="mailto:hello@myform413.com">hello@myform413.com</a>');
  }
});

it.each(["terms", "refund"])("publishes /%s/ as a standalone indexed policy", (slug) => {
  const html = readFileSync(join(site, slug, "index.html"), "utf8");
  const url = `https://myform413.com/${slug}/`;
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? "";
  expect(title.length).toBeGreaterThan(0);
  expect(title.length).toBeLessThan(60);
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(html).toContain(`rel="canonical" href="${url}"`);
  expect(html).toContain('href="/">SBA Form 413 Personal Financial Statement Generator</a>');
  expect(readFileSync(join(site, "sitemap.xml"), "utf8")).toContain(`<loc>${url}</loc>`);
});

it("keeps the launch download offer on the homepage", () => {
  const home = readFileSync(join(site, "index.html"), "utf8");
  expect(home).toContain("Launch offer: downloads are free while we launch.");
  expect(home).toContain("During our launch period, downloads are free.");
});

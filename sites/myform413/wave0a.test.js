import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const site = fileURLToPath(new URL(".", import.meta.url));
const htmlPages = readdirSync(site, { recursive: true }).filter((path) => path.endsWith(".html"));

function read(rel) {
  return readFileSync(join(site, rel), "utf8");
}

it("ships Cloudflare Pages security headers for every path", () => {
  const headers = read("_headers");
  expect(headers).toMatch(/^\/\*/m);
  for (const line of [
    "Strict-Transport-Security: max-age=31536000; includeSubDomains",
    "X-Content-Type-Options: nosniff",
    "X-Frame-Options: DENY",
    "Referrer-Policy: no-referrer",
    "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
    "Cross-Origin-Opener-Policy: same-origin",
    "Cross-Origin-Resource-Policy: same-origin",
    "X-Permitted-Cross-Domain-Policies: none",
    "! Access-Control-Allow-Origin",
  ]) {
    expect(headers).toContain(line);
  }
});

it("sets a CSP without unsafe-inline, unsafe-eval, or Cloudflare Insights", () => {
  const headers = read("_headers");
  const csp = headers.match(/Content-Security-Policy:\s*(.+)/)?.[1] ?? "";
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");
  expect(csp).toContain("style-src 'self'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain("base-uri 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("form-action 'self'");
  expect(csp).not.toContain("unsafe-inline");
  expect(csp).not.toContain("unsafe-eval");
  expect(csp).not.toContain("cloudflareinsights");
  expect(headers).not.toContain("static.cloudflareinsights.com");
});

it("keeps all 17 HTML pages free of inline script, style, handlers, and analytics beacons", () => {
  expect(htmlPages).toHaveLength(17);
  for (const path of htmlPages) {
    const html = read(path);
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
    for (const [, attrs, body] of scripts) {
      const isJsonLd = /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs);
      const isExternal = /\bsrc\s*=/.test(attrs);
      expect(isJsonLd || isExternal, `${path} has a non JSON-LD inline script`).toBe(true);
      if (isJsonLd) expect(body.trim().length).toBeGreaterThan(0);
    }
    expect(html, path).not.toMatch(/<style\b/i);
    expect(html, path).not.toMatch(/\sstyle\s*=/i);
    expect(html, path).not.toMatch(/\son[a-z]+\s*=/i);
    expect(html, path).not.toMatch(/cloudflareinsights|beacon\.min\.js/i);
  }
});

it("publishes a clear-all control and live status on the homepage", () => {
  const home = read("index.html");
  expect(home).toContain('id="clearFormBtn"');
  expect(home).toContain("Clear all data");
  expect(home).toContain('id="clearFormStatus"');
  expect(home).toContain('aria-live="polite"');
  expect(home).toContain('src="/stickybar.js"');
  expect(home).toContain('src="/funnel.js"');
  expect(home).not.toMatch(/<script>\s*\(function\(\)\{var bar=document\.getElementById\('stickybar'\)/);
});

it("does not ship a Pages _redirects domain-level www rule", () => {
  const redirectsPath = join(site, "_redirects");
  expect(existsSync(redirectsPath)).toBe(false);
  if (existsSync(redirectsPath)) {
    expect(read("_redirects")).not.toMatch(/www\.myform413\.com/);
  }
});

it("keeps live-checkout pricing on the homepage and documents Wave 0A operations", () => {
  const home = read("index.html");
  expect(home).toContain('data-download-mode="live-checkout"');
  expect(home).toContain("$29");
  expect(home).toContain("$19");
  const ops = read("WAVE-0A-OPS.md");
  expect(ops).toContain("Workers & Pages");
  expect(ops).toContain("Web Analytics");
  expect(ops).toContain("Disable");
  expect(ops).toContain("curl");
  expect(ops).toContain("www.myform413.com");
  expect(ops).toContain("paid: true");
  expect(ops).toMatch(/REQUIRED/);
  expect(ops).toMatch(/Single Redirect Rule|Bulk Redirects/);
  expect(ops).toContain("https://myform413.com/");
  expect(ops).toContain("does **not** support domain-level redirects");
  expect(ops).toContain("Access-Control-Allow-Origin: *");
  expect(ops).toContain("/api/*");
  expect(ops).toContain("Cache-Control: no-store");
  expect(ops).not.toMatch(/Redirect Rule fallback/);
});

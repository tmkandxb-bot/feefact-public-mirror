import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const site = fileURLToPath(new URL(".", import.meta.url));

it("links to the policies and support in every MyForm413 footer", () => {
  const pages = readdirSync(site, { recursive: true }).filter((path) => path.endsWith(".html"));
  expect(pages.length).toBeGreaterThan(0);

  for (const path of pages) {
    const html = readFileSync(join(site, path), "utf8");
    const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1] ?? "";
    expect(footer, path).toContain('href="/terms/"');
    expect(footer, path).toContain('href="/refund/"');
    expect(footer, path).toMatch(/href="\/refund\/">Refund Policy<\/a>\s*(?:·\s*)?<a href="\/privacy\/">Privacy<\/a>/);
    expect(footer, path).toContain('Questions or support: <!--email_off--><a');
    expect(footer, path).toContain('href="mailto:hello@myform413.com">hello@myform413.com</a>');
  }
});

it.each(["terms", "refund", "privacy"])("publishes /%s/ as a standalone indexed policy", (slug) => {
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

it("explains MyForm413 data handling and order record deletion", () => {
  const privacy = readFileSync(join(site, "privacy", "index.html"), "utf8");
  expect(privacy).toContain("Your form answers stay in your browser.");
  expect(privacy).toContain("When paid checkout is enabled, we store your payment email, a SHA-256 hash of the applicant name");
  expect(privacy).toContain("Your browser sends the original recovery code to our server when you create a checkout, check your order status, or restore a download.");
  expect(privacy).toContain("Cloudflare D1) stores only the SHA-256 hash of the code");
  expect(privacy).toContain("session storage");
  expect(privacy).toContain("save a draft of your answers in local storage as you edit the form, even before you start checkout");
  expect(privacy).toContain("The draft does not include your Social Security number.");
  expect(privacy).toContain("local storage also keeps order IDs and recovery codes");
  expect(privacy).not.toContain("save a draft of your answers in session storage");
  expect(privacy).toContain("Waffo, our payment processor");
  expect(privacy).toContain("a buyer email in its payment notification (webhook), we use it to match the payment to an order and store its SHA-256 hash");
  expect(privacy).toContain("use that hash to check whether the email entered at checkout qualifies for the first-statement price");
  expect(privacy).toContain("Cloudflare D1 to store order and payment records");
  expect(privacy).toContain('Email <!--email_off--><a href="mailto:hello@myform413.com">hello@myform413.com</a><!--/email_off--> from the address used at checkout to exercise those rights.');
  expect(privacy).toContain("except those we are required by law to keep (for example, transaction records");
  expect(privacy).toContain("we respond within 30 days");
  expect(privacy.replace("we respond within 30 days", "")).not.toMatch(/\b\d+\s+(?:(?:business|calendar)\s+)?days?\b/i);
});

it("keeps paid checkout mode on the homepage", () => {
  const home = readFileSync(join(site, "index.html"), "utf8");
  expect(home).not.toContain("Launch offer: downloads are free while we launch.");
  expect(home).not.toContain("During our launch period, downloads are free.");
  expect(home).toContain('data-download-mode="live-checkout"');
});

it("discloses checkout data use in the wizard and comparison table", () => {
  const home = readFileSync(join(site, "index.html"), "utf8");
  const wizardPrivacy = home.match(/<div class="privacy">([^\n]+)/)?.[1];
  expect(wizardPrivacy).toContain("At checkout, we use your email and a hash of the applicant name to manage downloads. See the privacy FAQ below for what is stored.");
  const comparisonPrivacy = home.match(/<tr><td>Where your data goes<\/td><td class="us">(.+?)<\/td>/)?.[1];
  expect(comparisonPrivacy).toContain("paid downloads use limited checkout data");
});

it("states the refund rules and how to request a refund", () => {
  const refund = readFileSync(join(site, "refund", "index.html"), "utf8");
  expect(refund).toContain("We do not refund a PDF that was delivered and opens normally because you changed your mind, no longer need it, or made an error entering your information.");
  expect(refund).toContain("re-download the PDF for free under the same applicant name. A different applicant name requires a new payment.");
  expect(refund).toContain("We refund the duplicate payment.");
  expect(refund).toContain("If a technical problem on our side prevents you from receiving or downloading your PDF after payment, we first try to deliver it again. If we cannot, we issue a full refund.");
  expect(refund).toContain("Unauthorized or mistaken transaction, or a defect we cannot fix:</strong> We issue a refund after verifying the issue.");
  expect(refund).toContain("We issue a refund where the law requires one.");
  expect(refund).toContain('Email <!--email_off--><a href="mailto:hello@myform413.com">hello@myform413.com</a><!--/email_off--> with the email address you used to pay and the payment date.');
  expect(refund).toContain("Refunds are sent through Waffo to your original payment method. When the refund appears depends on Waffo and your bank.");
  expect(refund).not.toMatch(/\b\d+\s+(?:(?:business|calendar)\s+)?days?\b/i);
});

it("links from the terms refund section to the full refund policy", () => {
  const terms = readFileSync(join(site, "terms", "index.html"), "utf8");
  expect(terms).toMatch(/<h2>Refunds<\/h2>\s*<p>We do not refund delivered PDFs that open normally[^<]+<a href="\/refund\/">Refund Policy<\/a>/);
});

it("identifies Waffo as the Merchant of Record for paid statements", () => {
  const terms = readFileSync(join(site, "terms", "index.html"), "utf8");
  expect(terms).toContain('When paid checkout is available, <strong>Waffo</strong> collects payment for all paid orders in USD as the Merchant of Record.');
});

it("states the grounds for suspension or termination and how to request closure", () => {
  const terms = readFileSync(join(site, "terms", "index.html"), "utf8");
  const termination = terms.match(/<h2>Breach and termination<\/h2>\s*<p>([^\n]+)<\/p>/)?.[1];
  expect(termination).toContain("These Terms apply for as long as you use MyForm413.");
  expect(termination).toContain("We may suspend or terminate your access if you materially breach these Terms, if we reasonably suspect fraudulent activity, or if required by law.");
  expect(termination).toContain('To request closure of your access, contact <!--email_off--><a href="mailto:hello@myform413.com">hello@myform413.com</a><!--/email_off-->.');
  expect(termination).toContain('Any refund is subject to our <a href="/refund/">Refund Policy</a> and applicable law.');
});

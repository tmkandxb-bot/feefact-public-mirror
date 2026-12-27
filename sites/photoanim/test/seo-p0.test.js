import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE_DIR = resolve(__dirname, '..');

const EXPECTED_ROUTES = [
  '/',
  '/image-prompt-generator/',
  '/ai-prompt-optimizer/',
  '/pricing/',
  '/privacy/',
  '/terms/',
  '/refund/',
  '/disclaimer/',
  '/contact/',
  '/photo-to-animation-prompt-generator/',
  '/image-to-video-prompt/',
  '/photo-to-anime-prompt/',
  '/product-photo-animation-prompt/',
  '/old-photo-animation-prompt/',
  '/prompt-templates/',
  '/lighting-vocabulary-image-prompts/',
];

const ARTICLE_ROUTES = [
  '/photo-to-animation-prompt-generator/',
  '/image-to-video-prompt/',
  '/photo-to-anime-prompt/',
  '/product-photo-animation-prompt/',
  '/old-photo-animation-prompt/',
  '/lighting-vocabulary-image-prompts/',
];

function routeToFile(route) {
  return route === '/'
    ? resolve(SITE_DIR, 'index.html')
    : resolve(SITE_DIR, route.replace(/^\//, ''), 'index.html');
}

function parseJsonLd(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return blocks.map((m) => JSON.parse(m[1]));
}

describe('PhotoAnim PA-SEO P0 compliance', () => {
  const pageHtml = Object.fromEntries(
    EXPECTED_ROUTES.map((r) => [r, readFileSync(routeToFile(r), 'utf8')])
  );

  it('has 0 feefact.com cross-category links across all static HTML pages', () => {
    for (const [route, html] of Object.entries(pageHtml)) {
      expect(html, route).not.toMatch(/feefact\.com/i);
    }
    for (const aux of ['404.html', 'payment-success/index.html']) {
      expect(readFileSync(resolve(SITE_DIR, aux), 'utf8'), aux).not.toMatch(/feefact\.com/i);
    }
  });

  it('has no /guides/ route references and no broken internal links across all 16 pages', () => {
    const validRoutes = new Set([...EXPECTED_ROUTES, '/sitemap.xml', '/llms.txt', '/llms-full.txt']);
    for (const [route, html] of Object.entries(pageHtml)) {
      const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map((m) => m[1]);
      for (const h of hrefs) {
        expect(h, `${route} -> ${h}`).not.toMatch(/^(\/|https:\/\/photoanim\.net\/)guides\//i);
        if (h.startsWith('/') && !h.startsWith('/assets/')) {
          const clean = h.split('#')[0].split('?')[0];
          expect(validRoutes.has(clean), `Broken internal link on ${route}: ${h}`).toBe(true);
        }
      }
    }
  });

  it('gives every one of the 16 canonical pages inbound links from all 15 other pages', () => {
    const routes = new Set(EXPECTED_ROUTES);
    const inboundSources = Object.fromEntries(EXPECTED_ROUTES.map((r) => [r, new Set()]));
    for (const [src, html] of Object.entries(pageHtml)) {
      const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)].map((m) => m[1]);
      for (const h of hrefs) {
        let norm = h.split('#')[0].split('?')[0];
        if (norm.startsWith('https://photoanim.net')) {
          norm = norm.slice('https://photoanim.net'.length) || '/';
        }
        if (routes.has(norm) && norm !== src) {
          inboundSources[norm].add(src);
        }
      }
    }
    for (const route of EXPECTED_ROUTES) {
      expect(inboundSources[route].size, `Inbound unique pages for ${route}`).toBe(15);
    }
  });

  it('has valid JSON-LD on every page with Organization + WebSite on home, BreadcrumbList on inner pages (except /pricing/), and Article on 6 guide/reference pages', () => {
    const homeLd = parseJsonLd(pageHtml['/']);
    expect(homeLd.some((o) => o['@type'] === 'Organization')).toBe(true);
    expect(homeLd.some((o) => o['@type'] === 'WebSite')).toBe(true);

    for (const route of EXPECTED_ROUTES) {
      const blocks = parseJsonLd(pageHtml[route]);
      expect(blocks.length, `JSON-LD count on ${route}`).toBeGreaterThan(0);
      if (route !== '/' && route !== '/pricing/') {
        const bc = blocks.find((o) => o['@type'] === 'BreadcrumbList');
        expect(bc, `BreadcrumbList missing on ${route}`).toBeTruthy();
        expect(bc.itemListElement.length).toBeGreaterThanOrEqual(2);
      }
      if (ARTICLE_ROUTES.includes(route)) {
        const art = blocks.find((o) => o['@type'] === 'Article');
        expect(art, `Article JSON-LD missing on ${route}`).toBeTruthy();
        expect(art.headline).toBeTruthy();
        expect(art.description).toBeTruthy();
        expect(art.mainEntityOfPage?.['@id']).toBe(`https://photoanim.net${route}`);
      }
    }
  });

  it('keeps sitemap.xml, llms.txt, and llms-full.txt synchronized at 16/16 canonical URLs with zero /guides/ links', () => {
    const sitemap = readFileSync(resolve(SITE_DIR, 'sitemap.xml'), 'utf8');
    const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(sitemapUrls.length).toBe(16);
    const expectedUrls = EXPECTED_ROUTES.map((r) => `https://photoanim.net${r}`);
    expect(new Set(sitemapUrls)).toEqual(new Set(expectedUrls));

    for (const fname of ['llms.txt', 'llms-full.txt']) {
      const text = readFileSync(resolve(SITE_DIR, fname), 'utf8');
      expect(text, fname).not.toMatch(/\/guides\//i);
      for (const url of expectedUrls) {
        expect(text, `${fname} missing ${url}`).toContain(`(${url})`);
      }
    }
  });
});

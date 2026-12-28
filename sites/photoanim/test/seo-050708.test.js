import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SITE_DIR = resolve(__dirname, '..');
const REPO_DIR = resolve(SITE_DIR, '..', '..');

const ROUTES = [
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
const LEGAL = ['/privacy/', '/terms/', '/refund/', '/disclaimer/', '/contact/'];
const LONGTAIL = ROUTES.filter((r) => r !== '/pricing/' && !LEGAL.includes(r));
const INVERTED_FIXED = [
  '/image-to-video-prompt/',
  '/old-photo-animation-prompt/',
  '/photo-to-animation-prompt-generator/',
  '/photo-to-anime-prompt/',
  '/product-photo-animation-prompt/',
  '/ai-prompt-optimizer/',
  '/image-prompt-generator/',
];

function fileFor(route) {
  return route === '/' ? resolve(SITE_DIR, 'index.html') : resolve(SITE_DIR, route.slice(1), 'index.html');
}
const read = (p) => readFileSync(p, 'utf8');
const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
const strip = (s) => decode(s.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function meta(html, attr, name) {
  const re = new RegExp('<meta ' + attr + '="' + name + '" content="([^"]*)"');
  const m = html.match(re);
  return m ? decode(m[1]) : null;
}
function title(html) {
  return decode(html.match(/<title>(.*?)<\/title>/s)[1]);
}
function mainOf(html) {
  return html.slice(html.indexOf('<main'), html.indexOf('</main>'));
}
function h2List(html) {
  return [...mainOf(html).matchAll(/<h2\b([^>]*)>([\s\S]*?)<\/h2>/g)]
    .filter((m) => !/panel-title/.test(m[1]))
    .map((m) => ({ text: strip(m[2]), index: m.index }));
}

describe('PA-SEO-05 AI model semantic clusters + inverted H2 layout', () => {
  const models = ['Midjourney', 'Flux', 'Nano Banana', 'Runway', 'Kling', 'Pika', 'Luma', 'Sora'];
  for (const route of ['/', '/image-prompt-generator/', '/ai-prompt-optimizer/']) {
    it(route + ' covers the AI image/video model keyword cluster without partnership claims', () => {
      const html = read(fileFor(route));
      const text = strip(mainOf(html));
      for (const m of models) expect(text, route + ' mentions ' + m).toContain(m);
      expect(text).toMatch(/Hailuo/);
      expect(text).toMatch(/image-to-video tool/i);
      expect(text).not.toMatch(/official partner|in partnership with|endorsed by/i);
    });
  }

  it('has no substantive H2 after the closing CTA / Related guides block on any of the 16 pages', () => {
    for (const route of ROUTES) {
      const html = read(fileFor(route));
      const main = mainOf(html);
      const heads = h2List(html);
      const closingIdx = [];
      for (const m of main.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)) {
        const t = strip(m[1]);
        if (/^Related guides and tools$/i.test(t) || /^Explore more PhotoAnim tools$/i.test(t) || /^Ready to /i.test(t)) {
          closingIdx.push(m.index);
        }
      }
      // Tool pages have no closing Related/CTA block; their FAQ is the closing block.
      if (route === '/image-prompt-generator/' || route === '/ai-prompt-optimizer/') {
        const faq = heads.find((h) => /^Frequently asked questions$/i.test(h.text));
        expect(faq, route).toBeTruthy();
        closingIdx.push(faq.index);
      }
      if (!closingIdx.length) continue;
      const first = Math.max(...closingIdx); // last closing block (homepage: Explore more, then closing CTA)
      const after = heads.filter((h) => h.index > first);
      expect(after.map((h) => h.text), route + ' has H2 after closing block').toEqual([]);
    }
  });

  it('keeps the moved editorial sections on the reordered pages, before FAQ', () => {
    for (const route of INVERTED_FIXED) {
      const html = read(fileFor(route));
      const heads = h2List(html).map((h) => h.text);
      const moved = heads.findIndex((t) => /^Common mistakes|^More mistakes/.test(t));
      expect(moved, route + ' moved section present').toBeGreaterThan(-1);
      const faq = heads.findIndex((t) => /^Frequently asked questions$/i.test(t));
      expect(moved, route + ' moved section before FAQ').toBeLessThan(faq);
      expect((html.match(/<section\b/g) || []).length).toBe((html.match(/<\/section>/g) || []).length);
    }
  });

  it('places the production homepage sections before Explore more / closing CTA', () => {
    const heads = h2List(read(fileFor('/'))).map((h) => h.text);
    const five = heads.indexOf('Five situations where an image to prompt generator earns its keep');
    expect(five).toBeGreaterThan(-1);
    expect(heads.indexOf('Common mistakes when turning a photo into a prompt')).toBeGreaterThan(five);
    expect(five).toBeLessThan(heads.indexOf('Explore more PhotoAnim tools'));
    expect(five).toBeLessThan(heads.findIndex((t) => /^Ready to /.test(t)));
  });
});

describe('PA-SEO-07 long-tail Title/Meta CTR + intent split', () => {
  it('keeps title <= 60 and meta description <= 155 chars on long-tail content/tool pages', () => {
    for (const route of LONGTAIL) {
      const html = read(fileFor(route));
      expect(title(html).length, route + ' title length').toBeLessThanOrEqual(60);
      expect(meta(html, 'name', 'description').length, route + ' description length').toBeLessThanOrEqual(155);
    }
  });

  it('aligns og:title/og:description/twitter:title/twitter:description with title/description', () => {
    for (const route of [...LONGTAIL, ...LEGAL]) {
      const html = read(fileFor(route));
      const t = title(html);
      const d = meta(html, 'name', 'description');
      expect(meta(html, 'property', 'og:title'), route).toBe(t);
      expect(meta(html, 'name', 'twitter:title'), route).toBe(t);
      expect(meta(html, 'property', 'og:description'), route).toBe(d);
      expect(meta(html, 'name', 'twitter:description'), route).toBe(d);
    }
  });

  it('gives synonymous pages distinct titles, descriptions and H1s', () => {
    const groups = [
      ['/', '/image-prompt-generator/', '/ai-prompt-optimizer/'],
      ['/photo-to-animation-prompt-generator/', '/image-to-video-prompt/', '/photo-to-anime-prompt/'],
    ];
    for (const g of groups) {
      const ts = g.map((r) => title(read(fileFor(r))));
      const ds = g.map((r) => meta(read(fileFor(r)), 'name', 'description'));
      const hs = g.map((r) => strip(read(fileFor(r)).match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1]));
      expect(new Set(ts).size).toBe(g.length);
      expect(new Set(ds).size).toBe(g.length);
      expect(new Set(hs).size).toBe(g.length);
    }
    const all = LONGTAIL.map((r) => title(read(fileFor(r))));
    expect(new Set(all).size).toBe(all.length);
  });

  it('adds an above-the-fold intent cue on the overlapping tool and guide pages', () => {
    const expectCue = {
      '/': 'Start here if you have a photo',
      '/image-prompt-generator/': 'Start here if you have no photo',
      '/ai-prompt-optimizer/': 'Start here if you already have a draft prompt',
      '/photo-to-animation-prompt-generator/': 'step-by-step workflow',
      '/image-to-video-prompt/': 'prompt anatomy',
      '/photo-to-anime-prompt/': 'anime style',
    };
    for (const [route, cue] of Object.entries(expectCue)) {
      const html = read(fileFor(route));
      const m = html.match(/<p class="small intent-cue">([\s\S]*?)<\/p>/);
      expect(m, route + ' intent cue').toBeTruthy();
      expect(strip(m[1])).toContain(cue);
      const lead = html.indexOf('<p class="lead"');
      expect(m.index).toBeGreaterThan(lead);
      expect(m.index).toBeLessThan(html.indexOf('</section>', lead));
    }
  });

  it('keeps llms-full.txt aligned with the published titles and descriptions', () => {
    const lf = read(resolve(SITE_DIR, 'llms-full.txt'));
    for (const route of LONGTAIL) {
      const html = read(fileFor(route));
      const line = '- [' + title(html) + '](https://photoanim.net' + route + '): ' + meta(html, 'name', 'description');
      expect(lf, route).toContain(line);
    }
  });
});

describe('PA-SEO-08 caching, legal og:image, 404 recovery', () => {
  it('ships Cloudflare Pages _headers with long-cache assets and revalidated HTML', () => {
    const p = resolve(SITE_DIR, '_headers');
    expect(existsSync(p)).toBe(true);
    const h = read(p);
    expect(h).toMatch(/^\/assets\/\*\s*\n\s*!\s*Cache-Control\s*\n\s*Cache-Control:\s*public,\s*max-age=\d{6,}/m);
    expect(h).toMatch(/^\/\*\s*\n\s*Cache-Control:\s*public,\s*max-age=0,\s*must-revalidate/m);
    for (const sec of ['Content-Security-Policy:', 'Strict-Transport-Security:', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: SAMEORIGIN', 'Referrer-Policy:']) {
      expect(h).toContain(sec);
    }
    expect(h).toMatch(/\/payment-success\/\s*\n\s*!\s*Cache-Control\s*\n\s*Cache-Control:\s*no-store/);
  });

  it('gives all 5 legal pages the existing site og:image and twitter:image', () => {
    for (const route of LEGAL) {
      const html = read(fileFor(route));
      expect(meta(html, 'property', 'og:image'), route).toBe('https://photoanim.net/assets/og.png');
      expect(meta(html, 'name', 'twitter:image'), route).toBe('https://photoanim.net/assets/og.png');
      expect(meta(html, 'name', 'twitter:card'), route).toBe('summary_large_image');
    }
    expect(existsSync(resolve(SITE_DIR, 'assets/og.png'))).toBe(true);
    const png = readFileSync(resolve(SITE_DIR, 'assets/og.png'));
    expect(png.subarray(1, 4).toString()).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
  });

  it('adds structured 404 recovery links to tools, templates, guides and lighting vocabulary', () => {
    const html = read(resolve(SITE_DIR, '404.html'));
    const want = [
      '/',
      '/image-prompt-generator/',
      '/ai-prompt-optimizer/',
      '/prompt-templates/',
      '/photo-to-animation-prompt-generator/',
      '/image-to-video-prompt/',
      '/photo-to-anime-prompt/',
      '/product-photo-animation-prompt/',
      '/old-photo-animation-prompt/',
      '/lighting-vocabulary-image-prompts/',
    ];
    const hrefs = [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);
    for (const w of want) expect(hrefs, '404 links ' + w).toContain(w);
    expect(html).toMatch(/<h2[^>]*>Prompt tools<\/h2>/);
    expect(html).toMatch(/<h2[^>]*>Guides and resources<\/h2>/);
    expect(html).toContain('class="card"');
    expect(html).toContain('/assets/style.css');
    expect(html).toMatch(/noindex, follow/);
    expect(html).not.toMatch(/feefact\.com/i);
  });
});

describe('G-1226-6 red lines', () => {
  it('has 0 feefact.com and 0 /guides/ references across all photoanim HTML', () => {
    const files = [...ROUTES.map(fileFor), resolve(SITE_DIR, '404.html'), resolve(SITE_DIR, 'payment-success/index.html')];
    for (const f of files) {
      const html = read(f);
      expect(html, f).not.toMatch(/feefact\.com/i);
      expect(html, f).not.toMatch(/href="(?:https:\/\/photoanim\.net)?\/guides\//i);
    }
  });

  it('does not modify worker/ or pricing/index.html relative to origin/main', () => {
    let base = null;
    for (const ref of ['origin/main', 'main']) {
      try {
        execFileSync('git', ['rev-parse', '--verify', ref], { cwd: REPO_DIR, stdio: 'ignore' });
        base = ref;
        break;
      } catch {}
    }
    if (!base) return;
    const out = execFileSync('git', ['diff', '--name-only', base, '--', 'sites/photoanim/worker', 'sites/photoanim/pricing/index.html'], { cwd: REPO_DIR }).toString().trim();
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'sites/photoanim/worker', 'sites/photoanim/pricing/index.html'], { cwd: REPO_DIR }).toString().trim();
    expect(out).toBe('');
    expect(dirty).toBe('');
  });

  it('has 0 funnel.js references on every non-pricing HTML page (live /assets/funnel.js is 404)', () => {
    const files = [...ROUTES.map(fileFor), resolve(SITE_DIR, '404.html'), resolve(SITE_DIR, 'payment-success/index.html')]
      .filter((f) => !f.includes('/pricing/'));
    expect(files.length).toBeGreaterThanOrEqual(17);
    for (const f of files) {
      expect(read(f), f).not.toMatch(/funnel\.js/i);
    }
  });

  it('restores the live production homepage Turnstile mount and email-verification wording', () => {
    const home = read(fileFor('/'));
    expect(home).toContain('<meta name="turnstile-sitekey"');
    expect(home).toContain('id="turnstile-widget"');
    expect(home).toContain('<span id="quota-text">1 free guest try · Free tier: 5/day with email verification (General format)</span>');
    expect(home).not.toContain('Generation fails on our side? The credit is returned automatically in most cases');
    const q = 'Do I need to sign up to use the free conversions? How does email verification work?';
    expect(home.split(q).length - 1).toBe(2);
    expect(home).toContain('<summary>' + q + '</summary>');
    expect(home).toContain('"name": "' + q + '"');
  });

  it('restores the live production privacy and terms body wording', () => {
    const privacy = read(fileFor('/privacy/'));
    expect(privacy).not.toContain('First-party funnel analytics');
    expect(privacy).not.toContain('credit_ledger');
    expect(read(fileFor('/terms/'))).toContain('Guests receive 1 free conversion try with no signup, and free users who verify their email with a 6-digit code');
  });

  it('detaches the inherited /* Cache-Control before route-specific Cache-Control in _headers', () => {
    const h = read(resolve(SITE_DIR, '_headers'));
    for (const route of ['/assets/*', '/payment-success/', '/payment-success']) {
      const idx = h.split('\n').findIndex((l) => l.trim() === route);
      expect(idx, route).toBeGreaterThanOrEqual(0);
      const lines = h.split('\n');
      expect(lines[idx + 1].trim(), route).toBe('! Cache-Control');
      expect(lines[idx + 2].trim(), route).toMatch(/^Cache-Control:/);
    }
  });

  it('syncs the prompt-templates CollectionPage name with the updated title', () => {
    const html = read(fileFor('/prompt-templates/'));
    const title = html.match(/<title>([^<]*)<\/title>/)[1].replace(/&amp;/g, '&');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const flat = blocks.flatMap((b) => (Array.isArray(b['@graph']) ? b['@graph'] : [b]));
    const cp = flat.find((b) => b['@type'] === 'CollectionPage');
    expect(cp).toBeTruthy();
    expect(cp.name).toBe(title);
  });
});


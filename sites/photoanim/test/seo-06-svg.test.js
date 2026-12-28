import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

const SITE_DIR = resolve(__dirname, '..');
const DIAGRAM_DIR = join(SITE_DIR, 'assets', 'diagrams');
const read = (rel) => readFileSync(join(SITE_DIR, rel), 'utf8');

const SVGS = [
  ['photoanim-ui-workflow-card.svg', '0 0 960 520'],
  ['lighting-three-point-setup.svg', '0 0 880 440'],
  ['lighting-portrait-patterns.svg', '0 0 960 420'],
  ['lighting-color-temperature-scale.svg', '0 0 920 340'],
  ['lighting-hard-vs-soft-diffuser.svg', '0 0 880 380'],
];
const MOBILE = [
  'photoanim-ui-workflow-card-mobile.svg',
  'lighting-three-point-setup-mobile.svg',
  'lighting-portrait-patterns-mobile.svg',
  'lighting-color-temperature-scale-mobile.svg',
  'lighting-hard-vs-soft-diffuser-mobile.svg',
];

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
}

function walkHtml(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name === 'worker' || name === 'test' || name === 'node_modules') continue;
      walkHtml(p, out);
    } else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

describe('PA-SEO-06 original SVG diagrams', () => {
  it('ships the five required self-contained SVG diagrams plus mobile variants', () => {
    for (const [file, vb] of SVGS) {
      expect(existsSync(join(DIAGRAM_DIR, file)), file).toBe(true);
      const svg = readFileSync(join(DIAGRAM_DIR, file), 'utf8');
      expect(svg, file).toContain('<svg');
      expect(svg, file).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svg, file).toContain('viewBox="' + vb + '"');
      expect(svg, file).toMatch(/role="img"/);
      expect(svg, file).toMatch(/<title[\s>]/);
      expect(svg, file).toMatch(/<desc[\s>]/);
    }
    for (const file of MOBILE) expect(existsSync(join(DIAGRAM_DIR, file)), file).toBe(true);
  });

  it('keeps every diagram SVG free of scripts, raster images and external references', () => {
    const files = readdirSync(DIAGRAM_DIR).filter((f) => f.endsWith('.svg'));
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      const svg = readFileSync(join(DIAGRAM_DIR, file), 'utf8');
      expect(svg, file).not.toMatch(/<script/i);
      expect(svg, file).not.toMatch(/<image[\s>]/i);
      expect(svg, file).not.toMatch(/<foreignObject/i);
      expect(svg, file).not.toMatch(/@import/i);
      expect(svg, file).not.toMatch(/(?:href|src)\s*=\s*["']\s*(?:https?:)?\/\//i);
      expect(svg, file).not.toMatch(/url\(\s*["']?\s*(?:https?:)?\/\//i);
      expect(svg, file).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(svg, file).toMatch(/viewBox="0 0 [\d.]+ [\d.]+"/);
      expect(svg, file).toMatch(/<title[\s>]/);
      expect(svg, file).toMatch(/<desc[\s>]/);
      expect(svg.trim().startsWith('<svg'), file).toBe(true);
      expect(svg.trim().endsWith('</svg>'), file).toBe(true);
      expect(svg, file).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;|#\d+;)/);
    }
  });

  it('embeds the homepage UI workflow card without disturbing live production markers', () => {
    const html = read('index.html');
    const img = html.match(/<img[^>]+photoanim-ui-workflow-card\.svg[^>]*>/)?.[0] ?? '';
    expect(img).not.toBe('');
    expect(img).toMatch(/alt="[^"]{40,}"/);
    expect(img).toMatch(/width="960"/);
    expect(img).toMatch(/height="520"/);
    expect(img).toMatch(/loading="lazy"/);
    expect(img).toMatch(/decoding="async"/);
    expect(html).toMatch(/<figure class="diagram-card">[\s\S]*photoanim-ui-workflow-card\.svg[\s\S]*<figcaption>[\s\S]*<\/figcaption>[\s\S]*<\/figure>/);
    const toolStart = html.indexOf('id="tool"');
    expect(html.indexOf('photoanim-ui-workflow-card.svg')).toBeGreaterThan(html.indexOf('</section>', toolStart));
    expect(html).toContain('name="turnstile-sitekey"');
    expect(html).toContain('id="turnstile-widget"');
    expect(html).toContain('id="quota-text"');
    expect(html).toContain('id="paywall-copy"');
    expect(html).toContain('How does email verification work');
    expect(html).not.toContain('funnel.js');
    expect((html.match(/<footer\b/g) || []).length).toBe(1);
    expect((html.match(/class="footer-grid"/g) || []).length).toBe(1);
  });

  it('embeds all four lighting diagrams on the lighting vocabulary page', () => {
    const html = read('lighting-vocabulary-image-prompts/index.html');
    for (const file of ['lighting-three-point-setup.svg', 'lighting-portrait-patterns.svg', 'lighting-color-temperature-scale.svg', 'lighting-hard-vs-soft-diffuser.svg']) {
      const img = html.match(new RegExp('<img[^>]+/assets/diagrams/' + file.replace('.', '\\.') + '[^>]*>'))?.[0] ?? '';
      expect(img, file).not.toBe('');
      expect(img, file).toMatch(/alt="[^"]{40,}"/);
      expect(img, file).toMatch(/width="\d+"/);
      expect(img, file).toMatch(/height="\d+"/);
      expect(img, file).toMatch(/loading="lazy"/);
      expect(img, file).toMatch(/decoding="async"/);
    }
    expect((html.match(/<figure class="diagram-card">/g) || []).length).toBe(4);
    expect((html.match(/<figcaption>/g) || []).length).toBe(4);
    expect((html.match(/<footer\b/g) || []).length).toBe(1);
    expect((html.match(/class="footer-grid"/g) || []).length).toBe(1);
  });

  it('styles diagram cards responsively', () => {
    const css = read('assets/style.css');
    expect(css).toMatch(/\.diagram-card\s*\{/);
    expect(css).toMatch(/img,\s*svg\s*\{\s*max-width:\s*100%;\s*height:\s*auto;/);
    expect(css).toMatch(/\.diagram-card img\s*\{[^}]*max-width:\s*100%/);
  });

  it('parses every JSON-LD block on the modified pages', () => {
    for (const rel of ['index.html', 'lighting-vocabulary-image-prompts/index.html']) {
      const blocks = jsonLdBlocks(read(rel));
      expect(blocks.length, rel).toBeGreaterThan(0);
      for (const b of blocks) expect(() => JSON.parse(b), rel).not.toThrow();
    }
  });

  it('adds no /guides/ or feefact.com links in pages or diagrams', () => {
    const files = [...walkHtml(SITE_DIR), ...readdirSync(DIAGRAM_DIR).map((f) => join(DIAGRAM_DIR, f))];
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/feefact\.com/i);
      expect(text, f).not.toMatch(/(?:href|src)=["'](?:https:\/\/photoanim\.net)?\/guides\//i);
    }
  });
});

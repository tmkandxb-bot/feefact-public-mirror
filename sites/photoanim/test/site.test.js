import { expect, it } from 'vitest';

const pages = import.meta.glob('../**/*.html', { eager: true, query: '?raw', import: 'default' });

it.each(Object.entries(pages))('%s shows the support contact and no legacy processor copy', (_, page) => {
  const footer = page.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  expect(footer).toContain('Questions or support: <a href="mailto:admin@photoanim.net">admin@photoanim.net</a>');
  expect(page).not.toContain('Dodo Payments');
});

it('discloses the actual AI model and limits the output to text prompts', () => {
  const terms = pages['../terms/index.html'];
  expect(terms).toContain('gemini-3.5-flash-lite');
  expect(terms).toContain('PhotoAnim does not generate images, videos or audio.');
  expect(terms).toContain('Breach and termination');
});

it('refunds the unused prepaid portion pro rata when PhotoAnim terminates without user breach', () => {
  expect(pages['../terms/index.html']).toContain('other than your breach of these Terms, we will refund the prepaid, unused portion of your purchase on a pro-rata basis');
  expect(pages['../refund/index.html']).toContain('refund the prepaid, unused portion of your purchase on a pro-rata basis');
});

it('limits free-pass email use, explains deletion requests, and lists Waffo Prompt Sift', () => {
  const privacy = pages['../privacy/index.html'];
  expect(privacy).toContain('only to send the verification code and to determine your eligibility for the free daily quota');
  expect(privacy).toContain('request deletion of your free-pass email record at any time by emailing <a href="mailto:admin@photoanim.net">admin@photoanim.net</a>');
  expect(privacy).toContain('<strong>Waffo Prompt Sift:</strong>');
  expect(privacy).not.toContain('pending operator confirmation');
});

it('states Pro auto-renewal and end-of-period cancellation on the pricing card', () => {
  const pricing = pages['../pricing/index.html'];
  expect(pricing).toContain('Renews automatically every month until you cancel');
  expect(pricing).toContain('Cancel anytime; Pro stays active until the end of the paid month');
});

it('shows wallet acceptance alongside paid plans before the checkout drawer opens', () => {
  expect(pages['../pricing/index.html']).toMatch(/data-pricing-plan="pro_monthly"[\s\S]*?Apple Pay \/ Google Pay accepted[^<]*<\/p>\s*<!-- Inline Checkout Drawer -->/);
  expect(pages['../index.html']).toMatch(/data-checkout-plan="pro_monthly"[\s\S]*?Apple Pay \/ Google Pay accepted[^<]*<\/p>\s*<!-- Inline Checkout Email Drawer -->/);
});

it('discloses server-side paid prompt history in D1 and how to delete it', () => {
  const privacy = pages['../privacy/index.html'];
  expect(privacy).toContain('Cloudflare D1 (<code>prompt_history</code>)');
  expect(privacy).toContain('There is no automatic expiration for saved prompt history');
  expect(privacy).toContain('with your credit code and we will delete the prompt history linked to it');
});

it('states Waffo\'s 1-hour cancellation cutoff before the billing period ends', () => {
  expect(pages['../refund/index.html']).toContain('cancel at least 1 hour before the end of the current billing period');
  expect(pages['../terms/index.html']).toContain('cancel at least 1 hour before the end of the current billing month');
});

it('identifies both paid plans as digital products and names the Merchant of Record', () => {
  const refund = pages['../refund/index.html'];
  expect(refund).toContain('The 200 Credits Pack and Pro Monthly are digital products.');
  expect(refund).toContain('Merchant of Record: Waffo');
  expect(refund).toContain('1,000 image-to-prompt conversions per billing month');
});

it('discloses output moderation, withheld conversions, and audit records', () => {
  const disclaimer = pages['../disclaimer/index.html'];
  expect(disclaimer).toContain('images only, not user-written prompts');
  expect(disclaimer).toContain('before showing them to you, we scan the generated text with Waffo Prompt Sift');
  expect(disclaimer).toContain('only if every scan returns <code>allow</code>');
  expect(disclaimer).toMatch(/<code>review<\/code> or <code>block<\/code>.*instead of delivering.*return its reserved quota or credits/);
  expect(disclaimer).toContain('<code>requestId</code>), we record it against the conversion for audit spot checks');
});

it.each(Object.entries(pages))('%s has no hardcoded Test Mode checkout copy', (_, page) => {
  expect(page).not.toMatch(/Test Mode/i);
  expect(page).not.toMatch(/no real charge/i);
  expect(page).not.toMatch(/live merchant review is pending/i);
});

it('keeps checkout mode note placeholders and unchanged pricing/cap on home and pricing pages', () => {
  const home = pages['../index.html'];
  const pricing = pages['../pricing/index.html'];
  expect(home).toContain('id="checkout-mode-note"');
  expect(pricing).toContain('id="pricing-mode-note"');
  for (const page of [home, pricing]) {
    expect(page).toContain('$4.99');
    expect(page).toContain('200 credits');
    expect(page).toContain('$9.99');
    expect(page).toContain('1,000');
  }
});

it('states credit return on generation failure without absolute guarantee on home and pricing pages', () => {
  const copy = "Generation fails on our side? The credit is returned automatically in most cases — if it isn't, contact admin@photoanim.net and we'll restore it.";
  expect(pages['../index.html']).not.toContain('Your credit is automatically returned.');
  expect(pages['../pricing/index.html']).not.toContain('Your credit is automatically returned.');
  // Live production homepage (photoanim.net, 2026-12-28) no longer carries this sentence; pricing still does.
  expect(pages['../index.html']).not.toContain(copy);
  expect(pages['../pricing/index.html']).toContain(copy);
});

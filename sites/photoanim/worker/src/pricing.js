// Fixed pricing and quota rules for photoanim.net (owner-approved 2026-11-28).
// Never invent or alter prices without explicit owner approval.
import { waffoConfig } from './waffo.js';

export const CURRENCY = 'USD';

export const PLANS = Object.freeze({
  credits_200: Object.freeze({
    id: 'credits_200',
    type: 'one_time',
    amountCents: 499,
    amount: '4.99',
    currency: CURRENCY,
    credits: 200,
    label: '200 Credits Pack',
  }),
  pro_monthly: Object.freeze({
    id: 'pro_monthly',
    type: 'subscription',
    amountCents: 999,
    amount: '9.99',
    currency: CURRENCY,
    interval: 'month',
    credits: 0,
    label: 'Pro Monthly',
  }),
});

export const QUOTAS = Object.freeze({
  GUEST_LIFETIME_LIMIT: 1,
  GUEST_GLOBAL_DAILY_LIMIT: 200,              // all guest conversions combined, UTC day
  FREE_DAILY_LIMIT: 5,
  PRO_MONTHLY_LIMIT: 1000,                   // conversions per billing period (owner decision 2026-11-29; was unlimited)
  FREE_BATCH_MAX: 1,
  PAID_BATCH_MAX: 10,
  MAX_IMAGE_BYTES: 2 * 1024 * 1024,          // 2 MiB per image (10x base64 ~27 MiB, well within 128 MB CF Worker memory)
  MAX_REQUEST_BYTES: 28 * 1024 * 1024,       // 28 MiB hard request body cap
  ALLOWED_MIME_TYPES: Object.freeze(['image/jpeg', 'image/png', 'image/webp', 'image/gif']),
  ALL_FORMATS: Object.freeze(['midjourney', 'flux', 'nano_banana', 'general']),
  FREE_FORMATS: Object.freeze(['general']),
});

export const DISCLAIMER = 'PhotoAnim does not generate images, videos or audio.';

export function getPlan(planId) {
  return Object.prototype.hasOwnProperty.call(PLANS, planId) ? PLANS[planId] : null;
}

export function productIdForPlan(env, planId) {
  if (planId === 'credits_200') return String(env.DODO_PRODUCT_ID_CREDITS_200 || '').trim();
  if (planId === 'pro_monthly') return String(env.DODO_PRODUCT_ID_PRO_MONTHLY || '').trim();
  return '';
}

export function waffoProductIdForPlan(env, planId) {
  const config = waffoConfig(env);
  if (planId === 'credits_200') return config?.creditsProductId || '';
  if (planId === 'pro_monthly') return config?.proProductId || '';
  return '';
}

export function planForProductId(env, productId) {
  if (!productId) return null;
  if (env.DODO_PRODUCT_ID_CREDITS_200 && productId === env.DODO_PRODUCT_ID_CREDITS_200) {
    return PLANS.credits_200;
  }
  if (env.DODO_PRODUCT_ID_PRO_MONTHLY && productId === env.DODO_PRODUCT_ID_PRO_MONTHLY) {
    return PLANS.pro_monthly;
  }
  return null;
}

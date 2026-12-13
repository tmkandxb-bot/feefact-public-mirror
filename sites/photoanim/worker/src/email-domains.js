// Which email addresses may claim the free pass (owner rule, 2026-11-29):
//   1. disposable / temporary mailbox domains are refused (DISPOSABLE_DOMAINS, including their subdomains);
//   2. only mainstream mailbox providers are accepted (ALLOWED_DOMAINS, exact match);
//   3. one mailbox is one free pass, so aliases of the same mailbox collapse to one canonical address.
// Edit the two lists here; nothing else needs to change.

export const ALLOWED_DOMAINS = new Set([
  // Google
  'gmail.com', 'googlemail.com',
  // Microsoft
  'outlook.com', 'hotmail.com', 'live.com', 'msn.com',
  'outlook.jp', 'outlook.fr', 'outlook.de', 'outlook.es', 'outlook.it', 'outlook.com.au', 'outlook.com.br',
  'hotmail.co.uk', 'hotmail.fr', 'hotmail.de', 'hotmail.it', 'hotmail.es', 'hotmail.co.jp',
  'live.co.uk', 'live.fr', 'live.de', 'live.cn', 'live.jp', 'live.com.au',
  // Yahoo / AOL
  'yahoo.com', 'ymail.com', 'rocketmail.com', 'aol.com',
  'yahoo.co.uk', 'yahoo.co.jp', 'yahoo.fr', 'yahoo.de', 'yahoo.it', 'yahoo.es',
  'yahoo.ca', 'yahoo.com.au', 'yahoo.com.br', 'yahoo.co.in', 'yahoo.com.tw', 'yahoo.com.hk',
  // Apple
  'icloud.com', 'me.com', 'mac.com',
  // Proton
  'proton.me', 'protonmail.com', 'pm.me',
  // Tencent
  'qq.com', 'foxmail.com', 'vip.qq.com',
  // NetEase
  '163.com', '126.com', 'yeah.net', 'vip.163.com', 'vip.126.com',
  // Sina / Sohu / Alibaba / carriers
  'sina.com', 'sina.cn', 'sohu.com', 'aliyun.com', '139.com', '189.cn',
  // GMX / WEB.DE
  'gmx.com', 'gmx.net', 'gmx.de', 'web.de',
  // Yandex / Mail.ru
  'yandex.com', 'yandex.ru', 'mail.ru',
  // Zoho
  'zoho.com', 'zohomail.com',
  // Naver / Kakao
  'naver.com', 'daum.net', 'hanmail.net', 'kakao.com',
]);

export const DISPOSABLE_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', '10minemail.com', '20minutemail.com', '1secmail.com', '1secmail.net', '1secmail.org',
  'mailinator.com', 'mailinator.net', 'mailinator2.com', 'yopmail.com', 'yopmail.fr', 'yopmail.net',
  'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'guerrillamail.biz', 'guerrillamail.de', 'guerrillamailblock.com',
  'sharklasers.com', 'grr.la', 'pokemail.net', 'spam4.me',
  'temp-mail.org', 'temp-mail.io', 'tempmail.com', 'tempmail.net', 'tempmail.dev', 'tempmail.plus', 'tempmailo.com',
  'tempail.com', 'tempr.email', 'tmpmail.org', 'tmpmail.net', 'tmail.ws', 'mail.tm', 'mail.gw',
  'throwawaymail.com', 'trashmail.com', 'trashmail.net', 'trashmail.de', 'trash-mail.com', 'wegwerfmail.de',
  'getnada.com', 'nada.email', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com', 'fakemail.net', 'fakemailgenerator.com',
  'mohmal.com', 'emailondeck.com', 'minuteinbox.com', 'mailnesia.com', 'mintemail.com', 'moakt.com',
  'burnermail.io', 'mytemp.email', 'inboxkitten.com', 'mailcatch.com', 'mailnull.com', 'spamgourmet.com',
  'discard.email', 'discardmail.com', 'getairmail.com', 'harakirimail.com', 'luxusmail.org', 'emailfake.com',
  'temporary-mail.net', 'tempinbox.com', 'mailsac.com', 'internxt.com', 'cs.email', 'dropmail.me',
  'linshiyouxiang.net', 'bccto.me', 'chacuo.net', '027168.com',
]);

// Lowercase, drop a "+tag", for Gmail ignore dots and the googlemail.com spelling, and fold Apple's
// me.com / mac.com spellings into icloud.com: all of these deliver to the same mailbox, so they must
// count as the same free pass.
export function canonicalEmail(email) {
  const at = email.lastIndexOf('@');
  let local = email.slice(0, at).toLowerCase();
  let domain = email.slice(at + 1).toLowerCase();
  const plus = local.indexOf('+');
  if (plus > 0) local = local.slice(0, plus);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (domain === 'me.com' || domain === 'mac.com') domain = 'icloud.com';
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return `${local}@${domain}`;
}

// Returns null when the address may claim the free pass, otherwise the refusal code.
export function emailDomainRefusal(email) {
  const domain = email.slice(email.lastIndexOf('@') + 1).toLowerCase();
  const labels = domain.split('.');
  for (let i = 0; i < labels.length - 1; i++) {
    if (DISPOSABLE_DOMAINS.has(labels.slice(i).join('.'))) return 'DISPOSABLE_EMAIL';
  }
  return ALLOWED_DOMAINS.has(domain) ? null : 'EMAIL_DOMAIN_NOT_ALLOWED';
}

// Verification email delivery for the free pass, via the Resend HTTP API.
// The code and the recipient address are never logged; failures log a fixed code only.

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

export function isEmailConfigured(env) {
  return Boolean(env.RESEND_API_KEY && env.FREE_PASS_EMAIL_FROM);
}

export async function sendVerificationEmail(env, { to, code, ttlMinutes, idempotencyKey }, fetchFn = fetch) {
  let res;
  try {
    res = await fetchFn(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        from: env.FREE_PASS_EMAIL_FROM,
        to: [to],
        subject: `${code} is your PhotoAnim verification code`,
        text: [
          `Your PhotoAnim verification code is ${code}.`,
          '',
          `Enter it on photoanim.net to unlock 5 free conversions per day. It expires in ${ttlMinutes} minutes and works once.`,
          '',
          'If you did not request this code, ignore this email.',
        ].join('\n'),
      }),
    });
  } catch {
    console.error('EMAIL_SEND_NETWORK_ERROR');
    return { ok: false };
  }
  if (!res.ok) {
    console.error('EMAIL_SEND_HTTP_ERROR', res.status);
    return { ok: false };
  }
  return { ok: true };
}

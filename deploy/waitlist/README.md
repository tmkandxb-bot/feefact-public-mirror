# FeeFact Pro waitlist: `feefact-api` handoff

The Next.js calculators send `POST /api/waitlist` with JSON `{ email, source }` to the existing `feefact-api` Worker. The default API base is `https://feefact-api.yixinyiyigaoqian.workers.dev`; a Next.js build can override it with `NEXT_PUBLIC_FEEFACT_API_BASE`. The calculators unlock on a 2xx response and link to `/pricing/`. No verification code or payment is required to unlock.

The Worker is not in this mirror. Add the following route to its existing router, before the fallback, and **replace `EXISTING_KV_BINDING`** with the Worker’s current KV binding used for webhook events and entitlement lookup. Check that its existing keys do not use bare email addresses before enabling this route. Do not reuse `/api/alerts`: it is for fee-change alerts. No new KV namespace, D1, or Resend Audience.

```js
// In the existing fetch handler:
if (new URL(request.url).pathname === "/api/waitlist") {
  return handleWaitlist(request, env.EXISTING_KV_BINDING);
}

// At module scope:
const emailPattern = new RegExp(String.raw`^[^\s@,]+@(?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?\.)+(?:(?:\p{L}\p{M}*){2,}|xn--[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)$`, "iu");

async function handleWaitlist(request, kv) {
  const allowedOrigin = "https://feefact.com";
  const origin = request.headers.get("Origin");
  const headers = new Headers({ Vary: "Origin" });
  if (origin === allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  const json = (body, status) => Response.json(body, { status, headers });

  if (origin && origin !== allowedOrigin) return json({ error: "Origin not allowed" }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") {
    headers.set("Allow", "POST, OPTIONS");
    return json({ error: "Method not allowed" }, 405);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }
  const emailInput = typeof body?.email === "string" ? body.email.trim() : "";
  const source = body?.source;
  if (emailInput.length > 254 || !emailPattern.test(emailInput)) {
    return json({ error: "Invalid email" }, 400);
  }
  if (typeof source !== "string" || source.length > 100 ||
      !/^(batch-sku-profit|calculator:[a-z0-9]+(?:-[a-z0-9]+)*)$/.test(source)) {
    return json({ error: "Invalid source" }, 400);
  }

  const email = emailInput.toLowerCase();
  try {
    const existing = await kv.get(email, "json");
    if (existing === null) {
      await kv.put(email, JSON.stringify({ email, source, createdAt: new Date().toISOString() }));
    }
    return json({ ok: true }, 200);
  } catch {
    return json({ error: "Waitlist temporarily unavailable" }, 503);
  }
}
```

An existing entry is not rewritten on repeat submission, preserving its original source and `createdAt`. KV reads are eventually consistent and the read/write pair is not atomic: concurrent first submissions can race. CORS grants browser access to the production origin above; it is not caller authentication. Explicitly allow a preview origin only in the staging Worker as needed.

Before deploying, check in staging that preflight permits the calculator origin, an invalid email returns 400 without writing, a valid email creates the normalized key with the expected value, and a repeat preserves the first timestamp. Verify that existing webhook, entitlement, and alerts routes still work, then confirm both calculators keep their summaries free, unlock on successful signup, and stay locked when the Worker rejects or fails a request. Do not test by writing to production KV from a preview.

# AGENTS.md — Three-Site Invariants & Unified Funnel Event Spec

Applies to `feefact` (`feefact.com`), `photoanim` (`photoanim.com`), and `myform413` (`myform413.com`).

## 1. Non-Negotiable Red Lines

- **Payment chain**: Never alter checkout logic, Waffo/Dodo product IDs, prices, or FeeFact live payment flow. Webhook changes are limited to peripheral hooks (writing `orders.source`, recording `paid` funnel events, and sending notifications).
- **Locked pricing**:
  - FeeFact: `$9.90/month`
  - PhotoAnim: `$4.99 / 200 credits`, `$9.99/month` Pro
  - MyForm413: `$29` standard, `$19` first statement
- **Deployment & PRs**: Bots open PRs only — never merge PRs, never deploy, never switch live/test payment modes, and never use `rsync --delete` on FeeFact.

---

## 2. Unified Self-Hosted Funnel Event Specification

All three sites share the same lightweight self-hosted funnel event contract (no Plausible or third-party paid analytics). Each site's Cloudflare Worker exposes `POST /api/event` and writes to its own D1 database (`funnel_events`).

### 2.1 Event Names (Canonical Enum)

| Event | Trigger | Written By |
| --- | --- | --- |
| `visit` | Initial page load / landing visit | Browser -> `POST /api/event` |
| `tool_use` | User runs the site's core tool (PhotoAnim: convert image; MyForm413: form step / export action; FeeFact: calculator / batch run) | Browser -> `POST /api/event` |
| `checkout_click` | User clicks a buy / upgrade / prepare-checkout CTA | Browser -> `POST /api/event` |
| `paid` | Payment confirmed on provider webhook (`order.completed` / `payment.succeeded` / `subscription.activated`) | Worker server-side only (never accepted from unauthenticated browser calls) |

### 2.2 Attribution (`source`) Payload

Captured once on first visit in the browser (`localStorage`) and attached to every `POST /api/event` and `POST /api/checkout` request:

```json
{
  "referrer": "https://www.reddit.com/r/...",
  "utm_source": "reddit",
  "utm_medium": "social",
  "utm_campaign": "launch_dec",
  "utm_content": null,
  "utm_term": null,
  "landing_page": "/pricing/?utm_source=reddit"
}
```

- All fields are optional strings, trimmed and capped (`referrer` <= 512 chars, `landing_page` / `page_path` <= 512 chars, each `utm_*` <= 128 chars). Empty strings normalize to `null`.
- First-touch attribution is persisted once per browser so later page navigation does not overwrite the original referrer/UTM/landing page. If a later visit carries new `utm_*` parameters when none were previously stored, those parameters may backfill the stored record.

### 2.3 `POST /api/event` Request & Response Contract

Request (`Content-Type: application/json`):

```json
{
  "event": "visit",
  "page_path": "/",
  "source": {
    "referrer": "https://google.com/",
    "utm_source": "google",
    "utm_medium": "organic",
    "utm_campaign": null,
    "utm_content": null,
    "utm_term": null,
    "landing_page": "/"
  },
  "meta": {
    "plan": "credits_200"
  }
}
```

- Allowed client `event` values: `visit`, `tool_use`, `checkout_click`. Unknown values or `paid` return `400 Bad Request`.
- Response on success: `202 Accepted` `{ "ok": true, "id": "ev_..." }`.
- Endpoint is strictly best-effort on the client (`keepalive: true`, errors swallowed) so analytics never blocks UX or checkout.

### 2.4 Unified D1 Schema (`funnel_events`)

Every site's D1 database uses the identical table definition:

```sql
CREATE TABLE IF NOT EXISTS funnel_events (
  id TEXT PRIMARY KEY,
  site TEXT NOT NULL,
  event TEXT NOT NULL,
  referrer TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_content TEXT,
  utm_term TEXT,
  landing_page TEXT,
  page_path TEXT,
  order_id TEXT,
  amount_cents INTEGER,
  currency TEXT,
  meta_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS funnel_events_event_created
  ON funnel_events (event, created_at);
CREATE INDEX IF NOT EXISTS funnel_events_order
  ON funnel_events (order_id);
```

### 2.5 Orders `source` Column

Each site's `orders` table has a `source TEXT` column storing the sanitized JSON string of the attribution object (`referrer`, `utm_*`, `landing_page`).

- `POST /api/checkout` accepts an optional `source` object without changing any payment provider request, product ID, or price.
- When the payment webhook confirms payment (`status = 'paid'`), the Worker ensures `orders.source` is persisted and writes a corresponding `paid` row to `funnel_events` with `order_id`, `amount_cents`, `currency`, and the order's `source` fields.
- **FeeFact checkout Worker note**: FeeFact's live Waffo checkout Worker lives outside this public mirror repo (in the owner's private workspace). `sites/feefact-events-worker/` provides the standalone `POST /api/event` Worker and `funnel_events` D1 schema; when wiring `paid` events and `orders.source` into the private FeeFact checkout Worker, use the exact column name `orders.source` and `funnel_events` table above.

### 2.6 Useful D1 Queries

```sql
-- Funnel counts by event over the last 7 days
SELECT event, COUNT(*) AS cnt
FROM funnel_events
WHERE created_at >= datetime('now', '-7 days')
GROUP BY event;

-- Paid orders by utm_source / referrer
SELECT
  COALESCE(utm_source, referrer, '(direct)') AS channel,
  COUNT(*) AS paid_orders,
  SUM(COALESCE(amount_cents, 0)) / 100.0 AS revenue_usd
FROM funnel_events
WHERE event = 'paid'
GROUP BY channel
ORDER BY paid_orders DESC;
```

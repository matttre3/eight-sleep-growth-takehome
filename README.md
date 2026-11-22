# Seven Sleep

Seven Sleep is a company we made up. So is the Drift. There is no real site to look at,
which is the point: everyone works on the same thing and nobody can clone their way out
of it.

```
starter/                   the running site. npm install && npm run dev
content/
  comparison-section.md    the section Luca asked for, copy included
data/
  traffic-baseline.md      what the page does in a normal week
  experiment_hero_ecap_v3.csv.gz    244,455 exposed users
  experiment_hero_ecap_v3.meta.json how that test was set up
SPEC.md                    what is on the page, section by section
brand.md                   colors, type, layout
products.json              two tiers, four sizes, prices
starter/public/images/    six photographs, deliberately unoptimised
```

## Running it

```
cd starter
npm install
npm run dev          # site on :5173, event collector on :8787
npm run events       # what has been collected so far
```

Events land in `starter/events.jsonl`. It is gitignored.

## Implemented scope

React 18 and TypeScript on Vite, with a small Node server. Points 1, 2 and 3 are implemented:

- Comparison section with the supplied copy; desktop overview and a sticky pairwise mobile comparison.
- Configurator prices from products.json, including required annual membership and first-year totals.
- Persistent browser cart, quantities, navigation counter, accessible modal panel, remove and clear. No checkout.
- Two secondary Drift product signup placements: after feature tabs and after pricing. The footer signup is removed. Both forms share confirmation state and deduplicate the same product-update subscription. Legacy sleep-tip contacts remain separate and are not converted into product-update consent.
- Random persistent visitor identity, linked conversion events, durable client outbox and deduplicated event ingestion.

The experiment implementation and hero_ecap_v3 decision remain for points 4–5. experiment.ts is still the supplied unfinished stub.

## Validation and conversion report

From starter:

```sh
npm run build
npm test -- --maxWorkers=2 --minWorkers=1
npm run report:weekly
npm run report:demo
npm run report:conversions
# Optional input: npm run report:conversions -- /absolute/path/to/events.jsonl
```

The report joins email_capture and add_to_cart by browser anon_id, separates subscription purposes, reports first-capture placements and both action orders, and computes a mature 14-day email-to-cart cohort. Newer cohorts are reported as pending, not failed conversions. It excludes unreliable legacy email-derived visitor IDs. Association is not causal uplift or purchase revenue.

The first-year total is hardware plus the first annual membership payment. Each Drift unit is assumed to require one membership; repeated SKUs increase quantity. Currency and prices come from the supplied catalog.

## Local data

Contacts are stored in starter/subscribers.jsonl, separately from starter/events.jsonl. Both are gitignored. No email is sent and no email address is included in conversion events. Subscription confirmation means local persistence, not delivery of a message. JSONL is the local take-home persistence layer, not a production database.

The browser stores an anonymous UUID, SKU/quantity cart data and unacknowledged events. Identity does not change after signup. Blocked storage falls back to memory; cart persistence failure is disclosed in the panel. Client events retry after network failure and page exit; server event IDs make duplicate delivery idempotent. New events use the shared version 2 field whitelist before browser persistence and again at ingestion.

## Analytics fixes and recurrence prevention

The supplied main.tsx and App.tsx both emitted page_view. The earlier App StrictMode guard did not remove the second source. One lifecycle bootstrap now emits a stable document event ID. Point 3 adds 30-minute inactivity sessions, entry attribution across reloads and tabs, foreground engagement, scroll reach, qualified form/configurator views and minimal interaction events.

Five UTMs are parsed with length/content filtering and only the external referrer hostname. Session attribution survives URL cleanup. Branded search is not guessed from a Google referrer. Profile interaction records select/clear, not sensitive profile labels.

The outbox has a five-second timeout, two workers, capped exponential retry with jitter, seven-day retention and 200-record limit. Unacknowledged events survive tab exit; the server deduplicates event_id. Old outbox records retain their IDs. Rejection, expiry, overflow and storage failure have non-PII diagnostics.

The log reader skips corrupt rows, isolates interrupted tails and allows initialization to retry after temporary failures. IDs are strings and UUIDs, and timestamps valid UTC ISO dates with five-minute future tolerance. Delayed past events remain valid. analytics-diagnostics.jsonl stores reason/count metadata and is gitignored.

42 tests cover the contracts, sessions, queue, storage and reports. With npm run dev running, npm run test:browser optionally runs Chrome under Node 22+, using a temporary profile and mocked collector responses. Set CHROME_PATH for a nonstandard browser location. Real-collector integration evidence is in validation/analytics-step3.json. Physical devices and screen readers were not tested.

## Weekly five-number report

```sh
npm run report:weekly
npm run report:weekly -- --from 2026-08-10 --to 2026-08-17 --now 2026-09-01T00:00:00Z --input /absolute/path/events.jsonl
npm run report:demo
```

| Number | Definition and purpose |
| --- | --- |
| Sessions | Version 2 sessions starting in [from,to); traffic volume |
| Bounce rate | Non-engaged expired sessions / expired sessions; traffic quality |
| Email capture rate | Sessions with a new subscription / sessions; acquisition conversion |
| Add-to-cart rate | Sessions with an actual addition / sessions; commercial guardrail |
| Email-to-cart within 14 days | Mature subscriber visitors with a subsequent cart action; follow-up quality |

Engagement means ten focused visible seconds, a meaningful product interaction or a conversion. Background time is excluded. Open sessions remain pending for bounce. Scroll records reach, not proof of reading. Progress takes cumulative maxima per page instead of summing repeated checkpoints.

The fifth number uses the selected week shifted back 14 days for complete follow-up. It is a chosen window, not the purchase lag in the brief. Denominators and cohort dates are explicit. Channels, form exposure denominators, funnel and data quality accompany the five numbers. File-wide validation counts are labeled separately from period-filtered server diagnostics. Legacy events are excluded instead of silently mixed with new session definitions.

Different form audiences make these rates observational. Measure acquisition and the cart guardrail in a randomized experiment before claiming causal uplift. Point 4 remains pending.

## `experiment_hero_ecap_v3.csv.gz`

One row per exposed user: `user_id`, `bucketed_at`, `experiment`, `variant`, `browser`,
`device`, `country`, `channel`, `bounced`, `email_capture`, `hero_cta_click`,
`pricing_view`, `add_to_cart`, `purchase`, `revenue_cents`.

The `.meta.json` beside it has the hypothesis, the two variants, the intended split, the
primary metric, the guardrails, and the dates.

## Notes

Everything is synthetic except the photographs, which are from Unsplash under its free
licence and one product render from Eight Sleep. Prices are invented.

Treat **2026-08-15** as today.

## Decisions and checklist

- [Point 1 implementation](POINT-1.md).
- [Point 2 completed checklist](POINT-2.md).
- [Point 3 completed checklist](POINT-3.md).
- [Point 2 UX, conversion hypotheses and metrics explanation in Italian](POINT-2-DECISIONS.md).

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

React 18 and TypeScript on Vite, with a small Node server. Points 1 and 2 are implemented:

- Comparison section with the supplied copy; desktop overview and a sticky pairwise mobile comparison.
- Configurator prices from products.json, including required annual membership and first-year totals.
- Persistent browser cart, quantities, navigation counter, accessible modal panel, remove and clear. No checkout.
- Two secondary Drift product signup placements: after feature tabs and after pricing. The footer signup is removed. Both forms share confirmation state and deduplicate the same product-update subscription. Legacy sleep-tip contacts remain separate and are not converted into product-update consent.
- Random persistent visitor identity, linked conversion events, durable client outbox and deduplicated event ingestion.

The broader analytics audit, bounce/scroll funnel, experiment implementation and hero_ecap_v3 decision remain for points 3–5. experiment.ts is still the supplied unfinished stub.

## Validation and conversion report

From starter:

```sh
npm run build
npm test -- --maxWorkers=2 --minWorkers=1
npm run report:conversions
# Optional input: npm run report:conversions -- /absolute/path/to/events.jsonl
```

The report joins email_capture and add_to_cart by browser anon_id, separates subscription purposes, reports first-capture placements and both action orders, and computes a mature 14-day email-to-cart cohort. Newer cohorts are reported as pending, not failed conversions. It excludes unreliable legacy email-derived visitor IDs. Association is not causal uplift or purchase revenue.

The first-year total is hardware plus the first annual membership payment. Each Drift unit is assumed to require one membership; repeated SKUs increase quantity. Currency and prices come from the supplied catalog.

## Local data

Contacts are stored in starter/subscribers.jsonl, separately from starter/events.jsonl. Both are gitignored. No email is sent and no email address is included in conversion events. Subscription confirmation means local persistence, not delivery of a message. JSONL is the local take-home persistence layer, not a production database.

The browser stores an anonymous UUID, SKU/quantity cart data and unacknowledged events. Identity does not change after signup. Blocked storage falls back to memory; cart persistence failure is disclosed in the panel. Client events retry after network failure and page exit; server event IDs make duplicate delivery idempotent. Page views and cart events use a field whitelist; the complete attribution/funnel work remains in point 3.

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
- [Point 2 UX, conversion hypotheses and metrics explanation in Italian](POINT-2-DECISIONS.md).

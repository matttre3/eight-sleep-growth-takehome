# Seven Sleep

Growth Engineer take-home for the fictional Drift product. React 18, TypeScript, Vite and a small Node JSONL collector. All five assignment points are implemented or answered; no live customer experiment has been run.

## Run and verify

Use Node 22+ (Node 24 used for final local checks):

```sh
cd starter
npm ci
npm run dev                 # page :5173, collector :8787
```

In another terminal, from `starter`:

```sh
npm test -- --maxWorkers=2
npm run build
npm run test:browser         # dev server running; Chrome/Chromium installed
npm run report:demo          # synthetic weekly metrics
npm run report:experiment:demo
npm run report:hero          # original historical data; fixed 2026-08-15 analysis date
npm run plan:next-test       # future-test sizing and risk assumptions
```

The optional browser script uses a temporary profile and mocked collector responses. It does not submit contacts. Set `CHROME_PATH` for a nonstandard executable. Unit/server-store tests and earlier real-collector evidence are separate from this mocked browser regression. GitHub Actions runs the unit suite and production build on push.

## The four requested README answers

### 1. What was wrong with analytics, and how to catch it sooner

The starter had two sources of `page_view`, email-derived identities that merged anonymous browsers then changed at signup, incomplete UTM parsing, sessions without useful expiry, no engagement/scroll/form denominators, fragile event delivery, and permissive validation. The final audit also found fixed observer thresholds that missed tall-section views and partial treatments counted as complete exposure.

One bootstrap, independent persistent UUIDs, a shared field whitelist, entry attribution, inactivity sessions, continuous foreground qualification and a durable idempotent outbox replace those paths. Tests now freeze assignment outputs, exercise encoded/duplicate/blank UTMs, interrupted views, timeout/retry and mature-cohort reports. Browser regression covers tall sections, resize, modal occlusion and responsive comparison. CI runs the essential tests/build so these failures are easier to catch before interpreting a metric. A clean-install dependency audit also led to patched Vite 6, concurrently 9 and Vitest 4 tooling; the lockfile is committed. [Details and original evidence](POINT-3.md); runnable checks above and `npm run report:weekly`.

### 2. Five numbers for the weekly report

| Number | Definition | Why it belongs |
| --- | --- | --- |
| Sessions | Visits starting in the UTC period | Separate traffic volume from conversion |
| Bounce rate | Non-engaged expired sessions / expired sessions | Diagnose channel quality; open sessions remain pending |
| Email capture rate | Sessions with a new subscription / sessions | The page's main acquisition conversion |
| Add-to-cart rate | Sessions with a recorded client cart addition / sessions | Check commercial intent alongside leads |
| Email-to-cart within 14 days | Mature subscribers with a subsequent cart addition / mature subscribers | Measure lead progression rather than email volume alone |

Run `npm run report:weekly` on real local events or `npm run report:demo` for reproducible synthetic input. `--from`, `--to`, `--now` and `--input` make the period explicit. The fifth number uses the week shifted back 14 days for equal follow-up, a chosen operational window rather than the supplied purchase lag. Channels, scroll reach, form-placement denominators and quality counts accompany the five numbers. Placement rates are observational, not causal rankings.

### 3. What to do about hero_ecap_v3

**Hold; keep control for Labor Day.** Recorded email is up 9.29% relative (+0.707 percentage points; nominal 95% interval +0.492 to +0.923). Recorded revenue is also up: +$2.054 per exposed user, interval +$0.447 to +$3.661, corroborated by a 2,000-replication user-row bootstrap sensitivity check. These favorable results do not resolve a severe sample-ratio mismatch: 130,671 control / 113,784 variant instead of 50/50, p about 1.13e-255, concentrated in Safari from the July 24 flicker-fix date. Bounce worsens by 2.045 points; cart is inconclusive.

Confidence is high that this export does not establish a safe causal win. I would reconsider after assignment/render/exposure reconciliation or a clean rerun, guardrails inside pre-agreed business margins, and mature lead-quality/economic evidence. Missing assignment logs prevent a root-cause claim; unknown purchase follow-up and discount accounting prevent a profit claim. Run `npm run report:hero`; [decision, uncertainty and diagnostic work](POINT-5.md), [saved aggregate output](validation/hero-ecap-v3.json).

### 4. Boldest next test and how to reduce its risk

Move configuration immediately after the profile picker, keeping the supporting proof and full membership/renewal disclosure. The hypothesis is that visitors who recognize their needs benefit from an earlier route to configuration; the risk is showing price before enough trust is built. Start with 5% of eligible traffic, balanced 50/50, then expand only after technical safety checks. Use pre-treatment enrollment, seven-day cart primary, an agreed email guardrail, and a mature downstream follow-up. Stop for broken controls or wrong totals; pause inference for SRM or data loss. Do not select a winner from early p-values.

Run `npm run plan:next-test` for MDE and rollout-volume sensitivity, or `npm run plan:next-test -- --eligible-per-week 40000`. Session baselines are explicit proxies, not known visitor rates; limited rollout extends the optimistic duration. The existing [assignment/report tools](POINT-4.md) support the measurement approach. This is a future proposal, not a second built experiment.

## Implementation and decisions

| Assignment point | Result and rationale | Work notes |
| --- | --- | --- |
| 1. Comparison | Supplied copy; full desktop overview, fixed Drift Pro plus selectable competitor on mobile. Pairing values avoids horizontal memory work; a custom select costs more maintenance than native. | [Point 1](POINT-1.md) |
| 2. Email and cart | Product-update forms after features/pricing, shared confirmation, catalog prices, required membership, persistent local cart/count/panel/remove/clear. Two placements are a hypothesis about different consideration moments, not measured uplift. UUID identity exists before email. | [Point 2](POINT-2.md), [decisions](POINT-2-DECISIONS.md) |
| 3. Measurement | Minimal validated funnel, sessions, attribution, views, durable transport and auditable reports. Correctness of definitions precedes more event volume. | [Point 3](POINT-3.md) |
| 4. One implemented experiment | Control configurator versus supplied trial/shipping reassurance above Add to cart. Stable assignment before first render, real foreground exposure, all-assigned seven-day cart primary and product-email guardrail. | [Protocol](POINT-4.md) |
| 5. Historical decision | Hold; quantify both favorable metrics and integrity/commercial risks instead of shipping on the primary alone. | [Analysis](POINT-5.md) |

The point 4 scenario targets about 90,000 enrolled browsers for a +20% relative cart MDE and a proposed 0.5-point email loss margin. At an unverified 61,000 **new eligible browsers** per week, allow at least two full enrollment weeks plus seven follow-up days. The supplied 61,000 sessions/week is not that visitor count. No customer result or winner is claimed.

Development-only previews: `http://localhost:5173/?preview_pricing=control#pricing` and `http://localhost:5173/?preview_pricing=variant#pricing`. Previews suppress client measurement and isolate subscription context; production ignores overrides. Set `EXPERIMENT_ENABLED=false` in `starter/shared/experiment.mjs` and rebuild to disable the test; freeze its key and split during a run.

## Definitions, persistence and limits

- `anon_id` represents a browser, not an authenticated person across devices. `session_id` changes after 30 minutes without observed activity; focused visible time also renews activity. Engagement is ten foreground seconds or a meaningful interaction/conversion.
- Ordinary views require half the viewport-sized portion for one focused second, outside the 65px nav. A user submit also proves form use and records `email_form_view`, even sooner. Experiment exposure always requires the **whole actual block** for a continuous foreground second, without an open covering dialog. Scroll reach does not establish reading.
- `email_capture` is generated after the server saves a new contact. `add_to_cart` follows a local client mutation; the server validates/catalog-checks and persists telemetry, not a commercial cart. `npm run report:conversions` joins the two by browser ID and reports both orders and mature 14-day progression. Browser/server clock skew can make nearby actions ambiguous.
- Contacts, events and diagnostics are separate gitignored JSONL files in `starter/`. No email is sent; no contact address or profile category is in analytics. The browser retains UUID, SKU/quantity and unacknowledged records, not prices to trust as commerce state.
- The outbox retries with stable IDs, a five-second timeout, two workers, jittered backoff, seven-day retention and 200-record cap. Beacon is a best-effort exit attempt, not persistence acknowledgment. Permanent failure, no return or cleared storage can still lose data. Local files/single-process deduplication are prototype choices, not production transactions.
- Each Drift unit is assumed to require one membership; first-year total and renewal are explicit. Physical devices, screen readers, load tests, operational consent/retention policy and production infrastructure remain outside the verified scope.

## Scope cuts and AI workflow

No checkout (explicitly excluded), payment integration, email delivery, dashboard or cross-device account system. I used the supplied file collector instead of adding a database, prioritized working conversion paths and measurement, and left the bold next layout as a proposal. For production, validate assistive behavior and business guardrails, then replace local persistence with transactional storage and monitored delivery.

An agent was used extensively for reading, implementation, analysis and checks; I do not claim unaided work or invent a focused-hours total. Earlier mobile iterations used horizontal scroll, then other selection treatments before settling on feature pairs and a dropdown; [point notes](POINT-1.md) and commits preserve those changes. The final audit corrected an issue earlier tests had missed. [Delivery plan](DELIVERY-PLAN.md) and [review record](validation/final-review.md) preserve the last decisions and the five independent reviews plus their coordinator. Personal interview-study documents are deliberately outside this repository and its deliverables.

Original inputs remain in `content/`, `data/`, `products.json`, `SPEC.md` and `brand.md`. Everything is synthetic except the supplied photography/product render. Treat **2026-08-15** as the historical analysis date, regardless of the real delivery date.

# Point 4 — Reassurance at the purchase decision

## Hypothesis and treatment

Repeating the supplied home-trial and shipping conditions immediately above Add to cart will reduce uncertainty at the price decision and increase recorded client cart additions. This is a hypothesis, not an observed customer objection or an uplift claim.

- **Control:** the existing configurator and purchase action.
- **Variant:** exactly the same configurator, with the first two entries of the supplied `trust` content repeated between the membership disclosure and the purchase button. No changed prices, defaults, membership disclosure, discounts or new promises.
- Desktop places the two conditions side by side; mobile stacks them. No badges, new colors, animation or extra interactive steps.
- A single subdued benefit strip groups the conditions, with neutral line icons and a thin internal separator. It uses existing surface, border and text tokens; no accent outline, gradients, hidden details or extra claims.
- The purchase-area heading is clarified to “60-night home trial”, with the supplied full-refund explanation unchanged, alongside “Free shipping both ways” with the supplied 28-country qualification. The original trust bar keeps its supplied heading. This is not a claim of a free trial without payment.

These facts already appear below the hero. The experiment tests their repetition at the purchase decision, not a change in the commercial offer.

The treatment combines nearby reassurance with the clearer trial heading; it does not isolate the effect of wording from placement.

Pre-launch refinement: the initial local implementation placed the conditions below the button. They were moved above it so the decision sequence is total → membership disclosure → reassurance → action. No customer run has started; development impressions are not experiment results. Freeze this final treatment before customer enrollment.

## Assignment and first paint

`pricing_reassurance_v1` is frozen at 50/50. A deterministic salted hash of experiment key and browser UUID selects the treatment synchronously before React's first render. Sessions, email signup, scrolling and reloads do not rebucket the browser. The same pure function is used by the collector to reject unknown experiments and inconsistent assignments, and by tests/report fixtures.

Visitors without persistent identity see control and are excluded from enrollment: a memory-only random ID cannot promise stable assignment across visits. Clearing storage, switching browsers or devices creates another anonymous browser identity; this is not person-level tracking. There is no email-based assignment or identity merge.

Set `EXPERIMENT_ENABLED = false` in `starter/shared/experiment.mjs` and rebuild/redeploy to stop enrollment and show control. Changing the treatment or allocation requires a new experiment key; do not silently edit this run's hash/split.

## Enrollment versus exposure

`experiment_eligible` enrolls every persistently identified browser when the page mounts, before the purchase-area difference is reached. The name means eligibility for this page experiment, not proof of reaching pricing. One stable visitor/experiment event ID deduplicates StrictMode, revisits and retries on the collector.

`experiment_exposure` is separate:

- Variant: the complete reassurance block is visible below the sticky nav for one focused foreground second.
- Control: the complete purchase button is visible for the same duration, including its disabled initial state.

This intentionally measures the actual surfaces rather than inventing an impression from a mounted component. Their reach is not perfectly equivalent, so **exposure is diagnostic and is never the primary denominator**. All enrolled browsers remain in the intention-to-treat analysis, including those who never reach pricing. `pricing_view` is an additional diagnostic. Neither automatic event counts as a meaningful user interaction or reduces bounce artificially.

The shared whitelist accepts both experiment events, strips unnecessary fields and checks assignment. The existing durable queue and idempotent collector handle offline delivery and tab exit. Late events can revise reports; seven-day queue expiry remains a disclosed limit.

## Metrics and decision rule

Randomization unit and analysis unit: anonymous browser visitor, not session or button click.

**Primary:** fraction of enrolled visitors with at least one confirmed `add_to_cart` after enrollment and within seven days. Repeated additions count once. The seven days are a chosen follow-up window for this action, not the exercise's eleven-day median purchase lag.

**Business guardrail:** new product-update email capture within the same seven days per enrolled visitor. The brief identifies email capture as an important prospecting conversion; a cart gain must not be called a win while ignoring lost leads.

Planning proposal for this synthetic exercise: an absolute email loss of 0.5 percentage points is the largest tolerable decline. This is our explicit business assumption, **not a tolerance supplied by Eight Sleep**. It must be revisited with lead value and actual visitor baselines before a real launch. A final lower 95% confidence bound on the email-rate difference must exceed −0.005 to support that tolerance; “not statistically significant” is not proof of safety.

At the planned endpoint, consider the variant for shipping only if the primary difference has a positive lower 95% confidence bound, the email guardrail is supported and technical/data-quality checks pass. Report the estimated effect and uncertainty, including whether it is commercially meaningful. The 20% relative MDE below is the effect used for power planning, not a promise or an automatic ship threshold. If the intervals remain wide, the answer is inconclusive; do not continue until a favorable p-value appears.

Removals are not an instrumented guardrail in this implementation. Cart additions are not orders and no revenue uplift can be claimed. Error monitoring uses collector/outbox diagnostics and checks of the unchanged pricing/cart paths.

## Sample size and rough runtime

The supplied baseline has 61,000 sessions/week, cart rate 1.03%/session and email capture 7.6%/session. These are **not measured seven-day visitor rates for the current page**. Session and visitor units must not be silently equated.

For a transparent planning scenario, treating those rates as independent visitor proxies:

- 50/50 allocation, two-sided alpha 5%, power 80%.
- Cart MDE +20% relative: 1.03% → 1.236%, a 0.206-point absolute increase; approximately 41,436 visitors per arm, 82,872 total.
- The effect is deliberately substantial: under the session proxy it represents around 126 additional cart actions per 61,000 visits. It does not represent 126 additional purchases.
- Email non-inferiority at a proposed 0.005 absolute margin, zero true loss and one-sided alpha 2.5%: normal approximation around 44,095 per arm. Round the combined requirement to **90,000 enrolled browsers**.

At 61,000 **new eligible browsers** per week that would fit within two full weeks of enrollment, followed by seven days of final-cohort maturation: about three calendar weeks. That is optimistic because the file supplies sessions, not new eligible browsers. At 30,500 new eligible browsers/week, enrollment needs three full weeks and the readout about four weeks. Measure actual new enrollment and visitor baselines, update the calculation and freeze the final sample/time plan before launch. If reaching the target would require unreasonably long exposure, choose a larger justified MDE or defer the experiment; do not claim a small run proves no effect.

The report script reproduces both approximations. It has no continuity correction or simulation of repeat visitors. Do not power the test on purchases: the supplied purchase lag is 11 days median and 34 days at p90, and checkout is outside this exercise.

## Early stop and rollout

1. Stop immediately for wrong totals, broken cart additions, inaccessible purchase controls or a severe page regression. These defects need no significance test.
2. Pause interpretation for missing exposures, contradictory assignments or SRM alert at p < 0.001. Diagnose rather than filtering away inconvenient records. The report checks all-enrollment and mature-cohort splits separately.
3. A large sustained email decline, such as more than 20% relative, is an operational harm alert for investigation and possible shutdown. It is not a daily winner-selection rule or a substitute for the final guardrail interval. Predefine a sequential harm-monitoring policy before production; this local implementation does not automate sequential testing.
4. Start with a limited, equally allocated QA/canary population before committing customer traffic. Freeze the treatment and definitions during the run. This local exercise has not launched a customer experiment.

## Scripts and verification

From `starter`:

```sh
npm test -- --maxWorkers=2 --minWorkers=1
npm run build
npm run report:experiment
npm run report:experiment -- --from 2026-08-01 --to 2026-08-15 --now 2026-08-22T00:00:00Z --input /absolute/path/events.jsonl
npm run report:experiment:demo
# With npm run dev running, Node 22+ and Chrome installed:
npm run test:browser
```

The report validates and deduplicates the event log, joins conversions by browser ID, restricts outcomes to the follow-up window, separates pending cohorts, reports Wilson rate intervals and Newcombe difference intervals, and exposes SRM/data-quality checks. It does not automatically select a winner. The tiny demo is explicitly synthetic, not evidence of uplift.

The browser regression mocks collection before boot in an isolated temporary Chrome profile. It verifies real foreground exposure, absence of background/off-screen impressions, stable assignment and enrollment ID on reload, plus existing analytics behavior. Development previews disable client measurement and use an isolated temporary context for any local subscription, preventing joins to an already enrolled browser. Production ignores preview overrides.

Visual preview URLs, **development only**:

- `http://localhost:5173/?preview_pricing=control#pricing`
- `http://localhost:5173/?preview_pricing=variant#pricing`

Visual checks passed at 320, 390 and 1440 CSS pixels, with original copy, no horizontal overflow and unchanged configured totals. Physical devices and screen readers were not tested. The design detector's sole warning was the existing Inter font, explicitly required by brand.md.

## Boldest next test

Move the configurator immediately after the profile picker while retaining all the proof below it. It tests whether informed visitors benefit from an earlier path to configuration, while accepting the risk of exposing price before enough trust is built. De-risk with limited balanced rollout, unchanged cost disclosure, email guardrail, cart diagnostics and a common pre-treatment enrollment denominator. Do not compare only visitors who see pricing: moving pricing changes who sees it. The current assignment, outcome report and power function provide the starting measurement tools; that future variant is not implemented.

## Completion

- [x] One hypothesis and one bounded treatment, using supplied truth.
- [x] Stable browser assignment and no effect-driven control-to-variant switch.
- [x] Actual foreground exposure and durable validated events.
- [x] Primary, guardrail, explicit sizing assumptions and stop criteria.
- [x] Reproducible report, synthetic example and regression checks.
- [ ] Real traffic experiment and business approval of safety tolerance; not part of local results.

The historical `hero_ecap_v3` decision is completed separately in [POINT-5.md](POINT-5.md).


## Final measurement hardening

Assignment tests now freeze known results and use alphabetic UUIDs for case normalization. The visibility helper requires the whole actual experiment block, even if it is taller than the usable viewport; it does not reduce the requirement to a viewport-sized portion. Scroll/resize remeasurement and a final foreground/geometry check prevent the fixed-threshold gap, and an open cart dialog excludes background exposure. These are diagnostic refinements before customer enrollment, not changes during a live run. Shared statistical primitives and their reference tests are in starter/scripts/statistics.mjs and statistics.test.js. The future configuration-placement test has a runnable sizing/risk plan via npm run plan:next-test.

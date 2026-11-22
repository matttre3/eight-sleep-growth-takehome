# Point 5: hold hero_ecap_v3

**Recommendation as of the exercise date, 2026-08-15: keep control. Do not ship this variant for the Labor Day push.** The recorded email gain is real as a description of this export; it is not a reliable causal shipping decision because the observed exposure population fails its intended allocation. Confidence is high in the need to withhold this launch on the evidence supplied, not in a numerical probability that the underlying treatment is harmful.

## Reproduce

```sh
cd starter
npm ci
npm run report:hero
# Save the full aggregate result, including all diagnostic slices:
npm run report:hero -- --output ../validation/hero-ecap-v3.json
npm test -- --maxWorkers=2 --minWorkers=1 scripts/hero-report.test.js scripts/statistics.test.js
```

The script uses Node built-ins, the original gzip and metadata, and a fixed August 15 analysis date. It fails on malformed rows rather than dropping them. The saved result includes a source SHA-256 and all inputs. No new package or statistics service is needed.

## What the observed rows say

244,455 rows and distinct users: 130,671 control and 113,784 variant. No missing fields, duplicate users, invalid binary outcomes or negative/non-integer revenue found. Revenue-positive flags agree with purchase. These checks do not establish complete exposure logging.

| Outcome | Control | Variant | Variant minus control, nominal 95% interval |
| --- | ---: | ---: | --- |
| Email capture | 9,951 / 130,671 = 7.615% | 9,470 / 113,784 = 8.323% | +0.707 percentage points [0.492, 0.923], +9.29% relative |
| Recorded bounce | 47,395 / 130,671 = 36.270% | 43,597 / 113,784 = 38.316% | +2.045 points [1.661, 2.429], worse |
| Add to cart | 1,345 / 130,671 = 1.029% | 1,219 / 113,784 = 1.071% | +0.042 points [-0.039, 0.123] |
| Purchase | 598 / 130,671 = 0.458% | 579 / 113,784 = 0.509% | +0.051 points [-0.004, 0.107] |
| Revenue / exposed user | $12.499 | $14.553 | +$2.054 [$0.447, $3.661], +16.43% relative |

Revenue's nominal interval is **positive**, not an inconclusive zero-crossing result. A seeded 2,000-replication ordinary user-row bootstrap, including zero-revenue users and fixed group sizes, gives [$0.460, $3.643]. This corroborates the descriptive revenue estimate, not the validity of the exposure population. Cart uncertainty is compatible with roughly a 3.8% relative loss through a 12.0% gain; absence of significance is not evidence of safety.

Binary rate intervals use Wilson; independent-rate differences use Newcombe. Revenue uses a large-sample independent-means interval with a bootstrap sensitivity check. Intervals are pointwise and conditional on recorded rows. They do not account for selection bias, unequal outcome observation, or multiple exploratory slices. The historical `bounced` flag is supplied data; it is not recalculated with our new engagement definition.

## The allocation problem

Intended 50/50 versus observed 53.454% / 46.546% gives Pearson chi-square = 1166.557, df = 1, p about 1.13e-255. This is an integrity failure, not a small random fluctuation.

The localization is more informative than the aggregate p-value:

| Period, UTC | Safari control / variant | Other browsers control / variant |
| --- | ---: | ---: |
| July 18-23 | 16,280 / 16,264 (p = 0.929) | 20,570 / 20,450 (p = 0.554) |
| July 24, fix date | 3,105 / 2,545 (p = 9.32e-14) | 3,820 / 3,788 (p = 0.714) |
| July 25-August 7 | 38,163 / 21,794 (p < 1e-300) | 48,733 / 48,943 (p = 0.502) |

The script reports a log probability where floating-point p underflows; it does not mean the true probability is literally zero. The whole July 24 day is separated because deployment time is unknown. Browser, device, country, channel and daily slices are all available in the output; none is promoted to a post-hoc winning population.

**Inference, not established root cause:** the Safari/date pattern is consistent with an assignment, rendering/flicker-guard or exposure-recording problem around the fix. We do not have all-assigned logs or collector reconciliation, so we cannot say 16,369 users were definitely lost, or prove the fix caused the problem. A valid assignment followed by treatment-dependent exposure selection can also generate SRM. Dropping Safari or choosing only pre-fix days would not establish a safe win for the intended population.

## Why the commercial evidence does not clear it

- More captured emails coexist with a worse recorded bounce guardrail. That does not prove long-term harm, but it needs a business explanation and an acceptable pre-agreed margin.
- Cart is not established as better or equivalent. The positive observed revenue difference cannot override broken population integrity.
- The variant combines hero placement and a 10% first-order offer. We cannot attribute any effect solely to location. Revenue is not margin, and the export does not say whether the offer is reflected in net revenue or its incremental cost.
- Purchase lag is 11 days median and 34 days at p90. At August 15 no entrant has 34 days since bucketing, and the export does not state outcome timestamps or a uniform extraction/follow-up policy. Time since entry is not proof of equal outcome observation. We cannot infer purchase order, lead quality or mature incremental profit.
- This is a historical experiment, separate from the new pricing reassurance test. The new analytics cannot retroactively repair it.

## What would change my mind

1. Reconcile independent assignment counts, actual rendered variant, exposure sends/receipts and exclusions by browser/day. Reproduce the Safari flicker path, including interrupted/hidden loads, and establish whether the imbalance is assignment or observation. Restore complete outcomes on a common window if possible; do not adjust observed denominators by guesswork.
2. If reconciliation cannot establish a valid population, keep control and rerun a clean version after an A/A telemetry check. Preserve the assignment key/split within a run, record assignment separately from exposure, and alert on SRM by browser as well as overall. Predefine the primary denominator rather than conditioning on treatment-affected visibility.
3. Agree acceptable bounce/cart loss and lead-quality/economic thresholds before the rerun. Then require an adequately precise, repeatable email gain with guardrails inside those margins, plus mature downstream follow-up and clear discount accounting. A 5% relative MDE in the old setup is a planning target, not a shipping threshold or proof of value.

I would explain to growth: there is enough evidence to keep investigating this idea, including positive recorded revenue. There is not enough reliable evidence to roll it out broadly before the promotion. The next action is to repair and validate the measurement path; waiting alone will not fix the exposure mismatch.

## Method references

- [Microsoft Research: diagnosing sample ratio mismatch](https://www.microsoft.com/en-us/research/articles/diagnosing-sample-ratio-mismatch-in-a-b-testing/): allocation failure is a diagnosis gate, not something to ignore after a favorable metric result.
- [NIST: confidence intervals for proportions](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) and [difference-of-proportions intervals](https://www.itl.nist.gov/div898/software/dataplot/refman1/auxillar/diffprop.htm): uncertainty methods underlying the descriptive estimates.

Independent agent reviews recomputed the main estimates with Python standard-library arithmetic and checked the bootstrap and source validation. They do not replace missing assignment logs or a customer experiment.

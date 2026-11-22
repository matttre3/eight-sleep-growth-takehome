# Final review, 2026-11-22

Historical analysis uses **2026-08-15**, as required by the exercise. This date is not replaced by the delivery date.

## Independent reviews

The final pass used one read-only agent per assignment point and a separate reviewer who exchanged findings with all five. These are checks by AI agents, not external user research or a substitute for missing source data. Their overlapping test runs are not added together.

| Point | Evidence reviewed | Outcome |
| --- | --- | --- |
| 1 | Supplied comparison request versus eight labels and 24 values; placement; shared data; desktop/mobile/Select | No material discrepancy. Final browser test also switches competitor and checks values and fixed Drift Pro reference. |
| 2 | Catalog, cart, identity, subscription persistence, collector and conversion join | No functional blocker in the required prototype. Local cart telemetry is distinguished from a server commerce mutation. |
| 3 | Bootstrap, attribution, sessions, outbox, shared validation, weekly report, qualification | Fixed tall-section threshold gap and modal-covered exposure; documented submit as implicit form use. |
| 4 | First-render assignment, fixed vectors, preview isolation, enrollment/exposure, seven-day denominator, sample assumptions | No remaining material issue found in the implemented scope. Whole actual treatment is required for exposure. |
| 5 | Original gzip/metadata, validation, all binary estimates, revenue including zeros, bootstrap, allocation by browser/day/period, follow-up | Independent recomputation agreed. HOLD is supported; positive nominal revenue is explicitly retained. |

The coordinator checked the final README against all four required answers and the original brief. Earlier point notes remain as workflow history, with final updates identifying superseded statuses. The original 4-6-hour guidance is acknowledged; no unmeasured focused-hours claim is made.

## Checks executed

- `npm test -- --maxWorkers=2`: **71 tests passed in 14 files** in the final combined suite.
- `npm run build`: TypeScript and Vite production build passed.
- `npm run test:browser`: isolated Chrome / Node 24 regression passed. Checks comparison values/selector/reference; one page view; complete/persistent attribution; foreground form views; scroll; profile minimization; timeout/retry; assignment and enrollment stability on reload; no offscreen/background exposure; tall sections, short viewport, resize and modal occlusion; isolated development previews; blocked-storage control. Collector responses are mocked and no contacts are submitted.
- `npm run report:demo` and `npm run report:experiment:demo`: ran successfully with explicitly synthetic inputs, not customer results.
- `npm run report:hero`: produced the aggregate [historical output](hero-ecap-v3.json), with fixed input checksum/date and seeded 2,000-replication revenue bootstrap. Its source-data assertions are also in the unit suite.
- `npm run plan:next-test`: generated volume/MDE/guardrail sensitivity from the supplied baseline, identifying all session-to-visitor proxies as assumptions.
- `git diff --check`: passed.

The new GitHub Actions workflow runs `npm ci`, the unit suite and build; CI status is observable on the repository. It does not claim to run the optional browser regression.

## Boundaries

No customer experiment or measured conversion gain for our UI; no real email delivery or checkout. No physical device, screen-reader, load or production-transaction testing. JSONL/single-process persistence, client clocks, browser-only identity, storage/queue limits and business approval of the email tolerance remain explicit prototype limitations. The historical export lacks independent assignment logs and known uniform outcome follow-up; no local code change can supply those missing facts.

Private study PDF/EPUB and their source files are outside this Git repository. Event/contact/diagnostic files are ignored. Submission is a private repository with original incremental history, not a squashed or newly fabricated sequence.


## Dependency audit after clean installation

The clean-checkout install exposed nine known development-tool advisories, including critical chains in the previous test runner. Updated Vite within major 6 to 6.4.6, concurrently within major 9 to 9.2.5, and Vitest to 4.1.12; updated source-map-js to 1.2.2. Vitest 4 removes the old minWorkers option, so executable documentation and CI use maxWorkers only. React and application UI are unchanged. The reviewer checked official compatibility and migration notes.

The updated lockfile reports **zero known vulnerabilities** in npm audit at delivery. This is a registry advisory check, not a security certification. The 71 tests and build passed again with the updated tooling; final browser/clean-install evidence is included with the final checks.


A fresh local Git clone of the committed submission then passed npm ci with zero known advisories, all 71 tests on Vitest 4, and the Vite 6.4.6 build under Node 24.21.0. The updated dev server also passed the isolated browser regression and 320/390/1440px overflow/visual checks. [Machine-readable check summary](final-checks.json) records the checked code revision and separates local checks from the remote CI status.

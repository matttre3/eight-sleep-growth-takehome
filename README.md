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

## The starter

Twelve sections, React 18 and TypeScript on Vite, with a small Node collector in
`server/`. There is no database and no build step you need to care about.

Four things are deliberately unfinished, and they are the work:

- There is no email capture module, only a newsletter box in the footer.
- There is no cart. `Add to cart` sets a local boolean and prints a line of text.
- The price in the Pricing section never renders. There is a TODO where it should be.
- `src/lib/experiment.ts` picks a variant and does nothing else.

Everything else on the page works. Whether it works *correctly* is a separate question.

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

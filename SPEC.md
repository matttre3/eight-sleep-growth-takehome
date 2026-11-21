# What is on the page

The starter already has all twelve sections. This is the reference for what each one is,
what copy it holds, and which three carry behavior. You should not need to rebuild any of
it, but you will need to know what is there, and the section you are adding has to sit
alongside it without looking bolted on.

Seven Sleep sells the Drift, a temperature-controlled mattress cover, in two tiers and
four sizes. Prices are in `products.json`, colors in `brand.md`, photographs in `starter/public/images/`.

The page is long on purpose. The product costs a few thousand dollars, so the page has to
carry someone from "what is this" to "I believe this" over a long scroll, stacking a
different kind of proof at each stop: mechanism, then self-identification, then outcome
numbers, then institutional credibility, then peers, then volume, then authority.

---

## 1. Promo bar and nav (static)

Thin promo bar across the very top: `Labor Day Sale`

Sticky nav under it. Wordmark `SEVEN SLEEP` left. Links `How it works` · `Reviews` ·
`Pricing`, which jump down the page. Button `Shop the Drift` right, which jumps to Pricing.
Collapse it however you like on mobile.

There is no cart control here yet. There is nowhere on the page to see what you have added.

## 2. Hero (static)

Full-bleed `starter/public/images/hero-bg.jpg`. This is your Largest Contentful Paint, and that file is
3000x2000 and unoptimised.

- Eyebrow: Now shipping the Drift
- Headline: **Your bed should know what you need.**
- Subhead: The Drift reads your body through the night and adjusts temperature, angle, and sound before anything wakes you.
- CTA: `See pricing`, scrolling to Pricing

## 3. Trust bar (static)

Four items in a row directly under the hero, wrapping on mobile. This sits here to defuse
the price objection before it forms.

| Item | Body |
|---|---|
| 60 nights at home | Sleep on it for two months. Send it back for a full refund if it isn't for you. |
| Free shipping both ways | Delivered free in 28 countries, returned free from all of them. |
| 0% APR for 24 months | Split it interest-free. No fees, no credit impact to check. |
| HSA/FSA eligible | Most plans cover it. We'll generate the paperwork. |

## 4. Feature tabs (has behavior)

Heading: **Three things your mattress has never done**

One tab selected at a time. Selecting one swaps the body copy and the image with no page
load. Temperature is selected on load.

| Tab | Body | Image |
|---|---|---|
| Temperature | Each side runs anywhere from 54°F to 112°F, and neither side has to agree with the other. The Drift starts cooling before your temperature climbs, not after it wakes you. | `starter/public/images/section-temperature.jpg` |
| Elevation | The base lifts your upper body by up to 12 degrees when it hears you snoring, then lowers you again once you settle. You will not notice it happening. | `starter/public/images/section-elevation.jpg` |
| Sound | Low-frequency audio built into the base masks the room instead of covering it. It fades out once you're under, and comes back if the room does. | `starter/public/images/section-sound.jpg` |

## 5. Sleep profile picker (has behavior)

Heading: **Which of these is you?**
Subhead: Pick one and we'll point you at the right configuration.

Six cards. Selecting one keeps it visibly selected and changes the Pricing section below:
the recommended tier switches to the one in the table, and a line appears reading
`Recommended for {profile}`. Selecting a second replaces the first. Selecting the same one
again clears it.

This is where a visitor tells you who they are, which makes it the strongest intent signal
on the page. Treat it that way.

| Profile | Card copy | Recommended tier |
|---|---|---|
| Couples | Two sides, two temperatures, one bed. Nobody compromises. | Drift Pro |
| Hot Sleepers | Cooling that starts before you overheat instead of after. | Drift Cover |
| Everyday Athletes | Track recovery overnight and wake up actually repaired. | Drift Pro |
| Menopause | Hold your side cool all night, with a fast-cool button for the nights it isn't enough. | Drift Cover |
| Snorers | The base lifts you when it hears snoring. No elbow required. | Drift Pro |
| Wellness Seekers | Heart rate, HRV, and skin temperature, every night, no wearable. | Drift Cover |

## 6. Results band (static)

Heading: **What 4,100 sleepers reported after 90 nights**

| Stat | Value |
|---|---|
| Faster to fall asleep | 41% |
| More deep sleep | 29% |
| Less snoring | 38% |
| Fewer night wakeups | 26% |

Footnote: `Self-reported, Seven Sleep internal panel, 2026. Invented for this exercise.`

## 7. Science (static)

Image `starter/public/images/section-science.jpg` beside the copy, or behind it, your call.

Heading: **Built on the boring part of sleep science**
Body: We publish what we measure. Eleven peer-reviewed studies, four ongoing trials, and a
sleep lab in Denver that runs every firmware change past forty sleepers before it ships to
anyone else.
Link: `How the Drift is tested`

## 8. Testimonials (static)

Heading: **People who stopped thinking about their bed**

Five text cards. Grid or carousel, your call. No photographs of people anywhere on this
page.

| Name | Date | Quote |
|---|---|---|
| Dana R. | Mar 2026 | "I ran hot for fifteen years and assumed that was just my body. Turns out it was my mattress. Second month in and I haven't kicked the duvet off once." |
| Ife A. | Apr 2026 | "We bought it because my partner and I fought about the thermostat. We don't anymore. That alone was worth it, and then the sleep scores got better too." |
| Tomas K. | Jan 2026 | "The snoring thing sounded like marketing. It isn't. My wife noticed before I did, which is how I know it's real." |
| Priya M. | May 2026 | "I travel two weeks a month and I can feel the difference in hotel beds now. That's either a great review or a complaint, I can't decide." |
| Ben H. | Feb 2026 | "Setup took twenty minutes. The app asked me four questions and then mostly left me alone, which is what I wanted." |

## 9. Review wall (static)

Heading: **4,100 people, four and a half stars**
Subhead: Pulled from verified purchases in the last six months.

Six short quotes in a dense grid, deliberately lighter weight than section 8. Name and
star count only.

| Name | Stars | Quote |
|---|---|---|
| Marcus T. | 5 | "Worth it in the first week." |
| Jenna W. | 5 | "My partner runs cold and I run hot. Solved." |
| Ade O. | 4 | "Setup is fiddly. Everything after that is great." |
| Chris L. | 5 | "I stopped waking up at 3am. That's the whole review." |
| Sam K. | 5 | "The base is quieter than I expected." |
| Nour H. | 4 | "Wish the app did more, but the hardware delivers." |

## 10. Advisory board (static)

Heading: **Who checks our work**

Two people, name and one line each. No photographs.

| Name | Line |
|---|---|
| Dr. Helena Vos | Sleep physiologist, twenty years in circadian research |
| Dr. Amit Raghunathan | Cardiologist, studies overnight heart rate variability |

## 11. Pricing (has behavior, unfinished)

Heading: **Two tiers. Four sizes.**
Subhead: Every Drift includes the Autopilot membership, billed annually.

Picking a tier and a size updates the displayed price and the compare-at price. That
lookup is not written yet: there is a TODO in `Pricing.tsx` and the price renders as a
dash. `Add to cart` enables once both are chosen. Right now clicking it flips a local boolean and
prints a line of text. Nothing is stored, nothing appears in the nav, and reloading loses it.

The membership is mandatory on both tiers and has to appear in the total somewhere.

- Tiers: **Drift Cover** (Temperature and tracking. Goes on the mattress you already own.) and **Drift Pro** (Adds the adjustable base, elevation, and sound.)
- Sizes: Full · Queen · King · Cal King
- Button: `Add to cart`
- Disabled: `Choose a tier and size`
- Confirmed: `Added. This is where checkout would start.`
- Membership line: `+ $179/yr Autopilot membership, required`

## 12. Closing CTA and footer (static)

`starter/public/images/closing-bg.jpg` behind the headline **Stop negotiating with your mattress.** and a
button `See pricing` that scrolls back to Pricing. This repeat CTA is here for people who
read the whole page.

Footer under it: wordmark, `© 2026 Seven Sleep. Not a real company.`, and four links that
go nowhere: `Support` · `Returns` · `Privacy` · `Careers`. Nobody is grading your footer.

---

## Not asked for

No product page. No checkout. No accounts, CMS, blog, or search. One route.

A cart is asked for: a count in the nav that opens a panel with what you added, with
remove and clear. It stops there. The exercise prompt has the details.

Real direct-to-consumer sites of this kind usually keep pricing off the home page and push
you to a product page for it. Pricing is on this page on purpose, so there is a second
conversion action to instrument without anyone building a checkout.

## Responsive

It has to work at 390px wide and at 1440px. We will open it on a phone.

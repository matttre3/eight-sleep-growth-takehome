export const nav = {
  promo: 'Labor Day Sale',
  wordmark: 'SEVEN SLEEP',
  links: [
    { label: 'How it works', href: '#how' },
    { label: 'Reviews', href: '#reviews' },
    { label: 'Pricing', href: '#pricing' },
  ],
  cta: 'Shop the Drift',
}

export const hero = {
  eyebrow: 'Now shipping the Drift',
  headline: 'Your bed should know what you need.',
  subhead:
    'The Drift reads your body through the night and adjusts temperature, angle, and sound before anything wakes you.',
  cta: 'See pricing',
}

export const trust = [
  { title: '60 nights at home', body: "Sleep on it for two months. Send it back for a full refund if it isn't for you." },
  { title: 'Free shipping both ways', body: 'Delivered free in 28 countries, returned free from all of them.' },
  { title: '0% APR for 24 months', body: 'Split it interest-free. No fees, no credit impact to check.' },
  { title: 'HSA/FSA eligible', body: "Most plans cover it. We'll generate the paperwork." },
]

export const purchaseReassurance = [
  { ...trust[0], title: '60-night home trial' },
  trust[1],
]

export const features = {
  heading: 'Three things your mattress has never done',
  tabs: [
    {
      key: 'temperature',
      label: 'Temperature',
      body: 'Each side runs anywhere from 54°F to 112°F, and neither side has to agree with the other. The Drift starts cooling before your temperature climbs, not after it wakes you.',
      image: '/images/section-temperature.jpg',
    },
    {
      key: 'elevation',
      label: 'Elevation',
      body: 'The base lifts your upper body by up to 12 degrees when it hears you snoring, then lowers you again once you settle. You will not notice it happening.',
      image: '/images/section-elevation.jpg',
    },
    {
      key: 'sound',
      label: 'Sound',
      body: 'Low-frequency audio built into the base masks the room instead of covering it. It fades out once you are under, and comes back if the room does.',
      image: '/images/section-sound.jpg',
    },
  ],
}

export const profiles = {
  heading: 'Which of these is you?',
  subhead: "Pick one and we'll point you at the right configuration.",
  cards: [
    { key: 'couples', label: 'Couples', body: 'Two sides, two temperatures, one bed. Nobody compromises.', tier: 'pro' },
    { key: 'hot', label: 'Hot Sleepers', body: 'Cooling that starts before you overheat instead of after.', tier: 'cover' },
    { key: 'athletes', label: 'Everyday Athletes', body: 'Track recovery overnight and wake up actually repaired.', tier: 'pro' },
    { key: 'menopause', label: 'Menopause', body: "Hold your side cool all night, with a fast-cool button for the nights it isn't enough.", tier: 'cover' },
    { key: 'snorers', label: 'Snorers', body: 'The base lifts you when it hears snoring. No elbow required.', tier: 'pro' },
    { key: 'wellness', label: 'Wellness Seekers', body: 'Heart rate, HRV, and skin temperature, every night, no wearable.', tier: 'cover' },
  ],
}

export const results = {
  heading: 'What 4,100 sleepers reported after 90 nights',
  stats: [
    { label: 'Faster to fall asleep', value: '41%' },
    { label: 'More deep sleep', value: '29%' },
    { label: 'Less snoring', value: '38%' },
    { label: 'Fewer night wakeups', value: '26%' },
  ],
  footnote: 'Self-reported, Seven Sleep internal panel, 2026. Invented for this exercise.',
}

export const science = {
  heading: 'Built on the boring part of sleep science',
  body: 'We publish what we measure. Eleven peer-reviewed studies, four ongoing trials, and a sleep lab in Denver that runs every firmware change past forty sleepers before it ships to anyone else.',
  link: 'How the Drift is tested',
  image: '/images/section-science.jpg',
}

export const testimonials = {
  heading: 'People who stopped thinking about their bed',
  items: [
    { name: 'Dana R.', date: 'Mar 2026', quote: "I ran hot for fifteen years and assumed that was just my body. Turns out it was my mattress. Second month in and I haven't kicked the duvet off once." },
    { name: 'Ife A.', date: 'Apr 2026', quote: "We bought it because my partner and I fought about the thermostat. We don't anymore. That alone was worth it, and then the sleep scores got better too." },
    { name: 'Tomas K.', date: 'Jan 2026', quote: "The snoring thing sounded like marketing. It isn't. My wife noticed before I did, which is how I know it's real." },
    { name: 'Priya M.', date: 'May 2026', quote: "I travel two weeks a month and I can feel the difference in hotel beds now. That's either a great review or a complaint, I can't decide." },
    { name: 'Ben H.', date: 'Feb 2026', quote: 'Setup took twenty minutes. The app asked me four questions and then mostly left me alone, which is what I wanted.' },
  ],
}

export const reviewWall = {
  heading: '4,100 people, four and a half stars',
  subhead: 'Pulled from verified purchases in the last six months.',
  items: [
    { name: 'Marcus T.', stars: 5, quote: 'Worth it in the first week.' },
    { name: 'Jenna W.', stars: 5, quote: 'My partner runs cold and I run hot. Solved.' },
    { name: 'Ade O.', stars: 4, quote: 'Setup is fiddly. Everything after that is great.' },
    { name: 'Chris L.', stars: 5, quote: "I stopped waking up at 3am. That's the whole review." },
    { name: 'Sam K.', stars: 5, quote: 'The base is quieter than I expected.' },
    { name: 'Nour H.', stars: 4, quote: 'Wish the app did more, but the hardware delivers.' },
  ],
}

export const comparison = {
  heading: 'How the Drift compares',
  subhead: 'Against the two products people ask us about most.',
  products: ['Drift Pro', 'Cooling pad', 'Smart mattress'],
  rows: [
    { feature: 'Dual-zone temperature', values: ['Yes', 'One zone', 'Yes'] },
    { feature: 'Temperature range', values: ['54° to 112°F', '60° to 105°F', '62° to 100°F'] },
    { feature: 'Adjusts before you wake', values: ['Yes', 'No', 'No'] },
    { feature: 'Snore-triggered elevation', values: ['Yes', 'No', 'No'] },
    { feature: 'Integrated audio', values: ['Yes', 'No', 'No'] },
    { feature: 'Works on your mattress', values: ['Yes', 'Yes', 'Replaces it'] },
    { feature: 'Sleep tracking, no wearable', values: ['Yes', 'No', 'Yes'] },
    { feature: 'Trial', values: ['60 nights', '30 nights', '100 nights'] },
  ],
  footnote: 'Comparison against category averages, not a specific named product. Invented for this exercise.',
}

export const advisory = {
  heading: 'Who checks our work',
  people: [
    { name: 'Dr. Helena Vos', line: 'Sleep physiologist, twenty years in circadian research' },
    { name: 'Dr. Amit Raghunathan', line: 'Cardiologist, studies overnight heart rate variability' },
  ],
}

export const pricing = {
  heading: 'Two tiers. Four sizes.',
  subhead: 'Every Drift includes the Autopilot membership, billed annually.',
  tiers: [
    { key: 'cover', name: 'Drift Cover', blurb: 'Temperature and tracking. Goes on the mattress you already own.' },
    { key: 'pro', name: 'Drift Pro', blurb: 'Adds the adjustable base, elevation, and sound.' },
  ],
  sizes: ['Full', 'Queen', 'King', 'Cal King'],
  membershipLine: '+ $179/yr Autopilot membership, required',
  cta: 'Add to cart',
  ctaDisabled: 'Choose a tier and size',
  confirmed: 'Added. This is where checkout would start.',
}

export const closing = {
  headline: 'Stop negotiating with your mattress.',
  cta: 'See pricing',
  image: '/images/closing-bg.jpg',
}

export const footer = {
  newsletter: {
    heading: 'Sleep tips, once a month',
    placeholder: 'you@example.com',
    cta: 'Sign up',
    formLabel: 'Sign up for monthly sleep tips',
    notice: 'Sign up for monthly sleep tips from Seven Sleep.',
  },
  copyright: '© 2026 Seven Sleep. Not a real company.',
  links: ['Support', 'Returns', 'Privacy', 'Careers'],
}

export const emailCapture = {
  earlyHeading: 'Get to know the Drift.',
  heading: 'Still considering the Drift?',
  subhead: 'Get product updates and a closer look at how the Drift works.',
  formLabel: 'Sign up for Drift product updates',
  label: 'Email address',
  placeholder: 'you@example.com',
  cta: 'Keep me updated',
  pending: 'Signing up…',
  notice: 'Sign up for product updates from Seven Sleep.',
  success: "You're on the list.",
  alreadySubscribed: "You're already on the list.",
  error: "We couldn't save your signup. Please try again.",
}

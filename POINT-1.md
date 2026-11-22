# Point 1 implementation

## Scope and study

Implemented only the comparison section requested in content/comparison-section.md. Read the assignment, README, brand guide, SPEC, copy, App, existing stylesheet and neighboring sections. Followed the explicit placement between ReviewWall and Advisory. All supplied feature names, values, product names, heading, subhead and footnote remain unchanged. No added dependencies or publication.

## Final desktop behavior

The existing desktop comparison table is unchanged by the latest mobile redesign. Verified the ComparisonTable renderer and all CSS outside the mobile breakpoint against snapshots taken before the redesign: identical. All three products remain visible at desktop widths.

## Final mobile behavior

Below 728px, each feature is a full-width description-list term followed by two equally sized value columns. Drift Pro is always the reference. The right-hand product is selected with a reusable custom Select component; all eight values update from the same comparison.rows data and competitor state. No horizontal scrolling.

A compact two-column header remains sticky below the existing navigation, overlapping its lower border by 1px to avoid rounding seams, and stops at the bottom of the mobile comparison. The left header identifies the reference with a small lock icon. The right header contains the dropdown, styled with brand.md tokens, an 8px trigger radius and a 16px menu radius. Header and value column widths and padding align exactly. Reference and alternative values use existing surface tokens; thin rules separate features.

The custom Select is a select-only combobox with listbox options. Focus stays on its trigger while aria-activedescendant identifies the active option. Arrow keys, Home/End, Enter/Space, Escape, Tab and typeahead are supported. Escape dismisses without committing; outside pointer and blur dismiss the menu. The menu wraps long names, uses a checkmark for selection and is bounded to the viewport width. Its selected and hovered surfaces use the existing raised token; keyboard focus uses the blue accent. Each comparison value retains its product name as visually hidden accessible text. Drift Pro is permanently the reference; only the competitor can change. No timer or automatic product changes. No new dependency.


This layout keeps the reference, selected competitor and paired values in context while reading vertically. The tradeoff is that mobile shows one competitor at a time; desktop keeps the full overview.

## Changed files

- starter/src/content.ts: supplied comparison data.
- starter/src/sections/Comparison.tsx: unchanged desktop renderer; mobile sticky header, custom Select and feature-by-feature description list.
- starter/src/components/Select.tsx and Select.css: reusable controlled combobox and brand styles.
- starter/src/App.tsx: section placement.
- starter/src/styles.css: comparison styles. Latest redesign changes only the mobile media query.

## Verification

- npm run build passed (TypeScript and Vite).
- Chrome viewport checks at 320, 390, 727, 768 and 1440px.
- Checked all eight paired values against comparison.rows for both competitors, and verified reference values remain unchanged.
- At mobile widths, verified header/value column alignment and no comparison overflow.
- Sticky header top is 64px, overlapping the 65px navigation by 1px; it remains bounded by its section.
- Long product names including unbroken strings and long values fit at 320px; value columns keep equal heights.
- Custom select checks passed for keyboard opening, End/Enter selection, Escape cancellation with focus retained, typeahead, Tab dismissal, pointer selection, outside-pointer dismissal, 320/390px menu bounds and long-name wrapping. Verified Drift Pro remains fixed and the selected competitor updates all comparison values.
- Visually inspected mobile start, mobile mid-scroll and preserved desktop screenshots.
- Mechanical design scan flags only the incumbent Inter font, retained to respect the site design.
- These checks use desktop Chrome emulation; physical iOS/Android devices were not tested. The original navigation overflow noted during this stage was subsequently corrected with narrow-screen nav styles; final browser regression checks the whole page at 320px.

## AI workflow

Used design-taste-frontend and, for the latest responsive refinement, Impeccable guidance. Earlier iterations used horizontal scrolling, then a segmented pairwise selector, then a moving selection line with stacked rows. A subsequent brief replaced those controls with a dropdown and sticky reference header. The user then requested replacing the native popup with a brand-styled reusable component; implemented Select.tsx and Select.css and integrated them into the existing competitor state. Obsolete scroll handling, radio controls and motion styles were removed. No other assignment points were implemented.

## Run

cd starter
npm ci
npm run dev

Open http://localhost:5173/#comparison-heading. npm run build creates the production bundle.

## Mobile header visual refinement

Removed the reference label background and promoted Drift Pro to a 20px noninteractive product name. Moved Compare with outside the trigger, above the outlined competitor control. The control uses the page background when closed and the raised surface for hover/open states. Added intentional space below the selection area while keeping both text columns aligned with their existing data cells. Data cell colors, padding and desktop styles remain unchanged.

Fixed a reported hairline gap at the sticky navigation seam by overlapping its lower border and extending an opaque background 1px above the comparison header and across its mobile gutters. Build passed. Verified no positive gap at 320, 390 and 727px with CSS zoom factors 1, 1.25 and 1.5.

## Mobile reference emphasis

On user approval, inverted the two mobile value surfaces: Drift Pro uses surfaceRaised and the competitor uses surface. No new colors; header, selector and desktop remain unchanged.


## Final delivery review

An independent read-only review compared all eight feature labels and 24 values against the supplied copy and found no material discrepancy. The final browser regression also changes the competitor, checks all paired values and the fixed Drift Pro reference, and verifies that the desktop table retains all values. Earlier iteration notes above describe the point-in-time workflow, not unfinished work in later assignment points.

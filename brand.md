# Seven Sleep brand

Enough to not look wrong. Don't spend your time here.

The site is dark: near-black ground, white type, one blue accent, a warm secondary used
only on temperature things.

```json
{
  "color": {
    "bg": "#07080D", "surface": "#12141C", "surfaceRaised": "#1B1E29",
    "text": "#F5F6F8", "textMuted": "#9A9FB0", "border": "#252938",
    "accent": "#3D6BFF", "accentHover": "#2B54D4",
    "warm": "#E2734A", "positive": "#3FB98C"
  },
  "font": { "ui": "Inter, system-ui, sans-serif" },
  "fontSize": { "xl": 64, "lg": 40, "md": 28, "sm": 20, "body": 17, "xs": 14 },
  "radius": { "button": "8px", "card": "16px" },
  "maxWidth": "1200px",
  "sectionGap": "112px"
}
```

`surfaceRaised` is for a selected card or a hover. `warm` belongs on the Temperature tab
and nowhere else. `positive` is for the stats band and the add-to-cart confirmation.

Use Inter, or whatever variable sans you already have set up. One family is fine.
Headlines tight, around 1.05 line height and -0.02em tracking. Body at 17px and 1.55.
Drop the top two sizes by about a third on mobile.

Max width 1200px, 24px gutters. Buttons 8px radius, cards 16px.

Tone: plain and slightly dry. Short sentences. No exclamation marks.

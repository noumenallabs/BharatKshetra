# Dvara: Cool, Not Cringe

## Objective

Elevate the existing Dvara atlas from a competent information layout into a distinctive, enjoyable cultural mapping experience. Preserve its seriousness, factual tone, sandalwood palette, full interaction set, 26-district geography, and current responsive layout repair.

This is a visual and interaction refinement, not another structural rewrite.

## File

Edit only:

`/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-complete-mock.html`

Keep the fragment self-contained and below 1 MB.

## Design Standard

Aim for a contemporary cartographic field guide with the confidence of a cultural institution and the tactile appeal of a well-designed travel tool.

It should feel:

- exploratory;
- precise;
- alive;
- culturally grounded;
- enjoyable without becoming playful or childish.

It must not use:

- mandalas, diyas, deity illustrations, gopuram silhouettes, or religious clip-art;
- glowing neon, glassmorphism, gradient blobs, confetti, particles, or parallax;
- achievement badges, game language, streaks, scores, or gamified discovery;
- fake antique parchment, torn edges, excessive texture, or faux manuscript styling;
- oversized icons, bouncing controls, looping animation, or emoji;
- new colors outside the approved palette.

## Visual Refinement

### 1. Map as the Main Character

- Increase visual contrast between land and interface chrome without changing choropleth semantics.
- Add a very subtle black-stone coastline/state shadow under the geography so the map feels like a physical cut map, not a flat weather layer.
- On district hover:
  - raise visual prominence with a 2 px black-stone edge;
  - shift by at most 1 visual pixel through filter/shadow, never geometry movement;
  - show a concise tooltip with district, Telugu name, count, and `Explore district`.
- On district selection:
  - retain count-derived fill;
  - use the kumkum outline;
  - fade other districts;
  - animate the camera smoothly once.
- Do not permanently label all districts.

### 2. Temple Markers

Replace generic concentric dots with compact map-pin markers built from Lucide icons:

- `mountain` for Hill;
- `waves` for Coast or River;
- `trees` for Forest;
- `building-2` or `landmark` for Town.

Marker treatment:

- 30-34 px black-stone or raised-jasmine marker;
- 16 px setting icon;
- restrained kumkum selected state;
- a short one-time selected pulse ring;
- no repeated pulsing.

Markers must remain readable at all zoom levels and keyboard focusable.

### 3. District Transition

When a district opens:

- draw the three-temple route line progressively over 450-650 ms;
- reveal markers sequentially with 60-90 ms staggering;
- show the district name block through a short fade/translate;
- honor reduced motion with instant rendering.

Use only opacity, transform, stroke dash, and existing D3 transitions. No animation library.

### 4. Map Dock

Keep the repaired single dock, but make it feel designed:

- remove the heavy bordered-box appearance;
- use a black-stone top rule and thin internal dividers;
- keep an opaque jasmine background;
- give counts stronger typographic hierarchy;
- use icons as quiet anchors rather than decorations;
- keep the legend integrated, compact, and immediately readable.

The dock must remain collision-free at 826 x 768.

### 5. Route Navigator

Keep the compact route band and three routes, but improve it into a journey navigator:

- left section reads `Sacred routes` with `compass`;
- each trailhead has a clear setting icon, route number, title, start location, and arrow;
- a thin route trace runs behind or between the three route numbers;
- hover/focus advances a small kumkum trace beneath the selected route;
- icons may rotate or translate by at most 2 px;
- active route gets a persistent kumkum rule after selection.

No cards, illustrations, or large filled tiles.

### 6. Top Bar

- Strengthen the Dvara mark with a simple two-layer square: black-stone field, sandalwood landmark icon, narrow kumkum edge.
- Search remains dominant in the bar.
- Filters and Saved retain visible labels on desktop.
- Use consistent 18 px Lucide icons and 1.7 stroke width.
- Add small numeric saved count only when at least one place is saved.

### 7. Temple Drawer

Refine the drawer into an editorial field note:

- photograph remains dominant at the top;
- add one narrow metadata row under the photograph using setting, deity, and locality icons;
- use `clock-3`, `map-pin`, `accessibility`, `train-front`, and `shirt` in Visit content;
- replace repeated text-heavy fact styling with icon-led ruled rows;
- tab switching uses a short content fade, not sliding panels;
- source-status footer remains persistent and visually serious.

Do not invent new facts.

## Interaction Details

- All icon-only controls require `aria-label` and `title`.
- Add `aria-current="true"` to the active route.
- Selected route, marker, and district must not depend on color alone.
- Buttons use a subtle 1 px active press.
- Tooltip must remain inside the visible map area.
- Escape, search, filtering, saving, language toggle, tabs, back, drawer close, and map controls must continue working.

## Responsive Requirements

At 826 x 768:

- map remains dominant;
- dock remains a single collision-free strip;
- all three route trailheads fit;
- header remains one line;
- no text or icons overlap;
- no content clips at the right edge.

Below 768 px:

- route trailheads scroll horizontally;
- map dock remains at most 92 px;
- route band remains at most 112 px;
- marker icons remain at least 30 px visual size;
- touch targets remain at least 44 px;
- drawer opens as the existing bottom sheet.

## Acceptance

- Existing map and application functions remain operational in source.
- Exactly 26 GeoJSON features remain.
- Exactly three seasonal routes remain.
- The exact five sandalwood choropleth colors remain.
- Required Lucide icon vocabulary appears in markup or marker rendering.
- No CSS variables, new dependency, runtime fetch, TODO, or placeholder.
- Inline JavaScript parses.
- File remains below 1 MB.

## Verification Boundary

Do not run browser automation, screenshots, tests, lint, formatters, or launch a browser. Run source-only checks after implementation.

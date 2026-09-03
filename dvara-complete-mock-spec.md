# Dvara Complete Interactive Mock Specification

## 1. Objective

Build a polished, dashboard-first interactive mock for discovering temples across Andhra Pradesh. The map is the primary navigation surface. A visitor must be able to move naturally from the statewide sacred landscape, into one district, and then into a useful temple profile containing history, speciality, timings, visit guidance, and transparent source status.

This is a product mock, not a landing page and not a production data claim.

## 2. Deliverable

- Create one new self-contained HTML fragment:
  `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-complete-mock.html`
- Preserve all existing mock files unchanged.
- Reuse the complete 26-district GeoJSON and useful embedded photographs from:
  `/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-living-sacred-atlas.html`
- Keep the final fragment below 1 MB.
- Use inline CSS, inline JavaScript, and inline data only. Do not fetch data at runtime.
- CDN scripts and fonts may use only the resources already proven in the existing mock.

## 3. Product Position

Working name: **Dvara**

Descriptor: **The living temple atlas**

Primary promise: Explore sacred places through geography, history, living ritual, and practical visit information.

Do not use a marketing hero, feature cards, testimonials, or generic product copy. The first viewport is the working atlas.

## 4. Design Direction

### 4.1 Visual idea

The interface should feel like a contemporary cultural atlas informed by sandalwood paste, black temple stone, jasmine flowers, kumkum, manuscript paper, and restrained brass. It must not look like:

- a meteorological or GIS operations website;
- a generic admin dashboard;
- an antique parchment theme;
- a dark luxury website;
- a red-brown or rust-colored interface;
- a decorative festival poster.

Use cultural references through material, proportion, typography, photography, and fine rules. Do not add mandalas, diyas, gopuram silhouettes, clip-art, ornamental SVGs, or repeated religious symbols as decoration.

### 4.2 Fixed palette

Use these colors consistently:

| Role | Color |
|---|---|
| Jasmine canvas | `#FBF3E5` |
| Raised jasmine surface | `#FFFAF3` |
| Pale sandalwood | `#F8EDDA` |
| Light sandalwood | `#EED8B8` |
| Sandalwood | `#DFC092` |
| Deep sandalwood | `#C99D68` |
| Dark sandalwood | `#A97643` |
| Black stone | `#332820` |
| Soft stone text | `#745F4B` |
| Kumkum emphasis | `#C5283D` |
| Aged brass detail | `#B77B36` |

The overall page must remain light. Sandalwood is the dominant color family. Black stone supplies contrast. Kumkum is used only for selection, focus, and one primary action at a time.

### 4.3 District data color

District fill must encode mapped-temple count using this exact five-step sequential scale:

1. `#F8EDDA`
2. `#EED8B8`
3. `#DFC092`
4. `#C99D68`
5. `#A97643`

Darker means more mapped temples. The visible legend and JavaScript color scale must contain the same values in the same order.

Selected districts retain their data-derived fill. Selection is shown with a `#C5283D` outline and a subtle warm shadow. Hover uses a black-stone outline. Never replace a district's data fill with a selection color.

### 4.4 Typography

- Display and culturally expressive labels: `Tiro Telugu`.
- Navigation, controls, metadata, and body copy: `Manrope`.
- English and Telugu may appear together, but Telugu is a quiet secondary line rather than ornamental filler.
- Do not use negative letter spacing.
- Maintain legible body text: 12 px minimum desktop and 13 px minimum mobile.

### 4.5 Shape and material

- Corners: 0-4 px. No pills except compact count/status tokens where a capsule is semantically useful.
- Use fine rules, inset lines, and limited tinted shadows.
- Do not place cards inside cards.
- Do not use background grids, radial glows, gradient blobs, glassmorphism, or large decorative circles.
- A gradient is allowed only as a readability overlay on photography.

## 5. Information Architecture

The mock has three primary states inside one application shell.

### State A: Andhra Pradesh Atlas

Purpose: scan the entire state and understand where temple records are concentrated.

Visible:

- top application bar;
- dominant Andhra Pradesh district map;
- short atlas title and one-line description;
- mapped-temple count legend;
- compact summary containing 26 districts and total illustrative mapped temples;
- map zoom/reset controls;
- restrained lower ribbon titled `Sacred routes this season` with three example routes.

The lower ribbon is not a row of floating cards. Use a single horizontal editorial band divided by rules. Example routes:

- Tirumala and the temple towns of Chittoor;
- Srisailam and the Nallamala sacred landscape;
- Simhachalam and the northern coast.

Each route action selects its associated district and first temple.

### State B: District Focus

Purpose: understand one district's sacred geography and choose a temple.

On district selection:

- smoothly zoom and center the district;
- keep the district data fill;
- fade non-selected districts without making them disappear completely;
- show three illustrative temple points connected by a restrained route line;
- replace the statewide title with district name, Telugu name, and mapped-temple count;
- replace the seasonal route ribbon with a three-item temple rail;
- expose a clear `Andhra Pradesh` back control.

The temple rail must show temple name, primary deity/tradition, locality, and saved state. It must not be a generic card carousel.

### State C: Temple Story

Purpose: provide enough cultural and practical information to evaluate a visit.

Selecting a temple opens a right-side editorial drawer while preserving a meaningful portion of the map.

Drawer structure:

1. strong temple photograph;
2. temple name, locality, district, and deity/tradition;
3. four tabs: `Overview`, `History`, `Speciality`, `Visit`;
4. save action and close action;
5. source-status footer.

Tab content:

- **Overview:** concise description, deity/tradition, architectural character, setting, and one notable ritual.
- **History:** a short chronology with distinct labels for inscription/official record, scholarly interpretation, and oral tradition. Do not merge these evidence types.
- **Speciality:** three specific reasons the temple is distinctive. Use compact ruled rows, not cards.
- **Visit:** opening windows, best visit window, dress/ritual etiquette, accessibility note, nearest transport, and an `Open route` command that only shows a mock confirmation state.

All timings and temple facts are illustrative. Display `Illustrative record - verification required` persistently in the drawer footer.

## 6. Application Shell

### 6.1 Top bar

Single-line desktop bar, maximum 76 px tall:

- Dvara mark and name on the left;
- global search in the center;
- `Filters`, language toggle (`EN / తెలుగు`), and `Saved` on the right.

Use familiar icons from the existing Lucide setup with visible labels for Filters and Saved. The language control may use text.

### 6.2 Search

Search works across district, temple, deity/tradition, and locality.

Behavior:

- results appear after one typed character;
- maximum six visible results;
- each result labels its type;
- mouse click or Enter selects the result;
- selecting a district opens State B;
- selecting a temple opens its district and State C;
- Escape closes the results;
- no-results state reads `No place found in this illustrative atlas`.

### 6.3 Filters

Open a compact left-side sheet with working multi-select controls:

- deity/tradition: Vishnu, Shiva, Shakti, Narasimha, Rama, Sun;
- setting: Hill, River, Coast, Town, Forest;
- visit feature: Annadanam, Accommodation, Step-free approach, Major festival.

For the mock, filtering may affect temple markers, search results, and temple rail items. Districts with no matching sample temple reduce to 20% opacity. A visible `Clear filters` command resets the state.

### 6.4 Saved

Saving a temple toggles immediately and persists during the page session. The `Saved` control opens a right-side sheet listing saved temples. Empty state: `No temples saved yet.` Selecting a saved temple navigates to it.

Do not implement browser persistence, authentication, or backend behavior.

## 7. Data Model

Continue to use all 26 Andhra Pradesh district boundaries.

Each district requires:

- English name;
- Telugu name;
- illustrative mapped-temple count;
- three sample temples;
- one centroid or derived marker region.

Each sample temple record must support:

```js
{
  id: "stable-kebab-case-id",
  name: "Temple name",
  district: "District name matching GeoJSON",
  locality: "Town or locality",
  deity: "Vishnu | Shiva | Shakti | Narasimha | Rama | Sun",
  setting: "Hill | River | Coast | Town | Forest",
  features: ["Annadanam", "Accommodation"],
  imageKey: "tirumala | srisailam | simhachalam | procession",
  overview: "Illustrative two-sentence description.",
  history: [
    { kind: "Record", text: "Illustrative record statement." },
    { kind: "Interpretation", text: "Illustrative interpretation." },
    { kind: "Oral tradition", text: "Illustrative oral tradition." }
  ],
  specialities: ["Specific quality", "Specific ritual", "Specific setting"],
  visit: {
    morning: "Illustrative hours",
    evening: "Illustrative hours",
    bestWindow: "Illustrative guidance",
    etiquette: "Illustrative guidance",
    accessibility: "Illustrative guidance",
    transport: "Illustrative guidance"
  }
}
```

Existing sample names may be reused. Content need not be historically exhaustive, but it must be plausible, specific, and clearly marked illustrative.

## 8. Interaction Details

- District paths are keyboard focusable and selectable with Enter or Space.
- Temple rail items and markers share one selected state.
- Hovering a district shows district name and mapped-temple count.
- Zoom controls have accessible labels and tooltips.
- Closing the temple drawer returns to district focus, not statewide view.
- Back from district focus returns to the exact statewide overview transform.
- Switching tabs does not move or resize the drawer.
- Opening Filters closes Saved; opening Saved closes Filters.
- Escape closes search results first, then auxiliary sheets, then temple drawer.
- Reduced-motion users receive near-instant transitions.
- Selected, hover, and focus states cannot depend on color alone.

## 9. Responsive Behavior

### Desktop: 1024 px and above

- Map occupies the full canvas.
- Temple drawer occupies 38-42% width.
- The selected district remains visible in the remaining map area.
- Temple rail remains a horizontal bottom band.

### Tablet: 768-1023 px

- Temple drawer occupies 46% width.
- Header search remains visible.
- Secondary labels may shorten, but controls remain on one line.

### Mobile: below 768 px

- Header becomes two rows.
- Map occupies the upper 55% of the viewport.
- Temple drawer becomes a bottom sheet occupying the lower 45%.
- Temple rail becomes horizontally scrollable above the bottom sheet.
- Search results and filters occupy the available width.
- All hit targets are at least 44 px.
- Text must not overlap map controls, labels, drawer controls, or the temple rail.

## 10. Accessibility

- Use semantic `header`, `main`, `nav`, `aside`, and `button` elements.
- All icon-only buttons require `aria-label` and `title`.
- Tabs follow `role="tablist"`, `role="tab"`, and `aria-selected`.
- Search results use a listbox or equivalent keyboard-operable pattern.
- Visible focus outlines use kumkum plus an offset.
- Body text and controls meet WCAG AA contrast against their active backgrounds.
- Photography requires meaningful alt text.
- The map has a concise text alternative describing the choropleth semantics.

## 11. Content Tone

Use calm, factual, place-specific copy. Avoid devotional claims, tourist hype, mystical language, and generic phrases such as `timeless spirituality`, `divine experience`, or `discover the soul of India`.

Preferred labels:

- `Sacred geography`
- `Living tradition`
- `Recorded history`
- `Oral tradition`
- `Visit window`
- `Source status`

## 12. Technical Constraints

- Standalone HTML fragment only: no `doctype`, `html`, `head`, or `body` tags.
- Root ID: `dvara-complete-mock`.
- Scope every CSS selector under `#dvara-complete-mock`.
- Use D3 for projection, paths, zoom, and point placement.
- Use the existing Lucide loading pattern for icons.
- Do not use network requests, local storage, canvas, WebGL, React, or a build step.
- Do not add dependencies beyond the existing approved CDN imports.
- Keep JavaScript identifiers isolated inside one IIFE.
- Do not modify or delete existing files.

## 13. Source-Level Acceptance Criteria

1. The fragment opens directly in the Codex visualization surface.
2. The file is below 1 MB.
3. Exactly 26 district GeoJSON features are embedded.
4. State, district, and temple states are all reachable through visible controls.
5. Search, filters, saved temples, tabs, map controls, district selection, temple selection, close, back, and Escape behavior are implemented.
6. The five visible legend colors exactly match the D3 scale.
7. Selected districts retain their count-derived fill.
8. All content surfaces use sandalwood/jasmine, black stone, and restrained kumkum; no teal, purple, or rust-red dominates.
9. No unresolved placeholders, `TODO`, or `TBD` remain.
10. No external runtime fetch is present.
11. Desktop and mobile CSS rules exist and preserve map dominance.
12. No automated browser launch, screenshots, tests, lint, formatting, or visual verification are run unless the user separately approves them.

## 14. Non-Goals

- Production backend or CMS;
- authoritative temple timings;
- route navigation integration;
- user accounts;
- reviews, donations, ticketing, or e-commerce;
- nationwide navigation;
- formal brand or name clearance;
- analytics or telemetry.

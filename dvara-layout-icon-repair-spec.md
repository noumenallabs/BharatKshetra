# Dvara Layout and Icon Repair Specification

## Objective

Repair the visibly broken atlas layout shown in the supplied 826 x 768 screenshot and give the interface a more engaging interaction language. Preserve the existing product concept, sandalwood choropleth, 26-district data, temple drawer, search, filters, saved state, and language behavior.

The result should feel like a contemporary cultural field guide: serious about history and living practice, but enjoyable to explore.

## File

Edit only:

`/Users/M338688/Desktop/vibe-apps/bharatakshetras/dvara-complete-mock.html`

Keep it a self-contained fragment below 1 MB. Do not modify other mocks.

## Confirmed Failure

At approximately 826 x 768:

- `.summary` and `.map-alt` occupy nearly identical bottom-left coordinates and overlap each other.
- The legend competes with both rather than belonging to one layout region.
- The route band becomes too tall and leaves excessive empty space.
- Route options are plain text columns with weak affordance.
- The map feels squeezed between detached overlays instead of being the dominant canvas.

Do not patch this by moving each absolute element a few pixels. Replace the collision-prone composition.

## Layout Repair

### Map Information Dock

Group the summary, map-reading note, and legend into one `.map-dock` element inside `.map-area`.

Desktop and tablet behavior:

- Position the dock 18-24 px above the route band.
- Use a single horizontal grid:
  - summary: two compact icon/value pairs;
  - reading note: one concise sentence;
  - legend: label, five-color scale, endpoints.
- Give it an opaque `#FFFAF3` background, a 1 px sandalwood rule, and at most a 4 px radius.
- It may span most of the map width, but must not become a floating card.
- Maximum height: 66 px at 768 px viewport height.
- No dock item may overlap another at widths from 768 to 1099 px.
- Keep the district map visible above and behind the dock with clear breathing room.

Mobile:

- Collapse the dock to a two-row strip.
- First row: district count and mapped-temple count.
- Second row: compact legend.
- Hide the prose map-reading sentence; retain it as accessible text.
- Maximum dock height: 92 px.

Remove the old independent absolute positioning for `.summary`, `.map-alt`, and `.legend`.

### Map Framing

- At 768-1099 px, reserve a clear left title zone and a right-side map-control zone.
- Refit the map projection or adjust its projection extent so Andhra Pradesh stays visually centered and fully visible between title, controls, dock, and route band.
- The map must remain the largest visual object.
- Do not enlarge typography to compensate for empty space.

### Route Band

Replace the current tall editorial band with a compact `.route-band` no taller than 92 px on desktop/tablet.

- Left label: icon plus `Sacred routes`.
- Three equal trailhead buttons separated by rules.
- Each button contains:
  - one Lucide setting icon;
  - a small route number (`01`, `02`, `03`);
  - route title, maximum two lines;
  - short starting locality;
  - trailing `arrow-up-right` icon.
- Use `mountain`, `trees`, and `waves` or similarly relevant Lucide icons.
- Hover/focus: pale sandalwood fill, kumkum icon/arrow, and a subtle 2 px content shift.
- Active press: 1 px downward movement.
- Do not turn them into rounded cards.

Mobile:

- Route band becomes one horizontally scrollable row.
- Each route is 220-250 px wide.
- It must not consume 41% of the screen.
- Maximum height: 112 px.

## Icon System

Use the existing Lucide CDN only.

- Brand: retain `landmark`, but give the mark stronger material treatment with black-stone foreground and a narrow kumkum edge.
- Search: `search`.
- Filters: `sliders-horizontal`.
- Saved: `bookmark`.
- Map controls: replace plain plus/minus/scan presentation with `zoom-in`, `zoom-out`, and `locate-fixed`.
- Summary: `map` for districts and `landmark` for mapped temples.
- Map reading/legend: `layers-3` or `info`.
- Route band: setting icon per route plus `arrow-up-right`.
- Temple metadata rows may use `clock-3`, `accessibility`, `train-front`, and `shirt` where applicable.

Icons must be 16-20 px, consistent stroke width, and paired with visible labels except familiar map controls and close/save controls. Icon-only controls retain `aria-label` and `title`.

Do not add religious symbols, deity icons, ornamental mandalas, emoji, or decorative icon repetition.

## Interaction Character

Add restrained delight:

- route icon and arrow react on hover/focus;
- district hover tooltip appears quickly and cleanly;
- selected marker may use one short scale pulse, disabled for reduced motion;
- buttons have a tactile active state;
- no looping decorative animation.

## Responsive Acceptance

At 826 x 768:

- no overlap among title, map, dock, legend, controls, or routes;
- no clipped route title;
- no large empty lower region;
- map remains dominant;
- all three routes are visible;
- header remains usable.

At below 768 px:

- map occupies at least half of the available application height before a temple drawer opens;
- route rail is at most 112 px tall;
- dock is at most 92 px tall;
- touch targets are at least 44 px;
- no horizontal page overflow.

## Constraints

- Preserve the fixed sandalwood, jasmine, black-stone, brass, and kumkum palette.
- Preserve the exact five choropleth colors and semantics.
- Preserve current data and working interactions.
- Do not add CSS variables.
- No runtime fetches or new dependencies.
- No browser automation, screenshot capture, tests, lint, formatting, or browser launch.
- Use only read-only/source-level checks after editing.

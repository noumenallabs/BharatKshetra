# Design spec: Gazetteer for pilgrims

Status: proposed, December 2026.

## 1. Decision

Overhaul the design system and keep the identity. The app keeps jasmine paper, kumkum, black stone and Tiro Telugu. It drops the sandalwood ramp, generic gold, decorative gradients, emoji filters and the three competing navigation patterns.

The direction combines two explorations:

- **Gazetteer** gives the look: paper, ink and hairlines, kumkum used as a mark and never as a fill, a numbered cartographic map, serif names.
- **Laterite** gives the behaviour: Telugu beside every name, an English and Telugu switch, directions and save at the top of a temple page, circuit stops, and an honest status when practical facts are not verified.

The product rule in `AGENTS.md` drives the visual rule: the atlas separates inscription, scholarship, ritual, oral tradition and visit facts. The design has to make that separation visible and quiet, never decorative.

## 2. Principles

1. **Evidence before ornament.** Every fact shows where it stands. Nothing implies certainty the data does not have.
2. **One mark colour.** Kumkum marks the one thing that is selected, current or linked. Two kumkum elements on one screen is a bug.
3. **Bilingual by default.** Telugu sits beside English at the same weight, never as a grey gloss.
4. **Practical first on a phone.** A pilgrim on a phone sees the name, the status, directions and save before any history.
5. **Hairlines, not boxes.** Structure comes from rules and spacing. No shadows, no gradients, no rounded cards stacked on cards.

## 3. Tokens

Primitives live in a `:root` block in `src/app/globals.css`, semantic tokens in its `@theme` block, and the same values for MapLibre paint and popup HTML in `src/lib/design/tokens.ts`. Components read semantic tokens only. Primitive values change in one place.

### 3.1 Colour primitives

| Token                | Hex       | Role                                       |
| -------------------- | --------- | ------------------------------------------ |
| `--bk-paper`         | `#F6F0E4` | Page canvas                                |
| `--bk-paper-raised`  | `#FBF8F1` | Inputs, selected rows, sheets              |
| `--bk-paper-sunk`    | `#EFE7D6` | Map land, wells, skeletons                 |
| `--bk-ink`           | `#24201B` | Text, primary buttons, frames              |
| `--bk-ink-muted`     | `#5E5548` | Secondary text, labels                     |
| `--bk-hairline`      | `#D8CDB8` | Dividers, row rules                        |
| `--bk-rule-strong`   | `#B3A68E` | Hover borders, stronger rules              |
| `--bk-kumkum`        | `#A4233A` | The single mark: selection, current, links |
| `--bk-kumkum-deep`   | `#7E1A2C` | Link hover, pressed mark                   |
| `--bk-brass`         | `#7A5726` | Rare secondary accent text                 |
| `--bk-turmeric`      | `#E7A82A` | Unverified status border                   |
| `--bk-turmeric-wash` | `#FBEFD3` | Unverified status fill                     |
| `--bk-river`         | `#7E9C9F` | Rivers on the map                          |
| `--bk-sea`           | `#DCE3DC` | Sea and lakes on the map                   |
| `--bk-water-label`   | `#4E6668` | Water labels on the map                    |

No other colour may appear in public UI. White is not a token: the lightest surface is `--bk-paper-raised`.

### 3.2 Semantic colour

| Token                       | Maps to             |
| --------------------------- | ------------------- |
| `--color-canvas`            | `--bk-paper`        |
| `--color-surface`           | `--bk-paper-raised` |
| `--color-surface-alt`       | `--bk-paper-sunk`   |
| `--color-text-primary`      | `--bk-ink`          |
| `--color-text-muted`        | `--bk-ink-muted`    |
| `--color-border`            | `--bk-hairline`     |
| `--color-border-strong`     | `--bk-ink`          |
| `--color-accent`            | `--bk-kumkum`       |
| `--color-focus`             | `--bk-kumkum`       |
| `--color-status-unverified` | `--bk-turmeric`     |

Legacy names (`--color-jasmine-canvas`, `--color-black-stone`, `--color-kumkum`, `--color-aged-brass`, the sandalwood names and the `--sand-*` ramp) stay as aliases onto these tokens until every component is migrated, then they are deleted.

### 3.3 Contrast

All pairs are measured against `--bk-paper` unless noted. Body text needs 4.5:1.

| Pair                                  | Ratio  |
| ------------------------------------- | ------ |
| Ink on paper                          | 14.3:1 |
| Ink muted on paper                    | 6.5:1  |
| Kumkum on paper                       | 6.4:1  |
| Brass on paper                        | 5.8:1  |
| Ink on turmeric wash                  | 14.2:1 |
| Kumkum deep on paper                  | 8.9:1  |
| Muted on map land                     | 6.0:1  |
| Water label on sea                    | 4.7:1  |
| Paper raised on kumkum (selected pin) | 6.9:1  |
| Paper on ink (primary button)         | 14.3:1 |

The old aged brass (`#B77B36`) on jasmine was 3.2:1 and is retired.

### 3.4 Type

| Role      | Family                                      | Weights       | Used for                               |
| --------- | ------------------------------------------- | ------------- | -------------------------------------- |
| Display   | Tiro Telugu                                 | 400           | Place names, page titles, Telugu names |
| Interface | Source Sans 3 (Latin), Hind Guntur (Telugu) | 400, 500, 600 | Everything else                        |

All load through `next/font/google`. Interface text names Source Sans 3 first and Hind Guntur second, so Latin letters come from Source Sans 3 and Telugu from Hind Guntur. Decided December 29, 2026: Hind Guntur's Latin letters space unevenly at text sizes ("atl as", "t emple"). Numbers use the interface face with `tabular-nums`. Monospace is for code only.

Scale (px, line height):

| Step    | Size | Line height | Use                                   |
| ------- | ---- | ----------- | ------------------------------------- |
| caption | 12   | 1.4         | Map attribution, metadata             |
| small   | 13   | 1.45        | Row details, helper text              |
| body    | 15   | 1.5         | Desktop body                          |
| body-lg | 16   | 1.5         | Phone body, inputs                    |
| lead    | 18   | 1.4         | Gazetteer row names, Telugu subtitles |
| h3      | 22   | 1.25        | Panel titles                          |
| h2      | 28   | 1.15        | Phone page titles                     |
| h1      | 32   | 1.1         | Desktop page titles                   |
| display | 40   | 1.08        | Home and circuit headers              |

Telugu text never takes letter spacing, uppercase or a line height below 1.4. Uppercase labels are Latin only, 12px, 0.08em tracking.

### 3.5 Space, radius, rules

- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 40, 56, 72.
- Radius: `0` for frames, map, panels and rows. `4px` for buttons and inputs. `999px` for status badges only.
- Rules: 1px `--bk-hairline` between rows, 1px `--bk-ink` around the map and the selected row, 1.5px `--bk-ink` on inputs.
- Elevation: none. The only shadow is on map popovers, `0 2px 8px` of ink at 20%.
- Touch targets: 44px minimum, 48px for primary actions on a phone.

### 3.6 Motion

Keep `--ease-atlas`. Durations are 150ms for state changes and 250ms for sheets. Nothing animates on load. `prefers-reduced-motion` stays as it is.

## 4. Evidence and status

The UI shows status from data the app already has. Badges replace the blue and amber Tailwind pills in `temple-view.tsx`.

| Data                                                                   | UI                                                                 |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `evidenceTier = "governed"`                                            | No badge. This is the normal state.                                |
| `evidenceTier = "source_attributed"`                                   | Ink outline badge: "From records"                                  |
| `evidenceTier = "community_attributed"`                                | Ink outline badge: "Community pin". Name and pin only, as today    |
| Schedule not verified, stale or expired (`src/lib/visit/freshness.ts`) | Turmeric badge: "Hours not verified" or "Hours may be out of date" |
| Schedule `disputed`                                                    | Turmeric badge: "Hours disputed, confirm locally"                  |
| Status `correction_required`                                           | Kumkum outline badge: "Under correction"                           |

Claims on a temple page are grouped by `EvidenceClass` with text labels, not colours: "Inscription", "Official record", "Scholarly interpretation", "Oral tradition". Visit facts sit apart under "Visit information". Each claim lists its citations under it in `small` type.

Unverified timings are never shown as facts. The circuit note "Midday closures 12:30–4:00" is removed until a source backs it.

## 5. Components

### 5.1 Header

Wordmark "Bharat Kshetra" in Tiro 22px with "భారత క్షేత్ర" in Tiro 15px muted. Navigation: Atlas, Circuits, Saved, About. The current item has a 2px kumkum underline. A two-part language switch (English, తెలుగు) sits at the right: the active half is ink with paper text. The same header serves desktop and phone; on a phone the navigation moves to the bottom tab bar (Atlas, Circuits, Search, Saved).

### 5.2 Search field

48px high, 1.5px ink border, 4px radius, paper-raised fill, search icon at 18px, placeholder "Search a temple, town or deity". Results update the list in place; there is no separate search modal on desktop.

### 5.3 Gazetteer row

A numbered entry that matches the numbered map pin.

- Number disc 24px: ink outline, or kumkum fill with a paper-raised figure when selected.
- English name, Tiro 18px. Telugu name, Tiro 14px muted. Detail line, 13px muted: town, Telugu town, circuit or district.
- Rows are separated by hairlines. The selected row gets a 1px ink frame, paper-raised fill and two actions: Directions (primary) and Open entry (secondary).
- Rows never carry emoji, icons for deity or colour coding by tradition.

### 5.4 Map

- Land `--bk-paper-sunk`, sea `--bk-sea`, rivers `--bk-river`, coast a 1.2px line of `--bk-river`.
- A faint graticule in `--bk-hairline` at 0.6px on desktop only.
- Pins: 22px numbered discs, paper fill with ink stroke; the selected pin is kumkum. Clusters show a count in an ink disc.
- Labels: Tiro for places, 14px; water labels italic 13px in `--bk-water-label`.
- Frame: 1px ink. Attribution "© OpenStreetMap contributors" stays visible, bottom right, 11px. The same credit appears in the site footer, because the map can be absent.
- Zoom control: stacked 44px squares with an ink frame.
- Choropleth districts use five steps from paper-sunk to brass, never gold.

### 5.5 Temple masthead

- Kicker: town and state, Latin uppercase 12px kumkum.
- English name, Tiro 28px on phone and 40px on desktop.
- Telugu name, Tiro 18px ink, full weight.
- Status badges (section 4) in one row.
- Action bar directly under the masthead: Get directions (primary, ink fill), Save (secondary, ink outline). Both 50px on a phone.
- No gradient hero. With no photo, the locator map is the hero. With a licensed photo, it sits in a 3:2 frame with a 1px ink rule and a credit line.

### 5.6 Fact list

A two-column definition list: label 13px muted, value 15px ink, hairline above each pair. Order: deity, consort, tradition, circuit, district, position. "Primary deity" shows the deity's name ("Shiva as Bhimeswara"), never the tradition ("Shaiva").

### 5.7 Circuit stepper

A row of numbered discs, one per stop, with the stop name under each in 11px. The current stop is a kumkum disc. Each disc links to that temple. A header line reads "Pancharama circuit · stop 4 of 5".

### 5.8 Buttons and links

- Primary: ink fill, paper text, 4px radius, 600 weight. One per view.
- Secondary: 1.5px ink outline, transparent fill.
- Text link: kumkum, no underline at rest, underline on hover and focus.
- Destructive (admin only): kumkum outline.

### 5.9 Filter chips

Text only, 34px, 1px ink-muted outline; selected is ink fill with paper text. Groups: Tradition (Shaiva, Vaishnava, Shakta, other), Circuit, District. No emoji, no Telugu gloss on pan-India labels unless the interface is in Telugu.

### 5.10 Empty, error and 404

- Empty: a sentence that says what to do next, and one action. "No temples match these filters. Clear filters."
- Error: what happened and what to try. Never a raw error.
- 404: the masthead pattern with "This page isn't in the atlas", a search field and a link back to the atlas.

## 6. Screens

| Screen                                          | Canvas artboard                 | Key changes                                                                               |
| ----------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------- |
| Atlas, desktop                                  | Gazetteer for pilgrims: atlas   | List on the left, numbered map, selected row with actions, no hero overlay                |
| Atlas, phone                                    | (phone shell, today's pattern)  | Keep search, list and bottom tabs; restyle; filters in a sheet with apply and count       |
| Temple                                          | Gazetteer for pilgrims: temple  | Masthead, status, actions first, locator map, fact list, circuit stepper, claims by class |
| Circuits index                                  | Gazetteer for pilgrims: circuit | One list of circuits with stop count, region and status; real slugs only                  |
| Circuit route                                   | Gazetteer for pilgrims: circuit | Stepper, ordered stops, map of the route; distance only when computed                     |
| Search                                          | Gazetteer for pilgrims: search  | Server-rendered results with a count, no "Found 0" flash, duplicate records merged        |
| Saved                                           | (follows search)                | One name, "Saved", everywhere                                                             |
| About, methodology, privacy, terms, corrections | (text pages)                    | Tiro titles, Hind body at 16px, 680px measure, footer credit for OSM                      |
| Admin                                           | (later phase)                   | Same tokens, denser scale; replace `alert()` with inline errors                           |

## 7. Copy

- Sentence case everywhere. Latin uppercase only for 12px kickers.
- One name per thing: "Saved", "Circuits", "Atlas".
- Counts come from the database at render time. The home page and About show the same figure.
- Page titles use the template once: `{Temple} ({Telugu}), {District}`; the layout adds "| Bharat Kshetra".
- No timings, distances or claims without a source.

## 8. Accessibility

- Text contrast 4.5:1 or better (section 3.3). Focus ring 2px kumkum with 3px offset.
- Every map function has a list equivalent; the list is the server-rendered default (production invariant 4).
- Telugu content carries `lang="te"`.
- Status is never colour alone: every badge has words.
- Targets 44px minimum.

## 9. Rollout

| Phase | Scope                                                                                 | Pull request |
| ----- | ------------------------------------------------------------------------------------- | ------------ |
| 1     | Tokens, fonts, legacy aliases, map palette from tokens, atlas CSS on tokens, 404      | This one     |
| 2     | Header, language switch, search field, gazetteer row, filter chips                    | Next         |
| 3     | Temple page: masthead, status badges, action bar, fact list, stepper, claim classes   |              |
| 4     | Circuits index and route pages on real data; search results and dedupe                |              |
| 5     | Content pages, page titles, footer credit, admin on tokens, removal of legacy aliases |              |

Data fixes that the design depends on (district counts, duplicate temples, circuit slugs, the deity field) should land alongside phases 3 and 4.

## 10. Open questions

- Should the interface default to Telugu for visitors whose browser prefers Telugu?
- Do circuits outside Andhra Pradesh exist yet, or should the circuits index say it covers Andhra Pradesh for now?
- Which photo sources are licensed for the temple hero?

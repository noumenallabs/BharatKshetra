# Design spec: the atlas revamp

Status: proposed, December 2026.
Builds on: [`gazetteer-for-pilgrims.md`](./gazetteer-for-pilgrims.md). Its tokens, type, evidence badges and principles stay. This spec replaces its rollout table from phase 2 onward.

## 1. Decision

Bharat Kshetra is a map first and a website second. The revamp makes the map the home, the index and the argument of the product, and brings every other screen into one system around it.

Three things change.

1. **The map becomes ours.** A self-hosted basemap drawn in the Gazetteer palette, with terrain, rivers that matter to pilgrims, India's official boundary, and labels in the reader's language. Temples are drawn with their own icons, not dots.
2. **The atlas gets three more views.** Beside the map: a river line, a star chart of sacred sets and yatra lines drawn like a metro map (5.16). Each fills from data, so they work for thousands of temples without hand work per temple.
3. **Every place gets a card.** One place card on the map, one row in every list, one share card that people want to send. They are the same object at three sizes.

What this spec does not change: the product rule in `AGENTS.md`. Epigraphy, scholarship, ritual, oral tradition and visit facts stay separate, and the design keeps that separation visible.

## 2. Where we are

Observed on the live site and in `main` at `e391183`, December 15, 2026.

| Area              | Today                                                                                                                                                                           | Why it matters                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Navigation        | Two headers: the atlas header and `Navbar.tsx`. Labels differ ("Circuits" and "Sacred Circuits", "Saved" and "Saved Places").                                                   | Readers lose their place between the map and every other page.                             |
| Filters           | One chip row mixes traditions, settings and Telugu glosses. The state chips scroll through 36 entries.                                                                          | The row reads as a tag cloud, and the state picker hides most states.                      |
| Map without WebGL | The SVG survey map opens zoomed into the north, labels collide, "1 temples", the Pushkar label sits near Nepal, "Temples in view" stays at "Loading map…".                      | Older phones and locked-down browsers see the worst version of the moat.                   |
| Districts         | 1,269 "districts", among them gram panchayats, wards, mandals, one state, and entries with zero temples. India has about 780.                                                   | Every count and list built on districts is wrong.                                          |
| Search            | "srisailam" returns three Srisailam temples and a mandal listed as a district. Results link to `/?temple=…`, not to temple pages. Temples show a bank icon.                     | Search is how most people arrive, and it leads nowhere stable.                             |
| Temple page       | "Deity: Shaiva" (a tradition, not a deity). Six visit rows each saying "Not yet verified". A small all-India locator. Directions is a kumkum fill; the gazetteer spec says ink. | The best page on the site still repeats itself and spends the one mark colour on a button. |
| Phone atlas       | The sheet's peek covers half the map; the locate button sits on top of list rows.                                                                                               | On a phone the map is a strip.                                                             |
| Leftover styles   | Hex literals and Tailwind palette classes remain in route view, search, saved, corrections and methodology. Legacy tokens across admin.                                         | Two visual systems ship side by side.                                                      |

The basemap is OpenFreeMap Positron, restyled at runtime. Temples come as MVT from `/api/v1/tiles/[z]`, clustered at radius 50 to zoom 14. MapLibre GL 5.24 and PMTiles are already in the bundle and code-split.

## 3. Principles

The five gazetteer principles stand. These add to them.

6. **The map is the index.** Anything you can find in a list you can find on the map, and the list always shows what the map shows.
7. **Every view is a link.** Position, filters, era, layers and the selected place live in the URL. Back and forward work. A shared link opens the same view.
8. **Honest at every zoom.** A cluster says how many. A pin with an approximate location looks approximate. Undated temples are counted, not hidden.
9. **Shape before colour.** Temples are told apart by drawn form: architecture, setting, tradition mark. The map never uses a rainbow.
10. **Fast in a temple town.** First useful map on a mid-range Android phone on patchy 4G in under two seconds. Nothing on the map waits for decoration.

## 4. Information architecture

### 4.1 Routes

| Route                                                                      | What it is                                                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `/`                                                                        | The atlas: map and list, all India.                                                                          |
| `/[state]`                                                                 | The atlas framed on a state, with a state masthead in the list.                                              |
| `/[state]/districts/[district]`                                            | The atlas framed on a district, with a district masthead.                                                    |
| `/[state]/temples/[slug]`                                                  | Temple page. The only canonical address for a temple.                                                        |
| `/circuits`                                                                | Index of circuits.                                                                                           |
| `/circuits/[slug]`                                                         | A circuit: ordered stops, route on the map, days and distance. Replaces `/[state]/routes/[slug]` (redirect). |
| `/eras` and `/eras/[slug]`                                                 | Chronicle: short illustrated essays per era. Parked (8.8).                                                   |
| `/search`                                                                  | Full results page. The omnibox in the header covers most searches.                                           |
| `/saved`                                                                   | Your yatra: saved and visited places, your cards.                                                            |
| `/about`, `/methodology`, `/sources`, `/corrections`, `/privacy`, `/terms` | Text pages. `/sources` is new and lists source collections with quality grades.                              |

`/andhra-pradesh/...` routes become `/[state]/...` routes. Old addresses redirect permanently.

### 4.2 Map state in the URL

One query format on `/`, `/[state]` and `/[state]/districts/[district]`.

| Param | Example                                             | Meaning                                                              |
| ----- | --------------------------------------------------- | -------------------------------------------------------------------- |
| `@`   | `@15.82,78.87,9.4z`                                 | Centre and zoom. Bearing and pitch append when non-zero: `,30b,45p`. |
| `t`   | `t=shaiva,shakta`                                   | Traditions.                                                          |
| `s`   | `s=summit,cave`                                     | Settings.                                                            |
| `a`   | `a=dravida,kalinga`                                 | Architecture.                                                        |
| `y`   | `y=1100` or `y=900-1300`                            | Era: one year or a span, by earliest dated evidence.                 |
| `l`   | `l=terrain,rivers`                                  | Layers that differ from the default.                                 |
| `p`   | `p=srisailam-bhramaramba-mallikarjuna-temple`       | Selected place.                                                      |
| `c`   | `c=pancharama`                                      | Circuit drawn on the map.                                            |
| `v`   | `v=river:krishna`, `v=stars:jyotirlinga`, `v=lines` | View other than the map (5.16), with its river or set.               |

Rules:

- Write the URL with `history.replaceState` while panning, debounced to 400 ms. Selecting a place, changing a filter or opening a circuit pushes a history entry.
- Defaults are omitted. `/` with no params is all India, no filters, default layers.
- The server reads the params so the first HTML, the share image and the page title match the view ("Shakta temples on summits, Andhra Pradesh").

### 4.3 One header

The same header on every public page, built once. `Navbar.tsx` and the atlas header merge.

- **Desktop, 64 px.** Wordmark left. Omnibox, 380 px wide, then the view switch on atlas pages (5.16). Right: Atlas (left out on atlas pages, where the view switch stands in for it), Circuits, Saved with count, then the language switch `EN | తె`. The current section carries the kumkum underline.
- **Phone.** A 56 px bar with wordmark and language switch on text pages. On atlas pages the bar is the omnibox itself, floating 12 px from the top over the map. Bottom tabs: **Map**, **Near me**, **Circuits**, **Saved**. States and Filters leave the tab bar (see 8.3). On the Map tab, the view switch sits under the omnibox with short labels: Map, River, Stars, Lines.
- Labels are the same everywhere: "Atlas", "Circuits", "Saved". Never "Sacred Circuits" or "Saved Places".

## 5. The map

### 5.1 Basemap

Replace OpenFreeMap Positron with our own style on a self-hosted PMTiles extract.

- **Tiles.** A Protomaps basemap extract covering India and its neighbours to zoom 15, stored in Vercel Blob as a public store and read with HTTP range requests through the existing `pmtiles` protocol. Rebuilt monthly by a script in `scripts/tiles/`.
- **Under 512 MB per file.** Vercel's CDN does not cache a blob over 512 MB, so one multi-GB archive would miss the cache on every request and be charged each time. The build therefore splits the extract: one archive for all of India at zoom 0 to 10, and archives for zoom 11 to 15 cut by region, each kept under 500 MB. A small manifest (`tiles/manifest.json`) maps each region's bounds to its archive, and the client loads the archive for the view. The build fails if any archive passes 500 MB.
- **Cost watch.** Blob data transfer and CDN requests are billed per use on Pro. Phase 4 sets a spend alert in Vercel Spend Management before the new basemap goes live, and the tile build reports total size per release.
- **Style.** A hand-written style JSON in `src/lib/map/style/`, generated from `src/lib/design/tokens.ts` so map and UI share one source. No runtime "sanitising" of a third-party style.
- **Boundary.** The Survey of India boundary layers stay authoritative and draw above the basemap's own boundaries, which are hidden. This is a legal requirement for maps of India, not a style choice.
- **Glyphs.** Self-hosted font PBFs for Hind Guntur and Tiro Telugu, plus Noto Sans for Devanagari, Tamil, Kannada, Malayalam, Bengali, Gujarati, Gurmukhi and Odia so place labels render in their own scripts.
- **Labels.** Place labels use the reader's language first and the local script second where the data has it: "Srisailam / శ్రీశైలం". At zoom 9 and above, towns with temples get a heavier label than towns without.

#### Palette on the map

| Feature                    | Token                                       | Notes                                                                                                                       |
| -------------------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Land                       | `--bk-paper-sunk`                           |                                                                                                                             |
| India (inside SoI polygon) | `--bk-paper`                                | Lifts India one step off its neighbours.                                                                                    |
| Sea, lakes                 | `--bk-sea`                                  |                                                                                                                             |
| Rivers                     | `--bk-river`                                | Width by river class.                                                                                                       |
| Sacred rivers              | `--bk-river`, 1.5× width, italic Tiro label | Ganga, Yamuna, Sarasvati course, Narmada, Godavari, Krishna, Kaveri, Tungabhadra, Sindhu. Editorial list in data, not code. |
| Water labels               | `--bk-water-label`                          | Tiro italic.                                                                                                                |
| Roads                      | `--bk-hairline` to `--bk-rule-strong`       | Only national and state highways below zoom 10.                                                                             |
| Hillshade                  | Ink at 6 to 10 % opacity                    | Warm, never grey-blue.                                                                                                      |
| Contours                   | `--bk-hairline`, zoom 12+                   | 50 m interval, labelled every 250 m in caption size.                                                                        |
| State boundaries           | `--bk-ink-muted`, 0.75 px                   |                                                                                                                             |
| District boundaries        | `--bk-hairline`, 0.5 px, dashed 2 2         | Zoom 7+.                                                                                                                    |
| Selection, current circuit | `--bk-kumkum`                               | The one mark.                                                                                                               |

No other colour appears on the map. Satellite imagery is out of scope (section 15).

### 5.2 Terrain

Pilgrimage in India is about hills, rivers and coasts. Tirumala, Srisailam, Kedarnath, Amarnath and Sabarimala make no sense on a flat map.

- Hillshade on by default from zoom 5. Elevation from Mapterhorn: terrain-RGB tiles in terrarium encoding, shipped as PMTiles, which MapLibre reads as a `raster-dem` source. Over India its baseline is Copernicus GLO-30 (30 m). Our copy goes to Vercel Blob beside the basemap, split under 512 MB the same way.
- Attribution in the map's credit line: "© Mapterhorn" linked to its attribution page, plus the Copernicus GLO-30 credit Mapterhorn lists for that source. Phase 4 checks how far Mapterhorn's tiles go past zoom 12 over India and caps terrain zoom there.
- **Tilt.** A map tool tilts to 50° and turns on 3D terrain at 1.3× exaggeration. Off by default. On a temple with `spatial_environment = mountain_summit` or `altitude_meters > 1000`, the temple page's locator offers "See the climb", which opens the atlas tilted at that temple.
- `prefers-reduced-motion` disables the animated tilt; the tilted view still opens.

### 5.3 Zoom bands

The map changes character with zoom. Each band has one job.

| Band         | Zoom     | Job                        | What draws                                                                                                                                                                                                                                |
| ------------ | -------- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Subcontinent | 3 to 5   | Where are the temples?     | SoI outline, states, sacred rivers. Counts per state as Tiro numerals at the state's label point. No pins.                                                                                                                                |
| Region       | 5 to 8   | Which districts hold them? | Clusters with counts. Flagship temples as icon pins with names. Districts outlined from 7.                                                                                                                                                |
| District     | 8 to 11  | Which temple?              | Clusters break apart. Every flagship as an icon pin, standard temples as 8 px ink dots. Names for flagships.                                                                                                                              |
| Town         | 11 to 15 | Find it on the ground      | All temples as icon pins with names. Complex roots show their sub-shrine count. Roads and towns read clearly.                                                                                                                             |
| Site         | 15 to 18 | Walk the compound          | The compound's footprint as a hairline polygon where OSM has one, so a temple reads as a place, not a point. Sub-shrines and compound features (tanks, gopurams, mandapas) as small labelled glyphs inside it. Contours for hill temples. |

The subcontinent band answers "how many, where" with numbers, not a choropleth. An optional **Density** layer (off by default) draws temples per 1,000 km² per district as five steps of ink opacity on paper, 4 % to 28 %, with a legend.

### 5.4 Marks

Pins are drawn, not coloured.

| Mark                       | Size                   | Drawing                                                                                               |
| -------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- |
| Flagship temple            | 28 px disc             | Paper-raised fill, 1.5 px ink ring, architecture glyph (section 6) in ink. Name in Tiro to the right. |
| Standard temple, zoom < 11 | 8 px                   | Ink dot, 1 px paper halo.                                                                             |
| Standard temple, zoom ≥ 11 | 22 px disc             | As flagship, 1 px ring, name in Hind.                                                                 |
| Approximate location       | as above               | Ring dashed 2 2. Tooltip: "Location approximate". Driven by `point_accuracy`.                         |
| Community pin              | as above               | Hollow ring, no glyph. Name only.                                                                     |
| Selected                   | +4 px                  | Kumkum ring 2 px and kumkum name. Exactly one on the map.                                             |
| Hovered or list-focused    | +2 px                  | Ink ring 2 px.                                                                                        |
| Cluster                    | 3 sizes: 30, 38, 46 px | Ink disc, paper numerals in Hind 600. Size steps at 10, 100. Never a continuous scale.                |
| Sub-shrine                 | 14 px                  | Small glyph, no disc. Zoom 15+.                                                                       |
| You                        | 14 px                  | Ink dot in a paper ring, accuracy circle at 8 % ink. Heading cone when available.                     |

Collision: flagship names win over standard names; a name that collides drops, its pin stays. Clusters are computed on the server per zoom (see 5.11), so counts match the list exactly.

### 5.5 Map and list are one view

The list beside the map is the map in words.

- **Desktop.** List panel on the left, 400 px, scrolls on its own. The map fills the rest.
- **Phone.** A bottom sheet with three heights: peek (one row and the handle, 112 px), half (55 %), full. It opens at peek, so the map owns the screen.
- **Contents.** Temples in the current view, flagships first, then by distance from the map centre. Above the rows, one line: "412 temples in view · 38 undated" (with era on) or "412 temples in view".
- **Sync.** Hovering or focusing a row rings its pin. Hovering a pin brings its row into view without scrolling the user's place away (only if the row is off-screen and the list is idle). Clicking either selects the place.
- **No "search this area" button.** The list follows the map as it moves, debounced to 250 ms after the map stops.
- **Above the rows,** when the view is a state or district, a masthead: name in Tiro and Telugu, counts by tradition as text, a link to circuits in the area.

### 5.6 Selecting a place

- **Desktop.** Hover a pin: a 280 px preview card with name, Telugu, glyph and one fact line, after 200 ms. Click: the place card (6.1) anchors to the pin, the map eases so the pin and card are both in view, the row expands in the list.
- **Phone.** Tap a pin: the sheet rises to show the place card at peek height. Tap the card: the temple page.
- `Esc`, a click on empty map or the card's close clears the selection. The URL keeps `p` until then.
- Selecting from search or a shared link flies to zoom 14 (or the place's own band) over at most 1.2 s. Long jumps zoom out first, then in. With reduced motion, the map jumps.

### 5.7 Time: the era scrubber (parked)

**Parked, December 16, 2026.** Not in any phase. Kept here in case the atlas needs it later. Until then, the place card and temple page still show each temple's earliest dated record, and the `temple_earliest_evidence` view still ships in phase 3. Every other mention of the era layer, the `y` parameter and the `eras` table in this spec waits on this section.

The record of India's temples stretches over two thousand years. Readers should be able to see it build up.

**What it shows.** Each temple's _earliest dated evidence_: the earliest `period_start` among its published claims with a dated period, preferring inscriptions, then scholarship. Temples with no dated claim fall back to `era_category` only for the coarse eras and are otherwise counted as undated.

**The words matter.** The scrubber never says "built in". It says "earliest dated evidence" and the place card says, for example, "Earliest dated record: 1313 CE, inscription". A shrine may be far older than its first inscription; the design must not imply otherwise.

**Control.** A horizontal scale docked to the bottom of the map on desktop, inside the Filters sheet on phone (with a compact readout over the map while active).

- Axis from 300 BCE to 2000 CE, non-linear: centuries before 600 CE take less width because evidence is thin.
- Above the axis, a histogram of earliest dated evidence by 25-year bins, in ink at 20 % (the density of the record, like a seismograph). The current filter's histogram draws over it in ink.
- Below the axis, region-aware era bands: on Andhra Pradesh, Satavahana, Ikshvaku, Vishnukundina, Eastern Chalukya, Kakatiya, Vijayanagara, Qutb Shahi, Nayaka; on Tamil Nadu, Pallava, Chola, Pandya, Vijayanagara, Nayaka; on all India, broad names. Bands come from data (`eras` table, section 14), not from code.
- One handle for "up to a year", two handles for a span. Arrow keys move a decade, Shift+arrow a century.
- **Play** steps a century every 1.2 s, never on load, and stops at the present or on any input.

**On the map.** Temples whose earliest evidence falls inside the span draw normally; those first recorded later fade to 12 % opacity; undated temples hide and are counted in the list line. The selected era band names itself in the map's corner in Tiro: "Kakatiya, 1163 to 1323".

**URL.** `y=1100` or `y=1163-1323`. Era essays (`/eras/[slug]`) link to their span.

### 5.8 Circuits on the map

- A circuit draws as an ink line 2 px with numbered stop discs (Tiro numerals in paper on ink). The current circuit's line is kumkum; all others are off unless the Circuits layer is on, where they draw at 40 % ink.
- Road geometry is precomputed and stored per leg when a circuit is published. A leg without road geometry draws dashed and the card says "Straight line, not the road".
- Distance and days only when computed from that geometry. Never estimated by the client.
- Opening a circuit fits all stops with padding for the panel and sheet, then lists stops in order in the list panel with leg distances between them.
- Hill circuits (Tirumala footpath, Srisailam ghat road, Sabarimala trek) show an elevation profile under the stop list, drawn from the stored geometry and the terrain source: a single ink line on paper, stops marked on it. Hovering the profile moves a marker along the route.

#### Historical journeys

Practical circuits answer "how do I go". Historical journeys answer "who walked this, and in what order". They are a separate layer and a separate list, never mixed with circuits.

- Examples: the Tevaram saints' journeys as told in the Periya Puranam, the Alvars and the 108 Divya Desams, Adi Shankara's travels, Chaitanya's route to Puri. Each is editorial content with its source text named.
- A journey draws only when the reader asks for it. It animates once, stop by stop, in about 15 seconds, with the saint's name and the stop's name in the map corner, then rests as a static line. A Replay control, never autoplay. Reduced motion draws it whole.
- The stop list says where the order comes from ("Order as in the Periya Puranam") and marks stops whose identification is disputed.

### 5.9 Near me

- The Near me tab (phone) or locate tool (desktop) asks for location only after a tap.
- With a fix: the map centres on the reader at zoom 11, draws hairline rings at 5, 25 and 100 km with caption labels, and the list sorts by distance with distances on each row ("4.2 km").
- "Open now" appears as a filter only for temples whose schedule is verified and current. Otherwise the row says "Hours not verified", as in the gazetteer spec.
- Denied or unavailable location: one line in the sheet, "Location is off. Search for a town instead.", with focus moved to the omnibox.

### 5.10 Layers and tools

Map tools sit in one vertical stack, top right on desktop, right edge above the sheet on phone: zoom in, zoom out, locate, layers, tilt, share view. Fullscreen on desktop only. Each is a 40 px square on paper-raised with a hairline border. No screenshot, video export or "how to read" button on the map; how to read the map lives in a key (below).

Layers panel, opened from the layers tool:

| Layer          | Default   |                                 |
| -------------- | --------- | ------------------------------- |
| Terrain        | On        | Hillshade; contours at 12+.     |
| Sacred rivers  | On        | Emphasised courses and labels.  |
| District lines | On from 7 |                                 |
| Circuits       | Off       | All published circuits at 40 %. |
| Density        | Off       | Section 5.3.                    |
| Era            | Off       | Parked with 5.7.                |

A **Key** link at the bottom of the panel opens a small legend: pin types, approximate locations, community pins, clusters, the era fade.

### 5.11 Data delivery

- Temples ship only as vector tiles. No GeoJSON of all temples on first load.
- The tile endpoint pre-clusters per zoom on the server (PostGIS `ST_SnapToGrid` or a supercluster index rebuilt on publish), and encodes per feature: id, slug, names, prominence, architecture, tradition, setting, earliest dated year, point accuracy, evidence tier. Filters and the era fade run on the client as style expressions on these properties, so filtering never refetches.
- Tiles are cached at the CDN for a day and purged on publish.
- The list reads the same tiles' features through `queryRenderedFeatures` plus a small `/api/v1/places?ids=` call for row details, so map and list can never disagree.

### 5.12 Without WebGL

Some older phones, locked-down browsers and every crawler see this. It must be a good map, not an apology.

- Detect WebGL before loading MapLibre. Without it, render a server-made SVG of the current view: SoI outline, states, sacred rivers, clusters with counts and flagship glyphs, built from the same tile data at the URL's zoom band.
- Fit to the container correctly for all-India, a state or a district. Labels only for flagships, placed with a simple greedy collision pass on the server. Clicking a cluster narrows the view by URL.
- The list works fully, sorted as in 5.5.
- The same renderer makes the share images (6.3) and the `og:image` for every map URL.

### 5.13 Performance budgets

| Measure                      | Budget                  | Device and network               |
| ---------------------------- | ----------------------- | -------------------------------- |
| LCP on `/`                   | 1.8 s                   | Moto G Power class, 4G throttled |
| First map frame with temples | 2.0 s                   | same                             |
| JS before the map loads      | 120 KB gzip             |                                  |
| MapLibre and map code        | lazy, after first paint |                                  |
| INP while panning the list   | 150 ms                  |                                  |
| Tiles for the first view     | 400 KB                  | all India at zoom 4              |
| CLS                          | 0.05                    |                                  |

The first paint is the server SVG (5.12) at the URL's view, so the reader sees India, counts and the list before MapLibre arrives. MapLibre then replaces it in place without a layout shift.

### 5.14 Offline (phase 7)

A circuit page offers "Keep for offline": a service worker stores the basemap and temple tiles for the circuit's bounding box to zoom 15, plus the stop pages. Size is shown before saving. No account needed.

### 5.15 Accessibility on the map

- The map canvas has `role="application"` with a short description and keyboard help. The list is the accessible equivalent: every action on the map is also an action on a row.
- Keyboard: arrows pan, `+` and `-` zoom, `Tab` moves through visible places in list order, `Enter` selects, `Esc` clears, `L` opens layers, `/` focuses search.
- The selected place and changes to the count are announced through one polite live region: "Srisailam selected. 412 temples in view."
- Pins meet 3:1 against map land; text 4.5:1. Hit areas are at least 44 px on touch, even for 8 px dots.

### 5.16 Three more views

Decided December 16, 2026: the Gazetteer look, with three views beside the map. A segmented switch in the header (desktop) or under the omnibox (phone) moves between Map, River line, Star chart and Yatra lines. Each view keeps the list and the place card; selecting a temple in any view selects it on the map.

Every view fills from data. Nothing is drawn by hand for one temple.

- **River line.** A sacred river drawn as one straight line from source to sea, its temples as stations in order along it, tributaries as short branches. A temple is a station when it lies within a set distance of the river's centre line (start at 2 km; editors can add or drop one). Order is the distance along the river. Station labels alternate above and below. The panel shows the selected station ("Station 3 of 6") and its neighbours up and down stream. Picker: Krishna, Godavari, Kaveri, Tungabhadra, Ganga and every river in the sacred rivers list (14).
- **Star chart.** A sacred set drawn as a constellation: each member a star at its real longitude and latitude on a plain grid, with no country outline. Lines join members in the set's stated order. The selected star is kumkum with a ring. Sets come from a `sacred_sets` table (14): Twelve Jyotirlingas first, then Char Dham, Pancha Bhuta Sthalas, Shakti Peethas, 108 Divya Desams. A set with no stated order draws stars without lines. Labels show at desktop for all stars; on a phone only for the selected star and the set's ends, the rest on tap.
- **Yatra lines.** Sacred sets and published circuits drawn as a metro map: one line per set or circuit, 45° and 90° angles only, stations as rings, a temple on two or more lines as a larger interchange ring. Layout is computed (an octilinear schematic from real coordinates), not drawn by hand, and the view says "A diagram, not to scale". Each line keeps its circuit's colour from a fixed list of four earth tones; past four lines, the rest draw in ink and show their names on the line.

All three are SVG from the server, so they need no WebGL and work in the fallback (5.12). Keyboard: arrows move along a river or line, `Tab` moves through stars in set order.

## 6. Icons

A custom set drawn for this atlas, called **Shikhara**. Temples in India are recognised by their towers; the icons should be too. They replace Lucide in public UI so the whole interface reads as one hand.

**For now (decided December 16, 2026):** every temple pin uses one generic temple icon, the `kalasha`, and the interface keeps Lucide. Claude draws the Shikhara set later, as SVG to the rules below, in phase 7. Nothing in phases 2 to 6 waits on it.

### 6.1 Construction

- 24 px grid, 2 px padding, drawn as strokes at 1.5 px, butt caps, mitre joins, no fills except a single solid finial or bindu where the form needs a point of weight.
- Line only, ink only. The selected state swaps ink for kumkum; nothing else changes colour.
- Drawn as an engraver would: straight vertical axes, stepped tiers, no perspective, no shading, no gradients. Each temple glyph stands on a 1.5 px ground line so a row of them reads as a skyline.
- A 16 px variant redrawn (not scaled) for text and chips, at 1.25 px.
- Map pins use the same drawings exported into the MapLibre sprite at 1× and 2× by a build script (`spreet` or equal) in `scripts/icons/`. One SVG source per glyph in `src/icons/`, one React component `<Glyph name="…" size={16|24} />`.

### 6.2 Families

**Architecture** (inside pins, on cards, on temple pages)

| Glyph             | Form                                                | Typical                                     |
| ----------------- | --------------------------------------------------- | ------------------------------------------- |
| `dravida-vimana`  | Pyramidal tiered tower, octagonal or square crown   | Tanjore, Srisailam main shrine              |
| `dravida-gopuram` | Tall rectangular gateway, barrel-vault top, kalasas | Complexes where the gopuram is the landmark |
| `nagara-rekha`    | Curvilinear tower with amalaka and kalasha          | Khajuraho, Somnath                          |
| `nagara-phamsana` | Stacked sloping slabs                               | Smaller north Indian shrines                |
| `vesara`          | Stellate plan in elevation, stepped and curved      | Hoysala, Later Chalukya                     |
| `kalinga-deula`   | Rekha deula with jagamohana beside it               | Puri, Konark                                |
| `kerala`          | Sloping tiled roof with kalasam                     | Guruvayur, Sabarimala                       |
| `himalayan`       | Tiered timber roof                                  | Kedarnath style, Himachal                   |
| `bengal-chala`    | Curved hut roof, ratna towers                       | Bishnupur                                   |
| `rock-cut`        | Pillared façade cut into a cliff line               | Ellora, Undavalli                           |
| `cave`            | Arched mouth in rock                                | Amarnath, Bhimbetka shrines                 |
| `open-shrine`     | Platform under a tree                               | Grove and village shrines                   |
| `kalasha`         | A kalasha alone                                     | Unknown or unrecorded style                 |

**Setting** (filters, place card fact line, temple page)

`summit`, `hill`, `cave`, `river-island`, `ghat` (river bank), `confluence`, `coast`, `forest`, `plains`, `lake`.

**Tradition marks** (text only, 16 px, never on the map)

`shaiva` three horizontal lines; `vaishnava` the upright U with a centre line; `shakta` a triangle with a bindu; `ganapatya`, `kaumara` (vel), `saura` (rayed disc), `smarta`, `jain`, `bauddha`, `sikh` for sites the atlas records.
These are religious marks. They are drawn plainly, reviewed by people of each tradition before release (section 17), and never used decoratively.

**Compound features** (site band, temple page plan)

`tank`, `gopuram`, `mandapa`, `dhvajastambha`, `ratha`, `inscription` (a stone slab with lines), `well`, `tree`.

**Interface** (replaces Lucide in public UI)

search, near-me, layers, era, tilt, share, save, saved, directions, filter, close, back, list, map, plus, minus, external, download, correction, sources, language.

### 6.3 What the icons must pass

- Each architecture glyph is recognisable at 24 px by three people who know temples, with no label, in a blind test.
- No glyph reuses another culture's iconography (no generic "museum" columns, no domes for temples).
- All sit on the same baseline and cap height. Seen in a row of twelve, no one glyph looks heavier.
- Each glyph has an English and Telugu accessible name.

### 6.4 Data the icons need

`temples.architecture_style` does not exist. Add it as a nullable enum matching the architecture table, set editorially, flagships first. Until set, pins use `kalasha`. Never infer style from region or tradition.

## 7. Cards

One object, four sizes.

### 7.1 Place card (map)

Desktop popover 340 px, anchored to the pin. Phone: the sheet's peek content. Values below are illustrative.

```
┌──────────────────────────────────────────┐
│ [glyph 24]  Srisailam Bhramaramba        │  Tiro 22
│             Mallikarjuna Swamy Temple    │
│             శ్రీశైలం భ్రమరాంబ మల్లికార్జున      │  Tiro 18
│ ──────────────────────────────────────── │
│ [mark] Shaiva · [glyph] Hill · Nandyal    │  Hind 13, glyphs 16
│ Earliest dated record: 1313 CE           │  Hind 13
│ [Hours not verified]                     │  turmeric badge, if so
│ ──────────────────────────────────────── │
│ [Directions] [Save] [Share]     Open →   │
└──────────────────────────────────────────┘
```

- Directions is ink fill with paper text, per the gazetteer spec. Save and Share are outline. "Open" is a kumkum text link, and it is the card's one mark when nothing on the map is selected in kumkum; otherwise it is ink with an underline.
- No photos in the card until the atlas has licensed photographs (section 15).

### 7.2 Gazetteer row (lists)

The gazetteer spec's row plus: the 24 px architecture glyph in a left gutter, distance on the right when Near me is on, the earliest dated year in caption size under the locality when the era layer is on. The row is the same component in the atlas list, search, district pages, circuits and saved.

### 7.3 Kshetra card (share and collect)

A designed card for every published temple, made on the server, shared as an image and collected in Saved.

- **Sizes.** 1080 × 1350 (portrait, for messaging and social) and 1200 × 630 (`og:image`).
- **Made with** `next/og` (`ImageResponse`) using the self-hosted Tiro Telugu and Hind Guntur, at `/[state]/temples/[slug]/card.png` and `/opengraph-image`. Cached until the temple is republished.
- **Layout (portrait).**
  - Top band: catalogue line in caption caps, letter-spaced: `BHARAT KSHETRA · ANDHRA PRADESH · NO. 0412`. The number is a stable per-state serial.
  - Centre: the architecture glyph drawn large (360 px, 4 px stroke) on paper, with the ground line running edge to edge.
  - Name in Tiro 64 over two lines, Telugu (or the state's script) under it at 44.
  - A locator: the district outline in hairline with the temple as a kumkum point, and the state outline at small scale beside it.
  - A four-cell fact grid, ruled in hairline: Tradition, Setting, Earliest dated record, Altitude. A cell with no data says "Not recorded", never left blank.
  - Foot: status line if visit facts are unverified ("Visit facts not yet verified"), and the temple's short link. For now the address is `bharat-kshetra.vercel.app` (decided December 16, 2026). The card reads it from `NEXT_PUBLIC_SITE_URL`, so a later domain change regenerates every card with the new address; images already shared keep the old one.
- **Flagship seal.** Flagship temples carry a small round kumkum seal with the state's name in Tiro around it. It is the card's only mark colour.
- **Share.** The Share action offers "Share card" (the image with the link) and "Copy link". On phones it uses the Web Share API with the image file.

### 7.4 Circuit card and district card

- **Circuit card:** route sketch (stops as numbered discs on a simplified line, no basemap), circuit name, stop count, days and distance when computed, region.
- **District card:** district outline, temple count, counts by tradition as text, three flagship glyphs in a row on their ground line.

Same sizes and renderer as 7.3.

### 7.5 Site plaque (phase 7)

A printable A5 version of the Kshetra card with a QR code to the temple page, for temple committees and local volunteers who want to put the atlas at the gate. Generated on demand from the temple page's Share menu. The QR encodes the canonical temple URL only.

### 7.6 Your yatra

`/saved` becomes **Your yatra**.

- Saved places as a grid of Kshetra cards (phone: two columns of small cards; desktop: four), and as a list.
- **Visited.** On any saved place, the reader can mark "I've visited" with an optional date. Visited cards show a small ink stamp with the date. This is the reader's own record, kept on the device (and in their account once accounts exist). It is never public and never shared without the reader sending it.
- A plain count line: "Saved 14 · Visited 6 · 3 states". No streaks, points, badges or leaderboards. Pilgrimage is not a game.
- Export as a PDF itinerary or a list of links (phase 7).

## 8. Screens

### 8.1 Atlas, desktop

- Header (4.3). Below it, full height: list panel left 400 px, map right.
- Filter tokens row (8.3) sits at the top of the list panel, not over the map.
- Era scrubber docked to the map's bottom edge when the era layer is on, 88 px tall, paper-raised with a hairline top border.
- The welcome state on first visit is one line in the list panel above the rows: "Pan the map or search. Everything on the map is in this list." It goes after the first interaction and never comes back. No coach marks over the map.

### 8.2 Atlas, phone

- Omnibox floats at the top of the map. Under it, only when filters are active, one line of removable tokens.
- Map tools on the right edge, above the sheet's peek.
- Sheet at peek by default. Drag or tap the handle to half or full. Full hides the map tools.
- Bottom tabs: Map, Near me, Circuits, Saved. The current tab's icon and label in kumkum; the rest ink-muted.

### 8.3 Filters

Replace the chip row with one **Filters** control: a button in the omnibox's right edge with a count of active filters.

- Opens a sheet (phone) or a popover panel under the list header (desktop) with four groups: **State** (a searchable list, not 36 chips), **Tradition**, **Setting**, **Architecture**, and the **Era** scrubber.
- Every option shows its glyph and its count in the current view, updated live. Options with zero are shown disabled, not hidden, so the reader learns what exists.
- Apply is immediate on desktop; on phone a primary button "Show 412 temples" closes the sheet.
- Active filters appear as removable tokens (ink outline, 13 px, with a close glyph) in the list header or under the omnibox. "Clear all" at the end.
- Traditions and settings never share a row again. Telugu sits beside English at equal weight in the sheet, not as a gloss in parentheses.

### 8.4 State and district pages

The atlas framed on the area, with a masthead at the top of the list:

- Name in Tiro display, local script beneath.
- One sentence of counts: "1,204 temples, 86 flagships, in 26 districts."
- Counts by tradition as a ruled text table, not a chart.
- Circuits in the area as gazetteer rows.
- "Earliest dated records here" link that opens the era layer on the area's span.

District pages list only real districts (section 14). Zero-temple districts show the masthead and "No temples recorded yet. Know one? Suggest it."

### 8.5 Temple page

Order on a phone, top to bottom:

1. **Masthead.** Breadcrumb, architecture glyph 24, name in Tiro, local script name, locality, status badges. As today, minus the coordinates line (it moves to Visit).
2. **Action bar.** Directions (ink fill), Save, Share card, Correct this. Sticky under the header after the masthead scrolls away.
3. **Locator.** A real map, 16:9, at the temple's town band, the temple selected, neighbours as dots, terrain on. Tap to open the atlas at this view. "See the climb" for summit temples (5.2). Replaces the all-India inset.
4. **At a glance.** A two-column fact list: Deity (the presiding deity's name, from data, not the tradition), Tradition, Architecture, Setting and altitude, District, Earliest dated record. Missing facts say "Not recorded".
5. **Visit.** One block. When nothing is verified, one turmeric line, "Hours, dress code and access are not verified yet. Confirm locally before you go.", instead of six repeated rows. Verified facts list with "Checked on" dates. Coordinates and "Copy" sit here.
6. **Record.** The claims, grouped by class as the product rule requires: Inscriptions, Scholarship, Ritual tradition, Oral tradition. Each class is a hairline-ruled section. Dated claims plot on a small horizontal timeline at the top of the section (ink ticks, kumkum for the one in view).
7. **Sources.** Grade A to D as text badges, with links.
8. **Circuits** that include this temple, as gazetteer rows with stop number.
9. **In the atlas.** Up to three rows, each only when the data has it: its river line and station number, the sacred sets it belongs to (star chart), and the yatra lines through it, marked as an interchange when there are two or more. Each row opens that view with the temple selected.
10. **Nearby.** Six temples nearest by distance, as rows.
11. **Correct this.** A plain block with what can be corrected and the link.

Desktop: masthead full width; then two columns, the left 640 px with sections 4 to 11, the right 360 px with the locator and the action bar sticky together.

Footer copy only states what is true for this page's data. "Drawn from a Level A epigraphy corpus" appears only on temples whose claims come from one.

### 8.6 Circuits

- **Index.** Circuit cards (7.4) in a list with region filter. Real slugs only.
- **Circuit page.** Masthead with circuit name, stop count, days and distance if computed. A stepper of stops (gazetteer spec 5.7) beside the map on desktop, under it on phone. The map shows the route in kumkum. "Open in Maps" builds a multi-stop directions link from stop coordinates. "Keep for offline" (5.14) in phase 7.

### 8.7 Search

- **Omnibox.** Results appear under the field as you type, grouped: Temples, Towns and districts, Deities, Circuits, States. Five per group, keyboard navigable.
- **Matching.** English, Telugu and other scripts, and common transliterations ("srishailam", "srisailam", "శ్రీశైలం"). A transliteration table per script, maintained in data.
- **Destinations.** A temple result opens its temple page. On the atlas, holding Alt or using the "Show on map" action flies the map there instead. A town or district result frames the atlas there.
- **Results page.** `/search?q=` shows a count line and gazetteer rows in groups. No "Found 0" flash: the server renders results.
- **Duplicates** never reach the reader: one temple, one result (section 14).
- **Era filter and search.** Search always looks across every era. When the era layer hides a result, the result still shows, marked "Outside the selected era", and opening it widens the span to include it.
- Copy: the page title is "Search", not "Universal Sacred Search". Temples use the architecture glyph, never a building or bank icon.

### 8.8 Eras (parked)

Parked with the era scrubber (5.7), December 16, 2026.

A Chronicle in the Bharatrajya sense, written as a gazetteer would.

- `/eras` lists eras by region as rows: name, span, temple count with dated records, one line.
- `/eras/[slug]` is a short illustrated essay (600 to 1,200 words) in four to six sections. Each section is anchored to a map state: as the reader scrolls, the map beside the text (desktop) or above it (phone, 40 % height) moves to that section's view and era span. Each map state is a URL, so a section can be shared.
- Essays are editorial content, reviewed, with sources. They are the one place narrative leads.

### 8.9 Text pages

About, Methodology, Sources, Corrections, Privacy, Terms: Tiro titles, Hind 16 px body, 680 px measure, hairline section rules, footer credit for OpenStreetMap, Protomaps and the terrain source. Corrections and methodology lose their Tailwind palette classes and hex literals.

### 8.10 Empty, error and loading

- Loading: skeleton rows in paper-sunk. The map's first frame is the server SVG, not a spinner. Never "Loading map engine…" as visible text.
- No results: say what was searched and offer to widen ("No Shakta temples on summits in Nandyal. Show all of Andhra Pradesh?").
- Errors: one sentence and a retry. No `alert()`.

### 8.11 Admin

Same tokens, denser type scale (13 px body), tables with hairline rules. The map in admin uses the same style with an extra layer for unpublished records in ink-muted. Phase 7.

## 9. Components to build

| Component                                                   | Replaces                       | Notes                                                                 |
| ----------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------------- |
| `SiteHeader`                                                | `Navbar.tsx`, `app-header.tsx` | 4.3                                                                   |
| `Omnibox`                                                   | search field, search page form | 8.7                                                                   |
| `FiltersControl`, `FiltersSheet`, `FilterToken`             | chip rows, `filters-sheet.tsx` | 8.3                                                                   |
| `AtlasMap`                                                  | `atlas-map.tsx` (2,165 lines)  | Split into style, sources, layers, interaction and URL-state modules. |
| `MapTools`, `LayersPanel`, `MapKey`                         | `map-dock.tsx`                 | 5.10                                                                  |
| `EraScrubber`                                               | none                           | 5.7                                                                   |
| `PlaceList`, `GazetteerRow`                                 | explore sheet list             | 5.5, 7.2                                                              |
| `PlaceCard`                                                 | `temple-drawer.tsx`            | 7.1                                                                   |
| `StaticMap` (server SVG)                                    | `india-survey-map.tsx`         | 5.12; also used by cards                                              |
| `KshetraCard`, `CircuitCard`, `DistrictCard` (OG renderers) | none                           | 7.3, 7.4                                                              |
| `Glyph`                                                     | Lucide in public UI            | 6                                                                     |
| `Sheet`                                                     | explore, saved, filters sheets | One sheet component with peek, half, full.                            |
| `ClaimTimeline`                                             | none                           | 8.5                                                                   |

## 10. Motion

The gazetteer spec's rule stands: 160 ms ease-out for UI, nothing decorative. Map motion adds:

- `flyTo` at most 1.2 s, with `curve` 1.4. Short moves (under one screen) ease in 300 ms.
- Sheet snaps in 220 ms with a standard ease-out. No spring overshoot.
- Pins fade in over 150 ms when tiles arrive; never drop or bounce.
- The era fade runs at 200 ms per step during Play.
- `prefers-reduced-motion`: all map moves jump, the sheet snaps without animation, Play steps without fades.

## 11. Copy

Adds to the gazetteer spec's copy rules.

- Counts agree with their noun: "1 temple", "412 temples".
- "Earliest dated record", never "built in" or "founded" unless a claim says so, quoted and sourced.
- Deity means a deity's name. Tradition means a tradition. They are separate fields and separate labels.
- No headings that sell: "Search", not "Universal Sacred Search"; "Saved", not "Saved Places".
- Settings in plain words: "Summit", "River island", "Cave". Not "Hill Setting".
- Unverified facts are said once per page, in one place.

## 12. Language

- The switch `EN | తె` is in the header on every page and persists in a cookie and the URL (`?lang=te` on share links).
- In Telugu mode, interface strings, place names and map labels are Telugu first. Temple names keep both scripts.
- Outside Andhra Pradesh and Telangana, the second name shows in the state's own script from `linguistic_contexts` (Tamil in Tamil Nadu, Kannada in Karnataka). The language switch stays EN and Telugu until other interface translations exist; adding one is a strings file and a font, not a redesign.

## 13. Accessibility

The gazetteer spec's section 8 stands. Adds:

- Every map action has a list or keyboard equivalent (5.15).
- Glyphs are never the only carrier of meaning: rows and cards always print the tradition, setting and architecture as text.
- The era scrubber is a pair of `role="slider"` thumbs with `aria-valuetext` like "1163 CE, Kakatiya".
- Share cards carry alt text built from the same facts: "Card for Srisailam Bhramaramba Mallikarjuna Swamy Temple, a Shaiva temple on a summit in Nandyal, Andhra Pradesh."
- Touch targets 44 px, including pins and cluster discs.

## 14. Data this design depends on

The design is only as honest as the data under it. These come before or alongside the UI phases.

| Need                  | Problem today                  | Fix                                                                                                                                                                   | UI until fixed                                                  |
| --------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Real districts        | 1,269 rows, many not districts | Add `kind` to the district source (district, mandal, ward, panchayat, state), keep only `district` in public, merge duplicates, map temples to the 2024 district list | Hide entries with zero temples or non-district names from lists |
| One record per temple | Srisailam appears three times  | Dedupe by name, coordinates within 300 m and parent complex; keep one public record, the rest as `sub_shrine` or merged                                               | Search groups by coordinates within 300 m                       |
| Deity field           | Tradition shown as deity       | Add `presiding_deity` (name, English and local script)                                                                                                                | Hide the Deity row when empty                                   |
| Architecture style    | No field                       | `architecture_style` enum (6.4)                                                                                                                                       | `kalasha` glyph                                                 |
| Earliest dated record | Exists only through claims     | A view `temple_earliest_evidence` (temple, year, claim class, claim id) refreshed on publish                                                                          | Era layer counts undated temples                                |
| Eras by region        | None                           | An `eras` table: name in English and local script, region, start, end, sources                                                                                        | All-India broad bands only                                      |
| Circuit geometry      | Straight lines                 | Store road geometry per leg on publish                                                                                                                                | Dashed legs, "Straight line, not the road"                      |
| Sacred rivers         | None                           | A list of river names and OSM relation ids, editorial                                                                                                                 | Rivers draw at normal weight                                    |
| Sacred sets           | None                           | A `sacred_sets` table: name in English and local script, members (temple ids), stated order if any, source                                                            | Star chart and yatra lines hidden for that set                  |
| River stations        | None                           | Per sacred river, the temples within the station distance and their distance along the river, refreshed on publish                                                    | River line hidden                                               |
| Historical journeys   | None                           | A `journeys` table: name, source text, ordered stops with temple ids, disputed flags                                                                                  | Layer hidden                                                    |
| Compound footprints   | None                           | Match each complex root to an OSM polygon on publish, editor confirms                                                                                                 | Point only                                                      |
| Stable card numbers   | None                           | Per-state serial assigned on first publish, never reused                                                                                                              | Card shows no number                                            |

## 15. Not doing

- **Rainbow or categorical colour on the map.** Shape carries meaning; colour carries one mark.
- **Emoji anywhere.**
- **Auto-play** of the era scrubber or any animation on load.
- **Streaks, points, quizzes or leaderboards.** Bharatrajya's Daily Quiz suits a history site; it does not suit a pilgrim's atlas.
- **Satellite imagery** unless a licence is bought and budgeted.
- **Photos on cards** until the atlas holds licensed photographs with credits.
- **3D buildings.** Terrain only.
- **A chatbot on the map.**

## 16. What other sites taught us

Studied December 15, 2026. Each line says what we take and where it lands in this spec.

| Site                                                                       | What works there                                                                                                                                                                                                        | What we take                                                                                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| bharatrajya.com                                                            | Every map state is a URL. A time scale with the density of events drawn on it. A ranked list beside the map. A Chronicle under the map. A collectible card per kingdom. A prominent correction link and a sources page. | URL state (4.2), era scrubber with a record histogram (5.7), map and list as one view (5.5), Eras essays (8.8), Kshetra cards (7.3), `/sources` (4.1). We leave its orange and green pill buttons, rainbow fills, emoji markers, crowded map toolbar and daily quiz. |
| Hinduism Today's map of the 276 Tevaram temples                            | A saint's button animates that saint's pilgrimage across the map in about 15 seconds, in the order of the Periya Puranam. Bilingual English and Tamil.                                                                  | Historical journeys as their own layer, animated once on request, with the source of the order named (5.8).                                                                                                                                                          |
| imagineRio (Axis Maps)                                                     | A quiet grey interface so the map leads. A muted earth-tone basemap that suits every century. Hover shows a small preview, click opens the full view. Its search only matched the selected year, which hid things.      | Paper and ink UI with one mark colour (already the gazetteer rule), hover preview then place card (5.6), search across every era with an "outside the selected era" note (8.7).                                                                                      |
| UNESCO UK heritage map                                                     | Draws a protected area's outline, not just a point. Custom icons per category.                                                                                                                                          | Compound footprints at the site band (5.3), the Shikhara icon set (6).                                                                                                                                                                                               |
| komoot                                                                     | Curated multi-stage collections. Elevation profiles on routes. Offline regions with the download size shown first. Empty results offer to widen the search. A floating map button on lists.                             | Circuit elevation profiles (5.8), offline circuits with size shown (5.14), the "Show all of Andhra Pradesh?" empty state (8.10), Your yatra as a collection (7.6).                                                                                                   |
| Scroll-driven news maps (Nature, NBC News, Nikkei, via Shorthand's survey) | A map fixed beside text that changes view as the reader scrolls.                                                                                                                                                        | The Eras essays' sticky map with one URL per section (8.8).                                                                                                                                                                                                          |
| Heritage Temples, Pune (Temple Mapping Project)                            | QR codes planned at temple gates linking to each temple's record.                                                                                                                                                       | The printable site plaque (7.5).                                                                                                                                                                                                                                     |
| Other Indian temple directories                                            | Dropdown filters, counts that contradict each other, "0 temples found" on load, heavy ads, unclear sources.                                                                                                             | A warning, not a model: one honest count line (5.5), server-rendered results (8.7), no ads, sources on every page.                                                                                                                                                   |

## 17. Open questions

1. **Basemap hosting.** Decided December 16, 2026: Vercel Blob, with archives split under 512 MB (5.1). Still open: the spend alert amount.
2. **Terrain source.** Decided December 16, 2026: Mapterhorn (5.2). Still to check in phase 4: the maximum useful zoom over India.
3. **Icon drawing.** Decided December 16, 2026: one generic temple icon (`kalasha`) for now; Claude draws the Shikhara set in phase 7.
4. **Tradition marks review.** Deferred with the icon set to phase 7: who reviews the marks for each tradition before release?
5. **Architecture data entry.** Deferred with the icon set to phase 7: who sets `architecture_style` for flagships, and from which sources? The column can still be added in phase 3.
6. **Era bands.** Parked with the era scrubber and Eras pages (5.7, 8.8), December 16, 2026. If they come back: which sources define the regional bands, and how are contested spans shown?
7. **Domain.** Decided December 16, 2026: `bharat-kshetra.vercel.app` for now. The code's default (`bharatkshetra.org` in `layout.tsx`) and the import's `bharatakshetras.org` should be made to agree when a domain is chosen.
8. **Accounts.** "Visited" lives on the device until accounts exist. Are accounts planned?

## 18. Rollout

Each phase is one or a few pull requests, each shippable alone. Phase 1 (tokens) is done.

| Phase              | Scope                                                                                                                                                                                                                               | Done when                                                                                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2. Shell           | `SiteHeader`, one nav, `Omnibox` with grouped results linking to temple pages, `FiltersControl` and sheet, map state in the URL, redirects from old routes                                                                          | One header on every page; every atlas view reloads to itself from its URL; search results open temple pages                                       |
| 3. Data honesty    | Real districts, temple dedupe, `presiding_deity`, `architecture_style` column, `temple_earliest_evidence` view                                                                                                                      | District count matches the official list; "srisailam" returns one temple; the deity row shows a deity                                             |
| 4. Map engine      | Own style from tokens on self-hosted tiles, terrain, sacred rivers, zoom bands, new pins (interim `kalasha` glyph), server clustering, list sync, server SVG first paint and fallback, compound footprints, performance budgets met | The budgets in 5.13 pass in CI on throttled runs; fallback renders India correctly at all three framings                                          |
| 5. Places          | `PlaceCard`, `GazetteerRow` with glyph, temple page restructure, locator map, `KshetraCard` and OG images, Near me                                                                                                                  | Every temple has a card image; the temple page passes the order in 8.5                                                                            |
| 6. Journeys        | Circuit geometry, elevation profiles and circuit pages on the map, historical journeys (first: the Tevaram saints), the three views (5.16): river line, star chart, yatra lines                                                     | A reader can follow a circuit and the Tevaram saints' route on the map, stop by stop; the Twelve Jyotirlingas and the Krishna open in their views |
| 7. Craft and reach | Full Shikhara icon set replacing Lucide, Your yatra with Visited, district and circuit cards, site plaque, offline circuits, text pages, admin on tokens, removal of legacy aliases and hex literals                                | No Lucide imports in public UI; no hex literals outside tokens; admin on the same system                                                          |

The era scrubber (5.7) and Eras pages (8.8) are parked and sit in no phase. Phases 3 and 4 can run in parallel. Phase 5 needs 3. Until phase 7, every pin uses the generic `kalasha` icon. Claude then draws the Shikhara set, and each glyph replaces `kalasha` where data is set.

## 19. How we will know it worked

- Share of sessions that open a temple page from the map (not only from search).
- Directions and Save taps per temple page view.
- Share cards sent per week.
- Corrections submitted per thousand temple views, and the share accepted.
- Core Web Vitals on phones in India at the 75th percentile within the budgets in 5.13.
- A five-person hallway test each phase: find a named temple, find temples near a town, find the oldest dated temple in a district. Each in under a minute without help.

# Dvara Application Specification

**Product:** Dvara  
**Descriptor:** The living temple atlas  
**Initial geography:** Andhra Pradesh, India  
**Document status:** Implementation-ready product and engineering specification  
**Version:** 1.0  
**Date:** 2026-08-31  
**Working-name status:** `Dvara` is provisional until formal trademark, domain, and naming clearance is complete.

---

## 1. Executive Summary

Dvara is a map-first cultural atlas for discovering Hindu temples through geography, recorded history, living traditions, distinctive practices, and practical visit information.

The first release covers Andhra Pradesh. The map is the primary navigation surface. A visitor moves from the state, to a district, to a temple profile without losing geographic context. Every historical or practical claim carries a clear source and verification state. The product avoids both tourism hype and unqualified devotional claims.

Dvara is not a directory with a map attached. It is a structured publishing system with:

- a public interactive atlas;
- district and temple story views;
- multilingual search and discovery;
- source-aware historical content;
- current visit information with freshness controls;
- curated sacred routes;
- an editorial research and publishing workbench;
- a state-independent data model that can expand across India.

The initial public beta will publish a deliberately limited, verified Andhra Pradesh catalog. It must not claim to contain every temple. Coverage expands only as records pass the editorial and evidence gates defined in this specification.

---

## 2. Product Vision

### 2.1 Vision

Make India's temple landscape understandable as living sacred geography, while preserving the difference between history, interpretation, oral tradition, and current practice.

### 2.2 Primary promise

Explore sacred places through geography, history, living ritual, and practical visit information.

### 2.3 Mission

Dvara will:

- make temple discovery spatial and intuitive;
- give smaller regional temples meaningful representation;
- make sources and uncertainty visible;
- help visitors plan respectfully;
- preserve local-language names and context;
- build a reusable, governed cultural dataset rather than an unverified content pile.

### 2.4 Product principles

1. **The map is the main character.** Geography leads discovery.
2. **Evidence types remain separate.** Records, scholarly interpretations, and oral traditions are never merged into one authoritative-sounding narrative.
3. **Living practice is current data.** Timings, festivals, facilities, and access notes require freshness dates.
4. **Cultural seriousness does not require a textbook interface.** The product is tactile, visual, and enjoyable without using religious decoration or gamification.
5. **Coverage is honest.** Counts always mean records currently mapped in Dvara, not the total number of temples in a district.
6. **Local language is first-class.** Telugu names and content have explicit translation states.
7. **Expansion is governed.** A new state is admitted only through the same boundary, source, editorial, and quality contracts.

---

## 3. Product Decisions

These decisions are binding for the Andhra Pradesh release.

| Topic | Decision |
|---|---|
| Product name | Use `Dvara` as a working name. Do not purchase a production domain or publish a formal brand launch until clearance. |
| First state | Andhra Pradesh |
| Public authentication | None in v1 |
| Saved temples | Stored locally on the visitor's device in v1 |
| Languages | English and Telugu |
| Map engine | MapLibre GL JS |
| Base geography | Self-hosted, licensed Andhra Pradesh district boundaries |
| Public map style | Minimal custom vector/GeoJSON style without commercial map branding dependency |
| Search engine | PostgreSQL full-text search plus `pg_trgm` for v1 |
| Application architecture | Modular monolith with a background worker |
| Primary database | PostgreSQL with PostGIS |
| Public content | Server-rendered and indexable |
| Editorial system | First-party Dvara admin workbench |
| Historical evidence | Claim-level sources and evidence classification |
| Temple timings | Structured weekly schedule with exceptions, source, and last-verified date |
| Directions | External handoff to a mapping provider; Dvara does not provide turn-by-turn navigation |
| Reviews and ratings | Excluded |
| Donations and ticketing | Excluded |
| User-submitted public edits | Excluded; visitors may submit correction suggestions for editorial review |
| Coverage statement | Never use `all temples` until a documented coverage methodology supports that claim |

---

## 4. Release Scope

### 4.1 Andhra Pradesh public beta

The beta must include:

- all 26 current Andhra Pradesh district boundary records;
- a versioned district-boundary source and effective date;
- at least 75 published temple profiles;
- at least 2 published temple profiles in every district;
- at least 10 high-depth flagship profiles;
- English records for every published temple;
- official/local Telugu name for every published district and temple where obtainable;
- three curated sacred routes;
- district temple-count choropleth;
- district drill-down and temple markers;
- search, filters, local saved places, shareable URLs, and language switching;
- a public source and correction policy;
- a functioning editorial workbench and audit history.

The `75` record target is a launch threshold, not a completeness claim.

### 4.2 Flagship profiles

Flagship profiles receive deeper editorial treatment:

- 3 or more distinct historical claims;
- at least 2 independent credible sources;
- verified current timings;
- verified coordinates;
- original or properly licensed primary photography;
- accessibility and transport notes;
- reviewed English and Telugu summaries;
- a source review within 90 days before public beta.

### 4.3 Standard profiles

Standard profiles require:

- verified identity and location;
- official/local name;
- district and locality;
- deity or tradition;
- concise overview;
- at least 1 historical or official source;
- timings or an explicit `Timings not yet verified` state;
- source status and last-reviewed date.

### 4.4 Post-beta expansion

After the beta quality gates pass:

- grow Andhra Pradesh coverage district by district;
- improve profile depth before optimizing for raw count;
- add a second state only after the state-onboarding gate passes;
- prioritize adjacent states only when editorial language and research capacity exist.

---

## 5. Non-Goals

The following are excluded from the initial product:

- nationwide launch;
- authoritative census of every temple;
- user accounts or social profiles;
- public ratings, reviews, comments, or follower counts;
- donations, offerings, ticketing, darshan booking, or e-commerce;
- priest or temple-management portals;
- live crowd estimates;
- live queue status;
- turn-by-turn navigation;
- AI-generated historical claims;
- devotional advice or theological adjudication;
- horoscope, astrology, or ritual recommendation engines;
- ads or sponsored ranking;
- automatic scraping-to-publish pipelines;
- offline mobile applications;
- a separate microservice per domain.

---

## 6. Users and Jobs

### 6.1 Curious explorer

**Goal:** Understand temples near a location or across a region.

Needs:

- visual district exploration;
- meaningful discovery beyond famous sites;
- concise cultural context;
- transparent source status.

### 6.2 Visit planner

**Goal:** Decide whether and when to visit.

Needs:

- current opening windows;
- festival or closure exceptions;
- transport and accessibility information;
- etiquette notes;
- saved places and external directions.

### 6.3 Heritage learner

**Goal:** Understand a temple's recorded history and cultural setting.

Needs:

- chronology;
- evidence type distinctions;
- source citations;
- architecture and tradition context;
- related temples or routes.

### 6.4 Telugu-first visitor

**Goal:** Explore names and summaries in Telugu.

Needs:

- correct Telugu place names;
- a stable language switch;
- explicit fallback when a translation is unavailable;
- search that accepts Telugu and transliterated queries.

### 6.5 Researcher or contributor

**Goal:** create or improve a record with defensible evidence.

Needs:

- structured fields;
- claim-level citations;
- source-quality guidance;
- duplicate detection;
- map-coordinate validation;
- a clear review workflow.

### 6.6 Editor and fact-checker

**Goal:** publish accurate, current, culturally careful records.

Needs:

- review queues;
- side-by-side draft and published states;
- source inspection;
- translation status;
- freshness alerts;
- audit history;
- controlled publishing and correction workflows.

---

## 7. Information Architecture

### 7.1 Public routes

| Route | Purpose |
|---|---|
| `/` | Andhra Pradesh atlas |
| `/andhra-pradesh` | Canonical state atlas route |
| `/andhra-pradesh/districts/{district-slug}` | District focus |
| `/andhra-pradesh/temples/{temple-slug}` | Canonical temple profile |
| `/andhra-pradesh/routes/{route-slug}` | Curated sacred route |
| `/search?q={query}` | Accessible full search-results page |
| `/saved` | Locally saved temples |
| `/methodology` | Sources, evidence classes, coverage, and corrections |
| `/about` | Mission and team |
| `/corrections` | Correction policy and submission form |
| `/privacy` | Privacy policy |
| `/terms` | Terms of use |

### 7.2 Admin routes

| Route | Purpose |
|---|---|
| `/admin` | Editorial dashboard |
| `/admin/temples` | Temple records and review queues |
| `/admin/temples/new` | New temple record |
| `/admin/temples/{id}` | Edit and review one temple |
| `/admin/districts` | District records and coverage |
| `/admin/routes` | Curated routes |
| `/admin/sources` | Source registry |
| `/admin/corrections` | Visitor correction suggestions |
| `/admin/media` | Media library and rights metadata |
| `/admin/users` | Roles and access |
| `/admin/audit` | Audit history |
| `/admin/settings` | State, taxonomy, and publishing settings |

### 7.3 Canonical navigation model

The public app has three nested geographic states:

1. state atlas;
2. district focus;
3. temple story.

The UI may show district and temple states as map overlays or drawers, but each state must have a canonical URL and render independently on direct navigation.

Browser back and forward must restore:

- selected district;
- selected temple;
- map camera;
- active temple tab;
- active filters encoded in the URL;
- search query when on the search page.

Locally saved state and transient open sheets do not need URL encoding.

---

## 8. Brand and Experience Direction

### 8.1 Brand position

Dvara is a contemporary cultural institution expressed as an interactive atlas.

It is not:

- a generic tourism portal;
- a devotional poster;
- an antique archive;
- an admin dashboard;
- a weather map;
- a game.

### 8.2 Visual idea

The visual language draws from:

- sandalwood paste;
- black temple stone;
- jasmine;
- kumkum;
- aged brass;
- manuscript paper;
- contemporary cartographic systems.

Cultural resonance comes from proportion, typography, photography, material contrast, language, and the map. It must not come from decorative religious symbols.

### 8.3 Fixed palette

| Role | Hex |
|---|---|
| Jasmine canvas | `#FBF3E5` |
| Raised jasmine | `#FFFAF3` |
| Pale sandalwood | `#F8EDDA` |
| Light sandalwood | `#EED8B8` |
| Sandalwood | `#DFC092` |
| Deep sandalwood | `#C99D68` |
| Dark sandalwood | `#A97643` |
| Black stone | `#332820` |
| Soft stone text | `#745F4B` |
| Kumkum emphasis | `#C5283D` |
| Aged brass | `#B77B36` |

### 8.4 District choropleth

Use this exact sequential scale:

1. `#F8EDDA`
2. `#EED8B8`
3. `#DFC092`
4. `#C99D68`
5. `#A97643`

Rules:

- darker means more Dvara-mapped temples;
- the legend and map use the same scale and thresholds;
- selected districts retain their data fill;
- selection adds a kumkum outline and non-color affordance;
- hover adds a black-stone edge;
- filtered-out districts fade but remain spatially visible.

### 8.5 Typography

| Use | Typeface |
|---|---|
| English UI and body | Manrope |
| Telugu and expressive editorial headings | Tiro Telugu |
| Data and metadata | Manrope |

Rules:

- no negative letter spacing;
- body text is at least 14 px in production;
- compact metadata is at least 12 px desktop and 13 px mobile;
- display type is reserved for state, district, route, and temple titles;
- Telugu is content, not decoration.

### 8.6 Shape and material

- corner radius: 0 to 4 px;
- pills only for compact status or counts;
- fine rules instead of card stacks;
- shadows are warm and restrained;
- no nested cards;
- no glassmorphism;
- no decorative blobs or radial glows;
- photography may use a gradient only for text readability.

### 8.7 Icon language

Use Lucide icons with a consistent 1.7 stroke width.

Approved examples:

- `search`;
- `sliders-horizontal`;
- `bookmark`;
- `map`;
- `landmark`;
- `map-pin`;
- `compass`;
- `route`;
- `mountain`;
- `trees`;
- `waves`;
- `clock-3`;
- `accessibility`;
- `train-front`;
- `shirt`;
- `zoom-in`;
- `zoom-out`;
- `locate-fixed`;
- `arrow-up-right`;
- `x`;
- `arrow-left`.

Do not use:

- decorative deity symbols;
- ornamental mandalas;
- emoji;
- icon-only primary navigation;
- multiple icon families.

### 8.8 Motion

Motion communicates geography and state:

- district camera transition: 450 to 650 ms;
- route-line draw: 450 to 650 ms;
- marker stagger: 60 to 90 ms;
- drawer transition: 250 to 400 ms;
- tab content fade: 120 to 180 ms;
- button press: 1 px translation;
- marker selected pulse: one cycle only.

Reduced-motion mode makes transitions effectively immediate.

---

## 9. Public Application Requirements

### 9.1 Application shell

The desktop top bar contains:

- Dvara mark and wordmark;
- global search;
- Filters;
- language control;
- Saved with a count when non-zero.

Requirements:

- maximum height 76 px;
- one line at 1024 px and above;
- two rows below 768 px;
- search remains visible on mobile;
- controls expose visible labels on desktop;
- icon-only controls have `aria-label` and `title`.

### 9.2 State atlas

The state atlas is the default screen.

It displays:

- Andhra Pradesh district map;
- state title and one-sentence descriptor;
- mapped-temple count legend;
- 26-district summary;
- total published mapped records;
- zoom in, zoom out, and reset controls;
- compact sacred-route navigator;
- text alternative and district list for non-visual navigation.

Map interactions:

- hover or focus shows district name, Telugu name, and mapped-record count;
- click, Enter, or Space opens district focus;
- wheel/pinch zoom is supported without trapping page scroll;
- reset returns to the canonical state extent;
- the initial camera must show the complete state without clipping.

### 9.3 Map information dock

The state map uses one collision-free information dock.

It contains:

- district count;
- mapped-record count;
- concise choropleth explanation;
- five-step legend.

Rules:

- no independently positioned summary, prose, and legend blocks;
- desktop/tablet maximum height: 66 px;
- mobile maximum height: 92 px;
- at 826 x 768, all dock content remains non-overlapping;
- the prose explanation becomes visually hidden on mobile but remains accessible.

### 9.4 District focus

Selecting a district:

- updates the URL;
- smoothly fits the district;
- preserves its choropleth fill;
- adds a kumkum selection outline;
- fades other districts;
- displays district English and Telugu names;
- displays the Dvara-mapped temple count;
- renders matching temple markers;
- renders a route line among sample or featured temples;
- replaces the state route navigator with a temple rail;
- exposes an `Andhra Pradesh` back command.

The district page also supports a non-map list view for accessibility and narrow screens.

District content:

- district overview;
- mapped-record count;
- featured temples;
- dominant settings represented in the catalog;
- active filters;
- source/coverage note;
- last boundary-data review date.

### 9.5 Temple markers

Marker icon is derived from setting:

| Setting | Icon |
|---|---|
| Hill | `mountain` |
| River | `waves` |
| Coast | `waves` |
| Forest | `trees` |
| Town | `building-2` or `landmark` |

Marker requirements:

- 30 to 34 px visual size;
- keyboard focusable;
- stable visual size while zooming;
- tooltip on hover and focus;
- selected state uses kumkum plus shape/outline;
- one short selected pulse;
- clustering is used when more than 40 markers are visible;
- cluster label shows record count;
- activating a cluster zooms to its bounds.

### 9.6 Temple rail

The district temple rail displays:

- temple name;
- deity or tradition;
- locality;
- setting icon;
- saved state.

Requirements:

- horizontal on desktop;
- horizontally scrollable on narrow screens;
- selected temple is visible and marked with more than color;
- rail item and marker select the same record;
- filtered-empty state reads `No mapped temples match these filters.`;
- clear-filter action is available in the empty state.

### 9.7 Temple story

Temple selection opens an editorial drawer while maintaining map context.

The canonical temple URL must also render as a full page when:

- loaded directly;
- indexed by a search engine;
- opened without client-side JavaScript;
- shared externally.

Drawer/page structure:

1. primary photograph;
2. temple name;
3. Telugu/local name;
4. locality and district;
5. deity or tradition;
6. setting;
7. save and share actions;
8. tabs;
9. persistent source-status footer.

Tabs:

- Overview;
- History;
- Speciality;
- Visit.

Closing the drawer returns to district focus, not the state atlas.

### 9.7.1 Overview

Overview contains:

- 80 to 180 word summary;
- primary deity or tradition;
- temple type;
- architectural character;
- geographic setting;
- notable living ritual;
- source-status summary.

### 9.7.2 History

History is a chronology of claim blocks.

Each block displays:

- date or period when known;
- claim text;
- evidence class;
- citation link;
- confidence;
- editorial note when disputed.

Evidence classes:

- Official record;
- Inscription or primary record;
- Scholarly interpretation;
- Institutional publication;
- Oral tradition;
- Unverified local account.

Oral tradition must never be visually presented as equivalent to an inscription or official record.

### 9.7.3 Speciality

Speciality contains specific, sourced distinctions such as:

- architectural feature;
- ritual practice;
- festival;
- sacred geography;
- historical role;
- associated literary or musical tradition.

Avoid generic claims such as:

- `very powerful temple`;
- `wish-fulfilling`;
- `must visit`;
- `ancient` without a period or source;
- `one of the oldest` without comparative evidence.

### 9.7.4 Visit

Visit contains:

- weekly opening windows;
- current date exception when applicable;
- best visit window;
- dress and ritual etiquette;
- photography policy;
- accessibility notes;
- facilities;
- nearest road, rail, and airport information;
- coordinates;
- last-verified date;
- verification source;
- external directions action.

If timings are stale or unknown:

- do not show a definitive open/closed status;
- show `Timings need verification`;
- display last-known information only when clearly dated;
- link to an official contact or source where available.

### 9.8 Search

Search covers:

- state;
- district;
- temple name;
- Telugu name;
- alternate/transliterated name;
- locality;
- deity or tradition;
- architectural or route keyword.

Autocomplete:

- opens after one character;
- shows at most six results;
- labels result type;
- supports Arrow Up, Arrow Down, Enter, and Escape;
- highlights the matched field;
- returns district and temple results;
- uses current filters;
- has a `View all results` action when more results exist.

Ranking:

1. exact temple or district name;
2. exact alternate name;
3. name prefix;
4. locality or deity exact match;
5. trigram similarity;
6. editorial prominence;

Editorial prominence may break a relevance tie but must not override a clearly better textual match.

No-result copy:

`No place found. Try another spelling, locality, deity, or district.`

### 9.9 Filters

Initial filters:

- deity/tradition;
- setting;
- visit feature;
- district when not already in district focus.

Deity/tradition values:

- Vishnu;
- Shiva;
- Shakti;
- Narasimha;
- Rama;
- Sun;
- Ganapati;
- Hanuman;
- Subrahmanya;
- Syncretic or multi-tradition;
- Other.

Setting values:

- Hill;
- River;
- Coast;
- Town;
- Forest;
- Cave;
- Island;
- Rural.

Visit features:

- Annadanam;
- Accommodation;
- Step-free approach;
- Accessible restroom;
- Major festival;
- Official online information;
- Public transport nearby;
- Photography permitted.

Rules:

- filters are multi-select within a group;
- groups combine with AND;
- selections within a group combine with OR;
- active-filter count is visible;
- `Clear filters` resets every group;
- URL query parameters preserve filters;
- district opacity reflects whether published records match.

### 9.10 Saved places

Public v1 uses local device storage.

Requirements:

- save/unsave is immediate;
- top-bar Saved count updates immediately;
- Saved sheet lists name, district, setting, and remove action;
- selecting a saved temple opens its canonical district and story;
- saved items survive browser restart;
- no account prompt;
- no cross-device claim;
- privacy page explains local storage use;
- clearing site data removes saved places.

Storage key:

`dvara.saved-temple-ids.v1`

Stored value:

```json
{
  "version": 1,
  "templeIds": ["uuid"],
  "updatedAt": "2026-08-31T00:00:00Z"
}
```

### 9.11 Language

Supported public languages:

- English: `en`;
- Telugu: `te`.

Requirements:

- URL locale prefixes are not used in v1;
- language preference is stored in a cookie;
- server-rendered content uses the saved language;
- district and temple local names are always available as secondary labels;
- a missing Telugu translation falls back to English with `English text` status for screen-reader and editorial transparency;
- search accepts both scripts;
- language switching does not change the selected district, temple, tab, filters, or camera;
- body historical prose is never machine-translated at request time.

Cookie:

`dvara.locale=en|te`

Duration:

180 days.

### 9.12 Sacred routes

A sacred route is an editorial sequence, not turn-by-turn navigation.

Route page contains:

- route title and summary;
- map line;
- ordered temple stops;
- estimated geographic span;
- suggested duration;
- cultural or geographic theme;
- transport caveat;
- source status;
- individual external direction links.

Initial routes:

- Tirumala and the temple towns of Chittoor;
- Srisailam and the Nallamala sacred landscape;
- Simhachalam and the northern coast.

Route requirements:

- 2 to 8 stops;
- every stop must be a published temple;
- route order is manually curated;
- route trace is marked `illustrative` unless it follows verified roads;
- active route uses `aria-current="true"`;
- activating a route fits all stops and opens the first stop summary;
- route content is independently publishable and auditable.

### 9.13 Share

Temple, district, and route pages provide:

- copy link;
- native Web Share API when supported;
- canonical URL;
- Open Graph preview;
- Telugu or English preview copy based on active language where translation is published.

Sharing must not include filter or map-camera state unless the user explicitly selects `Share this map view`.

### 9.14 Corrections

Every temple page exposes `Suggest a correction`.

Form fields:

- record ID, hidden;
- field being corrected;
- suggested correction;
- source URL or citation;
- optional contact email;
- consent checkbox;
- honeypot field;
- CAPTCHA only after abuse thresholds trigger.

Submission does not directly change public content.

Acknowledgment:

`Thank you. An editor will review this suggestion and its source.`

---

## 10. Editorial Workbench

### 10.1 Roles

| Role | Permissions |
|---|---|
| Researcher | Create and edit drafts, add sources and media, submit for review |
| Translator | Edit localized fields, submit translation review |
| Editor | Review structure, copy, taxonomy, and media |
| Fact-checker | Approve or reject claims and visit data |
| Publisher | Publish, unpublish, schedule, and issue corrections |
| Administrator | Manage users, roles, taxonomies, state setup, and system configuration |

No user may grant themselves a higher role.

### 10.2 Workflow states

Temple record states:

1. Draft;
2. Needs sources;
3. Ready for editorial review;
4. In editorial review;
5. Ready for fact-check;
6. In fact-check;
7. Ready to publish;
8. Published;
9. Correction required;
10. Archived.

Translation states:

1. Not started;
2. Draft;
3. In review;
4. Published;
5. Outdated.

Visit-data states:

1. Unknown;
2. Captured;
3. Verified;
4. Stale;
5. Disputed.

### 10.3 Publishing gates

A temple cannot publish unless:

- stable identity exists;
- state and district are valid;
- canonical slug is unique;
- coordinates are present and map validation passes;
- English name and summary exist;
- local/Telugu name is present or an editorial exception is recorded;
- primary deity/tradition is assigned;
- at least one setting is assigned;
- at least one admissible source exists;
- every historical claim has an evidence class;
- every factual claim has a citation or an explicit oral-tradition classification;
- primary image has rights metadata and alt text;
- source-status footer can be generated;
- fact-checker approval exists;
- no unresolved blocking correction exists.

Timings are not mandatory for publication, but missing timings must render as unknown rather than omitted.

### 10.4 Separation of duties

For flagship profiles:

- the same user cannot both submit and fact-check the final revision;
- a publisher must confirm the approved revision;
- historical-claim changes after fact-check reopen fact-check status;
- timing-only updates do not reopen historical review.

For standard profiles:

- editor and fact-checker may be the same person during beta;
- the action history must still record both review decisions.

### 10.5 Editorial dashboard

Dashboard shows:

- records by workflow state;
- stale visit records;
- expiring media rights;
- corrections awaiting triage;
- untranslated published changes;
- district coverage;
- duplicate candidates;
- failed imports;
- recent publishes and unpublishes.

Do not make the admin home a decorative metric-card wall. Use queues, tables, and clear actions.

### 10.6 Record editor

The temple editor has these sections:

- Identity;
- Location;
- Names and language;
- Overview;
- Historical claims;
- Specialities;
- Living practices;
- Visit information;
- Festivals and exceptions;
- Facilities and accessibility;
- Sources;
- Media;
- Related temples and routes;
- Review and publication;
- Audit history.

The editor supports:

- autosave every 10 seconds after a change;
- explicit save;
- optimistic concurrency;
- unsaved-change warning;
- structured validation;
- draft preview;
- compare with published;
- restore prior revision by creating a new draft;
- no silent overwrite.

### 10.7 Source registry

Each source is a reusable record.

Source types:

- government or endowment department;
- official temple publication;
- inscription or epigraphic publication;
- peer-reviewed scholarship;
- academic book;
- recognized heritage institution;
- archival document;
- reputable news report;
- field interview;
- oral tradition interview;
- official website;
- social-media post;
- other.

Source quality levels:

| Level | Meaning |
|---|---|
| A | Primary record, official record, inscription edition, or peer-reviewed specialist source |
| B | Reputable institutional or scholarly secondary source |
| C | Credible journalistic or documented field source |
| D | Unverified website, social post, aggregator, or unsourced local account |

Level D may create a research lead but cannot independently support a published historical claim.

### 10.8 Correction workflow

States:

- New;
- Triaged;
- Needs source;
- Accepted;
- Rejected;
- Duplicate;
- Applied;
- Closed.

Rules:

- email is visible only to authorized editors;
- submitter email is removed after 180 days unless legal retention is required;
- accepting a correction creates a draft revision;
- applying a correction records the correction ID in audit history;
- material corrections add a public correction note.

### 10.9 Bulk import

CSV/JSON import is allowed only into Draft.

Import process:

1. upload;
2. validate schema;
3. normalize names;
4. match districts by stable ID;
5. detect duplicates;
6. preview errors and warnings;
7. confirm;
8. create drafts;
9. enqueue geospatial and search indexing.

Bulk import never publishes records.

---

## 11. Content and Evidence Model

### 11.1 Temple identity

```ts
type Temple = {
  id: string;
  stateId: string;
  districtId: string;
  canonicalSlug: string;
  status: TempleStatus;
  prominence: "flagship" | "standard";
  primaryName: LocalizedText;
  alternateNames: TempleName[];
  locality: LocalizedText;
  summary: LocalizedRichText;
  primaryTraditionId: string;
  traditionIds: string[];
  settingIds: string[];
  location: TempleLocation;
  overview: TempleOverview;
  claims: TempleClaim[];
  specialities: TempleSpeciality[];
  practices: TemplePractice[];
  schedule: TempleSchedule | null;
  visit: TempleVisit;
  festivals: FestivalOccurrence[];
  facilities: FacilityAssertion[];
  media: MediaReference[];
  sourceIds: string[];
  sourceStatus: SourceStatus;
  publishedRevisionId: string | null;
  publishedAt: string | null;
  lastReviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};
```

### 11.2 Stable IDs

- all domain entities use UUIDv7;
- slugs are editable aliases, never identity;
- published slug changes create permanent redirects;
- imported external IDs are stored in a separate identifier table;
- names are never used as join keys.

### 11.3 Localized fields

```ts
type LocalizedText = {
  en: LocalizedValue;
  te: LocalizedValue | null;
};

type LocalizedValue = {
  text: string;
  status: "draft" | "reviewed" | "published" | "outdated";
  translatorId: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
};
```

Rich text supports only:

- paragraph;
- heading level 2 and 3;
- ordered and unordered list;
- emphasis;
- strong;
- citation reference;
- external link.

Raw HTML is prohibited.

### 11.4 Location

```ts
type TempleLocation = {
  latitude: number;
  longitude: number;
  pointAccuracy:
    | "entrance_verified"
    | "site_centroid_verified"
    | "locality_approximate"
    | "unverified";
  geohash: string;
  addressLine: string | null;
  postalCode: string | null;
  sourceId: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
};
```

Rules:

- latitude: `-90` to `90`;
- longitude: `-180` to `180`;
- point must fall within the assigned state;
- a district mismatch produces a blocking warning;
- approximate points display an approximate-location notice;
- public coordinates use at most six decimal places.

### 11.5 Historical claim

```ts
type TempleClaim = {
  id: string;
  templeId: string;
  locale: "en" | "te";
  kind:
    | "official_record"
    | "inscription"
    | "scholarly_interpretation"
    | "institutional_publication"
    | "oral_tradition"
    | "unverified_local_account";
  periodStart: number | null;
  periodEnd: number | null;
  periodLabel: string | null;
  text: string;
  confidence: "high" | "medium" | "low";
  sourceLinks: ClaimSourceLink[];
  disputed: boolean;
  disputeNote: string | null;
  displayOrder: number;
  reviewStatus: "draft" | "approved" | "rejected";
};
```

Rules:

- an approved non-oral claim needs at least one admissible source;
- `high` confidence needs Level A evidence or two independent Level B sources;
- `medium` confidence needs one Level B source or multiple Level C sources;
- `low` confidence must display uncertainty;
- oral tradition requires provenance, such as institution, interview, or publication;
- period labels do not replace source evidence;
- conflicting claims may both publish when the dispute is explained.

### 11.6 Schedule

```ts
type TempleSchedule = {
  timezone: "Asia/Kolkata";
  weekly: WeeklyOpeningWindow[];
  exceptions: ScheduleException[];
  notes: LocalizedText | null;
  sourceId: string;
  verificationStatus: "verified" | "stale" | "disputed";
  verifiedAt: string;
  expiresAt: string;
};

type WeeklyOpeningWindow = {
  dayOfWeek: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  opensAt: string;
  closesAt: string;
  label: "general" | "darshan" | "seva" | "office";
};

type ScheduleException = {
  startsAt: string;
  endsAt: string;
  status: "closed" | "modified" | "festival_hours";
  windows: WeeklyOpeningWindow[];
  note: LocalizedText;
  sourceId: string;
};
```

Freshness:

- official digitally published timing: expires after 90 days;
- official offline confirmation: expires after 60 days;
- reputable secondary source: expires after 30 days;
- festival exceptions expire immediately after the event.

The public UI may show `Open now` only when:

- verification is `verified`;
- current time falls within a general/darshan window;
- no active exception overrides it;
- the schedule has not expired.

### 11.7 Visit data

```ts
type TempleVisit = {
  bestWindow: LocalizedText | null;
  etiquette: LocalizedText | null;
  photographyPolicy:
    | "permitted"
    | "restricted"
    | "not_permitted"
    | "unknown";
  dressGuidance: LocalizedText | null;
  accessibilityNote: LocalizedText | null;
  transportNote: LocalizedText | null;
  nearestRail: TransportPoint | null;
  nearestAirport: TransportPoint | null;
  officialPhone: string | null;
  officialWebsite: string | null;
};
```

Phone and website must be sourced and last-verified.

### 11.8 Facility assertions

Facility values are not timeless booleans.

```ts
type FacilityAssertion = {
  facilityId: string;
  status: "available" | "limited" | "unavailable" | "unknown";
  note: LocalizedText | null;
  sourceId: string;
  verifiedAt: string | null;
};
```

### 11.9 Media

```ts
type MediaAsset = {
  id: string;
  objectKey: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
  bytes: number;
  checksumSha256: string;
  altText: LocalizedText;
  caption: LocalizedText | null;
  creator: string | null;
  sourceUrl: string | null;
  rightsHolder: string | null;
  license:
    | "owned"
    | "cc_by"
    | "cc_by_sa"
    | "public_domain"
    | "permission_granted";
  permissionEvidenceKey: string | null;
  expiresAt: string | null;
  focalPointX: number;
  focalPointY: number;
  moderationStatus: "pending" | "approved" | "rejected";
};
```

Upload limits:

- JPEG, PNG, or WebP only;
- maximum original size: 15 MB;
- maximum dimensions: 12,000 x 12,000;
- strip EXIF GPS from public derivatives;
- retain private original metadata only when editorially necessary;
- virus scan before approval;
- generate AVIF and WebP derivatives;
- require alt text before publication.

### 11.10 Geographic hierarchy

```ts
type State = {
  id: string;
  countryCode: "IN";
  code: string;
  slug: string;
  name: LocalizedText;
  boundaryVersionId: string;
  status: "draft" | "active" | "archived";
};

type District = {
  id: string;
  stateId: string;
  code: string;
  slug: string;
  name: LocalizedText;
  boundaryVersionId: string;
  centroid: GeoPoint;
  displayOrder: number;
  status: "draft" | "active" | "archived";
};
```

Boundary versions store:

- source;
- license;
- effective date;
- imported date;
- checksum;
- simplification level;
- original geometry;
- public simplified geometry.

---

## 12. Database Model

Core tables:

- `states`;
- `districts`;
- `boundary_versions`;
- `temples`;
- `temple_names`;
- `temple_translations`;
- `traditions`;
- `settings`;
- `temple_traditions`;
- `temple_settings`;
- `temple_claims`;
- `sources`;
- `claim_sources`;
- `temple_schedules`;
- `schedule_windows`;
- `schedule_exceptions`;
- `facility_types`;
- `temple_facilities`;
- `festivals`;
- `temple_festivals`;
- `media_assets`;
- `temple_media`;
- `sacred_routes`;
- `sacred_route_stops`;
- `correction_submissions`;
- `editorial_reviews`;
- `record_revisions`;
- `audit_events`;
- `external_identifiers`;
- `slug_redirects`;
- `admin_users`;
- `admin_roles`;
- `admin_user_roles`;
- `import_jobs`;
- `background_jobs`.

Required extensions:

- `postgis`;
- `pg_trgm`;
- `unaccent`;
- `citext`.

Required indexes:

- GiST on temple location;
- GiST on district geometry;
- GIN on English search document;
- GIN on Telugu search document;
- GIN trigram on canonical and alternate names;
- unique on canonical slug within state;
- unique on external identifier namespace and value;
- partial index for published temples;
- index on schedule expiry;
- index on workflow status and updated time;
- index on correction state.

Revision strategy:

- mutable draft tables hold working state;
- every publish creates an immutable JSON revision snapshot;
- public reads reference the published revision;
- audit events are append-only;
- unpublishing does not delete history;
- hard deletion is restricted to legal or duplicate cleanup by administrators.

---

## 13. API Specification

### 13.1 API conventions

Base path:

`/api/v1`

Conventions:

- JSON UTF-8;
- ISO 8601 timestamps in UTC;
- `Asia/Kolkata` only for schedule interpretation;
- cursor pagination;
- stable UUID identifiers;
- kebab-case URL slugs;
- camelCase JSON fields;
- `ETag` on public record responses;
- `If-Match` required for admin updates;
- request ID returned as `x-request-id`.

Error shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be accepted.",
    "fieldErrors": {
      "location.latitude": "Must be between -90 and 90."
    },
    "requestId": "uuid"
  }
}
```

### 13.2 Public endpoints

### `GET /api/v1/states/{stateSlug}`

Returns:

- state identity;
- localized name;
- district count;
- published temple count;
- boundary version;
- map extent;
- source status.

### `GET /api/v1/states/{stateSlug}/districts`

Query:

- `locale`;
- `includeGeometry=true|false`;
- active filter parameters.

Returns:

- district identity;
- localized names;
- temple count;
- simplified geometry;
- centroid;
- filter-match state.

### `GET /api/v1/districts/{districtSlug}`

Returns:

- district details;
- state;
- published temple count;
- coverage note;
- featured temples;
- canonical extent.

### `GET /api/v1/temples`

Query:

- `state`;
- `district`;
- `tradition`;
- `setting`;
- `facility`;
- `bbox`;
- `locale`;
- `cursor`;
- `limit`, maximum 100;
- `sort=relevance|name|recently-reviewed`.

Returns a paginated temple summary collection.

### `GET /api/v1/temples/{templeSlug}`

Returns the published temple profile, source status, revision ID, and related routes.

### `GET /api/v1/search`

Query:

- `q`, 1 to 100 characters;
- `locale`;
- filters;
- `cursor`;
- `limit`, maximum 20.

### `GET /api/v1/routes`

Returns published sacred-route summaries.

### `GET /api/v1/routes/{routeSlug}`

Returns route details and ordered stops.

### `POST /api/v1/corrections`

Public, rate-limited correction submission.

Response:

`202 Accepted`

### 13.3 Admin endpoints

Admin endpoints use `/api/v1/admin`.

Required operations:

- create temple draft;
- retrieve draft and published revision;
- patch draft with `If-Match`;
- submit for review;
- approve/reject editorial review;
- approve/reject fact-check;
- publish/unpublish;
- create correction revision;
- manage sources;
- manage media;
- manage routes;
- manage translations;
- manage imports;
- retrieve audit history.

Admin mutation requests include:

```json
{
  "reason": "Corrected opening hours from official notice.",
  "changes": {}
}
```

`reason` is mandatory for:

- publish;
- unpublish;
- correction;
- archival;
- source removal;
- rights-status changes.

### 13.4 API caching

| Resource | Cache |
|---|---|
| State and district boundaries | CDN 24 hours, stale-while-revalidate 7 days |
| Published temple profile | CDN 10 minutes, stale-while-revalidate 24 hours |
| Search | private/browser 60 seconds, server cache 2 minutes |
| Routes | CDN 10 minutes |
| Admin | no-store |
| Corrections | no-store |

Publishing sends targeted cache invalidation for:

- temple URL;
- district URL;
- state counts;
- affected search keys;
- affected routes.

---

## 14. Technical Architecture

### 14.1 Chosen architecture

Use a modular monolith with one public web application, one admin surface, one PostgreSQL database, and one background worker.

This is the correct initial boundary because:

- public and editorial domains share the same governed records;
- transaction consistency matters more than independent service scaling;
- the initial team should not operate multiple distributed services;
- future extraction remains possible through explicit domain modules and APIs.

### 14.2 Stack

| Layer | Technology |
|---|---|
| Web framework | Next.js 16 App Router |
| UI | React 19, TypeScript strict |
| Styling | CSS Modules plus design tokens in TypeScript/CSS |
| Accessible primitives | Radix UI primitives, visually customized |
| Map | MapLibre GL JS |
| Database | PostgreSQL 17 |
| Spatial | PostGIS 3.5 |
| Query/data access | Kysely with explicit SQL migrations |
| Validation | Zod |
| Admin authentication | Auth.js with OIDC |
| Background jobs | Graphile Worker |
| Object storage | Amazon S3 |
| CDN | Amazon CloudFront |
| Runtime | Node.js 22 LTS |
| Deployment | AWS ECS Fargate in Mumbai region |
| Database hosting | Amazon RDS PostgreSQL Multi-AZ |
| Secrets | AWS Secrets Manager |
| Email | Amazon SES |
| Observability | OpenTelemetry, CloudWatch metrics/logs/traces |
| Infrastructure | Terraform |
| API description | OpenAPI 3.1 generated from route contracts |

Implementation kickoff must verify supported patch versions. Major-version changes require an ADR.

### 14.3 Repository structure

```text
dvara/
  apps/
    web/
      app/
      components/
      features/
      styles/
    worker/
      jobs/
  packages/
    database/
      migrations/
      queries/
      schema/
    domain/
      geography/
      temples/
      sources/
      schedules/
      routes/
      editorial/
      corrections/
    contracts/
      public-api/
      admin-api/
    ui/
      primitives/
      atlas/
      editorial/
    config/
  infrastructure/
    terraform/
  docs/
    adr/
    editorial/
    operations/
```

### 14.4 Domain boundaries

### Geography

Owns:

- states;
- districts;
- boundaries;
- spatial queries;
- map aggregation.

### Temples

Owns:

- temple identity;
- names;
- overview;
- traditions;
- settings;
- facilities.

### Evidence

Owns:

- sources;
- claims;
- claim-source links;
- confidence;
- disputes.

### Visit

Owns:

- schedules;
- exceptions;
- accessibility;
- transport;
- contacts;
- freshness.

### Routes

Owns:

- curated routes;
- stops;
- ordering;
- route map geometry.

### Editorial

Owns:

- workflows;
- reviews;
- revisions;
- publishing;
- translations;
- audit events.

### Corrections

Owns:

- public submissions;
- triage;
- retention;
- linkage to revisions.

No domain may directly mutate another domain's tables outside a transaction-level application service.

### 14.5 Rendering strategy

- state, district, temple, route, methodology, and policy pages use server rendering;
- interactive map hydrates as a client component;
- temple page content exists in server-rendered HTML;
- drawer navigation uses intercepting routes but preserves canonical page URLs;
- search suggestions use debounced client requests;
- full search results are server-rendered;
- map geometry is fetched from same-origin cached endpoints;
- core temple content remains useful if MapLibre fails.

### 14.6 Map data

Initial implementation uses:

- simplified district GeoJSON from Dvara's own API;
- temple points from PostGIS;
- optional PMTiles for neutral base context after licensing review;
- no runtime dependency on Google Maps for the atlas.

External directions:

- Google Maps URL on platforms where available;
- Apple Maps URL on Apple platforms;
- copy coordinates fallback;
- external handoff is visibly labeled.

### 14.7 Search implementation

PostgreSQL search combines:

- English `tsvector`;
- Telugu simple-token vector;
- normalized transliterated names;
- `unaccent`;
- trigram similarity;
- exact-name weights;
- editorial prominence tie-breaker.

Index refresh occurs:

- in the publishing transaction for core identity;
- through a background job for derived suggestions and analytics.

Search must fail closed to published records only.

### 14.8 Background jobs

Jobs:

- generate image derivatives;
- virus-scan media;
- rebuild search documents;
- expire stale schedules;
- send freshness reminders;
- publish scheduled revisions;
- invalidate CDN paths;
- process imports;
- detect duplicates;
- generate sitemaps;
- clean expired correction PII;
- verify external-link health without changing public content.

Every job is:

- idempotent;
- retryable with capped exponential backoff;
- traceable by job ID;
- dead-lettered after five failed attempts;
- visible in admin operations.

---

## 15. Security and Privacy

### 15.1 Public surface

- no public account database in v1;
- saved temple IDs stay in local storage;
- correction email is optional;
- no precise visitor location is stored by default;
- `Locate me` requires explicit browser permission;
- location is processed in memory and discarded;
- analytics never records exact coordinates or correction text.

### 15.2 Admin authentication

- OIDC with organization-managed identity;
- MFA enforced by identity provider;
- session maximum: 8 hours;
- idle timeout: 30 minutes;
- secure, HTTP-only, same-site cookies;
- role checks enforced server-side;
- sensitive actions require recent authentication within 15 minutes.

### 15.3 Authorization

Use role-based permissions plus record-state checks.

Every admin endpoint verifies:

- authenticated user;
- active account;
- required role;
- permitted workflow transition;
- optimistic-concurrency version;
- mandatory reason where applicable.

The UI hiding a control is not authorization.

### 15.4 Application security

- strict Content Security Policy;
- output encoding by default;
- sanitize rich text through a fixed allowlist;
- CSRF protection on mutations;
- rate limits on search and corrections;
- request-body size limits;
- MIME sniff protection;
- S3 objects private by default;
- signed upload URLs;
- malware scanning;
- external URL scheme allowlist: HTTPS only;
- SSRF-safe link checking;
- SQL parameters only;
- no raw user-provided HTML;
- dependency and container scanning in CI;
- secrets only in Secrets Manager;
- quarterly access review.

### 15.5 Rate limits

| Endpoint | Limit |
|---|---|
| Public search | 60 requests/minute/IP |
| Public reads | 300 requests/minute/IP |
| Corrections | 5 submissions/hour/IP |
| Media upload URL | 30/hour/user |
| Admin mutations | 120/minute/user |

Limits are adjustable operational configuration, not hard-coded UI behavior.

### 15.6 Privacy retention

| Data | Retention |
|---|---|
| Optional correction email | 180 days after closure |
| Security logs | 365 days |
| Application logs | 90 days |
| Audit events | 7 years |
| Rejected upload originals | 30 days |
| Published media and rights evidence | Life of publication plus 7 years |
| Public analytics events | 13 months |

### 15.7 Audit events

Audit events include:

- actor ID;
- timestamp;
- action;
- entity type and ID;
- prior revision ID;
- new revision ID;
- reason;
- request ID;
- IP hash for admin security investigation;
- success or failure.

Audit records are append-only.

---

## 16. Accessibility

Target:

WCAG 2.2 AA.

Requirements:

- every action is keyboard operable;
- district paths support focus, Enter, and Space;
- map provides a synchronized accessible district list;
- temple markers provide a synchronized accessible temple list;
- visible focus uses kumkum outline plus offset;
- focus order follows visual reading order;
- drawer traps focus only while modal on mobile;
- desktop non-modal drawer does not trap focus;
- closing restores focus to the invoking marker or rail item;
- tabs implement ARIA tab behavior;
- search autocomplete implements combobox/listbox behavior;
- color is never the only state indicator;
- touch targets are at least 44 x 44 px;
- images have meaningful alt text;
- decorative images use empty alt text;
- tooltip content is also available to keyboard users;
- reduced-motion preference is honored;
- 200% zoom does not hide functionality;
- Telugu screen-reader labels use correct `lang="te"`;
- English fallback uses `lang="en"`;
- all map information is available without interpreting color.

Accessibility acceptance includes:

- automated semantic checks;
- keyboard-only walkthrough;
- VoiceOver on Safari;
- NVDA on Firefox or Chrome;
- Android TalkBack for core mobile flow;
- contrast audit;
- reduced-motion audit.

---

## 17. SEO and Discoverability

Every published temple has:

- canonical URL;
- unique title and description;
- Open Graph metadata;
- social image;
- breadcrumb structured data;
- place-of-worship structured data;
- district and state linkage;
- sitemap inclusion;
- last-modified date.

Structured data:

- use `HinduTemple` where supported by the current Schema.org vocabulary;
- otherwise use `PlaceOfWorship` with an appropriate additional type;
- validate structured data during implementation;
- do not encode unsourced opening hours.

Indexing rules:

- published temple, district, route, and methodology pages are indexable;
- search results are `noindex, follow`;
- filtered map URLs are canonicalized to the unfiltered district or state page;
- drafts, previews, admin, and corrections are `noindex`;
- removed records return `410` when no successor exists;
- slug changes return permanent redirects.

---

## 18. Performance and Reliability

### 18.1 Performance budgets

Public mobile, p75:

| Metric | Target |
|---|---|
| Largest Contentful Paint | <= 2.5 seconds |
| Interaction to Next Paint | <= 200 ms |
| Cumulative Layout Shift | <= 0.1 |
| Initial JavaScript | <= 220 KB gzip excluding MapLibre |
| Initial map payload | <= 250 KB gzip |
| Temple page HTML | <= 120 KB |
| Primary image | <= 250 KB at mobile breakpoint |

The map loads after core heading and shell markup but remains above the fold.

### 18.2 Availability

- public read availability target: 99.9% monthly;
- admin availability target: 99.5% monthly;
- public cached pages remain available during short database outages;
- RPO: 15 minutes;
- RTO: 4 hours;
- daily database backups;
- point-in-time recovery enabled;
- quarterly restore test.

### 18.3 Graceful degradation

If MapLibre or map data fails:

- state and district headings remain;
- district list remains navigable;
- temple search and pages remain usable;
- an inline map-unavailable message appears;
- no blank primary viewport.

If image delivery fails:

- reserved aspect ratio remains;
- descriptive fallback surface appears;
- text never shifts over other content.

If search is degraded:

- exact canonical navigation remains;
- recent/featured district list remains;
- error copy does not imply no records exist.

---

## 19. Observability

### 19.1 Metrics

Track:

- request latency and error rate by route;
- search latency and zero-result rate;
- map-data latency;
- database connection usage;
- cache hit ratio;
- publish success/failure;
- job queue age and failures;
- stale schedule count;
- correction queue age;
- media-processing failures;
- broken external official links.

### 19.2 Tracing

Trace:

- public request to database/cache;
- admin mutation to revision and audit event;
- publish to cache invalidation;
- media upload to derivative generation;
- import to record creation;
- correction acceptance to revision.

### 19.3 Logging

Logs are structured JSON.

Never log:

- correction free text;
- full email addresses;
- precise visitor coordinates;
- authentication tokens;
- signed upload URLs;
- raw uploaded file contents.

### 19.4 Alerts

Page on:

- public 5xx rate above 2% for 5 minutes;
- p95 public latency above 2 seconds for 10 minutes;
- database storage above 85%;
- failed scheduled publication;
- job queue age above 15 minutes;
- backup failure;
- certificate expiry within 14 days.

Ticket on:

- zero-result search rate increases 50% week over week;
- stale schedule count exceeds threshold;
- media-rights expiry within 30 days;
- correction median age exceeds 7 days.

---

## 20. Analytics

Analytics must answer product questions, not surveil visitors.

Events:

- `atlas_viewed`;
- `district_selected`;
- `temple_opened`;
- `temple_tab_viewed`;
- `search_submitted`;
- `search_result_selected`;
- `search_zero_results`;
- `filter_applied`;
- `route_opened`;
- `temple_saved`;
- `temple_unsaved`;
- `directions_opened`;
- `share_used`;
- `language_changed`;
- `correction_started`;
- `correction_submitted`.

Allowed event properties:

- state ID;
- district ID;
- temple ID;
- route ID;
- result type;
- filter category;
- locale;
- device class;
- referrer category.

Prohibited properties:

- exact GPS location;
- correction text;
- email;
- name;
- raw search query in analytics.

Search queries may be retained in a separate access-controlled diagnostic table for 30 days only after normalization and removal of obvious personal data.

---

## 21. Quality Strategy

### 21.1 Unit coverage

Cover:

- choropleth bucket assignment;
- search normalization and ranking;
- schedule open/closed calculation;
- stale schedule handling;
- evidence publishing gates;
- role and workflow transitions;
- slug and redirect behavior;
- saved-state serialization;
- locale fallback;
- route ordering;
- coordinate/district validation.

### 21.2 Integration coverage

Cover:

- publish transaction and immutable revision;
- cache invalidation;
- search index update;
- correction to revision linkage;
- media upload and derivative processing;
- bulk import validation;
- optimistic concurrency conflict;
- role enforcement;
- source removal impact.

### 21.3 End-to-end flows

Public:

1. open atlas;
2. select district;
3. open temple;
4. change tab;
5. save temple;
6. open Saved;
7. search another temple;
8. switch language;
9. open external directions;
10. submit correction.

Editorial:

1. create draft;
2. add location and source;
3. add historical claims;
4. upload media;
5. submit review;
6. fact-check;
7. publish;
8. verify public page;
9. issue correction;
10. inspect audit history.

### 21.4 Content QA

Every launch record receives:

- identity check;
- coordinate check;
- district check;
- source-admissibility check;
- claims check;
- spelling and transliteration check;
- Telugu-name check;
- timing freshness check;
- rights check;
- alt-text check;
- mobile content-layout check.

### 21.5 Boundary QA

Before launch:

- confirm 26 current districts;
- confirm source license;
- confirm effective date;
- validate geometries;
- validate no self-intersections affecting rendering;
- validate state union and bounds;
- spot-check district adjacency;
- confirm map counts match API counts.

---

## 22. Delivery Plan

### Phase 0: Brand, boundary, and evidence foundation

Deliver:

- working-name collision screen;
- domain strategy;
- Andhra Pradesh boundary source and license;
- editorial evidence policy;
- data dictionary;
- ten sample records reviewed by a domain advisor;
- photography rights policy.

Exit gates:

- name risk documented;
- boundary license approved;
- evidence classes approved;
- no unresolved data-model blocker.

### Phase 1: Platform foundation

Deliver:

- repository and CI;
- infrastructure baseline;
- database and migrations;
- OIDC admin access;
- geography domain;
- temple draft editor;
- sources and claims;
- media pipeline;
- revisions and audit;
- initial OpenAPI.

Exit gates:

- draft-to-publish flow works in a non-production environment;
- unauthorized publish is blocked;
- revisions are immutable;
- database restore rehearsal succeeds.

### Phase 2: Public atlas alpha

Deliver:

- state atlas;
- district focus;
- temple page/drawer;
- search;
- filters;
- local Saved;
- English/Telugu shell;
- route pages;
- methodology and correction policy.

Content:

- 25 reviewed temple profiles;
- all 26 district boundaries;
- 3 draft routes.

Exit gates:

- no map/content overlap at target breakpoints;
- keyboard atlas works;
- direct temple URLs render without client JavaScript;
- performance budgets pass in the approved verification environment.

### Phase 3: Andhra Pradesh private beta

Deliver:

- 75 publishable profiles;
- 10 flagship profiles;
- 3 published routes;
- correction workflow;
- freshness dashboard;
- SEO and sitemap;
- production observability;
- operating runbooks.

Exit gates:

- content admission gate passes;
- security review passes;
- accessibility review passes;
- rights evidence exists for every image;
- schedule uncertainty is correctly rendered;
- rollback rehearsal succeeds.

### Phase 4: Public beta

Deliver:

- production release;
- monitored public access;
- correction intake;
- weekly editorial releases;
- search-quality review;
- district coverage reporting.

First 30 days:

- no paid acquisition;
- monitor zero-result search;
- triage every correction within 3 business days;
- review every 5xx incident;
- update misleading copy immediately;
- do not expand to another state.

### Phase 5: Andhra Pradesh growth

Deliver:

- district-by-district depth;
- more original photography;
- improved accessibility notes;
- more routes only when editorially justified;
- public changelog;
- contributor partnerships under editorial control.

State-expansion gate begins only after 90 days of stable public beta.

---

## 23. State Expansion Gate

A second state may begin only when:

- Andhra Pradesh public beta has run for at least 90 days;
- public availability and performance targets are met;
- correction median closure is under 7 days;
- no unresolved critical evidence-policy issue exists;
- schedule-staleness backlog is below 10% of published records;
- editorial capacity exists for the new state's primary language;
- boundary source and license are approved;
- at least one local domain advisor is contracted;
- a 20-record pilot passes the same publishing gates;
- the team can operate both states without reducing Andhra Pradesh freshness.

Adding a state requires data and configuration, not a fork.

State configuration includes:

- state identity;
- language set;
- boundary version;
- district records;
- transliteration rules;
- map initial extent;
- source institutions;
- editorial reviewers;
- launch coverage threshold.

---

## 24. Content Admission and Coverage Policy

### 24.1 Record admission

A temple enters research when at least one of these applies:

- official or institutional record;
- credible scholarly or heritage source;
- verified physical presence and local significance;
- inclusion in a governed district research program.

It does not enter solely because:

- an aggregator lists it;
- a social post is popular;
- an AI system generated a description;
- an unsourced claim calls it ancient or powerful.

### 24.2 Coverage reporting

Public counts are labeled:

- `Mapped in Dvara`;
- `Published records`;
- `Records reviewed this month`.

Never label counts:

- `Total temples`;
- `All temples`;
- `Complete list`.

The methodology page explains:

- inclusion criteria;
- evidence levels;
- known geographic gaps;
- last coverage review;
- correction process.

### 24.3 Removal and disputes

A published record may be:

- corrected;
- temporarily unpublished;
- archived;
- merged as duplicate;
- retained with a dispute note.

Removal reasons are recorded and reviewed. A temple is not removed merely because two traditions disagree; the disagreement is represented when responsibly sourced.

---

## 25. Operational Workflows

### 25.1 Timing refresh

1. freshness job marks expiring records;
2. editor verifies official digital source;
3. if unavailable, editor contacts official channel;
4. editor records source and date;
5. fact-check is not required for timing-only update;
6. publisher or authorized editor publishes;
7. public cache invalidates;
8. audit event records the change.

### 25.2 Material historical correction

1. correction is triaged;
2. sources are inspected;
3. editor creates a correction draft;
4. impacted claims are marked;
5. fact-checker approves or rejects;
6. publisher publishes;
7. public correction note appears;
8. prior revision remains accessible to administrators.

### 25.3 Rights expiration

1. system alerts 30 days before expiry;
2. editor renews permission or replaces media;
3. if not resolved, asset automatically stops appearing at expiry;
4. fallback image/layout is used;
5. record remains published if content gates still pass.

### 25.4 Boundary change

1. create new boundary version;
2. import and validate geometries;
3. calculate temple reassignment candidates;
4. editorially review mismatches;
5. publish boundary version at an effective time;
6. create redirects for renamed district routes;
7. retain historical boundary metadata;
8. recompute counts and sitemap.

---

## 26. Success Measures

### 26.1 Product health

- at least 40% of atlas sessions reach a district;
- at least 25% reach a temple profile;
- search result selection rate above 60%;
- zero-result search below 12%;
- at least 8% of temple viewers save or open directions;
- correction submission completion above 40%;
- return visitation above 15% within 30 days.

These are directional beta targets, not vanity metrics.

### 26.2 Content health

- 100% of published profiles have admissible sources;
- 100% of historical claims have evidence classes;
- 100% of images have rights metadata and alt text;
- fewer than 10% of published schedules are stale;
- every district has at least two published profiles;
- correction median triage under 3 business days;
- correction median closure under 7 days.

### 26.3 Quality kill criteria

Pause catalog expansion when:

- stale schedules exceed 20%;
- correction backlog median exceeds 14 days;
- a material rights breach is unresolved;
- published unsourced historical claims exceed 2% of audited claims;
- editors cannot maintain both language states;
- map boundary or count errors materially mislead users.

During a pause, the team fixes quality and freshness before adding records or states.

---

## 27. Risks and Mitigations

| Risk | Mitigation |
|---|---|
| `Dvara` name collision | Formal trademark and domain clearance before brand launch; architecture does not depend on name |
| Inaccurate historical claims | Claim-level sources, evidence classes, fact-check workflow, public methodology |
| Stale timings | Expiry dates, freshness jobs, unknown/stale UI states |
| Misleading completeness | `Mapped in Dvara` language and public coverage methodology |
| Cultural oversimplification | Local-language review, local advisors, dispute representation, no AI auto-publish |
| Map boundary disputes or reorganization | Versioned licensed boundaries and effective dates |
| Image-rights violations | Rights metadata, permission evidence, expiry automation |
| Editorial bottleneck | District batches, standard/flagship depth levels, queue metrics |
| Search misses Telugu/transliteration | Alternate-name model, Telugu index, trigram search, zero-result review |
| Map performance | Simplified geometry, clustering, CDN caching, payload budgets |
| Premature microservices | Modular monolith with explicit domain boundaries |
| Uncontrolled public submissions | Suggestions only, rate limits, review before change |

---

## 28. Production Release Checklist

Product:

- all public routes complete;
- no P0 or P1 defects;
- direct links and browser history work;
- no overlap at 360 x 800, 768 x 1024, 826 x 768, 1024 x 768, and 1440 x 900;
- map remains usable without precise pointer input;
- empty, loading, error, stale, disputed, and offline-map states exist.

Content:

- 75 profiles pass admission;
- 10 flagship profiles pass deep review;
- 3 routes pass review;
- all districts represented;
- coverage language approved;
- methodology published;
- correction policy published.

Security:

- threat model reviewed;
- role matrix tested;
- admin MFA enforced;
- CSP enabled;
- upload scanning enabled;
- secrets scan clean;
- dependency scan reviewed;
- rate limits active;
- backup and restore demonstrated.

Accessibility:

- WCAG 2.2 AA review complete;
- keyboard walkthrough complete;
- screen-reader flows complete;
- reduced-motion mode complete;
- contrast complete;
- map alternatives complete.

Operations:

- dashboards active;
- alerts routed;
- runbooks published;
- rollback rehearsed;
- database restore rehearsed;
- on-call owner assigned;
- correction queue owner assigned;
- rights-expiry owner assigned.

Legal and policy:

- working name cleared or replaced;
- privacy policy published;
- terms published;
- image rights verified;
- boundary-data license attribution published;
- source citation policy approved.

---

## 29. Acceptance Criteria

The Andhra Pradesh application is complete for public beta only when:

1. Visitors can navigate from state to district to temple through the map and accessible lists.
2. Every public state is represented by a canonical URL.
3. The 26 district geometries render with counts matching published API data.
4. Search works across English, Telugu, alternate names, localities, and traditions.
5. Filters update map, markers, temple rail, and results consistently.
6. Saved places persist locally without requiring an account.
7. Language switching preserves navigation and interaction state.
8. Temple history keeps record, interpretation, and oral tradition distinct.
9. Visit data exposes source and freshness.
10. Unknown or stale timing data is never presented as current fact.
11. Every public factual claim is traceable to editorial evidence.
12. Every published image has rights metadata and alt text.
13. Editors can create, review, fact-check, publish, correct, and audit records.
14. Unauthorized users cannot publish or escalate their role.
15. Direct temple pages remain useful when the interactive map fails.
16. The UI passes the defined responsive, accessibility, security, and performance gates.
17. Public copy never claims complete temple coverage.
18. A second state can be configured without changing Andhra Pradesh-specific application code.

---

## 30. Deferred Capabilities

These capabilities require a separate approved specification:

- public user accounts and cross-device saved places;
- verified temple-management accounts;
- community contributions beyond correction suggestions;
- offline mobile app;
- itinerary optimization;
- live crowd or queue information;
- booking, donations, or commerce;
- audio guides;
- 3D temple models;
- public API keys;
- academic data exports;
- AI-assisted editorial drafting.

AI-assisted drafting, if later considered, must:

- operate only on admitted sources;
- preserve claim citations;
- never publish automatically;
- expose generated text to editorial review;
- log model and prompt provenance;
- pass a separate safety and accuracy review.

---

## 31. Handoff Contract

Implementation work must use this specification as the product authority.

When a conflict appears:

1. public source honesty and evidence gates take priority;
2. accessibility takes priority over visual effect;
3. current-data uncertainty takes priority over convenience;
4. canonical URL behavior takes priority over drawer-only behavior;
5. the fixed choropleth semantics take priority over decorative color;
6. a narrower working release takes priority over speculative capability.

Implementation must stop and request a product decision when:

- a required source or boundary license is unavailable;
- a major stack substitution is proposed;
- a public factual field cannot be represented without losing provenance;
- a feature would require public identity or payment data;
- a state-specific exception would fork the shared domain model;
- the name cannot be cleared for intended use.

No implementation agent may:

- invent production temple facts;
- convert illustrative mock content into published content;
- infer authoritative timings;
- auto-publish imported or generated records;
- weaken evidence, rights, security, or accessibility gates to meet a date.

---

## Appendix A: Public Temple Summary Contract

```json
{
  "id": "0199e0d2-0000-7000-8000-000000000001",
  "slug": "example-temple",
  "name": {
    "primary": "Example Temple",
    "local": "ఉదాహరణ ఆలయం"
  },
  "district": {
    "id": "0199e0d2-0000-7000-8000-000000000002",
    "slug": "example-district",
    "name": "Example District",
    "localName": "ఉదాహరణ జిల్లా"
  },
  "locality": "Example locality",
  "tradition": "Shiva",
  "settings": ["Hill"],
  "location": {
    "latitude": 15.000000,
    "longitude": 79.000000,
    "accuracy": "site_centroid_verified"
  },
  "thumbnail": {
    "url": "/media/example-640.webp",
    "width": 640,
    "height": 426,
    "alt": "Exterior view of Example Temple"
  },
  "scheduleStatus": "verified",
  "sourceStatus": "reviewed",
  "saved": false,
  "canonicalUrl": "/andhra-pradesh/temples/example-temple"
}
```

## Appendix B: Public Temple Detail Contract

```json
{
  "id": "uuid",
  "slug": "example-temple",
  "revisionId": "uuid",
  "locale": "en",
  "name": {
    "primary": "Example Temple",
    "local": "ఉదాహరణ ఆలయం",
    "alternates": []
  },
  "state": {},
  "district": {},
  "locality": {},
  "traditions": [],
  "settings": [],
  "overview": {},
  "claims": [],
  "specialities": [],
  "practices": [],
  "schedule": null,
  "visit": {},
  "festivals": [],
  "facilities": [],
  "media": [],
  "sources": [],
  "sourceStatus": {
    "status": "reviewed",
    "lastReviewedAt": "2026-08-31T00:00:00Z",
    "reviewNote": null
  },
  "relatedRoutes": [],
  "publishedAt": "2026-08-31T00:00:00Z",
  "updatedAt": "2026-08-31T00:00:00Z"
}
```

## Appendix C: Filter Query Contract

```text
?tradition=shiva,vishnu
&setting=hill,forest
&facility=annadanam,accommodation
&district=tirupati
&locale=en
```

Semantics:

- comma-separated values within a field are OR;
- separate fields are AND;
- unsupported values return `400`;
- empty values are ignored;
- canonical ordering is alphabetical for stable shared URLs.

## Appendix D: Editorial Review Decision

```json
{
  "recordId": "uuid",
  "revisionId": "uuid",
  "stage": "fact_check",
  "decision": "approved",
  "reason": "Claims and visit fields checked against linked sources.",
  "blockingIssues": [],
  "reviewedAt": "2026-08-31T00:00:00Z"
}
```

## Appendix E: Public Source Status Labels

| Internal state | Public label |
|---|---|
| Reviewed with current sources | `Sources reviewed` |
| Historical sources reviewed, visit data stale | `History reviewed; visit information needs refresh` |
| Oral tradition only | `Oral tradition; independent historical verification not available` |
| Disputed | `Sources disagree; see history notes` |
| Timings unknown | `Timings not yet verified` |
| Approximate location | `Approximate map location` |


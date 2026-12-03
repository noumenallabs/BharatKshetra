# 04 — Product, Idea & Content Strategy Enhancements

## Core Thesis Assessment

**What makes Bharat Kshetra genuinely differentiated:**  
Treating **epistemic provenance** as a first-class UI primitive—explicitly separating *epigraphical inscriptions*, *scholarly interpretation*, *living ritual / sthala purana*, and *practical visit guidance* on a spatial atlas—solves a real gap between chaotic Google Maps listings, uneven Wikipedia articles, and unreadable ASI PDFs.

**The strategic risk today:**  
The codebase is trying to be **three conflicting products at once**:
1. A **20,000-pin pan-India automated OSM/Wikidata aggregator** (`src/lib/editorial/auto-admission.ts`)
2. A **high-rigor epigraphical & scholarly archive** (`docs/editorial/content-admission.md`)
3. A **practical pilgrim trip planner** (darshan timings, dress codes, accessibility, annadanam, sacred circuits)

Auto-publishing thousands of thin OSM pins ("name + coordinates only, history not yet verified") actively dilutes the trust and craft that distinguish Bharat Kshetra from Google Maps.

---

## P2 Strategic & Content Enhancements

### 4.1 Narrow the Launch Wedge: Depth in Andhra Pradesh Over Breadth Across India
- **Problem:** The homepage announces *"Pan-India Sacred Shrines"* with a 37-chip State/UT bar, while curated depth exists only for Andhra Pradesh (and non-AP routes currently break).
- **Recommendation:**
  - Pause pan-India auto-admission of `community_attributed` bare pins until the flagship editorial experience is undeniable.
  - Own **Andhra Pradesh** (75–100 deeply documented temples) organized around **3–5 iconic, shareable pilgrimage circuits** (e.g., *Pancharama Kshetras*, *Nava Narasimha / Ahobilam*, *Saptagiri & Rayalaseema*, *Konaseema & Godavari Delta*, *Kalinga Coast*).
  - Expand state-by-state only when a state meets a clear quality bar (verified districts, native script/language support, real photography, and at least one complete circuit).

### 4.2 Fix Seed & Editorial Ledger Data Integrity
- **Where:** `src/data/temples.ts`, `docs/editorial/launch-content-ledger.csv`
- **Concrete issues found:**
  - **Misleading image attribution:** Every entry in `src/data/temples.ts` points to `/images/temple-placeholder.svg` while declaring `credit: "Wikimedia Commons / CC BY-SA 4.0"`.
  - **Off-brand ratings:** `src/data/temples.ts` includes Yelp-style `rating: 5.0` / `4.9` / `4.8` fields on sacred temples, which clashes with an evidence-governed cultural atlas.
  - **District misassignments (post-2022 AP reorganization):** `src/data/temples.ts` assigns Amaravati (`amaravati-amareswara-temple`) to `bapatla` instead of `palnadu`, and Draksharamam (`draksharamam-bhimeswara-temple`) to `kakinada` instead of `konaseema` (whereas `launch-content-ledger.csv` maps both correctly).
  - **Uniform synthetic ledger metadata:** All 78 rows in `docs/editorial/launch-content-ledger.csv` have `tradition = other`, `evidence_level = A`, and `reviewed_by = Prof. P. Venkateswarlu`.
- **Recommendation:**
  - Replace placeholder SVGs with real, license-verified Wikimedia Commons / ASI / original photographs (with real author, license, and source URL per asset) or render an honest typographic/architectural card without fake CC credits.
  - Remove `rating` from the temple domain model entirely.
  - Reconcile district assignments across all seed files against the official post-2022 26-district Andhra Pradesh boundaries.
  - Populate real `tradition` classifications (`shaiva`, `vaishnava`, `shakta`, `kaumara`, `ganapatya`, `saura`) and honest mixed evidence levels (`A`–`D`) per claim rather than uniform `Level A`.

### 4.3 Separate Slow-Changing History From Fast-Changing Visit Logistics
- **Problem:** Epigraphical records and architectural history stay valid for decades; **darshan timings, dress codes, sparsha darshan rules, and festival dates** change frequently. Showing stale or guessed timings breaks pilgrim trust immediately.
- **Recommendation:**
  - Make **historical/epigraphical depth** the authoritative core.
  - For visit logistics:
    - Display explicit **"Last verified"** dates and auto-downgrade to *"Timings unverified"* after 90 days (enforcing `content-admission.md` strictly—never synthesizing defaults).
    - Link prominently to official Devasthanam / AP Endowments (`tms.ap.gov.in`, `ttdevasthanams.ap.gov.in`) booking & schedule pages for live darshan hours.
    - Add lightweight structured field-report cards ("Were timings accurate today? Yes / Changed") to build a low-friction freshness loop without allowing anonymous delisting.

### 4.4 Design for India's Real Field Conditions (Mobile, Vernacular, Offline)
- **Mobile & patchy connectivity:** Pilgrims check temple info in hill/forest/rural areas (Srisailam, Ahobilam, Tirumala ghats, Konaseema) on mid/low-end Android devices over inconsistent 4G.
  - Make server-rendered temple and circuit pages fast, lightweight, and readable without WebGL.
  - Consider a **PWA / offline district & circuit pack** (lightweight JSON + cached pages) before investing in heavy 3D/vector tile infrastructure.
- **Vernacular authenticity:** Deepen Telugu (`te`) parity across claims, inscriptions, and UI first (fixing any untranslated English fallbacks in `temple-view.tsx` and `atlas-shell.tsx`), and establish a clean locale architecture before adding Tamil, Kannada, Malayalam, Hindi, or Sanskrit/IAST transliteration.

### 4.5 Build Retention Around Shareable Circuits & "Kshetra Passport"
- **Problem:** Single-temple lookups are one-off search visits (hard to retain against Wikipedia/Google Maps).
- **Recommendation:** Lean into **multi-temple pilgrimage planning**—curated circuits with realistic driving order, festival-season windows (e.g., Kartika Masam, Maha Shivaratri, Chandanotsavam), printable/WhatsApp-shareable itinerary summaries, and personal saved/visited lists synced cleanly across devices.

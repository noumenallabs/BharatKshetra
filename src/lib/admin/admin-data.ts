/**
 * Admin Data — decoupled seed stubs.
 *
 * Wave 3 Track 3B — surgical decoupling — mock dataset decoupled (see mock_temples.ts original).
 * `ADDITIONAL_TEMPLES` is now an empty stub (see below). `INITIAL_TEMPLES`
 * currently exposes only the 6 hand-curated `FLAGSHIP_TEMPLES`. `INITIAL_*`
 * exports (districts, routes, sources, corrections, audit, media) are retained
 * as DB-seed fallbacks until the Kysely migration lands.
 *
 * ── Next PR — Full Kysely migration: `admin_catalog_service` ────────────
 * Goal: Remove all hard-coded temple/district seed arrays and serve admin
 * data exclusively via Kysely/Postgres (mirroring `public-catalog-service.ts`).
 *
 * Steps:
 *  1. Create `src/lib/services/admin_catalog_service.ts`:
 *     - `getDb()`-backed Kysely service (like `public-catalog-service.ts`).
 *     - Admin-scoped methods: `listTemples(filters, { includeDrafts })`,
 *       `getTempleById/Slug`, `listDistricts`, `listRoutes`, `listSources`,
 *       `listCorrections`, `listAuditEvents`, `listMedia` — with role checks
 *       and status-aware queries (`published`/`draft`/`review`/etc.).
 *     - Reuse `templeRepository` / `geographyRepository` where possible; add
 *       admin-only joins (e.g. `record_revisions`, `sources`).
 *  2. Wire `src/lib/admin/admin-context.tsx` (612 lines) to the service via
 *     server actions / React Query instead of importing `INITIAL_*`.
 *  3. Seed parity: ensure `src/lib/db/seed.ts` inserts `states`,
 *     `boundary_versions`, `traditions`, `settings`, `admin_roles`, `sources`,
 *     and `ap-districts.geojson`; then seed the 6 `FLAGSHIP_TEMPLES` and
 *     `INITIAL_DISTRICTS` into `districts`/`temples` tables so DB matches
 *     current stubs.
 *  4. Delete this file's stub data (retain interfaces) once DB is authoritative.
 *  5. Verify: `pnpm tsc --noEmit`, `pnpm lint`, and admin-context integration
 *     tests.
 *
 * Previous dependency: `ALL MOCK TEMPLES` (`src/lib/data/mock_temples.ts [original — now decoupled]` module) —
 * deleted last after search + admin detox (see Wave 3 Execution Order).
 */

export interface AdminTemple {
  id: string;
  slug: string;
  name: { en: string; te: string };
  locality: { en: string; te: string };
  primaryDeity: string;
  deityTe?: string;
  complexType: string;
  tradition: string;
  traditionTe?: string;
  dynasty: string;
  architectureStyle: string;
  century: string;
  centuryCe: number;
  districtSlug: string;
  districtName: string;
  districtNameTe?: string;
  stateSlug: string;
  setting:
    | "Hill"
    | "River"
    | "Coast"
    | "Town"
    | "Forest"
    | "Cave"
    | "Island"
    | "Rural";
  settingIcon:
    "mountain" | "waves" | "building-2" | "trees" | "landmark" | "compass";
  coordinates: { lat: number; lng: number };
  sthalaPurana: string;
  sthalaPuranaTe?: string;
  sthalaVriksha?: string;
  sacredTirtha?: string;
  overview: string;
  overviewTe?: string;
  architecturalHighlights: string[];
  epigraphicalRecords: Array<{
    inscriptionId: string;
    ruler: string;
    dynasty?: string;
    year: string;
    centuryCe?: number;
    language?: string;
    summary: string;
    sourceReference?: string;
  }>;
  festivals: Array<{
    name: string;
    nameTe?: string;
    tithiOrMonth: string;
    description: string;
    significance?: string;
  }>;
  logistics: {
    dressCode: string;
    timings: string;
    morning?: string;
    evening?: string;
    nearestRail: string;
    nearestAirport: string;
    accommodationAvailable: boolean;
    annadanamAvailable?: boolean;
    stepFreeApproach?: boolean;
    photographyPolicy?: string;
    contactPhone?: string;
    website?: string;
  };
  sources: string[];
  status:
    | "published"
    | "draft"
    | "review"
    | "needs_sources"
    | "ready_to_publish"
    | "archived";
  prominence: "flagship" | "standard";
  evidenceTier?: "source_attributed" | "community_attributed" | "governed";
  autoAdmittedAt?: string;
  images: Array<{
    url: string;
    caption: string;
    credit: string;
    isPrimary?: boolean;
  }>;
  tags: string[];
  rating?: number;
  isFeatured?: boolean;
  updatedAt: string;
}

export interface AdminDistrict {
  id: string;
  code: string;
  slug: string;
  name: { en: string; te: string };
  stateSlug: string;
  headquarters: string;
  geographicalRegion: string;
  rivers: string[];
  culturalSummary: string;
  culturalSummaryTe?: string;
  historicalSignificance: string;
  templeCount: number;
  coordinates: { lat: number; lng: number; zoom?: number };
  status: "active" | "draft" | "archived";
  updatedAt: string;
}

export interface RouteWaypoint {
  templeId: string;
  templeSlug: string;
  templeName: { en: string; te: string };
  districtName?: string;
  order: number;
  recommendedStay: string;
  coordinates?: { lat: number; lng: number };
  notes?: string;
}

export interface AdminPilgrimageRoute {
  id: string;
  slug: string;
  title: { en: string; te: string };
  description: string;
  descriptionTe?: string;
  theme: string;
  geographicSpan: string;
  waypoints: RouteWaypoint[];
  totalDistanceKm: number;
  estimatedDays: number;
  transportAdvice?: string;
  status: "published" | "draft" | "archived";
  isFeatured?: boolean;
  updatedAt: string;
}

export interface AdminSourceCitation {
  id: string;
  title: string;
  authorOrInscriber: string;
  type:
    | "epigraphical"
    | "literary"
    | "gazetteer"
    | "field_survey"
    | "scholarly_work"
    | "official";
  yearOrPeriod: string;
  referenceNumber: string;
  excerpt: string;
  url?: string;
  qualityLevel: "A" | "B" | "C" | "D";
  templeCount?: number;
  updatedAt: string;
}

export interface AdminCorrectionSubmission {
  id: string;
  templeId: string;
  templeSlug: string;
  templeName: string;
  submittedBy: string;
  email: string;
  category:
    | "sthala_purana"
    | "epigraphy"
    | "logistics"
    | "architecture"
    | "coordinates"
    | "other";
  proposedChanges: string;
  currentValue?: string;
  sourceReferences?: string;
  status: "pending" | "approved" | "rejected" | "in_review";
  adminNotes?: string;
  rejectionReason?: string;
  requiresEditorHandoff?: boolean;
  editorTab?:
    "general" | "purana" | "architecture" | "epigraphy" | "logistics" | "media";
  editorHref?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminAuditEvent {
  id: string;
  timestamp: string;
  actor: { name: string; email: string; role: string };
  action:
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "PUBLISH"
    | "UNPUBLISH"
    | "APPROVE_CORRECTION"
    | "REJECT_CORRECTION"
    | "STATUS_CHANGE";
  entityType:
    "temple" | "district" | "route" | "source" | "correction" | "media";
  entityId: string;
  entityName: string;
  summary: string;
  diffBefore?: unknown;
  diffAfter?: unknown;
  ipAddress?: string;
}

export interface AdminMediaItem {
  id: string;
  title: string;
  url: string;
  type: "photo" | "floor_plan" | "inscription_photo" | "diagram";
  templeId?: string;
  templeName?: string;
  districtSlug?: string;
  license: string;
  credit: string;
  altTextEn: string;
  altTextTe?: string;
  caption?: string;
  tags: string[];
  width?: number;
  height?: number;
  bytes?: number;
  moderationStatus: "approved" | "pending" | "rejected";
  createdAt: string;
}

// ── INITIAL DATA SETS ──────────────────────────────────────────────────────────

export const INITIAL_DISTRICTS: AdminDistrict[] = [
  {
    id: "dist-srk",
    code: "SRK",
    slug: "srikakulam",
    name: { en: "Srikakulam", te: "శ్రీకాకుళం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Srikakulam",
    geographicalRegion: "Uttarandhra",
    rivers: ["Nagavali", "Vamsadhara", "Suvarnamukhi", "Vegavathi"],
    culturalSummary:
      "Cradle of ancient Kalinga culture, renowned for the Sun Temple at Arasavalli and Srikurmam Kurmanatha temple, rich Buddhist archaeological sites at Salihundam, and historic brass metallurgy traditions.",
    culturalSummaryTe:
      "ప్రాచీన కళింగ సంస్కృతికి నిలయం. అరసవల్లి సూర్య దేవాలయం, శ్రీకూర్మం కూర్మనాథ స్వామి ఆలయం మరియు శాలిహుండం బౌద్ధ క్షేత్రాలకు ప్రసిద్ధి.",
    historicalSignificance:
      "Eastern Ganga dynasty heartland and pivotal node of the ancient maritime Kalinga trade empire.",
    templeCount: 3,
    coordinates: { lat: 18.2969, lng: 83.8967, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-vzm",
    code: "VZM",
    slug: "vizianagaram",
    name: { en: "Vizianagaram", te: "విజయనగరం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Vizianagaram",
    geographicalRegion: "Uttarandhra",
    rivers: ["Nagavali", "Gosthani", "Champavathi", "Vegavathi"],
    culturalSummary:
      "City of music and scholarly patronage, home to the sacred Pydithalli Ammavaru Sirimanotsavam festival and historic Gajapati fortifications.",
    culturalSummaryTe:
      "సంగీత, సాహిత్య కళల రాజధాని. పైడితల్లి అమ్మవారి సిరిమానోత్సవం మరియు గజపతుల కోటకు ప్రసిద్ధి.",
    historicalSignificance:
      "Seat of the Vizianagaram Gajapati Rajas and vital cultural patron of classical Carnatic vocal and instrumental music.",
    templeCount: 2,
    coordinates: { lat: 18.1067, lng: 83.3956, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-psp",
    code: "PSP",
    slug: "parvathipuram-manyam",
    name: { en: "Parvathipuram Manyam", te: "పార్వతీపురం మన్యం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Parvathipuram",
    geographicalRegion: "Uttarandhra",
    rivers: ["Nagavali", "Suvarnamukhi", "Vegavathi", "Gomukhi"],
    culturalSummary:
      "Dense Eastern Ghats forested terrain harboring ancient tribal shrine traditions, sacred mountain groves, and colonial heritage sites.",
    culturalSummaryTe:
      "తూర్పు కనుమల అటవీ ప్రాంతం, గిరిజన సాంప్రదాయాలు మరియు పవిత్ర క్షేత్రాలకు నిలయం.",
    historicalSignificance:
      "Historic tribal chieftaincies and agency settlements preserving unique forest devalaya customs.",
    templeCount: 1,
    coordinates: { lat: 18.7842, lng: 83.4257, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-asr",
    code: "ASR",
    slug: "alluri-sitarama-raju",
    name: { en: "Alluri Sitarama Raju", te: "అల్లూరి సీతారామరాజు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Paderu",
    geographicalRegion: "Uttarandhra",
    rivers: ["Godavari", "Sabari", "Sileru", "Machkund"],
    culturalSummary:
      "Highland agency territory spanning the legendary Araku Valley, Borra Caves, and sacred tribal river confluence shrines.",
    culturalSummaryTe:
      "అరకు లోయ, బొర్రా గుహలు మరియు పవిత్ర నదీ సంగమాలతో కూడిన మన్యం ప్రాంతం.",
    historicalSignificance:
      "Center of historic tribal uprisings and mountain sacred geography.",
    templeCount: 1,
    coordinates: { lat: 17.7377, lng: 82.034, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-vsk",
    code: "VSK",
    slug: "visakhapatnam",
    name: { en: "Visakhapatnam", te: "విశాఖపట్నం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Visakhapatnam",
    geographicalRegion: "Uttarandhra",
    rivers: ["Gosthani", "Meghadrigedda", "Gambhiramgedda"],
    culturalSummary:
      "Port jewel featuring the famous hill fortress temple of Varaha Lakshmi Narasimha Swamy at Simhachalam and ancient coastal Buddhist viharas.",
    culturalSummaryTe:
      "సింహాచల వరాహ లక్ష్మీ నరసింహ స్వామి పుణ్యక్షేత్రం మరియు తొట్లకొండ, బావికొండ బౌద్ధ క్షేత్రాల నగరం.",
    historicalSignificance:
      "Major medieval Eastern Ganga temple site with over 500 preserved epigraphs.",
    templeCount: 5,
    coordinates: { lat: 17.6868, lng: 83.2185, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-akp",
    code: "AKP",
    slug: "anakapalli",
    name: { en: "Anakapalli", te: "అనకాపల్లి" },
    stateSlug: "andhra-pradesh",
    headquarters: "Anakapalli",
    geographicalRegion: "Uttarandhra",
    rivers: ["Sarada", "Varaha"],
    culturalSummary:
      "Famed for the Bojjannakonda rock-cut monolithic Buddhist stupa complex and the revered Nookambika Ammavaru temple.",
    culturalSummaryTe:
      "బొజ్జన్నకొండ బౌద్ధ గుహలు మరియు ప్రసిద్ధ నూకాంబిక అమ్మవారి ఆలయాల కేంద్రం.",
    historicalSignificance:
      "Early historic monastic rock-cut architecture dating from the 3rd century BCE to 7th century CE.",
    templeCount: 2,
    coordinates: { lat: 17.6913, lng: 83.0039, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-kkd",
    code: "KKD",
    slug: "kakinada",
    name: { en: "Kakinada", te: "కాకినాడ" },
    stateSlug: "andhra-pradesh",
    headquarters: "Kakinada",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Coringa", "Gaderu"],
    culturalSummary:
      "Home to the glorious Pancharama Kshetra of Kumararama Bhimeswara at Samalkota, Pithapuram Kukkuteswara Temple (Pada Gaya), and pristine Coringa mangroves.",
    culturalSummaryTe:
      "సామర్లకోట కుమారరామ భీమేశ్వర పంచారామ క్షేత్రం మరియు పిఠాపురం కుక్కుటేశ్వర పాదగయ క్షేత్రం.",
    historicalSignificance:
      "Eastern Chalukyan imperial architecture center with monumental two-storeyed sanctums.",
    templeCount: 4,
    coordinates: { lat: 16.9891, lng: 82.2475, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-eg",
    code: "EG",
    slug: "east-godavari",
    name: { en: "East Godavari", te: "తూర్పు గోదావరి" },
    stateSlug: "andhra-pradesh",
    headquarters: "Rajahmundry",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari"],
    culturalSummary:
      "Cultural capital on the Akhanda Godavari banks, birthplace of the Telugu language epic tradition by Adikavi Nannaya, and sacred Pushkar ghats.",
    culturalSummaryTe:
      "తెలుగు సంస్కృతి, సాహిత్య రాజధాని రాజమహేంద్రవరం. గోదావరి పుష్కర ఘాట్లు మరియు చారిత్రక కోటిలింగేశ్వర ఆలయం.",
    historicalSignificance:
      "Rajahmundry was the imperial capital of the Eastern Chalukyas under Rajaraja Narendra.",
    templeCount: 3,
    coordinates: { lat: 16.8073, lng: 81.8537, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-kon",
    code: "KON",
    slug: "konaseema",
    name: { en: "Konaseema", te: "డాక్టర్ బి.ఆర్. అంబేద్కర్ కోనసీమ" },
    stateSlug: "andhra-pradesh",
    headquarters: "Amalapuram",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Vasishta", "Vainateya", "Gautami"],
    culturalSummary:
      "Sacred delta country hosting the foremost Pancharama Daksharama Bhimeswara Temple (Draksharamam) and Antarvedi Sri Lakshmi Narasimha Swamy temple at the ocean confluence.",
    culturalSummaryTe:
      "దక్షవాటిక ద్రాక్షారామ భీమేశ్వర క్షేత్రం మరియు సముద్ర సంగమ అంతర్వేది లక్ష్మీ నరసింహ స్వామి ఆలయాలు.",
    historicalSignificance:
      "Ancient Draksharamam served as the 'Trilinga' boundary marker of the Telugu land.",
    templeCount: 4,
    coordinates: { lat: 16.5784, lng: 82.0075, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-elr",
    code: "ELR",
    slug: "eluru",
    name: { en: "Eluru", te: "ఏలూరు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Eluru",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Tammileru", "Yerrakaluva", "Godavari"],
    culturalSummary:
      "Famed for the ancient hill shrine of Dwaraka Tirumala (Chinna Tirupati) and the vast Kolleru lake bird sanctuary wetlands.",
    culturalSummaryTe:
      "ద్వారకా తిరుమల చిన వేంకటేశ్వర స్వామి పుణ్యక్షేత్రం మరియు కొల్లేరు సరస్సు.",
    historicalSignificance:
      "Historic Buddhist vihara caves at Guntupalli dating to the 2nd century BCE.",
    templeCount: 2,
    coordinates: { lat: 16.7107, lng: 81.0952, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-wg",
    code: "WG",
    slug: "west-godavari",
    name: { en: "West Godavari", te: "పశ్చిమ గోదావరి" },
    stateSlug: "andhra-pradesh",
    headquarters: "Bhimavaram",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Godavari", "Gosthani", "Nakkala"],
    culturalSummary:
      "Heart of the Godavari agricultural plains, harboring the Somarama Pancharama temple at Bhimavaram and Ksheerarama Pancharama at Palakollu.",
    culturalSummaryTe:
      "భీమవరం సోమారామం మరియు పాలకొల్లు క్షీరారామ పంచారామ క్షేత్రాలు.",
    historicalSignificance:
      "Eastern Chalukyan structural temple tradition boasting towering white vimanas and deep tanks.",
    templeCount: 3,
    coordinates: { lat: 16.5784, lng: 81.3687, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ntr",
    code: "NTR",
    slug: "ntr",
    name: { en: "NTR", te: "ఎన్టీఆర్" },
    stateSlug: "andhra-pradesh",
    headquarters: "Vijayawada",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Budameru"],
    culturalSummary:
      "Major cultural crossroads anchored by the Kanaka Durga Temple atop Indrakeeladri hill on the sacred Krishna river and the rock-cut Moghalrajpuram and Undavalli caves.",
    culturalSummaryTe:
      "ఇంద్రకీలాద్రి కనకదుర్గమ్మ ఆలయం, మొగల్రాజపురం గుహలు మరియు కృష్ణా నదీ తీరం.",
    historicalSignificance:
      "Epic Mahishamardini tirtha praised in the Devi Bhagavata and celebrated Vijayanagara inscriptions.",
    templeCount: 4,
    coordinates: { lat: 16.5667, lng: 80.6167, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-krs",
    code: "KRS",
    slug: "krishna",
    name: { en: "Krishna", te: "కృష్ణా" },
    stateSlug: "andhra-pradesh",
    headquarters: "Machilipatnam",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna"],
    culturalSummary:
      "Historic maritime coast harboring the ancient coastal temple town of Srikakulam (Andhra Mahavishnu Temple) and the Kuchipudi dance birthplace village of Movva.",
    culturalSummaryTe:
      "ఆంధ్ర మహావిష్ణువు ఆలయం (శ్రీకాకుళం), కూచిపూడి నృత్య జన్మస్థలం మరియు మచిలీపట్నం తీరం.",
    historicalSignificance:
      "Andhra Mahavishnu temple inspired Krishnadevaraya to compose his Telugu masterpiece Amuktamalyada.",
    templeCount: 3,
    coordinates: { lat: 16.1167, lng: 81.0333, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-plr",
    code: "PLR",
    slug: "palnadu",
    name: { en: "Palnadu", te: "పల్నాడు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Narasaraopet",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Chandra Vanka", "Naguleru"],
    culturalSummary:
      "Land of martial heritage and historic hero shrines, featuring the Amaravati Amararama Pancharama on Krishna river and Kotappakonda Trikoteswara Swamy hill temple.",
    culturalSummaryTe:
      "అమరావతి అమరారామ పంచారామ క్షేత్రం మరియు కోటప్పకొండ త్రికోటేశ్వర స్వామి దేవస్థానం.",
    historicalSignificance:
      "Site of the historic 12th-century Battle of Palnadu celebrated in regional epics.",
    templeCount: 3,
    coordinates: { lat: 16.35, lng: 79.9333, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-gnt",
    code: "GNT",
    slug: "guntur",
    name: { en: "Guntur", te: "గుంటూరు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Guntur",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna"],
    culturalSummary:
      "Prominent region containing the sacred Panakala Narasimha Swamy hill temple at Mangalagiri and the historic Kondavidu fort ruins.",
    culturalSummaryTe:
      "మంగళగిరి పానకాల లక్ష్మీ నరసింహ స్వామి ఆలయం మరియు చారిత్రక కొండవీడు కోట.",
    historicalSignificance:
      "Satavahana and Ikshvaku classical heritage zone with unbroken worship continuity.",
    templeCount: 3,
    coordinates: { lat: 16.3007, lng: 80.4639, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-bpt",
    code: "BPT",
    slug: "bapatla",
    name: { en: "Bapatla", te: "బాపట్ల" },
    stateSlug: "andhra-pradesh",
    headquarters: "Bapatla",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Krishna", "Tungabhadra (Canal)", "Gundlakamma"],
    culturalSummary:
      "Coastal plains featuring the historic Bhavannarayana Swamy temple at Bapatla and coastal Suryalanka shores.",
    culturalSummaryTe:
      "బాపట్ల భావనారాయణ స్వామి ఆలయం మరియు సూర్యలంక తీర ప్రాంతం.",
    historicalSignificance:
      "Chola and Kakatiya epigraphs document flourishing temple endowments and trade routes.",
    templeCount: 2,
    coordinates: { lat: 15.9044, lng: 80.4676, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-pkm",
    code: "PKM",
    slug: "prakasam",
    name: { en: "Prakasam", te: "ప్రకాశం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Ongole",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Gundlakamma", "Musi", "Paleru"],
    culturalSummary:
      "Extensive district home to the ancient Tripurantakam temple (Eastern gateway of Srisailam) and historic Singarakonda Prasannanjaneya shrine.",
    culturalSummaryTe:
      "శ్రీశైల తూర్పు ద్వారము త్రిపురాంతకం మరియు సింగరకొండ ప్రసన్నాంజనేయ ఆలయం.",
    historicalSignificance:
      "Strategic borderland between Coastal Andhra and Rayalaseema governed by the Reddy Kings.",
    templeCount: 3,
    coordinates: { lat: 15.5, lng: 79.5, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-nlr",
    code: "NLR",
    slug: "nellore",
    name: {
      en: "Sri Potti Sriramulu Nellore",
      te: "శ్రీ పొట్టి శ్రీరాములు నెల్లూరు",
    },
    stateSlug: "andhra-pradesh",
    headquarters: "Nellore",
    geographicalRegion: "Coastal Andhra",
    rivers: ["Penna", "Swarnamukhi", "Kandaleru"],
    culturalSummary:
      "Penna river basin home to the Talpagiri Ranganatha Swamy Temple at Nellore and Jonnawada Kamakshi Mallikarjuna Temple.",
    culturalSummaryTe:
      "పెన్నా నదీ తీర తల్పగిరి రంగనాథ స్వామి ఆలయం మరియు జొన్నవాడ కామాక్షి అమ్మవారి దేవస్థానం.",
    historicalSignificance:
      "Seat of the Telugu Cholas; poet Tikkana Somayaji composed the Telugu Mahabharata here.",
    templeCount: 3,
    coordinates: { lat: 14.4426, lng: 79.9865, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-tpt",
    code: "TPT",
    slug: "tirupati",
    name: { en: "Tirupati", te: "తిరుపతి" },
    stateSlug: "andhra-pradesh",
    headquarters: "Tirupati",
    geographicalRegion: "Rayalaseema",
    rivers: ["Swarnamukhi", "Rallakalava"],
    culturalSummary:
      "World's pre-eminent pilgrimage epicenter comprising the sacred Seven Hills of Tirumala Sri Venkateswara Temple, Sri Kalahasteeswara (Vayu Lingam) Temple, and Padmavathi Ammavaru Temple at Tiruchanur.",
    culturalSummaryTe:
      "తిరుమల ఏడుకొండల వేంకటేశ్వర స్వామి దేవస్థానం, శ్రీకాళహస్తీశ్వర వాయు లింగ క్షేత్రం మరియు తిరుచానూరు పద్మావతి అమ్మవారి ఆలయం.",
    historicalSignificance:
      "Continuous royal patronage from Pallavas, Cholas, Pandyas, Vijayanagara Emperors, and Mysore Wodeyars.",
    templeCount: 10,
    coordinates: { lat: 13.6288, lng: 79.42, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ctr",
    code: "CTR",
    slug: "chittoor",
    name: { en: "Chittoor", te: "చిత్తూరు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Chittoor",
    geographicalRegion: "Rayalaseema",
    rivers: ["Ponnai", "Koundinya", "Kushasthali"],
    culturalSummary:
      "Southern border region featuring the famous Swayambhu Varasiddhi Vinayaka Temple at Kanipakam and the hill temples of Mogili and Boyakonda Gangamma.",
    culturalSummaryTe:
      "స్వయంభు వరసిద్ధి వినాయక క్షేత్రం కాణిపాకం మరియు బోయకొండ గంగమ్మ ఆలయం.",
    historicalSignificance:
      "Rich confluence of Chola Dravidian architecture and Vijayanagara mandapa craft.",
    templeCount: 4,
    coordinates: { lat: 13.2171, lng: 79.0373, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ann",
    code: "ANN",
    slug: "annamayya",
    name: { en: "Annamayya", te: "అన్నమయ్య" },
    stateSlug: "andhra-pradesh",
    headquarters: "Rayachoti",
    geographicalRegion: "Rayalaseema",
    rivers: ["Cheyyeru", "Bahuda", "Mandavya"],
    culturalSummary:
      "Named after saint-composer Tallapaka Annamacharya, featuring the ancient Sri Veerabhadra Swamy temple at Rayachoti and sacred Soumyanatha Swamy temple at Nandalur.",
    culturalSummaryTe:
      "తాళ్లపాక అన్నమాచార్యుల జన్మభూమి, రాయచోటి వీరభద్ర స్వామి ఆలయం మరియు నందలూరు సౌమ్యనాథ స్వామి ఆలయం.",
    historicalSignificance:
      "Epicenter of Telugu devotional music and medieval Chola epigraphical repositories.",
    templeCount: 3,
    coordinates: { lat: 13.975, lng: 78.75, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ysr",
    code: "YSR",
    slug: "ysr-kadapa",
    name: { en: "YSR Kadapa", te: "వైఎస్ఆర్ కడప" },
    stateSlug: "andhra-pradesh",
    headquarters: "Kadapa",
    geographicalRegion: "Rayalaseema",
    rivers: ["Penna", "Chitravathi", "Papagni", "Kunderu"],
    culturalSummary:
      "The traditional gateway (Gaddapa) to Tirumala, home to the architectural wonder of Vontimitta Kodandarama Swamy Temple, Devuni Kadapa, and the Gandikota gorge fortress temple.",
    culturalSummaryTe:
      "ఒంటిమిట్ట కోదండరామ స్వామి ఆలయం, దేవుని కడప మరియు గండికోట మాధవరాయ ఆలయం.",
    historicalSignificance:
      "Immortalized in the travels of Tavernier and documented across dozens of Vijayanagara rock inscriptions.",
    templeCount: 4,
    coordinates: { lat: 14.4674, lng: 78.8242, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ndl",
    code: "NDL",
    slug: "nandyal",
    name: { en: "Nandyal", te: "నంద్యాల" },
    stateSlug: "andhra-pradesh",
    headquarters: "Nandyal",
    geographicalRegion: "Rayalaseema",
    rivers: ["Krishna", "Kunderm", "Bhavanasi"],
    culturalSummary:
      "Holiest pilgrimage territory containing Srisailam Mallikarjuna Swamy (Jyotirlinga & Shakti Peetha), the Nava Narasimha sacred valley of Ahobilam, and Mahanandi.",
    culturalSummaryTe:
      "శ్రీశైలం మల్లికార్జున జ్యోతిర్లింగం, అహోబిలం నవ నరసింహ క్షేత్రం మరియు మహానంది.",
    historicalSignificance:
      "Ancient Kakatiya, Vijayanagara, and Reddy dynasty religious capital nested in the Nallamala forests.",
    templeCount: 5,
    coordinates: { lat: 15.4875, lng: 78.48, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-knl",
    code: "KNL",
    slug: "kurnool",
    name: { en: "Kurnool", te: "కర్నూలు" },
    stateSlug: "andhra-pradesh",
    headquarters: "Kurnool",
    geographicalRegion: "Rayalaseema",
    rivers: ["Tungabhadra", "Hundri", "Krishna"],
    culturalSummary:
      "Tungabhadra confluence territory featuring the mysterious growing Nandi of Yaganti Sri Uma Maheshwara temple, Orvakal rock formations, and Belum Caves.",
    culturalSummaryTe:
      "యాగంటి ఉమామహేశ్వర ఆలయం, బెలూం గుహలు మరియు తుంగభద్ర నదీ తీరం.",
    historicalSignificance:
      "Western Chalukya and Vijayanagara royal fortifications and cave temple traditions.",
    templeCount: 4,
    coordinates: { lat: 15.8222, lng: 78.035, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-atp",
    code: "ATP",
    slug: "anantapur",
    name: { en: "Anantapur", te: "అనంతపురం" },
    stateSlug: "andhra-pradesh",
    headquarters: "Anantapur",
    geographicalRegion: "Rayalaseema",
    rivers: ["Penna", "Chitravathi", "Hagari"],
    culturalSummary:
      "Abode of supreme Vijayanagara mural art and stone sculpting at Lepakshi Veerabhadra Temple (hanging pillar & monolithic Nandi) and Gooty hilltop fortress.",
    culturalSummaryTe:
      "లేపాక్షి వీరభద్ర స్వామి ఆలయం (వేలాడే స్తంభం), ఏకశిలా నంది మరియు గుత్తి కోట.",
    historicalSignificance:
      "Masterpiece of 16th-century Vijayanagara architectural artistry built by brothers Virupanna and Veeranna.",
    templeCount: 4,
    coordinates: { lat: 14.6819, lng: 77.6, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
  {
    id: "dist-ssn",
    code: "SSN",
    slug: "sri-sathya-sai",
    name: { en: "Sri Sathya Sai", te: "శ్రీ సత్యసాయి" },
    stateSlug: "andhra-pradesh",
    headquarters: "Puttaparthi",
    geographicalRegion: "Rayalaseema",
    rivers: ["Chitravathi", "Penna", "Kushavathi"],
    culturalSummary:
      "Spiritual oasis of Puttaparthi Prasanthi Nilayam, ancient Hemavathi Nolamba stone temples, and Penukonda royal fortress temples.",
    culturalSummaryTe:
      "పుట్టపర్తి ప్రశాంతి నిలయం, హేమావతి నోళంబ ఆలయాలు మరియు పెనుకొండ కోట ఆలయాలు.",
    historicalSignificance:
      "Penukonda served as the second capital of the Vijayanagara Empire after Hampi.",
    templeCount: 3,
    coordinates: { lat: 14.05, lng: 77.75, zoom: 9 },
    status: "active",
    updatedAt: "2026-08-30T10:00:00Z",
  },
];

const FLAGSHIP_TEMPLES: AdminTemple[] = [
  {
    id: "arasavalli-sun-temple",
    slug: "arasavalli-sun-temple",
    name: {
      en: "Arasavalli Sun Temple",
      te: "అరసవల్లి సూర్యనారాయణ స్వామి ఆలయం",
    },
    locality: { en: "Arasavalli, Srikakulam", te: "అరసవల్లి, శ్రీకాకుళం" },
    primaryDeity: "Sun",
    deityTe: "సూర్యనారాయణ స్వామి",
    complexType: "Standalone Temple Complex",
    tradition: "Saura / Smartha",
    traditionTe: "సౌర / స్మార్త",
    dynasty: "Eastern Ganga Dynasty",
    architectureStyle: "Kalinga Architecture",
    century: "7th Century CE",
    centuryCe: 650,
    districtSlug: "srikakulam",
    districtName: "Srikakulam",
    districtNameTe: "శ్రీకాకుళం",
    stateSlug: "andhra-pradesh",
    setting: "Town",
    settingIcon: "building-2",
    coordinates: { lat: 18.2969, lng: 83.8967 },
    sthalaPurana:
      "Built by King Devendra Varma of the Eastern Ganga dynasty after receiving a divine vision of Lord Surya. The temple sanctum is engineered so that twice a year during Ratha Saptami, early morning sun rays travel through the five entrance gateways and directly illuminate the feet of the black granite idol.",
    sthalaPuranaTe:
      "కళింగ రాజు దేవేంద్ర వర్మచే 7వ శతాబ్దంలో నిర్మించబడింది. రథసప్తమి రోజులలో సూర్యకిరణాలు నేరుగా గర్భగుడిలోని స్వామివారి పాదాలను తాకే విధంగా ఈ ఆలయం నిర్మించబడింది.",
    sthalaVriksha: "Arka (Calotropis gigantea)",
    sacredTirtha: "Surya Pushkarini (Indra Pushkarini)",
    overview:
      "One of the most ancient and surviving operational Sun temples in all of India. The idol of Surya stands over 5 feet tall carved from single black granite stone with five hoods of Adisesha and his consorts Usha, Chhaya, and Padmini.",
    overviewTe:
      "భారతదేశంలోని అత్యంత ప్రాచీన సూర్య దేవాలయాలలో ఒకటి. ఐదు అడుగుల నల్ల రాతి సూర్య విగ్రహం ఇక్కడ పూజలందుకుంటోంది.",
    architecturalHighlights: [
      "Kalinga-style Rekha Deula vimana tower",
      "Solar equinox light alignment through 5 gateways",
      "Monolithic 5-foot granite Murti with 7 horses chariot chariot relief",
      "Ancient Indra Pushkarini with stone stepped ghats",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "EI-XXVI-04",
        ruler: "Devendravarma IV",
        dynasty: "Eastern Ganga",
        year: "680 CE",
        centuryCe: 680,
        language: "Sanskrit in Proto-Telugu/Odia script",
        summary:
          "Grant of land in Erada village for daily offerings and oil lamps for Lord Padmapani Surya Narayana.",
        sourceReference: "Epigraphia Indica Vol XXVI, pp. 62-67",
      },
    ],
    festivals: [
      {
        name: "Ratha Saptami (Surya Jayanti)",
        nameTe: "రథసప్తమి",
        tithiOrMonth: "Magha Shukla Saptami (Jan-Feb)",
        description:
          "Massive annual congregation where hundreds of thousands witness the first sun rays illuminating the deity.",
        significance: "Solar new year transition celebration",
      },
      {
        name: "Kalyanotsavam",
        nameTe: "కళ్యాణోత్సవం",
        tithiOrMonth: "Chaitra Suddha Ekadasi (April)",
        description:
          "Celestial wedding festival of Lord Suryanarayana with consorts Usha and Chhaya.",
      },
    ],
    logistics: {
      dressCode:
        "Traditional Indian attire required for inner sanctum darshan (Dhoti/Kurta for men, Saree/Chudidar for women).",
      timings: "06:00 AM – 12:30 PM & 04:00 PM – 08:30 PM",
      morning: "06:00 AM – 12:30 PM",
      evening: "04:00 PM – 08:30 PM",
      nearestRail: "Srikakulam Road (Amadalavalasa) Railway Station - 13 km",
      nearestAirport: "Visakhapatnam International Airport (VTZ) - 105 km",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Strictly prohibited inside the sanctum sanctorum.",
    },
    sources: [
      "Epigraphia Indica Vol. XXVI",
      "Inscriptions of Andhra Pradesh - Srikakulam District (Archaeology Dept AP)",
      "Imperial Gazetteer of India, Madras Presidency",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Arasavalli Sun Temple Main Vimana Gateway",
        credit: "Archaeological Survey of India / Public Domain",
        isPrimary: true,
      },
    ],
    tags: [
      "Sun Temple",
      "Eastern Ganga",
      "Kalinga Architecture",
      "Ratha Saptami",
      "Solar Alignment",
    ],
    rating: 4.8,
    isFeatured: true,
    updatedAt: "2026-08-30T14:20:00Z",
  },
  {
    id: "simhachalam-varaha-lakshmi-narasimha-temple",
    slug: "simhachalam-varaha-lakshmi-narasimha-temple",
    name: {
      en: "Simhachalam Varaha Lakshmi Narasimha Temple",
      te: "సింహాచలం వరాహ లక్ష్మీ నరసింహ స్వామి ఆలయం",
    },
    locality: {
      en: "Simhachalam Hill, Visakhapatnam",
      te: "సింహాచలం కొండ, విశాఖపట్నం",
    },
    primaryDeity: "Narasimha",
    deityTe: "వరాహ లక్ష్మీ నరసింహ స్వామి",
    complexType: "Hill Fortress Temple Complex",
    tradition: "Vaishnava (Sri Vaishnava / Ramanuja Sampradaya)",
    traditionTe: "వైష్ణవ (శ్రీ వైష్ణవ)",
    dynasty: "Eastern Ganga / Gajapati",
    architectureStyle: "Kalinga & Dravidian Confluence",
    century: "11th Century CE",
    centuryCe: 1098,
    districtSlug: "visakhapatnam",
    districtName: "Visakhapatnam",
    districtNameTe: "విశాఖపట్నం",
    stateSlug: "andhra-pradesh",
    setting: "Hill",
    settingIcon: "mountain",
    coordinates: { lat: 17.7665, lng: 83.2506 },
    sthalaPurana:
      "Sacred hill where Lord Narasimha assumed the combined avatar form of Varaha (Boar) and Narasimha (Lion) to protect Bhakta Prahlada from the demon Hiranyakashipu. The sanctum idol is kept continuously coated with thick sandalwood paste (Chandana Lepana) throughout the year and unveiled only for 12 hours on Akshaya Tritiya during Chandanotsavam.",
    sthalaPuranaTe:
      "భక్త ప్రహ్లాదుని రక్షించడానికి విష్ణువు వరాహ మరియు నరసింహ అవతారాల కలయికగా వెలసిన దివ్యక్షేత్రం. ఏడాది పొడవునా చందన లేపనంతో ఉండి, అక్షయ తృతీయ నాడు మాత్రమే నిజరూప దర్శనం ఇస్తారు.",
    sthalaVriksha: "Punnaga Vriksha",
    sacredTirtha: "Gangadhara Theertham",
    overview:
      "Perched majestically at an elevation of 800 feet amidst lush Eastern Ghat hillscapes. Boasts over 500 ancient inscriptions detailing generous donations from Chola, Ganga, Reddi, and Vijayanagara monarchs, including Krishnadevaraya.",
    overviewTe:
      "విశాఖపట్నం సమీపంలోని సింహగిరిపై కొలువైన పురాతన వైష్ణవ దివ్యక్షేత్రం. 500కు పైగా చారిత్రక శాసనాలు ఇక్కడ లభించాయి.",
    architecturalHighlights: [
      "Ornate 96-pillared Kalyana Mandapam with intricate stone scrollwork",
      "Kalinga style pyramidal superstructure (Deula) with Dravidian inner mandapas",
      "Monolithic stone chariot with detailed wheels and horses",
      "Ancient stepped Gangadhara waterfall cascading down the hill",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "SII-VI-695",
        ruler: "Kulottunga Chola I",
        dynasty: "Chola",
        year: "1098 CE",
        centuryCe: 1098,
        language: "Tamil & Sanskrit in Grantha script",
        summary:
          "Records endowment of gold perpetual lamps by Senapati Karunakara Tondaiman.",
        sourceReference: "South Indian Inscriptions Vol VI, No. 695",
      },
      {
        inscriptionId: "SII-VI-694",
        ruler: "Sri Krishnadevaraya",
        dynasty: "Vijayanagara (Tuluva)",
        year: "1516 CE",
        centuryCe: 1516,
        language: "Telugu",
        summary:
          "Details Krishnadevaraya's visit with his queens Tirumala Devi and Chinna Devi after his Gajapati victory, donating a gem-encrusted necklace and two gold vessels.",
        sourceReference: "South Indian Inscriptions Vol VI, No. 694",
      },
    ],
    festivals: [
      {
        name: "Chandanotsavam (Nijarupa Darshanam)",
        nameTe: "చందనోత్సవం",
        tithiOrMonth: "Vaisakha Shukla Tritiya (Akshaya Tritiya)",
        description:
          "The sandalwood layer is stripped off at dawn, allowing devotees to behold the original deity form for just one day.",
        significance: "Highest pilgrimage peak with over 150,000 pilgrims",
      },
      {
        name: "Kalyanotsavam",
        nameTe: "కళ్యాణోత్సవం",
        tithiOrMonth: "Chaitra Suddha Ekadasi",
        description:
          "Grand temple car and float procession around the holy Pushkarini.",
      },
    ],
    logistics: {
      dressCode:
        "Traditional attire mandatory. Men must wear dhoti or pyjama with upper cloth; women saree or churidar.",
      timings: "05:00 AM – 09:00 PM (Break: 03:30 PM - 04:00 PM)",
      morning: "05:00 AM – 03:30 PM",
      evening: "04:00 PM – 09:00 PM",
      nearestRail:
        "Simhachalam Railway Station (5 km) / Visakhapatnam Junction (16 km)",
      nearestAirport: "Visakhapatnam International Airport (VTZ) - 14 km",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Prohibited inside the inner temple perimeter.",
    },
    sources: [
      "South Indian Inscriptions, Vol. VI (Archaeological Survey of India)",
      "Temple Inscriptions of Andhra Pradesh (State Archives)",
      "Epigraphia Carnatica Vol. XII",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Simhachalam Hill Temple Aerial View",
        credit: "Devasthanam Archives / CC BY-SA 4.0",
        isPrimary: true,
      },
    ],
    tags: [
      "Narasimha",
      "Simhachalam",
      "Chandanotsavam",
      "Krishnadevaraya Inscriptions",
      "Hill Temple",
    ],
    rating: 4.9,
    isFeatured: true,
    updatedAt: "2026-08-30T16:45:00Z",
  },
  {
    id: "draksharamam-bhimeswara-swamy-temple",
    slug: "draksharamam-bhimeswara-swamy-temple",
    name: {
      en: "Draksharamam Bhimeswara Swamy Temple",
      te: "ద్రాక్షారామం భీమేశ్వర స్వామి ఆలయం",
    },
    locality: {
      en: "Draksharamam, Konaseema",
      te: "ద్రాక్షారామం, డాక్టర్ బి.ఆర్. అంబేద్కర్ కోనసీమ",
    },
    primaryDeity: "Shiva",
    deityTe: "భీమేశ్వర స్వామి & మాణిక్యాంబ",
    complexType: "Pancharama & Shakti Peetha Complex",
    tradition: "Shaiva & Shakta Confluence",
    traditionTe: "శైవ & శాక్త",
    dynasty: "Eastern Chalukyas",
    architectureStyle: "Dravidian & Chalukyan Two-Tiered Style",
    century: "9th-10th Century CE",
    centuryCe: 892,
    districtSlug: "konaseema",
    districtName: "Konaseema",
    districtNameTe: "కోనసీమ",
    stateSlug: "andhra-pradesh",
    setting: "Town",
    settingIcon: "building-2",
    coordinates: { lat: 16.7933, lng: 82.0625 },
    sthalaPurana:
      "One of the five sacred Pancharama Kshetras and the 12th Ashta Dasha Shakti Peetha (Manikyamba Devi). The sacred Spatika Shiva Lingam rises 14 feet tall spanning two architectural floors; priests climb to the upper storey to perform abhisheka on the crest of the linga.",
    sthalaPuranaTe:
      "పంచారామాలలో ప్రముఖమైన క్షేత్రం మరియు అష్టాదశ శక్తి పీఠాలలో 12వ పీఠం. 14 అడుగుల ఎత్తైన స్ఫటిక లింగం రెండు అంతస్తుల వరకు వ్యాపించి ఉంటుంది.",
    sthalaVriksha: "Bilva & Kadamba",
    sacredTirtha: "Sapta Godavari Theertham",
    overview:
      "Known historically as 'Dakshina Kashi' and 'Daksha Vatika'. Regarded as one of the three foundational lingas forming the sacred boundary of 'Trilinga Desa' (Andhra). Houses over 380 major stone epigraphs spanning from Chalukya Bhima I (892-922 CE) to the Kakatiyas and Gajapatis.",
    overviewTe:
      "దక్షిణ కాశీగా ప్రసిద్ధి చెందిన పుణ్యక్షేత్రం. త్రిలింగ దేశ సరిహద్దు క్షేత్రాలలో ఒకటి. 380కి పైగా శాసనాలు ఇక్కడ ఉన్నాయి.",
    architecturalHighlights: [
      "Two-storeyed sanctum sanctorum housing the monumental 14-foot crystalline lingam",
      "Double-walled fortified stone prakara with four massive gopurams",
      "Sapta Godavari holy tank fed by mythical subterranean river channels",
      "Shrine of Goddess Manikyamba holding one of the 18 Shakti Peetha spots",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "SII-IV-1015",
        ruler: "Chalukya Bhima I",
        dynasty: "Eastern Chalukya",
        year: "892 CE",
        centuryCe: 892,
        language: "Sanskrit & Old Telugu",
        summary:
          "Foundation charter recording the construction of the Bhimeswara temple in Dakshatapovana by Maharaja Chalukya Bhima.",
        sourceReference: "South Indian Inscriptions Vol IV, No. 1015",
      },
      {
        inscriptionId: "SII-IV-1248",
        ruler: "Ganapati Deva",
        dynasty: "Kakatiya",
        year: "1235 CE",
        centuryCe: 1235,
        language: "Telugu",
        summary:
          "Endowment of lands and cows for perpetual ghee lamps by Kakatiya king Ganapatideva.",
        sourceReference: "South Indian Inscriptions Vol IV, No. 1248",
      },
    ],
    festivals: [
      {
        name: "Maha Shivaratri",
        nameTe: "మహా శివరాత్రి",
        tithiOrMonth: "Magha Bahula Chaturdasi (Feb-Mar)",
        description:
          "All-night continuous abhisheka and laksha bilvarchana pooja across the two floors.",
        significance: "Grandest annual festival",
      },
      {
        name: "Devi Navaratri (Sharad Navaratri)",
        nameTe: "శరన్నవరాత్రులు",
        tithiOrMonth: "Ashwayuja Shukla Padyami to Dasara",
        description:
          "Grand alankaram celebrations for Manikyamba Devi Shakti Peetham.",
      },
    ],
    logistics: {
      dressCode:
        "Traditional South Indian attire. Dhotis required for inner sanctum entry during Abhishekam.",
      timings: "06:00 AM – 12:00 PM & 03:00 PM – 08:00 PM",
      morning: "06:00 AM – 12:00 PM",
      evening: "03:00 PM – 08:00 PM",
      nearestRail: "Kakinada Town (28 km) / Samalkot Junction (32 km)",
      nearestAirport: "Rajahmundry Airport (RJA) - 50 km",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy:
        "Allowed in outer corridors; strictly prohibited in the sanctum.",
    },
    sources: [
      "South Indian Inscriptions, Vol. IV (Epigraphical Survey of India)",
      "Pancharama Kshetras of Andhra Pradesh (T.V. Mahalingam)",
      "Skanda Purana - Bhima Khanda",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Draksharamam Bhimeswara Temple Stone Gopuram",
        credit: "State Department of Archaeology / CC BY 4.0",
        isPrimary: true,
      },
    ],
    tags: [
      "Pancharama",
      "Shakti Peetha",
      "Draksharamam",
      "Eastern Chalukya",
      "Trilinga Kshetra",
    ],
    rating: 4.9,
    isFeatured: true,
    updatedAt: "2026-08-30T15:10:00Z",
  },
  {
    id: "srisailam-bhramaramba-mallikarjuna-temple",
    slug: "srisailam-bhramaramba-mallikarjuna-temple",
    name: {
      en: "Srisailam Bhramaramba Mallikarjuna Swamy Temple",
      te: "శ్రీశైలం భ్రమరాంబ మల్లికార్జున స్వామి ఆలయం",
    },
    locality: {
      en: "Srisailam, Nallamala Hills, Nandyal",
      te: "శ్రీశైలం, నల్లమల అడవులు, నంద్యాల",
    },
    primaryDeity: "Shiva",
    deityTe: "మల్లికార్జున స్వామి & భ్రమరాంబికా దేవి",
    complexType: "Jyotirlinga & Maha Shakti Peetha",
    tradition: "Veerashaiva & Advaita Smartha",
    traditionTe: "వీరశైవ & స్మార్త",
    dynasty: "Satavahana / Ikshvaku / Kakatiya / Vijayanagara",
    architectureStyle: "Dravidian & Vijayanagara Fortified Style",
    century: "2nd-16th Century CE",
    centuryCe: 150,
    districtSlug: "nandyal",
    districtName: "Nandyal",
    districtNameTe: "నంద్యాల",
    stateSlug: "andhra-pradesh",
    setting: "Forest",
    settingIcon: "trees",
    coordinates: { lat: 16.0744, lng: 78.8683 },
    sthalaPurana:
      "Sole temple in India that stands simultaneously as one of the 12 sacred Jyotirlingas of Lord Shiva (Mallikarjuna) and one of the 18 Maha Shakti Peethas (Bhramaramba Devi where Sati's neck fell). Celebrated by Adi Shankaracharya in his Sivananda Lahari and Soundarya Lahari.",
    sthalaPuranaTe:
      "భారతదేశంలో ఏకకాలంలో ద్వాదశ జ్యోతిర్లింగాలలో ఒకటి మరియు అష్టాదశ మహాశక్తి పీఠాలలో ఒకటిగా భాసిల్లుతున్న ఏకైక దివ్యక్షేత్రం.",
    sthalaVriksha: "Triphala Vriksha (Amla, Haritaki, Bibhitaki)",
    sacredTirtha: "Patalaganga (Krishna River)",
    overview:
      "Set atop the Nallamala plateau overlooking the holy Krishna (Patalaganga) river canyon. Features monumental 20-foot stone prakara relief walls sculpted with thousands of panels depicting scenes from the Ramayana, Mahabharata, and Shiva Purana.",
    overviewTe:
      "నల్లమల కొండలలో కృష్ణా నదీ తీరాన వెలసిన పరమ పవిత్ర క్షేత్రం. వేలాది శిల్ప కళాఖండాలతో కూడిన ప్రాకార గోడలు ఈ ఆలయ ప్రత్యేకత.",
    architecturalHighlights: [
      "Monumental fortified Stone Prakara carved with 3,200 continuous narrative friezes",
      "Mukha Mandapa built by Vijayanagara Emperor Harihara Raya II in 1405 CE",
      "Patalaganga ropeway and 500-step descent to Krishna river canyon",
      "Sacred Vridha Mallikarjuna & Sahasra Linga inner courtyards",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "ARE-1915-28",
        ruler: "Mailama Devi (Kakatiya)",
        dynasty: "Kakatiya",
        year: "1313 CE",
        centuryCe: 1313,
        language: "Telugu",
        summary:
          "Grant of villages for feeding travelers and ascetics at the Srisailam Matha.",
        sourceReference: "Annual Report on Epigraphy 1915, No. 28",
      },
      {
        inscriptionId: "ARE-1915-18",
        ruler: "Chhatrapati Shivaji Maharaj",
        dynasty: "Maratha",
        year: "1677 CE",
        centuryCe: 1677,
        language: "Marathi & Sanskrit",
        summary:
          "Records the pilgrimage of Shivaji Maharaj and the construction of the northern gopuram (Shivaji Gopuram) and rest houses.",
        sourceReference: "Epigraphia Indica Vol XXXVIII",
      },
    ],
    festivals: [
      {
        name: "Maha Shivaratri Brahmotsavam",
        nameTe: "మహా శివరాత్రి బ్రహ్మోత్సవాలు",
        tithiOrMonth: "Magha Bahula (Feb-Mar) for 7 days",
        description:
          "Celebrates the holy Pagalankara and Kalyanotsavam with lakhs of foot pilgrims (Pada Yatris) traversing the Nallamala jungle.",
        significance: "Highest pilgrimage confluence in Andhra Pradesh",
      },
      {
        name: "Dasara Mahotsavams",
        nameTe: "దసరా మహోత్సవాలు",
        tithiOrMonth: "Ashwin Month (September-October)",
        description:
          "Special Navaratri alankaras for Goddess Bhramaramba Devi.",
      },
    ],
    logistics: {
      dressCode:
        "Traditional attire compulsory for Sparsha Darshan (men in Dhoti, women in Saree).",
      timings: "04:30 AM – 10:00 PM (Continuous with brief alankara breaks)",
      morning: "04:30 AM – 03:30 PM",
      evening: "04:30 PM – 10:00 PM",
      nearestRail: "Markapur Road (85 km) / Nandyal (140 km)",
      nearestAirport:
        "Hyderabad Rajiv Gandhi International Airport (HYD) - 200 km",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Strictly forbidden in the temple complex.",
    },
    sources: [
      "Inscriptions of Andhra Pradesh - Kurnool & Nandyal Districts",
      "Epigraphia Indica Vol. XXXVIII",
      "Skanda Purana - Srisaila Khanda",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Srisailam Temple Tower in the Nallamala Hills",
        credit: "Srisailam Devasthanam Archives",
        isPrimary: true,
      },
    ],
    tags: [
      "Jyotirlinga",
      "Shakti Peetha",
      "Srisailam",
      "Kakatiya",
      "Shivaji Maharaj",
      "Nallamala",
    ],
    rating: 5.0,
    isFeatured: true,
    updatedAt: "2026-08-30T18:00:00Z",
  },
  {
    id: "lepakshi-veerabhadra-temple",
    slug: "lepakshi-veerabhadra-temple",
    name: {
      en: "Lepakshi Veerabhadra Temple",
      te: "లేపాక్షి వీరభద్ర స్వామి ఆలయం",
    },
    locality: {
      en: "Lepakshi, Sri Sathya Sai / Anantapur",
      te: "లేపాక్షి, శ్రీ సత్యసాయి / అనంతపురం",
    },
    primaryDeity: "Shiva",
    deityTe: "వీరభద్ర స్వామి & దుర్గా దేవి",
    complexType: "Vijayanagara Monumental Temple",
    tradition: "Shaiva & Smartha",
    traditionTe: "శైవ & స్మార్త",
    dynasty: "Vijayanagara (Saluva/Tuluva)",
    architectureStyle: "High Vijayanagara Style",
    century: "16th Century CE",
    centuryCe: 1530,
    districtSlug: "sri-sathya-sai",
    districtName: "Sri Sathya Sai",
    districtNameTe: "శ్రీ సత్యసాయి",
    stateSlug: "andhra-pradesh",
    setting: "Town",
    settingIcon: "landmark",
    coordinates: { lat: 13.8044, lng: 77.6083 },
    sthalaPurana:
      "Associated with the Ramayana legend where the dying bird Jatayu fell here after battling Ravana; Lord Rama uttered 'Le Pakshi' (Rise, Bird) granting him moksha. Built in 1530 CE by the royal treasurer Virupanna and his brother Veeranna under Achyuta Deva Raya.",
    sthalaPuranaTe:
      "రామాయణంలో జటాయువు మోక్షం పొందిన పవిత్ర స్థలం. 16వ శతాబ్దంలో విజయనగర రాజుల కాలంలో విరూపన్న, వీరన్న సోదరులచే అద్భుతంగా నిర్మించబడింది.",
    sthalaVriksha: "Aswattha Vriksha",
    sacredTirtha: "Jatayu Theertham",
    overview:
      "World-renowned jewel of Vijayanagara art boasting the legendary Hanging Pillar, the largest monolithic stone Nandi bull in India, monolithic seven-hooded Nagalinga, and spectacular ceiling fresco murals.",
    overviewTe:
      "విజయనగర శిల్పకళా అద్భుతం. వేలాడే స్తంభం, ఏకశిలా భారీ నంది, సప్తముఖ నాగలింగం మరియు అద్భుతమైన కుడ్య చిత్రాలకు ప్రసిద్ధి.",
    architecturalHighlights: [
      "The world-famous Hanging Pillar that does not touch the stone ground",
      "Colossal Monolithic Nandi Bull carved from a single granite boulder (27ft long, 15ft high)",
      "Seven-hooded monolithic Nagalinga protecting the black granite Shiva lingam",
      "Vibrant 16th-century ceiling fresco paintings depicting Vijayanagara court life and Puranic lore",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "SII-IX-564",
        ruler: "Achyuta Deva Raya",
        dynasty: "Vijayanagara",
        year: "1538 CE",
        centuryCe: 1538,
        language: "Kannada & Telugu",
        summary:
          "Records royal donation of customs duties from surrounding market towns to the Veerabhadra temple by Virupanna.",
        sourceReference: "South Indian Inscriptions Vol IX, No. 564",
      },
    ],
    festivals: [
      {
        name: "Veerabhadra Swamy Brahmotsavam",
        nameTe: "వీరభద్ర స్వామి బ్రహ్మోత్సవాలు",
        tithiOrMonth: "Magha Month (February)",
        description:
          "Grand 10-day festival featuring celestial chariot processions and traditional shadow puppet plays (Tholu Bommalata).",
        significance: "Traditional regional heritage festival",
      },
    ],
    logistics: {
      dressCode:
        "Comfortable modest clothing. Footwear prohibited on the stone plinth platform.",
      timings: "06:00 AM – 06:00 PM (Daily)",
      morning: "06:00 AM – 01:00 PM",
      evening: "01:00 PM – 06:00 PM",
      nearestRail: "Hindupur Railway Station (14 km)",
      nearestAirport:
        "Bengaluru Kempegowda International Airport (BLR) - 100 km",
      accommodationAvailable: false,
      annadanamAvailable: false,
      stepFreeApproach: true,
      photographyPolicy:
        "Photography allowed outside sanctum; tripods require ASI permission.",
    },
    sources: [
      "South Indian Inscriptions Vol. IX",
      "Vijayanagara Murals & Frescoes - ASI Monograph",
      "Lepakshi: A Cultural Study (C. Sivaramamurti)",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Lepakshi Veerabhadra Temple Monolithic Nagalinga",
        credit: "Archaeological Survey of India / CC BY-SA 4.0",
        isPrimary: true,
      },
    ],
    tags: [
      "Vijayanagara",
      "Hanging Pillar",
      "Lepakshi",
      "Nagalinga",
      "Monolithic Nandi",
      "Mural Frescoes",
    ],
    rating: 4.9,
    isFeatured: true,
    updatedAt: "2026-08-30T12:00:00Z",
  },
  {
    id: "srikalahasti-kalahasteeswara-temple",
    slug: "srikalahasti-kalahasteeswara-temple",
    name: {
      en: "Srikalahasti Kalahasteeswara Temple",
      te: "శ్రీకాళహస్తి కాళహస్తీశ్వర స్వామి ఆలయం",
    },
    locality: {
      en: "Srikalahasti, Swarnamukhi River, Tirupati",
      te: "శ్రీకాళహస్తి, స్వర్ణముఖి నదీ తీరం, తిరుపతి",
    },
    primaryDeity: "Shiva",
    deityTe: "కాళహస్తీశ్వర స్వామి & జ్ఞాన ప్రసూనాంబ",
    complexType: "Pancha Bhoota Sthalam (Vayu Lingam)",
    tradition: "Shaiva (Nayanmar Tevaram Paadal Petra Sthalam)",
    traditionTe: "శైవ",
    dynasty: "Pallava / Chola / Vijayanagara",
    architectureStyle: "Dravidian Multi-Tiered Gopura Architecture",
    century: "5th-16th Century CE",
    centuryCe: 500,
    districtSlug: "tirupati",
    districtName: "Tirupati",
    districtNameTe: "తిరుపతి",
    stateSlug: "andhra-pradesh",
    setting: "River",
    settingIcon: "waves",
    coordinates: { lat: 13.7498, lng: 79.7034 },
    sthalaPurana:
      "One of the five sacred Pancha Bhoota Sthalams representing the Element of Wind (Vayu Lingam). Named after Sri (Spider), Kala (Serpent), and Hasti (Elephant) who achieved liberation through pure devotion to Shiva. Revered for Rahu-Ketu Sarpa Dosha Nivarana poojas.",
    sthalaPuranaTe:
      "పంచభూత లింగాలలో వాయు లింగ క్షేత్రం. సాలీడు (శ్రీ), పాము (కాళ), ఏనుగు (హస్తి) భక్తితో మోక్షం పొందిన దివ్య ప్రదేశం. రాహు-కేతు సర్పదోష నివారణ పూజలకు ప్రసిద్ధి.",
    sthalaVriksha: "Aswattha & Bilva",
    sacredTirtha: "Swarnamukhi River & Saraswati Theertham",
    overview:
      "Nestled between two hillocks (Durgambika & Kannappa Hill) along the Swarnamukhi river. The sanctum flame inside the windless inner sanctum flickers continuously, signifying the living presence of the Vayu Lingam.",
    overviewTe:
      "స్వర్ణముఖి నదీ ఒడ్డున వెలసిన పురాతన క్షేత్రం. గర్భగుడిలో గాలి లేకపోయినా దీపం నిరంతరం కదులుతూ వాయు లింగ తత్వాన్ని సూచిస్తుంది.",
    architecturalHighlights: [
      "Intricately sculpted 100-pillared mandapa built by Krishnadevaraya in 1516 CE",
      "Kannappa hill shrine dedicated to hunter saint Bhakta Kannappa",
      "Pathala Ganapati subterranean shrine situated 35 feet underground",
      "Towering 120-foot Rajagopuram facing the Swarnamukhi river",
    ],
    epigraphicalRecords: [
      {
        inscriptionId: "SII-VIII-497",
        ruler: "Kulottunga Chola III",
        dynasty: "Chola",
        year: "1197 CE",
        centuryCe: 1197,
        language: "Tamil",
        summary:
          "Details construction of the second prakara wall and gifting of golden ornaments to Goddess Gnana Prasunamba.",
        sourceReference: "South Indian Inscriptions Vol VIII, No. 497",
      },
    ],
    festivals: [
      {
        name: "Maha Shivaratri Brahmotsavam",
        nameTe: "మహా శివరాత్రి బ్రహ్మోత్సవాలు",
        tithiOrMonth: "Magha Bahula (Feb-Mar) for 13 days",
        description:
          "Grand Giri Pradakshina around Kannappa and Durgambika hills and chariot festival.",
        significance: "Principal annual festival",
      },
    ],
    logistics: {
      dressCode:
        "Traditional clothing mandatory. Dhotis required for special Rahu-Ketu poojas.",
      timings: "05:00 AM – 09:00 PM (Continuous)",
      morning: "05:00 AM – 02:00 PM",
      evening: "02:00 PM – 09:00 PM",
      nearestRail:
        "Srikalahasti Railway Station (2 km) / Renigunta Junction (25 km)",
      nearestAirport: "Tirupati Airport (TIR) - 28 km",
      accommodationAvailable: true,
      annadanamAvailable: true,
      stepFreeApproach: true,
      photographyPolicy: "Prohibited inside the inner courtyards.",
    },
    sources: [
      "South Indian Inscriptions, Vol. VIII",
      "Tevaram Hymns of Appar and Sundarar (7th Century CE)",
      "Pancha Bhoota Sthalas (Heritage Trust Publishing)",
    ],
    status: "published",
    prominence: "flagship",
    images: [
      {
        url: "/images/temple-placeholder.svg",
        caption: "Srikalahasti Temple on the banks of Swarnamukhi",
        credit: "Srikalahasti Devasthanam Archives",
        isPrimary: true,
      },
    ],
    tags: [
      "Vayu Lingam",
      "Pancha Bhoota",
      "Srikalahasti",
      "Rahu Ketu",
      "Chola",
      "Swarnamukhi",
    ],
    rating: 4.9,
    isFeatured: true,
    updatedAt: "2026-08-30T17:15:00Z",
  },
];

// TODO(Wave 3 — admin_catalog_service): Rehydrate from Kysely.
// Next PR should replace this empty stub with a live DB query via
// `src/lib/services/admin_catalog_service.ts` — e.g.:
//   const db = getDb();
//   const rows = await db.selectFrom("temples").selectAll().where("status", "=", "published").execute();
// or via `adminCatalogService.listTemples({ status: "published" })`.
// Previously: `Object.values(ALL MOCK TEMPLES).filter(...).map(...)` decoupled to remove
// hard dependency on the mock dataset module (see file header for full migration plan).
const ADDITIONAL_TEMPLES: AdminTemple[] = [];

export const INITIAL_TEMPLES: AdminTemple[] = [
  ...FLAGSHIP_TEMPLES,
  ...ADDITIONAL_TEMPLES,
];

export const INITIAL_ROUTES: AdminPilgrimageRoute[] = [
  {
    id: "route-pancharama",
    slug: "pancharama-kshetras",
    title: {
      en: "Sacred Pancharama Kshetras Circuit",
      te: "పవిత్ర పంచారామ క్షేత్రాల యాత్ర",
    },
    description:
      "The supreme Shaivite pilgrimage connecting all five Pancharama temples across Coastal Andhra where fragments of the mythical Tarakasura Shiva Lingam fell during the cosmic battle.",
    descriptionTe:
      "తారకాసురుని సంహారం అనంతరం ఐదు భాగాలుగా పడిన అమృత లింగ శకలాలు వెలసిన ఐదు పవిత్ర క్షేత్రాల యాత్ర.",
    theme: "Shaiva Pilgrimage / Pancharama",
    geographicSpan:
      "East Godavari, West Godavari, Kakinada, Konaseema & Palnadu Districts",
    waypoints: [
      {
        templeId: "amararama-amaravathi",
        templeSlug: "amararama-amaravathi-temple",
        templeName: {
          en: "Amararama (Amareswara Temple, Amaravathi)",
          te: "అమరారామం (అమరావతి)",
        },
        districtName: "Palnadu",
        order: 1,
        recommendedStay: "3 Hours",
        notes: "First Kshetra on Krishna River. Take holy dip in Krishna.",
      },
      {
        templeId: "somarama-bhimavaram",
        templeSlug: "somarama-gunupudi-bhimavaram-temple",
        templeName: {
          en: "Somarama (Someswara Swamy Temple, Bhimavaram)",
          te: "సోమారామం (భీమవరం)",
        },
        districtName: "West Godavari",
        order: 2,
        recommendedStay: "2.5 Hours",
        notes:
          "Lingam changes color according to lunar phases (white during Pournami, dark on Amavasya).",
      },
      {
        templeId: "ksheerarama-palakollu",
        templeSlug: "ksheerarama-ramalingeswara-palakollu-temple",
        templeName: {
          en: "Ksheerarama (Ksheera Ramalingeswara, Palakollu)",
          te: "క్షీరారామం (పాలకొల్లు)",
        },
        districtName: "West Godavari",
        order: 3,
        recommendedStay: "3 Hours",
        notes: "Towering 9-storey 120ft white gopuram built by Chalukyas.",
      },
      {
        templeId: "draksharamam-bhimeswara-swamy-temple",
        templeSlug: "draksharamam-bhimeswara-swamy-temple",
        templeName: {
          en: "Draksharama (Bhimeswara Swamy Temple, Draksharamam)",
          te: "ద్రాక్షారామం (భీమేశ్వరాలయం)",
        },
        districtName: "Konaseema",
        order: 4,
        recommendedStay: "4 Hours / Overnight",
        notes:
          "14ft tall Spatika Lingam & 12th Ashta Dasha Shakti Peetha (Manikyamba).",
      },
      {
        templeId: "kumararama-samalkota",
        templeSlug: "kumararama-bhimeswara-samalkota-temple",
        templeName: {
          en: "Kumararama (Sri Bhimeswara Swamy Temple, Samalkota)",
          te: "కుమారారామం (సామర్లకోట)",
        },
        districtName: "Kakinada",
        order: 5,
        recommendedStay: "3 Hours",
        notes: "Culmination Kshetra built by Chalukya Bhima with 100 pillars.",
      },
    ],
    totalDistanceKm: 340,
    estimatedDays: 2,
    transportAdvice:
      "Can be completed by car or dedicated APSRTC circuit bus departing from Vijayawada or Rajahmundry. Ideal during Karthika Masam.",
    status: "published",
    isFeatured: true,
    updatedAt: "2026-08-30T11:00:00Z",
  },
  {
    id: "route-nava-narasimha",
    slug: "nava-narasimha-yatra",
    title: {
      en: "Nava Narasimha Kshetra Yatra",
      te: "నవ నరసింహ క్షేత్ర యాత్ర (అహోబిలం & కృష్ణా-గోదావరి)",
    },
    description:
      "Sacred circuit honoring the nine divine avatars of Lord Narasimha through the wild Nallamala jungle ranges and coastal hills.",
    descriptionTe:
      "నల్లమల అడవులలోని అహోబిలం తొమ్మిది నరసింహ క్షేత్రాలు మరియు తీరప్రాంత నరసింహ ఆలయాల దర్శనం.",
    theme: "Vaishnava / Narasimha",
    geographicSpan: "Nandyal, Guntur, Visakhapatnam & Konaseema Districts",
    waypoints: [
      {
        templeId: "ahobilam-upper-lower",
        templeSlug: "ahobilam-nava-narasimha-complex",
        templeName: {
          en: "Ahobilam 9 Narasimha Shrines",
          te: "అహోబిలం నవ నరసింహ క్షేత్రాలు",
        },
        districtName: "Nandyal",
        order: 1,
        recommendedStay: "2 Days",
        notes:
          "Trek through Jwala, Malola, Varaha, Pavana, Karanja, and Yogananda shrines.",
      },
      {
        templeId: "panakala-narasimha-mangalagiri",
        templeSlug: "panakala-lakshmi-narasimha-mangalagiri",
        templeName: {
          en: "Panakala Narasimha Swamy (Mangalagiri)",
          te: "పానకాల నరసింహ స్వామి (మంగళగిరి)",
        },
        districtName: "Guntur",
        order: 2,
        recommendedStay: "4 Hours",
        notes: "Lord drinks half the pot of sweet jaggery panakam offering.",
      },
      {
        templeId: "simhachalam-varaha-lakshmi-narasimha-temple",
        templeSlug: "simhachalam-varaha-lakshmi-narasimha-temple",
        templeName: {
          en: "Simhachalam Varaha Narasimha Temple",
          te: "సింహాచలం వరాహ నరసింహ ఆలయం",
        },
        districtName: "Visakhapatnam",
        order: 3,
        recommendedStay: "Full Day",
        notes: "Chandana Lepana covered flagship hill shrine.",
      },
      {
        templeId: "antarvedi-narasimha",
        templeSlug: "antarvedi-lakshmi-narasimha-temple",
        templeName: {
          en: "Antarvedi Lakshmi Narasimha Swamy Temple",
          te: "అంతర్వేది లక్ష్మీ నరసింహ స్వామి ఆలయం",
        },
        districtName: "Konaseema",
        order: 4,
        recommendedStay: "4 Hours",
        notes:
          "Sacred confluence of river Vasishta Godavari with Bay of Bengal (Sagara Sangamam).",
      },
    ],
    totalDistanceKm: 780,
    estimatedDays: 4,
    transportAdvice:
      "Private vehicle recommended for the forest stretches of Ahobilam and the coast at Antarvedi.",
    status: "published",
    isFeatured: true,
    updatedAt: "2026-08-30T11:30:00Z",
  },
  {
    id: "route-rayalaseema-heritage",
    slug: "rayalaseema-temple-circuit",
    title: {
      en: "Rayalaseema Vijayanagara & Shaivite Trail",
      te: "రాయలసీమ శిల్పకళా పుణ్యక్షేత్ర యాత్ర",
    },
    description:
      "An awe-inspiring circuit tracing the greatest stone sculptures, hanging pillars, cave shrines, and living Jyotirlingas of the Rayalaseema heartland.",
    descriptionTe:
      "లేపాక్షి, యాగంటి, శ్రీశైలం మరియు తిరుమలలను కలిపే రాయలసీమ మహా పుణ్యక్షేత్ర యాత్ర.",
    theme: "Architectural & Spiritual Heritage",
    geographicSpan: "Sri Sathya Sai, Kurnool, Nandyal, Tirupati Districts",
    waypoints: [
      {
        templeId: "lepakshi-veerabhadra-temple",
        templeSlug: "lepakshi-veerabhadra-temple",
        templeName: {
          en: "Lepakshi Veerabhadra Temple",
          te: "లేపాక్షి వీరభద్రాలయం",
        },
        districtName: "Sri Sathya Sai",
        order: 1,
        recommendedStay: "4 Hours",
        notes: "Inspect the hanging pillar and monumental stone Nandi.",
      },
      {
        templeId: "yaganti-uma-maheswara",
        templeSlug: "yaganti-uma-maheswara-temple",
        templeName: {
          en: "Yaganti Uma Maheswara Swamy Temple",
          te: "యాగంటి ఉమామహేశ్వర స్వామి ఆలయం",
        },
        districtName: "Kurnool",
        order: 2,
        recommendedStay: "3 Hours",
        notes:
          "Growing stone Nandi and Pushkarini with perennial water source.",
      },
      {
        templeId: "srisailam-bhramaramba-mallikarjuna-temple",
        templeSlug: "srisailam-bhramaramba-mallikarjuna-temple",
        templeName: {
          en: "Srisailam Mallikarjuna & Bhramaramba",
          te: "శ్రీశైలం మల్లికార్జున క్షేత్రం",
        },
        districtName: "Nandyal",
        order: 3,
        recommendedStay: "Overnight / Full Day",
        notes: "Jyotirlinga Sparsha Darshan & Patalaganga.",
      },
      {
        templeId: "srikalahasti-kalahasteeswara-temple",
        templeSlug: "srikalahasti-kalahasteeswara-temple",
        templeName: {
          en: "Srikalahasti Vayu Lingam Temple",
          te: "శ్రీకాళహస్తి వాయు లింగ క్షేత్రం",
        },
        districtName: "Tirupati",
        order: 4,
        recommendedStay: "4 Hours",
        notes: "Pancha Bhoota Vayu Lingam & Rahu-Ketu Kshetra.",
      },
    ],
    totalDistanceKm: 620,
    estimatedDays: 3,
    transportAdvice:
      "Scenic mountain ghat roads across Nallamala and Erramala ranges.",
    status: "published",
    isFeatured: true,
    updatedAt: "2026-08-30T12:00:00Z",
  },
];

export const INITIAL_SOURCES: AdminSourceCitation[] = [
  {
    id: "src-ei",
    title: "Epigraphia Indica (Volumes I - XXXIX)",
    authorOrInscriber: "Archaeological Survey of India (ASI)",
    type: "epigraphical",
    yearOrPeriod: "1892–1975 CE",
    referenceNumber: "ASI-EI-COLLECTION",
    excerpt:
      "Primary peer-reviewed academic journal publishing critical editions, transcriptions, and English translations of lithic and copper-plate inscriptions across South India.",
    url: "https://ignca.gov.in/epigraphia-indica/",
    qualityLevel: "A",
    templeCount: 38,
    updatedAt: "2026-08-29T10:00:00Z",
  },
  {
    id: "src-sii",
    title: "South Indian Inscriptions (Volumes IV, VI, IX, XVI)",
    authorOrInscriber: "Government of India Press / ASI",
    type: "epigraphical",
    yearOrPeriod: "1924–1982 CE",
    referenceNumber: "ASI-SII-VOLS",
    excerpt:
      "Authoritative corpus documenting thousands of temple stone wall inscriptions from Simhachalam, Draksharamam, Lepakshi, Srikalahasti, and Tirumala.",
    url: "https://www.asi.nic.in/south-indian-inscriptions/",
    qualityLevel: "A",
    templeCount: 45,
    updatedAt: "2026-08-29T10:30:00Z",
  },
  {
    id: "src-mackenzie",
    title:
      "Mackenzie Manuscripts & Local Kaifiyats of the Guntur & Ceded Districts",
    authorOrInscriber: "Colonel Colin Mackenzie (Surveyor General of India)",
    type: "field_survey",
    yearOrPeriod: "1796–1816 CE",
    referenceNumber: "BL-IOR-MACK-MS",
    excerpt:
      "Pioneering British field surveys recording village traditions, sthala puranas, ruined shrines, and genealogical records of local Palegars across Andhra.",
    url: "https://cudl.lib.cam.ac.uk/collections/mackenzie",
    qualityLevel: "B",
    templeCount: 22,
    updatedAt: "2026-08-29T11:00:00Z",
  },
  {
    id: "src-skanda",
    title: "Skanda Purana (Bhima Khanda & Srisaila Khanda)",
    authorOrInscriber: "Classical Sanskrit Puranic Corpus",
    type: "literary",
    yearOrPeriod: "Classical Puranic Era",
    referenceNumber: "SKANDA-BHIMA-KHANDA",
    excerpt:
      "Detailed Sanskrit sthala purana detailing the sacred geography, tirthas, and lingas of Daksharama, Srisailam, and the Godavari-Krishna river basins.",
    qualityLevel: "B",
    templeCount: 16,
    updatedAt: "2026-08-29T11:30:00Z",
  },
  {
    id: "src-imp-gazetteer",
    title: "Imperial Gazetteer of India - Provincial Series: Madras Presidency",
    authorOrInscriber:
      "W.W. Hunter & J.S. Cotton (Superintendent of Government Printing, Calcutta)",
    type: "gazetteer",
    yearOrPeriod: "1908 CE",
    referenceNumber: "IG-MADRAS-VOL-II",
    excerpt:
      "Comprehensive official British administrative survey of geography, temple towns, demographics, and cultural antiquities across the Northern Circars and Rayalaseema districts.",
    url: "https://dsal.uchicago.edu/reference/gazetteer/",
    qualityLevel: "B",
    templeCount: 28,
    updatedAt: "2026-08-29T12:00:00Z",
  },
  {
    id: "src-amuktamalyada",
    title: "Amuktamalyada of Sri Krishnadevaraya",
    authorOrInscriber: "Emperor Sri Krishnadevaraya of Vijayanagara",
    type: "literary",
    yearOrPeriod: "1516–1520 CE",
    referenceNumber: "VIJ-AMUKT-LIT",
    excerpt:
      "Epic Telugu Kavya composed after the emperor's dream vision at Srikakulam Andhra Mahavishnu Temple, describing sacred temple rituals, Tirumala, and Srivilliputtur lore.",
    qualityLevel: "A",
    templeCount: 8,
    updatedAt: "2026-08-29T12:30:00Z",
  },
];

export const INITIAL_CORRECTIONS: AdminCorrectionSubmission[] = [
  {
    id: "corr-101",
    templeId: "arasavalli-sun-temple",
    templeSlug: "arasavalli-sun-temple",
    templeName: "Arasavalli Sun Temple",
    submittedBy: "Dr. K. Ramana Murthy",
    email: "ramana.murthy@andhrauniversity.edu",
    category: "epigraphy",
    proposedChanges:
      "The foundation inscription of King Devendra Varma should be cited with Epigraphia Indica Vol XXVI pp. 62-67 rather than general Kalinga dynasty citations. The copper plate charter specifically names Erada village endowment.",
    currentValue:
      "Early 7th century Eastern Ganga records mentioning King Devendra Varma.",
    sourceReferences:
      "Epigraphia Indica Vol XXVI (1941), Archaeological Survey of India",
    status: "pending",
    adminNotes: "",
    createdAt: "2026-08-30T09:15:00Z",
    updatedAt: "2026-08-30T09:15:00Z",
  },
  {
    id: "corr-102",
    templeId: "draksharamam-bhimeswara-swamy-temple",
    templeSlug: "draksharamam-bhimeswara-swamy-temple",
    templeName: "Draksharamam Bhimeswara Swamy Temple",
    submittedBy: "Smt. V. Annapurna",
    email: "v.annapurna.heritage@gmail.com",
    category: "logistics",
    proposedChanges:
      "Darshan timings updated for 2026: Morning hours now open from 5:30 AM to 12:30 PM, with dedicated senior citizen queue access on the western gopuram entrance.",
    currentValue: "06:00 AM – 12:00 PM & 03:00 PM – 08:00 PM",
    sourceReferences:
      "Official Endowments Department AP Order No. END/DKS/2026-04",
    status: "in_review",
    adminNotes: "Verifying with local temple executive officer.",
    createdAt: "2026-08-29T14:30:00Z",
    updatedAt: "2026-08-30T08:00:00Z",
  },
  {
    id: "corr-103",
    templeId: "lepakshi-veerabhadra-temple",
    templeSlug: "lepakshi-veerabhadra-temple",
    templeName: "Lepakshi Veerabhadra Temple",
    submittedBy: "Prof. S. Narasimha Rao",
    email: "snrao.history@osmania.ac.in",
    category: "architecture",
    proposedChanges:
      "Clarify that the monolithic Nandi is situated approximately 200 meters east of the main Veerabhadra complex on a separate hillock rather than inside the inner prakara.",
    currentValue: "Monolithic stone Nandi inside the temple complex.",
    sourceReferences: "ASI Lepakshi Conservation Report 2024",
    status: "pending",
    adminNotes: "",
    createdAt: "2026-08-30T11:45:00Z",
    updatedAt: "2026-08-30T11:45:00Z",
  },
];

export const INITIAL_AUDIT_EVENTS: AdminAuditEvent[] = [
  {
    id: "aud-001",
    timestamp: "2026-08-30T18:00:00Z",
    actor: {
      name: "Suresh Sastri",
      email: "suresh@dvara.heritage.in",
      role: "Chief Editor",
    },
    action: "PUBLISH",
    entityType: "temple",
    entityId: "srisailam-bhramaramba-mallikarjuna-temple",
    entityName: "Srisailam Bhramaramba Mallikarjuna Swamy Temple",
    summary:
      "Published flagship record with full epigraphical citations and festival calendar.",
    diffAfter: { status: "published", version: "1.4" },
    ipAddress: "14.139.128.4",
  },
  {
    id: "aud-002",
    timestamp: "2026-08-30T16:45:00Z",
    actor: {
      name: "Lakshmi Prasanna",
      email: "lakshmi@dvara.heritage.in",
      role: "Epigraphy Specialist",
    },
    action: "UPDATE",
    entityType: "temple",
    entityId: "simhachalam-varaha-lakshmi-narasimha-temple",
    entityName: "Simhachalam Varaha Lakshmi Narasimha Temple",
    summary: "Appended Krishnadevaraya 1516 CE victory inscription details.",
    diffBefore: { epigraphsCount: 1 },
    diffAfter: { epigraphsCount: 2 },
    ipAddress: "14.139.128.12",
  },
  {
    id: "aud-003",
    timestamp: "2026-08-30T14:20:00Z",
    actor: {
      name: "Suresh Sastri",
      email: "suresh@dvara.heritage.in",
      role: "Chief Editor",
    },
    action: "CREATE",
    entityType: "route",
    entityId: "pancharama-kshetras",
    entityName: "Sacred Pancharama Kshetras Circuit",
    summary:
      "Curated 5-stop pilgrimage route across Godavari and Krishna delta.",
    diffAfter: { waypointsCount: 5, totalDistanceKm: 340 },
    ipAddress: "14.139.128.4",
  },
  {
    id: "aud-004",
    timestamp: "2026-08-30T12:00:00Z",
    actor: {
      name: "Gautam V.",
      email: "gautam@dvara.heritage.in",
      role: "Data Curator",
    },
    action: "UPDATE",
    entityType: "district",
    entityId: "konaseema",
    entityName: "Konaseema",
    summary: "Updated cultural summary and river network attributes.",
    ipAddress: "115.114.88.22",
  },
];

export const INITIAL_MEDIA: AdminMediaItem[] = [
  {
    id: "med-01",
    title: "Arasavalli Sun Temple Vimana",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "arasavalli-sun-temple",
    templeName: "Arasavalli Sun Temple",
    districtSlug: "srikakulam",
    license: "CC BY-SA 4.0",
    credit: "Archaeological Survey of India / Public Archives",
    altTextEn: "Arasavalli Sun Temple Vimana Tower and entrance",
    altTextTe: "అరసవల్లి సూర్య దేవాలయ గోపురం",
    tags: ["Vimana", "Architecture", "Sun Temple", "Srikakulam"],
    width: 1920,
    height: 1080,
    bytes: 1420500,
    moderationStatus: "approved",
    createdAt: "2026-08-28T10:00:00Z",
  },
  {
    id: "med-02",
    title: "Simhachalam Hill Temple Complex",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "simhachalam-varaha-lakshmi-narasimha-temple",
    templeName: "Simhachalam Varaha Lakshmi Narasimha Temple",
    districtSlug: "visakhapatnam",
    license: "CC BY-SA 4.0",
    credit: "Simhachalam Devasthanam Media Wing",
    altTextEn: "Simhachalam Hill Temple nestled in Eastern Ghats greenery",
    altTextTe: "సింహాచలం కొండపై వెలసిన ఆలయ ప్రాంగణం",
    tags: ["Hill Shrine", "Narasimha", "Visakhapatnam", "Eastern Ghats"],
    width: 2400,
    height: 1600,
    bytes: 2180000,
    moderationStatus: "approved",
    createdAt: "2026-08-28T11:00:00Z",
  },
  {
    id: "med-03",
    title: "Lepakshi Monolithic Nagalinga",
    url: "/images/temple-placeholder.svg",
    type: "photo",
    templeId: "lepakshi-veerabhadra-temple",
    templeName: "Lepakshi Veerabhadra Temple",
    districtSlug: "sri-sathya-sai",
    license: "CC BY-SA 4.0",
    credit: "ASI Architectural Archives",
    altTextEn:
      "Seven hooded monolithic granite serpent canopy over Shiva linga",
    altTextTe: "లేపాక్షి ఏకశిలా సప్తముఖ నాగలింగం",
    tags: ["Monolith", "Vijayanagara", "Nagalinga", "Sculpture"],
    width: 2048,
    height: 1365,
    bytes: 1890000,
    moderationStatus: "approved",
    createdAt: "2026-08-28T12:00:00Z",
  },
  {
    id: "med-04",
    title: "Draksharamam Ground Plan & Floor Map",
    url: "/images/temple-placeholder.svg",
    type: "floor_plan",
    templeId: "draksharamam-bhimeswara-swamy-temple",
    templeName: "Draksharamam Bhimeswara Swamy Temple",
    districtSlug: "konaseema",
    license: "Public Domain / ASI",
    credit: "Archaeological Survey of India Southern Circle",
    altTextEn:
      "Architectural floor plan of two-storeyed sanctum and Sapta Godavari",
    altTextTe: "ద్రాక్షారామ ఆలయ నమూనా మరియు ప్రాకార ప్రణాళిక",
    tags: ["Floor Plan", "Chalukya", "Draksharamam", "Two-Storeyed"],
    width: 1800,
    height: 1200,
    bytes: 950000,
    moderationStatus: "approved",
    createdAt: "2026-08-28T14:00:00Z",
  },
];

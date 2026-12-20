export type Language = "en" | "te";

export interface BilingualText {
  en: string;
  te: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface DistrictCoordinates {
  lat: number;
  lng: number;
  zoom?: number;
}

export type GeographicalRegion =
  "Coastal Andhra" | "Rayalaseema" | "Uttarandhra";

export type TempleSetting =
  "Hill" | "River" | "Coast" | "Town" | "Forest" | "Cave" | "Island" | "Rural";

export type SettingIcon =
  "mountain" | "waves" | "building-2" | "trees" | "landmark" | "compass";

export interface EpigraphicalRecord {
  inscriptionId: string;
  ruler: string;
  dynasty?: string;
  year: string;
  centuryCe?: number;
  language?: string;
  summary: string;
  sourceReference?: string;
}

export interface Festival {
  name: string;
  nameTe?: string;
  tithiOrMonth: string;
  description: string;
  significance?: string;
}

export interface Logistics {
  dressCode?: string;
  timings?: string;
  morning?: string;
  evening?: string;
  nearestRail?: string;
  nearestAirport?: string;
  accommodationAvailable: boolean;
  annadanamAvailable?: boolean;
  stepFreeApproach?: boolean;
  photographyPolicy?: string;
  contactPhone?: string;
  website?: string;
}

export interface TempleImage {
  url: string;
  caption: string;
  credit: string;
  isPrimary?: boolean;
}

export type TempleStatus = "published" | "draft" | "review" | "archived";
export type TempleProminence = "flagship" | "standard";

export interface Temple {
  id: string;
  slug: string;
  name: BilingualText;
  locality: BilingualText;
  primaryDeity?: string;
  deityTe?: string;
  complexType: string;
  tradition?: string;
  traditionTe?: string;
  dynasty?: string;
  architectureStyle?: string;
  century?: string;
  centuryCe?: number;
  districtSlug?: string;
  districtName?: string;
  districtNameTe?: string;
  stateSlug?: string;
  setting?: TempleSetting;
  settingIcon: SettingIcon;
  coordinates?: Coordinates;
  sthalaPurana: string;
  sthalaPuranaTe?: string;
  overview: string;
  overviewTe?: string;
  architecturalHighlights: string[];
  epigraphicalRecords: EpigraphicalRecord[];
  festivals: Festival[];
  logistics: Logistics;
  sources: string[];
  status: TempleStatus;
  prominence: TempleProminence;
  images: TempleImage[];
  tags: string[];
  rating?: number;
  visitingHours?: string;
  isFeatured?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastReviewedAt?: string;
}

export interface District {
  id: string;
  code: string;
  slug: string;
  name: BilingualText;
  stateSlug: string;
  headquarters: string;
  geographicalRegion: GeographicalRegion;
  rivers: string[];
  culturalSummary: string;
  culturalSummaryTe?: string;
  historicalSignificance: string;
  templeCount: number;
  coordinates: DistrictCoordinates;
  featuredTemples?: string[];
}

export interface RouteWaypoint {
  templeId: string;
  templeSlug: string;
  templeName: BilingualText;
  order: number;
  recommendedStay?: string;
  coordinates?: Coordinates;
  notes?: string;
}

export interface PilgrimageRoute {
  id: string;
  slug: string;
  stateSlug?: string;
  title: BilingualText;
  description: string;
  descriptionTe?: string;
  theme: string;
  geographicSpan: string;
  waypoints: RouteWaypoint[];
  totalDistanceKm?: number;
  estimatedDays?: number;
  suggestedDuration?: string;
  transportAdvice?: string;
  status: "published" | "draft";
  isFeatured?: boolean;
  /** Pages showing this is a recognised route (temple board, tourism department, scholarship). */
  sources?: Array<{ title: string; url: string }>;
}

export type SourceCitationType =
  "epigraphical" | "literary" | "gazetteer" | "field_survey" | "scholarly_work";

export interface SourceCitation {
  id: string;
  title: string;
  authorOrInscriber: string;
  type: SourceCitationType;
  yearOrPeriod: string;
  referenceNumber: string;
  excerpt: string;
  url?: string;
  qualityLevel?: "A" | "B" | "C" | "D";
}

export type CorrectionCategory =
  | "sthala_purana"
  | "epigraphy"
  | "logistics"
  | "architecture"
  | "coordinates"
  | "other";
export type CorrectionStatus =
  "pending" | "approved" | "rejected" | "in_review";

export interface CorrectionSubmission {
  id: string;
  templeId?: string;
  templeSlug?: string;
  templeName: string;
  submittedBy: string;
  email: string;
  category: CorrectionCategory;
  proposedChanges: string;
  sourceReferences?: string;
  status: CorrectionStatus;
  createdAt: string;
  resolvedAt?: string;
  notes?: string;
}

export type AuditAction =
  | "CREATE"
  | "UPDATE"
  | "DELETE"
  | "PUBLISH"
  | "APPROVE_CORRECTION"
  | "REJECT_CORRECTION";
export type AuditEntityType =
  "temple" | "district" | "route" | "source" | "correction" | "media";

export interface AuditLog {
  id: string;
  timestamp: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId: string;
  entityName: string;
  user: string;
  details: string;
  changes?: Record<string, { old: unknown; new: unknown }>;
}

export type MediaType =
  "photo" | "floor_plan" | "inscription_photo" | "diagram";

export interface MediaItem {
  id: string;
  title: string;
  url: string;
  type: MediaType;
  templeId?: string;
  templeName?: string;
  districtSlug?: string;
  license: string;
  credit: string;
  tags: string[];
  uploadedAt: string;
  width?: number;
  height?: number;
}

export interface StateInfo {
  id: string;
  code: string;
  slug: string;
  name: BilingualText;
  capital: string;
  districtCount: number;
  publishedTempleCount: number;
  geographicalRegions: GeographicalRegion[];
  majorRivers: string[];
  summary: string;
  summaryTe?: string;
}

export interface TempleFilterParams {
  search?: string;
  district?: string;
  deity?: string;
  tradition?: string;
  dynasty?: string;
  architecture?: string;
  tag?: string;
  setting?: string;
  status?: TempleStatus;
  prominence?: TempleProminence;
  isFeatured?: boolean;
  sort?: "name" | "centuryCe" | "district" | "recent";
  order?: "asc" | "desc";
  page?: number;
  limit?: number;
}

export interface SearchResultItem {
  id: string;
  type: "temple" | "district" | "route";
  slug: string;
  title: BilingualText;
  subtitle: string;
  districtName?: string;
  districtSlug?: string;
  region?: string;
  matchField?: string;
}

export interface SearchResponse {
  query: string;
  total: number;
  results: SearchResultItem[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export type Language = "en" | "te";

export interface BilingualText {
  en: string;
  te: string;
}

export interface Coordinates {
  lat: number;
  lng: number;
}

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

export type AuditEntityType =
  "temple" | "district" | "route" | "source" | "correction" | "media";

import { z } from "zod/v4";

// ── Primitives ───────────────────────────────────────────────────────────────

export const localizedValueSchema = z.object({
  text: z.string(),
  status: z.enum(["draft", "reviewed", "published", "outdated"]),
  translatorId: z.string().uuid().nullable(),
  reviewedBy: z.string().uuid().nullable(),
  reviewedAt: z.string().datetime().nullable(),
});

export const localizedTextSchema = z.object({
  en: localizedValueSchema,
  te: localizedValueSchema.nullable(),
});

export const geoPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type LocalizedValue = z.infer<typeof localizedValueSchema>;
export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type GeoPoint = z.infer<typeof geoPointSchema>;

// ── Geography ────────────────────────────────────────────────────────────────

export const stateSchema = z.object({
  id: z.string().uuid(),
  countryCode: z.literal("IN"),
  code: z.string(),
  slug: z.string(),
  name: localizedTextSchema,
  boundaryVersionId: z.string().uuid(),
  status: z.enum(["draft", "active", "archived"]),
});

export const districtSchema = z.object({
  id: z.string().uuid(),
  stateId: z.string().uuid(),
  code: z.string(),
  slug: z.string(),
  name: localizedTextSchema,
  boundaryVersionId: z.string().uuid(),
  centroid: geoPointSchema,
  displayOrder: z.number().int().min(0),
  status: z.enum(["draft", "active", "archived"]),
});

export type State = z.infer<typeof stateSchema>;
export type District = z.infer<typeof districtSchema>;

// ── Traditions & Settings ────────────────────────────────────────────────────

export const traditionSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: localizedTextSchema,
});

export const settingSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: localizedTextSchema,
  icon: z.enum(["mountain", "waves", "trees", "building-2", "landmark"]),
});

export type Tradition = z.infer<typeof traditionSchema>;
export type Setting = z.infer<typeof settingSchema>;

// ── Temple ───────────────────────────────────────────────────────────────────

export const templeStatusSchema = z.enum([
  "draft",
  "needs_sources",
  "ready_for_editorial_review",
  "in_editorial_review",
  "ready_for_fact_check",
  "in_fact_check",
  "ready_to_publish",
  "published",
  "correction_required",
  "archived",
]);

export const templeProminenceSchema = z.enum(["flagship", "standard"]);

export const pointAccuracySchema = z.enum([
  "entrance_verified",
  "site_centroid_verified",
  "locality_approximate",
  "unverified",
]);

export const templeLocationSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  pointAccuracy: pointAccuracySchema,
  geohash: z.string(),
  addressLine: z.string().nullable(),
  postalCode: z.string().nullable(),
  sourceId: z.string().uuid(),
  verifiedBy: z.string().uuid().nullable(),
  verifiedAt: z.string().datetime().nullable(),
});

export const templeNameSchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  locale: z.enum(["en", "te"]),
  kind: z.enum(["primary", "alternate", "historical", "transliterated"]),
  text: z.string(),
  displayOrder: z.number().int().min(0),
});

export const templeSchema = z.object({
  id: z.string().uuid(),
  stateId: z.string().uuid(),
  districtId: z.string().uuid(),
  canonicalSlug: z.string(),
  status: templeStatusSchema,
  prominence: templeProminenceSchema,
  primaryName: localizedTextSchema,
  locality: localizedTextSchema,
  summary: localizedTextSchema,
  primaryTraditionId: z.string().uuid(),
  location: templeLocationSchema,
  publishedRevisionId: z.string().uuid().nullable(),
  publishedAt: z.string().datetime().nullable(),
  lastReviewedAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type TempleStatus = z.infer<typeof templeStatusSchema>;
export type TempleProminence = z.infer<typeof templeProminenceSchema>;
export type PointAccuracy = z.infer<typeof pointAccuracySchema>;
export type TempleLocation = z.infer<typeof templeLocationSchema>;
export type TempleName = z.infer<typeof templeNameSchema>;
export type Temple = z.infer<typeof templeSchema>;

// ── Historical Claims ────────────────────────────────────────────────────────

export const evidenceKindSchema = z.enum([
  "official_record",
  "inscription",
  "scholarly_interpretation",
  "institutional_publication",
  "oral_tradition",
  "unverified_local_account",
]);

export const confidenceSchema = z.enum(["high", "medium", "low"]);

export const claimSourceLinkSchema = z.object({
  sourceId: z.string().uuid(),
  detail: z.string().nullable(),
});

export const templeClaimSchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  locale: z.enum(["en", "te"]),
  kind: evidenceKindSchema,
  periodStart: z.number().int().nullable(),
  periodEnd: z.number().int().nullable(),
  periodLabel: z.string().nullable(),
  text: z.string(),
  confidence: confidenceSchema,
  sourceLinks: z.array(claimSourceLinkSchema),
  disputed: z.boolean(),
  disputeNote: z.string().nullable(),
  displayOrder: z.number().int().min(0),
  reviewStatus: z.enum(["draft", "approved", "rejected"]),
});

export type EvidenceKind = z.infer<typeof evidenceKindSchema>;
export type Confidence = z.infer<typeof confidenceSchema>;
export type ClaimSourceLink = z.infer<typeof claimSourceLinkSchema>;
export type TempleClaim = z.infer<typeof templeClaimSchema>;

// ── Schedule ─────────────────────────────────────────────────────────────────

export const weeklyOpeningWindowSchema = z.object({
  dayOfWeek: z.number().int().min(1).max(7),
  opensAt: z.string(),
  closesAt: z.string(),
  label: z.enum(["general", "darshan", "seva", "office"]),
});

export const scheduleExceptionSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  status: z.enum(["closed", "modified", "festival_hours"]),
  windows: z.array(weeklyOpeningWindowSchema),
  note: localizedTextSchema,
  sourceId: z.string().uuid(),
});

export const templeScheduleSchema = z.object({
  timezone: z.literal("Asia/Kolkata"),
  weekly: z.array(weeklyOpeningWindowSchema),
  exceptions: z.array(scheduleExceptionSchema),
  notes: localizedTextSchema.nullable(),
  sourceId: z.string().uuid(),
  verificationStatus: z.enum(["verified", "stale", "disputed"]),
  verifiedAt: z.string().datetime(),
  expiresAt: z.string().datetime(),
});

export type WeeklyOpeningWindow = z.infer<typeof weeklyOpeningWindowSchema>;
export type ScheduleException = z.infer<typeof scheduleExceptionSchema>;
export type TempleSchedule = z.infer<typeof templeScheduleSchema>;

// ── Visit ────────────────────────────────────────────────────────────────────

export const transportPointSchema = z.object({
  name: localizedTextSchema,
  distanceKm: z.number().positive().nullable(),
  latitude: z.number(),
  longitude: z.number(),
});

export const templeVisitSchema = z.object({
  bestWindow: localizedTextSchema.nullable(),
  etiquette: localizedTextSchema.nullable(),
  photographyPolicy: z.enum([
    "permitted",
    "restricted",
    "not_permitted",
    "unknown",
  ]),
  dressGuidance: localizedTextSchema.nullable(),
  accessibilityNote: localizedTextSchema.nullable(),
  transportNote: localizedTextSchema.nullable(),
  nearestRail: transportPointSchema.nullable(),
  nearestAirport: transportPointSchema.nullable(),
  officialPhone: z.string().nullable(),
  officialWebsite: z.string().nullable(),
});

export type TransportPoint = z.infer<typeof transportPointSchema>;
export type TempleVisit = z.infer<typeof templeVisitSchema>;

// ── Facilities ───────────────────────────────────────────────────────────────

export const facilityAssertionSchema = z.object({
  facilityId: z.string().uuid(),
  status: z.enum(["available", "limited", "unavailable", "unknown"]),
  note: localizedTextSchema.nullable(),
  sourceId: z.string().uuid(),
  verifiedAt: z.string().datetime().nullable(),
});

export type FacilityAssertion = z.infer<typeof facilityAssertionSchema>;

// ── Specialities & Practices ─────────────────────────────────────────────────

export const templeSpecialitySchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  locale: z.enum(["en", "te"]),
  text: z.string(),
  displayOrder: z.number().int().min(0),
  sourceId: z.string().uuid(),
});

export const templePracticeSchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  locale: z.enum(["en", "te"]),
  name: z.string(),
  description: z.string(),
  sourceId: z.string().uuid(),
});

export type TempleSpeciality = z.infer<typeof templeSpecialitySchema>;
export type TemplePractice = z.infer<typeof templePracticeSchema>;

// ── Festivals ────────────────────────────────────────────────────────────────

export const festivalOccurrenceSchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  festivalId: z.string().uuid(),
  locale: z.enum(["en", "te"]),
  name: z.string(),
  description: z.string().nullable(),
  annualDate: z.string().nullable(),
  lunarDate: z.string().nullable(),
  sourceId: z.string().uuid(),
});

export type FestivalOccurrence = z.infer<typeof festivalOccurrenceSchema>;

// ── Media ────────────────────────────────────────────────────────────────────

export const mediaAssetSchema = z.object({
  id: z.string().uuid(),
  objectKey: z.string(),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  bytes: z.number().int().positive(),
  checksumSha256: z.string(),
  altText: localizedTextSchema,
  caption: localizedTextSchema.nullable(),
  creator: z.string().nullable(),
  sourceUrl: z.string().nullable(),
  rightsHolder: z.string().nullable(),
  license: z.enum([
    "owned",
    "cc_by",
    "cc_by_sa",
    "public_domain",
    "permission_granted",
  ]),
  permissionEvidenceKey: z.string().nullable(),
  expiresAt: z.string().datetime().nullable(),
  focalPointX: z.number(),
  focalPointY: z.number(),
  moderationStatus: z.enum(["pending", "approved", "rejected"]),
});

export type MediaAsset = z.infer<typeof mediaAssetSchema>;

// ── Sources ──────────────────────────────────────────────────────────────────

export const sourceTypeSchema = z.enum([
  "government_endowment",
  "official_temple_publication",
  "inscription_epigraphic",
  "peer_reviewed_scholarship",
  "academic_book",
  "heritage_institution",
  "archival_document",
  "reputable_news",
  "field_interview",
  "oral_tradition_interview",
  "official_website",
  "social_media_post",
  "other",
]);

export const sourceQualityLevelSchema = z.enum(["A", "B", "C", "D"]);

export const sourceSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  author: z.string().nullable(),
  publication: z.string().nullable(),
  publishedYear: z.number().int().nullable(),
  url: z.string().nullable(),
  type: sourceTypeSchema,
  qualityLevel: sourceQualityLevelSchema,
  note: z.string().nullable(),
  createdAt: z.string().datetime(),
});

export type SourceType = z.infer<typeof sourceTypeSchema>;
export type SourceQualityLevel = z.infer<typeof sourceQualityLevelSchema>;
export type Source = z.infer<typeof sourceSchema>;

// ── Sacred Routes ────────────────────────────────────────────────────────────

export const sacredRouteStopSchema = z.object({
  id: z.string().uuid(),
  routeId: z.string().uuid(),
  templeId: z.string().uuid(),
  stopOrder: z.number().int().min(0),
  note: localizedTextSchema.nullable(),
});

export const sacredRouteSchema = z.object({
  id: z.string().uuid(),
  stateId: z.string().uuid(),
  slug: z.string(),
  title: localizedTextSchema,
  summary: localizedTextSchema,
  theme: z.string(),
  geographicSpan: z.string(),
  suggestedDuration: z.string().nullable(),
  transportCaveat: z.string().nullable(),
  isIllustrativeLine: z.boolean(),
  status: z.enum(["draft", "published", "archived"]),
  sourceStatus: localizedTextSchema,
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type SacredRouteStop = z.infer<typeof sacredRouteStopSchema>;
export type SacredRoute = z.infer<typeof sacredRouteSchema>;

// ── Corrections ──────────────────────────────────────────────────────────────

export const correctionSubmissionSchema = z.object({
  id: z.string().uuid(),
  templeId: z.string().uuid(),
  field: z.string(),
  suggestedCorrection: z.string(),
  sourceUrl: z.string().nullable(),
  contactEmail: z.string().nullable(),
  consentGiven: z.boolean(),
  status: z.enum([
    "new",
    "triaged",
    "needs_source",
    "accepted",
    "rejected",
    "duplicate",
    "applied",
    "closed",
  ]),
  createdAt: z.string().datetime(),
});

export type CorrectionSubmission = z.infer<typeof correctionSubmissionSchema>;

// ── Editorial ────────────────────────────────────────────────────────────────

export const editorialReviewSchema = z.object({
  id: z.string().uuid(),
  recordId: z.string().uuid(),
  revisionId: z.string().uuid(),
  stage: z.enum(["editorial", "fact_check", "translation"]),
  decision: z.enum(["approved", "rejected", "needs_changes"]),
  reason: z.string(),
  blockingIssues: z.array(z.string()),
  reviewedBy: z.string().uuid(),
  reviewedAt: z.string().datetime(),
});

export const editorialRoleSchema = z.enum([
  "researcher",
  "translator",
  "editor",
  "fact_checker",
  "publisher",
  "admin",
]);

export type EditorialReview = z.infer<typeof editorialReviewSchema>;
export type EditorialRole = z.infer<typeof editorialRoleSchema>;

// ── Public API Response Types ────────────────────────────────────────────────

export const templeSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.object({
    primary: z.string(),
    local: z.string().nullable(),
  }),
  district: z.object({
    id: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    localName: z.string().nullable(),
  }),
  locality: z.string(),
  tradition: z.string(),
  traditionSlug: z.string().nullable().optional(),
  settings: z.array(z.string()),
  settingSlugs: z.array(z.string()).optional(),
  features: z.array(z.string()).optional(),
  location: z.object({
    latitude: z.number(),
    longitude: z.number(),
    accuracy: pointAccuracySchema,
  }),
  thumbnail: z
    .object({
      url: z.string(),
      width: z.number(),
      height: z.number(),
      alt: z.string(),
    })
    .nullable(),
  scheduleStatus: z.enum(["verified", "stale", "disputed", "unknown"]),
  schedule: z
    .object({
      timezone: z.string(),
      verificationStatus: z.enum(["verified", "stale", "disputed", "unknown"]),
      verifiedAt: z.string().nullable(),
      expiresAt: z.string().nullable(),
      weekly: z.array(
        z.object({
          dayOfWeek: z.number().int().min(1).max(7),
          opensAt: z.string(),
          closesAt: z.string(),
          label: z.string(),
        }),
      ),
      exceptions: z.array(
        z.object({
          startsAt: z.string(),
          endsAt: z.string(),
          status: z.string(),
        }),
      ),
    })
    .nullable()
    .optional(),
  sourceStatus: z.enum([
    "reviewed",
    "history_reviewed_visit_stale",
    "oral_tradition_only",
    "disputed",
    "unknown",
  ]),
  // How the record's public content is backed. Absent on legacy snapshots
  // (treated as "governed" — the human editorial track).
  evidenceTier: z.enum(["source_attributed", "community_attributed", "governed"]).optional(),
  saved: z.boolean(),
  canonicalUrl: z.string(),
});

export type TempleSummary = z.infer<typeof templeSummarySchema>;

// ── Filter types ─────────────────────────────────────────────────────────────

export const traditionFilterValues = [
  "vishnu",
  "shiva",
  "shakti",
  "narasimha",
  "rama",
  "sun",
  "ganapati",
  "hanuman",
  "subrahmanya",
  "syncretic",
  "other",
] as const;

export const settingFilterValues = [
  "hill",
  "river",
  "coast",
  "town",
  "forest",
  "cave",
  "island",
  "rural",
] as const;

export const facilityFilterValues = [
  "annadanam",
  "accommodation",
  "step_free_approach",
  "accessible_restroom",
  "major_festival",
  "official_online_info",
  "public_transport",
  "photography_permitted",
] as const;

export const filtersSchema = z.object({
  tradition: z.array(z.enum(traditionFilterValues)).default([]),
  setting: z.array(z.enum(settingFilterValues)).default([]),
  facility: z.array(z.enum(facilityFilterValues)).default([]),
  district: z.string().optional(),
});

export type Filters = z.infer<typeof filtersSchema>;

// ── Language ─────────────────────────────────────────────────────────────────

export const localeSchema = z.enum(["en", "te"]);
export type Locale = z.infer<typeof localeSchema>;

// ── Evidence & Governance ───────────────────────────────────────────────────

export const evidenceClassSchema = z.enum([
  "inscription",
  "scholarly_interpretation",
  "oral_tradition",
  "official_record",
]);

export type EvidenceClass = z.infer<typeof evidenceClassSchema>;

// ── Admin Roles & Users ─────────────────────────────────────────────────────

export const adminRoleSchema = z.enum([
  "researcher",
  "translator",
  "editor",
  "fact_checker",
  "publisher",
  "administrator",
]);

export type AdminRole = z.infer<typeof adminRoleSchema>;

// ── Jobs & Automation ───────────────────────────────────────────────────────

export const importJobSchema = z.object({
  id: z.string().uuid(),
  createdBy: z.string().uuid(),
  sourceFilename: z.string(),
  fileFormat: z.enum(["csv", "json"]),
  status: z.enum(["pending", "processing", "completed", "failed"]),
  totalRows: z.number().int().min(0),
  importedRows: z.number().int().min(0),
  errorLog: z.array(z.string()).nullable(),
  createdAt: z.string().datetime(),
  completedAt: z.string().datetime().nullable(),
});

export type ImportJob = z.infer<typeof importJobSchema>;

export const backgroundJobSchema = z.object({
  id: z.string().uuid(),
  jobType: z.string(),
  payload: z.record(z.string(), z.any()),
  status: z.enum(["queued", "processing", "succeeded", "failed"]),
  attempts: z.number().int().min(0),
  maxAttempts: z.number().int().min(1),
  errorDetails: z.string().nullable(),
  scheduledAt: z.string().datetime(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type BackgroundJob = z.infer<typeof backgroundJobSchema>;

// ── State Config ────────────────────────────────────────────────────────────

export const stateConfigSchema = z.object({
  id: z.string().uuid(),
  stateId: z.string().uuid(),
  supportedLocales: z.array(localeSchema),
  defaultLocale: localeSchema,
  mapExtent: z.object({
    minLng: z.number(),
    minLat: z.number(),
    maxLng: z.number(),
    maxLat: z.number(),
  }),
  coverageThreshold: z.number().int().min(1),
});

export type StateConfig = z.infer<typeof stateConfigSchema>;

// ── Saved Places Payload (dvara.saved-temple-ids.v1) ────────────────────────

export const savedPlacesPayloadSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string().datetime(),
  templeIds: z.array(z.string()),
});

export type SavedPlacesPayload = z.infer<typeof savedPlacesPayloadSchema>;
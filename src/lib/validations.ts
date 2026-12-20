import { z } from "zod";

// Bilingual Text Schema
export const bilingualTextSchema = z.object({
  en: z.string().min(1, "English text is required"),
  te: z.string().min(1, "Telugu text is required"),
});

// Coordinates Schema
export const coordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const districtCoordinatesSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  zoom: z.number().optional(),
});

// Epigraphical Record Schema
export const epigraphicalRecordSchema = z.object({
  inscriptionId: z.string().min(1, "Inscription ID is required"),
  ruler: z.string().min(1, "Ruler name is required"),
  dynasty: z.string().optional(),
  year: z.string().min(1, "Year/Period is required"),
  centuryCe: z.number().optional(),
  language: z.string().optional(),
  summary: z.string().min(1, "Summary is required"),
  sourceReference: z.string().optional(),
});

// Festival Schema
export const festivalSchema = z.object({
  name: z.string().min(1, "Festival name is required"),
  nameTe: z.string().optional(),
  tithiOrMonth: z.string().min(1, "Tithi or month is required"),
  description: z.string().min(1, "Description is required"),
  significance: z.string().optional(),
});

// Logistics Schema
export const logisticsSchema = z.object({
  dressCode: z.string().min(1, "Dress code information is required"),
  timings: z.string().min(1, "Temple timings are required"),
  morning: z.string().optional(),
  evening: z.string().optional(),
  nearestRail: z.string().min(1, "Nearest rail station is required"),
  nearestAirport: z.string().min(1, "Nearest airport is required"),
  accommodationAvailable: z.boolean().default(false),
  annadanamAvailable: z.boolean().optional().default(false),
  stepFreeApproach: z.boolean().optional().default(false),
  photographyPolicy: z.string().optional(),
  contactPhone: z.string().optional(),
  website: z.string().optional(),
});

// Image Schema
export const templeImageSchema = z.object({
  url: z.string().min(1, "Image URL is required"),
  caption: z.string().min(1, "Image caption is required"),
  credit: z.string().min(1, "Image credit is required"),
  isPrimary: z.boolean().optional().default(false),
});

// Setting & SettingIcon Enums
export const templeSettingEnum = z.enum([
  "Hill",
  "River",
  "Coast",
  "Town",
  "Forest",
  "Cave",
  "Island",
  "Rural",
]);

export const settingIconEnum = z.enum([
  "mountain",
  "waves",
  "building-2",
  "trees",
  "landmark",
  "compass",
]);

export const templeStatusEnum = z.enum([
  "published",
  "draft",
  "review",
  "archived",
]);
export const templeProminenceEnum = z.enum(["flagship", "standard"]);

// Create / Update Temple Schema
export const templeSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  name: bilingualTextSchema,
  locality: bilingualTextSchema,
  primaryDeity: z.string().min(1, "Primary deity is required"),
  deityTe: z.string().optional(),
  complexType: z.string().min(1, "Complex type is required"),
  tradition: z.string().min(1, "Tradition is required"),
  traditionTe: z.string().optional(),
  dynasty: z.string().min(1, "Dynasty is required"),
  architectureStyle: z.string().min(1, "Architecture style is required"),
  century: z.string().min(1, "Century is required"),
  centuryCe: z.number(),
  districtSlug: z.string().min(1, "District slug is required"),
  districtName: z.string().min(1, "District name is required"),
  districtNameTe: z.string().optional(),
  stateSlug: z.string().default("andhra-pradesh"),
  setting: templeSettingEnum,
  settingIcon: settingIconEnum,
  coordinates: coordinatesSchema,
  sthalaPurana: z
    .string()
    .min(10, "Sthala purana must be at least 10 characters"),
  sthalaPuranaTe: z.string().optional(),
  overview: z.string().min(10, "Overview must be at least 10 characters"),
  overviewTe: z.string().optional(),
  architecturalHighlights: z
    .array(z.string())
    .min(1, "At least one architectural highlight is required"),
  epigraphicalRecords: z.array(epigraphicalRecordSchema).default([]),
  festivals: z.array(festivalSchema).default([]),
  logistics: logisticsSchema,
  sources: z.array(z.string()).default([]),
  status: templeStatusEnum.default("published"),
  prominence: templeProminenceEnum.default("standard"),
  images: z.array(templeImageSchema).default([]),
  tags: z.array(z.string()).default([]),
  rating: z.number().min(0).max(5).optional(),
  visitingHours: z.string().optional(),
  isFeatured: z.boolean().optional().default(false),
});

export const updateTempleSchema = templeSchema.partial().omit({ id: true });

// ── Strict Admin Workbench Temple Editor Schemas ─────────────────────────────

const adminBilingualNameSchema = z
  .object({
    en: z.string().trim().min(1, "English temple name is required"),
    te: z.string().optional().default(""),
  })
  .strict();

const adminBilingualLocalitySchema = z
  .object({
    en: z.string().optional().default(""),
    te: z.string().optional().default(""),
  })
  .strict();

const adminCoordinatesSchema = z
  .object({
    lat: z
      .number()
      .finite()
      .min(-90, "Latitude must be between -90 and 90")
      .max(90, "Latitude must be between -90 and 90"),
    lng: z
      .number()
      .finite()
      .min(-180, "Longitude must be between -180 and 180")
      .max(180, "Longitude must be between -180 and 180"),
  })
  .strict();

const adminEpigraphicalRecordSchema = z
  .object({
    inscriptionId: z.string().optional().default(""),
    ruler: z.string().optional().default(""),
    dynasty: z.string().optional(),
    year: z.string().optional().default(""),
    centuryCe: z.number().finite().optional(),
    language: z.string().optional(),
    summary: z.string().optional().default(""),
    sourceReference: z.string().optional(),
  })
  .strict();

const adminFestivalSchema = z
  .object({
    name: z.string().min(1, "Festival name is required"),
    nameTe: z.string().optional(),
    tithiOrMonth: z.string().optional().default(""),
    description: z.string().optional().default(""),
    significance: z.string().optional(),
  })
  .strict();

const adminLogisticsSchema = z
  .object({
    dressCode: z.string().optional().default(""),
    timings: z.string().optional().default(""),
    morning: z.string().optional(),
    evening: z.string().optional(),
    nearestRail: z.string().optional().default(""),
    nearestAirport: z.string().optional().default(""),
    accommodationAvailable: z.boolean().optional().default(false),
    annadanamAvailable: z.boolean().optional(),
    stepFreeApproach: z.boolean().optional(),
    photographyPolicy: z.string().optional(),
    contactPhone: z.string().optional(),
    website: z.string().optional(),
  })
  .strict();

const adminTempleImageSchema = z
  .object({
    url: z.string().min(1, "Image URL is required"),
    caption: z.string().optional().default(""),
    credit: z.string().optional().default(""),
    isPrimary: z.boolean().optional().default(false),
  })
  .strict();

const adminTempleStatusEnum = z.enum([
  "published",
  "draft",
  "review",
  "needs_sources",
  "ready_to_publish",
  "archived",
]);

const adminTempleSettingEnum = z.enum([
  "Hill",
  "River",
  "Coast",
  "Town",
  "Forest",
  "Cave",
  "Island",
  "Rural",
  "",
]);

const adminTempleBaseShape = {
  id: z.string().optional(),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  name: adminBilingualNameSchema,
  locality: adminBilingualLocalitySchema.optional(),
  primaryDeity: z.string().optional(),
  deityTe: z.string().optional(),
  complexType: z.string().optional(),
  tradition: z.string().optional(),
  traditionTe: z.string().optional(),
  dynasty: z.string().optional(),
  architectureStyle: z.string().optional(),
  century: z.string().optional(),
  centuryCe: z.number().finite().optional(),
  districtSlug: z.string().optional(),
  districtName: z.string().optional(),
  districtNameTe: z.string().optional(),
  stateSlug: z.string().optional(),
  setting: adminTempleSettingEnum.optional(),
  settingIcon: settingIconEnum.optional(),
  coordinates: adminCoordinatesSchema.optional(),
  sthalaPurana: z.string().optional(),
  sthalaPuranaTe: z.string().optional(),
  sthalaVriksha: z.string().optional(),
  sacredTirtha: z.string().optional(),
  overview: z.string().optional(),
  overviewTe: z.string().optional(),
  architecturalHighlights: z.array(z.string()).optional(),
  epigraphicalRecords: z.array(adminEpigraphicalRecordSchema).optional(),
  festivals: z.array(adminFestivalSchema).optional(),
  logistics: adminLogisticsSchema.optional(),
  sources: z.array(z.string()).optional(),
  status: adminTempleStatusEnum.optional(),
  prominence: templeProminenceEnum.optional(),
  evidenceTier: z
    .enum(["source_attributed", "community_attributed", "governed"])
    .optional(),
  autoAdmittedAt: z.string().optional(),
  images: z.array(adminTempleImageSchema).optional(),
  tags: z.array(z.string()).optional(),
  rating: z.number().min(0).max(5).optional(),
  isFeatured: z.boolean().optional(),
};

export const adminTempleCreateSchema = z.object(adminTempleBaseShape).strict();

export const adminTempleUpdateSchema = z
  .object({
    ...adminTempleBaseShape,
    slug: z
      .string()
      .trim()
      .min(1, "Slug cannot be empty")
      .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens")
      .optional(),
    name: adminBilingualNameSchema.optional(),
    correctionId: z.string().uuid("Invalid correction ID").optional(),
  })
  .strict();

export function formatZodFieldErrors(
  error: z.ZodError,
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    if (
      issue.code === "unrecognized_keys" &&
      "keys" in issue &&
      Array.isArray(issue.keys)
    ) {
      const prefix = issue.path.length > 0 ? `${issue.path.join(".")}.` : "";
      for (const key of issue.keys) {
        fieldErrors[`${prefix}${String(key)}`] =
          `Unrecognized field: ${String(key)}`;
      }
      continue;
    }
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
    if (key === "name.en" && !fieldErrors.nameEn) {
      fieldErrors.nameEn = issue.message;
    }
  }
  return fieldErrors;
}

// District Schema
export const geographicalRegionEnum = z.enum([
  "Coastal Andhra",
  "Rayalaseema",
  "Uttarandhra",
]);

export const districtSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(2).max(5),
  slug: z.string().min(1),
  name: bilingualTextSchema,
  stateSlug: z.string().default("andhra-pradesh"),
  headquarters: z.string().min(1),
  geographicalRegion: geographicalRegionEnum,
  rivers: z.array(z.string()).default([]),
  culturalSummary: z.string().min(10),
  culturalSummaryTe: z.string().optional(),
  historicalSignificance: z.string().min(10),
  templeCount: z.number().int().min(0).default(0),
  coordinates: districtCoordinatesSchema,
  featuredTemples: z.array(z.string()).optional(),
});

export const updateDistrictSchema = districtSchema.partial().omit({ id: true });

// Route Waypoint Schema
export const routeWaypointSchema = z.object({
  templeId: z.string().min(1),
  templeSlug: z.string().min(1),
  templeName: bilingualTextSchema,
  order: z.number().int().min(1),
  recommendedStay: z.string().min(1),
  coordinates: coordinatesSchema.optional(),
  notes: z.string().optional(),
});

// Route Schema
export const pilgrimageRouteSchema = z.object({
  id: z.string().optional(),
  slug: z.string().min(1),
  title: bilingualTextSchema,
  description: z.string().min(10),
  descriptionTe: z.string().optional(),
  theme: z.string().min(1),
  geographicSpan: z.string().min(1),
  waypoints: z
    .array(routeWaypointSchema)
    .min(2, "Routes require at least 2 waypoints"),
  totalDistanceKm: z.number().positive(),
  estimatedDays: z.number().positive(),
  transportAdvice: z.string().optional(),
  status: z.enum(["published", "draft"]).default("published"),
  isFeatured: z.boolean().optional().default(false),
});

export const updatePilgrimageRouteSchema = pilgrimageRouteSchema
  .partial()
  .omit({ id: true });

// Source Citation Schema
export const sourceCitationTypeEnum = z.enum([
  "epigraphical",
  "literary",
  "gazetteer",
  "field_survey",
  "scholarly_work",
]);

export const sourceCitationSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  authorOrInscriber: z.string().min(1, "Author or inscriber is required"),
  type: sourceCitationTypeEnum,
  yearOrPeriod: z.string().min(1, "Year or period is required"),
  referenceNumber: z.string().min(1, "Reference number is required"),
  excerpt: z.string().min(5, "Excerpt must be at least 5 characters"),
  url: z.string().optional(),
  qualityLevel: z.enum(["A", "B", "C", "D"]).optional().default("A"),
});

// Correction Submission Schema
export const correctionCategoryEnum = z.enum([
  "sthala_purana",
  "epigraphy",
  "logistics",
  "architecture",
  "coordinates",
  "other",
]);

export const correctionStatusEnum = z.enum([
  "pending",
  "approved",
  "rejected",
  "in_review",
]);

export const correctionSubmissionSchema = z.object({
  consentGiven: z.boolean().optional(),
  captchaToken: z.string().max(2048).optional(),
  templeId: z.string().optional(),
  templeSlug: z.string().optional(),
  templeName: z.string().min(1, "Temple name is required"),
  submittedBy: z.string().min(1, "Your name is required"),
  email: z.string().email("Valid email address is required"),
  category: correctionCategoryEnum,
  proposedChanges: z
    .string()
    .min(10, "Proposed changes must be at least 10 characters"),
  sourceReferences: z.string().optional(),
});

export const updateCorrectionSchema = z.object({
  status: correctionStatusEnum,
  notes: z.string().optional(),
});

// Media Item Schema
export const mediaItemSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1),
  url: z.string().min(1),
  type: z.enum(["photo", "floor_plan", "inscription_photo", "diagram"]),
  templeId: z.string().optional(),
  templeName: z.string().optional(),
  districtSlug: z.string().optional(),
  license: z.string().default("CC BY-SA 4.0"),
  credit: z.string().min(1),
  tags: z.array(z.string()).default([]),
  width: z.number().optional(),
  height: z.number().optional(),
});

export const templeFilterQuerySchema = z.object({
  state: z.string().optional(),
  stateSlug: z.string().optional(),
  search: z.string().optional(),
  district: z.string().optional(),
  deity: z.string().optional(),
  tradition: z.preprocess(
    (v) =>
      v === undefined || v === null
        ? undefined
        : Array.isArray(v)
          ? v
          : typeof v === "string"
            ? [v]
            : v,
    z.array(z.string()).optional(),
  ),
  dynasty: z.string().optional(),
  architecture: z.string().optional(),
  tag: z.string().optional(),
  setting: z.preprocess(
    (v) =>
      v === undefined || v === null
        ? undefined
        : Array.isArray(v)
          ? v
          : typeof v === "string"
            ? [v]
            : v,
    z.array(z.string()).optional(),
  ),
  facility: z.preprocess(
    (v) =>
      v === undefined || v === null
        ? undefined
        : Array.isArray(v)
          ? v
          : typeof v === "string"
            ? [v]
            : v,
    z.array(z.string()).optional(),
  ),
  bbox: z.string().optional(),
  cursor: z.string().optional(),
  status: templeStatusEnum.optional(),
  prominence: templeProminenceEnum.optional(),
  isFeatured: z
    .string()
    .transform((val) => val === "true")
    .optional(),
  sort: z
    .enum([
      "name",
      "recently-reviewed",
      "prominence",
      "centuryCe",
      "district",
      "recent",
      "distance",
    ])
    .optional()
    .default("name"),
  order: z.enum(["asc", "desc"]).optional().default("asc"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const searchQuerySchema = z.object({
  state: z.string().optional(),
  stateSlug: z.string().optional(),
  q: z.string().min(1, "Search query 'q' cannot be empty"),
  locale: z.enum(["en", "te"]).optional().default("en"),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

import { z } from "zod/v4";

// ── Temple ───────────────────────────────────────────────────────────────────

const pointAccuracySchema = z.enum([
  "entrance_verified",
  "site_centroid_verified",
  "locality_approximate",
  "unverified",
]);

export type PointAccuracy = z.infer<typeof pointAccuracySchema>;

// ── Public API Response Types ────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const templeSummarySchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  name: z.object({
    primary: z.string(),
    local: z.string().nullable(),
    localLang: z.string().nullable().optional(),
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
  evidenceTier: z
    .enum(["source_attributed", "community_attributed", "governed"])
    .optional(),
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

import { z } from "zod";

const templeStatusEnum = z.enum(["published", "draft", "review", "archived"]);
const templeProminenceEnum = z.enum(["flagship", "standard"]);

// Correction Submission Schema
const correctionCategoryEnum = z.enum([
  "sthala_purana",
  "epigraphy",
  "logistics",
  "architecture",
  "coordinates",
  "other",
]);

const correctionStatusEnum = z.enum([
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

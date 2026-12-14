import { z } from "zod";
import { dossierSchema } from "./dossier";

export { dossierSchema };
export const placeSummarySchema = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.enum(["verified", "approximate", "unverified"]),
  stateSlug: z.string(),
  districtSlug: z.string().nullable(),
  tradition: z.string().nullable(),
  setting: z.string().nullable(),
  attribution: z.object({
    name: z.string().min(1),
    url: z.httpUrl(),
    license: z.string().min(1),
  }),
  hasDossier: z.boolean(),
  distanceKm: z.number().nonnegative().optional(),
});
export const placeSchema = placeSummarySchema.extend({
  dossier: dossierSchema.nullable(),
});
export const placeResponseSchema = z.object({ data: placeSchema });
export const placeListSchema = z.object({
  items: z.array(placeSummarySchema),
  hasMore: z.boolean(),
  nextCursor: z.string().nullable(),
});
export const catalogVersionSchema = z.object({
  data: z.object({ version: z.string().regex(/^\d+$/) }),
});
export type PlaceDetail = z.infer<typeof placeSchema>;
export type PlaceSummary = z.infer<typeof placeSummarySchema>;

export const stateListSchema = z.object({
  success: z.literal(true),
  data: z.array(
    z.object({
      id: z.uuid(),
      code: z.string(),
      slug: z.string(),
      name: z.object({ en: z.string(), te: z.string().nullable() }),
      countryCode: z.literal("IN"),
      districtCount: z.number().int().nonnegative(),
      publishedTempleCount: z.number().int().nonnegative(),
      status: z.literal("active"),
    }),
  ),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

export const correctionAcceptedSchema = z.object({
  id: z.uuid(),
  status: z.literal("accepted"),
  requestId: z.string(),
});

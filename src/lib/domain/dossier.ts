import { z } from "zod";

const text = z.string().trim().min(1);
export const dossierSchema = z.strictObject({
  summary: text.optional(),
  translations: z
    .record(z.string(), z.strictObject({ summary: text }))
    .optional(),
  claims: z
    .array(
      z.strictObject({
        kind: z.enum([
          "inscription",
          "official_record",
          "scholarly",
          "oral_tradition",
        ]),
        text,
        citations: z
          .array(z.strictObject({ title: text, url: z.httpUrl() }))
          .min(1),
      }),
    )
    .min(1),
  visit: z
    .strictObject({
      text,
      verified_at: z.iso.datetime({ offset: true }),
      expires_at: z.iso.datetime({ offset: true }),
    })
    .optional(),
});
export type DossierSnapshot = z.infer<typeof dossierSchema>;

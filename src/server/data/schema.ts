import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .min(3)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase words separated by hyphens");

const nullableText = z.string().trim().min(1).nullable();
const isoDateTime = z.iso.datetime({ offset: true });

export const verificationStatusSchema = z.enum(["unverified", "verified"]);
export const specimenStatusSchema = z.enum(["draft", "verified", "retired"]);
export const imageAngleSchema = z.enum(["overall", "macro", "reverse", "border", "label"]);
export const sourceTypeSchema = z.enum([
  "own_photo",
  "museum_open_access",
  "wikimedia",
  "written_permission",
]);

export const featureDataSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(2000),
  photoGuidance: z.string().trim().min(10).max(1000),
});

export const giRecordDataSchema = z.object({
  giNumber: nullableText,
  registrationYear: z.number().int().min(1900).max(2100).nullable(),
  applicant: nullableText,
  goodsClass: nullableText,
  status: nullableText,
  sourceUrl: z.url().nullable(),
  sourceTitle: nullableText,
  verifiedAt: isoDateTime.nullable(),
  verifiedBy: nullableText,
  verificationStatus: verificationStatusSchema,
  isPublished: z.boolean(),
  notes: nullableText,
});

export const odopRecordDataSchema = z.object({
  state: z.string().trim().min(2),
  district: z.string().trim().min(2),
  productName: z.string().trim().min(2),
  sourceUrl: z.url(),
  sourceTitle: nullableText,
  verifiedAt: isoDateTime,
  verifiedBy: nullableText,
});

export const craftDataSchema = z.object({
  slug: slugSchema,
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(300),
  description: z.string().trim().min(40).max(3000),
  state: nullableText,
  district: nullableText,
  verificationStatus: verificationStatusSchema,
  distinguishingFeatures: z.array(featureDataSchema).min(1).max(12),
  giRecord: giRecordDataSchema,
  odopRecord: odopRecordDataSchema.nullable(),
});

export const craftDataArraySchema = z
  .array(craftDataSchema)
  .min(1)
  .superRefine((crafts, ctx) => {
    const craftSlugs = new Set<string>();

    for (const [craftIndex, craft] of crafts.entries()) {
      if (craftSlugs.has(craft.slug)) {
        ctx.addIssue({
          code: "custom",
          path: [craftIndex, "slug"],
          message: `duplicate craft slug: ${craft.slug}`,
        });
      }
      craftSlugs.add(craft.slug);

      const featureSlugs = new Set<string>();
      for (const [featureIndex, feature] of craft.distinguishingFeatures.entries()) {
        if (featureSlugs.has(feature.slug)) {
          ctx.addIssue({
            code: "custom",
            path: [craftIndex, "distinguishingFeatures", featureIndex, "slug"],
            message: `duplicate feature slug: ${feature.slug}`,
          });
        }
        featureSlugs.add(feature.slug);
      }
    }
  });

export const specimenManifestSchema = z.object({
  id: z.string().trim().min(1).max(120),
  craftSlug: slugSchema,
  title: z.string().trim().min(2).max(200),
  maker: nullableText,
  workshop: nullableText,
  place: nullableText,
  period: nullableText,
  materials: nullableText,
  technique: nullableText,
  dimensions: nullableText,
  provenanceNote: z.string().trim().min(10).max(3000),
  sourceType: sourceTypeSchema,
  sourceUrl: z.url().nullable(),
  sourceRecordId: nullableText,
  licence: z.string().trim().min(1).max(200),
  licenceUrl: z.url().nullable(),
  creditLine: z.string().trim().min(1).max(500),
  dateChecked: z.iso.date(),
  checkedBy: z.string().trim().min(2).max(120),
  sha256Original: z.string().regex(/^[a-f0-9]{64}$/, "must be a lowercase SHA-256 hex digest"),
  sha256Stored: z.string().regex(/^[a-f0-9]{64}$/, "must be a lowercase SHA-256 hex digest"),
  angles: z
    .array(
      z.object({
        angle: imageAngleSchema,
        file: z.string().trim().min(1),
        width: z.number().int().positive(),
        height: z.number().int().positive(),
      }),
    )
    .min(1),
  notes: nullableText,
  status: specimenStatusSchema,
  verifiedBy: nullableText.default(null),
  verifiedAt: isoDateTime.nullable().default(null),
});

export const specimenManifestArraySchema = z.array(specimenManifestSchema);

export type CraftData = z.infer<typeof craftDataSchema>;
export type FeatureData = z.infer<typeof featureDataSchema>;
export type GiRecordData = z.infer<typeof giRecordDataSchema>;
export type OdopRecordData = z.infer<typeof odopRecordDataSchema>;
export type SpecimenManifest = z.infer<typeof specimenManifestSchema>;

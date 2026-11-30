import { z } from "zod";

export const craftUpdateSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  summary: z.string().trim().min(20).max(300),
  description: z.string().trim().min(40).max(3000),
  state: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().min(2).max(80).nullable(),
  ),
  district: z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().min(2).max(80).nullable(),
  ),
});

export const craftCreateSchema = craftUpdateSchema.omit({ id: true }).extend({
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens."),
});

export const featureUpsertSchema = z.object({
  craftId: z.uuid(),
  featureId: z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : value),
    z.uuid().nullable(),
  ),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase words separated by hyphens."),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(20).max(2000),
  photoGuidance: z.string().trim().min(10).max(1000),
  weight: z.preprocess(
    (value) => Number(value),
    z.number().min(0.01, "Weight must be at least 0.01.").max(9.99),
  ),
  displayOrder: z.preprocess((value) => Number(value), z.number().int().min(0).max(1000)),
  isActive: z.preprocess((value) => value === "on" || value === "true", z.boolean()),
});

export const giUpdateSchema = z
  .object({
    craftId: z.uuid(),
    giNumber: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(120).nullable(),
    ),
    registrationYear: z.preprocess(
      (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
      z.number().int().min(1900).max(2100).nullable(),
    ),
    applicant: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(300).nullable(),
    ),
    goodsClass: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(200).nullable(),
    ),
    status: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(120).nullable(),
    ),
    sourceUrl: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z
        .url("Use the full official source URL.")
        .refine(
          (value) => value.startsWith("http://") || value.startsWith("https://"),
          "Use the full official http or https source URL.",
        )
        .nullable(),
    ),
    sourceTitle: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(300).nullable(),
    ),
    notes: z.preprocess(
      (value) => (typeof value === "string" && value.trim() === "" ? null : value),
      z.string().trim().min(1).max(2000).nullable(),
    ),
    verificationStatus: z.enum(["unverified", "verified"]),
    isPublished: z.preprocess((value) => value === "on" || value === "true", z.boolean()),
  })
  .superRefine((value, context) => {
    if (value.verificationStatus === "verified" && !value.sourceUrl) {
      context.addIssue({
        code: "custom",
        path: ["sourceUrl"],
        message: "A GI record cannot be marked verified without a source URL.",
      });
    }

    if (value.isPublished && value.verificationStatus !== "verified") {
      context.addIssue({
        code: "custom",
        path: ["isPublished"],
        message: "Publish only after the record is verified.",
      });
    }
  });

export type CraftUpdateValues = z.infer<typeof craftUpdateSchema>;
export type FeatureUpsertValues = z.infer<typeof featureUpsertSchema>;
export type GiUpdateValues = z.infer<typeof giUpdateSchema>;

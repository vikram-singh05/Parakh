import { z } from "zod";

const nullableText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? null : value),
    z.string().trim().min(1).max(max).nullable(),
  );

const nullableUrl = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z
    .url("Use a full http or https URL.")
    .refine(
      (value) => value.startsWith("http://") || value.startsWith("https://"),
      "Use a full http or https URL.",
    )
    .nullable(),
);

export const sourceTypeSchema = z.enum([
  "own_photo",
  "museum_open_access",
  "wikimedia",
  "written_permission",
]);

export const specimenFieldsSchema = z.object({
  craftId: z.uuid(),
  title: z.string().trim().min(2, "Use at least 2 characters.").max(200),
  description: z
    .string()
    .trim()
    .min(20, "Describe the object in at least 20 characters.")
    .max(3000),
  maker: nullableText(200),
  workshop: nullableText(200),
  place: nullableText(200),
  period: nullableText(200),
  materials: nullableText(300),
  technique: nullableText(300),
  dimensions: nullableText(200),
  provenanceNote: z
    .string()
    .trim()
    .min(20, "Record where the object came from and what the source says.")
    .max(3000),
  sourceType: sourceTypeSchema,
  sourceUrl: nullableUrl,
  licence: z.string().trim().min(1, "Record the licence.").max(200),
  licenceUrl: nullableUrl,
  creditLine: z.string().trim().min(1, "Record the credit line.").max(500),
});

export const specimenCreateSchema = specimenFieldsSchema;
export const specimenUpdateSchema = specimenFieldsSchema.extend({ id: z.uuid() });

export const specimenTransitionSchema = z.object({
  specimenId: z.uuid(),
  transition: z.enum(["verify", "retire"]),
});

export const imageUploadSchema = z.object({
  angle: z.enum(["overall", "macro", "reverse", "border", "label"]),
  altText: z
    .string()
    .trim()
    .min(10, "Describe what the image shows in at least 10 characters.")
    .max(300),
});

export type SpecimenFormValues = z.infer<typeof specimenFieldsSchema>;

export type SpecimenFormRecord = {
  id: string;
  craftId: string;
  craftName: string;
  title: string;
  description: string;
  maker: string | null;
  workshop: string | null;
  place: string | null;
  period: string | null;
  materials: string | null;
  technique: string | null;
  dimensions: string | null;
  provenanceNote: string;
  sourceType: string;
  sourceUrl: string | null;
  licence: string;
  licenceUrl: string | null;
  creditLine: string;
};
export type SpecimenCreateValues = z.infer<typeof specimenCreateSchema>;
export type SpecimenUpdateValues = z.infer<typeof specimenUpdateSchema>;

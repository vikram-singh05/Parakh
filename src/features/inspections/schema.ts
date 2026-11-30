import { z } from "zod";
import { INSPECTION_ANGLES } from "./angles";

export const inspectionIdSchema = z.uuid();

export const shareTokenSchema = z
  .string()
  .min(16)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, "Malformed share token.");

export const inspectionImageAngleSchema = z.enum(INSPECTION_ANGLES);

export const shareInspectionSchema = z.object({
  inspectionId: z.uuid(),
  enabled: z.enum(["true", "false"]),
});

export const deleteInspectionSchema = z.object({
  inspectionId: z.uuid(),
});

export const requestReviewSchema = z.object({
  inspectionId: z.uuid(),
});

export const reviewNoteSchema = z.object({
  inspectionId: z.uuid(),
  note: z
    .string()
    .trim()
    .min(20, "Write at least 20 characters so the note is useful.")
    .max(2000, "Keep the note under 2,000 characters."),
});

export const inspectionCreateSchema = z.object({
  angles: z.array(inspectionImageAngleSchema).min(3).max(5),
});

export type ShareInspectionValues = z.infer<typeof shareInspectionSchema>;
export type DeleteInspectionValues = z.infer<typeof deleteInspectionSchema>;
export type RequestReviewValues = z.infer<typeof requestReviewSchema>;
export type ReviewNoteValues = z.infer<typeof reviewNoteSchema>;

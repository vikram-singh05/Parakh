import { pgEnum } from "drizzle-orm/pg-core";

export const verificationStatusEnum = pgEnum("verification_status", ["unverified", "verified"]);

export const specimenStatusEnum = pgEnum("specimen_status", ["draft", "verified", "retired"]);

export const inspectionStatusEnum = pgEnum("inspection_status", [
  "queued",
  "analysing",
  "complete",
  "failed",
]);

export const bandEnum = pgEnum("band", ["consistent", "mixed", "inconsistent", "inconclusive"]);

export const confidenceEnum = pgEnum("confidence", ["low", "medium", "high"]);

export const indicatorVerdictEnum = pgEnum("indicator_verdict", [
  "supports",
  "neutral",
  "concern",
  "not_assessable",
]);

export const imageAngleEnum = pgEnum("image_angle", [
  "overall",
  "macro",
  "reverse",
  "border",
  "label",
]);

export const reviewStatusEnum = pgEnum("review_status", ["pending", "answered"]);

export const sourceTypeEnum = pgEnum("source_type", [
  "own_photo",
  "museum_open_access",
  "wikimedia",
  "written_permission",
]);

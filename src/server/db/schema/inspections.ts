import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { craft, feature } from "./crafts";
import {
  bandEnum,
  confidenceEnum,
  imageAngleEnum,
  indicatorVerdictEnum,
  inspectionStatusEnum,
  reviewStatusEnum,
} from "./enums";
import { referenceImage } from "./specimens";

export const inspection = pgTable(
  "inspection",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    // Guests may run one inspection per day; their browser token is stored as
    // a hash, never as the raw cookie value.
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    guestTokenHash: text("guest_token_hash"),
    craftId: uuid("craft_id").references(() => craft.id, { onDelete: "set null" }),
    status: inspectionStatusEnum("status").default("queued").notNull(),
    band: bandEnum("band"),
    bandConfidence: confidenceEnum("band_confidence"),
    bandReason: text("band_reason"),
    bestSimilarity: numeric("best_similarity", { precision: 5, scale: 4 }),
    runnerUpSimilarity: numeric("runner_up_similarity", { precision: 5, scale: 4 }),
    craftMargin: numeric("craft_margin", { precision: 5, scale: 4 }),
    coverage: numeric("coverage", { precision: 4, scale: 3 }),
    weightedScore: numeric("weighted_score", { precision: 5, scale: 4 }),
    scoringConfigVersion: text("scoring_config_version").notNull(),
    embeddingModel: text("embedding_model").notNull(),
    visionModel: text("vision_model"),
    ipHash: text("ip_hash"),
    shareToken: text("share_token").unique(),
    shareEnabled: boolean("share_enabled").default(false).notNull(),
    failureCode: text("failure_code"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    index("inspection_user_created_idx").on(t.userId, t.createdAt),
    index("inspection_guest_token_idx").on(t.guestTokenHash),
    index("inspection_craft_idx").on(t.craftId),
  ],
);

export const inspectionImage = pgTable(
  "inspection_image",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspection.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    byteSize: integer("byte_size").notNull(),
    angle: imageAngleEnum("angle").notNull(),
    blurScore: numeric("blur_score", { precision: 8, scale: 4 }),
    brightness: numeric("brightness", { precision: 6, scale: 3 }),
    glareScore: numeric("glare_score", { precision: 6, scale: 3 }),
    qualityPassed: boolean("quality_passed").notNull(),
    embedding: vector("embedding", { dimensions: 512 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("inspection_image_inspection_idx").on(t.inspectionId)],
);

export const inspectionMatch = pgTable(
  "inspection_match",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspection.id, { onDelete: "cascade" }),
    referenceImageId: uuid("reference_image_id")
      .notNull()
      .references(() => referenceImage.id, { onDelete: "restrict" }),
    similarity: numeric("similarity", { precision: 5, scale: 4 }).notNull(),
    rank: integer("rank").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("inspection_match_unique_idx").on(t.inspectionId, t.referenceImageId),
    index("inspection_match_reference_idx").on(t.referenceImageId),
  ],
);

export const indicatorResult = pgTable(
  "indicator_result",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspection.id, { onDelete: "cascade" }),
    featureId: uuid("feature_id")
      .notNull()
      .references(() => feature.id, { onDelete: "restrict" }),
    verdict: indicatorVerdictEnum("verdict").notNull(),
    confidence: confidenceEnum("confidence").notNull(),
    observation: text("observation").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("indicator_result_unique_idx").on(t.inspectionId, t.featureId),
    index("indicator_result_feature_idx").on(t.featureId),
  ],
);

export const inspectionReview = pgTable(
  "inspection_review",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    inspectionId: uuid("inspection_id")
      .notNull()
      .references(() => inspection.id, { onDelete: "cascade" }),
    requestedBy: text("requested_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: reviewStatusEnum("status").default("pending").notNull(),
    note: text("note"),
    respondedBy: text("responded_by").references(() => user.id, { onDelete: "set null" }),
    requestedAt: timestamp("requested_at", { withTimezone: true }).defaultNow().notNull(),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("inspection_review_inspection_idx").on(t.inspectionId),
    index("inspection_review_status_idx").on(t.status, t.requestedAt),
    index("inspection_review_requester_idx").on(t.requestedBy, t.requestedAt),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    before: jsonb("before"),
    after: jsonb("after"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("audit_log_entity_idx").on(t.entityType, t.entityId),
    index("audit_log_actor_idx").on(t.actorId, t.createdAt),
  ],
);

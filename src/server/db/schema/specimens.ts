import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { craft } from "./crafts";
import { imageAngleEnum, sourceTypeEnum, specimenStatusEnum } from "./enums";

export const specimen = pgTable(
  "specimen",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    craftId: uuid("craft_id")
      .notNull()
      .references(() => craft.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    maker: text("maker"),
    workshop: text("workshop"),
    place: text("place"),
    period: text("period"),
    materials: text("materials"),
    technique: text("technique"),
    dimensions: text("dimensions"),
    provenanceNote: text("provenance_note").notNull(),
    licence: text("licence").notNull(),
    licenceUrl: text("licence_url"),
    creditLine: text("credit_line").notNull(),
    sourceUrl: text("source_url"),
    sourceType: sourceTypeEnum("source_type").notNull(),
    status: specimenStatusEnum("status").default("draft").notNull(),
    isFeatured: boolean("is_featured").default(false).notNull(),
    verifiedBy: text("verified_by").references(() => user.id, { onDelete: "set null" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("specimen_craft_status_idx").on(t.craftId, t.status),
    check(
      "specimen_verified_provenance",
      sql`${t.status} <> 'verified' or (${t.verifiedBy} is not null and ${t.verifiedAt} is not null and length(trim(${t.licence})) > 0 and length(trim(${t.creditLine})) > 0)`,
    ),
  ],
);

export const referenceImage = pgTable(
  "reference_image",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    specimenId: uuid("specimen_id")
      .notNull()
      .references(() => specimen.id, { onDelete: "cascade" }),
    storagePath: text("storage_path").notNull().unique(),
    mimeType: text("mime_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    byteSize: integer("byte_size").notNull(),
    angle: imageAngleEnum("angle").notNull(),
    altText: text("alt_text").notNull(),
    checksum: text("checksum").notNull(),
    embedding: vector("embedding", { dimensions: 512 }).notNull(),
    embeddingModel: text("embedding_model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("reference_image_embedding_idx").using("hnsw", t.embedding.op("vector_cosine_ops")),
    index("reference_image_specimen_idx").on(t.specimenId),
  ],
);

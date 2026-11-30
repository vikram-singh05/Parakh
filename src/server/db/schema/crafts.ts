import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { verificationStatusEnum } from "./enums";

export const craft = pgTable("craft", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  state: text("state"),
  district: text("district"),
  verificationStatus: verificationStatusEnum("verification_status").default("unverified").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const feature = pgTable(
  "feature",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    craftId: uuid("craft_id")
      .notNull()
      .references(() => craft.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    photoGuidance: text("photo_guidance").notNull(),
    weight: numeric("weight", { precision: 3, scale: 2 }).default("1.00").notNull(),
    displayOrder: integer("display_order").default(0).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex("feature_craft_slug_idx").on(t.craftId, t.slug),
    index("feature_craft_order_idx").on(t.craftId, t.displayOrder),
  ],
);

export const giRecord = pgTable(
  "gi_record",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    craftId: uuid("craft_id")
      .notNull()
      .unique()
      .references(() => craft.id, { onDelete: "cascade" }),
    giNumber: text("gi_number"),
    registrationYear: integer("registration_year"),
    applicant: text("applicant"),
    goodsClass: text("goods_class"),
    status: text("status"),
    sourceUrl: text("source_url"),
    sourceTitle: text("source_title"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verifiedBy: text("verified_by").references(() => user.id, { onDelete: "set null" }),
    verificationStatus: verificationStatusEnum("verification_status")
      .default("unverified")
      .notNull(),
    isPublished: boolean("is_published").default(false).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    check(
      "gi_record_verified_source",
      sql`${t.verificationStatus} <> 'verified' or (${t.sourceUrl} is not null and length(trim(${t.sourceUrl})) > 0)`,
    ),
    check(
      "gi_record_publishable",
      sql`not ${t.isPublished} or (${t.sourceUrl} is not null and ${t.verifiedAt} is not null)`,
    ),
    check(
      "gi_record_published_verified",
      sql`not ${t.isPublished} or ${t.verificationStatus} = 'verified'`,
    ),
    index("gi_record_public_idx").on(t.isPublished, t.verificationStatus),
  ],
);

export const odopRecord = pgTable("odop_record", {
  id: uuid("id").defaultRandom().primaryKey(),
  craftId: uuid("craft_id")
    .notNull()
    .unique()
    .references(() => craft.id, { onDelete: "cascade" }),
  state: text("state").notNull(),
  district: text("district").notNull(),
  productName: text("product_name").notNull(),
  sourceUrl: text("source_url").notNull(),
  sourceTitle: text("source_title"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull(),
  verifiedBy: text("verified_by").references(() => user.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

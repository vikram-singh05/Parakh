import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { craft, feature, giRecord } from "@/server/db/schema";
import { requireRole } from "@/server/auth/require-role";
import type { GiRecordListItem } from "@/server/db/queries";

export type ConsoleFeature = {
  id: string;
  slug: string;
  name: string;
  description: string;
  photoGuidance: string;
  weight: string;
  displayOrder: number;
  isActive: boolean;
};

export type ConsoleGiRecord = {
  id: string;
  craftId: string;
  giNumber: string | null;
  registrationYear: number | null;
  applicant: string | null;
  goodsClass: string | null;
  status: string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  notes: string | null;
  verificationStatus: "unverified" | "verified";
  isPublished: boolean;
  verifiedAt: Date | null;
};

export type ConsoleCraft = {
  id: string;
  slug: string;
  name: string;
  category: string;
  summary: string;
  description: string;
  state: string | null;
  district: string | null;
  verificationStatus: "unverified" | "verified";
  features: ConsoleFeature[];
  gi: ConsoleGiRecord | null;
};

export async function listCraftsForConsole(): Promise<
  {
    id: string;
    slug: string;
    name: string;
    category: string;
    state: string | null;
    district: string | null;
    verificationStatus: "unverified" | "verified";
    giStatus: "unverified" | "verified" | null;
    giPublished: boolean;
  }[]
> {
  await requireRole("curator", "admin");

  const rows = await db
    .select({
      id: craft.id,
      slug: craft.slug,
      name: craft.name,
      category: craft.category,
      state: craft.state,
      district: craft.district,
      verificationStatus: craft.verificationStatus,
      giStatus: giRecord.verificationStatus,
      giPublished: giRecord.isPublished,
    })
    .from(craft)
    .leftJoin(giRecord, eq(giRecord.craftId, craft.id))
    .orderBy(asc(craft.name));

  return rows.map((row) => ({
    ...row,
    giStatus: row.giStatus ?? null,
    giPublished: row.giPublished ?? false,
  }));
}

export async function getCraftForConsole(id: string): Promise<ConsoleCraft | null> {
  await requireRole("curator", "admin");

  const [row] = await db
    .select({
      id: craft.id,
      slug: craft.slug,
      name: craft.name,
      category: craft.category,
      summary: craft.summary,
      description: craft.description,
      state: craft.state,
      district: craft.district,
      verificationStatus: craft.verificationStatus,
    })
    .from(craft)
    .where(eq(craft.id, id))
    .limit(1);

  if (!row) {
    return null;
  }

  const [features, giRows] = await Promise.all([
    db
      .select({
        id: feature.id,
        slug: feature.slug,
        name: feature.name,
        description: feature.description,
        photoGuidance: feature.photoGuidance,
        weight: feature.weight,
        displayOrder: feature.displayOrder,
        isActive: feature.isActive,
      })
      .from(feature)
      .where(eq(feature.craftId, id))
      .orderBy(asc(feature.displayOrder), asc(feature.name)),
    db
      .select({
        id: giRecord.id,
        craftId: giRecord.craftId,
        giNumber: giRecord.giNumber,
        registrationYear: giRecord.registrationYear,
        applicant: giRecord.applicant,
        goodsClass: giRecord.goodsClass,
        status: giRecord.status,
        sourceUrl: giRecord.sourceUrl,
        sourceTitle: giRecord.sourceTitle,
        notes: giRecord.notes,
        verificationStatus: giRecord.verificationStatus,
        isPublished: giRecord.isPublished,
        verifiedAt: giRecord.verifiedAt,
      })
      .from(giRecord)
      .where(eq(giRecord.craftId, id))
      .limit(1),
  ]);

  return { ...row, features, gi: giRows[0] ?? null };
}

export async function listGiRecordsForConsole(): Promise<GiRecordListItem[]> {
  await requireRole("curator", "admin");

  return db
    .select({
      id: giRecord.id,
      craftId: giRecord.craftId,
      craftSlug: craft.slug,
      craftName: craft.name,
      craftState: craft.state,
      craftDistrict: craft.district,
      giNumber: giRecord.giNumber,
      registrationYear: giRecord.registrationYear,
      applicant: giRecord.applicant,
      goodsClass: giRecord.goodsClass,
      status: giRecord.status,
      sourceUrl: giRecord.sourceUrl,
      sourceTitle: giRecord.sourceTitle,
      verificationStatus: giRecord.verificationStatus,
      isPublished: giRecord.isPublished,
      verifiedAt: giRecord.verifiedAt,
    })
    .from(giRecord)
    .innerJoin(craft, eq(craft.id, giRecord.craftId))
    .orderBy(asc(craft.name));
}

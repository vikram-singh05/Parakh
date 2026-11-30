import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, craft, giRecord, referenceImage, specimen, user } from "@/server/db/schema";
import { requireRole } from "@/server/auth/require-role";
import type { SpecimenStatus } from "./state-machine";

export type SpecimenCraftOption = {
  id: string;
  slug: string;
  name: string;
};

export type SpecimenListItem = {
  id: string;
  title: string;
  status: SpecimenStatus;
  craftName: string;
  craftSlug: string;
  angleCount: number;
  createdAt: Date;
  verifiedAt: Date | null;
  verifierName: string | null;
};

export type SpecimenImageRow = {
  id: string;
  angle: string;
  altText: string;
  width: number;
  height: number;
  byteSize: number;
  checksum: string;
  storagePath: string;
  createdAt: Date;
};

export type ConsoleSpecimen = {
  id: string;
  craftId: string;
  craftName: string;
  craftSlug: string;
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
  licence: string;
  licenceUrl: string | null;
  creditLine: string;
  sourceUrl: string | null;
  sourceType: string;
  status: SpecimenStatus;
  createdBy: string | null;
  createdAt: Date;
  verifiedBy: string | null;
  verifiedAt: Date | null;
  verifierName: string | null;
  images: SpecimenImageRow[];
};

export async function listSpecimenCraftOptions(): Promise<SpecimenCraftOption[]> {
  await requireRole("curator", "admin");

  return db
    .select({ id: craft.id, slug: craft.slug, name: craft.name })
    .from(craft)
    .orderBy(asc(craft.name));
}

export async function listSpecimensForConsole(
  status?: SpecimenStatus,
): Promise<SpecimenListItem[]> {
  await requireRole("curator", "admin");

  const rows = await db
    .select({
      id: specimen.id,
      title: specimen.title,
      status: specimen.status,
      craftName: craft.name,
      craftSlug: craft.slug,
      angleCount: sql<number>`(
        select count(*)::int from ${referenceImage}
        where ${referenceImage.specimenId} = ${specimen.id}
      )`,
      createdAt: specimen.createdAt,
      verifiedAt: specimen.verifiedAt,
      verifierName: user.name,
    })
    .from(specimen)
    .innerJoin(craft, eq(craft.id, specimen.craftId))
    .leftJoin(user, eq(user.id, specimen.verifiedBy))
    .where(status ? eq(specimen.status, status) : undefined)
    .orderBy(desc(specimen.createdAt));

  return rows;
}

export async function getSpecimenForConsole(id: string): Promise<ConsoleSpecimen | null> {
  await requireRole("curator", "admin");

  const [row] = await db
    .select({
      id: specimen.id,
      craftId: specimen.craftId,
      craftName: craft.name,
      craftSlug: craft.slug,
      title: specimen.title,
      description: specimen.description,
      maker: specimen.maker,
      workshop: specimen.workshop,
      place: specimen.place,
      period: specimen.period,
      materials: specimen.materials,
      technique: specimen.technique,
      dimensions: specimen.dimensions,
      provenanceNote: specimen.provenanceNote,
      licence: specimen.licence,
      licenceUrl: specimen.licenceUrl,
      creditLine: specimen.creditLine,
      sourceUrl: specimen.sourceUrl,
      sourceType: specimen.sourceType,
      status: specimen.status,
      createdBy: specimen.createdBy,
      createdAt: specimen.createdAt,
      verifiedBy: specimen.verifiedBy,
      verifiedAt: specimen.verifiedAt,
      verifierName: user.name,
    })
    .from(specimen)
    .innerJoin(craft, eq(craft.id, specimen.craftId))
    .leftJoin(user, eq(user.id, specimen.verifiedBy))
    .where(eq(specimen.id, id))
    .limit(1);

  if (!row) {
    return null;
  }

  const images = await db
    .select({
      id: referenceImage.id,
      angle: referenceImage.angle,
      altText: referenceImage.altText,
      width: referenceImage.width,
      height: referenceImage.height,
      byteSize: referenceImage.byteSize,
      checksum: referenceImage.checksum,
      storagePath: referenceImage.storagePath,
      createdAt: referenceImage.createdAt,
    })
    .from(referenceImage)
    .where(eq(referenceImage.specimenId, id))
    .orderBy(asc(referenceImage.createdAt));

  return { ...row, images };
}

export type ConsoleAuditRow = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  before: unknown;
  after: unknown;
  createdAt: Date;
  actorName: string | null;
};

export async function listAuditLog(limit = 100): Promise<ConsoleAuditRow[]> {
  await requireRole("admin");

  return db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      entityType: auditLog.entityType,
      entityId: auditLog.entityId,
      before: auditLog.before,
      after: auditLog.after,
      createdAt: auditLog.createdAt,
      actorName: user.name,
    })
    .from(auditLog)
    .leftJoin(user, eq(user.id, auditLog.actorId))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
}

export async function getConsoleCounts(): Promise<{
  crafts: number;
  specimensByStatus: Record<SpecimenStatus, number>;
  giPublished: number;
}> {
  await requireRole("curator", "admin");

  const [craftCount, statusRows, publishedGi] = await Promise.all([
    db.select({ value: count() }).from(craft),
    db.select({ status: specimen.status, value: count() }).from(specimen).groupBy(specimen.status),
    db
      .select({ value: count() })
      .from(craft)
      .innerJoin(giRecord, eq(giRecord.craftId, craft.id))
      .where(and(eq(giRecord.isPublished, true), eq(giRecord.verificationStatus, "verified"))),
  ]);

  const specimensByStatus: Record<SpecimenStatus, number> = {
    draft: 0,
    verified: 0,
    retired: 0,
  };

  for (const row of statusRows) {
    specimensByStatus[row.status] = row.value;
  }

  return {
    crafts: craftCount[0]?.value ?? 0,
    specimensByStatus,
    giPublished: publishedGi[0]?.value ?? 0,
  };
}

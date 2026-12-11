import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/server/db/client";
import { craft, referenceImage, specimen, user } from "@/server/db/schema";
import type { PublicSpecimen } from "./public-types";

type SpecimenJoinRow = {
  id: string;
  craftSlug: string;
  title: string;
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
  verifiedAt: Date | null;
  verifierName: string | null;
};

function toPublicSpecimen(row: SpecimenJoinRow, angles: PublicSpecimen["angles"]): PublicSpecimen {
  return {
    id: row.id,
    craftSlug: row.craftSlug,
    title: row.title,
    maker: row.maker,
    workshop: row.workshop,
    place: row.place,
    period: row.period,
    materials: row.materials,
    technique: row.technique,
    dimensions: row.dimensions,
    provenanceNote: row.provenanceNote,
    sourceType: row.sourceType,
    sourceUrl: row.sourceUrl,
    licence: row.licence,
    licenceUrl: row.licenceUrl,
    creditLine: row.creditLine,
    dateChecked: row.verifiedAt ?? new Date(0),
    checkedBy: row.verifierName ?? "A curator",
    angles,
    notes: null,
  };
}

async function imagesForSpecimens(ids: string[]): Promise<Map<string, PublicSpecimen["angles"]>> {
  const grouped = new Map<string, PublicSpecimen["angles"]>();

  if (ids.length === 0) {
    return grouped;
  }

  const rows = await db
    .select({
      specimenId: referenceImage.specimenId,
      angle: referenceImage.angle,
      altText: referenceImage.altText,
    })
    .from(referenceImage)
    .where(inArray(referenceImage.specimenId, ids))
    .orderBy(asc(referenceImage.createdAt));

  for (const row of rows) {
    const list = grouped.get(row.specimenId) ?? [];
    list.push({ angle: row.angle, altText: row.altText });
    grouped.set(row.specimenId, list);
  }

  return grouped;
}

const specimenSelection = {
  id: specimen.id,
  craftSlug: craft.slug,
  title: specimen.title,
  maker: specimen.maker,
  workshop: specimen.workshop,
  place: specimen.place,
  period: specimen.period,
  materials: specimen.materials,
  technique: specimen.technique,
  dimensions: specimen.dimensions,
  provenanceNote: specimen.provenanceNote,
  sourceType: specimen.sourceType,
  sourceUrl: specimen.sourceUrl,
  licence: specimen.licence,
  licenceUrl: specimen.licenceUrl,
  creditLine: specimen.creditLine,
  verifiedAt: specimen.verifiedAt,
  verifierName: user.name,
};

export async function listVerifiedSpecimensForCraft(craftSlug: string): Promise<PublicSpecimen[]> {
  return unstable_cache(
    async () => {
      const rows = await db
        .select(specimenSelection)
        .from(specimen)
        .innerJoin(craft, eq(craft.id, specimen.craftId))
        .leftJoin(user, eq(user.id, specimen.verifiedBy))
        .where(and(eq(craft.slug, craftSlug), eq(specimen.status, "verified")))
        .orderBy(asc(specimen.title));
      const angles = await imagesForSpecimens(rows.map((row) => row.id));

      return rows.map((row) => toPublicSpecimen(row, angles.get(row.id) ?? []));
    },
    ["verified-specimens-for-craft", craftSlug],
    { tags: ["specimens", `craft-specimens:${craftSlug}`], revalidate: 3600 },
  )();
}

export async function getVerifiedSpecimen(
  craftSlug: string,
  id: string,
): Promise<PublicSpecimen | null> {
  return unstable_cache(
    async () => {
      const [row] = await db
        .select(specimenSelection)
        .from(specimen)
        .innerJoin(craft, eq(craft.id, specimen.craftId))
        .leftJoin(user, eq(user.id, specimen.verifiedBy))
        .where(and(eq(craft.slug, craftSlug), eq(specimen.id, id), eq(specimen.status, "verified")))
        .limit(1);

      if (!row) {
        return null;
      }

      const angles = await imagesForSpecimens([row.id]);
      return toPublicSpecimen(row, angles.get(row.id) ?? []);
    },
    ["verified-specimen", craftSlug, id],
    { tags: ["specimens", `craft-specimens:${craftSlug}`, `specimen:${id}`], revalidate: 3600 },
  )();
}

export async function listVerifiedSpecimenParamsFromDb(): Promise<{ slug: string; id: string }[]> {
  return db
    .select({ slug: craft.slug, id: specimen.id })
    .from(specimen)
    .innerJoin(craft, eq(craft.id, specimen.craftId))
    .where(eq(specimen.status, "verified"));
}

export async function getVerifiedSpecimenCountsFromDb(): Promise<Record<string, number>> {
  return unstable_cache(
    async () => {
      const rows = await db
        .select({ slug: craft.slug, count: sql<number>`count(*)::int` })
        .from(specimen)
        .innerJoin(craft, eq(craft.id, specimen.craftId))
        .where(eq(specimen.status, "verified"))
        .groupBy(craft.slug);

      return Object.fromEntries(rows.map((row) => [row.slug, row.count]));
    },
    ["verified-specimen-counts"],
    { tags: ["specimens"], revalidate: 3600 },
  )();
}

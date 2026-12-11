import "server-only";
import { cosineDistance, eq, sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { craft, referenceImage, specimen } from "@/server/db/schema";
import { SCORING_CONFIG } from "./scoring-config";
import type { ReferenceMatch } from "./similarity";

export async function searchReferenceImages(
  embedding: number[],
  limit = SCORING_CONFIG.craft.queryLimit,
): Promise<ReferenceMatch[]> {
  const distance = cosineDistance(referenceImage.embedding, embedding);
  let candidateLimit = Math.max(limit * 5, limit + 50);
  const maxCandidateLimit = Math.max(limit * 25, 500);

  while (true) {
    const candidates = db.$with("reference_candidates").as(
      db
        .select({
          id: referenceImage.id,
          specimenId: referenceImage.specimenId,
          storagePath: referenceImage.storagePath,
          angle: referenceImage.angle,
          distance: sql<number>`${distance}`.as("distance"),
        })
        .from(referenceImage)
        .orderBy(sql`"distance"`)
        .limit(candidateLimit),
    );

    const rows = await db
      .with(candidates)
      .select({
        referenceImageId: candidates.id,
        referenceStoragePath: candidates.storagePath,
        referenceAngle: candidates.angle,
        specimenId: specimen.id,
        specimenTitle: specimen.title,
        craftId: craft.id,
        craftSlug: craft.slug,
        craftName: craft.name,
        creditLine: specimen.creditLine,
        licence: specimen.licence,
        similarity: sql<number>`1 - ${candidates.distance}`,
      })
      .from(candidates)
      .innerJoin(specimen, eq(specimen.id, candidates.specimenId))
      .innerJoin(craft, eq(craft.id, specimen.craftId))
      .where(eq(specimen.status, "verified"))
      .orderBy(candidates.distance)
      .limit(limit);

    if (rows.length >= limit || candidateLimit >= maxCandidateLimit) {
      return rows.map((row) => ({
        ...row,
        referenceAngle: String(row.referenceAngle),
        similarity: Number(row.similarity),
      }));
    }

    candidateLimit = Math.min(candidateLimit * 2, maxCandidateLimit);
  }
}

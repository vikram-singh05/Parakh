import "./load-env";
import { and, eq, notInArray } from "drizzle-orm";
import { loadCraftData, loadSpecimenManifests } from "../src/server/data/loader";
import { checkProvenance, formatProvenanceIssue } from "../src/server/data/provenance";
import { craft, feature, giRecord, odopRecord } from "../src/server/db/schema";

async function seed(): Promise<void> {
  const crafts = await loadCraftData();
  const specimens = await loadSpecimenManifests();
  const issues = checkProvenance(crafts, specimens);

  if (issues.length > 0) {
    throw new Error(`Refusing to seed:\n${issues.map(formatProvenanceIssue).join("\n")}`);
  }

  const { db, closeDatabase } = await import("../src/server/db/client");

  try {
    await db.transaction(async (tx) => {
      for (const record of crafts) {
        const [row] = await tx
          .insert(craft)
          .values({
            slug: record.slug,
            name: record.name,
            category: record.category,
            summary: record.summary,
            description: record.description,
            state: record.state,
            district: record.district,
            verificationStatus: record.verificationStatus,
          })
          .onConflictDoUpdate({
            target: craft.slug,
            set: {
              name: record.name,
              category: record.category,
              summary: record.summary,
              description: record.description,
              state: record.state,
              district: record.district,
              verificationStatus: record.verificationStatus,
              updatedAt: new Date(),
            },
          })
          .returning({ id: craft.id });

        if (!row) {
          throw new Error(`Craft upsert returned no row for ${record.slug}.`);
        }

        for (const [index, featureData] of record.distinguishingFeatures.entries()) {
          await tx
            .insert(feature)
            .values({
              craftId: row.id,
              slug: featureData.slug,
              name: featureData.name,
              description: featureData.description,
              photoGuidance: featureData.photoGuidance,
              displayOrder: index,
            })
            .onConflictDoUpdate({
              target: [feature.craftId, feature.slug],
              set: {
                name: featureData.name,
                description: featureData.description,
                photoGuidance: featureData.photoGuidance,
                displayOrder: index,
                isActive: true,
                updatedAt: new Date(),
              },
            });
        }

        const activeSlugs = record.distinguishingFeatures.map((featureData) => featureData.slug);
        if (activeSlugs.length > 0) {
          await tx
            .update(feature)
            .set({ isActive: false })
            .where(and(eq(feature.craftId, row.id), notInArray(feature.slug, activeSlugs)));
        }

        const gi = record.giRecord;
        const giValues = {
          giNumber: gi.giNumber,
          registrationYear: gi.registrationYear,
          applicant: gi.applicant,
          goodsClass: gi.goodsClass,
          status: gi.status,
          sourceUrl: gi.sourceUrl,
          sourceTitle: gi.sourceTitle,
          verifiedAt: gi.verifiedAt ? new Date(gi.verifiedAt) : null,
          verifiedBy: gi.verifiedBy,
          verificationStatus: gi.verificationStatus,
          isPublished: gi.isPublished,
          notes: gi.notes,
        };

        await tx
          .insert(giRecord)
          .values({ craftId: row.id, ...giValues })
          .onConflictDoUpdate({
            target: giRecord.craftId,
            set: { ...giValues, updatedAt: new Date() },
          });

        if (record.odopRecord) {
          const odop = record.odopRecord;
          const odopValues = {
            state: odop.state,
            district: odop.district,
            productName: odop.productName,
            sourceUrl: odop.sourceUrl,
            sourceTitle: odop.sourceTitle,
            verifiedAt: new Date(odop.verifiedAt),
            verifiedBy: odop.verifiedBy,
          };

          await tx
            .insert(odopRecord)
            .values({ craftId: row.id, ...odopValues })
            .onConflictDoUpdate({
              target: odopRecord.craftId,
              set: { ...odopValues, updatedAt: new Date() },
            });
        }
      }
    });

    const featureCount = crafts.reduce(
      (total, record) => total + record.distinguishingFeatures.length,
      0,
    );

    process.stdout.write(
      `seed: upserted ${crafts.length} crafts, ${featureCount} features and ${crafts.length} GI records.\n`,
    );
  } finally {
    await closeDatabase();
  }
}

seed().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`seed failed: ${message}\n`);
  process.exitCode = 1;
});

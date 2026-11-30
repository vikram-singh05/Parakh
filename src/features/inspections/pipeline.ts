import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/server/db/client";
import {
  craft,
  feature,
  indicatorResult,
  inspection,
  inspectionImage,
  inspectionMatch,
  referenceImage,
  specimen,
} from "@/server/db/schema";
import { logger, errorCode } from "@/server/logger";
import { createGuestToken, hashGuestToken, requireInspectionOwner, type Actor } from "./access";
import { missingRequiredAngles, type InspectionAngle } from "./angles";
import {
  InspectionImageError,
  stripExif,
  validateImage,
  type NormalisedInspectionImage,
} from "@/server/ai/inspection-image";
import { qualityGate, type QualityResult } from "@/server/ai/quality";
import { getEmbedder } from "@/server/ai/embeddings";
import { rankCraftsBySimilarity, type ReferenceMatch } from "@/server/ai/similarity";
import { searchReferenceImages } from "@/server/ai/reference-search";
import { SCORING_CONFIG } from "@/server/ai/scoring-config";
import { scoreInspection } from "@/server/ai/scoring";
import { getVisionModel } from "@/server/ai/vision-provider";
import { analyseWithVision } from "@/server/ai/vision";
import {
  deleteInspectionImages,
  readInspectionImageBytes,
  storeInspectionImage,
} from "@/server/storage/inspection-images";
import { readReferenceImageBytes } from "@/server/storage/reference-images";

export type UploadedInspectionImage = {
  angle: InspectionAngle;
  bytes: Buffer;
  byteSize: number;
};

export type ImageUploadError = {
  angle: InspectionAngle;
  code: string;
  message: string;
};

export type CreateInspectionResult =
  | { ok: true; inspectionId: string; guestToken: string | null }
  | { ok: false; code: string; message: string; images?: ImageUploadError[]; reference?: string };

export type AnalyseInspectionResult =
  | { ok: true; status: "complete"; visionModel: string | null }
  | { ok: false; code: string; message: string; reference?: string };

type PreparedImage = {
  angle: InspectionAngle;
  image: NormalisedInspectionImage;
  quality: QualityResult;
  embedding: number[];
};

type StoredImage = {
  angle: InspectionAngle;
  pathname: string;
};

function imageError(error: unknown, angle: InspectionAngle): ImageUploadError {
  if (error instanceof InspectionImageError) {
    return { angle, code: error.code, message: error.message };
  }

  return {
    angle,
    code: "unreadable",
    message: "That photograph could not be read. Take it again with the camera.",
  };
}

function numeric(value: number): string {
  return value.toFixed(4);
}

function dedupeMatches(matches: ReferenceMatch[]): ReferenceMatch[] {
  const byReference = new Map<string, ReferenceMatch>();

  for (const match of matches) {
    const current = byReference.get(match.referenceImageId);
    if (!current || match.similarity > current.similarity) {
      byReference.set(match.referenceImageId, match);
    }
  }

  return [...byReference.values()].sort((left, right) => right.similarity - left.similarity);
}

function topMatches(matches: ReferenceMatch[]): ReferenceMatch[] {
  return dedupeMatches(matches).slice(0, SCORING_CONFIG.craft.neighbours);
}

async function prepareImage(upload: UploadedInspectionImage): Promise<PreparedImage> {
  validateImage(upload.bytes, upload.byteSize);
  const image = await stripExif(upload.bytes);
  const quality = await qualityGate(image.bytes, upload.angle);

  return {
    angle: upload.angle,
    image,
    quality,
    embedding: [],
  };
}

export async function createInspection(input: {
  actor: Actor;
  uploads: UploadedInspectionImage[];
}): Promise<CreateInspectionResult> {
  const startedAt = Date.now();
  const inspectionId = randomUUID();
  const guestToken = input.actor.session ? null : (input.actor.guestToken ?? createGuestToken());
  const guestTokenHash = guestToken ? hashGuestToken(guestToken) : null;
  const actorId = input.actor.session?.user.id ?? null;
  const angles = input.uploads.map((upload) => upload.angle);
  const missing = missingRequiredAngles(angles);

  if (missing.length > 0) {
    return {
      ok: false,
      code: "MISSING_ANGLES",
      message: `Add the ${missing.join(", ")} photograph${missing.length === 1 ? "" : "s"} before running an inspection.`,
      images: missing.map((angle) => ({
        angle,
        code: "missing",
        message: "This angle is required for a useful comparison.",
      })),
    };
  }

  const prepared: PreparedImage[] = [];
  const imageErrors: ImageUploadError[] = [];

  for (const upload of input.uploads) {
    try {
      const image = await prepareImage(upload);
      prepared.push(image);

      if (!image.quality.passed) {
        imageErrors.push({
          angle: upload.angle,
          code: image.quality.issues[0]?.code ?? "quality",
          message: image.quality.issues.map((issue) => issue.message).join(" "),
        });
      }
    } catch (error) {
      imageErrors.push(imageError(error, upload.angle));
    }
  }

  if (imageErrors.length > 0) {
    return {
      ok: false,
      code: "IMAGE_REJECTED",
      message: "One or more photographs need to be taken again before the comparison.",
      images: imageErrors,
    };
  }

  const embedder = getEmbedder();
  const allMatches: ReferenceMatch[] = [];

  try {
    for (const image of prepared) {
      const embedding = await embedder.embedImage(
        image.image.bytes,
        "image/webp",
        "RETRIEVAL_QUERY",
      );
      image.embedding = embedding.values;
      allMatches.push(...(await searchReferenceImages(embedding.values)));
    }
  } catch (error) {
    const reference = randomUUID();
    logger.error("Inspection embedding or retrieval failed.", {
      reference,
      reason: errorCode(error),
      inspection: inspectionId,
    });
    return {
      ok: false,
      code: "RETRIEVAL_FAILED",
      message: `The comparison could not be prepared. Try again in a moment. Reference ${reference}.`,
      reference,
    };
  }

  // Rank on every retrieved match. Trimming to the nearest few before the
  // runner-up is known can hide another craft and falsely widen the margin.
  const uniqueMatches = dedupeMatches(allMatches);
  const ranking = rankCraftsBySimilarity(uniqueMatches);
  const identifiedCraftId = ranking.craft?.identified ? ranking.craft.craftId : null;

  const noCraftScore = scoreInspection({
    craft: {
      identified: false,
      craftId: null,
      bestSimilarity: ranking.craft?.bestSimilarity ?? 0,
      runnerUpSimilarity: ranking.craft?.runnerUpSimilarity ?? 0,
      margin: ranking.craft?.margin ?? 0,
      reason: ranking.reason ?? "The craft could not be identified from the verified references.",
    },
    indicators: [],
    imageQuality: { passed: prepared.length, total: prepared.length },
  });

  const stored: StoredImage[] = [];

  try {
    for (const image of prepared) {
      const result = await storeInspectionImage(inspectionId, image.image.bytes);
      stored.push({ angle: image.angle, pathname: result.pathname });
    }

    await db.transaction(async (tx) => {
      await tx.insert(inspection).values({
        id: inspectionId,
        userId: actorId,
        guestTokenHash,
        craftId: identifiedCraftId,
        ipHash: input.actor.ipHash,
        status: identifiedCraftId ? "queued" : "complete",
        band: identifiedCraftId ? null : noCraftScore.band,
        bandConfidence: identifiedCraftId ? null : noCraftScore.confidence,
        bandReason: identifiedCraftId ? null : noCraftScore.reason,
        bestSimilarity: numeric(ranking.craft?.bestSimilarity ?? 0),
        runnerUpSimilarity: numeric(ranking.craft?.runnerUpSimilarity ?? 0),
        craftMargin: numeric(ranking.craft?.margin ?? 0),
        coverage: identifiedCraftId ? null : noCraftScore.coverage.toFixed(3),
        weightedScore: identifiedCraftId ? null : noCraftScore.weightedScore.toFixed(4),
        scoringConfigVersion: SCORING_CONFIG.version,
        embeddingModel: embedder.id,
        completedAt: identifiedCraftId ? null : new Date(),
      });

      await tx.insert(inspectionImage).values(
        prepared.map((image, index) => ({
          inspectionId,
          storagePath: stored[index]?.pathname ?? "",
          mimeType: "image/webp",
          width: image.image.width,
          height: image.image.height,
          byteSize: image.image.bytes.byteLength,
          angle: image.angle,
          blurScore: image.quality.blurScore.toFixed(4),
          brightness: image.quality.brightness.toFixed(3),
          glareScore: image.quality.glareScore.toFixed(3),
          qualityPassed: image.quality.passed,
          embedding: image.embedding,
        })),
      );

      const matches = topMatches(uniqueMatches);
      if (matches.length > 0) {
        await tx.insert(inspectionMatch).values(
          matches.map((match, index) => ({
            inspectionId,
            referenceImageId: match.referenceImageId,
            similarity: numeric(match.similarity),
            rank: index + 1,
          })),
        );
      }
    });
  } catch (error) {
    const reference = randomUUID();
    await deleteInspectionImages(stored.map((image) => image.pathname)).catch((cleanupError) => {
      logger.warn("Inspection image cleanup failed.", {
        reason: errorCode(cleanupError),
        inspection: inspectionId,
      });
    });
    logger.error("Inspection create failed.", {
      reference,
      reason: errorCode(error),
      inspection: inspectionId,
    });
    return {
      ok: false,
      code: "SAVE_FAILED",
      message: `The inspection could not be saved. Try again in a moment. Reference ${reference}.`,
      reference,
    };
  }

  logger.info("Inspection created.", {
    inspection: inspectionId,
    images: prepared.length,
    craftIdentified: Boolean(identifiedCraftId),
    elapsedMs: Date.now() - startedAt,
  });

  return { ok: true, inspectionId, guestToken };
}

export async function analyseInspection(inspectionId: string): Promise<AnalyseInspectionResult> {
  const startedAt = Date.now();

  // Defence in depth: the route also checks this before spending model time.
  if (!(await requireInspectionOwner(inspectionId))) {
    return { ok: false, code: "NOT_FOUND", message: "That inspection does not exist." };
  }

  const [row] = await db
    .select({
      id: inspection.id,
      status: inspection.status,
      craftId: inspection.craftId,
      craftName: craft.name,
      bestSimilarity: inspection.bestSimilarity,
      runnerUpSimilarity: inspection.runnerUpSimilarity,
      craftMargin: inspection.craftMargin,
    })
    .from(inspection)
    .leftJoin(craft, eq(craft.id, inspection.craftId))
    .where(eq(inspection.id, inspectionId))
    .limit(1);

  if (!row) {
    return { ok: false, code: "NOT_FOUND", message: "That inspection does not exist." };
  }

  if (row.status === "complete") {
    return { ok: false, code: "COMPLETE", message: "That inspection is already complete." };
  }

  if (row.status === "analysing") {
    return { ok: false, code: "ALREADY_RUNNING", message: "That inspection is already running." };
  }

  const [claimed] = await db
    .update(inspection)
    .set({ status: "analysing", failureCode: null })
    .where(and(eq(inspection.id, inspectionId), inArray(inspection.status, ["queued", "failed"])))
    .returning({ id: inspection.id });

  if (!claimed) {
    return { ok: false, code: "ALREADY_RUNNING", message: "That inspection is already running." };
  }

  try {
    const images = await db
      .select({
        id: inspectionImage.id,
        storagePath: inspectionImage.storagePath,
        angle: inspectionImage.angle,
        qualityPassed: inspectionImage.qualityPassed,
      })
      .from(inspectionImage)
      .where(eq(inspectionImage.inspectionId, inspectionId))
      .orderBy(asc(inspectionImage.createdAt));

    const matches = row.craftId
      ? await db
          .select({
            referenceImageId: inspectionMatch.referenceImageId,
            referenceStoragePath: referenceImage.storagePath,
            referenceAngle: referenceImage.angle,
            specimenId: specimen.id,
            specimenTitle: specimen.title,
            craftName: craft.name,
            creditLine: specimen.creditLine,
            licence: specimen.licence,
          })
          .from(inspectionMatch)
          .innerJoin(referenceImage, eq(referenceImage.id, inspectionMatch.referenceImageId))
          .innerJoin(specimen, eq(specimen.id, referenceImage.specimenId))
          .innerJoin(craft, eq(craft.id, specimen.craftId))
          .where(
            and(eq(inspectionMatch.inspectionId, inspectionId), eq(specimen.status, "verified")),
          )
          .orderBy(asc(inspectionMatch.rank))
      : [];

    const features = row.craftId
      ? await db
          .select({
            id: feature.id,
            name: feature.name,
            description: feature.description,
            photoGuidance: feature.photoGuidance,
            weight: feature.weight,
          })
          .from(feature)
          .where(and(eq(feature.craftId, row.craftId), eq(feature.isActive, true)))
          .orderBy(asc(feature.displayOrder))
      : [];

    const userImages: Array<{
      angle: InspectionAngle;
      bytes: Buffer;
      mimeType: string;
    }> = [];
    for (const image of images) {
      const bytes = await readInspectionImageBytes(image.storagePath);
      if (!bytes) {
        throw new Error("An inspection image is missing from storage.");
      }

      userImages.push({
        angle: image.angle as InspectionAngle,
        bytes,
        mimeType: "image/webp",
      });
    }

    const references: Array<{
      title: string;
      angle: InspectionAngle;
      bytes: Buffer;
      mimeType: string;
    }> = [];
    for (const match of matches.slice(0, 3)) {
      const bytes = await readReferenceImageBytes(match.referenceStoragePath).catch(() => null);

      if (bytes) {
        references.push({
          title: match.specimenTitle,
          angle: match.referenceAngle as InspectionAngle,
          bytes,
          mimeType: "image/webp",
        });
      }
    }

    const visionStartedAt = Date.now();
    const analysis =
      features.length > 0
        ? await analyseWithVision(
            {
              craftName: row.craftName ?? "the closest craft",
              features: features.map((item) => ({
                id: item.id,
                name: item.name,
                description: item.description,
                photoGuidance: item.photoGuidance,
              })),
              images: userImages,
              references,
            },
            getVisionModel(),
          )
        : { indicators: [], model: null, repaired: false, fallback: false };

    const scoring = scoreInspection({
      craft: {
        identified: Boolean(row.craftId),
        craftId: row.craftId,
        bestSimilarity: Number(row.bestSimilarity ?? 0),
        runnerUpSimilarity: Number(row.runnerUpSimilarity ?? 0),
        margin: Number(row.craftMargin ?? 0),
        reason: null,
      },
      indicators: analysis.indicators.map((indicator) => {
        const item = features.find((candidate) => candidate.id === indicator.featureId);
        return {
          featureId: indicator.featureId,
          weight: Number(item?.weight ?? 1),
          verdict: indicator.verdict,
          confidence: indicator.confidence,
        };
      }),
      imageQuality: {
        passed: images.filter((image) => image.qualityPassed).length,
        total: images.length,
      },
    });

    await db.transaction(async (tx) => {
      await tx.delete(indicatorResult).where(eq(indicatorResult.inspectionId, inspectionId));

      if (analysis.indicators.length > 0) {
        await tx.insert(indicatorResult).values(
          analysis.indicators.map((indicator) => ({
            inspectionId,
            featureId: indicator.featureId,
            verdict: indicator.verdict,
            confidence: indicator.confidence,
            observation: indicator.observation,
          })),
        );
      }

      await tx
        .update(inspection)
        .set({
          status: "complete",
          band: scoring.band,
          bandConfidence: scoring.confidence,
          bandReason: scoring.reason,
          coverage: scoring.coverage.toFixed(3),
          weightedScore: scoring.weightedScore.toFixed(4),
          visionModel: analysis.model,
          completedAt: new Date(),
          failureCode: null,
        })
        .where(eq(inspection.id, inspectionId));
    });

    logger.info("Inspection analysed.", {
      inspection: inspectionId,
      indicators: analysis.indicators.length,
      fallback: analysis.fallback,
      visionMs: Date.now() - visionStartedAt,
      elapsedMs: Date.now() - startedAt,
    });

    return { ok: true, status: "complete", visionModel: analysis.model };
  } catch (error) {
    const reference = randomUUID();
    await db
      .update(inspection)
      .set({ status: "failed", failureCode: "ANALYSIS_FAILED", completedAt: new Date() })
      .where(eq(inspection.id, inspectionId))
      .catch((statusError) => {
        logger.warn("Inspection failure status could not be saved.", {
          reason: errorCode(statusError),
          inspection: inspectionId,
        });
      });

    logger.error("Inspection analysis failed.", {
      reference,
      reason: errorCode(error),
      inspection: inspectionId,
      elapsedMs: Date.now() - startedAt,
    });

    return {
      ok: false,
      code: "ANALYSIS_FAILED",
      message: `The comparison did not finish. The photographs are safe; try the analysis again. Reference ${reference}.`,
      reference,
    };
  }
}

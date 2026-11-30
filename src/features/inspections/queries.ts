import "server-only";
import { cache } from "react";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import {
  craft,
  feature,
  giRecord,
  indicatorResult,
  inspection,
  inspectionImage,
  inspectionMatch,
  inspectionReview,
  referenceImage,
  specimen,
  user,
} from "@/server/db/schema";
import type { InspectionAngle } from "./angles";
import { composeReport } from "@/server/ai/report";
import type { InspectionReport, ReportIndicator, ReportReference } from "./report-types";
import { canViewInspection, getInspectionAccessRow, getViewer } from "./access";

export type HistoryRow = {
  id: string;
  status: string;
  band: string | null;
  createdAt: Date;
  completedAt: Date | null;
  craftName: string | null;
};

export type ShareState = {
  enabled: boolean;
  token: string | null;
};

export type ReviewView = {
  status: "pending" | "answered";
  note: string | null;
  requestedAt: Date;
  respondedAt: Date | null;
  responderName: string | null;
};

export type ReviewQueueRow = {
  inspectionId: string;
  craftName: string | null;
  requesterName: string;
  requestedAt: Date;
};

/** One request-level check shared by the streamed report sections. */
export const canReadInspection = cache(
  async (inspectionId: string, shareToken: string | null): Promise<boolean> => {
    const [access, viewer] = await Promise.all([getInspectionAccessRow(inspectionId), getViewer()]);

    return Boolean(access && canViewInspection(access, viewer, shareToken));
  },
);

export async function getInspectionHistory(input: {
  userId: string | null;
  guestTokenHash: string | null;
}): Promise<HistoryRow[]> {
  if (!input.userId && !input.guestTokenHash) {
    return [];
  }

  return db
    .select({
      id: inspection.id,
      status: inspection.status,
      band: inspection.band,
      createdAt: inspection.createdAt,
      completedAt: inspection.completedAt,
      craftName: craft.name,
    })
    .from(inspection)
    .leftJoin(craft, eq(craft.id, inspection.craftId))
    .where(
      input.userId
        ? eq(inspection.userId, input.userId)
        : eq(inspection.guestTokenHash, input.guestTokenHash ?? ""),
    )
    .orderBy(desc(inspection.createdAt))
    .limit(50);
}

export async function getInspectionShareState(inspectionId: string): Promise<ShareState> {
  const [row] = await db
    .select({ enabled: inspection.shareEnabled, token: inspection.shareToken })
    .from(inspection)
    .where(eq(inspection.id, inspectionId))
    .limit(1);

  return row ?? { enabled: false, token: null };
}

export async function getReviewForInspection(inspectionId: string): Promise<ReviewView | null> {
  const [row] = await db
    .select({
      status: inspectionReview.status,
      note: inspectionReview.note,
      requestedAt: inspectionReview.requestedAt,
      respondedAt: inspectionReview.respondedAt,
      responderName: user.name,
    })
    .from(inspectionReview)
    .leftJoin(user, eq(user.id, inspectionReview.respondedBy))
    .where(eq(inspectionReview.inspectionId, inspectionId))
    .limit(1);

  return row ?? null;
}

export async function listPendingReviews(): Promise<ReviewQueueRow[]> {
  return db
    .select({
      inspectionId: inspectionReview.inspectionId,
      craftName: craft.name,
      requesterName: user.name,
      requestedAt: inspectionReview.requestedAt,
    })
    .from(inspectionReview)
    .innerJoin(inspection, eq(inspection.id, inspectionReview.inspectionId))
    .innerJoin(user, eq(user.id, inspectionReview.requestedBy))
    .leftJoin(craft, eq(craft.id, inspection.craftId))
    .where(eq(inspectionReview.status, "pending"))
    .orderBy(asc(inspectionReview.requestedAt));
}

export async function getInspectionImageForRead(imageId: string): Promise<{
  inspectionId: string;
  storagePath: string;
  mimeType: string;
} | null> {
  const [row] = await db
    .select({
      inspectionId: inspectionImage.inspectionId,
      storagePath: inspectionImage.storagePath,
      mimeType: inspectionImage.mimeType,
    })
    .from(inspectionImage)
    .where(eq(inspectionImage.id, imageId))
    .limit(1);

  return row ?? null;
}

export async function getReferenceImageForRead(referenceImageId: string): Promise<{
  storagePath: string;
  mimeType: string;
} | null> {
  const [row] = await db
    .select({ storagePath: referenceImage.storagePath, mimeType: referenceImage.mimeType })
    .from(referenceImage)
    .innerJoin(specimen, eq(specimen.id, referenceImage.specimenId))
    .where(and(eq(referenceImage.id, referenceImageId), eq(specimen.status, "verified")))
    .limit(1);

  return row ?? null;
}

export async function getInspectionImagePaths(inspectionId: string): Promise<string[]> {
  const rows = await db
    .select({ storagePath: inspectionImage.storagePath })
    .from(inspectionImage)
    .where(eq(inspectionImage.inspectionId, inspectionId));

  return rows.map((row) => row.storagePath);
}

export const getReportImages = cache(
  async (inspectionId: string, shareToken: string | null): Promise<InspectionReport["images"]> => {
    if (!(await canReadInspection(inspectionId, shareToken))) {
      return [];
    }

    const images = await db
      .select({
        id: inspectionImage.id,
        angle: inspectionImage.angle,
        width: inspectionImage.width,
        height: inspectionImage.height,
      })
      .from(inspectionImage)
      .where(eq(inspectionImage.inspectionId, inspectionId))
      .orderBy(asc(inspectionImage.createdAt));

    return images.map((image) => ({
      id: image.id,
      angle: image.angle as InspectionAngle,
      width: image.width,
      height: image.height,
    }));
  },
);

export async function getReportIndicators(
  inspectionId: string,
  shareToken: string | null,
): Promise<ReportIndicator[]> {
  if (!(await canReadInspection(inspectionId, shareToken))) {
    return [];
  }

  const indicators = await db
    .select({
      featureId: indicatorResult.featureId,
      featureName: feature.name,
      featureDescription: feature.description,
      verdict: indicatorResult.verdict,
      confidence: indicatorResult.confidence,
      observation: indicatorResult.observation,
      weight: feature.weight,
    })
    .from(indicatorResult)
    .innerJoin(feature, eq(feature.id, indicatorResult.featureId))
    .where(eq(indicatorResult.inspectionId, inspectionId))
    .orderBy(asc(feature.displayOrder));

  return indicators.map((indicator) => ({
    ...indicator,
    weight: Number(indicator.weight),
  }));
}

export const getReportReferences = cache(
  async (inspectionId: string, shareToken: string | null): Promise<ReportReference[]> => {
    if (!(await canReadInspection(inspectionId, shareToken))) {
      return [];
    }

    const references = await db
      .select({
        referenceImageId: inspectionMatch.referenceImageId,
        specimenId: specimen.id,
        specimenTitle: specimen.title,
        craftName: craft.name,
        angle: referenceImage.angle,
        similarity: inspectionMatch.similarity,
        creditLine: specimen.creditLine,
        licence: specimen.licence,
      })
      .from(inspectionMatch)
      .innerJoin(referenceImage, eq(referenceImage.id, inspectionMatch.referenceImageId))
      .innerJoin(specimen, eq(specimen.id, referenceImage.specimenId))
      .innerJoin(craft, eq(craft.id, specimen.craftId))
      .where(and(eq(inspectionMatch.inspectionId, inspectionId), eq(specimen.status, "verified")))
      .orderBy(asc(inspectionMatch.rank));

    return references.map((reference) => ({
      ...reference,
      angle: reference.angle as InspectionAngle,
      similarity: Number(reference.similarity),
    }));
  },
);

export async function getReportOverview(inspectionId: string): Promise<InspectionReport | null> {
  const [row] = await db
    .select({
      id: inspection.id,
      status: inspection.status,
      createdAt: inspection.createdAt,
      completedAt: inspection.completedAt,
      band: inspection.band,
      bandConfidence: inspection.bandConfidence,
      bandReason: inspection.bandReason,
      scoringConfigVersion: inspection.scoringConfigVersion,
      embeddingModel: inspection.embeddingModel,
      visionModel: inspection.visionModel,
      craftId: inspection.craftId,
      craftSlug: craft.slug,
      craftName: craft.name,
      giNumber: giRecord.giNumber,
      registrationYear: giRecord.registrationYear,
      applicant: giRecord.applicant,
      goodsClass: giRecord.goodsClass,
      giStatus: giRecord.status,
      giSourceUrl: giRecord.sourceUrl,
      giSourceTitle: giRecord.sourceTitle,
      giVerifiedAt: giRecord.verifiedAt,
      giVerificationStatus: giRecord.verificationStatus,
      giPublished: giRecord.isPublished,
    })
    .from(inspection)
    .leftJoin(craft, eq(craft.id, inspection.craftId))
    .leftJoin(giRecord, eq(giRecord.craftId, inspection.craftId))
    .where(eq(inspection.id, inspectionId))
    .limit(1);

  if (!row) {
    return null;
  }

  return composeReport({
    id: row.id,
    status: row.status,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    band: row.band,
    confidence: row.bandConfidence,
    bandReason: row.bandReason,
    craft:
      row.craftId && row.craftSlug && row.craftName
        ? { id: row.craftId, slug: row.craftSlug, name: row.craftName }
        : null,
    images: [],
    indicators: [],
    references: [],
    gi:
      row.craftName && row.giVerificationStatus
        ? {
            craftName: row.craftName,
            giNumber: row.giNumber,
            registrationYear: row.registrationYear,
            applicant: row.applicant,
            goodsClass: row.goodsClass,
            status: row.giStatus,
            sourceUrl: row.giSourceUrl,
            sourceTitle: row.giSourceTitle,
            verifiedAt: row.giVerifiedAt,
            verificationStatus: row.giVerificationStatus,
            isPublished: row.giPublished ?? false,
          }
        : null,
    scoringConfigVersion: row.scoringConfigVersion,
    embeddingModel: row.embeddingModel,
    visionModel: row.visionModel,
  });
}

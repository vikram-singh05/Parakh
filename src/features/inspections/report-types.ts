import type { InspectionAngle } from "./angles";
import type { IndicatorConfidence, IndicatorVerdict } from "@/server/ai/vision-schema";

export type ReportBand = "consistent" | "mixed" | "inconsistent" | "inconclusive";
export type ReportStatus = "queued" | "analysing" | "complete" | "failed";
export type ReportConfidence = IndicatorConfidence;

export type ReportCraft = {
  id: string;
  slug: string;
  name: string;
};

export type ReportImage = {
  id: string;
  angle: InspectionAngle;
  width: number;
  height: number;
};

export type ReportIndicator = {
  featureId: string;
  featureName: string;
  featureDescription: string;
  verdict: IndicatorVerdict;
  confidence: IndicatorConfidence;
  observation: string;
  weight: number;
};

export type ReportReference = {
  referenceImageId: string;
  specimenId: string;
  specimenTitle: string;
  craftName: string;
  angle: InspectionAngle;
  similarity: number;
  creditLine: string;
  licence: string;
};

export type ReportGi =
  | {
      state: "published";
      craftName: string;
      giNumber: string | null;
      registrationYear: number | null;
      applicant: string | null;
      goodsClass: string | null;
      status: string | null;
      sourceUrl: string;
      sourceTitle: string | null;
      verifiedAt: Date;
    }
  | {
      state: "not_published";
      craftName: string;
      explanation: string;
    };

export type InspectionReport = {
  id: string;
  status: ReportStatus;
  createdAt: Date;
  completedAt: Date | null;
  band: ReportBand | null;
  confidence: ReportConfidence | null;
  confidenceReason: string | null;
  bandReason: string | null;
  craft: ReportCraft | null;
  images: ReportImage[];
  indicators: ReportIndicator[];
  references: ReportReference[];
  gi: ReportGi | null;
  nextSteps: string[];
  limits: string[];
  scoringConfigVersion: string;
  embeddingModel: string;
  visionModel: string | null;
};

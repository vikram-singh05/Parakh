import type {
  InspectionReport,
  ReportBand,
  ReportConfidence,
  ReportGi,
  ReportIndicator,
  ReportReference,
  ReportStatus,
} from "@/features/inspections/report-types";
import type { InspectionAngle } from "@/features/inspections/angles";

export const REPORT_LIMITS = [
  "A photograph cannot establish fibre content, dye chemistry, metal content, workshop of origin, maker, age or legal origin.",
  "A GI registration is a legal record about a registered good. It is not proof that this particular object was made by an authorised producer.",
  "The comparison only speaks about the visible features that the supplied photographs show. It is not a certificate or a valuation.",
];

const NEXT_STEPS: Record<ReportBand, string[]> = {
  consistent: [
    "Ask the seller for the GI tag and compare its registration details with the published record.",
    "Look at the reverse, border and surface in daylight before you decide.",
    "If the purchase is significant, ask a qualified conservator or the GI authority to examine the object.",
  ],
  mixed: [
    "Add a macro of the border and a clear reverse photograph before comparing again.",
    "Ask for the GI tag and the seller's written description of the materials.",
    "Treat the report as a set of questions to check, not as a clearance.",
  ],
  inconsistent: [
    "Ask the seller to explain the feature that conflicts with the reference pieces.",
    "Ask for the GI tag and an official source for any GI claim.",
    "If the object is already yours, ask a qualified conservator to examine it before relying on the claim.",
  ],
  inconclusive: [
    "Take the missing angle in daylight and run the inspection again.",
    "Add a photograph of the reverse, border or mark if you can.",
    "If the craft cannot be separated from its neighbour, ask a curator which view would distinguish them.",
  ],
};

const CONFIDENCE_REASONS: Record<ReportConfidence, string> = {
  high: "Most of the visible checklist was assessed and the craft comparison was clear.",
  medium: "Enough of the checklist was visible for a considered reading.",
  low: "The reading rests on a thin set of visible features.",
};

export type ComposeReportInput = {
  id: string;
  status: ReportStatus;
  createdAt: Date;
  completedAt: Date | null;
  band: ReportBand | null;
  confidence: ReportConfidence | null;
  bandReason: string | null;
  craft: { id: string; slug: string; name: string } | null;
  images: Array<{ id: string; angle: InspectionAngle; width: number; height: number }>;
  indicators: ReportIndicator[];
  references: Array<Omit<ReportReference, "similarity"> & { similarity: number | string }>;
  gi: {
    craftName: string;
    giNumber: string | null;
    registrationYear: number | null;
    applicant: string | null;
    goodsClass: string | null;
    status: string | null;
    sourceUrl: string | null;
    sourceTitle: string | null;
    verifiedAt: Date | null;
    verificationStatus: "unverified" | "verified";
    isPublished: boolean;
  } | null;
  scoringConfigVersion: string;
  embeddingModel: string;
  visionModel: string | null;
};

function composeGi(input: ComposeReportInput): ReportGi | null {
  if (!input.craft) {
    return null;
  }

  const gi = input.gi;

  if (
    !gi ||
    !gi.isPublished ||
    gi.verificationStatus !== "verified" ||
    !gi.sourceUrl ||
    !gi.verifiedAt
  ) {
    return {
      state: "not_published",
      craftName: input.craft.name,
      explanation:
        "No published GI record for this craft has passed the source check. No registration number, year or applicant is shown.",
    };
  }

  return {
    state: "published",
    craftName: input.craft.name,
    giNumber: gi.giNumber,
    registrationYear: gi.registrationYear,
    applicant: gi.applicant,
    goodsClass: gi.goodsClass,
    status: gi.status,
    sourceUrl: gi.sourceUrl,
    sourceTitle: gi.sourceTitle,
    verifiedAt: gi.verifiedAt,
  };
}

/**
 * Compose from database rows and validated indicators. No field here comes
 * from the vision model except the per-feature observations that were checked
 * against the strict schema.
 */
export function composeReport(input: ComposeReportInput): InspectionReport {
  const references = input.references.map((reference) => ({
    ...reference,
    similarity: Number(reference.similarity),
  }));
  const band = input.band;

  return {
    id: input.id,
    status: input.status,
    createdAt: input.createdAt,
    completedAt: input.completedAt,
    band,
    confidence: input.confidence,
    confidenceReason: input.confidence ? CONFIDENCE_REASONS[input.confidence] : null,
    bandReason: input.bandReason,
    craft: input.craft,
    images: input.images,
    indicators: input.indicators,
    references: references.slice(0, 3),
    gi: composeGi(input),
    nextSteps: band ? NEXT_STEPS[band] : [],
    limits: REPORT_LIMITS,
    scoringConfigVersion: input.scoringConfigVersion,
    embeddingModel: input.embeddingModel,
    visionModel: input.visionModel,
  };
}

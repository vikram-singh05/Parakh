import type { ReportBand, ReportConfidence } from "./report-types";
import type { IndicatorVerdict } from "@/server/ai/vision-schema";

export const BAND_COPY: Record<
  ReportBand,
  { label: string; short: string; tone: string; description: string }
> = {
  consistent: {
    label: "Consistent with the nearest references",
    short: "Consistent",
    tone: "verdigris",
    description:
      "The visible features and the nearest reference pieces mostly agree. This is a comparison of photographs, not a certificate.",
  },
  mixed: {
    label: "Mixed signals",
    short: "Mixed",
    tone: "weld",
    description:
      "Some visible features agree with the nearest references and some do not. The report lists the questions to check next.",
  },
  inconsistent: {
    label: "Conflicts with the nearest references",
    short: "Conflicts",
    tone: "madder",
    description:
      "The visible features conflict with the nearest reference pieces. Ask the seller for the registration details and an explanation before relying on a claim.",
  },
  inconclusive: {
    label: "Not enough visible evidence",
    short: "Inconclusive",
    tone: "ink",
    description:
      "The photographs do not support a firm comparison. The missing views and the next steps are listed below.",
  },
};

export const CONFIDENCE_COPY: Record<ReportConfidence, string> = {
  high: "High confidence in this reading",
  medium: "Medium confidence in this reading",
  low: "Low confidence in this reading",
};

export const VERDICT_COPY: Record<IndicatorVerdict, string> = {
  supports: "Visible feature agrees",
  neutral: "No clear signal",
  concern: "Visible feature conflicts",
  not_assessable: "Not visible",
};

export const VERDICT_TONE: Record<IndicatorVerdict, string> = {
  supports: "border-verdigris text-verdigris",
  neutral: "border-ink/30 text-ink/65",
  concern: "border-madder text-madder",
  not_assessable: "border-ink/20 text-ink/50",
};

export function bandCopy(band: ReportBand | null) {
  return band ? BAND_COPY[band] : null;
}

export function statusLabel(status: string): string {
  switch (status) {
    case "queued":
      return "Waiting to compare";
    case "analysing":
      return "Comparing photographs";
    case "complete":
      return "Report ready";
    case "failed":
      return "Comparison paused";
    default:
      return "Inspection";
  }
}

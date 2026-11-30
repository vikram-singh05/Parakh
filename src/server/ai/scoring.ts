import type { IndicatorConfidence, IndicatorVerdict } from "./vision-schema";
import { SCORING_CONFIG, type ScoringConfig } from "./scoring-config";

export type ScoreBand = "consistent" | "mixed" | "inconsistent" | "inconclusive";

export type ScoreCraftInput = {
  identified: boolean;
  craftId: string | null;
  bestSimilarity: number;
  runnerUpSimilarity: number;
  margin: number;
  reason: string | null;
};

export type ScoreIndicatorInput = {
  featureId: string;
  weight: number;
  verdict: IndicatorVerdict;
  confidence: IndicatorConfidence;
};

export type ScoreInspectionInput = {
  craft: ScoreCraftInput;
  indicators: ScoreIndicatorInput[];
  imageQuality: {
    passed: number;
    total: number;
  };
};

export type ScoreInspectionResult = {
  band: ScoreBand;
  confidence: IndicatorConfidence;
  reason: string;
  coverage: number;
  weightedScore: number;
  concernShare: number;
  configVersion: string;
};

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function isAssessable(verdict: IndicatorVerdict): boolean {
  return verdict !== "not_assessable";
}

function bandReason(band: ScoreBand): string {
  if (band === "consistent") {
    return "The visible features and the nearest references mostly agree.";
  }

  if (band === "inconsistent") {
    return "The visible features conflict with the nearest references.";
  }

  return "The visible evidence is mixed; some features agree and some do not.";
}

function confidenceFor(
  input: ScoreInspectionInput,
  band: ScoreBand,
  coverage: number,
  weightedScore: number,
  cfg: ScoringConfig,
): { confidence: IndicatorConfidence; reason: string } {
  if (band === "inconclusive") {
    return {
      confidence: "low",
      reason: "The comparison did not reach a firm reading, so the confidence is low.",
    };
  }

  const distance =
    band === "consistent"
      ? weightedScore - cfg.band.consistentAt
      : band === "inconsistent"
        ? cfg.band.inconsistentAt - weightedScore
        : Math.min(
            Math.abs(weightedScore - cfg.band.consistentAt),
            Math.abs(weightedScore - cfg.band.inconsistentAt),
          );
  const high =
    coverage >= cfg.confidence.highCoverage &&
    input.craft.margin >= cfg.confidence.highMarginFactor * cfg.craft.minMargin &&
    distance >= cfg.confidence.thresholdDistance;
  const medium =
    coverage >= cfg.confidence.mediumCoverage && input.craft.margin >= cfg.craft.minMargin;

  if (high) {
    return {
      confidence: "high",
      reason: "Most of the checklist was visible and the craft comparison was clear.",
    };
  }

  if (medium) {
    return {
      confidence: "medium",
      reason: "The comparison has enough visible evidence for a considered reading.",
    };
  }

  return {
    confidence: "low",
    reason: "The comparison rests on a thin set of visible features.",
  };
}

/**
 * The only function that chooses the band. The vision model returns
 * observations; it never supplies a band or a score to this function.
 */
export function scoreInspection(
  input: ScoreInspectionInput,
  cfg: ScoringConfig = SCORING_CONFIG,
): ScoreInspectionResult {
  const assessable = input.indicators.filter((indicator) => isAssessable(indicator.verdict));
  const totalWeight = input.indicators.reduce((total, indicator) => total + indicator.weight, 0);
  const assessableWeight = assessable.reduce((total, indicator) => total + indicator.weight, 0);
  const coverage = totalWeight > 0 ? assessableWeight / totalWeight : 0;

  let weightedTotal = 0;
  let weightedConcern = 0;

  for (const indicator of assessable) {
    const signed =
      cfg.indicator.values[indicator.verdict] *
      cfg.indicator.confidenceWeight[indicator.confidence];
    weightedTotal += indicator.weight * signed;

    if (indicator.verdict === "concern") {
      weightedConcern += indicator.weight * cfg.indicator.confidenceWeight[indicator.confidence];
    }
  }

  const weightedScore = assessableWeight > 0 ? weightedTotal / assessableWeight : 0;
  const concernShare = assessableWeight > 0 ? weightedConcern / assessableWeight : 0;

  let band: ScoreBand;

  if (!input.craft.identified) {
    band = "inconclusive";
  } else if (coverage < cfg.indicator.coverageFloor || assessable.length === 0) {
    band = "inconclusive";
  } else if (assessable.every((indicator) => indicator.verdict === "neutral")) {
    band = "inconclusive";
  } else if (
    weightedScore >= cfg.band.consistentAt &&
    concernShare <= cfg.indicator.concernShareLimitForConsistent
  ) {
    band = "consistent";
  } else if (
    weightedScore <= cfg.band.inconsistentAt ||
    concernShare >= cfg.indicator.concernShareFloorForInconsistent
  ) {
    band = "inconsistent";
  } else {
    band = "mixed";
  }

  let reason: string;

  if (band === "inconclusive") {
    if (!input.craft.identified) {
      reason = input.craft.reason ?? "The craft could not be identified from the references.";
    } else if (assessable.length === 0 || coverage < cfg.indicator.coverageFloor) {
      reason = "Too few features were visible to make a band from the photographs.";
    } else {
      reason = "The visible features are neutral, so the photographs do not separate the options.";
    }
  } else {
    reason = bandReason(band);
  }

  const confidence = confidenceFor(input, band, coverage, weightedScore, cfg);

  return {
    band,
    confidence: confidence.confidence,
    reason,
    coverage: round(coverage),
    weightedScore: round(weightedScore),
    concernShare: round(concernShare),
    configVersion: cfg.version,
  };
}

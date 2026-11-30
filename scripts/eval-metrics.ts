import type { ScoreBand } from "../src/server/ai/scoring";
import type { IndicatorConfidence, IndicatorVerdict } from "../src/server/ai/vision-schema";

export type EvalClass = "authentic" | "lookalike";
export type EvalErrorKind = "quality" | "leak" | "provider" | "processing";

export type EvalIndicatorPair = {
  feature: string;
  expected: IndicatorVerdict;
  predicted: IndicatorVerdict;
};

export type EvalCaseResult = {
  image: string;
  relativePath: string;
  craftSlug: string;
  className: EvalClass;
  source: string;
  licence: string;
  dateChecked: string;
  predictedCraft: string | null;
  band: ScoreBand | null;
  confidence: IndicatorConfidence | null;
  error: string | null;
  errorKind: EvalErrorKind | null;
  indicators: EvalIndicatorPair[];
};

export type EvalConfusionRow = {
  expected: string;
  predicted: string;
  count: number;
};

export type EvalCraftSummary = {
  craft: string;
  attempted: number;
  identified: number;
  correct: number;
};

export type EvalFailure = {
  image: string;
  craft: string;
  className: EvalClass;
  predictedCraft: string | null;
  band: ScoreBand | null;
  confidence: IndicatorConfidence | null;
  source: string;
  reasons: string[];
};

export type EvalMetrics = {
  attempted: number;
  completed: number;
  craftAccuracy: number | null;
  selectiveCraftAccuracy: number | null;
  abstentionRate: number | null;
  indicatorAgreement: number | null;
  concernRecall: number | null;
  falseReassuranceRate: number | null;
  falseReassuranceCompletedRate: number | null;
  highConfidenceFalseReassuranceRate: number | null;
  indicatorPairs: number;
  concernLabels: number;
  confusion: EvalConfusionRow[];
  perCraft: EvalCraftSummary[];
  featureAgreement: Record<string, { agreed: number; total: number }>;
  bandDistribution: Record<EvalClass, Record<string, number>>;
  failures: EvalFailure[];
};

function rate(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

function predictedKey(item: EvalCaseResult): string {
  if (item.errorKind === "quality") {
    return "quality rejected";
  }

  if (item.error) {
    return "error";
  }

  return item.predictedCraft ?? "not identified";
}

function bandKey(item: EvalCaseResult): string {
  if (item.errorKind === "quality") {
    return "quality rejected";
  }

  if (item.error) {
    return "error";
  }

  return item.band ?? "not identified";
}

export function computeEvalMetrics(cases: EvalCaseResult[]): EvalMetrics {
  const attempted = cases.length;
  const completed = cases.filter((item) => !item.error && item.band !== null).length;
  const identified = cases.filter((item) => item.predictedCraft !== null);
  const correct = cases.filter((item) => item.predictedCraft === item.craftSlug);
  const indicatorPairs = cases.flatMap((item) =>
    item.error ? [] : item.indicators.map((pair) => ({ ...pair, case: item })),
  );
  const agreeingPairs = indicatorPairs.filter((pair) => pair.expected === pair.predicted);
  const concernPairs = indicatorPairs.filter((pair) => pair.expected === "concern");
  const predictedConcerns = concernPairs.filter((pair) => pair.predicted === "concern");
  const lookalikes = cases.filter((item) => item.className === "lookalike");
  const completedLookalikes = lookalikes.filter((item) => !item.error && item.band !== null);
  const reassuringLookalikes = lookalikes.filter((item) => item.band === "consistent");
  const highConfidenceReassuringLookalikes = reassuringLookalikes.filter(
    (item) => item.confidence === "high",
  );

  const confusion = new Map<string, number>();
  for (const item of cases) {
    const key = `${item.craftSlug}\u0000${predictedKey(item)}`;
    confusion.set(key, (confusion.get(key) ?? 0) + 1);
  }

  const perCraft = new Map<string, EvalCraftSummary>();
  for (const item of cases) {
    const current = perCraft.get(item.craftSlug) ?? {
      craft: item.craftSlug,
      attempted: 0,
      identified: 0,
      correct: 0,
    };
    current.attempted += 1;
    if (item.predictedCraft !== null) {
      current.identified += 1;
    }
    if (item.predictedCraft === item.craftSlug) {
      current.correct += 1;
    }
    perCraft.set(item.craftSlug, current);
  }

  const featureAgreement = new Map<string, { agreed: number; total: number }>();
  for (const pair of indicatorPairs) {
    const current = featureAgreement.get(pair.feature) ?? { agreed: 0, total: 0 };
    current.total += 1;
    if (pair.expected === pair.predicted) {
      current.agreed += 1;
    }
    featureAgreement.set(pair.feature, current);
  }

  const bandDistribution: Record<EvalClass, Record<string, number>> = {
    authentic: {},
    lookalike: {},
  };
  for (const item of cases) {
    const key = bandKey(item);
    bandDistribution[item.className][key] = (bandDistribution[item.className][key] ?? 0) + 1;
  }

  const failures: EvalFailure[] = [];
  for (const item of cases) {
    const reasons: string[] = [];
    if (item.error) {
      reasons.push(item.error);
    }
    if (item.predictedCraft !== item.craftSlug && !item.error) {
      reasons.push(
        item.predictedCraft
          ? `wrong craft: expected ${item.craftSlug}, predicted ${item.predictedCraft}`
          : `no craft identified: expected ${item.craftSlug}`,
      );
    }
    if (item.className === "lookalike" && item.band === "consistent") {
      reasons.push("lookalike received the consistent band");
    }
    const mismatches = item.indicators.filter((pair) => pair.expected !== pair.predicted);
    if (mismatches.length > 0) {
      reasons.push(
        `${mismatches.length} indicator mismatch${mismatches.length === 1 ? "" : "es"}: ${mismatches
          .map((pair) => `${pair.feature} (${pair.expected} -> ${pair.predicted})`)
          .join(", ")}`,
      );
    }

    if (reasons.length > 0) {
      failures.push({
        image: item.image,
        craft: item.craftSlug,
        className: item.className,
        predictedCraft: item.predictedCraft,
        band: item.band,
        confidence: item.confidence,
        source: item.source,
        reasons,
      });
    }
  }

  return {
    attempted,
    completed,
    craftAccuracy: rate(correct.length, attempted),
    selectiveCraftAccuracy: rate(correct.length, identified.length),
    abstentionRate: rate(attempted - identified.length, attempted),
    indicatorAgreement: rate(agreeingPairs.length, indicatorPairs.length),
    concernRecall: rate(predictedConcerns.length, concernPairs.length),
    falseReassuranceRate: rate(reassuringLookalikes.length, lookalikes.length),
    falseReassuranceCompletedRate: rate(reassuringLookalikes.length, completedLookalikes.length),
    highConfidenceFalseReassuranceRate: rate(
      highConfidenceReassuringLookalikes.length,
      lookalikes.length,
    ),
    indicatorPairs: indicatorPairs.length,
    concernLabels: concernPairs.length,
    confusion: [...confusion.entries()]
      .map(([key, count]) => {
        const [expected = "", predicted = ""] = key.split("\u0000");
        return { expected, predicted, count };
      })
      .sort((left, right) =>
        `${left.expected}\u0000${left.predicted}`.localeCompare(
          `${right.expected}\u0000${right.predicted}`,
        ),
      ),
    perCraft: [...perCraft.values()].sort((left, right) => left.craft.localeCompare(right.craft)),
    featureAgreement: Object.fromEntries([...featureAgreement.entries()].sort()),
    bandDistribution,
    failures,
  };
}

export function formatRate(value: number | null): string {
  if (value === null) {
    return "not run";
  }

  return `${(value * 100).toFixed(1)}%`;
}

import { describe, expect, it } from "vitest";
import {
  computeEvalMetrics,
  formatRate,
  type EvalCaseResult,
  type EvalClass,
} from "../../scripts/eval-metrics";

function result(
  image: string,
  className: EvalClass,
  overrides: Partial<EvalCaseResult> = {},
): EvalCaseResult {
  return {
    image,
    relativePath: `data/eval/banarasi/${className}/${image}`,
    craftSlug: "banarasi-brocade",
    className,
    source: "test fixture",
    licence: "test only",
    dateChecked: "2026-11-16",
    predictedCraft: "banarasi-brocade",
    band: "consistent",
    confidence: "high",
    error: null,
    errorKind: null,
    indicators: [],
    ...overrides,
  };
}

describe("computeEvalMetrics", () => {
  it("counts craft accuracy, abstention and indicator agreement", () => {
    const cases = [
      result("a.webp", "authentic", {
        indicators: [
          { feature: "reverse", expected: "supports", predicted: "supports" },
          { feature: "selvedge", expected: "neutral", predicted: "concern" },
        ],
      }),
      result("b.webp", "authentic", {
        predictedCraft: null,
        band: "inconclusive",
        confidence: "low",
      }),
    ];

    const metrics = computeEvalMetrics(cases);

    expect(metrics.attempted).toBe(2);
    expect(metrics.completed).toBe(2);
    expect(metrics.craftAccuracy).toBe(0.5);
    expect(metrics.selectiveCraftAccuracy).toBe(1);
    expect(metrics.abstentionRate).toBe(0.5);
    expect(metrics.indicatorAgreement).toBe(0.5);
    expect(metrics.concernRecall).toBeNull();
    expect(metrics.failures).toHaveLength(2);
    expect(
      metrics.failures.some((failure) =>
        failure.reasons.includes("no craft identified: expected banarasi-brocade"),
      ),
    ).toBe(true);
  });

  it("uses all attempted lookalikes for the false-reassurance headline", () => {
    const cases = [
      result("a.webp", "authentic", { confidence: "high" }),
      result("l1.webp", "lookalike", {
        craftSlug: "kanchipuram-silk",
        predictedCraft: "kanchipuram-silk",
        confidence: "high",
      }),
      result("l2.webp", "lookalike", {
        craftSlug: "kanchipuram-silk",
        predictedCraft: null,
        band: null,
        confidence: null,
        error: "Quality rejected: too dark.",
        errorKind: "quality",
      }),
      result("l3.webp", "lookalike", {
        craftSlug: "kanchipuram-silk",
        predictedCraft: "kanchipuram-silk",
        band: "mixed",
        confidence: "medium",
      }),
    ];

    const metrics = computeEvalMetrics(cases);

    expect(metrics.falseReassuranceRate).toBeCloseTo(1 / 3);
    expect(metrics.falseReassuranceCompletedRate).toBeCloseTo(1 / 2);
    expect(metrics.highConfidenceFalseReassuranceRate).toBeCloseTo(1 / 3);
    expect(metrics.bandDistribution.lookalike).toMatchObject({
      consistent: 1,
      mixed: 1,
      "quality rejected": 1,
    });
    expect(metrics.confusion).toContainEqual({
      expected: "kanchipuram-silk",
      predicted: "quality rejected",
      count: 1,
    });
    expect(
      metrics.failures.some((failure) =>
        failure.reasons.includes("lookalike received the consistent band"),
      ),
    ).toBe(true);
  });

  it("reports concern recall and per-feature agreement separately", () => {
    const cases = [
      result("a.webp", "authentic", {
        indicators: [
          { feature: "reverse", expected: "concern", predicted: "neutral" },
          { feature: "reverse", expected: "supports", predicted: "supports" },
          { feature: "selvedge", expected: "concern", predicted: "concern" },
        ],
      }),
    ];

    const metrics = computeEvalMetrics(cases);

    expect(metrics.concernLabels).toBe(2);
    expect(metrics.concernRecall).toBe(0.5);
    expect(metrics.indicatorAgreement).toBeCloseTo(2 / 3);
    expect(metrics.featureAgreement).toEqual({
      reverse: { agreed: 1, total: 2 },
      selvedge: { agreed: 1, total: 1 },
    });
  });

  it("returns null rates for an empty denominator and formats percentages", () => {
    expect(computeEvalMetrics([]).craftAccuracy).toBeNull();
    expect(computeEvalMetrics([]).falseReassuranceRate).toBeNull();
    expect(formatRate(null)).toBe("not run");
    expect(formatRate(0.5)).toBe("50.0%");
  });
});

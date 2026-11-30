import { describe, expect, it } from "vitest";
import { scoreInspection, type ScoreInspectionInput } from "@/server/ai/scoring";
import { SCORING_CONFIG } from "@/server/ai/scoring-config";
import { rankCraftsBySimilarity, type ReferenceMatch } from "@/server/ai/similarity";

const identifiedCraft = {
  identified: true,
  craftId: "craft-1",
  bestSimilarity: 0.81,
  runnerUpSimilarity: 0.72,
  margin: 0.09,
  reason: null,
};

const base: ScoreInspectionInput = {
  craft: identifiedCraft,
  indicators: [],
  imageQuality: { passed: 3, total: 3 },
};

function indicator(
  verdict: "supports" | "neutral" | "concern" | "not_assessable",
  confidence: "low" | "medium" | "high" = "high",
  weight = 1,
) {
  return { featureId: `${verdict}-${confidence}-${weight}`, weight, verdict, confidence };
}

describe("scoreInspection", () => {
  it.each([
    {
      name: "all visible features agree",
      indicators: [indicator("supports"), indicator("supports"), indicator("supports")],
      craft: identifiedCraft,
      band: "consistent",
      confidence: "high",
    },
    {
      name: "supports and one concern are mixed",
      indicators: [indicator("supports"), indicator("supports"), indicator("concern")],
      craft: identifiedCraft,
      band: "mixed",
      confidence: "medium",
    },
    {
      name: "conflicting features are inconsistent",
      indicators: [indicator("concern"), indicator("concern"), indicator("concern")],
      craft: identifiedCraft,
      band: "inconsistent",
      confidence: "high",
    },
    {
      name: "too few assessed features are inconclusive",
      indicators: [indicator("supports"), indicator("not_assessable"), indicator("not_assessable")],
      craft: identifiedCraft,
      band: "inconclusive",
      confidence: "low",
    },
    {
      name: "all neutral is inconclusive rather than consistent",
      indicators: [indicator("neutral"), indicator("neutral"), indicator("neutral")],
      craft: identifiedCraft,
      band: "inconclusive",
      confidence: "low",
    },
    {
      name: "no craft margin is inconclusive even with supports",
      indicators: [indicator("supports"), indicator("supports"), indicator("supports")],
      craft: {
        ...identifiedCraft,
        identified: false,
        bestSimilarity: 0.56,
        runnerUpSimilarity: 0.55,
        margin: 0.01,
        reason: "The nearest crafts are too close together to identify one with confidence.",
      },
      band: "inconclusive",
      confidence: "low",
    },
    {
      name: "two strong concerns outweigh a weak support",
      indicators: [
        indicator("supports", "low"),
        indicator("concern", "high"),
        indicator("concern", "high"),
      ],
      craft: identifiedCraft,
      band: "inconsistent",
      confidence: "high",
    },
  ] satisfies Array<{
    name: string;
    indicators: ScoreInspectionInput["indicators"];
    craft: ScoreInspectionInput["craft"];
    band: string;
    confidence: string;
  }>)("$name", ({ indicators, craft, band, confidence }) => {
    const result = scoreInspection({ ...base, craft, indicators });

    expect(result.band).toBe(band);
    expect(result.confidence).toBe(confidence);
    expect(result.configVersion).toBe(SCORING_CONFIG.version);
  });

  it("reports coverage and keeps not-assessable features out of the weighted score", () => {
    const result = scoreInspection({
      ...base,
      indicators: [
        { ...indicator("supports"), weight: 3 },
        { ...indicator("not_assessable"), weight: 1 },
      ],
    });

    expect(result.coverage).toBe(0.75);
    expect(result.weightedScore).toBe(1);
  });

  it("never accepts a band from outside the four allowed values", () => {
    const result = scoreInspection(base);

    expect(["consistent", "mixed", "inconsistent", "inconclusive"]).toContain(result.band);
    expect(result.configVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });
});

function match(
  craftId: string,
  craftName: string,
  similarity: number,
  referenceImageId = `${craftId}-${similarity}`,
): ReferenceMatch {
  return {
    referenceImageId,
    referenceStoragePath: `path/${referenceImageId}`,
    referenceAngle: "overall",
    specimenId: `specimen-${craftId}`,
    specimenTitle: `${craftName} reference`,
    craftId,
    craftSlug: craftId,
    craftName,
    creditLine: "Test credit",
    licence: "CC0",
    similarity,
  };
}

describe("rankCraftsBySimilarity", () => {
  it("identifies a craft only when the nearest craft clears both thresholds", () => {
    const result = rankCraftsBySimilarity([match("a", "Craft A", 0.9), match("b", "Craft B", 0.8)]);

    expect(result.craft?.identified).toBe(true);
    expect(result.craft?.margin).toBeCloseTo(0.1);
    expect(result.craft?.reason).toBeNull();
  });

  it("withholds a craft name when the margin is too small", () => {
    const result = rankCraftsBySimilarity([
      match("a", "Craft A", 0.9),
      match("b", "Craft B", 0.89),
    ]);

    expect(result.craft?.identified).toBe(false);
    expect(result.craft?.reason).toMatch(/too close/);
  });

  it("withholds a craft name when the best reference is below the floor", () => {
    const result = rankCraftsBySimilarity([
      match("a", "Craft A", 0.54),
      match("b", "Craft B", 0.2),
    ]);

    expect(result.craft?.identified).toBe(false);
    expect(result.craft?.reason).toMatch(/close enough/);
  });

  it("returns an explicit no-reference reason", () => {
    const result = rankCraftsBySimilarity([]);

    expect(result.craft).toBeNull();
    expect(result.reason).toMatch(/No verified reference/);
  });
});

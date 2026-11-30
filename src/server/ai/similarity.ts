import { SCORING_CONFIG, type ScoringConfig } from "./scoring-config";

export type ReferenceMatch = {
  referenceImageId: string;
  referenceStoragePath: string;
  referenceAngle: string;
  specimenId: string;
  specimenTitle: string;
  craftId: string;
  craftSlug: string;
  craftName: string;
  creditLine: string;
  licence: string;
  similarity: number;
};

export type CraftRanking = {
  craftId: string;
  craftSlug: string;
  craftName: string;
  bestSimilarity: number;
  runnerUpSimilarity: number;
  margin: number;
  topMeanSimilarity: number;
  matchCount: number;
  identified: boolean;
  reason: string | null;
};

export type RankedCrafts = {
  matches: ReferenceMatch[];
  craft: CraftRanking | null;
  runnerUp: CraftRanking | null;
  reason: string | null;
};

function mean(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

/**
 * Similarity is aggregated per craft before any band is considered. A single
 * high-scoring reference cannot speak for a whole craft when another craft is
 * almost as close.
 */
export function rankCraftsBySimilarity(
  matches: ReferenceMatch[],
  config: ScoringConfig = SCORING_CONFIG,
): RankedCrafts {
  const byCraft = new Map<string, ReferenceMatch[]>();

  for (const match of matches) {
    const existing = byCraft.get(match.craftId) ?? [];
    existing.push(match);
    byCraft.set(match.craftId, existing);
  }

  const rankings = [...byCraft.values()]
    .map((craftMatches): CraftRanking => {
      const sorted = [...craftMatches].sort((left, right) => right.similarity - left.similarity);
      const best = sorted[0];
      const top = sorted.slice(0, config.craft.neighbours);

      return {
        craftId: best?.craftId ?? "",
        craftSlug: best?.craftSlug ?? "",
        craftName: best?.craftName ?? "",
        bestSimilarity: best?.similarity ?? 0,
        runnerUpSimilarity: 0,
        margin: 0,
        topMeanSimilarity: mean(top.map((match) => match.similarity)),
        matchCount: sorted.length,
        identified: false,
        reason: null,
      };
    })
    .sort((left, right) => right.bestSimilarity - left.bestSimilarity);

  if (rankings.length === 0) {
    return {
      matches: [],
      craft: null,
      runnerUp: null,
      reason: "No verified reference pieces are available yet.",
    };
  }

  const top = rankings[0];
  const runnerUp = rankings[1] ?? null;
  const margin = top.bestSimilarity - (runnerUp?.bestSimilarity ?? 0);
  const withMargin: CraftRanking = {
    ...top,
    runnerUpSimilarity: runnerUp?.bestSimilarity ?? 0,
    margin,
  };
  let reason: string | null = null;

  if (top.bestSimilarity < config.craft.minBestSimilarity) {
    reason = "No verified reference is close enough to identify the craft.";
  } else if (margin < config.craft.minMargin) {
    reason = "The nearest crafts are too close together to identify one with confidence.";
  }

  const identified = reason === null;
  const craft = { ...withMargin, identified, reason };
  const runner = runnerUp
    ? {
        ...runnerUp,
        runnerUpSimilarity: 0,
        margin: 0,
        identified: false,
        reason: null,
      }
    : null;

  return {
    matches: matches,
    craft,
    runnerUp: runner,
    reason,
  };
}

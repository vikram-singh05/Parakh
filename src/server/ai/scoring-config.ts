export const SCORING_CONFIG_VERSION = "0.1.0";

/**
 * One versioned file owns every threshold that changes a band. These values
 * are a first pass and have not been calibrated on a held-out evaluation set.
 * Store the version on every inspection so an old report can be read against
 * the rules that produced it.
 */
export const SCORING_CONFIG = {
  version: SCORING_CONFIG_VERSION,
  craft: {
    minBestSimilarity: 0.55,
    minMargin: 0.03,
    neighbours: 5,
    queryLimit: 20,
  },
  indicator: {
    values: { supports: 1, neutral: 0, concern: -1, not_assessable: 0 },
    confidenceWeight: { low: 0.5, medium: 0.8, high: 1 },
    coverageFloor: 0.5,
    concernShareLimitForConsistent: 0.2,
    concernShareFloorForInconsistent: 0.45,
  },
  band: {
    consistentAt: 0.45,
    inconsistentAt: -0.2,
  },
  confidence: {
    highCoverage: 0.8,
    mediumCoverage: 0.6,
    highMarginFactor: 2,
    thresholdDistance: 0.15,
  },
} as const;

export type ScoringConfig = typeof SCORING_CONFIG;

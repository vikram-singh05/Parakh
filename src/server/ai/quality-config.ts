export const QUALITY_CONFIG_VERSION = "0.1.0";

/**
 * These are conservative first-pass limits, not calibrated against a labelled
 * corpus. The version travels with the measured quality result; the separate
 * scoring version is persisted on the inspection row.
 */
export const QUALITY_CONFIG = {
  version: QUALITY_CONFIG_VERSION,
  analysisEdge: 512,
  minShortestEdge: 512,
  maxNormalisedEdge: 1600,
  maxSourceEdge: 12_000,
  maxFileBytes: 1_200_000,
  blurVarianceFloor: 90,
  lowLightMean: 55,
  glareShareCeiling: 0.18,
} as const;

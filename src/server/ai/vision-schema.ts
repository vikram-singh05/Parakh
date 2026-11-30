import { z } from "zod";

export const INDICATOR_VERDICTS = ["supports", "neutral", "concern", "not_assessable"] as const;
export const INDICATOR_CONFIDENCES = ["low", "medium", "high"] as const;

export type IndicatorVerdict = (typeof INDICATOR_VERDICTS)[number];
export type IndicatorConfidence = (typeof INDICATOR_CONFIDENCES)[number];

export const visionIndicatorSchema = z
  .object({
    featureId: z.string().trim().min(1),
    verdict: z.enum(INDICATOR_VERDICTS),
    confidence: z.enum(INDICATOR_CONFIDENCES),
    observation: z.string().trim().min(1).max(280),
  })
  .strict();

export const visionResultSchema = z
  .object({
    schemaVersion: z.literal(1),
    indicators: z.array(visionIndicatorSchema).max(20),
  })
  .strict();

export type VisionIndicator = z.infer<typeof visionIndicatorSchema>;
export type VisionResult = z.infer<typeof visionResultSchema>;

const FORBIDDEN_CLAIMS =
  /\b(authentic|genuine|fake|counterfeit|scam|guaranteed|proof of origin)\b/i;

export function forbiddenClaimIn(text: string): boolean {
  return FORBIDDEN_CLAIMS.test(text);
}

export function fallbackIndicators(
  featureIds: readonly string[],
  observation = "The photographs did not support a reliable reading for this feature.",
): VisionIndicator[] {
  return featureIds.map((featureId) => ({
    featureId,
    verdict: "not_assessable" as const,
    confidence: "low" as const,
    observation,
  }));
}

import {
  fallbackIndicators,
  forbiddenClaimIn,
  visionResultSchema,
  type VisionIndicator,
} from "./vision-schema";
import type { VisionAnalysisInput } from "./vision-prompt";

export interface VisionModel {
  readonly id: string;
  analyse(input: VisionAnalysisInput, repairError?: string): Promise<string>;
}

export type VisionAnalysisResult = {
  indicators: VisionIndicator[];
  model: string;
  repaired: boolean;
  fallback: boolean;
  error?: string;
};

export type VisionValidation =
  { ok: true; indicators: VisionIndicator[] } | { ok: false; error: string };

function parseJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");

  if (start === -1 || end <= start) {
    throw new Error("The reply was not a JSON object.");
  }

  return JSON.parse(trimmed.slice(start, end + 1));
}

export function validateVisionReply(
  raw: string,
  features: VisionAnalysisInput["features"],
): VisionValidation {
  let parsed: unknown;

  try {
    parsed = parseJsonObject(raw);
  } catch {
    return { ok: false, error: "The reply was not valid JSON." };
  }

  const result = visionResultSchema.safeParse(parsed);

  if (!result.success) {
    const issue = result.error.issues[0];
    const path = issue?.path.join(".") || "root";
    return {
      ok: false,
      error: `Invalid response at ${path}: ${issue?.message ?? "unknown validation error"}.`,
    };
  }

  const allowed = new Set(features.map((feature) => feature.id));
  const seen = new Set<string>();

  for (const indicator of result.data.indicators) {
    if (!allowed.has(indicator.featureId)) {
      return {
        ok: false,
        error: `Unknown featureId ${indicator.featureId}. Use only the supplied feature IDs.`,
      };
    }

    if (seen.has(indicator.featureId)) {
      return {
        ok: false,
        error: `Duplicate featureId ${indicator.featureId}. Return one indicator per feature.`,
      };
    }

    if (forbiddenClaimIn(indicator.observation)) {
      return {
        ok: false,
        error: `The observation for ${indicator.featureId} makes a claim the photographs cannot support.`,
      };
    }

    seen.add(indicator.featureId);
  }

  const byFeature = new Map(
    result.data.indicators.map((indicator) => [indicator.featureId, indicator]),
  );
  const indicators = features.map((feature) => {
    const indicator = byFeature.get(feature.id);

    return (
      indicator ?? {
        featureId: feature.id,
        verdict: "not_assessable" as const,
        confidence: "low" as const,
        observation: "Not visible in the supplied photographs.",
      }
    );
  });

  return { ok: true, indicators };
}

export async function analyseWithVision(
  input: VisionAnalysisInput,
  model: VisionModel,
): Promise<VisionAnalysisResult> {
  const featureIds = input.features.map((feature) => feature.id);

  if (featureIds.length === 0) {
    return {
      indicators: [],
      model: model.id,
      repaired: false,
      fallback: false,
    };
  }

  let firstError: string | undefined;
  let repaired = false;

  try {
    const first = await model.analyse(input);
    const validation = validateVisionReply(first, input.features);

    if (validation.ok) {
      return {
        indicators: validation.indicators,
        model: model.id,
        repaired: false,
        fallback: false,
      };
    }

    firstError = validation.error;
  } catch {
    firstError = "The model did not return a reply.";
  }

  try {
    const second = await model.analyse(input, firstError);
    const validation = validateVisionReply(second, input.features);

    if (validation.ok) {
      repaired = true;
      return { indicators: validation.indicators, model: model.id, repaired, fallback: false };
    }

    firstError = validation.error;
  } catch {
    firstError = "The model did not return a usable reply after one repair attempt.";
  }

  return {
    indicators: fallbackIndicators(featureIds),
    model: model.id,
    repaired,
    fallback: true,
    error: firstError,
  };
}

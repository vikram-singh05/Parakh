import { describe, expect, it } from "vitest";
import { analyseWithVision, validateVisionReply, type VisionModel } from "@/server/ai/vision";
import type { VisionAnalysisInput } from "@/server/ai/vision-prompt";

const input: VisionAnalysisInput = {
  craftName: "Banarasi brocade",
  features: [
    {
      id: "feature-1",
      name: "Float threads",
      description: "The reverse should show long floats.",
      photoGuidance: "Photograph the reverse in side light.",
    },
    {
      id: "feature-2",
      name: "Border",
      description: "The border should be woven, not printed.",
      photoGuidance: "Fill the frame with the border.",
    },
  ],
  images: [{ angle: "overall", bytes: Buffer.from("image"), mimeType: "image/webp" }],
  references: [{ title: "Reference piece", angle: "overall" }],
};

function reply(
  indicators: Array<{
    featureId: string;
    verdict: string;
    confidence: string;
    observation: string;
  }>,
  extra: Record<string, unknown> = {},
) {
  return JSON.stringify({ schemaVersion: 1, indicators, ...extra });
}

function modelWith(replies: string[]): VisionModel & { calls: Array<string | undefined> } {
  const calls: Array<string | undefined> = [];
  return {
    id: "test-vision",
    calls,
    async analyse(_input, repairError) {
      calls.push(repairError);
      return replies[Math.min(calls.length - 1, replies.length - 1)] ?? "";
    },
  };
}

const valid = reply([
  {
    featureId: "feature-1",
    verdict: "supports",
    confidence: "medium",
    observation: "The reverse shows a long float pattern.",
  },
  {
    featureId: "feature-2",
    verdict: "neutral",
    confidence: "low",
    observation: "The border is only partly in frame.",
  },
]);

describe("validateVisionReply", () => {
  it("accepts a strict reply and fills a missing feature as not assessable", () => {
    const onlyOne = reply([
      {
        featureId: "feature-1",
        verdict: "supports",
        confidence: "medium",
        observation: "A visible float pattern is present.",
      },
    ]);
    const result = validateVisionReply(onlyOne, input.features);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.indicators).toHaveLength(2);
      expect(result.indicators[1]?.verdict).toBe("not_assessable");
    }
  });

  it.each([
    ["non-JSON text", "not json"],
    ["wrong schema version", JSON.stringify({ schemaVersion: 2, indicators: [] })],
    ["extra field", reply([], { extra: true })],
    [
      "unknown feature id",
      reply([
        {
          featureId: "other",
          verdict: "supports",
          confidence: "low",
          observation: "A pattern is visible.",
        },
      ]),
    ],
    [
      "duplicate feature id",
      reply([
        {
          featureId: "feature-1",
          verdict: "supports",
          confidence: "low",
          observation: "A pattern is visible.",
        },
        {
          featureId: "feature-1",
          verdict: "neutral",
          confidence: "low",
          observation: "A pattern is visible.",
        },
      ]),
    ],
    [
      "forbidden conclusion",
      reply([
        {
          featureId: "feature-1",
          verdict: "supports",
          confidence: "high",
          observation: "This piece is genuine.",
        },
      ]),
    ],
  ])("rejects %s", (_name, raw) => {
    const result = validateVisionReply(raw, input.features);
    expect(result.ok).toBe(false);
  });
});

describe("analyseWithVision", () => {
  it("returns the first valid reply without a repair call", async () => {
    const model = modelWith([valid]);
    const result = await analyseWithVision(input, model);

    expect(result.fallback).toBe(false);
    expect(result.repaired).toBe(false);
    expect(model.calls).toHaveLength(1);
  });

  it("makes exactly one repair request after invalid JSON", async () => {
    const model = modelWith(["I could not comply.", valid]);
    const result = await analyseWithVision(input, model);

    expect(result.fallback).toBe(false);
    expect(result.repaired).toBe(true);
    expect(model.calls).toHaveLength(2);
    expect(model.calls[1]).toMatch(/valid JSON/);
  });

  it("makes one repair request after a forbidden claim and accepts the corrected reply", async () => {
    const forbidden = reply([
      {
        featureId: "feature-1",
        verdict: "supports",
        confidence: "high",
        observation: "The object is counterfeit.",
      },
    ]);
    const model = modelWith([forbidden, valid]);
    const result = await analyseWithVision(input, model);

    expect(result.repaired).toBe(true);
    expect(result.fallback).toBe(false);
    expect(model.calls[1]).toMatch(/cannot support/);
  });

  it("falls back to not_assessable after two unusable replies", async () => {
    const model = modelWith(["not json", "still not json"]);
    const result = await analyseWithVision(input, model);

    expect(result.fallback).toBe(true);
    expect(result.indicators).toHaveLength(2);
    expect(result.indicators.every((item) => item.verdict === "not_assessable")).toBe(true);
    expect(result.error).toBeTruthy();
    expect(model.calls).toHaveLength(2);
  });

  it("does not call the model when there is no checklist", async () => {
    const model = modelWith([valid]);
    const result = await analyseWithVision({ ...input, features: [] }, model);

    expect(result.indicators).toEqual([]);
    expect(result.fallback).toBe(false);
    expect(model.calls).toHaveLength(0);
  });
});

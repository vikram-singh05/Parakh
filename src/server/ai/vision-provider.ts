import "server-only";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { env } from "@/env";
import type { VisionModel } from "./vision";
import { buildVisionPrompt, type VisionAnalysisInput } from "./vision-prompt";

const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    schemaVersion: { type: Type.NUMBER },
    indicators: {
      type: Type.ARRAY,
      maxItems: "20",
      items: {
        type: Type.OBJECT,
        properties: {
          featureId: { type: Type.STRING },
          verdict: {
            type: Type.STRING,
            enum: ["supports", "neutral", "concern", "not_assessable"],
          },
          confidence: { type: Type.STRING, enum: ["low", "medium", "high"] },
          observation: { type: Type.STRING, maxLength: "280" },
        },
        required: ["featureId", "verdict", "confidence", "observation"],
      },
    },
  },
  required: ["schemaVersion", "indicators"],
};

function imageParts(input: VisionAnalysisInput) {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  const prompt = buildVisionPrompt(input);

  parts.push({ text: prompt });

  for (const image of input.images) {
    parts.push({
      text: `Buyer image: ${image.angle}.`,
    });
    parts.push({
      inlineData: {
        mimeType: image.mimeType,
        data: image.bytes.toString("base64"),
      },
    });
  }

  for (const reference of input.references) {
    if (!reference.bytes || !reference.mimeType) {
      continue;
    }

    parts.push({
      text: `Verified reference: ${reference.title}, ${reference.angle}.`,
    });
    parts.push({
      inlineData: {
        mimeType: reference.mimeType,
        data: reference.bytes.toString("base64"),
      },
    });
  }

  return parts;
}

export function createGeminiVisionModel(options: { apiKey: string; model: string }): VisionModel {
  const ai = new GoogleGenAI({ apiKey: options.apiKey });

  return {
    id: options.model,
    async analyse(input, repairError) {
      const prompt = buildVisionPrompt(input, repairError);
      const parts = imageParts(input);
      parts[0] = { text: prompt };

      const response = await ai.models.generateContent({
        model: options.model,
        contents: [{ role: "user", parts }],
        config: {
          responseMimeType: "application/json",
          responseSchema,
          temperature: 0.1,
        },
      });
      const text = response.text;

      if (!text) {
        throw new Error("The vision model returned no text.");
      }

      return text;
    },
  };
}

export function createFixtureVisionModel(): VisionModel {
  return {
    id: "fixture-vision",
    async analyse(input) {
      const indicators = input.features.map((feature, index) => ({
        featureId: feature.id,
        verdict: index === 0 ? "supports" : "neutral",
        confidence: index === 0 ? "medium" : "low",
        observation:
          index === 0
            ? `The ${input.images[0]?.angle ?? "overall"} photograph shows a visible surface pattern to compare with the reference pieces.`
            : "The supplied views do not add a clear signal for this feature.",
      }));

      return JSON.stringify({ schemaVersion: 1, indicators });
    },
  };
}

let model: VisionModel | undefined;

export function getVisionModel(): VisionModel {
  if (!model) {
    model =
      env.VISION_PROVIDER === "fixture"
        ? createFixtureVisionModel()
        : createGeminiVisionModel({
            apiKey: env.GEMINI_API_KEY,
            model: env.VISION_MODEL,
          });
  }

  return model;
}

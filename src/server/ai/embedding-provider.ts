import { GoogleGenAI } from "@google/genai";

export type EmbeddingTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export type ImageEmbedding = {
  values: number[];
  model: string;
};

export interface ImageEmbedder {
  readonly id: string;
  embedImage(bytes: Buffer, mimeType?: string, taskType?: EmbeddingTask): Promise<ImageEmbedding>;
}

export function createGeminiEmbedder(options: {
  apiKey: string;
  model: string;
  dimensions: number;
}): ImageEmbedder {
  const ai = new GoogleGenAI({ apiKey: options.apiKey });

  return {
    id: options.model,
    async embedImage(bytes, mimeType = "image/webp", taskType = "RETRIEVAL_DOCUMENT") {
      const response = await ai.models.embedContent({
        model: options.model,
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: bytes.toString("base64"),
                },
              },
            ],
          },
        ],
        config: {
          taskType,
          outputDimensionality: options.dimensions,
        },
      });
      const values = response.embeddings?.[0]?.values;

      if (!values || values.length !== options.dimensions) {
        throw new Error(
          `Embedding model returned ${values?.length ?? 0} values; expected ${options.dimensions}.`,
        );
      }

      return { values, model: options.model };
    },
  };
}

export function createFixtureEmbedder(dimensions: number): ImageEmbedder {
  // Deterministic unit-ish vector for local and CI workflow tests. It never
  // represents visual similarity; only EMBEDDING_PROVIDER=fixture uses it.
  const values = Array.from({ length: dimensions }, (_, index) => {
    return ((index * 37 + 11) % 101) / 100;
  });

  return {
    id: "fixture-embedding",
    async embedImage() {
      return { values, model: "fixture-embedding" };
    },
  };
}

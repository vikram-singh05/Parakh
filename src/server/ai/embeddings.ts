import "server-only";
import { env } from "@/env";
import {
  createFixtureEmbedder,
  createGeminiEmbedder,
  type EmbeddingTask,
  type ImageEmbedder,
  type ImageEmbedding,
} from "./embedding-provider";

let embedder: ImageEmbedder | undefined;

export function getEmbedder(): ImageEmbedder {
  if (!embedder) {
    embedder =
      env.EMBEDDING_PROVIDER === "fixture"
        ? createFixtureEmbedder(env.EMBEDDING_DIMENSIONS)
        : createGeminiEmbedder({
            apiKey: env.GEMINI_API_KEY,
            model: env.EMBEDDING_MODEL,
            dimensions: env.EMBEDDING_DIMENSIONS,
          });
  }

  return embedder;
}

export async function embedImage(
  bytes: Buffer,
  mimeType = "image/webp",
  taskType: EmbeddingTask = "RETRIEVAL_DOCUMENT",
): Promise<ImageEmbedding> {
  return getEmbedder().embedImage(bytes, mimeType, taskType);
}

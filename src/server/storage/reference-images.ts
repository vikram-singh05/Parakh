import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { env } from "@/env";

export const REFERENCE_IMAGE_MAX_BYTES = 4_200_000;
export const REFERENCE_IMAGE_BUCKET_PREFIX = "reference-images";

export type StoredReferenceImage = {
  pathname: string;
  contentType: string;
};

/**
 * Reference images are private. The database stores the pathname, not a
 * public URL; reads go through the application once that route exists.
 */
export async function storeReferenceImage(
  specimenId: string,
  bytes: Buffer,
): Promise<StoredReferenceImage> {
  const pathname = `${REFERENCE_IMAGE_BUCKET_PREFIX}/${specimenId}/${randomUUID()}.webp`;
  const blob = await put(pathname, bytes, {
    access: "private",
    contentType: "image/webp",
    addRandomSuffix: false,
    token: env.BLOB_READ_WRITE_TOKEN,
  });

  return { pathname: blob.pathname, contentType: blob.contentType };
}

export type ReadReferenceImage = {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  size: number;
};

export async function readReferenceImage(pathname: string): Promise<ReadReferenceImage | null> {
  const result = await get(pathname, { access: "private", token: env.BLOB_READ_WRITE_TOKEN });

  if (!result || result.statusCode !== 200) {
    return null;
  }

  return {
    stream: result.stream,
    contentType: result.blob.contentType,
    size: result.blob.size,
  };
}

export async function readReferenceImageBytes(pathname: string): Promise<Buffer | null> {
  const image = await readReferenceImage(pathname);
  if (!image) {
    return null;
  }

  return Buffer.from(await new Response(image.stream).arrayBuffer());
}

export async function deleteReferenceImage(pathname: string): Promise<void> {
  await del(pathname, { token: env.BLOB_READ_WRITE_TOKEN });
}

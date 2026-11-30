import "server-only";
import { randomUUID } from "node:crypto";
import { del, get, put } from "@vercel/blob";
import { env } from "@/env";

export const INSPECTION_IMAGE_BUCKET_PREFIX = "inspection-images";
export const INSPECTION_IMAGE_MAX_BYTES = 1_200_000;

export type StoredInspectionImage = {
  pathname: string;
  contentType: string;
};

export type ReadInspectionImage = {
  stream: ReadableStream<Uint8Array>;
  contentType: string;
  size: number;
};

export async function storeInspectionImage(
  inspectionId: string,
  bytes: Buffer,
): Promise<StoredInspectionImage> {
  const pathname = `${INSPECTION_IMAGE_BUCKET_PREFIX}/${inspectionId}/${randomUUID()}.webp`;
  const blob = await put(pathname, bytes, {
    access: "private",
    contentType: "image/webp",
    addRandomSuffix: false,
    token: env.BLOB_READ_WRITE_TOKEN,
  });

  return { pathname: blob.pathname, contentType: blob.contentType };
}

export async function readInspectionImage(pathname: string): Promise<ReadInspectionImage | null> {
  const result = await get(pathname, {
    access: "private",
    token: env.BLOB_READ_WRITE_TOKEN,
  });

  if (!result || result.statusCode !== 200) {
    return null;
  }

  return {
    stream: result.stream,
    contentType: result.blob.contentType,
    size: result.blob.size,
  };
}

export async function readInspectionImageBytes(pathname: string): Promise<Buffer | null> {
  const image = await readInspectionImage(pathname);
  if (!image) {
    return null;
  }

  return Buffer.from(await new Response(image.stream).arrayBuffer());
}

export async function deleteInspectionImages(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) {
    return;
  }

  await del(pathnames, { token: env.BLOB_READ_WRITE_TOKEN });
}

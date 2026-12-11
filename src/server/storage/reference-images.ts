import "server-only";
import { randomUUID } from "node:crypto";
import {
  deletePrivateObjects,
  readPrivateObject,
  readPrivateObjectBytes,
  storePrivateObject,
  type ReadPrivateObject,
  type StoredPrivateObject,
} from "./blob-store";

export const REFERENCE_IMAGE_MAX_BYTES = 4_200_000;
export const REFERENCE_IMAGE_BUCKET_PREFIX = "reference-images";

export type StoredReferenceImage = StoredPrivateObject;

/**
 * Reference images are private. The database stores the pathname, not a
 * public URL; reads go through the application once that route exists.
 */
export async function storeReferenceImage(
  specimenId: string,
  bytes: Buffer,
): Promise<StoredReferenceImage> {
  const pathname = `${REFERENCE_IMAGE_BUCKET_PREFIX}/${specimenId}/${randomUUID()}.webp`;
  return storePrivateObject(pathname, bytes);
}

export type ReadReferenceImage = ReadPrivateObject;

export async function readReferenceImage(pathname: string): Promise<ReadReferenceImage | null> {
  return readPrivateObject(pathname);
}

export async function readReferenceImageBytes(pathname: string): Promise<Buffer | null> {
  return readPrivateObjectBytes(pathname);
}

export async function deleteReferenceImage(pathname: string): Promise<void> {
  await deletePrivateObjects([pathname]);
}

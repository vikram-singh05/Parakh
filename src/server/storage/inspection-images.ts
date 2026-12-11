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

export const INSPECTION_IMAGE_BUCKET_PREFIX = "inspection-images";
export const INSPECTION_IMAGE_MAX_BYTES = 1_200_000;

export type StoredInspectionImage = StoredPrivateObject;
export type ReadInspectionImage = ReadPrivateObject;

export async function storeInspectionImage(
  inspectionId: string,
  bytes: Buffer,
): Promise<StoredInspectionImage> {
  const pathname = `${INSPECTION_IMAGE_BUCKET_PREFIX}/${inspectionId}/${randomUUID()}.webp`;
  return storePrivateObject(pathname, bytes);
}

export async function readInspectionImage(pathname: string): Promise<ReadInspectionImage | null> {
  return readPrivateObject(pathname);
}

export async function readInspectionImageBytes(pathname: string): Promise<Buffer | null> {
  return readPrivateObjectBytes(pathname);
}

export async function deleteInspectionImages(pathnames: string[]): Promise<void> {
  await deletePrivateObjects(pathnames);
}

import { SHARE_PARAM } from "./constants";

export function inspectionImageUrl(
  inspectionId: string,
  imageId: string,
  shareToken?: string | null,
): string {
  const path = `/api/v1/inspections/${inspectionId}/images/${imageId}`;
  return shareToken ? `${path}?${SHARE_PARAM}=${encodeURIComponent(shareToken)}` : path;
}

export function referenceImageUrl(referenceImageId: string): string {
  return `/api/v1/reference-images/${referenceImageId}`;
}

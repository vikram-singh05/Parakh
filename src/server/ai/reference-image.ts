import "server-only";
import { createHash } from "node:crypto";
import sharp from "sharp";

export const MIN_REFERENCE_EDGE = 400;
export const MAX_REFERENCE_DIMENSION = 1600;

const JPEG_SIGNATURE = [0xff, 0xd8, 0xff] as const;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export type AcceptedImageType = "image/jpeg" | "image/png" | "image/webp";

export function sniffImageType(bytes: Buffer): AcceptedImageType | null {
  if (JPEG_SIGNATURE.every((value, index) => bytes[index] === value)) {
    return "image/jpeg";
  }

  if (PNG_SIGNATURE.every((value, index) => bytes[index] === value)) {
    return "image/png";
  }

  const isWebp =
    bytes.subarray(0, 4).toString("ascii") === "RIFF" &&
    bytes.subarray(8, 12).toString("ascii") === "WEBP";

  return isWebp ? "image/webp" : null;
}

export type NormalisedReferenceImage = {
  bytes: Buffer;
  width: number;
  height: number;
  checksum: string;
  sourceType: AcceptedImageType;
};

/**
 * Decode and re-encode rather than trusting the upload's MIME header. `rotate`
 * applies the EXIF orientation, then sharp drops metadata on the way out, so
 * GPS and camera fields do not reach storage.
 */
export async function normaliseReferenceImage(bytes: Buffer): Promise<NormalisedReferenceImage> {
  const sourceType = sniffImageType(bytes);

  if (!sourceType) {
    throw new Error("Only JPEG, PNG and WebP images are accepted.");
  }

  const pipeline = sharp(bytes, { failOn: "error", limitInputPixels: 60_000_000 }).rotate();
  const source = await pipeline.metadata();
  const sourceEdge = Math.min(source.width ?? 0, source.height ?? 0);

  if (sourceEdge < MIN_REFERENCE_EDGE) {
    throw new Error(`The shortest edge must be at least ${MIN_REFERENCE_EDGE} pixels.`);
  }

  if ((source.width ?? 0) > 12_000 || (source.height ?? 0) > 12_000) {
    throw new Error("The image dimensions are too large.");
  }

  const normalised = await pipeline
    .resize({
      width: MAX_REFERENCE_DIMENSION,
      height: MAX_REFERENCE_DIMENSION,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();
  const stored = await sharp(normalised).metadata();

  if (!stored.width || !stored.height) {
    throw new Error("The image could not be read after normalisation.");
  }

  return {
    bytes: normalised,
    width: stored.width,
    height: stored.height,
    checksum: createHash("sha256").update(normalised).digest("hex"),
    sourceType,
  };
}

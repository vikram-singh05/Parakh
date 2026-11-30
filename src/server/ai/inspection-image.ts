import "server-only";
import sharp from "sharp";
import { sniffImageType, type AcceptedImageType } from "./reference-image";
import { QUALITY_CONFIG } from "./quality-config";

export const INSPECTION_IMAGE_MAX_BYTES = QUALITY_CONFIG.maxFileBytes;

export type ImageFailureCode =
  "empty" | "too_large" | "unsupported_type" | "too_small" | "dimensions_too_large" | "unreadable";

export class InspectionImageError extends Error {
  readonly code: ImageFailureCode;

  constructor(code: ImageFailureCode, message: string) {
    super(message);
    this.name = "InspectionImageError";
    this.code = code;
  }
}

export type ImageValidation = {
  sourceType: AcceptedImageType;
};

export function validateImage(bytes: Buffer, byteSize = bytes.byteLength): ImageValidation {
  if (byteSize === 0) {
    throw new InspectionImageError("empty", "That file is empty.");
  }

  if (byteSize > INSPECTION_IMAGE_MAX_BYTES) {
    throw new InspectionImageError(
      "too_large",
      "That photo is larger than 1.2 MB after compression. Try a smaller file.",
    );
  }

  const sourceType = sniffImageType(bytes);
  if (!sourceType) {
    throw new InspectionImageError(
      "unsupported_type",
      "Use a JPEG, PNG or WebP photograph. Other file types are not accepted.",
    );
  }

  return { sourceType };
}

export type NormalisedInspectionImage = {
  bytes: Buffer;
  width: number;
  height: number;
  sourceType: AcceptedImageType;
};

/**
 * Decode and re-encode rather than trusting the upload's MIME header. `rotate`
 * applies the EXIF orientation, then sharp drops metadata on the way out, so
 * GPS and camera fields do not reach storage.
 */
export async function stripExif(bytes: Buffer): Promise<NormalisedInspectionImage> {
  const { sourceType } = validateImage(bytes);

  try {
    const source = await sharp(bytes, {
      failOn: "error",
      limitInputPixels: 60_000_000,
    })
      .rotate()
      .metadata();
    const width = source.width ?? 0;
    const height = source.height ?? 0;
    const shortest = Math.min(width, height);

    if (shortest < QUALITY_CONFIG.minShortestEdge) {
      throw new InspectionImageError(
        "too_small",
        `That photo is only ${shortest} px on its shortest edge. Move closer and take it again.`,
      );
    }

    if (width > QUALITY_CONFIG.maxSourceEdge || height > QUALITY_CONFIG.maxSourceEdge) {
      throw new InspectionImageError(
        "dimensions_too_large",
        "That photo is too large to process. Resize it and try again.",
      );
    }

    const normalised = await sharp(bytes, {
      failOn: "error",
      limitInputPixels: 60_000_000,
    })
      .rotate()
      .resize({
        width: QUALITY_CONFIG.maxNormalisedEdge,
        height: QUALITY_CONFIG.maxNormalisedEdge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer();
    const stored = await sharp(normalised).metadata();

    if (!stored.width || !stored.height) {
      throw new InspectionImageError(
        "unreadable",
        "That photo could not be read after resizing. Take it again.",
      );
    }

    return {
      bytes: normalised,
      width: stored.width,
      height: stored.height,
      sourceType,
    };
  } catch (error) {
    if (error instanceof InspectionImageError) {
      throw error;
    }

    throw new InspectionImageError(
      "unreadable",
      "That file could not be read as a photograph. Take it again with the camera.",
    );
  }
}

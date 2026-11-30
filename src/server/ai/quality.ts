import "server-only";
import sharp from "sharp";
import { angleLabel, type InspectionAngle } from "@/features/inspections/angles";
import { QUALITY_CONFIG } from "./quality-config";

export type QualityIssueCode = "blurred" | "glare" | "low_light";

export type QualityIssue = {
  code: QualityIssueCode;
  message: string;
};

export type QualityResult = {
  passed: boolean;
  blurScore: number;
  brightness: number;
  glareScore: number;
  issues: QualityIssue[];
  configVersion: string;
};

function laplacianVariance(data: Buffer, width: number, height: number): number {
  let sum = 0;
  let sumSquares = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const centre = data[y * width + x] ?? 0;
      const left = data[y * width + x - 1] ?? 0;
      const right = data[y * width + x + 1] ?? 0;
      const top = data[(y - 1) * width + x] ?? 0;
      const bottom = data[(y + 1) * width + x] ?? 0;
      const value = 4 * centre - left - right - top - bottom;

      sum += value;
      sumSquares += value * value;
      count += 1;
    }
  }

  if (count === 0) {
    return 0;
  }

  const mean = sum / count;
  return Math.max(0, sumSquares / count - mean * mean);
}

/**
 * A small grayscale copy is enough to reject a photograph that cannot support a
 * comparison. These are heuristics, not a measure of photographic quality.
 */
export async function qualityGate(bytes: Buffer, angle: InspectionAngle): Promise<QualityResult> {
  const { data, info } = await sharp(bytes, {
    failOn: "error",
    limitInputPixels: 60_000_000,
  })
    .rotate()
    .greyscale()
    .resize({
      width: QUALITY_CONFIG.analysisEdge,
      height: QUALITY_CONFIG.analysisEdge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = info.width * info.height;
  let brightnessTotal = 0;
  let glarePixels = 0;

  for (const value of data) {
    brightnessTotal += value;
    if (value >= 250) {
      glarePixels += 1;
    }
  }

  const brightness = pixels > 0 ? brightnessTotal / pixels : 0;
  const glareScore = pixels > 0 ? glarePixels / pixels : 0;
  const blurScore = laplacianVariance(data, info.width, info.height);
  const issues: QualityIssue[] = [];

  if (blurScore < QUALITY_CONFIG.blurVarianceFloor) {
    issues.push({
      code: "blurred",
      message: `The ${angleLabel(angle).toLowerCase()} photo is blurred. Rest the phone on a table and take it again.`,
    });
  }

  if (brightness < QUALITY_CONFIG.lowLightMean) {
    issues.push({
      code: "low_light",
      message: `The ${angleLabel(angle).toLowerCase()} photo is too dark to compare. Move near a window and take it again.`,
    });
  }

  if (glareScore > QUALITY_CONFIG.glareShareCeiling) {
    issues.push({
      code: "glare",
      message: `The ${angleLabel(angle).toLowerCase()} photo has a bright reflection. Move the lamp or your body so the surface does not catch it.`,
    });
  }

  return {
    passed: issues.length === 0,
    blurScore,
    brightness,
    glareScore,
    issues,
    configVersion: QUALITY_CONFIG.version,
  };
}

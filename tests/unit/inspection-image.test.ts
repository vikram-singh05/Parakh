import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));

const { validateImage, stripExif, InspectionImageError, INSPECTION_IMAGE_MAX_BYTES } =
  await import("@/server/ai/inspection-image");

async function photograph(width = 800, height = 800): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: "#6b4a35" },
  })
    .withMetadata({ exif: { IFD0: { Make: "Test camera" } } })
    .png()
    .toBuffer();
}

describe("validateImage", () => {
  it("rejects an empty file before sniffing", () => {
    expect(() => validateImage(Buffer.alloc(0))).toThrow(InspectionImageError);
  });

  it("rejects a file over the stored-size cap", () => {
    const bytes = Buffer.alloc(INSPECTION_IMAGE_MAX_BYTES + 1);

    expect(() => validateImage(bytes)).toThrow(/1.2 MB/);
  });

  it("rejects an unsupported signature", () => {
    expect(() => validateImage(Buffer.from("not an image"))).toThrow(/JPEG, PNG or WebP/);
  });

  it("accepts a real PNG by its bytes", async () => {
    const bytes = await photograph();

    expect(validateImage(bytes).sourceType).toBe("image/png");
  });
});

describe("stripExif", () => {
  it("normalises and re-encodes without camera metadata", async () => {
    const result = await stripExif(await photograph());
    const metadata = await sharp(result.bytes).metadata();

    expect(result.sourceType).toBe("image/png");
    expect(result.width).toBe(800);
    expect(result.height).toBe(800);
    expect(metadata.format).toBe("webp");
    expect(metadata.exif).toBeUndefined();
    expect(result.bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
  });

  it("rejects a photograph below the shortest-edge floor with a retake message", async () => {
    await expect(stripExif(await photograph(120, 120))).rejects.toThrow(/shortest edge/);
  });
});

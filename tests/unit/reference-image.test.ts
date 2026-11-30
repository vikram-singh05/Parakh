import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));

const { normaliseReferenceImage, sniffImageType } = await import("@/server/ai/reference-image");

function jpegSignature() {
  return Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
}

function pngSignature() {
  return Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
}

function webpSignature() {
  return Buffer.concat([
    Buffer.from("RIFF", "ascii"),
    Buffer.from([0x24, 0x00, 0x00, 0x00]),
    Buffer.from("WEBP", "ascii"),
  ]);
}

describe("sniffImageType", () => {
  it.each([
    ["JPEG signature", jpegSignature(), "image/jpeg"],
    ["PNG signature", pngSignature(), "image/png"],
    ["WebP signature", webpSignature(), "image/webp"],
    ["plain text", Buffer.from("not an image"), null],
    ["empty bytes", Buffer.alloc(0), null],
  ] as const)("classifies %s", (_name, bytes, expected) => {
    expect(sniffImageType(bytes)).toBe(expected);
  });
});

describe("normaliseReferenceImage", () => {
  it("re-encodes a real PNG as WebP without EXIF", async () => {
    const source = await sharp({
      create: { width: 640, height: 520, channels: 3, background: "#7a2f45" },
    })
      .withMetadata({ exif: { IFD0: { Make: "Test camera" } } })
      .png()
      .toBuffer();

    const result = await normaliseReferenceImage(source);
    const output = await sharp(result.bytes).metadata();

    expect(result.sourceType).toBe("image/png");
    expect(result.width).toBe(640);
    expect(result.height).toBe(520);
    expect(result.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(output.format).toBe("webp");
    expect(output.exif).toBeUndefined();
    expect(result.bytes.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(result.bytes.subarray(8, 12).toString("ascii")).toBe("WEBP");
  });

  it("rejects a small image with a specific retake message", async () => {
    const source = await sharp({
      create: { width: 120, height: 120, channels: 3, background: "#ffffff" },
    })
      .png()
      .toBuffer();

    await expect(normaliseReferenceImage(source)).rejects.toThrow(/shortest edge/);
  });
});

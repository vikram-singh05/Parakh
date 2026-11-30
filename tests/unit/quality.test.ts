import { describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));

const { qualityGate } = await import("@/server/ai/quality");

const SIZE = 512;

async function checkerboard(light: number, dark: number): Promise<Buffer> {
  const pixels = Buffer.alloc(SIZE * SIZE * 3);

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const value = (x + y) % 2 === 0 ? light : dark;
      const offset = (y * SIZE + x) * 3;
      pixels[offset] = value;
      pixels[offset + 1] = value;
      pixels[offset + 2] = value;
    }
  }

  return sharp(pixels, { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .webp()
    .toBuffer();
}

async function solid(value: number): Promise<Buffer> {
  return sharp({
    create: {
      width: SIZE,
      height: SIZE,
      channels: 3,
      background: { r: value, g: value, b: value },
    },
  })
    .webp()
    .toBuffer();
}

describe("qualityGate", () => {
  it("passes a contrasted, evenly lit image", async () => {
    const result = await qualityGate(await checkerboard(210, 45), "macro");

    expect(result.passed).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.blurScore).toBeGreaterThan(90);
    expect(result.glareScore).toBeLessThan(0.18);
    expect(result.configVersion).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("rejects a flat image as blurred with angle-specific advice", async () => {
    const result = await qualityGate(await solid(128), "macro");

    expect(result.passed).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("blurred");
    expect(result.issues.find((issue) => issue.code === "blurred")?.message).toMatch(/macro/);
  });

  it("rejects a dark image as low light", async () => {
    const result = await qualityGate(await checkerboard(38, 8), "overall");

    expect(result.passed).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("low_light");
    expect(result.issues.find((issue) => issue.code === "low_light")?.message).toMatch(/overall/);
  });

  it("rejects a clipped reflection as glare", async () => {
    const result = await qualityGate(await checkerboard(255, 0), "border");

    expect(result.passed).toBe(false);
    expect(result.issues.map((issue) => issue.code)).toContain("glare");
  });
});

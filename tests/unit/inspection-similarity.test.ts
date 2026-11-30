import { describe, expect, it } from "vitest";
import { rankCraftsBySimilarity, type ReferenceMatch } from "@/server/ai/similarity";

function match(overrides: Partial<ReferenceMatch> = {}): ReferenceMatch {
  return {
    referenceImageId: "ref-1",
    referenceStoragePath: "references/one.webp",
    referenceAngle: "overall",
    specimenId: "specimen-1",
    specimenTitle: "Museum piece",
    craftId: "craft-a",
    craftSlug: "craft-a",
    craftName: "Craft A",
    creditLine: "Museum",
    licence: "CC0",
    similarity: 0.7,
    ...overrides,
  };
}

describe("rankCraftsBySimilarity", () => {
  it("identifies the craft when the best match clears the floor and the margin", () => {
    const result = rankCraftsBySimilarity([
      match({ referenceImageId: "a1", similarity: 0.72 }),
      match({ referenceImageId: "a2", similarity: 0.63 }),
      match({
        referenceImageId: "b1",
        craftId: "craft-b",
        craftSlug: "craft-b",
        craftName: "Craft B",
        similarity: 0.51,
      }),
    ]);

    expect(result.craft?.craftId).toBe("craft-a");
    expect(result.craft?.identified).toBe(true);
    expect(result.craft?.bestSimilarity).toBe(0.72);
    expect(result.craft?.runnerUpSimilarity).toBe(0.51);
    expect(result.craft?.margin).toBeCloseTo(0.21);
    expect(result.craft?.matchCount).toBe(2);
    expect(result.runnerUp?.craftId).toBe("craft-b");
  });

  it("refuses to identify a craft when the runner-up is too close", () => {
    const result = rankCraftsBySimilarity([
      match({ referenceImageId: "a1", similarity: 0.68 }),
      match({
        referenceImageId: "b1",
        craftId: "craft-b",
        craftSlug: "craft-b",
        craftName: "Craft B",
        similarity: 0.665,
      }),
    ]);

    expect(result.craft?.identified).toBe(false);
    expect(result.reason).toContain("too close");
  });

  it("refuses to identify a craft when no reference clears the floor", () => {
    const result = rankCraftsBySimilarity([match({ similarity: 0.49 })]);

    expect(result.craft?.identified).toBe(false);
    expect(result.reason).toContain("close enough");
  });

  it("says so when there are no verified references", () => {
    const result = rankCraftsBySimilarity([]);

    expect(result.craft).toBeNull();
    expect(result.reason).toContain("No verified reference");
  });
});

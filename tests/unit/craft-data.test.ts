import { describe, expect, it } from "vitest";
import { loadCraftData, loadSpecimenManifests } from "@/server/data/loader";
import {
  craftDataArraySchema,
  craftDataSchema,
  specimenManifestSchema,
} from "@/server/data/schema";
import { makeCraft, makeSpecimen } from "../fixtures/craft-data";

describe("craft data validation", () => {
  it("loads the four committed craft files as unverified", async () => {
    const crafts = await loadCraftData();

    expect(crafts.map((craft) => craft.slug).sort()).toEqual([
      "banarasi-brocade",
      "channapatna-toys",
      "jaipur-blue-pottery",
      "kashmir-pashmina",
    ]);

    for (const craft of crafts) {
      expect(craft.verificationStatus).toBe("unverified");
      expect(craft.giRecord.verificationStatus).toBe("unverified");
      expect(craft.giRecord.isPublished).toBe(false);
      expect(craft.giRecord.giNumber).toBeNull();
      expect(craft.giRecord.registrationYear).toBeNull();
      expect(craft.distinguishingFeatures.length).toBeGreaterThan(0);
    }
  });

  it("returns no specimen manifests while the corpus is empty", async () => {
    await expect(loadSpecimenManifests()).resolves.toEqual([]);
  });

  it("rejects a craft with no distinguishing features or an empty description", () => {
    expect(craftDataSchema.safeParse(makeCraft({ distinguishingFeatures: [] })).success).toBe(
      false,
    );
    expect(craftDataSchema.safeParse(makeCraft({ description: "" })).success).toBe(false);
  });

  it("rejects duplicate craft and feature slugs", () => {
    const feature = makeCraft().distinguishingFeatures[0];
    const result = craftDataArraySchema.safeParse([
      makeCraft({ distinguishingFeatures: [feature, feature] }),
      makeCraft({ slug: "test-craft" }),
    ]);

    expect(result.success).toBe(false);
  });

  it("rejects a specimen with an invalid checksum", () => {
    const result = specimenManifestSchema.safeParse({
      ...makeSpecimen(),
      sha256Original: "not-a-hash",
    });

    expect(result.success).toBe(false);
  });
});

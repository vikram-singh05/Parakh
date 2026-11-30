import { describe, expect, it } from "vitest";
import {
  publicCraftDetailFromJson,
  publicCraftSummaryFromJson,
} from "@/features/crafts/public-types";
import { makeCraft, makeGiRecord } from "../fixtures/craft-data";

const publishedGi = makeGiRecord({
  verificationStatus: "verified",
  isPublished: true,
  sourceUrl: "https://ipindia.gov.in/gi-record",
  verifiedAt: "2026-11-14",
});

describe("public GI publication gate", () => {
  it("exposes a GI record only after it is verified, sourced, dated and published", () => {
    const craft = makeCraft({ giRecord: publishedGi });

    expect(publicCraftSummaryFromJson(craft).gi?.isPublished).toBe(true);
    expect(publicCraftDetailFromJson(craft).giRecord?.sourceUrl).toBe(
      "https://ipindia.gov.in/gi-record",
    );
  });

  it("hides an inconsistent published flag when the record was never verified", () => {
    const craft = makeCraft({
      giRecord: makeGiRecord({
        ...publishedGi,
        verificationStatus: "unverified",
      }),
    });

    expect(publicCraftSummaryFromJson(craft).gi).toBeNull();
    expect(publicCraftDetailFromJson(craft).giRecord).toBeNull();
  });

  it("hides a supposedly verified record with no official source or checked date", () => {
    const craft = makeCraft({
      giRecord: makeGiRecord({
        ...publishedGi,
        sourceUrl: null,
        verifiedAt: null,
      }),
    });

    expect(publicCraftSummaryFromJson(craft).gi).toBeNull();
    expect(publicCraftDetailFromJson(craft).giRecord).toBeNull();
  });
});

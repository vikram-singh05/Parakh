import { describe, expect, it } from "vitest";
import { checkProvenance } from "@/server/data/provenance";
import type { CraftData, SpecimenManifest } from "@/server/data/schema";
import { makeCraft, makeGiRecord, makeSpecimen } from "../fixtures/craft-data";

function publishedGi(overrides: Partial<CraftData["giRecord"]> = {}): CraftData {
  return makeCraft({
    giRecord: makeGiRecord({
      isPublished: true,
      verificationStatus: "verified",
      sourceUrl: "https://example.org/gi-record",
      verifiedAt: "2026-11-14T00:00:00Z",
      ...overrides,
    }),
  });
}

function verifiedSpecimen(overrides: Partial<SpecimenManifest> = {}): SpecimenManifest {
  return makeSpecimen({
    status: "verified",
    verifiedBy: "Test Curator",
    verifiedAt: "2026-11-14T00:00:00Z",
    ...overrides,
  });
}

describe("checkProvenance", () => {
  it("accepts complete published GI and verified specimen records", () => {
    expect(checkProvenance([publishedGi()], [verifiedSpecimen()])).toEqual([]);
  });

  it("rejects a published GI record with no source URL", () => {
    const issues = checkProvenance([publishedGi({ sourceUrl: null })], []);

    expect(issues.map((issue) => issue.field)).toContain("giRecord.sourceUrl");
  });

  it("rejects a published GI record with no verification date", () => {
    const issues = checkProvenance([publishedGi({ verifiedAt: null })], []);

    expect(issues.map((issue) => issue.field)).toContain("giRecord.verifiedAt");
  });

  it("rejects a published GI record still marked unverified", () => {
    const issues = checkProvenance([publishedGi({ verificationStatus: "unverified" })], []);

    expect(issues.map((issue) => issue.field)).toContain("giRecord.verificationStatus");
  });

  it("rejects each missing field on a verified specimen", () => {
    const cases: Array<{ name: string; patch: Partial<SpecimenManifest>; field: string }> = [
      { name: "licence", patch: { licence: "" }, field: "licence" },
      { name: "credit", patch: { creditLine: "" }, field: "creditLine" },
      { name: "verifier", patch: { verifiedBy: null }, field: "verifiedBy" },
      { name: "date", patch: { verifiedAt: null }, field: "verifiedAt" },
    ];

    for (const { name, patch, field } of cases) {
      const issues = checkProvenance([makeCraft()], [verifiedSpecimen(patch)]);

      expect(
        issues.map((issue) => issue.field),
        name,
      ).toContain(field);
    }
  });

  it("does not require provenance from a draft specimen", () => {
    const draft = makeSpecimen({
      licence: "",
      creditLine: "",
      verifiedBy: null,
      verifiedAt: null,
    });

    expect(checkProvenance([makeCraft()], [draft])).toEqual([]);
  });

  it("reports a specimen attached to an unknown craft", () => {
    const issues = checkProvenance([], [makeSpecimen({ status: "draft" })]);

    expect(issues.map((issue) => issue.field)).toContain("craftSlug");
  });
});

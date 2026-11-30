import { describe, expect, it } from "vitest";
import { composeReport, REPORT_LIMITS, type ComposeReportInput } from "@/server/ai/report";

const base: ComposeReportInput = {
  id: "inspection-1",
  status: "complete",
  createdAt: new Date("2026-11-15T10:00:00Z"),
  completedAt: new Date("2026-11-15T10:00:05Z"),
  band: "consistent",
  confidence: "medium",
  bandReason: "The visible features and the nearest references mostly agree.",
  craft: { id: "craft-1", slug: "banarasi-brocade", name: "Banarasi brocade" },
  images: [],
  indicators: [],
  references: [],
  gi: {
    craftName: "Banarasi brocade",
    giNumber: "GI-119",
    registrationYear: 2009,
    applicant: "Banaras Brocades and Sarees",
    goodsClass: "26",
    status: "Registered",
    sourceUrl: "https://search.ipindia.gov.in/",
    sourceTitle: "Official GI Registry",
    verifiedAt: new Date("2026-11-01T00:00:00Z"),
    verificationStatus: "verified",
    isPublished: true,
  },
  scoringConfigVersion: "0.1.0",
  embeddingModel: "gemini-embedding-2",
  visionModel: "gemini-3.8-flash",
};

describe("composeReport", () => {
  it("uses the database GI row and links its source", () => {
    const report = composeReport(base);

    expect(report.gi?.state).toBe("published");
    if (report.gi?.state === "published") {
      expect(report.gi.giNumber).toBe("GI-119");
      expect(report.gi.sourceUrl).toBe("https://search.ipindia.gov.in/");
    }
    expect(report.limits).toEqual(REPORT_LIMITS);
  });

  it("withholds GI fields when the record did not pass publication checks", () => {
    const report = composeReport({
      ...base,
      gi: base.gi ? { ...base.gi, isPublished: false } : null,
    });

    expect(report.gi?.state).toBe("not_published");
    if (report.gi?.state === "not_published") {
      expect(report.gi).not.toHaveProperty("giNumber");
    }
  });

  it("keeps the report usable without a craft or GI row", () => {
    const report = composeReport({ ...base, craft: null, gi: null, band: "inconclusive" });

    expect(report.gi).toBeNull();
    expect(report.band).toBe("inconclusive");
    expect(report.nextSteps.length).toBeGreaterThan(0);
  });

  it("shows only the nearest three references", () => {
    const references = Array.from({ length: 5 }, (_, index) => ({
      referenceImageId: `reference-${index}`,
      specimenId: `specimen-${index}`,
      specimenTitle: `Reference ${index}`,
      craftName: "Banarasi brocade",
      angle: "overall" as const,
      similarity: 0.9 - index * 0.01,
      creditLine: "Test credit",
      licence: "CC0",
    }));
    const report = composeReport({ ...base, references });

    expect(report.references).toHaveLength(3);
    expect(report.references[0]?.similarity).toBe(0.9);
  });
});

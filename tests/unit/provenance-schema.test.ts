import { describe, expect, it } from "vitest";
import { giUpdateSchema } from "@/features/crafts/console-schema";
import { specimenCreateSchema } from "@/features/specimens/schema";

const validGi = {
  craftId: "11111111-1111-4111-8111-111111111111",
  giNumber: "",
  registrationYear: "",
  applicant: "",
  goodsClass: "",
  status: "",
  sourceUrl: "",
  sourceTitle: "",
  notes: "",
  verificationStatus: "unverified",
  isPublished: "",
};

const validSpecimen = {
  craftId: "11111111-1111-4111-8111-111111111111",
  title: "Black-ground kinkhab fragment",
  description: "A fragment with a dense black ground and a narrow gold border.",
  maker: "",
  workshop: "",
  place: "",
  period: "",
  materials: "",
  technique: "",
  dimensions: "",
  provenanceNote: "Held in a private study collection; the collector supplied the photograph.",
  sourceType: "own_photo",
  sourceUrl: "",
  licence: "Written permission",
  licenceUrl: "",
  creditLine: "Photograph by the collector, used with permission.",
};

describe("GI provenance schema", () => {
  it("accepts an unverified record with no source URL", () => {
    expect(giUpdateSchema.safeParse(validGi).success).toBe(true);
  });

  it("rejects a verified record without a source URL", () => {
    const result = giUpdateSchema.safeParse({
      ...validGi,
      verificationStatus: "verified",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes("sourceUrl"))).toBe(true);
    }
  });

  it("accepts a verified record with an official source URL", () => {
    const result = giUpdateSchema.safeParse({
      ...validGi,
      verificationStatus: "verified",
      sourceUrl: "https://ipindia.gov.in/gi-records/example",
    });

    expect(result.success).toBe(true);
  });

  it("rejects a verified record with a non-http source URL", () => {
    const result = giUpdateSchema.safeParse({
      ...validGi,
      verificationStatus: "verified",
      sourceUrl: "javascript:alert(1)",
    });

    expect(result.success).toBe(false);
  });

  it("rejects publishing an unverified record", () => {
    const result = giUpdateSchema.safeParse({
      ...validGi,
      isPublished: "on",
    });

    expect(result.success).toBe(false);
  });
});

describe("specimen schema", () => {
  it("turns blank optional provenance fields into null", () => {
    const result = specimenCreateSchema.parse(validSpecimen);

    expect(result.maker).toBeNull();
    expect(result.sourceUrl).toBeNull();
    expect(result.licenceUrl).toBeNull();
  });

  it("requires a provenance note", () => {
    const result = specimenCreateSchema.safeParse({ ...validSpecimen, provenanceNote: "short" });

    expect(result.success).toBe(false);
  });

  it("rejects a non-http source URL", () => {
    const result = specimenCreateSchema.safeParse({
      ...validSpecimen,
      sourceType: "written_permission",
      sourceUrl: "javascript:alert(1)",
    });

    expect(result.success).toBe(false);
  });
});

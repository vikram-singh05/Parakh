import type { CraftData, SpecimenManifest } from "@/server/data/schema";

const baseGiRecord: CraftData["giRecord"] = {
  giNumber: null,
  registrationYear: null,
  applicant: null,
  goodsClass: null,
  status: null,
  sourceUrl: null,
  sourceTitle: null,
  verifiedAt: null,
  verifiedBy: null,
  verificationStatus: "unverified",
  isPublished: false,
  notes: null,
};

const baseCraft: CraftData = {
  slug: "test-craft",
  name: "Test craft",
  category: "Textile",
  summary: "A test craft summary long enough for validation.",
  description: "A test craft description long enough for validation and feature checks.",
  state: null,
  district: null,
  verificationStatus: "unverified",
  distinguishingFeatures: [
    {
      slug: "test-feature",
      name: "Test feature",
      description: "A feature description long enough for validation.",
      photoGuidance:
        "Photograph the reverse in raking light with the camera square to the surface.",
    },
  ],
  giRecord: baseGiRecord,
  odopRecord: null,
};

const baseSpecimen: SpecimenManifest = {
  id: "test-specimen",
  craftSlug: "test-craft",
  title: "Test specimen",
  maker: null,
  workshop: null,
  place: null,
  period: null,
  materials: null,
  technique: null,
  dimensions: null,
  provenanceNote: "A test provenance note long enough for validation.",
  sourceType: "museum_open_access",
  sourceUrl: "https://example.org/object/1",
  sourceRecordId: "1",
  licence: "CC0-1.0",
  licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
  creditLine: "Test Museum, CC0.",
  dateChecked: "2026-11-14",
  checkedBy: "Test Curator",
  sha256Original: "a".repeat(64),
  sha256Stored: "b".repeat(64),
  angles: [{ angle: "overall", file: "test-overall.webp", width: 1600, height: 1200 }],
  notes: null,
  status: "draft",
  verifiedBy: null,
  verifiedAt: null,
};

export function makeGiRecord(
  overrides: Partial<CraftData["giRecord"]> = {},
): CraftData["giRecord"] {
  return { ...baseGiRecord, ...overrides };
}

export function makeCraft(overrides: Partial<CraftData> = {}): CraftData {
  return { ...baseCraft, ...overrides };
}

export function makeSpecimen(overrides: Partial<SpecimenManifest> = {}): SpecimenManifest {
  return { ...baseSpecimen, ...overrides };
}

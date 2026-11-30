import type { CraftData, SpecimenManifest } from "./schema";

export type ProvenanceIssue = {
  entity: string;
  field: string;
  message: string;
};

export function checkProvenance(
  crafts: CraftData[],
  specimens: SpecimenManifest[] = [],
): ProvenanceIssue[] {
  const issues: ProvenanceIssue[] = [];
  const craftSlugs = new Set(crafts.map((craft) => craft.slug));

  for (const craft of crafts) {
    if (!craft.giRecord.isPublished) {
      continue;
    }

    const entity = `craft:${craft.slug}`;

    if (!craft.giRecord.sourceUrl) {
      issues.push({
        entity,
        field: "giRecord.sourceUrl",
        message: "Published GI record has no source URL.",
      });
    }

    if (!craft.giRecord.verifiedAt) {
      issues.push({
        entity,
        field: "giRecord.verifiedAt",
        message: "Published GI record has no verification date.",
      });
    }

    if (craft.giRecord.verificationStatus !== "verified") {
      issues.push({
        entity,
        field: "giRecord.verificationStatus",
        message: "Published GI record is still marked unverified.",
      });
    }
  }

  for (const specimen of specimens) {
    const entity = `specimen:${specimen.id}`;

    if (!craftSlugs.has(specimen.craftSlug)) {
      issues.push({
        entity,
        field: "craftSlug",
        message: `Unknown craft slug: ${specimen.craftSlug}.`,
      });
    }

    if (specimen.status !== "verified") {
      continue;
    }

    if (specimen.licence.trim().length === 0) {
      issues.push({
        entity,
        field: "licence",
        message: "Verified specimen has no licence.",
      });
    }

    if (specimen.creditLine.trim().length === 0) {
      issues.push({
        entity,
        field: "creditLine",
        message: "Verified specimen has no source credit.",
      });
    }

    if (!specimen.verifiedBy?.trim()) {
      issues.push({
        entity,
        field: "verifiedBy",
        message: "Verified specimen has no verifier.",
      });
    }

    if (!specimen.verifiedAt) {
      issues.push({
        entity,
        field: "verifiedAt",
        message: "Verified specimen has no verification date.",
      });
    }
  }

  return issues;
}

export function formatProvenanceIssue(issue: ProvenanceIssue): string {
  return `${issue.entity} [${issue.field}]: ${issue.message}`;
}

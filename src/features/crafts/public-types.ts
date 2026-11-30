import type { CraftData } from "@/server/data/schema";

export type PublicCraftSummary = {
  slug: string;
  name: string;
  category: string;
  summary: string;
  state: string | null;
  district: string | null;
  verificationStatus: "unverified" | "verified";
  gi: {
    verificationStatus: "unverified" | "verified";
    isPublished: boolean;
    sourceUrl: string | null;
    verifiedAt: Date | string | null;
  } | null;
};

export type PublicCraftGi = {
  giNumber: string | null;
  registrationYear: number | null;
  applicant: string | null;
  goodsClass: string | null;
  status: string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  verifiedAt: Date | string | null;
  verifiedBy: string | null;
  verificationStatus: "unverified" | "verified";
  isPublished: boolean;
  notes: string | null;
};

export type PublicCraftFeature = {
  slug: string;
  name: string;
  description: string;
  photoGuidance: string;
};

export type PublicCraftDetail = PublicCraftSummary & {
  description: string;
  features: PublicCraftFeature[];
  giRecord: PublicCraftGi | null;
};

function hasPublishedGi(craft: CraftData): boolean {
  return Boolean(
    craft.giRecord.verificationStatus === "verified" &&
    craft.giRecord.isPublished &&
    craft.giRecord.sourceUrl &&
    craft.giRecord.verifiedAt,
  );
}

export function publicCraftSummaryFromJson(craft: CraftData): PublicCraftSummary {
  return {
    slug: craft.slug,
    name: craft.name,
    category: craft.category,
    summary: craft.summary,
    state: craft.state,
    district: craft.district,
    verificationStatus: craft.verificationStatus,
    gi: hasPublishedGi(craft)
      ? {
          verificationStatus: "verified",
          isPublished: true,
          sourceUrl: craft.giRecord.sourceUrl,
          verifiedAt: craft.giRecord.verifiedAt,
        }
      : null,
  };
}

export function publicCraftDetailFromJson(craft: CraftData): PublicCraftDetail {
  return {
    ...publicCraftSummaryFromJson(craft),
    description: craft.description,
    features: craft.distinguishingFeatures,
    giRecord: hasPublishedGi(craft) ? craft.giRecord : null,
  };
}

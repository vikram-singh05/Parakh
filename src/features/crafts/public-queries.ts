import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/server/db/client";
import { craft, feature, giRecord, user } from "@/server/db/schema";
import type { PublicCraftDetail, PublicCraftSummary } from "./public-types";

const summarySelection = {
  slug: craft.slug,
  name: craft.name,
  category: craft.category,
  summary: craft.summary,
  state: craft.state,
  district: craft.district,
  verificationStatus: craft.verificationStatus,
  giVerificationStatus: giRecord.verificationStatus,
  giIsPublished: giRecord.isPublished,
  giSourceUrl: giRecord.sourceUrl,
  giVerifiedAt: giRecord.verifiedAt,
};

type SummaryRow = {
  slug: string;
  name: string;
  category: string;
  summary: string;
  state: string | null;
  district: string | null;
  verificationStatus: "unverified" | "verified";
  giVerificationStatus: "unverified" | "verified" | null;
  giIsPublished: boolean | null;
  giSourceUrl: string | null;
  giVerifiedAt: Date | null;
};

function hasPublishedGi(row: SummaryRow): boolean {
  return Boolean(
    row.giVerificationStatus === "verified" &&
    row.giIsPublished === true &&
    row.giSourceUrl &&
    row.giVerifiedAt,
  );
}

function toSummary(row: SummaryRow): PublicCraftSummary {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category,
    summary: row.summary,
    state: row.state,
    district: row.district,
    verificationStatus: row.verificationStatus,
    gi: hasPublishedGi(row)
      ? {
          verificationStatus: "verified",
          isPublished: true,
          sourceUrl: row.giSourceUrl,
          verifiedAt: row.giVerifiedAt,
        }
      : null,
  };
}

export const listPublicCraftSummaries = unstable_cache(
  async (): Promise<PublicCraftSummary[]> => {
    const rows = await db
      .select(summarySelection)
      .from(craft)
      .leftJoin(giRecord, eq(giRecord.craftId, craft.id))
      .orderBy(asc(craft.name));

    return rows.map(toSummary);
  },
  ["public-craft-summaries"],
  { tags: ["crafts"], revalidate: 3600 },
);

export async function getPublicCraftDetail(slug: string): Promise<PublicCraftDetail | null> {
  return unstable_cache(
    async (): Promise<PublicCraftDetail | null> => {
      const [row] = await db
        .select({
          id: craft.id,
          slug: craft.slug,
          name: craft.name,
          category: craft.category,
          summary: craft.summary,
          description: craft.description,
          state: craft.state,
          district: craft.district,
          verificationStatus: craft.verificationStatus,
          giVerificationStatus: giRecord.verificationStatus,
          giIsPublished: giRecord.isPublished,
          giSourceUrl: giRecord.sourceUrl,
          giVerifiedAt: giRecord.verifiedAt,
          giNumber: giRecord.giNumber,
          registrationYear: giRecord.registrationYear,
          applicant: giRecord.applicant,
          goodsClass: giRecord.goodsClass,
          giStatus: giRecord.status,
          sourceTitle: giRecord.sourceTitle,
          notes: giRecord.notes,
          verifierName: user.name,
        })
        .from(craft)
        .leftJoin(giRecord, eq(giRecord.craftId, craft.id))
        .leftJoin(user, eq(user.id, giRecord.verifiedBy))
        .where(eq(craft.slug, slug))
        .limit(1);

      if (!row) {
        return null;
      }

      const features = await db
        .select({
          slug: feature.slug,
          name: feature.name,
          description: feature.description,
          photoGuidance: feature.photoGuidance,
        })
        .from(feature)
        .where(and(eq(feature.craftId, row.id), eq(feature.isActive, true)))
        .orderBy(asc(feature.displayOrder), asc(feature.name));

      const gi = hasPublishedGi(row);

      return {
        slug: row.slug,
        name: row.name,
        category: row.category,
        summary: row.summary,
        description: row.description,
        state: row.state,
        district: row.district,
        verificationStatus: row.verificationStatus,
        gi: gi
          ? {
              verificationStatus: "verified",
              isPublished: true,
              sourceUrl: row.giSourceUrl,
              verifiedAt: row.giVerifiedAt,
            }
          : null,
        features,
        giRecord: gi
          ? {
              giNumber: row.giNumber,
              registrationYear: row.registrationYear,
              applicant: row.applicant,
              goodsClass: row.goodsClass,
              status: row.giStatus,
              sourceUrl: row.giSourceUrl,
              sourceTitle: row.sourceTitle,
              verifiedAt: row.giVerifiedAt,
              verifiedBy: row.verifierName,
              verificationStatus: "verified",
              isPublished: true,
              notes: row.notes,
            }
          : null,
      };
    },
    ["public-craft-detail", slug],
    { tags: ["crafts", `craft:${slug}`], revalidate: 3600 },
  )();
}

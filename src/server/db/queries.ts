import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "./client";
import { craft, giRecord } from "./schema";

export type CraftVerificationStatus = "unverified" | "verified";

export type GiRecordListItem = {
  id: string;
  craftId: string;
  craftSlug: string;
  craftName: string;
  craftState: string | null;
  craftDistrict: string | null;
  giNumber: string | null;
  registrationYear: number | null;
  applicant: string | null;
  goodsClass: string | null;
  status: string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  verificationStatus: CraftVerificationStatus;
  isPublished: boolean;
  verifiedAt: Date | null;
};

const giSelection = {
  id: giRecord.id,
  craftId: giRecord.craftId,
  craftSlug: craft.slug,
  craftName: craft.name,
  craftState: craft.state,
  craftDistrict: craft.district,
  giNumber: giRecord.giNumber,
  registrationYear: giRecord.registrationYear,
  applicant: giRecord.applicant,
  goodsClass: giRecord.goodsClass,
  status: giRecord.status,
  sourceUrl: giRecord.sourceUrl,
  sourceTitle: giRecord.sourceTitle,
  verificationStatus: giRecord.verificationStatus,
  isPublished: giRecord.isPublished,
  verifiedAt: giRecord.verifiedAt,
};

export async function listPublishedGiRecords(): Promise<GiRecordListItem[]> {
  return db
    .select(giSelection)
    .from(giRecord)
    .innerJoin(craft, eq(craft.id, giRecord.craftId))
    .where(
      and(
        eq(giRecord.isPublished, true),
        eq(giRecord.verificationStatus, "verified"),
        isNotNull(giRecord.sourceUrl),
        isNotNull(giRecord.verifiedAt),
      ),
    )
    .orderBy(asc(craft.name));
}

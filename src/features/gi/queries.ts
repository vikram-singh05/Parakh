import "server-only";
import { unstable_cache } from "next/cache";
import { listPublishedGiRecords, type GiRecordListItem } from "@/server/db/queries";

export const GI_CACHE_TAG = "gi-records";
export const GI_CACHE_SECONDS = 3600;

export const getPublishedGiRecords = unstable_cache(
  async (): Promise<GiRecordListItem[]> => listPublishedGiRecords(),
  ["published-gi-records"],
  {
    tags: [GI_CACHE_TAG],
    revalidate: GI_CACHE_SECONDS,
  },
);

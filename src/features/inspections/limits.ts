import "server-only";
import { and, count, eq, gte, isNull } from "drizzle-orm";
import { db } from "@/server/db/client";
import { inspection } from "@/server/db/schema";

export const GUEST_DAILY_LIMIT = 1;
export const USER_DAILY_LIMIT = 10;
export const QUOTA_WINDOW_HOURS = 24;

export type QuotaCheck = {
  allowed: boolean;
  used: number;
  limit: number;
  message: string;
};

export async function countRecentInspections(input: {
  userId: string | null;
  ipHash: string;
}): Promise<number> {
  const since = new Date(Date.now() - QUOTA_WINDOW_HOURS * 60 * 60 * 1000);
  const [row] = await db
    .select({ value: count() })
    .from(inspection)
    .where(
      and(
        gte(inspection.createdAt, since),
        input.userId
          ? eq(inspection.userId, input.userId)
          : and(isNull(inspection.userId), eq(inspection.ipHash, input.ipHash)),
      ),
    );

  return Number(row?.value ?? 0);
}

export async function checkInspectionQuota(input: {
  userId: string | null;
  ipHash: string;
}): Promise<QuotaCheck> {
  const limit = input.userId ? USER_DAILY_LIMIT : GUEST_DAILY_LIMIT;
  const used = await countRecentInspections(input);

  if (used >= limit) {
    return {
      allowed: false,
      used,
      limit,
      message: input.userId
        ? `You have reached the daily limit of ${limit} inspections. Try again tomorrow.`
        : "The guest allowance is one inspection per day. Sign in for a larger daily allowance.",
    };
  }

  return { allowed: true, used, limit, message: "" };
}

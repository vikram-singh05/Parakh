import "server-only";
import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { rateLimit } from "@/server/db/schema";
import { env } from "@/env";

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

/**
 * A fixed window is intentionally simple: one row per key, reset at a known
 * time. The upsert is atomic, so the count cannot be lost between concurrent
 * requests. A sliding log would be more precise but needs one row per attempt;
 * this limit protects model spend and credential stuffing, not billing.
 */
export async function consumeRateLimit(input: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  const key = rateLimitKey(input.scope, input.identifier);
  const now = new Date();
  const nextReset = new Date(now.getTime() + input.windowSeconds * 1000);
  const nowIso = now.toISOString();
  const nextResetIso = nextReset.toISOString();

  const [row] = await db
    .insert(rateLimit)
    .values({ key, count: 1, resetAt: nextReset })
    .onConflictDoUpdate({
      target: rateLimit.key,
      set: {
        count: sql<number>`case when ${rateLimit.resetAt} <= ${nowIso}::timestamptz then 1 else ${rateLimit.count} + 1 end`,
        resetAt: sql<Date>`case when ${rateLimit.resetAt} <= ${nowIso}::timestamptz then ${nextResetIso}::timestamptz else ${rateLimit.resetAt} end`,
      },
    })
    .returning({ count: rateLimit.count, resetAt: rateLimit.resetAt });

  const count = row?.count ?? input.limit + 1;
  const resetAt = row?.resetAt ?? nextReset;
  const retryAfterSeconds = Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000));

  return {
    allowed: count <= input.limit,
    limit: input.limit,
    remaining: Math.max(0, input.limit - count),
    retryAfterSeconds,
  };
}

export function rateLimitKey(scope: string, identifier: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET)
    .update(`${scope}:${identifier}`)
    .digest("hex");
}

import "server-only";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { user } from "@/server/db/schema";

/**
 * A single configured address can bootstrap the first administrator. The
 * promotion is server-side: the sign-up form never sends a role.
 */
export async function promoteConfiguredAdmin(userId: string, email: string): Promise<void> {
  const configured = env.ADMIN_EMAIL?.trim().toLowerCase();

  if (!configured || email.trim().toLowerCase() !== configured) {
    return;
  }

  const [existing] = await db
    .select({ role: user.role })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1);

  if (existing?.role === "admin") {
    return;
  }

  await db.update(user).set({ role: "admin", updatedAt: new Date() }).where(eq(user.id, userId));
}

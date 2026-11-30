"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, craft } from "@/server/db/schema";
import { requireRole } from "@/server/auth/require-role";
import { errorCode, logger } from "@/server/logger";
import { craftVerificationSchema, type CraftActionState } from "./schema";

export async function setCraftVerificationAction(
  _previous: CraftActionState,
  formData: FormData,
): Promise<CraftActionState> {
  const session = await requireRole("curator", "admin");
  const parsed = craftVerificationSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: "That request was not valid.", message: null };
  }

  const [before] = await db
    .select({ id: craft.id, slug: craft.slug, verificationStatus: craft.verificationStatus })
    .from(craft)
    .where(eq(craft.id, parsed.data.craftId))
    .limit(1);

  if (!before) {
    return { error: "That craft no longer exists.", message: null };
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(craft)
        .set({ verificationStatus: parsed.data.status, updatedAt: new Date() })
        .where(eq(craft.id, before.id));

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: `craft.${parsed.data.status}`,
        entityType: "craft",
        entityId: before.id,
        before: { verificationStatus: before.verificationStatus },
        after: { verificationStatus: parsed.data.status },
      });
    });
  } catch (error) {
    const reference = randomUUID();
    logger.error("Craft verification change failed.", {
      reference,
      reason: errorCode(error),
      craft: before.slug,
    });
    return { error: `The change was not saved. Try again. Reference ${reference}.`, message: null };
  }

  revalidateTag(`craft:${before.slug}`, "max");
  revalidatePath("/console");
  revalidatePath(`/console/crafts/${before.id}`);
  revalidatePath(`/crafts/${before.slug}`);
  revalidatePath("/");
  // The GI directory joins craft rows, so its tagged read must follow this change.
  revalidateTag("gi-records", "max");

  return { error: null, message: `Craft marked ${parsed.data.status}.` };
}

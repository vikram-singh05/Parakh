"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, craft, feature, giRecord } from "@/server/db/schema";
import { requireRole } from "@/server/auth/require-role";
import { errorCode, logger } from "@/server/logger";
import {
  actionError,
  actionMessage,
  invalidFormState,
  type FormState,
} from "@/features/console/form-state";
import {
  craftCreateSchema,
  craftUpdateSchema,
  featureUpsertSchema,
  giUpdateSchema,
} from "./console-schema";

export async function createCraftAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = craftCreateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  let createdId: string;

  try {
    createdId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(craft)
        .values({
          slug: parsed.data.slug,
          name: parsed.data.name,
          category: parsed.data.category,
          summary: parsed.data.summary,
          description: parsed.data.description,
          state: parsed.data.state,
          district: parsed.data.district,
        })
        .returning({ id: craft.id });

      if (!created) {
        throw new Error("The craft insert returned no row.");
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "craft.create",
        entityType: "craft",
        entityId: created.id,
        after: { slug: parsed.data.slug, name: parsed.data.name },
      });

      return created.id;
    });
  } catch (error) {
    logger.error("Craft create failed.", {
      reason: errorCode(error),
    });
    return actionError("The craft was not saved. The slug may already be in use.");
  }

  revalidateTag("crafts", "max");
  revalidatePath("/console/crafts");
  revalidatePath("/crafts");
  revalidatePath("/");
  redirect(`/console/crafts/${createdId}`);
}

export async function updateCraftAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = craftUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  const [before] = await db
    .select({
      id: craft.id,
      slug: craft.slug,
      name: craft.name,
      category: craft.category,
      summary: craft.summary,
    })
    .from(craft)
    .where(eq(craft.id, parsed.data.id))
    .limit(1);

  if (!before) {
    return actionError("That craft no longer exists.");
  }

  try {
    await db.transaction(async (tx) => {
      await tx
        .update(craft)
        .set({
          name: parsed.data.name,
          category: parsed.data.category,
          summary: parsed.data.summary,
          description: parsed.data.description,
          state: parsed.data.state,
          district: parsed.data.district,
          updatedAt: new Date(),
        })
        .where(eq(craft.id, parsed.data.id));

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "craft.update",
        entityType: "craft",
        entityId: parsed.data.id,
        before: { name: before.name, category: before.category, summary: before.summary },
        after: { name: parsed.data.name, category: parsed.data.category },
      });
    });
  } catch (error) {
    logger.error("Craft update failed.", {
      reason: errorCode(error),
      craft: before.slug,
    });
    return actionError("The craft was not saved. Try again.");
  }

  revalidateTag("crafts", "max");
  revalidateTag(`craft:${before.slug}`, "max");
  // The GI directory shows the craft name, state and district, so this write
  // also invalidates its tagged read.
  revalidateTag("gi-records", "max");
  revalidatePath("/console/crafts");
  revalidatePath(`/console/crafts/${parsed.data.id}`);
  revalidatePath("/crafts");
  revalidatePath("/gi");
  revalidatePath("/");
  revalidatePath(`/crafts/${before.slug}`);

  return actionMessage("Craft details saved.");
}

export async function upsertFeatureAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = featureUpsertSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  const [parentCraft] = await db
    .select({ id: craft.id, slug: craft.slug, name: craft.name })
    .from(craft)
    .where(eq(craft.id, parsed.data.craftId))
    .limit(1);

  if (!parentCraft) {
    return actionError("That craft no longer exists.");
  }

  const [existing] = parsed.data.featureId
    ? await db
        .select({ id: feature.id, name: feature.name, isActive: feature.isActive })
        .from(feature)
        .where(and(eq(feature.id, parsed.data.featureId), eq(feature.craftId, parentCraft.id)))
        .limit(1)
    : [];

  if (parsed.data.featureId && !existing) {
    return actionError("That feature no longer exists. Reload the craft and try again.");
  }

  try {
    await db.transaction(async (tx) => {
      let savedFeatureId: string;

      if (existing) {
        const updated = await tx
          .update(feature)
          .set({
            slug: parsed.data.slug,
            name: parsed.data.name,
            description: parsed.data.description,
            photoGuidance: parsed.data.photoGuidance,
            weight: parsed.data.weight.toFixed(2),
            displayOrder: parsed.data.displayOrder,
            isActive: parsed.data.isActive,
            updatedAt: new Date(),
          })
          .where(eq(feature.id, existing.id))
          .returning({ id: feature.id });

        if (!updated[0]) {
          throw new Error("The feature update returned no row.");
        }

        savedFeatureId = updated[0].id;
      } else {
        const [created] = await tx
          .insert(feature)
          .values({
            craftId: parentCraft.id,
            slug: parsed.data.slug,
            name: parsed.data.name,
            description: parsed.data.description,
            photoGuidance: parsed.data.photoGuidance,
            weight: parsed.data.weight.toFixed(2),
            displayOrder: parsed.data.displayOrder,
            isActive: parsed.data.isActive,
          })
          .returning({ id: feature.id });

        if (!created) {
          throw new Error("The feature insert returned no row.");
        }

        savedFeatureId = created.id;
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: existing ? "feature.update" : "feature.create",
        entityType: "feature",
        entityId: savedFeatureId,
        before: existing ? { name: existing.name, isActive: existing.isActive } : null,
        after: {
          craftId: parentCraft.id,
          slug: parsed.data.slug,
          name: parsed.data.name,
          isActive: parsed.data.isActive,
        },
      });
    });
  } catch (error) {
    logger.error("Feature save failed.", {
      reason: errorCode(error),
      craft: parentCraft.slug,
    });
    return actionError("The feature was not saved. Check for a duplicate slug.");
  }

  revalidateTag(`craft:${parentCraft.slug}`, "max");
  revalidatePath("/console/crafts");
  revalidatePath(`/console/crafts/${parentCraft.id}`);
  revalidatePath(`/crafts/${parentCraft.slug}`);

  return actionMessage(existing ? "Feature saved." : "Feature added.");
}

export async function updateGiRecordAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = giUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  const [parentCraft] = await db
    .select({ id: craft.id, slug: craft.slug, name: craft.name })
    .from(craft)
    .where(eq(craft.id, parsed.data.craftId))
    .limit(1);

  if (!parentCraft) {
    return actionError("That craft no longer exists.");
  }

  const [existing] = await db
    .select({
      id: giRecord.id,
      sourceUrl: giRecord.sourceUrl,
      verificationStatus: giRecord.verificationStatus,
      verifiedAt: giRecord.verifiedAt,
      verifiedBy: giRecord.verifiedBy,
      isPublished: giRecord.isPublished,
    })
    .from(giRecord)
    .where(eq(giRecord.craftId, parentCraft.id))
    .limit(1);

  const isVerified = parsed.data.verificationStatus === "verified";
  const sourceChanged = existing?.sourceUrl !== parsed.data.sourceUrl;
  const verifiedAt = isVerified
    ? sourceChanged
      ? new Date()
      : (existing?.verifiedAt ?? new Date())
    : null;
  const verifiedBy = isVerified
    ? sourceChanged
      ? session.user.id
      : (existing?.verifiedBy ?? session.user.id)
    : null;
  const values = {
    giNumber: parsed.data.giNumber,
    registrationYear: parsed.data.registrationYear,
    applicant: parsed.data.applicant,
    goodsClass: parsed.data.goodsClass,
    status: parsed.data.status,
    sourceUrl: parsed.data.sourceUrl,
    sourceTitle: parsed.data.sourceTitle,
    notes: parsed.data.notes,
    verificationStatus: parsed.data.verificationStatus,
    isPublished: parsed.data.isPublished,
    verifiedAt,
    verifiedBy,
    updatedAt: new Date(),
  };

  try {
    await db.transaction(async (tx) => {
      if (existing) {
        await tx.update(giRecord).set(values).where(eq(giRecord.id, existing.id));
      } else {
        await tx.insert(giRecord).values({ craftId: parentCraft.id, ...values });
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "gi.update",
        entityType: "gi_record",
        entityId: existing?.id ?? parentCraft.id,
        before: existing
          ? {
              sourceUrl: existing.sourceUrl,
              verificationStatus: existing.verificationStatus,
              isPublished: existing.isPublished,
            }
          : null,
        after: {
          craftId: parentCraft.id,
          sourceUrl: parsed.data.sourceUrl,
          verificationStatus: parsed.data.verificationStatus,
          isPublished: parsed.data.isPublished,
        },
      });
    });
  } catch (error) {
    logger.error("GI record save failed.", {
      reason: errorCode(error),
      craft: parentCraft.slug,
    });
    return actionError(
      "The GI record was not saved. A verified record needs a source URL and a checked date.",
    );
  }

  revalidateTag("gi-records", "max");
  revalidateTag("crafts", "max");
  revalidateTag(`craft:${parentCraft.slug}`, "max");
  revalidatePath("/gi");
  revalidatePath("/crafts");
  revalidatePath("/");
  revalidatePath("/console/gi");
  revalidatePath(`/console/crafts/${parentCraft.id}`);
  revalidatePath(`/crafts/${parentCraft.slug}`);

  return actionMessage("GI record saved.");
}

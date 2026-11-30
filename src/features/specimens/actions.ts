"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, craft, referenceImage, specimen } from "@/server/db/schema";
import { requireRole } from "@/server/auth/require-role";
import { isRole } from "@/server/auth/roles";
import { errorCode, logger } from "@/server/logger";
import {
  actionError,
  actionMessage,
  invalidFormState,
  type FormState,
} from "@/features/console/form-state";
import { specimenCreateSchema, specimenTransitionSchema, specimenUpdateSchema } from "./schema";
import { transitionSpecimen } from "./state-machine";

export async function createSpecimenAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = specimenCreateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  const [selectedCraft] = await db
    .select({ id: craft.id, slug: craft.slug })
    .from(craft)
    .where(eq(craft.id, parsed.data.craftId))
    .limit(1);

  if (!selectedCraft) {
    return actionError("Choose a craft that exists in the register.");
  }

  let createdId: string;

  try {
    createdId = await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(specimen)
        .values({
          craftId: parsed.data.craftId,
          title: parsed.data.title,
          description: parsed.data.description,
          maker: parsed.data.maker,
          workshop: parsed.data.workshop,
          place: parsed.data.place,
          period: parsed.data.period,
          materials: parsed.data.materials,
          technique: parsed.data.technique,
          dimensions: parsed.data.dimensions,
          provenanceNote: parsed.data.provenanceNote,
          sourceType: parsed.data.sourceType,
          sourceUrl: parsed.data.sourceUrl,
          licence: parsed.data.licence,
          licenceUrl: parsed.data.licenceUrl,
          creditLine: parsed.data.creditLine,
          createdBy: session.user.id,
        })
        .returning({ id: specimen.id });

      if (!created) {
        throw new Error("The specimen insert returned no row.");
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "specimen.create",
        entityType: "specimen",
        entityId: created.id,
        after: { title: parsed.data.title, craftId: parsed.data.craftId, status: "draft" },
      });

      return created.id;
    });
  } catch (error) {
    logger.error("Specimen create failed.", {
      reason: errorCode(error),
    });
    return actionError("The specimen was not saved. Try again.");
  }

  revalidatePath("/console");
  revalidatePath("/console/specimens");
  redirect(`/console/specimens/${createdId}`);
}

export async function updateSpecimenAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = specimenUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalidFormState(parsed.error);
  }

  const [before] = await db
    .select({
      id: specimen.id,
      status: specimen.status,
      craftId: specimen.craftId,
      title: specimen.title,
    })
    .from(specimen)
    .where(eq(specimen.id, parsed.data.id))
    .limit(1);

  if (!before) {
    return actionError("That specimen no longer exists.");
  }

  if (before.status !== "draft") {
    return actionError("Only a draft specimen can be edited. Its verified record is fixed.");
  }

  if (parsed.data.craftId !== before.craftId) {
    return actionError("The craft cannot be changed after creation.");
  }

  let changed = false;

  try {
    changed = await db.transaction(async (tx) => {
      const rows = await tx
        .update(specimen)
        .set({
          title: parsed.data.title,
          description: parsed.data.description,
          maker: parsed.data.maker,
          workshop: parsed.data.workshop,
          place: parsed.data.place,
          period: parsed.data.period,
          materials: parsed.data.materials,
          technique: parsed.data.technique,
          dimensions: parsed.data.dimensions,
          provenanceNote: parsed.data.provenanceNote,
          sourceType: parsed.data.sourceType,
          sourceUrl: parsed.data.sourceUrl,
          licence: parsed.data.licence,
          licenceUrl: parsed.data.licenceUrl,
          creditLine: parsed.data.creditLine,
          updatedAt: new Date(),
        })
        .where(and(eq(specimen.id, parsed.data.id), eq(specimen.status, "draft")))
        .returning({ id: specimen.id });

      if (rows.length === 0) {
        return false;
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "specimen.update",
        entityType: "specimen",
        entityId: parsed.data.id,
        before: { title: before.title, craftId: before.craftId },
        after: {
          title: parsed.data.title,
          craftId: before.craftId,
          sourceType: parsed.data.sourceType,
        },
      });

      return true;
    });
  } catch (error) {
    logger.error("Specimen update failed.", {
      reason: errorCode(error),
      specimen: parsed.data.id,
    });
    return actionError("The specimen was not saved. Try again.");
  }

  if (!changed) {
    return actionError("The specimen is no longer a draft. Reload and check its status.");
  }

  revalidatePath("/console/specimens");
  revalidatePath(`/console/specimens/${parsed.data.id}`);

  return actionMessage("Specimen details saved.");
}

export async function transitionSpecimenAction(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const session = await requireRole("curator", "admin");
  const parsed = specimenTransitionSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return actionError("That status change was not valid.");
  }

  const [row] = await db
    .select({
      id: specimen.id,
      status: specimen.status,
      createdBy: specimen.createdBy,
      title: specimen.title,
      craftSlug: craft.slug,
    })
    .from(specimen)
    .innerJoin(craft, eq(craft.id, specimen.craftId))
    .where(eq(specimen.id, parsed.data.specimenId))
    .limit(1);

  if (!row) {
    return actionError("That specimen no longer exists.");
  }

  if (parsed.data.transition === "verify") {
    const [imageCount] = await db
      .select({ value: count() })
      .from(referenceImage)
      .where(eq(referenceImage.specimenId, row.id));

    if ((imageCount?.value ?? 0) === 0) {
      return actionError("Add at least one reference image before verification.");
    }
  }

  if (!isRole(session.user.role)) {
    return actionError("Your account has no curator role.");
  }

  const transition = transitionSpecimen(
    { status: row.status, createdBy: row.createdBy },
    parsed.data.transition,
    { id: session.user.id, role: session.user.role },
  );

  if (!transition.ok) {
    return actionError(transition.message);
  }

  let changed = false;

  try {
    changed = await db.transaction(async (tx) => {
      const rows = await tx
        .update(specimen)
        .set(
          transition.status === "verified"
            ? {
                status: "verified",
                verifiedBy: transition.verifiedBy,
                verifiedAt: transition.verifiedAt,
                updatedAt: new Date(),
              }
            : { status: "retired", updatedAt: new Date() },
        )
        .where(and(eq(specimen.id, row.id), eq(specimen.status, row.status)))
        .returning({ id: specimen.id });

      if (rows.length === 0) {
        return false;
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: `specimen.${parsed.data.transition}`,
        entityType: "specimen",
        entityId: row.id,
        before: { status: row.status },
        after:
          transition.status === "verified"
            ? {
                status: transition.status,
                verifiedBy: transition.verifiedBy,
                verifiedAt: transition.verifiedAt?.toISOString() ?? null,
              }
            : { status: transition.status },
      });

      return true;
    });
  } catch (error) {
    logger.error("Specimen transition failed.", {
      reason: errorCode(error),
      specimen: row.id,
      transition: parsed.data.transition,
    });
    return actionError("The status change was not saved. Try again.");
  }

  if (!changed) {
    return actionError("The specimen changed while this was open. Reload and try again.");
  }

  // Only this craft's public specimen entry and the console pages change. The
  // tag is deliberately narrow; revalidating the whole site would hide stale
  // data but also throw away unrelated cached pages.
  revalidateTag(`craft-specimens:${row.craftSlug}`, "max");
  revalidateTag(`specimen:${row.id}`, "max");
  revalidatePath(`/crafts/${row.craftSlug}`);
  revalidatePath(`/crafts/${row.craftSlug}/specimens/${row.id}`);
  revalidatePath("/console");
  revalidatePath("/console/specimens");
  revalidatePath(`/console/specimens/${row.id}`);

  return actionMessage(
    transition.status === "verified"
      ? `${row.title} is verified and will appear on the public craft page.`
      : `${row.title} is retired and no longer public.`,
  );
}

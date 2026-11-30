"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, inspection, inspectionReview } from "@/server/db/schema";
import { logger, errorCode } from "@/server/logger";
import { requireRole } from "@/server/auth/require-role";
import { requireInspectionOwner } from "./access";
import { getInspectionImagePaths } from "./queries";
import {
  deleteInspectionSchema,
  requestReviewSchema,
  reviewNoteSchema,
  shareInspectionSchema,
} from "./schema";
import { deleteInspectionImages } from "@/server/storage/inspection-images";

export async function setInspectionSharing(formData: FormData): Promise<void> {
  const parsed = shareInspectionSchema.safeParse({
    inspectionId: formData.get("inspectionId"),
    enabled: formData.get("enabled"),
  });

  if (!parsed.success) {
    return;
  }

  const owner = await requireInspectionOwner(parsed.data.inspectionId);
  if (!owner) {
    return;
  }

  const currentToken = owner.row.shareToken;
  const token =
    parsed.data.enabled === "true"
      ? (currentToken ?? randomBytes(24).toString("base64url"))
      : currentToken;

  await db
    .update(inspection)
    .set({
      shareEnabled: parsed.data.enabled === "true",
      shareToken: token,
    })
    .where(eq(inspection.id, parsed.data.inspectionId));

  revalidatePath(`/inspections/${parsed.data.inspectionId}`);
}

export async function deleteInspection(formData: FormData): Promise<void> {
  const parsed = deleteInspectionSchema.safeParse({
    inspectionId: formData.get("inspectionId"),
  });

  if (!parsed.success) {
    return;
  }

  const owner = await requireInspectionOwner(parsed.data.inspectionId);
  if (!owner) {
    return;
  }

  const paths = await getInspectionImagePaths(parsed.data.inspectionId);

  try {
    await db.delete(inspection).where(eq(inspection.id, parsed.data.inspectionId));
  } catch (error) {
    logger.error("Inspection delete failed.", {
      reason: errorCode(error),
      inspection: parsed.data.inspectionId,
    });
    return;
  }

  await deleteInspectionImages(paths).catch((error: unknown) => {
    logger.error("Inspection image cleanup failed.", {
      reason: errorCode(error),
      inspection: parsed.data.inspectionId,
    });
  });

  revalidatePath("/inspections");
  redirect("/inspections");
}

export async function requestReview(formData: FormData): Promise<void> {
  const parsed = requestReviewSchema.safeParse({
    inspectionId: formData.get("inspectionId"),
  });

  if (!parsed.success) {
    return;
  }

  const owner = await requireInspectionOwner(parsed.data.inspectionId);
  if (!owner?.viewer.session) {
    return;
  }

  const requesterId = owner.viewer.session.user.id;

  const [report] = await db
    .select({ status: inspection.status })
    .from(inspection)
    .where(eq(inspection.id, parsed.data.inspectionId))
    .limit(1);

  if (!report || report.status !== "complete") {
    return;
  }

  try {
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(inspectionReview)
        .values({
          inspectionId: parsed.data.inspectionId,
          requestedBy: requesterId,
        })
        .onConflictDoNothing()
        .returning({ id: inspectionReview.id });

      if (!created) {
        return;
      }

      await tx.insert(auditLog).values({
        actorId: requesterId,
        action: "review.request",
        entityType: "inspection_review",
        entityId: created.id,
        after: { inspectionId: parsed.data.inspectionId, status: "pending" },
      });
    });
  } catch (error) {
    logger.error("Review request failed.", {
      reason: errorCode(error),
      inspection: parsed.data.inspectionId,
    });
    return;
  }

  revalidatePath(`/inspections/${parsed.data.inspectionId}`);
  revalidatePath("/console/reviews");
}

export async function respondToReview(formData: FormData): Promise<void> {
  const session = await requireRole("curator", "admin");
  const parsed = reviewNoteSchema.safeParse({
    inspectionId: formData.get("inspectionId"),
    note: formData.get("note"),
  });

  if (!parsed.success) {
    redirect("/console/reviews?status=invalid");
  }

  let answered = false;

  try {
    answered = await db.transaction(async (tx) => {
      const [review] = await tx
        .select({ id: inspectionReview.id, status: inspectionReview.status })
        .from(inspectionReview)
        .where(eq(inspectionReview.inspectionId, parsed.data.inspectionId))
        .limit(1);

      if (!review || review.status !== "pending") {
        return false;
      }

      const updated = await tx
        .update(inspectionReview)
        .set({
          status: "answered",
          note: parsed.data.note,
          respondedBy: session.user.id,
          respondedAt: new Date(),
        })
        .where(eq(inspectionReview.id, review.id))
        .returning({ id: inspectionReview.id });

      if (updated.length === 0) {
        return false;
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "review.answer",
        entityType: "inspection_review",
        entityId: review.id,
        before: { status: "pending" },
        after: {
          status: "answered",
          inspectionId: parsed.data.inspectionId,
          noteLength: parsed.data.note.length,
        },
      });

      return true;
    });
  } catch (error) {
    logger.error("Review answer failed.", {
      reason: errorCode(error),
      inspection: parsed.data.inspectionId,
    });
    redirect("/console/reviews?status=error");
  }

  if (!answered) {
    redirect("/console/reviews?status=closed");
  }

  revalidatePath(`/inspections/${parsed.data.inspectionId}`);
  revalidatePath("/console/reviews");
  redirect("/console/reviews?status=saved");
}

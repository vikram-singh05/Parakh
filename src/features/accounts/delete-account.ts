import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { inspection, inspectionImage, user } from "@/server/db/schema";
import { deleteInspectionImages } from "@/server/storage/inspection-images";

export async function deleteUserData(userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const images = await tx
      .select({ storagePath: inspectionImage.storagePath })
      .from(inspectionImage)
      .innerJoin(inspection, eq(inspection.id, inspectionImage.inspectionId))
      .where(eq(inspection.userId, userId));

    if (images.length > 0) {
      await deleteInspectionImages(images.map((image) => image.storagePath));
    }

    await tx.delete(inspection).where(eq(inspection.userId, userId));
    await tx.delete(user).where(eq(user.id, userId));
  });
}

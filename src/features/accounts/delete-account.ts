import "server-only";
import { del } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { inspection, inspectionImage, user } from "@/server/db/schema";

/**
 * Remove the account's inspection images and rows, then the user row. The
 * image store is external, so its deletion is attempted inside the database
 * transaction but cannot be rolled back with it. If the transaction fails, the
 * action reports failure rather than claiming the data is gone.
 */
export async function deleteUserData(userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const images = await tx
      .select({ storagePath: inspectionImage.storagePath })
      .from(inspectionImage)
      .innerJoin(inspection, eq(inspection.id, inspectionImage.inspectionId))
      .where(eq(inspection.userId, userId));

    if (images.length > 0) {
      await del(
        images.map((image) => image.storagePath),
        { token: env.BLOB_READ_WRITE_TOKEN },
      );
    }

    await tx.delete(inspection).where(eq(inspection.userId, userId));
    await tx.delete(user).where(eq(user.id, userId));
  });
}

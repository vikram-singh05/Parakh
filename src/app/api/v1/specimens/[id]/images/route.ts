import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { auditLog, referenceImage, specimen } from "@/server/db/schema";
import { getSession } from "@/server/auth/session";
import { sessionHasRole } from "@/server/auth/role-check";
import { errorCode, logger } from "@/server/logger";
import {
  BodyTooLargeError,
  allowedOrigin,
  jsonError,
  readFormDataWithLimit,
  unexpectedApiError,
} from "@/server/http";
import { embedImage } from "@/server/ai/embeddings";
import { normaliseReferenceImage } from "@/server/ai/reference-image";
import {
  deleteReferenceImage,
  REFERENCE_IMAGE_MAX_BYTES,
  storeReferenceImage,
} from "@/server/storage/reference-images";
import { imageUploadSchema } from "@/features/specimens/schema";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const maxDuration = 60;

// Keep the multipart envelope below Vercel's approximately 4.5 MB request limit.
const MAX_REQUEST_BYTES = REFERENCE_IMAGE_MAX_BYTES + 200_000;

type RouteContext = { params: Promise<{ id: string }> };

function safeImageMessage(cause: unknown): string {
  if (cause instanceof Error) {
    const known = [
      "Only JPEG, PNG and WebP images are accepted.",
      "The shortest edge must be at least",
      "The image dimensions are too large.",
      "The image could not be read after normalisation.",
    ];

    if (known.some((message) => cause.message.startsWith(message))) {
      return cause.message;
    }
  }

  return "The image could not be stored or embedded. Try again.";
}

export async function POST(request: Request, { params }: RouteContext) {
  if (!allowedOrigin(request)) {
    return jsonError(403, "CROSS_ORIGIN", "Uploads must come from this application.");
  }

  const { id } = await params;
  if (!z.uuid().safeParse(id).success) {
    return jsonError(404, "NOT_FOUND", "That specimen does not exist.");
  }

  let session: NonNullable<Awaited<ReturnType<typeof getSession>>>;
  let row: { id: string; status: string; title: string } | undefined;
  try {
    const currentSession = await getSession();

    if (!currentSession) {
      return jsonError(401, "UNAUTHORIZED", "Sign in before uploading a reference image.");
    }

    if (!sessionHasRole(currentSession, "curator", "admin")) {
      return jsonError(
        403,
        "FORBIDDEN",
        "Only a curator or administrator can upload reference images.",
      );
    }

    session = currentSession;

    const contentLength = Number(request.headers.get("content-length") ?? "0");
    if (contentLength > MAX_REQUEST_BYTES) {
      return jsonError(
        413,
        "PAYLOAD_TOO_LARGE",
        "That image is too large. Use an image under 4 MB.",
      );
    }

    [row] = await db
      .select({ id: specimen.id, status: specimen.status, title: specimen.title })
      .from(specimen)
      .where(eq(specimen.id, id))
      .limit(1);

    if (!row) {
      return jsonError(404, "NOT_FOUND", "That specimen does not exist.");
    }

    if (row.status !== "draft") {
      return jsonError(409, "SPECIMEN_LOCKED", "Only a draft specimen accepts new images.");
    }
  } catch (error) {
    return unexpectedApiError(
      error,
      { route: "reference.upload", specimen: id },
      "The reference image could not be stored.",
    );
  }

  let formData: FormData;
  try {
    formData = await readFormDataWithLimit(request, MAX_REQUEST_BYTES);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return jsonError(
        413,
        "PAYLOAD_TOO_LARGE",
        "That image is too large. Use an image under 4 MB.",
      );
    }

    return jsonError(400, "INVALID_UPLOAD", "The image upload could not be read.");
  }

  const parsed = imageUploadSchema.safeParse({
    angle: String(formData.get("angle") ?? ""),
    altText: String(formData.get("altText") ?? ""),
  });

  if (!parsed.success) {
    return jsonError(422, "INVALID_IMAGE_METADATA", "Choose an angle and describe the image.");
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return jsonError(422, "MISSING_IMAGE", "Choose a JPEG, PNG or WebP image.");
  }

  if (file.size === 0) {
    return jsonError(422, "EMPTY_IMAGE", "That file is empty.");
  }

  if (file.size > REFERENCE_IMAGE_MAX_BYTES) {
    return jsonError(413, "PAYLOAD_TOO_LARGE", "That image is too large. Use an image under 4 MB.");
  }

  let storedPath: string | null = null;

  try {
    const original = Buffer.from(await file.arrayBuffer());
    const normalised = await normaliseReferenceImage(original);
    const embedding = await embedImage(normalised.bytes);
    const stored = await storeReferenceImage(row.id, normalised.bytes);
    storedPath = stored.pathname;

    const image = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(referenceImage)
        .values({
          specimenId: row.id,
          storagePath: stored.pathname,
          mimeType: "image/webp",
          width: normalised.width,
          height: normalised.height,
          byteSize: normalised.bytes.byteLength,
          angle: parsed.data.angle,
          altText: parsed.data.altText,
          checksum: normalised.checksum,
          embedding: embedding.values,
          embeddingModel: embedding.model,
        })
        .returning({ id: referenceImage.id, angle: referenceImage.angle });

      if (!inserted) {
        throw new Error("The reference image insert returned no row.");
      }

      await tx.insert(auditLog).values({
        actorId: session.user.id,
        action: "reference_image.create",
        entityType: "reference_image",
        entityId: inserted.id,
        after: {
          specimenId: row.id,
          angle: inserted.angle,
          width: normalised.width,
          height: normalised.height,
          checksum: normalised.checksum,
          sourceType: normalised.sourceType,
          embeddingModel: embedding.model,
        },
      });

      return inserted;
    });

    revalidatePath(`/console/specimens/${row.id}`);

    return NextResponse.json(
      {
        image: {
          id: image.id,
          angle: image.angle,
          width: normalised.width,
          height: normalised.height,
          byteSize: normalised.bytes.byteLength,
        },
      },
      { status: 201 },
    );
  } catch (cause) {
    if (storedPath) {
      try {
        await deleteReferenceImage(storedPath);
      } catch (cleanupError) {
        logger.error("Could not remove an orphaned reference image.", {
          reason: errorCode(cleanupError),
        });
      }
    }

    logger.error("Reference image upload failed.", {
      reason: errorCode(cause),
      specimen: row.id,
    });

    const rejection = safeImageMessage(cause);
    if (rejection !== "The image could not be stored or embedded. Try again.") {
      return jsonError(422, "IMAGE_REJECTED", rejection);
    }

    return unexpectedApiError(
      cause,
      { route: "reference.upload", specimen: row.id },
      "The reference image could not be stored.",
    );
  }
}

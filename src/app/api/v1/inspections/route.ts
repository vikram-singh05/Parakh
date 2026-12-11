import { NextResponse } from "next/server";
import { getActor, setGuestCookie } from "@/features/inspections/access";
import { checkInspectionQuota } from "@/features/inspections/limits";
import { createInspection, type UploadedInspectionImage } from "@/features/inspections/pipeline";
import { INSPECTION_ANGLES, type InspectionAngle } from "@/features/inspections/angles";
import {
  BodyTooLargeError,
  allowedOrigin,
  jsonError,
  readFormDataWithLimit,
  unexpectedApiError,
} from "@/server/http";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_REQUEST_BYTES = 4_400_000;
const MAX_FILE_BYTES = 1_200_000;

export async function POST(request: Request) {
  if (!allowedOrigin(request)) {
    return jsonError(403, "CROSS_ORIGIN", "Inspections must start from this application.");
  }

  const length = Number(request.headers.get("content-length") ?? "0");
  if (length > MAX_REQUEST_BYTES) {
    return jsonError(
      413,
      "REQUEST_TOO_LARGE",
      "The five photographs are too large together. Retake them at a smaller size.",
    );
  }

  try {
    const actor = await getActor(request);
    const quota = await checkInspectionQuota({
      userId: actor.session?.user.id ?? null,
      ipHash: actor.ipHash,
    });

    if (!quota.allowed) {
      return NextResponse.json(
        { error: { code: "QUOTA_REACHED", message: quota.message } },
        { status: 429, headers: { "Retry-After": "86400" } },
      );
    }

    let formData: FormData;
    try {
      formData = await readFormDataWithLimit(request, MAX_REQUEST_BYTES);
    } catch (error) {
      if (error instanceof BodyTooLargeError) {
        return jsonError(
          413,
          "REQUEST_TOO_LARGE",
          "The five photographs are too large together. Retake them at a smaller size.",
        );
      }

      return jsonError(
        400,
        "INVALID_UPLOAD",
        "The photographs could not be read. Try the upload again.",
      );
    }

    const uploads: UploadedInspectionImage[] = [];
    const fieldErrors: Array<{ angle: InspectionAngle; code: string; message: string }> = [];

    for (const angle of INSPECTION_ANGLES) {
      const values = formData.getAll(angle).filter((value): value is File => value instanceof File);

      if (values.length > 1) {
        fieldErrors.push({
          angle,
          code: "duplicate",
          message: "Only one photograph can be added for this angle.",
        });
        continue;
      }

      const file = values[0];
      if (!file) {
        continue;
      }

      if (file.size > MAX_FILE_BYTES) {
        fieldErrors.push({
          angle,
          code: "too_large",
          message: "That photograph is larger than 1.2 MB after compression. Try a smaller file.",
        });
        continue;
      }

      try {
        const bytes = Buffer.from(await file.arrayBuffer());
        uploads.push({ angle, bytes, byteSize: file.size });
      } catch {
        fieldErrors.push({
          angle,
          code: "unreadable",
          message: "That photograph could not be read. Take it again with the camera.",
        });
      }
    }

    if (fieldErrors.length > 0) {
      return NextResponse.json(
        {
          error: {
            code: "IMAGE_REJECTED",
            message: "One or more photographs need to be taken again.",
            images: fieldErrors,
          },
        },
        { status: 422 },
      );
    }

    const result = await createInspection({ actor, uploads });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: {
            code: result.code,
            message: result.message,
            images: result.images,
            reference: result.reference,
          },
        },
        { status: result.code === "MISSING_ANGLES" ? 422 : 502 },
      );
    }

    const response = NextResponse.json(
      { inspectionId: result.inspectionId, status: "queued" },
      { status: 201 },
    );

    if (result.guestToken) {
      setGuestCookie(response, result.guestToken);
    }

    return response;
  } catch (error) {
    return unexpectedApiError(
      error,
      { route: "inspection.create" },
      "The inspection could not start.",
    );
  }
}

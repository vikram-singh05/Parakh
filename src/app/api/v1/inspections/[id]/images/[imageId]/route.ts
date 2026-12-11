import { NextResponse } from "next/server";
import { z } from "zod";
import {
  canViewInspection,
  getInspectionAccessRow,
  getViewer,
} from "@/features/inspections/access";
import { SHARE_PARAM } from "@/features/inspections/constants";
import { getInspectionImageForRead } from "@/features/inspections/queries";
import { readInspectionImage } from "@/server/storage/inspection-images";
import { unexpectedApiError } from "@/server/http";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; imageId: string }> },
) {
  const { id, imageId } = await context.params;
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(imageId).success) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  let stored;
  let mimeType = "image/webp";
  try {
    const [access, viewer, image] = await Promise.all([
      getInspectionAccessRow(id),
      getViewer(),
      getInspectionImageForRead(imageId),
    ]);

    if (!access || !image || image.inspectionId !== id) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    const shareToken = new URL(request.url).searchParams.get(SHARE_PARAM);
    if (!canViewInspection(access, viewer, shareToken)) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    mimeType = image.mimeType;
    stored = await readInspectionImage(image.storagePath);
  } catch (error) {
    return unexpectedApiError(
      error,
      { route: "inspection.image", inspection: id },
      "The photograph could not be read.",
    );
  }

  if (!stored) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return new Response(stored.stream, {
    headers: {
      "Content-Type": stored.contentType || mimeType,
      "Content-Length": String(stored.size),
      "Cache-Control": "private, max-age=300",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

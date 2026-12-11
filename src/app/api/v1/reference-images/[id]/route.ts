import { NextResponse } from "next/server";
import { z } from "zod";
import { getReferenceImageForRead } from "@/features/inspections/queries";
import { readReferenceImage } from "@/server/storage/reference-images";
import { unexpectedApiError } from "@/server/http";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!z.uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  let image;
  let stored;
  try {
    image = await getReferenceImageForRead(id);
    if (!image) {
      return NextResponse.json({ error: "Not found." }, { status: 404 });
    }

    stored = await readReferenceImage(image.storagePath);
  } catch (error) {
    return unexpectedApiError(
      error,
      { route: "reference.image", referenceImage: id },
      "The reference photograph could not be read.",
    );
  }

  if (!stored) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return new Response(stored.stream, {
    headers: {
      "Content-Type": stored.contentType || image.mimeType,
      "Content-Length": String(stored.size),
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

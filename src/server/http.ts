import "server-only";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/env";
import { errorCode, logger } from "./logger";

export class BodyTooLargeError extends Error {
  constructor() {
    super("The request body is larger than the allowed limit.");
    this.name = "BodyTooLargeError";
  }
}

type ErrorContext = Record<string, string | number | boolean | null | undefined>;

export function jsonError(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): NextResponse {
  return NextResponse.json({ error: { code, message } }, { status, headers });
}

export function unexpectedApiError(
  error: unknown,
  context: ErrorContext,
  message = "The request could not be completed.",
): NextResponse {
  const reference = randomUUID();
  logger.error("Unexpected API failure.", {
    reference,
    reason: errorCode(error),
    ...context,
  });

  return jsonError(500, "UNEXPECTED", `${message} Reference ${reference}.`);
}

export function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");

  if (!origin) {
    const site = request.headers.get("sec-fetch-site");
    return site === null || site === "same-origin" || site === "none";
  }

  return new Set([
    new URL(request.url).origin,
    env.NEXT_PUBLIC_APP_URL.replace(/\/$/, ""),
    env.BETTER_AUTH_URL.replace(/\/$/, ""),
  ]).has(origin);
}

/**
 * Parse multipart form data only after counting the actual streamed bytes.
 * Content-Length is useful as an early reject but is not trusted as the cap.
 */
export async function readFormDataWithLimit(request: Request, maxBytes: number): Promise<FormData> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    throw new BodyTooLargeError();
  }

  if (!request.body) {
    return request.formData();
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      received += value.byteLength;

      if (received > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError();
      }

      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(received);
  let offset = 0;

  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const headers = new Headers(request.headers);
  headers.delete("content-length");

  return new Request(request.url, {
    method: "POST",
    headers,
    body,
  }).formData();
}

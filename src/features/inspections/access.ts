import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db/client";
import { inspection } from "@/server/db/schema";
import { getSession } from "@/server/auth/session";
import { getIpHash } from "@/server/request-ip";
import { isInspectionOwner, type InspectionAccessRow, type Viewer } from "./access-policy";
import { SHARE_PARAM } from "./constants";

export { canViewInspection, isInspectionOwner } from "./access-policy";
export type { InspectionAccessRow, Viewer } from "./access-policy";

export const GUEST_COOKIE_NAME = "parakh_guest";
export const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

export type Actor = Viewer & {
  guestToken: string | null;
  ipHash: string;
};

export function createGuestToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashGuestToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function readGuestToken(request?: Request): string | null {
  if (request) {
    return (
      request.headers
        .get("cookie")
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${GUEST_COOKIE_NAME}=`))
        ?.slice(GUEST_COOKIE_NAME.length + 1) ?? null
    );
  }

  return null;
}

export async function getGuestToken(request?: Request): Promise<string | null> {
  if (request) {
    return readGuestToken(request);
  }

  return (await cookies()).get(GUEST_COOKIE_NAME)?.value ?? null;
}

export async function getViewer(): Promise<Viewer> {
  const [session, token] = await Promise.all([getSession(), getGuestToken()]);

  return {
    session,
    guestTokenHash: token ? hashGuestToken(token) : null,
  };
}

export async function getActor(request?: Request): Promise<Actor> {
  const [viewer, guestToken, ipHash] = await Promise.all([
    getViewer(),
    getGuestToken(request),
    getIpHash(request),
  ]);

  return { ...viewer, guestToken, ipHash };
}

export function setGuestCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: GUEST_COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_COOKIE_MAX_AGE,
  });
}

export async function getInspectionAccessRow(
  inspectionId: string,
): Promise<InspectionAccessRow | null> {
  const [row] = await db
    .select({
      id: inspection.id,
      userId: inspection.userId,
      guestTokenHash: inspection.guestTokenHash,
      shareToken: inspection.shareToken,
      shareEnabled: inspection.shareEnabled,
    })
    .from(inspection)
    .where(eq(inspection.id, inspectionId))
    .limit(1);

  return row ?? null;
}

export async function requireInspectionOwner(
  inspectionId: string,
): Promise<{ row: InspectionAccessRow; viewer: Viewer } | null> {
  const [row, viewer] = await Promise.all([getInspectionAccessRow(inspectionId), getViewer()]);

  if (!row || !isInspectionOwner(row, viewer)) {
    return null;
  }

  return { row, viewer };
}

export function shareUrlFor(inspectionId: string, token: string): string {
  const base = env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  return `${base}/inspections/${inspectionId}?${SHARE_PARAM}=${encodeURIComponent(token)}`;
}

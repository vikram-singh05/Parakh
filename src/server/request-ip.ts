import "server-only";
import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { env } from "@/env";

/**
 * Hash the client address before it is stored or used as a rate-limit key.
 * The forwarded header is only as trustworthy as the deployment proxy; the
 * application never treats the raw address as an identity.
 */
export async function getIpHash(request?: Request): Promise<string> {
  const requestHeaders = request?.headers ?? (await headers());
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || requestHeaders.get("x-real-ip")?.trim() || "unknown";

  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(ip).digest("hex");
}

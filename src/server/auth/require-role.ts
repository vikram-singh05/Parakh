import "server-only";
import { redirect } from "next/navigation";
import { sessionHasRole } from "./role-check";
import type { Role } from "./roles";
import { requireSession, type Session } from "./session";

/**
 * Authorise a protected read or mutation. The role comes from the database
 * session, never from a client field or a token claim.
 */
export async function requireRole(...allowed: Role[]): Promise<Session> {
  const session = await requireSession();

  if (!sessionHasRole(session, ...allowed)) {
    redirect("/");
  }

  return session;
}

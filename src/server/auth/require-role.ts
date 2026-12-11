import "server-only";
import { redirect } from "next/navigation";
import { sessionHasRole } from "./role-check";
import type { Role } from "./roles";
import { requireSession, type Session } from "./session";

export async function requireRole(...allowed: Role[]): Promise<Session> {
  const session = await requireSession();

  if (!sessionHasRole(session, ...allowed)) {
    redirect("/");
  }

  return session;
}

import "server-only";
import type { Session } from "./session";
import { isRole, type Role } from "./roles";

export function sessionHasRole(session: Session | null, ...allowed: Role[]): session is Session {
  return Boolean(session && isRole(session.user.role) && allowed.includes(session.user.role));
}

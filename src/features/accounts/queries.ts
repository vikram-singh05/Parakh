import "server-only";
import { requireSession } from "@/server/auth/session";
import { isRole, type Role } from "@/server/auth/roles";

export type AccountOverview = {
  id: string;
  name: string;
  email: string;
  role: Role | "unknown";
};

export async function getAccountOverview(): Promise<AccountOverview> {
  const session = await requireSession();

  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: isRole(session.user.role) ? session.user.role : "unknown",
  };
}

import type { Session } from "@/server/auth/session";

export type InspectionAccessRow = {
  id: string;
  userId: string | null;
  guestTokenHash: string | null;
  shareToken: string | null;
  shareEnabled: boolean;
};

export type Viewer = {
  session: Session | null;
  guestTokenHash: string | null;
};

export function canViewInspection(
  row: InspectionAccessRow,
  viewer: Viewer,
  shareToken: string | null,
): boolean {
  if (viewer.session?.user.id && row.userId === viewer.session.user.id) {
    return true;
  }

  if (viewer.guestTokenHash && row.guestTokenHash === viewer.guestTokenHash) {
    return true;
  }

  // Curators answer review requests from the console. The role comes from the
  // database-backed session; a share reader never gets this path.
  if (viewer.session?.user.role === "curator" || viewer.session?.user.role === "admin") {
    return true;
  }

  return Boolean(row.shareEnabled && row.shareToken && shareToken === row.shareToken);
}

export function isInspectionOwner(row: InspectionAccessRow, viewer: Viewer): boolean {
  if (viewer.session?.user.id && row.userId === viewer.session.user.id) {
    return true;
  }

  return Boolean(viewer.guestTokenHash && row.guestTokenHash === viewer.guestTokenHash);
}

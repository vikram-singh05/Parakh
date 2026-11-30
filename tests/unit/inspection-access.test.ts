import { describe, expect, it } from "vitest";
import {
  canViewInspection,
  isInspectionOwner,
  type InspectionAccessRow,
  type Viewer,
} from "@/features/inspections/access-policy";

const row: InspectionAccessRow = {
  id: "inspection-1",
  userId: "user-owner",
  guestTokenHash: "guest-hash",
  shareToken: "share-token-value",
  shareEnabled: true,
};

function viewer(
  userId: string | null,
  guestTokenHash: string | null = null,
  role: string = "buyer",
): Viewer {
  return {
    session: userId ? ({ user: { id: userId, role } } as unknown as Viewer["session"]) : null,
    guestTokenHash,
  };
}

describe("inspection access policy", () => {
  it("allows the signed-in owner and rejects another signed-in user", () => {
    expect(canViewInspection(row, viewer("user-owner"), null)).toBe(true);
    expect(isInspectionOwner(row, viewer("user-owner"))).toBe(true);
    expect(canViewInspection(row, viewer("user-other"), null)).toBe(false);
    expect(isInspectionOwner(row, viewer("user-other"))).toBe(false);
  });

  it("allows the matching guest token as owner, never a different token", () => {
    expect(canViewInspection(row, viewer(null, "guest-hash"), null)).toBe(true);
    expect(isInspectionOwner(row, viewer(null, "guest-hash"))).toBe(true);
    expect(canViewInspection(row, viewer(null, "other-hash"), null)).toBe(false);
  });

  it("allows an enabled share token read-only and rejects a revoked or wrong token", () => {
    expect(canViewInspection(row, viewer("user-other"), "share-token-value")).toBe(true);
    expect(isInspectionOwner(row, viewer("user-other"))).toBe(false);
    expect(
      canViewInspection({ ...row, shareEnabled: false }, viewer("user-other"), "share-token-value"),
    ).toBe(false);
    expect(canViewInspection(row, viewer("user-other"), "wrong-token")).toBe(false);
  });

  it("allows a curator or admin to read a report for review, still without ownership", () => {
    expect(canViewInspection(row, viewer("reviewer", null, "curator"), null)).toBe(true);
    expect(canViewInspection(row, viewer("reviewer", null, "admin"), null)).toBe(true);
    expect(isInspectionOwner(row, viewer("reviewer", null, "curator"))).toBe(false);
    expect(canViewInspection(row, viewer("reviewer", null, "buyer"), null)).toBe(false);
  });
});

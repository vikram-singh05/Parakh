import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
}));

vi.mock("@/server/auth/session", () => ({
  requireSession: vi.fn(),
}));

import { redirect } from "next/navigation";
import { requireRole } from "@/server/auth/require-role";
import { requireSession, type Session } from "@/server/auth/session";

function makeSession(role: string): Session {
  return {
    session: {
      id: "session-1",
      token: "token-1",
      userId: "user-1",
      expiresAt: new Date("2026-12-01T00:00:00Z"),
      createdAt: new Date("2026-11-15T00:00:00Z"),
      updatedAt: new Date("2026-11-15T00:00:00Z"),
      ipAddress: null,
      userAgent: null,
    },
    user: {
      id: "user-1",
      name: "Test user",
      email: "test@example.com",
      emailVerified: false,
      image: null,
      role,
      createdAt: new Date("2026-11-15T00:00:00Z"),
      updatedAt: new Date("2026-11-15T00:00:00Z"),
    },
  };
}

describe("requireRole", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(["curator", "admin"])("allows a %s", async (role) => {
    const session = makeSession(role);
    vi.mocked(requireSession).mockResolvedValue(session);

    await expect(requireRole("curator", "admin")).resolves.toBe(session);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("allows a buyer only when buyer is in the allowed list", async () => {
    vi.mocked(requireSession).mockResolvedValue(makeSession("buyer"));

    await expect(requireRole("buyer")).resolves.toMatchObject({
      user: { role: "buyer" },
    });
  });

  it("redirects a buyer away from a curator action", async () => {
    vi.mocked(requireSession).mockResolvedValue(makeSession("buyer"));

    await expect(requireRole("curator", "admin")).rejects.toThrow("redirect:/");
    expect(redirect).toHaveBeenCalledWith("/");
  });

  it("treats an unknown role as unauthorised", async () => {
    vi.mocked(requireSession).mockResolvedValue(makeSession("owner"));

    await expect(requireRole("buyer", "curator", "admin")).rejects.toThrow("redirect:/");
    expect(redirect).toHaveBeenCalledWith("/");
  });
});

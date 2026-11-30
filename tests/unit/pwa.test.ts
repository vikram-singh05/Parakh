import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { requestReviewSchema, reviewNoteSchema } from "@/features/inspections/schema";

describe("PWA manifest and offline encyclopedia", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8")) as {
    name: string;
    start_url: string;
    display: string;
    icons: Array<{ src: string; sizes: string; purpose?: string }>;
  };

  it("is installable, with 192 and 512 icons on disk", () => {
    expect(manifest.name).toContain("Parakh");
    expect(manifest.start_url).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.icons.some((icon) => icon.sizes === "192x192")).toBe(true);
    expect(manifest.icons.some((icon) => icon.sizes === "512x512")).toBe(true);
    expect(manifest.icons.some((icon) => icon.purpose === "maskable")).toBe(true);

    for (const icon of manifest.icons) {
      expect(existsSync(`public${icon.src}`), icon.src).toBe(true);
    }
  });

  it("pre-caches the encyclopedia and provides an offline fallback", () => {
    const worker = readFileSync("public/sw.js", "utf8");

    expect(worker).toContain('"/crafts"');
    expect(worker).toContain('"/gi"');
    expect(worker).toContain('"/offline"');
    expect(worker).toContain("networkFirst");
    expect(worker).toContain("OFFLINE_URL");
  });

  it("never intercepts reports, console, auth or API responses", () => {
    const worker = readFileSync("public/sw.js", "utf8");

    expect(worker).toContain('url.pathname.startsWith("/inspections")');
    expect(worker).toContain('url.pathname.startsWith("/console")');
    expect(worker).toContain('url.pathname.startsWith("/api/")');
    expect(worker).toContain('url.pathname.startsWith("/sign-in")');
  });
});

describe("review request validation", () => {
  it("accepts a real inspection UUID", () => {
    expect(
      requestReviewSchema.safeParse({ inspectionId: "3f1a1e7e-4e1f-4b6e-8bb5-8f5f6f7d8e9a" })
        .success,
    ).toBe(true);
    expect(requestReviewSchema.safeParse({ inspectionId: "not-a-uuid" }).success).toBe(false);
  });

  it("trims a note and enforces a useful length", () => {
    const id = "3f1a1e7e-4e1f-4b6e-8bb5-8f5f6f7d8e9a";
    const parsed = reviewNoteSchema.safeParse({
      inspectionId: id,
      note: "  I checked the reverse and the border against the published reference.  ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.note.startsWith("I checked")).toBe(true);
      expect(parsed.data.note.endsWith("reference.")).toBe(true);
    }

    expect(reviewNoteSchema.safeParse({ inspectionId: id, note: "too short" }).success).toBe(false);
    expect(reviewNoteSchema.safeParse({ inspectionId: id, note: "x".repeat(2001) }).success).toBe(
      false,
    );
  });
});

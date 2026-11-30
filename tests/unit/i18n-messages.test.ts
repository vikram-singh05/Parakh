import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Messages = Record<string, unknown>;

const en = JSON.parse(readFileSync("messages/en.json", "utf8")) as Messages;

function leaves(value: unknown, prefix = ""): Array<[string, unknown]> {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) => leaves(item, `${prefix}[${index}]`));
  }

  if (value && typeof value === "object") {
    return Object.entries(value as Messages).flatMap(([key, item]) =>
      leaves(item, prefix ? `${prefix}.${key}` : key),
    );
  }

  return [[prefix, value]];
}

function get(messages: Messages, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (current && typeof current === "object") {
      return (current as Messages)[key];
    }
    return undefined;
  }, messages);
}

describe("English UI copy", () => {
  it("has a non-empty string for every message", () => {
    for (const [key, value] of leaves(en)) {
      expect(typeof value, key).toBe("string");
      expect(String(value).trim().length, key).toBeGreaterThan(0);
    }
  });

  it("does not use authenticity verdict language in the report", () => {
    const reportPaths = [
      "Report.bands.consistent.label",
      "Report.bands.consistent.description",
      "Report.bands.inconsistent.label",
      "Report.bands.inconsistent.description",
      "Report.verdicts.supports",
      "Report.verdicts.concern",
      "Report.limitsList.0",
      "Report.limitsList.1",
      "Report.limitsList.2",
    ];

    for (const path of reportPaths) {
      expect(String(get(en, path)), path).not.toMatch(/\b(authentic|genuine|fake)\b/i);
    }
  });

  it("keeps the shared limits and next steps for the screen and print report", () => {
    expect(Array.isArray(get(en, "Report.limitsList"))).toBe(true);
    expect((get(en, "Report.limitsList") as string[]).length).toBe(3);
    for (const band of ["consistent", "mixed", "inconsistent", "inconclusive"]) {
      expect(Array.isArray(get(en, `Report.nextStepsList.${band}`)), band).toBe(true);
    }
  });

  it("renders an English-only shell with no locale cookie or Devanagari fonts", () => {
    const layout = readFileSync("src/app/layout.tsx", "utf8");
    const request = readFileSync("src/i18n/request.ts", "utf8");

    expect(layout).toContain('lang="en"');
    expect(layout).not.toContain("Devanagari");
    expect(request).toContain('locale: "en"');
    expect(request).not.toContain("cookies");
    expect(request).not.toContain("hi.json");
  });
});

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("print report", () => {
  it("shares the localized limits statement with the web report", () => {
    const web = readFileSync("src/app/(public)/inspections/[id]/page.tsx", "utf8");
    const print = readFileSync("src/app/(public)/inspections/[id]/print/page.tsx", "utf8");
    const helper = readFileSync("src/features/inspections/report-copy.ts", "utf8");

    expect(web).toContain("getReportLocaleCopy");
    expect(print).toContain("getReportLocaleCopy");
    expect(helper).toContain('t.raw("limitsList")');
    expect(print).toContain('t("limits")');
  });

  it("keeps print controls out of the printed page", () => {
    const printButton = readFileSync(
      "src/features/inspections/components/print-report-button.tsx",
      "utf8",
    );
    const css = readFileSync("src/styles/globals.css", "utf8");

    expect(printButton).toContain("print:hidden");
    expect(css).toContain("@media print");
    expect(css).toContain("break-inside: avoid");
  });
});

import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const pages = [
  ["landing", "/"],
  ["craft detail", "/crafts/banarasi-brocade"],
  ["GI register", "/gi"],
  ["inspection capture", "/inspect"],
  ["inspection history empty state", "/inspections"],
] as const;

for (const [name, path] of pages) {
  test(`${name} has no axe violations`, async ({ page }) => {
    await page.goto(path);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    expect(
      results.violations,
      results.violations
        .map((violation) => `${violation.id}: ${violation.help} (${violation.nodes.length})`)
        .join("\n"),
    ).toEqual([]);
  });
}

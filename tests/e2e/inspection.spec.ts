import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";
import sharp from "sharp";

const databaseUrl = process.env.DATABASE_URL;
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
const fixtureMode = process.env.VISION_PROVIDER === "fixture";

async function buyerSignUp(page: Page, email: string): Promise<void> {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill("Inspection Test Buyer");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("inspection-password-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/account");
}

async function patternedPhoto(): Promise<Buffer> {
  const size = 700;
  const pixels = Buffer.alloc(size * size * 3);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const value = (x + y) % 2 === 0 ? 215 : 45;
      const offset = (y * size + x) * 3;
      pixels[offset] = value;
      pixels[offset + 1] = value;
      pixels[offset + 2] = value;
    }
  }

  return sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
    .png()
    .toBuffer();
}

function fixtureVector(): string {
  const values = Array.from({ length: 512 }, (_, index) => {
    return ((index * 37 + 11) % 101) / 100;
  });

  return `[${values.join(",")}]`;
}

test("an inspection runs with the fixture model, shares the report, and deletes it", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  test.skip(!databaseUrl, "This flow needs a migrated and seeded Postgres database.");
  test.skip(!blobToken, "This flow uploads photographs to a private Vercel Blob store.");
  test.skip(
    !fixtureMode,
    "Set VISION_PROVIDER=fixture (and EMBEDDING_PROVIDER=fixture) so the test never calls a paid model.",
  );

  if (!databaseUrl || !blobToken) {
    return;
  }

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  const buyerEmail = `inspection-${Date.now()}@parakh.test`;
  const buyerContext = await browser.newContext();
  const buyer = await buyerContext.newPage();
  const viewerContext = await browser.newContext();
  const viewer = await viewerContext.newPage();
  const craftSlug = `e2e-inspection-${Date.now()}`;
  let craftId: string | undefined;
  let specimenId: string | undefined;
  let inspectionId: string | undefined;
  let imagePaths: string[] = [];

  try {
    await buyerSignUp(buyer, buyerEmail);
    const [buyerRow] = await sql<
      { id: string }[]
    >`select id from "user" where email = ${buyerEmail}`;
    expect(buyerRow?.id).toBeTruthy();

    const [craftRow] = await sql<{ id: string }[]>`
      insert into craft (slug, name, category, summary, description, state)
      values (
        ${craftSlug}, 'E2E inspection craft', 'Test', 'A craft reference for the inspection flow.',
        'A test-only craft record with one visible feature and a verified reference image.',
        'Test state'
      )
      returning id
    `;
    craftId = craftRow?.id;

    if (!buyerRow?.id || !craftId) {
      throw new Error("The test fixture craft or buyer was not created.");
    }

    await sql`
      insert into feature (craft_id, slug, name, description, photo_guidance, display_order)
      values (
        ${craftId}, 'surface-detail', 'Surface detail',
        'A repeating surface pattern should be visible across the centre of the piece.',
        'Fill the macro frame with one repeat of the pattern.', 0
      )
    `;

    const [specimenRow] = await sql<{ id: string }[]>`
      insert into specimen (
        craft_id, title, description, provenance_note, licence, credit_line,
        source_type, status, verified_by, verified_at
      ) values (
        ${craftId}, 'E2E verified reference', 'A test reference photograph for the inspection flow.',
        'Created by the e2e test, not a real collection record.',
        'Test-only licence', 'E2E test fixture',
        'own_photo', 'verified', ${buyerRow.id}, now()
      )
      returning id
    `;
    specimenId = specimenRow?.id;

    if (!specimenId) {
      throw new Error("The test reference specimen was not created.");
    }

    await sql`
      insert into reference_image (
        specimen_id, storage_path, mime_type, width, height, byte_size,
        angle, alt_text, checksum, embedding, embedding_model
      ) values (
        ${specimenId}, ${`e2e/inspection-${specimenId}.webp`}, 'image/webp', 700, 700, 2048,
        'overall', 'Overall view of the e2e reference', ${"b".repeat(64)},
        ${fixtureVector()}::vector, 'fixture-embedding'
      )
    `;

    await buyer.goto("/inspect");
    const photo = await patternedPhoto();
    for (const angle of ["overall", "macro", "reverse"] as const) {
      await buyer.locator(`#inspection-${angle}`).setInputFiles({
        name: `${angle}.png`,
        mimeType: "image/png",
        buffer: photo,
      });
    }

    await expect(buyer.getByRole("button", { name: "Compare with references" })).toBeEnabled();
    await buyer.getByRole("button", { name: "Compare with references" }).click();
    await expect(buyer).toHaveURL(/\/inspections\/[0-9a-f-]+$/, { timeout: 30_000 });
    inspectionId = new URL(buyer.url()).pathname.split("/").at(-1);
    expect(inspectionId).toBeTruthy();

    await expect(buyer.getByRole("heading", { name: "The reading" })).toBeVisible();
    await expect(buyer.getByText("Consistent with the nearest references")).toBeVisible({
      timeout: 30_000,
    });
    await expect(buyer.getByRole("heading", { name: "Visible features" })).toBeVisible();
    await expect(buyer.getByText("Surface detail")).toBeVisible();
    await expect(buyer.getByRole("heading", { name: "Nearest verified references" })).toBeVisible();
    await expect(buyer.getByText("E2E verified reference")).toBeVisible();

    const axe = await new AxeBuilder({ page: buyer })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(axe.violations).toEqual([]);

    await buyer.getByRole("button", { name: "Create a share link" }).click();
    await expect(buyer.getByText("Sharing is on.")).toBeVisible();
    const shareUrl = await buyer.getByLabel("Share link").inputValue();
    expect(shareUrl).toContain("?share=");

    await viewer.goto(shareUrl);
    await expect(viewer.getByText("Shared view.")).toBeVisible();
    await expect(viewer.getByText("Consistent with the nearest references")).toBeVisible();
    await expect(viewer.getByRole("button", { name: "Delete this inspection" })).toHaveCount(0);

    buyer.on("dialog", (dialog) => dialog.accept());
    await buyer.getByRole("button", { name: "Delete this inspection" }).click();
    await expect(buyer).toHaveURL("/inspections");
    await expect(buyer.getByText("No inspections yet.")).toBeVisible();
  } finally {
    if (inspectionId) {
      const rows = await sql<{ storage_path: string }[]>`
        select storage_path from inspection_image where inspection_id = ${inspectionId}
      `.catch(() => []);
      imagePaths = rows.map((row) => row.storage_path);
      await sql`delete from inspection where id = ${inspectionId}`.catch(() => undefined);
    }

    if (imagePaths.length > 0) {
      const { del } = await import("@vercel/blob");
      await del(imagePaths, { token: blobToken }).catch(() => undefined);
    }

    if (specimenId) {
      await sql`delete from specimen where id = ${specimenId}`.catch(() => undefined);
    }

    if (craftId) {
      await sql`delete from craft where id = ${craftId}`.catch(() => undefined);
    }

    await sql`delete from "user" where email = ${buyerEmail}`.catch(() => undefined);
    await sql.end({ timeout: 5 });
    await buyerContext.close();
    await viewerContext.close();
  }
});

import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const databaseUrl = process.env.DATABASE_URL;
const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "admin@parakh.test";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "correct-horse-battery";

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signUp(page: Page, name: string, email: string, password: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}

async function signOut(page: Page) {
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
}

async function ensureAdmin(page: Page) {
  await signIn(page, adminEmail, adminPassword);

  if (new URL(page.url()).pathname !== "/account") {
    await signUp(page, "E2E Administrator", adminEmail, adminPassword);
  }

  await expect(page).toHaveURL("/account");
}

test("a second curator verifies a specimen and it appears on the public craft page", async ({
  browser,
}) => {
  test.setTimeout(90_000);
  test.skip(!databaseUrl, "This flow needs a migrated and seeded Postgres database.");

  if (!databaseUrl) {
    return;
  }

  const sql = postgres(databaseUrl, { prepare: false, max: 1 });
  const adminContext = await browser.newContext();
  const curatorContext = await browser.newContext();
  const admin = await adminContext.newPage();
  const curator = await curatorContext.newPage();
  const curatorEmail = `curator-${Date.now()}@parakh.test`;
  const curatorPassword = "curator-password-123";
  const specimenTitle = `E2E kinkhab fragment ${Date.now()}`;

  try {
    await ensureAdmin(admin);

    await signUp(curator, "E2E Curator", curatorEmail, curatorPassword);
    await expect(curator).toHaveURL("/account");
    await signOut(curator);
    await sql`update "user" set role = 'curator' where email = ${curatorEmail}`;
    await signIn(curator, curatorEmail, curatorPassword);
    await expect(curator).toHaveURL("/account");

    await curator.goto("/console/specimens/new");
    await curator.getByLabel("Craft").selectOption({ index: 1 });
    await curator.getByLabel("Title").fill(specimenTitle);
    await curator
      .getByLabel("Description")
      .fill("A black-ground silk fragment with a narrow gold border, photographed for comparison.");
    await curator
      .getByLabel("Provenance note")
      .fill(
        "Held in a study collection; the collector supplied the photograph and written permission.",
      );
    await curator.getByLabel("Licence", { exact: true }).fill("Written permission");
    await curator
      .getByLabel("Credit line")
      .fill("Photograph by the collector, used with permission.");
    await curator.getByRole("button", { name: "Create draft specimen" }).click();
    await expect(curator).toHaveURL(/\/console\/specimens\/[0-9a-f-]+$/);

    const specimenId = new URL(curator.url()).pathname.split("/").at(-1);
    const craftHref = await curator
      .getByRole("link", { name: "Open craft page" })
      .getAttribute("href");
    expect(specimenId).toBeTruthy();
    expect(craftHref).toMatch(/^\/crafts\/[a-z0-9-]+$/);

    if (!specimenId) {
      throw new Error("The specimen URL did not contain an id.");
    }

    const vector = `[${Array.from({ length: 512 }, () => "0.01").join(",")}]`;
    await sql`
      insert into reference_image (
        specimen_id, storage_path, mime_type, width, height, byte_size,
        angle, alt_text, checksum, embedding, embedding_model
      ) values (
        ${specimenId}, ${`e2e/${specimenId}.webp`}, 'image/webp', 1200, 900, 2048,
        'overall', ${"Overall view of the fragment"}, ${"a".repeat(64)}, ${vector}::vector,
        'fixture-embedding'
      )
    `;

    await curator.reload();
    await expect(curator.getByText("Overall view of the fragment")).toBeVisible();
    await signOut(curator);

    await admin.goto(`/console/specimens/${specimenId}`);
    await admin.getByRole("button", { name: "Verify specimen" }).click();
    await expect(admin.getByText(/is verified and will appear/)).toBeVisible();

    await admin.goto(craftHref ?? "/crafts");
    await expect(admin.getByText(specimenTitle)).toBeVisible();
  } finally {
    await sql.end({ timeout: 5 });
    await adminContext.close();
    await curatorContext.close();
  }
});

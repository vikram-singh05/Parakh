import { expect, test, type Page } from "@playwright/test";

const adminEmail = process.env.E2E_ADMIN_EMAIL ?? "admin@parakh.test";
const adminPassword = process.env.E2E_ADMIN_PASSWORD ?? "correct-horse-battery";
const buyerPassword = "buyer-password-123";

async function createAccount(page: Page, name: string, email: string, password: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
}

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("a buyer is redirected from the console and cannot call a curator action directly", async ({
  browser,
}) => {
  const adminContext = await browser.newContext();
  const buyerContext = await browser.newContext();
  const admin = await adminContext.newPage();
  const buyer = await buyerContext.newPage();

  try {
    await createAccount(admin, "Test Administrator", adminEmail, adminPassword);

    if (new URL(admin.url()).pathname !== "/account") {
      await signIn(admin, adminEmail, adminPassword);
    }

    await expect(admin).toHaveURL("/account");

    const buyerEmail = `buyer-${Date.now()}@parakh.test`;
    await createAccount(buyer, "Test Buyer", buyerEmail, buyerPassword);
    await expect(buyer).toHaveURL("/account");

    await buyer.goto("/console");
    await expect(buyer).toHaveURL("/");
    await expect(buyer.getByRole("heading", { name: "Curator console" })).toHaveCount(0);

    await admin.goto("/console/crafts");
    await admin.locator('li a[href^="/console/crafts/"]').first().click();
    const form = admin
      .locator("form")
      .filter({ has: admin.locator('input[name="craftId"]') })
      .first();
    await expect(form).toBeVisible();
    const actionPath = new URL(admin.url()).pathname;

    const hiddenFields = await form.locator('input[type="hidden"]').evaluateAll((inputs) =>
      inputs.map((input) => ({
        name: (input as HTMLInputElement).name,
        value: (input as HTMLInputElement).value,
      })),
    );

    expect(hiddenFields.some((field) => field.name.startsWith("$ACTION"))).toBe(true);

    const formData: Record<string, string> = {};
    for (const field of hiddenFields) {
      formData[field.name] = field.value;
    }

    // Send the same form post that the rendered action uses, including the
    // encrypted action reference. The action, not the proxy, must reject it.
    const response = await buyer.request.post(actionPath, {
      form: formData,
      headers: { Origin: new URL(buyer.url()).origin },
      maxRedirects: 0,
    });

    expect([303, 307]).toContain(response.status());
    const location = response.headers()["location"];
    expect(location).toBeTruthy();
    expect(new URL(location ?? "/", "http://127.0.0.1").pathname).toBe("/");
  } finally {
    await adminContext.close();
    await buyerContext.close();
  }
});

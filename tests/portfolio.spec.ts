import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("identity and selected client work navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Aleksandar Mandić");
  await page.getByRole("link", { name: "View selected work", exact: true }).click();
  await expect(page).toHaveURL(/\/#work$/);
  const work = page.getByRole("region", { name: "Work with intention." });
  await expect(work.getByRole("heading", { level: 3 })).toHaveText([
    "Xsolla",
    "Villeroy & Boch",
    "Electrolux Professional",
  ]);
  await expect(work).toContainText("client work at EPAM Systems");
  await expect(work.getByRole("link")).toHaveCount(0);
});

test("retired project URLs return 404 without a redirect", async ({ request }) => {
  for (const route of ["/work/salon-booking", "/work/saloon-booking"]) {
    const response = await request.get(route, { maxRedirects: 0 });
    expect(response.status(), route).toBe(404);
  }
});

test("home layout does not overflow", async ({ page }) => {
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const overflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    );
    expect(overflows, `home at ${width}px`).toBe(false);
  }
});

test("reduced motion and repeat navigation stay usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  for (let i = 0; i < 3; i++) {
    await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Aleksandar Mandić");
    await page.getByRole("navigation").getByRole("link", { name: "Work", exact: true }).click();
    await expect(page).toHaveURL(/\/#work$/);
    await page.getByRole("link", { name: /, home$/ }).click();
    await expect(page).toHaveURL("/");
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Aleksandar Mandić");
  expect(errors).toEqual([]);
});

test("supplied contact methods and CV resolve to real destinations", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  await expect(page.locator(".hero").getByRole("link", { name: "Download CV" })).toHaveAttribute(
    "href",
    "/Aleksandar_Mandic_CV.pdf",
  );
  const contact = page.locator("#contact");
  await expect(contact.getByRole("link", { name: /Email/i })).toHaveAttribute(
    "href",
    "mailto:aleksandar.mndc@gmail.com",
  );
  await expect(contact.getByRole("link", { name: /Phone/i })).toHaveAttribute(
    "href",
    "tel:+381653781461",
  );
  await expect(contact.getByRole("link", { name: /LinkedIn/i })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/aleksandar-mandic-95a2b01bb/",
  );
  await expect(contact.getByRole("link", { name: /GitHub/i })).toHaveAttribute(
    "href",
    "https://github.com/AlexMandic6",
  );
  await expect(contact.getByRole("link", { name: /CV/i })).toHaveAttribute(
    "href",
    "/Aleksandar_Mandic_CV.pdf",
  );
  const cv = await page.request.get("/Aleksandar_Mandic_CV.pdf");
  expect(cv.status()).toBe(200);
  expect(cv.headers()["content-type"]).toContain("application/pdf");
  expect((await cv.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test("primary navigation resolves every home section anchor", async ({ page }) => {
  await page.goto("/");
  for (const anchor of ["Work", "About", "Contact"]) {
    await page.getByRole("navigation").getByRole("link", { name: anchor, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/#${anchor.toLowerCase()}$`));
    await expect(page.locator(`#${anchor.toLowerCase()}`)).toBeVisible();
  }
});

test("basic accessibility on the home page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const result = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});

test("core content and links survive without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName("Aleksandar Mandić");
  await expect(page.locator(".hero").getByRole("link", { name: "Download CV" })).toBeVisible();
  await page.getByRole("link", { name: "View selected work", exact: true }).click();
  await expect(page.locator("#work").getByRole("heading", { level: 3 })).toHaveText([
    "Xsolla",
    "Villeroy & Boch",
    "Electrolux Professional",
  ]);
  await context.close();
});

test("unknown routes offer a working recovery link", async ({ page }) => {
  const response = await page.goto("/does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("There’s nothing here.");
  await page.getByRole("link", { name: "Return home" }).click();
  await expect(page).toHaveURL("/");
});

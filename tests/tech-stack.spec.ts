import { test, expect } from "@playwright/test";
import { mkdirSync } from "node:fs";

test("the connected tech animation plays automatically", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const stack = page.getByRole("region", { name: "Tech stack" });
  const dots = stack.locator("[data-tech-pulse]");
  await expect
    .poll(() =>
      dots.evaluateAll((elements) =>
        elements.some((dot) => Number(getComputedStyle(dot).opacity) > 0),
      ),
    )
    .toBe(true);
});

test("the hub pulses as it absorbs successive dots", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript(() => {
    // Keep the hero's WebGL backdrop from delaying frame sampling in headless Chromium.
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...options: unknown[]
    ) {
      if (type === "webgl2" && this.classList.contains("ghost-fibers-canvas")) return null;
      return Reflect.apply(getContext, this, [type, ...options]);
    };
  });
  await page.goto("/");
  const stack = page.getByRole("region", { name: "Tech stack" });
  await stack.scrollIntoViewIfNeeded();

  const { contacts, sawAbsorption, sawGlyphPulse } = await stack.evaluate(async (section) => {
    const dots = section.querySelectorAll("[data-tech-pulse] circle:last-child");
    const glows = Array.from(section.querySelectorAll("[data-tech-hub-glow]"));
    const glyph = section.querySelector("[data-tech-hub-glyph]")!;
    const isLit = (glow: Element) => Number(getComputedStyle(glow).opacity) > 0.02;
    const lit = glows.map(isLit);
    const contacts: { time: number; distanceFromRim: number }[] = [];
    const deadline = performance.now() + 16_000;
    let sawAbsorption = false;
    let sawGlyphPulse = false;

    while (contacts.length < 7 && performance.now() < deadline) {
      const time = await new Promise<number>((resolve) => requestAnimationFrame(resolve));
      glows.forEach((glow, index) => {
        const wasLit = lit[index];
        lit[index] = isLit(glow);
        if (!lit[index]) return;

        const hub = glow.parentElement!.getBoundingClientRect();
        const dot = dots[index];
        const bounds = dot.getBoundingClientRect();
        const distance = Math.hypot(
          bounds.x + bounds.width / 2 - (hub.x + hub.width / 2),
          bounds.y + bounds.height / 2 - (hub.y + hub.height / 2),
        );
        const distanceFromRim = distance - (hub.width + bounds.width) / 2;
        if (!wasLit) contacts.push({ time, distanceFromRim });
        if (distance + bounds.width / 2 < hub.width / 2) {
          const opacity = Number(getComputedStyle(dot.parentElement!).opacity);
          sawAbsorption ||= opacity > 0.05 && opacity < 0.9;
        }
        const transform = getComputedStyle(glyph).transform;
        sawGlyphPulse ||= transform !== "none" && new DOMMatrixReadOnly(transform).a > 1.01;
      });
    }

    return { contacts, sawAbsorption, sawGlyphPulse };
  });

  expect(contacts.length).toBeGreaterThanOrEqual(7);
  expect(sawAbsorption).toBe(true);
  expect(sawGlyphPulse).toBe(true);
  expect(contacts.some((contact) => Math.abs(contact.distanceFromRim) < 8)).toBe(true);
  for (const [index, contact] of contacts.entries()) {
    expect(contact.distanceFromRim).toBeLessThan(4);
    if (index > 0) {
      const gap = contact.time - contacts[index - 1].time;
      expect(gap).toBeGreaterThan(900);
      expect(gap).toBeLessThan(2_200);
    }
  }
});

test("technology labels remain available with reduced motion and without JavaScript", async ({
  browser,
}) => {
  for (const javaScriptEnabled of [true, false]) {
    const context = await browser.newContext({ javaScriptEnabled, reducedMotion: "reduce" });
    try {
      const page = await context.newPage();
      await page.goto("/");
      const stack = page.getByRole("region", { name: "Tech stack" });
      for (const name of ["React", "TypeScript", "Next.js", "Supabase", "Salesforce", "LWC"]) {
        await expect(stack.getByRole("heading", { name, exact: true })).toBeVisible();
      }
      await expect(stack.getByText("Commerce Cloud", { exact: true })).toBeVisible();
      await expect(stack.getByText("React framework", { exact: true })).toBeVisible();
      await expect(stack.getByText("Data & authentication", { exact: true })).toBeVisible();
      const before = await stack.screenshot({ caret: "initial" });
      await page.waitForTimeout(350);
      expect(await stack.screenshot({ caret: "initial" })).toEqual(before);
    } finally {
      await context.close();
    }
  }
});

test("the tech showcase stays separate from the hero copy across screen sizes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stack = page.getByRole("region", { name: "Tech stack" });
  mkdirSync("test-results/tech-stack", { recursive: true });
  for (const width of [320, 360, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    // Let container sizing and the responsive layout finish before comparing separate bounds.
    await page.evaluate(
      () =>
        new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    await expect(stack).toBeVisible();
    const name = await page.getByRole("heading", { level: 1 }).boundingBox();
    const cards = await stack.boundingBox();
    expect(name).not.toBeNull();
    expect(cards).not.toBeNull();
    if (width >= 1024) expect(cards!.x).toBeGreaterThanOrEqual(name!.x + name!.width);
    else expect(cards!.y).toBeGreaterThanOrEqual(name!.y + name!.height);
    const description = await stack
      .getByText("Lightning Web Components", { exact: true })
      .boundingBox();
    const footer = await stack
      .getByText("Frontend / Enterprise / Commerce", { exact: true })
      .locator("..")
      .boundingBox();
    expect(description).not.toBeNull();
    expect(footer).not.toBeNull();
    expect(description!.y + description!.height + 8).toBeLessThanOrEqual(footer!.y);
    const items = await stack
      .getByRole("list", { name: "Technologies I work with" })
      .getByRole("listitem")
      .all();
    const diagram = await stack.locator("svg").first().boundingBox();
    expect(diagram).not.toBeNull();
    expect(Math.abs(diagram!.width - diagram!.height)).toBeLessThan(1);
    const radii: number[] = [];
    const centers: { x: number; y: number }[] = [];
    for (let index = 0; index < items.length; index++) {
      const symbol = await items[index].locator("div").first().boundingBox();
      expect(symbol).not.toBeNull();
      centers.push({ x: symbol!.x + symbol!.width / 2, y: symbol!.y + symbol!.height / 2 });
      radii.push(
        Math.hypot(
          symbol!.x + symbol!.width / 2 - diagram!.x - diagram!.width / 2,
          symbol!.y + symbol!.height / 2 - diagram!.y - diagram!.height / 2,
        ),
      );
      const bounds = await items[index].boundingBox();
      expect(bounds).not.toBeNull();
      for (const other of items.slice(index + 1)) {
        const otherBounds = await other.boundingBox();
        expect(otherBounds).not.toBeNull();
        const overlap =
          bounds!.x < otherBounds!.x + otherBounds!.width &&
          bounds!.x + bounds!.width > otherBounds!.x &&
          bounds!.y < otherBounds!.y + otherBounds!.height &&
          bounds!.y + bounds!.height > otherBounds!.y;
        expect(overlap).toBe(false);
      }
    }
    expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(1);
    const horizontalSpan =
      Math.max(...centers.map((center) => center.x)) -
      Math.min(...centers.map((center) => center.x));
    const verticalSpan =
      Math.max(...centers.map((center) => center.y)) -
      Math.min(...centers.map((center) => center.y));
    expect(Math.abs(horizontalSpan - verticalSpan)).toBeLessThan(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      ),
    ).toBe(false);
    await page.screenshot({
      path: `test-results/tech-stack/hero-${width}.png`,
      fullPage: width < 1024,
      caret: "initial",
    });
  }
});

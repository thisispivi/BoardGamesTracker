import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Opens a page and checks accessibility, console errors and sideways scrolling.
 *
 * @param page - Browser page to use.
 * @param path - Address to open.
 */
async function expectSoundPage(page: Page, path: string): Promise<void> {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(path);
  await expect(page.locator("h1").first()).toBeVisible();
  await page.waitForLoadState("networkidle");

  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]),
  ).toEqual([]);
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

test("the sign-in page is sound", async ({ page }) => {
  await expectSoundPage(page, "/login");
});

test.describe("a member without games", () => {
  test.use({ storageState: "e2e/.auth/sam.json" });

  test("the empty home page is sound", async ({ page }) => {
    await expectSoundPage(page, "/dashboard");
  });
});

test.describe("a member with games", () => {
  test.use({ storageState: "e2e/.auth/alex.json" });

  for (const path of [
    "/dashboard",
    "/collection",
    "/wishlist",
    "/play",
    "/stats",
    "/settings",
  ]) {
    test(`${path} is sound`, async ({ page }) => {
      await expectSoundPage(page, path);
    });
  }

  test("the collection fits a very narrow phone", async ({ page }) => {
    await page.setViewportSize({ height: 640, width: 320 });
    await expectSoundPage(page, "/collection");
  });

  test("the picker keeps the keyboard focus", async ({ page }) => {
    await page.goto("/play");
    const pick = page.getByRole("button", { name: "Pick for me" });
    await pick.focus();
    await page.keyboard.press("Enter");
    const again = page.getByRole("button", { name: "Pick another" });
    await expect(again).toBeVisible({ timeout: 15_000 });
    await expect(again).toBeFocused();
  });
});

test.describe("the game menu", () => {
  test.use({ storageState: "e2e/.auth/alex.json" });

  test("has a name and keeps the keyboard focus", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "phone", "One account, one writer.");
    await page.goto("/collection");
    const menu = page.getByRole("button", { name: "More actions for Azul" });
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("dialog", { name: "More actions for Azul" }),
    ).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .include('[role="dialog"]')
      .analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    for (const close of ["Escape", "Save changes"]) {
      await page
        .getByRole("button", { exact: true, name: "Edit" })
        .press("Enter");
      await expect(page.getByRole("dialog", { name: /Azul/ })).toBeVisible();
      if (close === "Escape") await page.keyboard.press("Escape");
      else await page.getByRole("button", { name: close }).press("Enter");
      await expect(menu).toBeFocused();
      await page.keyboard.press("Enter");
    }

    await page
      .getByRole("button", { exact: true, name: "Remove" })
      .press("Enter");
    await expect(menu).toBeHidden();
    await expect(
      page.getByRole("link", { name: "Open Carcassonne on BoardGameGeek" }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(menu).toBeVisible();
  });
});

test.describe("sharing", () => {
  test.use({ storageState: "e2e/.auth/alex.json" });

  test("the switches keep the focus and the shared page is sound", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name === "phone", "One account, one writer.");
    await page.goto("/settings");
    await page.getByRole("button", { exact: true, name: "Sharing" }).click();
    const collection = page.getByRole("switch", {
      exact: true,
      name: "Collection",
    });
    await collection.focus();
    await page.keyboard.press("Space");
    await expect(page.getByText("/share/")).toBeVisible();
    await expect(collection).toBeFocused();
    await expect(collection).toBeChecked();
    const link = await page.getByText("/share/").textContent();
    await page.context().clearCookies();
    await expectSoundPage(page, new URL(link ?? "").pathname);
  });
});

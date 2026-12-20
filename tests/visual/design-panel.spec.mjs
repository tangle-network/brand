import { test, expect } from "playwright/test";

for (const width of [1440, 390])
  for (const mode of ["dark", "light"]) {
    test(`design sheet stays with the work at ${width} in ${mode}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto("/iframe.html?viewMode=story&id=design-bench--inspector&globals=theme:" + mode);
      const panel = page.getByRole("dialog", { name: "Design sheet" });
      await expect(panel).toBeVisible();
      await panel.getByLabel("Look", { exact: true }).selectOption("ink");
      await expect(panel.getByRole("status")).toContainText("light page and panel");
      await panel.getByRole("combobox", { name: "Color role" }).selectOption("text");
      const text = panel.getByLabel("Body text hex");
      await text.fill(mode === "dark" ? "#0b0a13" : "#ffffff");
      await expect(panel.getByRole("button", { name: "Copy sheet" })).toBeDisabled();
      await expect(panel.getByRole("status")).toContainText(mode + " text on page");
      await panel.getByRole("button", { name: "Reset" }).click();
      await panel.getByRole("radio", { name: "Surface", exact: true }).click();
      const radius = panel.getByRole("slider", { name: "Corner radius" });
      await radius.focus();
      await page.keyboard.press("ArrowRight");
      await expect(radius).toHaveAttribute("aria-valuenow", "8.5");
      await expect(page.locator(".tc-composer").first()).toHaveCSS("border-top-left-radius", "27.625px");
      await panel.getByRole("button", { name: "Copy sheet" }).click();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(JSON.parse(copied)).toEqual({ extends: "ink", shape: { radius: 8.5 } });
      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(page.getByRole("button", { name: "Design sheet" })).toBeFocused();
      await page.goto("/iframe.html?id=design-bench--feed&viewMode=story");
      await expect(page.locator("html")).toHaveAttribute("data-design-mode", mode);
      await page.getByRole("button", { name: "Design sheet" }).click();
      await page.getByRole("radio", { name: mode === "dark" ? "Light" : "Dark", exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("data-design-mode", mode === "dark" ? "light" : "dark");
      await expect(page.locator("html")).toHaveCSS("--radius-composer", "27.625px");
    });
  }

test("the controls index renders a selected story with the live sheet", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&id=design-bench--controls");
  await page.setViewportSize({ width: 390, height: 844 });
  const jump = page.getByRole("combobox", { name: "Jump to a control or state" });
  await expect(jump.locator("option")).not.toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await jump.selectOption("primitives-button--loading");
  const canvas = page.locator("#primitives-button--loading iframe");
  await expect(canvas.contentFrame().getByRole("button").first()).toBeVisible();
  await page.getByRole("button", { name: "Design sheet", exact: true }).click();
  await page.getByLabel("Look", { exact: true }).selectOption("desk");
  await expect(canvas.contentFrame().locator("html")).toHaveAttribute("data-theme", "desk");
});

test("a reply and attachment survive a change of look", async ({ page }) => {
  await page.goto("/iframe.html?viewMode=story&id=design-bench--feed");
  await page.getByLabel("Reply to the cover study").fill("Move the doorway a little left.");
  await page.getByRole("button", { name: "cover-notes.md" }).click();
  await page.getByRole("button", { name: "Design sheet" }).click();
  await page.getByLabel("Look", { exact: true }).selectOption("lamp");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("heading", { name: "Crop notes" })).toBeVisible();
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  await expect(page.getByText("Move the doorway a little left.")).toBeVisible();
});

test("the receipt keeps its full amount inside the spending column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/iframe.html?viewMode=story&id=design-bench--spending");
  const amount = page.locator(".tg-pd-total");
  await expect(amount).toHaveText("$1.20");
  await page.evaluate(() => document.fonts.ready);
  expect(await amount.evaluate((cell) => {
    const row = cell.closest("ol").getBoundingClientRect();
    return cell.getBoundingClientRect().right <= row.right + 1;
  })).toBe(true);
});

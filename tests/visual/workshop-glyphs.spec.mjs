import { expect, test } from "playwright/test";

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`workshop glyphs at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "no-preference" });
      await page.goto(`/iframe.html?id=illustration-workshop-glyphs--sheet-still&globals=theme:${theme}`);
      const figures = page.locator("figure");
      await expect(figures).toHaveCount(12);
      const sizes = await figures.evaluateAll(items => items.map(item =>
        [...item.querySelectorAll("svg")].map(svg => svg.getBoundingClientRect().width)));
      expect(sizes).toEqual(Array(12).fill([96, 48, 24]));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      const motion = page.getByRole("button", { name: "Idle motion" });
      await page.keyboard.press("Tab");
      await expect(motion).toBeFocused();
      await page.keyboard.press("Space");
      await expect(motion).toHaveAttribute("aria-pressed", "true");
      const moving = page.locator("figure svg").filter({ has: page.locator("animate, animateTransform") });
      await expect(moving).toHaveCount(36);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(moving).toHaveCount(0);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(moving).toHaveCount(36);
      await page.keyboard.press("Enter");
      await expect(moving).toHaveCount(0);

      await page.goto(`/iframe.html?id=illustration-workshop-glyphs--shift-handoff&globals=theme:${theme}`);
      await expect(page.locator('[data-slot="card"] svg')).toHaveCount(3);
      await expect(page.getByRole("heading", { name: "No runs yet" })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

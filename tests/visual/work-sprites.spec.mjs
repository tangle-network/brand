import { expect, test } from "playwright/test"

test("every kind of work draws a line icon, never a solid block or a painting", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-sprite--workbench&viewMode=story")
  const icons = page.locator("[data-work-sprite]")
  await expect(icons).toHaveCount(12)
  for (const [mask, image] of await icons.evaluateAll(nodes => nodes.map(node => [getComputedStyle(node).maskImage, getComputedStyle(node).backgroundImage]))) {
    expect(mask).toContain("data:image/svg+xml")
    expect(image).toBe("none")
  }
})

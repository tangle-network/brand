import { expect, test } from "playwright/test"

test("every kind of work draws a line icon, never a solid block or a painting", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-sprite--workbench&viewMode=story")
  const icons = page.locator("[data-work-sprite]")
  await expect(icons).toHaveCount(13)
  for (const [mask, image] of await icons.evaluateAll(nodes => nodes.map(node => [getComputedStyle(node).maskImage, getComputedStyle(node).backgroundImage]))) {
    expect(mask).toContain("data:image/svg+xml")
    expect(image).toBe("none")
  }
  // A name without a rule of its own falls back to the blank page of an unknown file.
  const mask = name => page.locator(`[data-work-sprite=${name}]`).evaluate(node => getComputedStyle(node).maskImage)
  expect(await mask("bulb")).not.toBe(await mask("cabin"))
})

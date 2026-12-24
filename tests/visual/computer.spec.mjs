import { expect, test } from "playwright/test"

test("forty screens fetch only the pictures near the view", async ({ page }) => {
  const asked = new Set()
  page.on("request", request => { if (request.url().includes("?screen=")) asked.add(request.url()) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/iframe.html?id=computer-computer--forty-screens&viewMode=story", { waitUntil: "networkidle" })
  expect(asked.size).toBeGreaterThan(8)
  expect(asked.size).toBeLessThan(30)
  await page.getByRole("tab", { name: "Screen 1", exact: true }).focus()
  await page.keyboard.press("End")
  const last = page.getByRole("tab", { name: "Screen 40" })
  await expect(last).toBeInViewport({ ratio: 0.95 })
  await expect.poll(() => last.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440)
})

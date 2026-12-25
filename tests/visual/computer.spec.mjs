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

test("a frame's button stays under a press while the words beside it change", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/iframe.html?id=computer-computer--who-has-it&viewMode=story")
  const tab = page.locator(".cf-tab").filter({ hasText: "OpenCode is working" })
  const before = await tab.getByRole("button").boundingBox()
  for (const words of ["Reading", "Comparing each row of the spring count with its photograph"]) {
    await tab.locator("em").evaluate((detail, next) => { detail.textContent = next }, words)
    expect(await tab.getByRole("button").boundingBox()).toEqual(before)
  }
})

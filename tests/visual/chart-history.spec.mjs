import { expect, test } from "playwright/test"

for (const theme of ["dark", "light"]) {
  for (const width of [1440, 390]) {
    test(`history gaps, units and controls at ${width} in ${theme}`, async ({ browser, baseURL }) => {
      const page = await browser.newPage({ baseURL, hasTouch: width === 390 })
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      await page.emulateMedia({ reducedMotion: "reduce" })
      for (const chart of ["metricchart", "seriessparkline"]) {
        await page.goto(`/iframe.html?id=primitives-${chart}--live-history&globals=theme:${theme}`)
        // The story play function freezes, resumes, appends, and opens the data.
        const table = page.getByRole("table", { name: "Queue delay readings" })
        await expect(table.getByRole("cell", { name: "6", exact: true })).toBeVisible()
        const image = page.getByRole("img", { name: "Queue delay (ms)" })
        await expect(image.locator("desc")).toContainText("1 unavailable")
        await expect(image.locator("path[fill=none]")).toHaveCount(2)
        await expect(table.getByRole("cell", { name: "0", exact: true })).toBeVisible()
        await expect(table.getByRole("cell", { name: "Unavailable" })).toBeVisible()
        const day = table.getByRole("button", { name: "2026-08-25" })
        if (width === 390) await day.tap()
        else await day.hover()
        const selected = page.getByRole("status")
        await expect(selected).toHaveText("2026-08-25 UTC · 0 ms")
        await day.focus()
        await day.press("Enter")
        await page.getByRole("button", { name: "Append reading" }).click()
        await page.setViewportSize({ width: width === 390 ? 1440 : 390, height: 844 })
        await expect(selected).toHaveText("2026-08-25 UTC · 0 ms")
        await expect(day).toHaveAttribute("aria-pressed", "true")
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
      }
      await page.goto(`/iframe.html?id=primitives-metricchart--load-error&globals=theme:${theme}`)
      await page.getByRole("button", { name: "Retry" }).click()
      await expect(page.getByRole("img", { name: "Queue delay (ms)" })).toBeVisible()
      await page.close()
    })
  }
}

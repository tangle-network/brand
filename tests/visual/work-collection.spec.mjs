import { expect, test } from "playwright/test"

test.use({ video: "on" })

for (const width of [320, 1440]) {
  test(`choose a project, open notes and return to all work at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 760 })
    await page.goto("/iframe.html?id=chat-work-collection--projects&viewMode=story")
    const entries = page.getByRole("list", { name: "Field notes" }).getByRole("listitem")
    const chooser = page.getByRole("combobox", { name: "Filter by project" })
    const select = async name => {
      if (width === 320) {
        await chooser.click()
        await page.getByRole("option", { name }).click()
        await expect(chooser).toBeFocused()
      } else {
        const button = page.getByRole("button", { name })
        await button.focus()
        await page.keyboard.press("Enter")
        await expect(button).toHaveAttribute("aria-pressed", "true")
      }
    }
    await expect(entries).toHaveCount(2)
    await page.evaluate(() => document.fonts.ready)
    await select(/Interviews/)
    await expect(entries).toHaveCount(1)
    await page.getByRole("link", { name: "Read notes" }).click()
    await expect(page).toHaveURL(/#notes$/)
    await select(/All projects/)
    await expect(entries).toHaveCount(2)
    await page.screenshot({ path: testInfo.outputPath("all-projects.png") })
    await page.goto("/iframe.html?id=chat-work-collection--long-names&viewMode=story")
    await chooser.click()
    await page.getByRole("option", { name: /Coastal monitoring/ }).click()
    await expect(entries).toHaveCount(1)
    await expect(entries).toContainText("Coastal monitoring")
    await page.screenshot({ path: testInfo.outputPath("long-project.png") })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.goto("/iframe.html?id=chat-work-collection--loading&viewMode=story")
    await expect(page.getByRole("status", { name: "Loading field notes" })).toBeVisible()
    await expect(page.getByRole("link")).toHaveCount(0)
  })
}

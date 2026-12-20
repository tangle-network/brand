import { readFile } from "node:fs/promises"
import { expect, test } from "playwright/test"

test.use({ video: "on" })

for (const width of [320, 1440]) {
  test(`download a handoff by tapping its title or pressing Enter at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 780 })
    await page.goto("/iframe.html?id=chat-opening-work--download-evidence&viewMode=story")
    const download = page.getByRole("link", { name: "Download interview notes" })
    await expect(download).toHaveAccessibleDescription("interview-notes.txt")
    await page.evaluate(() => document.fonts.ready)
    // A secondary action wraps before it squeezes the title or filename onto two lines.
    for (const label of ["Interview notes", "interview-notes.txt"]) {
      const field = page.getByText(label, { exact: true })
      const fits = await field.evaluate(el => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))
      expect(fits).toBe(true)
    }
    const rect = await download.locator("xpath=ancestor::*[@data-work-handoff]").boundingBox()
    expect(rect.height).toBeGreaterThanOrEqual(44)
    expect(rect.width).toBeGreaterThan(200)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    const files = []
    page.on("download", file => files.push(file))
    await page.getByRole("link", { name: "Read brief" }).click()
    await expect(page).toHaveURL(/#brief$/)
    expect(files).toHaveLength(0)
    await download.focus()
    await page.screenshot({ path: testInfo.outputPath("handoff.png") })
    const [first] = await Promise.all([page.waitForEvent("download"), page.keyboard.press("Enter")])
    expect(first.suggestedFilename()).toBe("interview-notes.txt")
    const title = await page.getByText("Launch brief", { exact: true }).first().boundingBox()
    const [second] = await Promise.all([page.waitForEvent("download"), page.mouse.click(title.x + 12, title.y + 10)])
    expect(second.suggestedFilename()).toBe("launch-brief.md")
    const content = await readFile(await first.path(), "utf8")
    expect(content).toBe(await page.locator("#brief p").textContent())
    expect(await readFile(await second.path(), "utf8")).toBe("# Launch\n\n" + content)
    expect(files).toHaveLength(2)
  })
}

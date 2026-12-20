import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
test.use({ video: media ? "on" : "off" })
for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Account menu at ${width} in ${theme}`, () => {
      const phone = width === 390
      const viewport = { width, height: phone ? 844 : 900 }
      const record = media && !phone && theme === "dark"
      test.use({ viewport, colorScheme: theme })
      test("changes theme in place and reaches a nested destination by keyboard", async ({ page, context }) => {
        await page.goto(`/iframe.html?id=chat-account-menu--${theme}-${phone ? "phone" : "desktop"}&viewMode=story`)
        const account = page.getByRole("menu", { name: "Account for Rowan Vale" })
        await expect(account).toBeVisible()
        await expect(account.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "82.4")
        const chosen = theme === "dark" ? "Dark" : "Light"
        const next = chosen === "Dark" ? "Light" : "Dark"
        await expect(account.getByRole("menuitemradio", { name: chosen })).toBeChecked()
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `account-${theme}-${width}.png`) })
        }
        await account.getByRole("menuitemradio", { name: next }).click()
        await expect(page.locator("html")).toHaveAttribute("data-theme", next.toLowerCase())
        await expect(account.getByRole("menuitemradio", { name: next })).toBeChecked()
        await account.getByRole("menuitem", { name: /Look/ }).focus()
        await page.keyboard.press("ArrowRight")
        const ink = page.getByRole("menuitemradio", { name: "Ink" })
        await page.keyboard.press("ArrowDown")
        await expect(ink).toBeFocused()
        await page.keyboard.press("Enter")
        const expected = next === "Light" ? "ink-light" : "ink"
        await expect(page.locator("html")).toHaveAttribute("data-theme", expected)
        // A returning reader gets the saved look even with hydration held.
        const holdScripts = route => route.abort()
        await page.route("**/*.js", holdScripts)
        await page.reload({ waitUntil: "domcontentloaded" })
        await expect(page.locator("html")).toHaveAttribute("data-theme", expected)
        await page.unroute("**/*.js", holdScripts)
        await page.reload()
        await expect(account).toBeVisible()
        await expect(page.locator("html")).toHaveAttribute("data-theme", expected)
        await expect(account.getByRole("menuitem", { name: /Look.*ink/i })).toBeVisible()
        const help = account.getByRole("menuitem", { name: "Help" })
        await help.focus()
        await page.keyboard.press("ArrowRight")
        const guide = page.getByRole("menuitem", { name: /Guide.*Workspace/ })
        await expect(guide).toBeFocused()
        const box = await guide.boundingBox()
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
        await page.keyboard.press("Enter")
        await expect(page.getByRole("status")).toHaveText("Workspace guide")
        await expect(page.getByRole("button", { name: /Rowan Vale/ })).toBeFocused()
        if (record) {
          const video = page.video()
          await context.close()
          await video.saveAs(path.join(media, "account.webm"))
        }
      })
    })
  }
}

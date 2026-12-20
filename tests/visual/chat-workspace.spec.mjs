import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Workspace at ${width} in ${theme}`, () => {
      const phone = width === 390
      const viewport = { width, height: phone ? 844 : 900 }
      const record = media && phone && theme === "light"
      test.use({ viewport, hasTouch: phone, isMobile: phone, colorScheme: theme, video: record ? { mode: "on", size: viewport } : "off" })
      test("opens the sidebar, returns to a draft and sends a suggestion", async ({ page, context }) => {
        await page.goto(`/iframe.html?id=chat-workspace--${theme}-${phone ? "phone" : "desktop"}&viewMode=story`)
        const message = page.getByRole("textbox", { name: "Message" })
        await expect(message).toBeVisible()
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `workspace-${theme}-${width}.png`) })
        }
        if (record) await page.waitForTimeout(700)
        if (phone) await page.getByRole("button", { name: "Open sidebar" }).click()
        const account = page.getByRole("button", { name: /Rowan Vale/ })
        await account.click()
        await expect(page.getByRole("menu", { name: "Account for Rowan Vale" })).toBeVisible()
        if (record) await page.waitForTimeout(700)
        await page.keyboard.press("Escape")
        await expect(account).toBeFocused()
        if (phone) await page.keyboard.press("Escape")
        await page.getByRole("button", { name: /Continue the field report/ }).click()
        await expect(message).toBeFocused()
        await expect(message).toHaveValue(/compare the latest samples/)
        await page.getByRole("button", { name: "Send message" }).click()
        await expect(page.getByRole("button", { name: "Stop", exact: true })).toBeVisible()
        if (record) {
          await page.waitForTimeout(900)
          const video = page.video()
          await context.close()
          await video.saveAs(path.join(media, "workspace.webm"))
        }
      })
    })
  }
}

import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Composer at ${width} in ${theme}`, () => {
      const phone = width === 390
      test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
      test("attaches a recent file, chooses an older model, sets effort and stops work", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-composer--${theme}-${phone ? "phone" : "desktop"}&viewMode=story`)
        const send = page.getByRole("button", { name: "Send message" })
        await expect(send).toBeDisabled()
        if (phone) {
          const field = await page.getByRole("textbox", { name: "Message" }).boundingBox()
          expect(field.height).toBeLessThan(44)
          const strip = await page.locator(".tc-running").boundingBox()
          expect(strip.height).toBeLessThan(96)
        }
        await page.getByRole("button", { name: "Add to chat" }).click()
        await page.getByRole("menuitem", { name: /notes.md/ }).click()
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Remove notes.md" }).click()
        await expect(send).toBeDisabled()
        const control = page.getByRole("button", { name: /^Agent Scout, model/ })
        await control.click()
        const dialog = page.getByRole("dialog", { name: "Agent, model and thinking" })
        await expect(dialog).toBeVisible()
        await dialog.getByRole("button", { name: "Model Atlas" }).click()
        const older = page.getByRole("menuitem", { name: "Older models" })
        await older.focus()
        await page.keyboard.press("ArrowRight")
        const model = page.getByRole("menuitemradio", { name: /Atlas 1/ })
        await expect(model).toBeFocused()
        await page.keyboard.press("Enter")
        await expect(dialog.getByRole("button", { name: "Model Atlas 1" })).toBeVisible()
        const slider = dialog.getByRole("slider", { name: "Thinking" })
        await slider.focus()
        await page.keyboard.press("End")
        await expect(slider).toHaveAttribute("aria-valuetext", "Extra")
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `composer-settings-${theme}-${width}.png`) })
        }
        await page.keyboard.press("Escape")
        await expect(control).toBeFocused()
        await page.getByRole("button", { name: /Summarize yesterday/ }).click()
        const message = page.getByRole("textbox", { name: "Message" })
        await expect(message).toBeFocused()
        await message.press("Shift+Enter")
        await expect(send).toBeEnabled()
        await message.press("Enter")
        await expect(page.getByRole("status")).toHaveText("Scout is working")
        await message.fill("Follow up")
        await page.getByRole("button", { name: "Stop" }).click()
        await expect(message).toHaveValue("Follow up")
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Open the play" }).click()
        await expect(page.getByRole("status")).toHaveText(/latest samples/)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      })
    })
  }
}

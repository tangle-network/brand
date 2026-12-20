import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
test.use({ video: media ? "on" : "off" })
for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Workspace at ${width} in ${theme}`, () => {
      const phone = width === 390
      const viewport = { width, height: phone ? 844 : 900 }
      const record = media && phone && theme === "light"
      test.use({ viewport, hasTouch: phone, isMobile: phone, colorScheme: theme })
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
        const agentRow = page.getByRole("button", { name: "Claude Code", exact: true })
        await expect(agentRow.locator('[data-product-mark="claude-code"]')).toBeVisible()
        const account = page.getByRole("button", { name: /Rowan Vale/ })
        await account.click()
        await expect(page.getByRole("menu", { name: "Account for Rowan Vale" })).toBeVisible()
        if (record) await page.waitForTimeout(700)
        await page.keyboard.press("Escape")
        await expect(account).toBeFocused()
        if (phone) await page.keyboard.press("Escape")
        if (record) {
          await page.getByRole("button", { name: /^Agent OpenCode/ }).click()
          await page.waitForTimeout(600)
          await page.getByRole("radio", { name: "Codex", exact: true }).click()
          await expect(page.getByRole("button", { name: "Model GPT-5.2", exact: true })).toBeVisible()
          await page.waitForTimeout(600)
          await page.keyboard.press("Escape")
          await page.getByRole("button", { name: "Add to chat" }).click()
          await page.getByRole("menuitem", { name: /notes.md/ }).click()
          await page.waitForTimeout(600)
        }
        await page.getByRole("button", { name: /Review the changes/ }).click()
        await expect(message).toBeFocused()
        await expect(message).toHaveValue(/field report on GitHub/)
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

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test.describe(`Saved draft at ${width} in ${theme}`, () => {
    const phone = width === 390
    test.use({ viewport: { width, height: phone ? 844 : 900 }, hasTouch: phone, colorScheme: theme })
    for (const failUpload of [false, true]) test(`revises attachments and model, then returns to the queued draft (upload retry: ${failUpload})`, async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-workspace--saved-draft&globals=theme:${theme}&args=failFirstUpload:${failUpload}`)
      const input = page.getByRole("textbox", { name: "Message" })
      await expect(input).toHaveValue("Resume the habitat survey.")
      await page.getByRole("button", { name: "Remove survey.csv" }).click()
      const attach = page.getByRole("button", { name: "Add to chat" })
      if (phone) await attach.tap()
      else await attach.press("Enter")
      await page.getByRole("menuitem", { name: /notes.md/ }).press("Enter")
      // The attach menu hands focus back to its button a moment after it closes.
      // A menu opened before that loses focus and closes again.
      if (!phone) await expect(attach).toBeFocused()
      if (failUpload) {
        await expect(page.getByRole("button", { name: "Send message" })).toBeDisabled()
        await page.getByRole("button", { name: "Retry", exact: true }).press("Enter")
      }
      const model = page.getByRole("button", { name: "Model GLM 5.3", exact: true })
      const older = page.getByRole("menuitem", { name: "Older models" })
      const choice = page.getByRole("menuitemradio", { name: /GPT-4.1 mini/ })
      if (phone) {
        await page.getByRole("button", { name: /^Agent OpenCode/ }).tap()
        await model.tap()
        await older.tap()
        await choice.tap()
        await expect(page.getByRole("button", { name: "Model GPT-4.1 mini" })).toBeFocused()
        await page.keyboard.press("Escape")
        await expect(page.getByRole("button", { name: /^Agent OpenCode/ })).toBeFocused()
      } else {
        await page.getByRole("button", { name: /^Agent OpenCode/ }).press("Enter")
        await model.press("Enter")
        await older.press("ArrowLeft")
        await choice.press("Enter")
        await page.keyboard.press("Escape")
      }
      await expect(input).toHaveValue("Resume the habitat survey.")
      await input.press("Enter")
      await input.fill("Compare the next site.")
      await page.getByRole("button", { name: "Stop", exact: true }).click()
      for (const label of ["Habitat survey", "New chat"]) {
        if (phone) await page.getByRole("button", { name: "Open sidebar" }).tap()
        await page.getByRole("navigation").getByRole("button", { name: new RegExp(`^${label}`) }).click()
      }
      await expect(input).toHaveValue("Compare the next site.")
      if (media) await page.screenshot({ path: path.join(media, `saved-${theme}-${width}-${failUpload ? "retry" : "ready"}.png`) })
    })
  })
}

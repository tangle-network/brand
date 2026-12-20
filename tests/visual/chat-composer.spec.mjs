import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
const mark = (parent, id) => parent.locator(`[data-product-mark="${id}"]`)

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Composer at ${width} in ${theme}`, () => {
      const phone = width === 390
      const suffix = `${theme}-${phone ? "phone" : "desktop"}`
      test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
      test("chooses an agent, model and effort, attaches a file and stops work", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-composer--${suffix}&viewMode=story`)
        const send = page.getByRole("button", { name: "Send message" })
        await expect(send).toBeDisabled()
        const running = page.locator(".tc-running")
        for (const agent of ["opencode", "codex", "claude-code"]) {
          await expect(mark(running, agent)).toBeVisible()
        }
        if (phone) {
          await expect(running.getByText("12:41 · $0.31 / $2.00", { exact: true })).toBeVisible()
          expect((await running.boundingBox()).height).toBeLessThan(96)
        }
        await page.getByRole("button", { name: "Add to chat" }).click()
        await page.getByRole("menuitem", { name: /notes.md/ }).click()
        await expect(send).toBeEnabled()
        await page.getByLabel("Upload a file").setInputFiles({ name: "survey.csv", mimeType: "text/csv", buffer: Buffer.from("habitat,count") })
        await page.getByRole("button", { name: "Remove notes.md" }).click()
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Remove survey.csv" }).click()
        await expect(send).toBeDisabled()

        const agentTrigger = page.getByRole("button", { name: /^Agent OpenCode/ })
        await expect(mark(agentTrigger, "opencode")).toBeVisible()
        await agentTrigger.click()
        const codex = page.getByRole("radio", { name: "Codex", exact: true })
        await expect(mark(codex, "codex")).toBeVisible()
        await codex.click()
        await expect(codex).toHaveAttribute("aria-checked", "true")
        await codex.press("Home")
        await expect(page.getByRole("radio", { name: "OpenCode" })).toHaveAttribute("aria-checked", "true")
        if (!phone) await page.keyboard.press("Escape")

        await page.getByRole("button", { name: "Model GLM 5.3", exact: true }).click()
        await expect(mark(page.getByRole("menuitemradio", { name: "GPT-5.2" }), "openai")).toBeVisible()
        await expect(mark(page.getByRole("menuitemradio", { name: "Claude Sonnet 4.5" }), "anthropic")).toBeVisible()
        if (media) {
          await mkdir(media, { recursive: true })
          await page.screenshot({ path: path.join(media, `composer-models-${theme}-${width}.png`) })
        }
        const older = page.getByRole("menuitem", { name: "Older models" })
        await older.focus()
        await page.keyboard.press("ArrowRight")
        const model = page.getByRole("menuitemradio", { name: /GPT-4.1 mini/ })
        await expect(model).toBeFocused()
        await page.keyboard.press("Enter")
        await expect(page.getByRole("button", { name: "Model GPT-4.1 mini", exact: true })).toBeVisible()
        if (!phone) await page.getByRole("button", { name: "Thinking Standard" }).click()
        const slider = page.getByRole("slider", { name: "Thinking" })
        await slider.focus()
        await page.keyboard.press("End")
        await expect(slider).toHaveAttribute("aria-valuetext", "Extra")
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `composer-settings-${theme}-${width}.png`) })
        }
        await page.keyboard.press("Escape")
        await expect(phone ? agentTrigger : page.getByRole("button", { name: "Thinking Extra" })).toBeFocused()
        const suggestion = page.getByRole("button", { name: /Summarize yesterday/ })
        await expect(mark(suggestion, "google-drive")).toBeVisible()
        await suggestion.click()
        const message = page.getByRole("textbox", { name: "Message" })
        await expect(message).toBeFocused()
        await message.press("Shift+Enter")
        await expect(send).toBeEnabled()
        await message.press("Enter")
        await expect(page.getByRole("status")).toHaveText("OpenCode is working")
        await message.fill("Follow up")
        await page.getByRole("button", { name: "Stop" }).click()
        await expect(message).toHaveValue("Follow up")
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Open the play" }).click()
        await expect(page.getByRole("status")).toHaveText(/latest samples/)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      })

      test("resumes a working turn with grouped settings and a file ticket", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-composer--resumed-${suffix}&viewMode=story`)
        const stop = page.getByRole("button", { name: "Stop" })
        const ticket = page.getByRole("button", { name: "Remove survey-notes.md" })
        await expect(stop).toBeVisible()
        await expect(ticket).toBeVisible()
        await expect(page.locator(".tc-composer")).toHaveAttribute("data-motion", "orbit")
        await expect(page.locator(".tc-running")).toHaveAttribute("data-motion", "orbit")
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `composer-resumed-${theme}-${width}.png`) })
        }
        await page.getByRole("button", { name: /^Agent OpenCode/ }).click()
        await expect(page.getByRole("slider", { name: "Thinking" })).toBeVisible()
        await page.keyboard.press("Escape")
        await stop.click()
        const send = page.getByRole("button", { name: "Send message" })
        await expect(send).toBeEnabled()
        await ticket.click()
        await expect(send).toBeDisabled()
      })
    })
  }
}

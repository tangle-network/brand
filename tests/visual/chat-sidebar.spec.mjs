import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
test.use({ video: media ? "on" : "off" })

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Chat sidebar at ${width} in ${theme}`, () => {
      const phone = width === 390
      const viewport = { width, height: phone ? 844 : 900 }
      const record = media && !phone && theme === "dark"
      test.use({ viewport, isMobile: phone, hasTouch: phone, colorScheme: theme })

      test("keeps section and row labels aligned through selection and collapse", async ({ page, context }) => {
        const suffix = phone ? "phone" : "desktop"
        await page.goto(`/iframe.html?id=chat-sidebar--${theme}-${suffix}&viewMode=story`)
        const section = page.getByRole("button", { name: /Recents/ })
        const recent = page.getByRole("button", { name: /Field observations/ })
        const running = page.getByRole("button", { name: /Trail survey/ })
        await expect(recent).toBeVisible()
        await expect(recent).toHaveAttribute("data-selection-tone", "warm")
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
        await page.evaluate(() => document.fonts.ready)
        const bounds = await Promise.all(["Recents", "Field observations", "Sort the archive", "New chat"].map(
          text => page.getByRole("complementary").getByText(text, { exact: true }).boundingBox()
        ))
        for (const box of bounds) expect(box.x).toBeCloseTo(bounds[0].x, 1)
        expect((await recent.boundingBox()).height).toBe(40)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        if (media) {
          await mkdir(media, { recursive: true })
          await page.screenshot({ path: path.join(media, `sidebar-${theme}-${width}.png`) })
        }
        const agent = page.getByRole("button", { name: "Claude Code", exact: true })
        await expect(agent.locator('[data-product-mark="claude-code"]')).toBeVisible()
        await agent.click()
        await expect(agent).toHaveAttribute("aria-current", "page")
        if (record) await page.waitForTimeout(900)
        await section.focus()
        await page.keyboard.press("Enter")
        await expect(section).toHaveAttribute("aria-expanded", "false")
        await expect(running).toBeHidden()
        await expect(page.getByRole("link", { name: "History", exact: true })).toHaveAttribute("href", "#history")
        await expect(page.getByRole("link", { name: "All chats" })).toHaveAttribute("href", "#history")
        if (record) await page.waitForTimeout(700)
        await page.keyboard.press("Space")
        await expect(running).toBeVisible()
        await running.click()
        if (!phone) await expect(page.getByRole("heading", { name: "Trail survey" })).toBeVisible()
        if (record) {
          await page.waitForTimeout(900)
          const video = page.video()
          await context.close()
          await video.saveAs(path.join(media, "sidebar.webm"))
        }
      })

      test("selects an agent in a neutral rail", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-sidebar--neutral-${theme}-${phone ? "phone" : "desktop"}&viewMode=story`)
        const agent = page.getByRole("button", { name: "Codex", exact: true })
        await agent.focus()
        await page.keyboard.press("Enter")
        await expect(agent).toHaveAttribute("aria-current", "page")
        await expect(agent).toHaveAttribute("data-selection-tone", "neutral")
      })
    })
  }
}

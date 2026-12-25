import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Product marks at ${width} in ${theme}`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme })

      test("loads the artwork for every product in its fixed box", async ({ page }) => {
        await page.goto(`/iframe.html?id=primitives-productmark--catalog&viewMode=story&globals=theme:${theme}`)
        await expect(page.getByRole("heading", { name: "Connected apps" })).toBeVisible()
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
        const marks = page.locator("#storybook-root [data-product-mark]")
        expect(await marks.count()).toBe(await page.locator("#storybook-root li").count())
        const broken = await marks.evaluateAll(async nodes => {
          const failures = await Promise.all(nodes.map(async node => {
            const id = node.getAttribute("data-product-mark")
            const box = node.getBoundingClientRect()
            if (box.width !== 24 || box.height !== 24 || id === "fallback") return id
            const image = node.querySelector("img") ?? new Image()
            if (!image.src) {
              const mask = getComputedStyle(node).maskImage.match(/^url\(["']?(.*?)["']?\)$/)
              if (!mask) return id
              image.src = mask[1]
            }
            try {
              await image.decode()
              return image.naturalWidth && image.naturalHeight ? null : id
            } catch {
              return id
            }
          }))
          return failures.filter(Boolean)
        })
        expect(broken).toEqual([])
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ fullPage: true, path: path.join(media, `product-marks-${theme}-${width}.png`) })
        }
      })

      test("opens the harness panel using the shared catalog artwork", async ({ page }) => {
        await page.goto(`/iframe.html?id=marketing-harness-showcase--showcase&viewMode=story&globals=theme:${theme}`)
        const tiles = page.locator(".mk-harness-grid button.mk-harness")
        await expect(tiles).toHaveCount(21)
        await expect(tiles.locator("[data-product-mark]")).toHaveCount(21)
        await expect(tiles.locator('[data-product-mark="fallback"]')).toHaveCount(0)
        await expect(tiles.locator('[data-product-mark="goose"]')).toHaveCount(1)
        await expect(tiles.locator("code")).toHaveCount(21)
        const cursor = page.getByRole("button", { name: /Cursor/i })
        await cursor.click()
        await expect(page.getByRole("region", { name: "Cursor" })).toBeVisible()
        await cursor.press("Escape")
        await expect(cursor).toHaveAttribute("aria-expanded", "false")
        await expect(cursor).toBeFocused()
      })
    })
  }
}

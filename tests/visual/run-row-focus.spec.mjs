import { expect, test } from "playwright/test"

// The collapsed RunRowShell trigger must show a keyboard focus indicator the
// user can see: the row clips overflow, so the shared ring draws inside the
// trigger. A computed outline once passed while invisible, so this spec diffs
// the rendered row region — byte-identical at rest twice, different once
// keyboard focus lands — and proves Enter still toggles.

const VIEWPORTS = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } }

test.describe("Opening a tool in the transcript", () => {
  test.use({ hasTouch: true })
  for (const input of ["click", "tap", "Enter"]) {
    test(`keeps the reader on the opening row with ${input}`, async ({ page }) => {
      await page.setViewportSize(input === "tap" ? VIEWPORTS.phone : { width: 1280, height: 530 })
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto("/iframe.html?id=chat-agenttimeline--full-transcript&viewMode=story")
      const row = page.getByRole("button", { name: /^Write.*batch-writer\.jitter/ })
      await expect(row).toBeInViewport({ ratio: 1 })
      await page.evaluate(() => document.fonts.ready)
      const gap = () => row.evaluate(el => {
        const pane = el.closest(".overflow-y-auto")
        return pane.scrollHeight - pane.scrollTop - pane.clientHeight
      })
      await expect.poll(gap).toBeLessThan(2)
      const top = (await row.boundingBox()).y
      if (input === "Enter") await row.press(input)
      else await row[input]()
      await expect(row).toHaveAttribute("aria-expanded", "true")
      await expect(page.getByRole("button", { name: "Scroll to bottom" })).toBeVisible()
      expect(await gap()).toBeGreaterThan(40)
      expect(Math.abs((await row.boundingBox()).y - top)).toBeLessThan(2)
      await page.getByRole("button", { name: "Scroll to bottom" }).click()
      await expect.poll(gap).toBeLessThan(2)
    })
  }
})

for (const theme of ["dark", "light"]) {
  for (const [viewport, size] of Object.entries(VIEWPORTS)) {
    test(`collapsed run-row trigger shows visible keyboard focus, ${theme} ${viewport}`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
      await page.goto(`/iframe.html?id=run-inlinethinkingitem--complete&viewMode=story&globals=theme:${theme}`, { waitUntil: "load" })
      const row = page.locator('[data-run-row]').first()
      const trigger = row.locator("button").first()
      await expect(trigger).toBeVisible()
      await expect(row).toHaveAttribute("data-state", "closed")
      const rest = await row.screenshot()
      expect((await row.screenshot()).equals(rest), "story is static at rest").toBe(true)
      await page.keyboard.press("Tab")
      expect(
        await page.evaluate((node) => document.activeElement === node, await trigger.elementHandle()),
        "Tab reaches the collapsed trigger",
      ).toBe(true)
      expect(!(await row.screenshot()).equals(rest), "keyboard focus visibly changes the row").toBe(true)
      await page.keyboard.press("Enter")
      await expect(row).toHaveAttribute("data-state", "open")
      await page.keyboard.press("Enter")
      await expect(row).toHaveAttribute("data-state", "closed")
    })
  }
}

test("a phone keeps the folded title and duration inside the row and opens its full title", async ({ page }) => {
  await page.setViewportSize(VIEWPORTS.phone)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/iframe.html?id=chat-agenttimeline--folded-steps&viewMode=story", { waitUntil: "load" })
  const title = page.getByText(/^Read the commission, reviewed/)
  const header = page.getByRole("button", { name: /^Read the commission, reviewed/ })
  const duration = header.locator("[data-run-row-duration]")
  await expect(title).toBeVisible()
  await header.hover()
  await expect(duration).toHaveCSS("opacity", "1")
  const fits = () => header.evaluate(el => el.scrollWidth <= el.clientWidth + 1)
  expect(await fits()).toBe(true)
  expect(await title.evaluate(el => el.clientHeight <= 2 * parseFloat(getComputedStyle(el).lineHeight) + 1)).toBe(true)
  await header.click()
  await expect(header).toHaveAttribute("aria-expanded", "true")
  expect(await fits()).toBe(true)
  expect(await title.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true)
})

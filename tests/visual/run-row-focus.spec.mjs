import { expect, test } from "playwright/test"

// Check the rendered pixels too. An outline clipped by the row once passed a computed style check.

const VIEWPORTS = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } }

test.describe("Opening a tool in the transcript", () => {
  test.use({ hasTouch: true })
  test("shows the test file in a narrow shell row and keeps the exact invocation on tap", async ({ page }) => {
    await page.setViewportSize(VIEWPORTS.phone)
    await page.goto("/iframe.html?id=chat-agenttimeline--full-transcript&viewMode=story")
    const row = page.getByRole("button", { name: /^Shell.*batch-writer\.jitter/ }).first()
    const command = "pnpm vitest run src/batch-writer.jitter.test.ts"
    const label = row.getByText(command, { exact: true })
    await expect(label).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    expect(await label.evaluate(el => {
      const lines = Math.round(el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))
      return lines === 2 && el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1
    })).toBe(true)
    await row.tap()
    const detail = page.getByTestId("command-preview").filter({ hasText: "exit 1" }).first()
    await expect(detail.locator("code").first()).toHaveText('/bin/bash -lc "' + command + '"')
    await expect(detail).toContainText("Cannot find module")
  })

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
      const slot = row.locator(":scope > span").filter({ has: page.locator("[data-run-row-glyph]") })
      await expect(slot).toHaveCSS("outline-style", input === "Enter" ? "solid" : "none")
      await expect(row).toHaveCSS("outline-style", "none")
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
      const slot = trigger.locator(":scope > span").filter({ has: page.locator("[data-run-row-glyph]") })
      await expect(slot).toHaveCSS("outline-width", "2px")
      await expect(trigger).toHaveCSS("outline-style", "none")
      await page.keyboard.press("Enter")
      await expect(row).toHaveAttribute("data-state", "open")
      await expect(slot).toHaveCSS("outline-width", "2px")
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

for (const theme of ["dark", "light"]) {
  for (const [viewport, size] of Object.entries(VIEWPORTS)) {
    test(`two thoughts and live file output at reading size, ${theme} ${viewport}`, async ({ page }) => {
      await page.setViewportSize(size)
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(`/iframe.html?id=chat-agenttimeline--two-thoughts&viewMode=story&globals=theme:${theme}`)
      const first = page.locator(".tangle-thinking-row").first()
      const second = page.locator(".tangle-thinking-row").last()
      await expect(first).toHaveAttribute("data-state", "closed")
      await expect(second).toHaveAttribute("data-state", "open")
      await page.keyboard.press("Tab")
      await page.keyboard.press("Enter")
      await expect(first).toHaveAttribute("data-state", "open")
      await expect(second).toHaveAttribute("data-state", "open")
      const prose = page.locator('[data-timeline-step="prose"] p')
      const bodySize = await prose.evaluate(el => getComputedStyle(el).fontSize)
      await expect(second.locator("p")).toHaveCSS("font-size", bodySize)
      const code = page.locator("#storybook-root pre code")
      await expect(code).toContainText('return hour < 6')
      expect(await code.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(15)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width)
      const orbit = second.locator(".tangle-run-icon")
      expect(await orbit.evaluate(el => getComputedStyle(el, "::after").animationName)).toBe("none")
    })
  }
}

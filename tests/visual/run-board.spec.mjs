import { expect, test } from "playwright/test"

async function open(page, id, theme) {
  await page.goto(`/iframe.html?id=story-run--${id}&viewMode=story&globals=theme:${theme}`)
  await page.locator(".sr-wire-core").first().waitFor({ state: "attached" })
  await page.evaluate(() => document.fonts.ready)
}

// Compare painted path endpoints and button edges in screen coordinates. A
// correct path in its own viewBox may still miss the card after CSS scaling.
async function midpointError(page) {
  return page.locator(".sr-fan").evaluate(board => {
    const ticket = board.querySelector("[data-ticket]").getBoundingClientRect()
    const narrow = board.clientWidth < 640
    const wires = [...board.querySelectorAll("[data-run-wire]")]
    if (!wires.length) return Infinity
    return Math.max(...wires.map(wire => {
      const card = board.querySelector(`[data-run-slot="${CSS.escape(wire.dataset.runWire)}"] .sr-card`).getBoundingClientRect()
      const path = wire.querySelector(".sr-wire-core")
      const ctm = path.getScreenCTM()
      const start = path.getPointAtLength(0).matrixTransform(ctm)
      const end = path.getPointAtLength(path.getTotalLength()).matrixTransform(ctm)
      return Math.max(Math.hypot(start.x - ticket.left - ticket.width / 2, start.y - ticket.bottom),
        Math.hypot(end.x - (narrow ? card.left : card.left + card.width / 2),
          end.y - (narrow ? card.top + card.height / 2 : card.top)))
    }))
  })
}

for (const theme of ["dark", "light"]) {
  test(`run wires meet both edge midpoints through resize and scroll in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
    await open(page, "board-twelve", theme)
    for (const width of [1440, 1024, 672, 671, 390]) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => midpointError(page)).toBeLessThan(1)
      if (width === 1024) {
        const first = await page.locator("[data-run-wire]").first().getAttribute("data-run-wire")
        await page.locator(".sr-fan-row").evaluate(el => { el.scrollLeft = el.scrollWidth })
        await expect(page.locator(`[data-run-wire="${first}"]`)).toHaveCount(0)
        await expect.poll(() => midpointError(page)).toBeLessThan(1)
      }
    }
    await page.locator(".sr-fan").evaluate(el => { el.style.transform = "scale(.85)" })
    await expect.poll(() => midpointError(page)).toBeLessThan(1)
  })

  test(`packing list goes from waiting through two working frames to evidence in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: theme === "light" ? 390 : 1440, height: 900 })
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "no-preference" })
    await open(page, "packing-list", theme)
    const board = page.locator(".sr-demo")
    await expect(board).toHaveAttribute("data-frame", "0")
    await expect(board).toHaveAttribute("data-frame", "1")
    const pulse = page.locator(".sr-wire-pulse")
    const offset = await pulse.evaluate(el => getComputedStyle(el).strokeDashoffset)
    await expect.poll(() => pulse.evaluate(el => getComputedStyle(el).strokeDashoffset)).not.toBe(offset)
    await expect(board).toHaveAttribute("data-frame", "2")
    await expect(board).toHaveAttribute("data-frame", "3")
    await expect(pulse).toHaveCount(0)
    await expect(page.getByRole("heading", { name: "12 of 12" })).toBeVisible()
    await page.getByRole("link", { name: "View the diff" }).click()
    // The run record shows its patch through the shared file changes view, which draws the + in its own gutter.
    await expect(page.locator(".sr-out-patch")).toContainText("total,48")
  })
}

test("a chosen wire keeps its colour at rest and reduced motion stops each moving light", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await open(page, "ink", "dark")
  const wire = page.locator(".sr-wire-core").first()
  const pulse = page.locator(".sr-wire-pulse").first()
  const before = await wire.evaluate(el => getComputedStyle(el).stroke)
  await expect(pulse).toHaveCSS("animation-duration", "2.4s")
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(wire).toHaveCSS("stroke", before)
  await expect(pulse).toHaveCSS("animation-name", "none")
  await expect(page.locator(".sr-lamp")).toHaveCSS("animation-name", "none")
  await page.keyboard.press("Tab")
  await expect(page.locator(".sr-card").first()).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.locator(".sr-card").first()).toHaveAttribute("aria-pressed", "true")
  await open(page, "interrupted", "dark")
  const custom = page.locator('[data-run-wire="approval"] .sr-wire-core')
  await expect(custom).toHaveCSS("filter", "none")
  expect(await custom.evaluate(el => getComputedStyle(el).stroke)).not.toBe(before)
})

for (const theme of ["dark", "light"]) {
  test(`all six observed states have a readable checkpoint in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      for (const [status, label] of Object.entries({
        waiting: "Waiting", running: "Running", "needs-you": "Needs you", passed: "Passed", failed: "Failed", stopped: "Stopped",
      })) {
        await page.goto(`/iframe.html?id=story-run--checkpoint&args=status:${status}&globals=theme:${theme}`)
        await expect(page.locator(".sr-card-state")).toHaveText(label)
        await expect(page.locator(".sr-tl-who small")).toContainText(label)
        await expect(page.locator(".sr-out-row")).toHaveAttribute("data-outcome", status)
        const ink = await page.locator(".sr-card-state").evaluate(el => getComputedStyle(el).color)
        await expect(page.locator(".sr-tl-who small > span").first()).toHaveCSS("color", ink)
        await expect(page.locator(".sr-out-state, .sr-out-verdict [data-verdict]")).toHaveCSS("color", ink)
        if (status === "running") {
          await page.emulateMedia({ reducedMotion: "no-preference" })
          await expect(page.locator(".sr-wire-pulse")).toHaveCSS("animation-duration", "0.8s")
          await page.emulateMedia({ reducedMotion: "reduce" })
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
    }
  })
}

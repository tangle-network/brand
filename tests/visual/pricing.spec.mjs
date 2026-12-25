import { expect, test } from "playwright/test"

// A translucent edge is painted over the field, which is itself a wash on
// the card. Check those colours in the browser in both colour schemes.
function fieldContrast(input) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const paint = (color) => {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (channel) => {
      const n = channel / 255
      return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
  }
  const ratio = (a, b) => Math.max(a, b) / Math.min(a, b)
  const style = getComputedStyle(input)
  const cardColor = getComputedStyle(input.closest('[data-slot="card"]')).backgroundColor
  const card = paint(cardColor)
  const fill = paint(style.backgroundColor)
  const edge = paint(style.borderTopColor)
  paint(cardColor)
  paint(style.backgroundColor)
  const placeholder = paint(getComputedStyle(input, "::placeholder").color)
  return { fill: ratio(fill, card), ink: ratio(placeholder, fill), edge: ratio(edge, card) }
}

async function openStory(page, story, theme) {
  await page.goto(`/iframe.html?id=primitives-pricing--${story}&viewMode=story&globals=theme:${theme}`)
  await page.getByRole("radiogroup", { name: "Cores" }).waitFor()
  await page.evaluate(() => document.fonts.ready)
}

async function checkScale(page, height, font) {
  const measurements = await page.locator("[data-field-size]").evaluateAll((fields) => fields.map((field) => {
    const label = field.querySelector("label")
    const control = document.getElementById(label.htmlFor)
    const parts = [label, control, ...field.querySelectorAll('output, [role="radio"]')]
    return {
      label: label.textContent,
      height: control.getBoundingClientRect().height,
      fonts: [...new Set(parts.map((part) => getComputedStyle(part).fontSize))],
    }
  }))
  expect(measurements).toHaveLength(5)
  for (const item of measurements) {
    expect(item.height, item.label).toBe(height)
    expect(item.fonts, item.label).toEqual([font])
  }
  const row = await page.getByRole("radiogroup").evaluate((group) => {
    const track = group.getBoundingClientRect()
    const options = [...group.querySelectorAll('[role="radio"]')]
    const [a, b] = options.map((button) => button.getBoundingClientRect())
    return {
      fills: options.map((button) => getComputedStyle(button, "::before").backgroundColor),
      inset: Math.max(a.left - track.left, track.right - b.right),
      gap: b.left - a.right,
      difference: Math.abs(a.width - b.width),
      unused: group.parentElement.clientWidth - track.width,
    }
  })
  expect(row.fills[0], "the selected option has a visible thumb").not.toBe(row.fills[1])
  expect(row.inset).toBeLessThanOrEqual(4)
  expect(row.gap).toBeCloseTo(4)
  return row
}

for (const width of [1440, 390, 320]) {
  const phone = width < 500
  test.describe(`Pricing at ${width}px`, () => {
    test.use({ viewport: { width, height: 844 }, hasTouch: phone, isMobile: phone, reducedMotion: "reduce" })

    test("filled choices share the row equally at the large scale", async ({ page }) => {
      await openStory(page, "full-width", "light")
      const row = await checkScale(page, 44, "16px")
      expect(Math.abs(row.unused)).toBeLessThan(1)
      expect(row.difference).toBeLessThan(1)
    })

    for (const theme of width === 1440 ? ["light", "dark"] : ["light"]) {
      test(`estimate and compare in ${theme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: theme })
        await openStory(page, theme, theme)
        const row = await checkScale(page, phone ? 44 : 36, phone ? "16px" : "15px")
        if (!phone) expect(row.unused).toBeGreaterThan(20)
        const days = page.getByRole("spinbutton", { name: "Days" })
        const contrast = await days.evaluate(fieldContrast)
        expect(contrast.fill).toBeGreaterThan(1.08)
        expect(contrast.edge).toBeGreaterThanOrEqual(3)
        expect(contrast.ink).toBeGreaterThanOrEqual(4.5)
        const machine = page.getByRole("combobox", { name: "Machine" })
        await expect(machine).toHaveCSS("background-color", await days.evaluate((node) => getComputedStyle(node).backgroundColor))
        await expect(machine).toHaveAccessibleDescription(/0\.0506/)
        await expect(page.getByText(/billed by the second/)).toHaveCSS("font-size", "15px")
        await expect(page.getByText("1,000", { exact: true })).toHaveCSS("font-size", "15px")

        const agents = page.getByRole("slider", { name: "Agents at once" })
        await agents.press("ArrowRight")
        await expect(agents).toHaveAttribute("aria-valuenow", "100")
        await expect(page.locator("output[for]").first()).toHaveText("100")
        await expect(page.getByLabel("Monthly compute cost")).toHaveText("$606.76")
        await page.getByRole("radio", { name: "Shared" }).press("End")
        await expect(page.getByRole("radio", { name: "Dedicated" })).toBeChecked()
        await machine.click()
        await page.getByRole("option", { name: /4 vCPU/ }).click()
        await expect(machine).toContainText("4 vCPU")
        const clipped = await machine.locator("span").first().evaluate((value) => value.scrollWidth > value.clientWidth + 1)
        expect(clipped, "the selected machine fits beside the chevron").toBe(false)
        await days.fill("32")
        await expect(days).toHaveAttribute("aria-invalid", "true")
        await expect(days).toHaveAccessibleDescription("Use 1–31.")
        await days.fill("28")
        await expect(days).not.toHaveAttribute("aria-invalid", "true")

        const table = page.getByRole("table", { name: "Sandbox plans" })
        await expect(table.getByRole("columnheader")).toHaveCount(4)
        await expect(table.getByRole("rowheader", { name: "GPU access" })).toBeVisible()
        await expect(table.getByRole("cell", { name: "Included", exact: true })).toHaveCount(2)
        await expect(table.getByRole("cell", { name: "Not included" })).toHaveCount(1)
        const alignment = await table.evaluate((node) => {
          const center = (cell) => {
            const { left, width } = cell.getBoundingClientRect()
            return left + width / 2
          }
          const columns = Array.from(node.tHead.rows[0].cells).slice(1).map(center)
          const offsets = [...node.tBodies[0].rows].flatMap((row) =>
            Array.from(row.cells).slice(1).map((cell, index) => Math.abs(center(cell) - columns[index])))
          return { offset: Math.max(...offsets), overflow: document.documentElement.scrollWidth - innerWidth }
        })
        expect(alignment.offset).toBeLessThan(1)
        expect(alignment.overflow).toBeLessThanOrEqual(0)
        await page.setViewportSize({ width, height: 340 })
        await table.evaluate((node) => window.scrollBy(0, node.getBoundingClientRect().top + 80))
        await expect.poll(() => table.locator("thead").evaluate((head) => Math.abs(head.getBoundingClientRect().top))).toBeLessThan(1)
      })
    }
  })
}

test("only data rows highlight when the pointer moves across a comparison table", async ({ page }) => {
  await openStory(page, "light", "light")
  const table = page.getByRole("table", { name: "Sandbox plans" })
  const data = table.locator("tbody tr").first()
  const group = table.locator("tbody tr").last()
  // A native section heading can occupy an entire comparison row.
  await table.evaluate(node => {
    const head = document.createElement("th")
    head.scope = "rowgroup"
    head.colSpan = 4
    head.textContent = "Limits"
    node.tBodies[0].insertRow().append(head)
  })
  const background = row => row.evaluate(node => getComputedStyle(node).backgroundColor)
  const dataRest = await background(data)
  const groupRest = await background(group)
  await data.locator("th").hover()
  await expect.poll(() => background(data)).not.toBe(dataRest)
  await group.locator("th").hover()
  await expect.poll(() => background(data)).toBe(dataRest)
  expect(await background(group)).toBe(groupRest)
})

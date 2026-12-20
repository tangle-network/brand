import { expect, test } from "playwright/test"

// State layers in a real browser: a hover is the ink layer, an underline tab
// has no tinted box and a bar the width of its label, an edge-to-edge strip
// shares its width, and a log slider moves mark to mark.

async function openStory(page, id, theme) {
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize({ width: 900, height: 700 })
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`, { waitUntil: "load" })
  await page.evaluate(() => document.fonts.ready)
  return errors
}

/** A CSS value as the browser computes it on a probe element. */
const probe = (page, property, value) => page.evaluate(([property, value]) => {
  const el = document.createElement("i")
  el.style.setProperty(property, value)
  document.body.append(el)
  const read = getComputedStyle(el).getPropertyValue(property)
  el.remove()
  return read
}, [property, value])

for (const theme of ["light", "dark"]) {
  test(`pill tabs move inside a narrow reader and keep their panel associated (${theme})`, async ({ page }) => {
    const errors = await openStory(page, "primitives-tabs--overflowing", theme)
    await page.setViewportSize({ width: 390, height: 844 })
    const strip = page.getByRole("tablist", { name: "Plan details" })
    const active = strip.getByRole("tab", { selected: true })
    const panel = page.getByRole("tabpanel")
    await strip.evaluate(list => {
      const outer = document.createElement("div")
      outer.style.cssText = "width: 164px; height: 72px; overflow: auto"
      list.before(outer)
      const content = document.createElement("div")
      content.style.cssText = "width: 400px; height: 160px; padding: 32px 0 0 80px"
      outer.append(content)
      content.append(list)
      list.style.width = "186px"
      outer.scrollTo(96, 20)
    })
    await active.evaluate(tab => tab.focus({ preventScroll: true }))
    const start = await strip.evaluate(list => [scrollX, scrollY, list.parentElement.parentElement.scrollLeft,
      list.parentElement.parentElement.scrollTop])
    for (const [key, label] of [["End", "Evidence"], ["ArrowLeft", "Usage"], ["Home", "Overview"], ["ArrowRight", "Conversation"]]) {
      await page.keyboard.press(key)
      await expect(active).toHaveText(label)
      await expect(active).toBeFocused()
      await expect(panel).toHaveAttribute("id", await active.getAttribute("aria-controls"))
      await expect(panel).toHaveAttribute("aria-labelledby", await active.getAttribute("id"))
      await expect.poll(() => strip.evaluate(list => {
        const box = list.getBoundingClientRect()
        const tab = list.querySelector('[aria-selected="true"]').getBoundingClientRect()
        const marker = list.querySelector('[data-tab-indicator]').getBoundingClientRect()
        return {
          fits: tab.left >= box.left - 1 && tab.right <= box.right + 1,
          marked: Math.abs(marker.left - tab.left) < 1 && Math.abs(marker.width - tab.width) < 1,
          page: [scrollX, scrollY, list.parentElement.parentElement.scrollLeft, list.parentElement.parentElement.scrollTop],
        }
      })).toEqual({ fits: true, marked: true, page: start })
    }
    expect(errors).toEqual([])
  })

  test(`an underline tab is ink over a label-width bar, with no box, and hovers with the ink layer (${theme})`, async ({ page }) => {
    const errors = await openStory(page, "primitives-tabs--underline", theme)
    const active = page.getByRole("tab", { selected: true })
    await active.waitFor({ state: "visible", timeout: 30_000 })
    const facts = await active.evaluate((tab) => {
      const label = tab.querySelector("span")
      const bar = getComputedStyle(label, "::after")
      return {
        background: getComputedStyle(tab).backgroundColor,
        color: getComputedStyle(tab).color,
        weight: getComputedStyle(tab).fontWeight,
        bar: bar.backgroundColor,
        barWidth: parseFloat(bar.width),
        barHeight: parseFloat(bar.height),
        labelWidth: label.getBoundingClientRect().width,
        barBottom: label.getBoundingClientRect().bottom,
        tabBottom: tab.getBoundingClientRect().bottom,
      }
    })
    expect(facts.background, "no tinted box behind the selected tab").toBe("rgba(0, 0, 0, 0)")
    expect(facts.color).toBe(await probe(page, "color", "hsl(var(--foreground))"))
    expect(facts.bar).toBe(await probe(page, "background-color", "hsl(var(--hsl-ring))"))
    expect(facts.barHeight).toBe(3)
    expect(Math.abs(facts.barWidth - facts.labelWidth), "the bar is the label's width").toBeLessThanOrEqual(0.5)
    expect(Math.abs(facts.barBottom - facts.tabBottom), "the bar sits on the strip's rule").toBeLessThanOrEqual(0.5)

    const idle = page.getByRole("tab", { selected: false }).first()
    const idleFacts = await idle.evaluate((tab) => ({ weight: getComputedStyle(tab).fontWeight, bar: getComputedStyle(tab.querySelector("span"), "::after").backgroundColor }))
    expect(idleFacts.weight, "every label keeps one weight, so selecting never reflows").toBe(facts.weight)
    expect(idleFacts.bar).toBe("rgba(0, 0, 0, 0)")
    await idle.hover()
    await expect.poll(() => idle.evaluate((tab) => getComputedStyle(tab).backgroundColor)).toBe(await probe(page, "background-color", "var(--state-hover)"))
    expect(errors).toEqual([])
  })

  test(`a filled underline strip spans its container in equal cells (${theme})`, async ({ page }) => {
    const errors = await openStory(page, "primitives-tabs--underline-fill", theme)
    const list = page.getByRole("tablist")
    await list.waitFor({ state: "visible", timeout: 30_000 })
    const widths = await list.evaluate((node) => ({
      list: node.getBoundingClientRect().width,
      parent: node.parentElement.getBoundingClientRect().width,
      tabs: [...node.querySelectorAll('[role="tab"]')].map((tab) => tab.getBoundingClientRect().width),
    }))
    expect(Math.abs(widths.list - widths.parent)).toBeLessThanOrEqual(0.5)
    expect(Math.abs(widths.tabs[0] - widths.tabs[1])).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })

  test(`a log slider moves mark to mark and speaks its value (${theme})`, async ({ page }) => {
    const errors = await openStory(page, "primitives-popover-collapsible-alertdialog-contextmenu-slider--sliders", theme)
    const budget = page.getByRole("slider", { name: "Budget" })
    await budget.waitFor({ state: "visible", timeout: 30_000 })
    await expect(budget).toHaveAttribute("aria-valuetext", "$1")
    await budget.focus()
    await page.keyboard.press("ArrowRight")
    await expect(budget).toHaveAttribute("aria-valuetext", "$2")
    await expect(budget).toHaveAttribute("aria-valuenow", "2")
    await page.keyboard.press("End")
    await expect(budget).toHaveAttribute("aria-valuetext", "$100")
    await page.keyboard.press("ArrowLeft")
    await expect(budget).toHaveAttribute("aria-valuetext", "$50")
    // $10 sits at half the travel of $1 to $100.
    const track = await budget.evaluate((thumb) => thumb.parentElement.closest("[data-orientation]").getBoundingClientRect())
    await page.getByText("$10", { exact: true }).click()
    await expect(budget).toHaveAttribute("aria-valuetext", "$10")
    const thumb = await budget.boundingBox()
    expect(Math.abs(thumb.x + thumb.width / 2 - (track.left + track.width / 2))).toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })
}

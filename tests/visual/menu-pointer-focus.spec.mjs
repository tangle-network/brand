import { expect, test } from "playwright/test"

const ring = (locator) => locator.evaluate((node) => node === document.activeElement && node.matches(":focus-visible"))

test("a pointer choice returns focus to the trigger without the keyboard ring; a keyboard choice keeps it", async ({ page }, testInfo) => {
  await page.goto("/iframe.html?id=primitives-dropdownmenu--default&viewMode=story&globals=theme:dark")
  const trigger = page.getByRole("button", { name: "Options" })
  await expect(page.getByRole("menu")).toBeVisible()

  await page.getByRole("menuitem", { name: /Open terminal/ }).click()
  await expect(page.getByRole("menu")).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await ring(trigger), "mouse: focused, no ring").toBe(false)
  await page.screenshot({ path: testInfo.outputPath("after-pointer.png") })

  await page.keyboard.press("Enter")
  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("menu")).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await ring(trigger), "keyboard: focused with the ring").toBe(true)
})

test("right-click choices align with ordinary items and keep their checked mark at the end", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-popover-collapsible-alertdialog-contextmenu-slider--file-context-menu&viewMode=story")
  await page.getByText("Right-click this file").click({ button: "right" })
  const item = page.getByRole("menuitem", { name: "Copy path" })
  const checked = page.getByRole("menuitemcheckbox", { name: "Show hidden files", checked: true })
  await expect(checked).toBeVisible()
  const labelBox = node => {
    const range = node.ownerDocument.createRange()
    range.selectNodeContents(node.firstChild)
    return range.getBoundingClientRect().toJSON()
  }
  const normalLabel = await item.evaluate(labelBox)
  const checkedLabel = await checked.evaluate(labelBox)
  expect(checkedLabel.left).toBeCloseTo(normalLabel.left, 1)
  expect((await checked.locator("svg").boundingBox()).x).toBeGreaterThan(checkedLabel.right)
  await checked.click()
  await expect(page.getByRole("menu")).toHaveCount(0)
  await page.getByText("Right-click this file").click({ button: "right" })
  await expect(page.getByRole("menuitemcheckbox", { name: "Show hidden files" })).not.toBeChecked()
})

test("a dialog its parent opened returns focus to the control that opened it", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-dialog-dismissal--opened-by-parent&viewMode=story")
  const opener = page.getByRole("button", { name: "Show output" })
  await opener.press("Enter")
  await expect(page.getByRole("dialog", { name: "Command output" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(opener).toBeFocused()
})

const LONG = "/iframe.html?id=primitives-dialog-dismissal--long-text&viewMode=story"
/** In the window, and nothing lies over its middle. */
const inSight = (locator) => locator.evaluate((node) => {
  const box = node.getBoundingClientRect(), at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
  return box.top >= 0 && box.bottom <= innerHeight && box.left >= 0 && box.right <= innerWidth && (node === at || node.contains(at))
})
/** Turns the wheel until `done`. One turn moves a box by less than its own height. */
const wheelUntil = (page, done) => expect(async () => { await page.mouse.wheel(0, 300); expect(await done()).toBe(true) }).toPass({ timeout: 15_000, intervals: [120] })
const atEnd = (locator) => locator.evaluate((node) => node.scrollHeight - node.clientHeight - node.scrollTop < 2)
const settled = (locator) => expect.poll(() => locator.evaluate((node) => getComputedStyle(node).opacity === "1" && node.getAnimations().every((motion) => motion.playState !== "running"))).toBe(true)

for (const theme of ["light", "dark"]) for (const [width, height] of [[1440, 900], [1024, 600], [390, 844], [390, 500]]) {
  test(`a long text keeps the title and the buttons in sight at ${width}x${height}, ${theme}`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height })
    await page.goto(`${LONG}&globals=theme:${theme}`)
    const client = await page.context().newCDPSession(page)
    await client.send("Emulation.setTouchEmulationEnabled", { enabled: true })
    const surfaces = [
      { open: "Edit the post", role: "dialog", title: "Edit the post", buttons: ["Keep the old text", "Save", "Close"] },
      { open: "Withdraw the post", role: "alertdialog", title: "Withdraw this post?", buttons: ["Keep it", "Withdraw"] },
      { open: "Open the sheet", role: "dialog", title: "Weekday measurements", buttons: ["Use these", "Close"] },
      { open: "Browse the sections", role: "dialog", title: "All sections", buttons: ["Close sections"] },
      { open: "Read the notes", role: "dialog", buttons: [], end: "Copy the notes" },
      { open: "Show the summary", role: "dialog", buttons: [] },
    ]
    for (const surface of surfaces) {
      const opener = page.getByRole("button", { name: surface.open, exact: true })
      await opener.focus()
      await page.keyboard.press("Enter")
      const box = page.getByRole(surface.role)
      await expect(box).toBeVisible()
      await settled(box)
      const stay = [...surface.buttons.map((name) => box.getByRole("button", { name, exact: true })), ...(surface.title ? [box.getByRole("heading", { name: surface.title })] : [])]
      const check = async (when) => {
        for (const [index, part] of stay.entries()) {
          expect(await inSight(part), `${surface.open}, ${when}: ${await part.textContent()}`).toBe(true)
          expect(await part.evaluate((node) => Math.round(node.getBoundingClientRect().top)), `${surface.open}, ${when}: stays in its place`).toBe(places[index])
        }
      }
      const scrolled = () => box.evaluate((node) => Math.round(node.scrollTop))
      const rect = await box.evaluate((node) => node.getBoundingClientRect().toJSON())
      // The end of a motion can leave an edge a hundredth of a pixel off.
      expect(Math.round(rect.top), `${surface.open}: top`).toBeGreaterThanOrEqual(0)
      expect(Math.round(rect.bottom), `${surface.open}: bottom`).toBeLessThanOrEqual(height)
      expect(await scrolled(), `${surface.open} opens at its top`).toBe(0)
      const places = await Promise.all(stay.map((part) => part.evaluate((node) => Math.round(node.getBoundingClientRect().top))))
      await check("open")
      await page.screenshot({ path: testInfo.outputPath(`${surface.open.replaceAll(" ", "-")}-open.png`) })

      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
      await page.mouse.move(x, y)
      await wheelUntil(page, async () => await scrolled() > 100)
      await check("after the wheel")
      // The wheel may already have reached the end of a wide sheet, so the finger starts near the top.
      await box.evaluate((node) => { node.scrollTop = 40 })
      await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
      for (let step = 1; step <= 8; step += 1) await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - step * 10 }] })
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
      await expect.poll(scrolled, "a finger scrolls it").toBeGreaterThan(80)
      await check("after a finger")
      await page.screenshot({ path: testInfo.outputPath(`${surface.open.replaceAll(" ", "-")}-middle.png`) })
      const touched = await scrolled()
      if (surface.role === "alertdialog") {
        await page.keyboard.press("PageDown")
        await expect.poll(scrolled, "Page Down scrolls it").toBeGreaterThan(touched)
      }
      await wheelUntil(page, () => atEnd(box))
      await page.mouse.wheel(0, 500)
      await page.waitForTimeout(150)
      expect(await page.evaluate(() => scrollY), "the page behind stays").toBe(0)
      await check("at the end")
      if (surface.end) expect(await inSight(box.getByRole("button", { name: surface.end }))).toBe(true)

      const link = box.getByRole("link", { name: "Read the measurements" })
      // A popover is not a trap: Tab leaves it.
      if (surface.open !== "Show the summary") {
        for (let step = 0; step < 8; step += 1) {
          await page.keyboard.press("Tab")
          if (await link.evaluate((node) => node === document.activeElement)) break
        }
        await expect(link).toBeFocused()
        await expect.poll(() => inSight(link), `${surface.open}: Tab brings the link into view`).toBe(true)
      }
      await page.keyboard.press("Escape")
      await expect(box).toHaveCount(0)
    }

    // A title can be too long to stay. It scrolls then, and never takes the buttons with it.
    await page.getByRole("button", { name: "Delete the project" }).click()
    const box = page.getByRole("alertdialog")
    await settled(box)
    const buttons = ["Keep the project", "Delete"].map((name) => box.getByRole("button", { name, exact: true }))
    for (const button of buttons) expect(await inSight(button), "a very long title leaves the buttons").toBe(true)
    await page.screenshot({ path: testInfo.outputPath("Long-title-open.png") })
    const rect = await box.boundingBox()
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 3)
    await wheelUntil(page, () => atEnd(box))
    for (const button of buttons) expect(await inSight(button), "also at its end").toBe(true)
  })
}

test("a dialog stays above an on-screen keyboard, and a short one is left alone", async ({ page }) => {
  await page.addInitScript(() => {
    const view = Object.assign(new EventTarget(), { height: 844, width: 390, offsetTop: 0, offsetLeft: 0, scale: 1 })
    Object.defineProperty(window, "visualViewport", { configurable: true, value: view })
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(LONG)
  await page.getByRole("button", { name: "Edit the post" }).click()
  const box = page.getByRole("dialog")
  await settled(box)
  await box.getByLabel("Why it changed").focus()
  await page.evaluate(() => { visualViewport.height = 480; visualViewport.dispatchEvent(new Event("resize")) })
  await expect.poll(() => box.evaluate((node) => node.getBoundingClientRect().bottom)).toBeLessThanOrEqual(480)
  expect(await box.evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0)
  for (const part of [box.getByRole("heading"), box.getByRole("button", { name: "Save" }), box.getByLabel("Why it changed")])
    await expect.poll(() => inSight(part)).toBe(true)

  await page.goto("/iframe.html?id=primitives-dialog--default&viewMode=story")
  await settled(page.getByRole("dialog"))
  expect(await page.getByRole("dialog").evaluate((node) => [getComputedStyle(node).overflowY, getComputedStyle(node).display, node.querySelectorAll("[style*=sticky]").length])).toEqual(["visible", "grid", 0])
})

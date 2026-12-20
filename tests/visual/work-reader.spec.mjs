import { expect, test } from "playwright/test"

test.use({ video: "on" })

// Every reader header is the shell's 56px row, border included, at the top of the viewport, so its divider sits on
// the rail's at y=56. A phone's full-width reader has no left border.
async function expectShellRow(reader) {
  const header = reader.locator("[data-reader-header]")
  await expect.poll(() => header.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return [rect.top, rect.height, rect.bottom]
  })).toEqual([0, 56, 56])
  const width = reader.page().viewportSize().width
  if (width < 640) await expect(reader).toHaveCSS("border-left-width", "0px")
}

for (const width of [390, 1440]) {
  test(`read a message, switch to its artifact and return at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 840 })
    await page.goto("/iframe.html?id=chat-opening-work--conversation-and-artifact&viewMode=story")
    const opener = page.getByRole("button", { name: "Customer research" })
    await opener.click()
    const dialog = page.getByRole("dialog")
    const scroll = dialog.locator("[data-reader-scroll]")
    const time = dialog.locator("[data-user-message-time]")
    await expect(time).toHaveText("10:01:39 UTC")
    await expectShellRow(dialog)
    await expect.poll(() => scroll.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
    if (width === 390) await expect(time).toHaveCSS("opacity", "1")
    await page.screenshot({ path: testInfo.outputPath("conversation.png") })

    const trigger = dialog.getByRole("button", { name: "Open related work" })
    const menu = page.getByRole("menu")
    await trigger.click()
    await expect(menu.getByRole("menuitemradio", { checked: true })).toContainText("Customer research")
    await page.keyboard.press("Escape")
    await expect(menu).toHaveCount(0)
    await expect(trigger).toBeFocused()

    await page.keyboard.press("Enter")
    await expect(menu).toBeVisible()
    await page.keyboard.press("End")
    const file = menu.getByRole("menuitemradio", { name: /Launch brief/ })
    await expect(file).toBeFocused()
    await page.screenshot({ path: testInfo.outputPath("switch.png") })
    if (width === 390) await file.click()
    else await page.keyboard.press("Enter")
    await expect(dialog).toHaveAccessibleName("Launch brief.md")
    await expect(dialog.getByRole("heading", { name: "Review time" })).toBeVisible()
    await expect(trigger).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await expect(opener).toBeFocused()
  })
}

test("a shared link opens the reader with no focus ring, and Tab stays in the reader", async ({ page }, testInfo) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto("/iframe.html?id=chat-opening-work--opened-from-link&viewMode=story")
    const reader = page.getByRole("dialog")
    const scroll = reader.locator("[data-reader-scroll]")
    await expect(scroll).toBeFocused()
    await expect(scroll).toHaveCSS("outline-style", "none")
    await expect(reader.locator("[data-reader-back]")).not.toBeFocused()
    await expectShellRow(reader)
    await page.screenshot({ path: testInfo.outputPath(`opened-from-link-${width}.png`) })
    await page.keyboard.press("Tab")
    await expect.poll(() => reader.evaluate(el => el.contains(document.activeElement))).toBe(true)
  }
})

test("a compact workspace gives the document its reading width back", async ({ page }, testInfo) => {
  await page.goto("/iframe.html?id=chat-opening-work--agent-workspace&viewMode=story")
  const opener = page.getByRole("button", { name: /Customer research/ })
  await opener.click()
  const reader = page.getByRole("dialog")
  const back = reader.getByRole("button", { name: "Back", exact: true })
  const action = reader.getByRole("button", { name: "Read launch brief" })
  // Opening focuses the reading surface without a ring, never Back.
  await expect(reader.locator("[data-reader-scroll]")).toBeFocused()
  await expect(back).not.toBeFocused()
  await expect(reader.locator("[data-reader-scroll]")).toHaveCSS("outline-style", "none")
  const header = reader.locator("[data-reader-header]")
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 840 })
    await expect(action).toBeVisible()
    await expect.poll(() => header.evaluate(el => {
      const controls = [...el.querySelectorAll("button")].map(button => button.getBoundingClientRect())
      const centers = controls.map(rect => rect.top + rect.height / 2)
      return controls.length === 3 && el.scrollWidth <= el.clientWidth &&
        Math.max(...centers) - Math.min(...centers) < 2
    })).toBe(true)
    await expectShellRow(reader)
    await page.screenshot({ path: testInfo.outputPath(`workspace-${width}.png`) })
  }
  const body = reader.locator("[data-reader-page]")
  const workspaceWidth = await body.evaluate(el => el.clientWidth)
  await action.click()
  await expect(reader).toHaveAccessibleName("Launch brief.md")
  await expect.poll(() => body.evaluate(el => el.clientWidth)).toBeLessThan(workspaceWidth)
  await back.click()
  await expect(opener).toBeFocused()
})

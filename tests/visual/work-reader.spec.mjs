import { expect, test } from "playwright/test"

test.use({ video: "on", locale: "en-US", timezoneId: "Asia/Tokyo" })

const briefName = "launch_brief_customer_interviews_autumn_followup.md"

// One compact row leaves the document flush with the controls.
async function expectShellRow(reader) {
  const header = reader.locator("[data-reader-header]")
  await expect.poll(() => header.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return [rect.top, rect.height, rect.bottom]
  })).toEqual([0, 48, 48])
  await expect(header).toHaveCSS("border-bottom-width", "0px")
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
    await expect(time).toHaveText(/^7:01\sPM$/)
    await expectShellRow(dialog)
    await expect.poll(() => dialog.locator("[data-reader-meta]").evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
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
    const file = menu.getByRole("menuitemradio", { name: briefName })
    await expect(file).toBeFocused()
    await expect.poll(() => menu.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
    await page.screenshot({ path: testInfo.outputPath("switch.png") })
    if (width === 390) await file.click()
    else await page.keyboard.press("Enter")
    await expect(dialog).toHaveAccessibleName(briefName)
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
  await expect(reader).toHaveAccessibleName(briefName)
  await expect.poll(() => body.evaluate(el => el.clientWidth)).toBeLessThan(workspaceWidth)
  await back.click()
  await expect(opener).toBeFocused()
})

test("the pending handoff sits directly in the conversation", async ({ page }) => {
  await page.goto("/iframe.html?id=chat-opening-work--loading&viewMode=story")
  const pending = page.getByRole("status", { name: "Reading the assignment" })
  await expect(pending).toBeVisible()
  await expect(pending).toHaveCSS("box-shadow", "none")
  await expect(pending).toHaveCSS("background-image", "none")
  await expect(pending).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
})

test("a phone gives the handoff description a full line above the action", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/iframe.html?id=chat-opening-work--conversation-and-artifact&viewMode=story")
  const card = page.locator("[data-work-handoff]").first()
  await expect(card).toBeVisible()
  const bounds = await card.evaluate(el => {
    const rect = name => el.querySelector(`[data-work-${name}]`).getBoundingClientRect()
    const description = rect("description")
    return {
      spans: description.width >= el.clientWidth - 32,
      followsTitle: description.top >= rect("title").bottom,
      aboveAction: description.bottom <= rect("actions").top,
      statusBesideAction: rect("meta").right <= rect("actions").left,
      complete: el.querySelector("[data-work-description]").scrollWidth <= description.width + 1,
    }
  })
  expect(Object.values(bounds)).toEqual([true, true, true, true, true])
})

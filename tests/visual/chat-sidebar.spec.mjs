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
        const recent = page.getByRole("link", { name: /Field observations/ })
        const running = page.getByRole("button", { name: /Trail survey/ })
        await expect(recent).toBeVisible()
        await expect(recent).toHaveAttribute("href", "#field")
        await expect(recent).toHaveAttribute("data-selection-tone", "warm")
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
        await page.evaluate(() => document.fonts.ready)
        if (phone) {
          // Wait for the drawer's entrance before measuring row movement.
          await expect.poll(async () => (await page.getByRole("dialog").boundingBox())?.x).toBe(0)
        }
        const bounds = await Promise.all(["Recents", "Field observations", "Sort the archive", "New chat"].map(
          text => page.getByRole("complementary").getByText(text, { exact: true }).boundingBox()
        ))
        for (const box of bounds) expect(box.x).toBeCloseTo(52, 1)
        const before = await running.boundingBox()
        await recent.hover()
        await recent.focus()
        expect(await running.boundingBox()).toEqual(before)
        expect((await recent.boundingBox()).height).toBe(40)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        if (media) {
          await mkdir(media, { recursive: true })
          await page.screenshot({ path: path.join(media, `sidebar-${theme}-${width}.png`) })
        }
        const agent = page.getByRole("button", { name: "Claude Code", exact: true })
        await expect(agent.locator('[data-product-mark="claude-code"]')).toBeVisible()
        await agent.click()
        if (phone) {
          await expect(page.getByRole("heading", { name: "Claude Code" })).toBeFocused()
          await page.getByRole("button", { name: "Open sidebar" }).tap()
        }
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
        if (phone) await page.getByRole("button", { name: "Open sidebar" }).tap()
        await expect(agent).toHaveAttribute("aria-current", "page")
        await expect(agent).toHaveAttribute("data-selection-tone", "neutral")
      })
    })
  }
}

for (const theme of ["dark", "light"]) {
  test(`retains the selected destination and draft across rail modes in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/iframe.html?id=chat-sidebar--${theme}-desktop&viewMode=story`)
    const draft = page.getByRole("textbox", { name: "Draft note" })
    await draft.fill("Check the eastern station")
    await page.getByRole("button", { name: "Collapse sidebar" }).click()
    expect((await page.getByRole("complementary").boundingBox()).width).toBe(56)
    const account = page.getByRole("button", { name: /Account for/ })
    await account.focus()
    await page.keyboard.press("Enter")
    const next = theme === "dark" ? "Light" : "Dark"
    await page.getByRole("menuitemradio", { name: next }).click()
    await expect(page.locator("html")).toHaveAttribute("data-theme", next.toLowerCase())
    await page.keyboard.press("Escape")
    await expect(account).toBeFocused()
    await page.getByRole("button", { name: "Recents" }).click()
    await expect(page.getByRole("link", { name: "Field observations" })).toHaveAttribute("aria-current", "page")
    await page.keyboard.press("Escape")
    await page.setViewportSize({ width: 390, height: 844 })
    const drawer = page.getByRole("dialog")
    await expect(drawer).toBeVisible()
    await drawer.getByRole("button", { name: "Close", exact: true }).focus()
    await page.keyboard.press("Tab")
    expect(await drawer.evaluate(el => el.contains(document.activeElement))).toBeTruthy()
    await page.keyboard.press("Escape")
    const opener = page.getByRole("button", { name: "Open sidebar" })
    await expect(opener).toBeFocused()
    await opener.click()
    await page.mouse.click(360, 240)
    await expect(opener).toBeFocused()
    await opener.click()
    await drawer.getByRole("link", { name: "All chats" }).click()
    await expect(page.getByRole("heading", { name: "All chats" })).toBeFocused()
    await expect(draft).toHaveValue("Check the eastern station")
    await page.setViewportSize({ width: 1440, height: 900 })
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible()
  })
}

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test(`sidebar state gallery at ${width} in ${theme}`, async ({ page }) => {
      const phone = width === 390
      await page.setViewportSize({ width, height: phone ? 844 : 900 })
      async function capture(state) {
        const directory = process.env.SIDEBAR_EVIDENCE
        if (!directory) return
        await mkdir(directory, { recursive: true })
        const drawer = page.getByRole("dialog").and(page.locator(".tangle-sidebar-drawer[data-state=open]"))
        if (phone && await drawer.count()) {
          await expect.poll(async () => (await drawer.boundingBox())?.x).toBe(0)
        }
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: path.join(directory, `${theme}-${width}-${state}.png`), animations: "disabled" })
      }
      async function show(args = "") {
        await page.goto(`/iframe.html?id=chat-sidebar--${theme}-${phone ? "phone" : "desktop"}&viewMode=story&args=${args}`)
        await expect(page.getByRole("complementary")).toBeVisible()
      }
      await show("statusStyle:signal")
      const aside = page.getByRole("complementary")
      await expect(aside.getByText("Scheduled", { exact: true })).toBeVisible()
      await expect(aside.getByText("Finished", { exact: true })).toBeVisible()
      await expect(aside.getByText("Failed", { exact: true })).toBeVisible()
      await expect(aside.getByRole("button", { name: "Export archive" })).toBeDisabled()
      await capture("signal")
      await aside.getByRole("button", { name: /Review samples/ }).hover()
      await capture("hover")
      await aside.getByRole("button", { name: /Review samples/ }).focus()
      await capture("focus")
      await aside.getByRole("button", { name: /Recents/ }).click()
      await expect(aside.getByRole("button", { name: /Recents/ })).toHaveText("Recents1")
      await capture("disclosure")
      await show("collection:empty")
      await expect(aside.getByRole("button", { name: /Recents/ })).toHaveText("Recents0")
      await capture("empty")
      await show("collection:overflow")
      await aside.getByRole("button", { name: "Station 1", exact: false }).first().scrollIntoViewIfNeeded()
      await expect(aside.locator('progress[value="0"]')).toHaveCount(1)
      await expect(aside.locator('progress[value="100"]').first()).toBeVisible()
      await capture("overflow")
      const navigation = aside.getByRole("navigation")
      await aside.getByRole("button", { name: /Station 32/ }).scrollIntoViewIfNeeded()
      await expect.poll(() => navigation.evaluate(node => node.scrollTop)).toBeGreaterThan(0)
      const scrollTop = await navigation.evaluate(node => node.scrollTop)
      expect(scrollTop).toBeGreaterThan(0)
      if (phone) {
        await page.keyboard.press("Escape")
        await page.getByRole("button", { name: "Open sidebar" }).click()
      } else {
        await aside.getByRole("button", { name: "Collapse sidebar" }).click()
        await aside.getByRole("button", { name: "Expand sidebar" }).click()
      }
      await expect.poll(() => navigation.evaluate(node => node.scrollTop)).toBe(scrollTop)
      for (const balance of ["omitted", "zero", "positive"]) {
        await show(`balance:${balance}`)
        await aside.getByRole("button", { name: /Account for/ }).click()
        const menu = page.getByRole("menu")
        await expect(menu.getByRole("menuitem", { name: "Settings" })).toHaveAttribute("href", "#settings")
        await expect(menu.getByText("left of $50")).toHaveCount(balance === "omitted" ? 0 : 1)
        if (balance !== "omitted") await expect(menu.getByText(balance === "zero" ? "$0" : "$41.20", { exact: true })).toBeVisible()
        await capture(`account-${balance}`)
        if (balance === "positive") {
          await menu.getByRole("menuitem", { name: "Settings" }).click()
          await expect(menu).toBeHidden()
          const settings = page.getByRole("heading", { name: "Settings" })
          await expect(settings).toBeVisible()
          if (phone) await expect(settings).toBeFocused()
        }
      }
      await show()
      await capture("expanded")
      if (phone) {
        await page.keyboard.press("Escape")
        await expect(page.getByRole("button", { name: "Open sidebar" })).toBeFocused()
      } else {
        await aside.getByRole("button", { name: "Collapse sidebar" }).click()
      }
      await capture(phone ? "closed" : "compact")
      await page.getByRole("button", { name: /Account for/ }).click()
      await expect(page.getByRole("menu")).toBeVisible()
      await capture("compact-account")
      for (const story of ["hovered-row", "focused-row", "warm-focus"]) {
        await page.goto(`/iframe.html?id=chat-sidebar--${story}&viewMode=story&globals=theme:${theme}`)
        const row = page.getByRole("button", { name: /Review samples/ })
        await expect(row).toBeVisible()
        if (story === "hovered-row") {
          const previewColor = await row.evaluate(node => getComputedStyle(node).backgroundColor)
          await show()
          const liveRow = page.getByRole("button", { name: /Review samples/ })
          await liveRow.hover()
          await expect(liveRow).toHaveCSS("background-color", previewColor)
        } else {
          await expect(row).toBeFocused()
          await capture(story)
        }
      }
    })
  }
}

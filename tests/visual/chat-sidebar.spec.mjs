import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
test.use({ video: media ? "on" : "off" })

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test.describe(`Chat sidebar at ${width} in ${theme}`, () => {
    const phone = width === 390
    const viewport = { width, height: phone ? 844 : 900 }
    const record = media && !phone && theme === "dark"
    test.use({ viewport, isMobile: phone, hasTouch: phone, colorScheme: theme })

    test("the date takes only its own width beside a single-line title", async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-sidebar--single-line&viewMode=story&globals=theme:${theme}`)
      const rail = page.getByRole("complementary")
      await expect(rail).toBeVisible()
      if (phone) await expect.poll(async () => (await page.getByRole("dialog").boundingBox())?.x).toBe(0)
      await page.evaluate(() => document.fonts.ready)
      const widths = []
      for (const [direction, time] of [["eastern", "1m"], ["western", "28 Sept"]]) {
        const name = `Review ${direction} ridge counts after the storm`
        const row = rail.getByRole("button", { name, exact: true })
        await expect(row).toHaveAccessibleDescription(time)
        const label = row.locator(".tangle-chat-row-label")
        await expect(label).toHaveCSS("text-overflow", "ellipsis")
        const title = await label.boundingBox()
        const date = await row.getByText(time, { exact: true }).boundingBox()
        const actions = await rail.getByRole("button", { name: `Actions for ${name}` }).boundingBox()
        expect(await label.evaluate(node => node.scrollWidth > node.clientWidth)).toBe(true)
        expect(title.height).toBeCloseTo(20, 1)
        expect(date.y).toBeGreaterThanOrEqual(title.y - 1)
        expect(date.y + date.height).toBeLessThanOrEqual(title.y + title.height + 1)
        expect(date.x - title.x - title.width).toBeCloseTo(8, 1)
        expect(actions.x - date.x - date.width).toBeCloseTo(12, 1)
        widths.push(title.width)
      }
      expect(widths[0]).toBeGreaterThan(widths[1])
      if (phone) expect(await smallTargets(rail)).toEqual([])
      const section = rail.getByRole("button", { name: "Recents", exact: true })
      if (phone) await section.tap()
      else await section.press("Enter")
      await expect(section).toHaveAccessibleDescription("1 needs you 1 working")
      if (phone) await expect.poll(() => smallTargets(rail)).toEqual([])
    })

    test("keeps section and row labels aligned through selection and collapse", async ({ page, context }) => {
      const suffix = phone ? "phone" : "desktop"
      await page.goto(`/iframe.html?id=chat-sidebar--${theme}-${suffix}&viewMode=story&args=disclosure:true`)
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
      const bounds = await Promise.all(["Recents", "Field observations", "Sort the archive"].map(
        text => page.getByRole("complementary").getByText(text, { exact: true }).boundingBox()
      ))
      const navIcon = await page.getByRole("button", { name: "New chat" }).locator("svg").boundingBox()
      for (const box of bounds) expect(box.x).toBeCloseTo(navIcon.x, 1)
      expect(navIcon.x).toBeCloseTo(23, 1)
      await expect(recent).toHaveCSS("font-weight", "600")
      const rail = page.getByRole("complementary")
      const ink = await rail.evaluate(node => getComputedStyle(node).color)
      await expect(recent).toHaveCSS("color", ink)
      await expect(rail).toHaveCSS("border-right-width", "1px")
      await expect(running).toContainText("Running 4 min")
      const before = await running.boundingBox()
      await recent.hover()
      await recent.focus()
      expect(await running.boundingBox()).toEqual(before)
      expect((await recent.boundingBox()).height).toBeGreaterThanOrEqual(50)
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
      await page.goto(`/iframe.html?id=chat-sidebar--neutral-${theme}-${phone ? "phone" : "desktop"}&viewMode=story&args=disclosure:true`)
      const agent = page.getByRole("button", { name: "Codex", exact: true })
      await agent.focus()
      await page.keyboard.press("Enter")
      if (phone) await page.getByRole("button", { name: "Open sidebar" }).tap()
      await expect(agent).toHaveAttribute("aria-current", "page")
      await expect(agent).toHaveAttribute("data-selection-tone", "neutral")
    })
  })
}

test("retains the selected destination and draft across rail modes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/iframe.html?id=chat-sidebar--dark-desktop&viewMode=story&args=disclosure:true")
  const draft = page.getByRole("textbox", { name: "Draft note" })
  await draft.fill("Check the eastern station")
  await page.getByRole("button", { name: "Collapse sidebar" }).click()
  expect((await page.getByRole("complementary").boundingBox()).width).toBe(64)
  const account = page.getByRole("button", { name: /Account for/ })
  await account.focus()
  await page.keyboard.press("Enter")
  await page.getByRole("menuitemradio", { name: "Light" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light")
  await page.keyboard.press("Escape")
  await expect(account).toBeFocused()
  await page.getByRole("button", { name: "Recents" }).click()
  await expect(page.getByRole("link", { name: /Field observations/ })).toHaveAttribute("aria-current", "page")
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

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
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
      await page.goto(`/iframe.html?id=chat-sidebar--${theme}-${phone ? "phone" : "desktop"}&viewMode=story&args=disclosure:true;${args}`)
      await expect(page.getByRole("complementary")).toBeVisible()
    }
    await show("statusStyle:signal")
    const aside = page.getByRole("complementary")
    await expect(aside.getByText("9:00", { exact: true })).toBeVisible()
    await expect(aside.getByText("Finished", { exact: true })).toBeVisible()
    await expect(aside.getByText("Failed", { exact: true })).toBeVisible()
    await expect(aside.getByRole("button", { name: "Export archive" })).toBeDisabled()
    await capture("signal")
    await aside.getByRole("button", { name: /Review samples/ }).hover()
    await capture("hover")
    await aside.getByRole("button", { name: /Review samples/ }).focus()
    await capture("focus")
    await aside.getByRole("button", { name: /Recents/ }).click()
    const folded = aside.getByRole("button", { name: "Recents", exact: true })
    await expect(folded).toHaveAccessibleDescription("1 needs you 1 working")
    await expect(folded.getByText("1 needs you")).toBeVisible()
    await expect(folded.getByText("1 working")).toBeVisible()
    await capture("disclosure")
    await show("collection:empty")
    await expect(aside.getByRole("button", { name: /Recents/ })).toHaveText("Recents")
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

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test(`More and account menus at ${width} in ${theme} with reduced motion`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(`/iframe.html?id=chat-sidebar--${theme}-${width === 390 ? "phone" : "desktop"}&viewMode=story&args=disclosure:true`)
    const more = page.getByRole("button", { name: "More", exact: true })
    const trigger = await more.boundingBox()
    await more.focus()
    await page.keyboard.press("Enter")
    const first = page.getByRole("menuitem", { name: "Replays" })
    await expect(first).toBeFocused()
    const item = await first.boundingBox()
    expect(Math.abs(item.y - trigger.y)).toBeLessThan(2)
    if (width === 1440) expect(item.x).toBeGreaterThan(trigger.x + trigger.width)
    expect(item.x + item.width).toBeLessThanOrEqual(width)
    await expect(page.getByRole("menu")).toHaveCSS("animation-name", "none")
    await page.keyboard.press("Escape")
    await expect(more).toBeFocused()
    await more.click()
    await expect(first).toBeVisible()
    await expect(page.getByRole("menuitem", { name: "Customize sidebar" })).toBeVisible()
    await page.keyboard.press("Escape")
    const account = page.getByRole("button", { name: /Account for/ })
    await expect(account).toContainText("$41.20 left")
    await account.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("menuitem", { name: "Profile" })).toBeFocused()
    await expect(page.getByRole("menu")).toHaveCSS("animation-name", "none")
  })
}

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test(`activity and account finishes at ${width} in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    for (const [look, signal] of [["ink", ".tangle-working-orbit circle:last-child"], ["desk", ".tangle-working-bars i"], ["lamp", ".tangle-working-dot"]]) {
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await page.goto(`/iframe.html?id=chat-sidebar--${look}&viewMode=story&globals=theme:${theme}`)
      const activity = page.getByRole("button", { name: /Trail survey/ }).locator(signal).first()
      await expect(activity).toBeVisible()
      const animation = () => activity.evaluate(el => getComputedStyle(el, el.classList.contains("tangle-working-dot") ? "::after" : null).animationName)
      await expect.poll(animation).not.toBe("none")
      await page.emulateMedia({ reducedMotion: "reduce" })
      await expect.poll(animation).toBe("none")
      await page.getByRole("button", { name: /Account for/ }).click()
      await expect(page.getByRole("menu")).toHaveAttribute("data-chat-look", look)
    }
  })
}

for (const theme of ["dark", "light"]) {
  test(`selection is a flat fill in each look's own color in ${theme}`, async ({ page }) => {
    for (const story of ["dark-desktop", "ink", "desk", "lamp"]) {
      await page.goto(`/iframe.html?id=chat-sidebar--${story === "dark-desktop" ? theme + "-desktop" : story}&globals=theme:${theme}&viewMode=story`)
      const row = page.getByRole("link", { name: /Field observations/ })
      await expect(row).toHaveAttribute("aria-current", "page")
      // Resolve light-dark() in the sidebar's own theme. Lamp has a white selection in light mode.
      const selected = await page.getByRole("complementary").evaluate(rail => {
        const swatch = document.createElement("span")
        swatch.style.backgroundColor = "var(--chat-row-selected)"
        rail.append(swatch)
        const color = getComputedStyle(swatch).backgroundColor
        swatch.remove()
        return color
      })
      await expect(row).toHaveCSS("background-color", selected)
      await expect(page.getByRole("complementary")).not.toHaveCSS("background-color", selected)
      await expect(row).toHaveCSS("box-shadow", "none")
      await expect(row).toHaveCSS("font-weight", "600")
    }
  })
}

// A fingertip needs 44 by 44 px (Disco's release check measures a chat's actions button in the phone drawer).
// Measure every visible thing a person can press: rows, the close button, each chat's actions button and the group link.
async function smallTargets(scope) {
  return scope.evaluate(root => [...root.querySelectorAll("a[href], button:not(:disabled), [role=button], [tabindex='0']")]
    .filter(node => node.checkVisibility())
    .map(node => {
      const { width, height } = node.getBoundingClientRect()
      return { name: node.getAttribute("aria-label") || node.textContent.trim().slice(0, 32), width: Math.round(width), height: Math.round(height) }
    })
    .filter(({ width, height }) => width < 44 || height < 44))
}

for (const presentation of ["group", "disclosure"]) {
  test.describe(`Chat sidebar on a touch phone with ${presentation} headings`, () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    test("every pressable thing in the drawer is at least 44 by 44 px", async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-sidebar--phone-row-actions&viewMode=story&args=disclosure:${presentation === "disclosure"}`)
      const drawer = page.getByRole("dialog")
      await expect.poll(async () => (await drawer.boundingBox())?.x).toBe(0)
      const actions = drawer.getByRole("button", { name: "Actions for Field observations" })
      await expect(actions).toBeVisible()
      expect(await smallTargets(drawer)).toEqual([])
      // The actions button sits beside its row, inside the drawer, and the row keeps its title.
      const [row, button] = await Promise.all([drawer.getByRole("link", { name: /Field observations/ }).boundingBox(), actions.boundingBox()])
      expect(button.x).toBeGreaterThanOrEqual(row.x + row.width - 1)
      expect(button.x + button.width).toBeLessThanOrEqual(390)
      expect(row.width).toBeGreaterThan(200)
      // The button opens the chat's menu, whose items are as easy to press.
      await actions.tap()
      const rename = page.getByRole("menuitem", { name: "Rename" })
      await expect(rename).toBeVisible()
      expect((await rename.boundingBox()).height).toBeGreaterThanOrEqual(44)
    })
  })
}

test.describe("Chat sidebar rail on a touch screen", () => {
  test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true })
  test("every pressable thing in the rail is at least 44 by 44 px", async ({ page }) => {
    await page.goto("/iframe.html?id=chat-sidebar--dark-desktop&viewMode=story&args=rowActions:true")
    const rail = page.getByRole("complementary")
    await expect(rail.getByRole("button", { name: "Actions for Trail survey" })).toBeVisible()
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true)
    expect(await smallTargets(rail)).toEqual([])
  })
})

for (const phone of [false, true]) {
  test(`a framed sidebar keeps one column for its icons${phone ? " in the phone's drawer" : " and folds without resizing the page"}`, async ({ page }) => {
    await page.setViewportSize(phone ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    await page.goto("/iframe.html?id=chat-sidebar--framed&viewMode=story")
    const rail = page.getByRole("complementary")
    const place = rail.getByRole("button", { name: "Field notebook" })
    await expect(place).toBeVisible()
    if (phone) await expect.poll(async () => (await page.getByRole("dialog").boundingBox())?.x).toBe(0)
    await page.evaluate(() => document.fonts.ready)
    expect((await place.boundingBox()).height).toBeCloseTo(phone ? 50 : 44, 1)
    // An icon and a coding agent's picture share a column, so the words beside them start on one line.
    const words = await Promise.all(["Field notebook", "Claude Code"].map(name =>
      rail.getByRole("button", { name, exact: true }).locator(".tangle-chat-row-label").boundingBox()))
    expect(words[0].x).toBeCloseTo(words[1].x, 1)
    await expect(rail.getByRole("navigation")).toHaveCSS("scrollbar-width", "none")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(phone ? 390 : 1440)
    if (phone) return

    // Only the sidebar's edge travels: the page has its final width from the first frame.
    const widths = page.getByRole("main").evaluate(async main => {
      const seen = new Set()
      const end = performance.now() + 500
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        seen.add(Math.round(main.getBoundingClientRect().width))
      }
      return [...seen]
    })
    await page.getByRole("button", { name: "Collapse sidebar" }).click()
    expect((await widths).length).toBeLessThanOrEqual(2)
    await expect.poll(async () => (await rail.boundingBox()).width).toBe(64)
    await place.hover()
    await expect(page.getByRole("tooltip")).toHaveText("Field notebook")
    await page.getByRole("button", { name: "Expand sidebar" }).click()
    await expect.poll(async () => (await rail.boundingBox()).width).toBeGreaterThanOrEqual(288)
  })
}

for (const theme of ["light", "dark"]) test.describe(`what waits behind a phone's menu in ${theme}`, () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: theme })
  test("is on the button and in its description, and nothing is there at 0", async ({ page }) => {
    const open = page.getByRole("button", { name: "Open sidebar", exact: true })
    const at = async waiting => {
      await page.goto(`/iframe.html?id=chat-sidebar--closed-drawer-waiting&viewMode=story&args=waiting:${waiting}&globals=theme:${theme}`)
      await expect(open).toBeVisible()
    }
    await at(3)
    await expect(open).toHaveText("3")
    await expect(open).toHaveAccessibleDescription("Inbox: 3 new")
    const said = page.locator(".tangle-phone-rail-header [aria-live=polite]")
    await expect(said).toHaveText("Inbox: 3 new")
    const box = await open.boundingBox(), count = await open.locator("b").boundingBox()
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
    expect(count.x + count.width).toBeLessThanOrEqual(box.x + box.width + 1)
    expect(count.y).toBeGreaterThanOrEqual(0)
    if (media) { await mkdir(media, { recursive: true }); await page.screenshot({ path: path.join(media, `waiting-${theme}.png`) }) }
    await at(240)
    await expect(open.locator("b")).toHaveText("99+")
    await at(0)
    await expect(open.locator("b")).toHaveCount(0)
    // It stands there before anything waits, so the first one is said.
    await expect(said).toHaveCount(1)
    await expect(open).toHaveAccessibleDescription("")
  })
})

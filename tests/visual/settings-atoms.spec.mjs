import { mkdirSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "playwright/test"

// The settings atoms in a real browser: PageShell measure="settings" switches
// its navigation on the frame's own width, rows stack below 34rem of card,
// list columns line up, messages are wired to their controls, nothing drops
// under 14px, and the phone strip keeps the current tab in view by scrolling
// the strip only. Screenshots go to SETTINGS_SHOTS_DIR when it is set.

const DESKTOP = { width: 1280, height: 900 }
const SPLIT = { width: 820, height: 900 }
const PHONE = { width: 390, height: 844 }

async function shot(page, testInfo, name, options = {}) {
  const dir = process.env.SETTINGS_SHOTS_DIR
  if (dir) mkdirSync(dir, { recursive: true })
  const path = dir ? join(dir, name) : testInfo.outputPath(name)
  try { await page.screenshot({ path, timeout: 15_000, ...options }) }
  catch (error) { if (error?.name !== "TimeoutError") throw error; console.log(`screenshot skipped: ${path}`) }
}

async function openStory(page, id, theme, viewport) {
  const errors = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.setViewportSize(viewport)
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" })
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`, { waitUntil: "load" })
  await page.locator('[role="region"], [data-slot="card"]').first().waitFor({ state: "visible", timeout: 30_000 })
  await page.evaluate(() => document.fonts.ready)
  return errors
}

const box = (locator) => locator.evaluate((node) => {
  const r = node.getBoundingClientRect()
  return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }
})

/** Visible text under 14px anywhere in the story root. */
const smallText = (page) => page.evaluate(() => {
  const root = document.querySelector("#storybook-root")
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const out = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.textContent.trim()) continue
    const element = node.parentElement
    const style = getComputedStyle(element)
    if (style.visibility === "hidden" || element.getClientRects().length === 0) continue
    const size = Number.parseFloat(style.fontSize)
    if (size < 14) out.push({ text: node.textContent.trim().slice(0, 40), size })
  }
  return out
})

const pageOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

/** The computed colour of a CSS colour expression, such as `var(--surface-danger-text)`. */
const colorOf = (page, expression) => page.evaluate((value) => {
  const probe = document.createElement("span")
  probe.style.color = value
  document.body.append(probe)
  const color = getComputedStyle(probe).color
  probe.remove()
  return color
}, expression)

/** The element's text as laid out: how many lines, the line of every character, and each break that splits a word. */
const layout = (locator) => locator.evaluate((root) => {
  const chars = []
  const range = document.createRange()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode
    for (let i = 0; i < node.length; i++) {
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = [...range.getClientRects()].find((r) => r.width > 0)
      chars.push({ ch: node.data[i], top: rect ? Math.round(rect.top) : null })
    }
  }
  const tops = chars.map((c) => c.top).filter((top) => top !== null)
  const midWord = []
  let previous = null
  for (const [index, c] of chars.entries()) {
    if (c.top === null) continue
    if (previous && c.top > previous.top + 2) {
      // A break may follow a space, a slash, `@`, a comma or a hyphen, or come before . - _ ? # & =.
      const clean = /\s/.test(previous.ch) || /\s/.test(c.ch) || /[/@,-]/.test(previous.ch) || /[.\-_?#&=]/.test(c.ch)
      if (!clean) midWord.push(`${chars.slice(Math.max(0, index - 8), index).map((x) => x.ch).join("")}|${chars.slice(index, index + 8).map((x) => x.ch).join("")}`)
    }
    previous = c
  }
  return { text: chars.map((c) => c.ch).join(""), tops: chars.map((c) => c.top), lines: new Set(tops).size, midWord }
})

const row = (page, label) => page.locator('[data-layout]').filter({ has: page.getByText(label, { exact: true }) }).first()

async function expectDescribedBy(control, message) {
  const id = await message.getAttribute("id")
  expect(id, "the message has an id").toBeTruthy()
  expect((await control.getAttribute("aria-describedby")) ?? "", "the control is described by its row's message").toContain(id)
}

for (const theme of ["light", "dark"]) {
  test(`settings page at 1280 px: column nav, side-by-side rows, aligned lists (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--page", theme, DESKTOP)
    await shot(page, testInfo, `page-1280-${theme}.png`, { fullPage: true })

    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const article = page.locator(".tangle-reading-article")
    const navBox = await box(nav)
    const articleBox = await box(article)
    expect(navBox.width, "the nav is the 13rem column").toBeCloseTo(208, 0)
    expect(navBox.right, "the nav sits beside the article").toBeLessThan(articleBox.left)
    expect(articleBox.width, "the article is at most 48rem").toBeLessThanOrEqual(768.5)
    expect(await nav.evaluate((node) => getComputedStyle(node).position)).toBe("sticky")
    const current = nav.locator('a[aria-current="page"]')
    await expect(current).toHaveText(/Team/)
    expect(await current.evaluate((node) => getComputedStyle(node).height)).toBe("36px")

    // Inline rows: label left, control right; the status sits on the label's line.
    const name = row(page, "Project name")
    const label = name.locator("label")
    const input = page.locator("#project-name")
    expect((await box(input)).left, "control right of the label").toBeGreaterThan((await box(label)).right)
    const status = name.getByText("Saved")
    expect(Math.abs((await box(status)).top - (await box(label)).top), "status on the label line").toBeLessThan(4)
    expect((await box(input)).height, "controls keep the md size").toBe(36)

    // Error: announced, replaces the description, describes the control, marks it invalid, offers Retry.
    const hour = row(page, "Digest hour")
    const alert = hour.getByRole("alert")
    await expect(alert).toContainText("Couldn't save the digest hour.")
    await expect(alert.getByRole("button", { name: "Retry" })).toBeVisible()
    await expectDescribedBy(page.locator("#digest-hour"), alert)
    await expect(page.locator("#digest-hour")).toHaveAttribute("aria-invalid", "true")

    // Lock reason replaces the description and describes the disabled control.
    const phone = row(page, "Texting phone")
    const reason = phone.getByText("Only Priya, the owner, can change the texting phone.")
    await expect(reason).toBeVisible()
    await expect(phone.locator("svg.lucide-lock")).toBeVisible()
    await expectDescribedBy(page.locator("#texting-phone"), phone.locator("#texting-phone-message"))
    await expect(page.locator("#texting-phone")).toBeDisabled()

    // A description describes its control too.
    await expectDescribedBy(page.locator("#instructions"), page.locator("#instructions-message"))

    // The info tip opens on focus with 15px text.
    const tip = row(page, "Timezone").getByRole("button", { name: "About Timezone" })
    await tip.focus()
    const tooltip = page.getByRole("tooltip")
    await expect(tooltip).toContainText("Dates in chats")
    expect(await page.locator("[data-radix-popper-content-wrapper] > *").first().evaluate((node) => getComputedStyle(node).fontSize)).toBe("15px")
    await shot(page, testInfo, `info-tip-1280-${theme}.png`)
    await page.keyboard.press("Escape")

    // List columns line up across items, and the title is the link.
    const jobs = page.getByRole("list", { name: "Automations" }).locator(":scope > li")
    await expect(jobs).toHaveCount(3)
    const menuRights = []
    for (let i = 0; i < 3; i++) menuRights.push(Math.round((await box(jobs.nth(i).getByRole("button", { name: /More actions/ }))).right))
    expect(new Set(menuRights).size, "menu buttons end on one line").toBe(1)
    const card = await box(page.getByRole("region", { name: "Automations" }))
    expect(card.right - menuRights[0], "the last column keeps the card's 20px inset").toBeCloseTo(21, 0)
    await expect(jobs.first().getByRole("link", { name: "Weekly competitor scan" })).toBeVisible()
    await expect(jobs.nth(2).getByRole("alert")).toContainText("Platform didn't respond")
    const statusLefts = []
    for (let i = 0; i < 3; i++) statusLefts.push(Math.round((await box(jobs.nth(i).getByText(["Active", "Paused", "Couldn't start"][i], { exact: true }))).left))
    expect(new Set(statusLefts).size, "states share a column").toBe(1)

    // The at-rest action reads as a control: a bordered button in another colour than the state beside it.
    const look = (locator) => locator.evaluate((node) => {
      const style = getComputedStyle(node)
      return { color: style.color, border: style.borderTopWidth, borderColor: style.borderTopColor }
    })
    const pause = await look(jobs.first().getByRole("button", { name: "Pause" }))
    const active = await look(jobs.first().getByText("Active", { exact: true }))
    expect(pause.border, "the action has a border").toBe("1px")
    expect(pause.borderColor, "the action's border is drawn").not.toBe("rgba(0, 0, 0, 0)")
    expect(active.border, "the state has none").toBe("0px")
    expect(pause.color, "the action and the state differ in colour").not.toBe(active.color)

    // A locked action stays focusable, is described by its reason under the meta, and does nothing.
    const triage = jobs.nth(1)
    const resume = triage.getByRole("button", { name: "Resume" })
    await expect(resume).toHaveAttribute("aria-disabled", "true")
    await expect(triage.getByText("Only Priya, the owner, can resume it.")).toBeVisible()
    await expect(triage.locator("svg.lucide-lock")).toBeVisible()
    const reasonId = await resume.getAttribute("aria-describedby")
    await expect(page.locator(`[id="${reasonId}"]`), "the button is described by its reason").toHaveText("Only Priya, the owner, can resume it.")
    await resume.focus()
    await expect(resume).toBeFocused()
    await page.keyboard.press("Enter")
    await resume.click({ force: true })
    await expect(triage.getByText("Paused", { exact: true }), "the locked Resume did nothing").toBeVisible()

    // The ⋯ menu: destructive in danger text; an unavailable item stays focusable with its reason and does nothing.
    const more = triage.getByRole("button", { name: "More actions Inbound lead triage" })
    await more.focus()
    await page.keyboard.press("Enter")
    const menu = page.getByRole("menu")
    await expect(menu).toBeVisible()
    const locked = menu.getByRole("menuitem", { name: /Delete/ })
    await expect(locked).toHaveAttribute("aria-disabled", "true")
    await expect(locked).toContainText("Only Priya, the owner, can delete it.")
    await shot(page, testInfo, `menu-1280-${theme}.png`)
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await expect(locked).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(menu, "selecting an unavailable item does nothing").toBeVisible()
    await page.keyboard.press("Escape")
    await expect(menu).toHaveCount(0)
    await expect(more, "focus returns to the trigger").toBeFocused()

    // A danger section: danger edge and title.
    const danger = page.getByRole("region", { name: "Delete project" })
    const colors = await danger.evaluate((node) => ({ border: getComputedStyle(node).borderTopColor, title: getComputedStyle(node.querySelector("h2")).color }))
    expect(colors.border).not.toBe(await page.getByRole("region", { name: "General" }).evaluate((node) => getComputedStyle(node).borderTopColor))
    expect(colors.title).not.toBe(await page.getByRole("region", { name: "General" }).evaluate((node) => getComputedStyle(node.querySelector("h2")).color))

    // Delete project at rest is an outline button in the danger tone: danger text and edge on the card, no fill.
    const deleteButton = await danger.getByRole("button", { name: "Delete project…" }).evaluate((node) => {
      const style = getComputedStyle(node)
      return { color: style.color, border: style.borderTopColor, background: style.backgroundColor }
    })
    const editBrief = await page.getByRole("button", { name: "Edit brief" }).evaluate((node) => {
      const style = getComputedStyle(node)
      return { border: style.borderTopColor, background: style.backgroundColor }
    })
    expect(deleteButton.color, "danger text").toBe(colors.title)
    expect(deleteButton.border, "danger edge").toBe(colors.border)
    expect(deleteButton.background, "the outline's card fill, not the destructive fill").toBe(editBrief.background)

    // An unlocked action runs: Pause turns the first automation off.
    await jobs.first().getByRole("button", { name: "Pause" }).click()
    await expect(jobs.first().getByText("Paused", { exact: true })).toBeVisible()
    await expect(jobs.first().getByRole("button", { name: "Resume" })).toBeVisible()


    expect(await smallText(page), "no visible text under 14px").toEqual([])
    expect(await pageOverflow(page), "no sideways page scroll").toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })

  test(`settings page at 390 px: tab strip, stacked rows, two-line lists (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--page", theme, PHONE)
    await shot(page, testInfo, `page-390-${theme}.png`, { fullPage: true })

    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const navBox = await box(nav)
    expect(navBox.height, "the strip is ShellHeader height").toBe(56)
    expect(navBox.left, "the strip is full bleed").toBeLessThanOrEqual(0.5)
    expect(navBox.right).toBeGreaterThanOrEqual(PHONE.width - 0.5)
    const metrics = await nav.evaluate((node) => ({ scrollWidth: node.scrollWidth, clientWidth: node.clientWidth, scrollLeft: node.scrollLeft }))
    expect(metrics.scrollWidth, "the strip overflows").toBeGreaterThan(metrics.clientWidth)
    expect(metrics.scrollLeft, "the strip scrolled to the current tab").toBeGreaterThan(0)
    const current = nav.locator('a[aria-current="page"]')
    const tab = await box(current)
    expect(tab.left, "current tab in view, clear of the edge").toBeGreaterThanOrEqual(navBox.left + 16)
    expect(tab.right).toBeLessThanOrEqual(navBox.right - 16)
    const scrolled = await nav.evaluate((node) => ({ left: node.scrollLeft, max: node.scrollWidth - node.clientWidth }))
    const centred = Math.abs((tab.left + tab.right) / 2 - (navBox.left + navBox.right) / 2) < 2
    expect(centred || Math.abs(scrolled.left - scrolled.max) < 1, "current tab centred, or the strip is at its end").toBe(true)
    expect(tab.height, "tabs are 44px").toBe(44)
    expect(await page.evaluate(() => [window.scrollX, window.scrollY]), "only the strip scrolled, never the page").toEqual([0, 0])
    await expect(nav.locator("svg").first(), "icons show only in the column").toBeHidden()

    // Inline rows stack with the control full width; compact rows stay on one line.
    const name = row(page, "Project name")
    const nameBox = await box(name)
    const input = await box(page.locator("#project-name"))
    expect(input.top, "control under the label").toBeGreaterThan((await box(name.locator("label"))).bottom)
    expect(input.width, "control spans the row").toBeCloseTo(nameBox.width - 32, 0)
    const digest = row(page, "Daily digest")
    const sw = await box(page.locator("#digest"))
    const swLabel = await box(digest.locator("label"))
    expect(Math.abs((sw.top + sw.bottom) / 2 - (swLabel.top + swLabel.bottom) / 2), "switch stays on the label's line").toBeLessThan(6)
    const segmented = await box(page.locator("#approval-mode"))
    expect(segmented.width, "segmented control fills the row").toBeCloseTo((await box(row(page, "Approval notices"))).width - 32, 0)

    // Lists: the state moves under the title; the role select goes full width under the name.
    const jobs = page.getByRole("list", { name: "Automations" }).locator(":scope > li")
    const title = await box(jobs.first().getByRole("link"))
    const state = await box(jobs.first().getByText("Active", { exact: true }))
    expect(state.top, "state under the title").toBeGreaterThan(title.bottom)
    const brief = jobs.nth(2)
    expect((await box(brief.getByRole("alert"))).top, "the failure reason follows its state").toBeGreaterThan((await box(brief.getByText("Couldn't start", { exact: true }))).bottom)
    const jonas = page.getByRole("list", { name: "Members" }).locator(":scope > li").nth(1)
    const nameLine = await box(jonas.getByText("Jonas Weber"))
    const role = jonas.getByRole("combobox", { name: "Role for Jonas Weber" })
    const roleBox = await box(role)
    expect(roleBox.top, "role select under the name").toBeGreaterThan(nameLine.bottom)
    expect(roleBox.left, "role select starts at the name").toBeCloseTo(nameLine.left, 0)
    const memberCard = await box(page.getByRole("region", { name: "Members" }))
    expect(roleBox.right, "role select runs to the card's inset").toBeCloseTo(memberCard.right - 17, 0)
    const value = role.locator(":scope > span").first()
    expect(await value.evaluate((node) => node.scrollWidth <= node.clientWidth), "the role name is not cut off").toBe(true)
    const email = await box(page.getByText("ana.lima.growth-operations-team@fieldnote-analytics.example"))
    expect(email.right, "a long address wraps inside the card").toBeLessThanOrEqual(PHONE.width - 16)

    // The ⋯ menu as a phone sees it.
    await page.getByRole("list", { name: "Automations" }).locator(":scope > li").first().getByRole("button", { name: /More actions/ }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await shot(page, testInfo, `menu-390-${theme}.png`)
    await page.keyboard.press("Escape")

    expect(await smallText(page), "no visible text under 14px").toEqual([])
    expect(await pageOverflow(page), "no sideways page scroll").toBeLessThanOrEqual(1)
    expect(errors).toEqual([])
  })

  test(`settings strip at 390 px: the first and last sections stay reachable by swipe and arrow-style changes (${theme})`, async ({ page }) => {
    const errors = await openStory(page, "primitives-settings--page", theme, PHONE)
    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const left = () => nav.evaluate((node) => Math.round(node.scrollLeft))
    const max = () => nav.evaluate((node) => Math.round(node.scrollWidth - node.clientWidth))
    await nav.locator("a").nth(2).click()
    await expect.poll(async () => {
      const [tab, strip] = [await box(nav.locator('a[aria-current="page"]')), await box(nav)]
      return Math.abs((tab.left + tab.right) / 2 - (strip.left + strip.right) / 2) < 2
    }, { message: "a middle section is current and centred" }).toBe(true)
    expect(await left()).toBeGreaterThan(0)
    expect(await left()).toBeLessThan(await max())
    // What the app's scroll arrows do to the strip: scroll it, then add and
    // remove an arrow element inside it as the edge is reached.
    const arrowFlip = () => nav.evaluate(async (node) => {
      const arrow = document.createElement("button")
      node.prepend(arrow)
      await new Promise((resolve) => setTimeout(resolve, 50))
      arrow.remove()
      await new Promise((resolve) => setTimeout(resolve, 150))
    })
    const box0 = await box(nav)
    await page.mouse.move(box0.left + box0.width / 2, box0.top + box0.height / 2)
    await page.mouse.wheel(-5000, 0)
    await expect.poll(left).toBe(0)
    await arrowFlip()
    await page.waitForTimeout(300)
    expect(await left(), "the first section stays reachable").toBe(0)
    const first = nav.locator("a").first()
    expect((await box(first)).left, "the first link is fully on screen").toBeGreaterThanOrEqual(0)
    await page.mouse.wheel(5000, 0)
    await expect.poll(async () => (await left()) - (await max())).toBe(0)
    await arrowFlip()
    await page.waitForTimeout(300)
    expect(await left(), "the last section stays reachable").toBe(await max())
    expect((await box(nav.locator("a").last())).right, "the last link is fully on screen").toBeLessThanOrEqual(PHONE.width)
    // Choosing another section still centres it.
    await nav.locator("a").nth(2).click()
    await expect.poll(async () => {
      const [tab, strip] = [await box(nav.locator('a[aria-current="page"]')), await box(nav)]
      return Math.abs((tab.left + tab.right) / 2 - (strip.left + strip.right) / 2) < 2
    }).toBe(true)
    expect(errors).toEqual([])
  })

  test(`sections that load after the page: the strip centres the current tab when it arrives (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--sections-load-later", theme, PHONE)
    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const current = nav.locator('a[aria-current="page"]')
    await expect(current).toHaveText(/Team/)
    await expect.poll(async () => {
      const [tab, strip] = [await box(current), await box(nav)]
      return tab.left >= strip.left + 16 && tab.right <= strip.right - 16
    }, { message: "the current tab came into view" }).toBe(true)
    expect(await nav.evaluate((node) => node.scrollLeft), "the strip scrolled to it").toBeGreaterThan(0)
    expect(await page.evaluate(() => [window.scrollX, window.scrollY]), "only the strip scrolled, never the page").toEqual([0, 0])
    await shot(page, testInfo, `sections-load-later-390-${theme}.png`)
    expect(errors).toEqual([])
  })

  test(`notes, toned list states and long values at 1280 and 390 px (${theme})`, async ({ page }, testInfo) => {
    test.slow()
    for (const viewport of [DESKTOP, PHONE]) {
      const errors = await openStory(page, "primitives-settings--notes-and-tones", theme, viewport)
      const wide = viewport === DESKTOP
      const inset = wide ? "20px" : "16px"
      await shot(page, testInfo, `notes-and-tones-${viewport.width}-${theme}.png`, { fullPage: true })
      const style = (locator) => locator.evaluate((node) => {
        const css = getComputedStyle(node)
        return { color: css.color, paddingLeft: css.paddingLeft, paddingTop: css.paddingTop, borderTop: css.borderTopWidth, borderColor: css.borderTopColor }
      })

      // Notes take the rows' gutters and divider, and their tone.
      const versions = page.getByRole("region", { name: "Saved versions" })
      const webhooks = page.getByRole("region", { name: "Webhooks" })
      const item = await style(webhooks.getByRole("list", { name: "Webhook endpoints" }).locator(":scope > li").first())
      const list = await style(webhooks.getByRole("list", { name: "Webhook endpoints" }))
      const meta = await style(webhooks.getByText("Signed POSTs when traces, evals or budgets change."))
      const empty = versions.locator(":scope > div", { hasText: "No saved versions yet." })
      const loading = versions.getByRole("status")
      const refusal = versions.getByRole("alert")
      const notice = webhooks.getByRole("status")
      for (const note of [empty, loading, refusal, notice]) {
        const css = await style(note)
        expect(css.paddingLeft, "a note keeps the rows' inline gutter").toBe(inset)
        expect(css.paddingTop, "and their 16px block padding").toBe("16px")
        expect(css.borderTop, "a note is divided like a row").toBe("1px")
        expect(css.borderColor, "with the rows' hairline").toBe(list.borderColor)
      }
      expect(item.paddingLeft, "list items share the inset").toBe(inset)
      expect((await style(empty)).color, "an empty line is muted, like meta").toBe(meta.color)
      await expect(empty.locator("svg")).toHaveCount(0)
      await expect(refusal).toContainText("Couldn't load saved versions.")
      expect((await style(refusal)).color, "a refusal is in the danger ink").toBe(await colorOf(page, "var(--surface-danger-text)"))
      await expect(refusal.locator("svg.lucide-circle-alert"), "and leads with a glyph, not colour alone").toBeVisible()
      expect((await style(notice)).color, "a notice is in the warning ink").toBe(await colorOf(page, "var(--surface-warning-text)"))
      await expect(notice.locator("svg.lucide-triangle-alert")).toBeVisible()
      await expect(loading).toContainText("Loading saved versions…")

      // A figure in a note: the two-column metric strip, in body ink, stacked on a phone.
      const metrics = webhooks.getByRole("definition").filter({ hasText: /^(1,284|3)$/ })
      await expect(metrics).toHaveCount(2)
      expect((await style(metrics.first())).color, "metric values keep the body ink").toBe(await colorOf(page, "hsl(var(--foreground))"))
      const [first, second] = [await box(metrics.first()), await box(metrics.nth(1))]
      if (wide) {
        expect(first.top, "two columns side by side").toBeCloseTo(second.top, 0)
        expect(second.left).toBeGreaterThan(first.right)
      } else {
        expect(second.top, "one column on a phone").toBeGreaterThan(first.bottom)
        expect(await metrics.nth(1).evaluate((node) => getComputedStyle(node.parentElement).borderTopWidth), "divided by a hairline").toBe("1px")
      }

      // List states lead with the tone's glyph in the tone's ink; the text keeps the list's state colour.
      const tones = { Active: "success", Inactive: "neutral", Failing: "danger", Critical: "danger", Warning: "warning", Notice: "neutral" }
      for (const [state, tone] of Object.entries(tones)) {
        const text = page.getByText(state, { exact: true })
        const cell = text.locator("xpath=..")
        const glyph = cell.locator(":scope > [aria-hidden=true]")
        await expect(glyph.locator("svg"), `${state} has a glyph`).toHaveCount(1)
        expect(await glyph.evaluate((node) => getComputedStyle(node).color), `${state} glyph in the ${tone} ink`).toBe(await colorOf(page, `var(--surface-${tone}-text)`))
        expect((await style(text)).color, `${state} text stays muted`).toBe(meta.color)
        const [g, t] = [await box(glyph), await box(text)]
        expect(Math.abs((g.top + g.bottom) / 2 - (t.top + t.bottom) / 2), `${state} glyph centred on its text`).toBeLessThan(3)
      }

      // Long URLs and event names: a token moves to the next line whole, and a URL wider than its column breaks only at its punctuation.
      const endpoints = webhooks.getByRole("list", { name: "Webhook endpoints" }).locator(":scope > li")
      for (let i = 0; i < 3; i++) {
        const url = await layout(endpoints.nth(i).getByRole("link"))
        expect(url.midWord, `URL ${i + 1} breaks only at its punctuation`).toEqual([])
        const events = await layout(endpoints.nth(i).getByRole("link").locator("xpath=../following-sibling::div[1]"))
        expect(events.midWord, `events ${i + 1} break only between names`).toEqual([])
        for (const name of events.text.split(", ")) {
          const start = events.text.indexOf(name)
          const lines = new Set(events.tops.slice(start, start + name.length).filter((top) => top !== null))
          expect(lines.size, `${name} stays on one line`).toBe(1)
        }
      }
      expect((await layout(endpoints.first().getByRole("link"))).lines, "the first URL is wider than its column, so it wraps").toBeGreaterThan(1)

      expect(await smallText(page), "no visible text under 14px").toEqual([])
      expect(await pageOverflow(page), "no sideways page scroll").toBeLessThanOrEqual(1)
      expect(errors).toEqual([])
    }
  })

  test(`an app's settings are one column of panels that open pages of their own (${theme})`, async ({ page }, testInfo) => {
    for (const viewport of [DESKTOP, PHONE]) {
      const phone = viewport === PHONE
      for (const story of ["index", "detail"]) {
        const errors = await openStory(page, `primitives-settings-page--${story}`, theme, viewport)
        await shot(page, testInfo, `settings-page-${story}-${viewport.width}-${theme}.png`, { fullPage: true })
        const panels = await page.getByRole("region").evaluateAll((nodes) => nodes.map((node) => {
          const css = getComputedStyle(node), r = node.getBoundingClientRect()
          return { border: css.borderTopWidth, left: r.left, width: r.width, inset: Number.parseFloat(css.paddingLeft) }
        }))
        for (const panel of panels) {
          expect(panel, "every panel is the same plain sheet").toEqual({ ...panels[0], border: "0px" })
          expect(panel.width).toBeCloseTo(phone ? 358 : 720, 0)
        }
        // Labels, titles and links start on one line: the panel's inset.
        const edge = panels[0].left + panels[0].inset
        const starts = await page.getByRole("region").locator("h2, [data-layout] > :first-child, .tangle-settings-link strong, li > :first-child")
          .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left))
        for (const start of starts) expect(start).toBeCloseTo(edge, 0)
        const lines = await page.locator(".tangle-settings-column").locator("[data-layout], ul, li, .tangle-settings-link")
          .evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).borderTopWidth !== "0px").length)
        expect(lines, "no row has a dividing line").toBe(0)
        expect(await smallText(page), "no visible text under 14px").toEqual([])
        expect(await pageOverflow(page), "no sideways page scroll").toBeLessThanOrEqual(1)
        expect(errors).toEqual([])
      }
      await openStory(page, "primitives-settings-page--index", theme, viewport)
      const plans = page.getByRole("link", { name: "Coding plans", exact: true })
      await expect(plans).toHaveAccessibleDescription("Claude")
      expect((await box(plans)).height).toBeGreaterThanOrEqual(44)
      await openStory(page, "primitives-settings-page--detail", theme, viewport)
      await expect(page.getByRole("link", { name: "Settings", exact: true })).toHaveAttribute("href", "#settings")
    }
  })

  test(`server-rendered settings markup sticks below a host's sticky header (${theme})`, async ({ page }, testInfo) => {
    test.slow()
    const errors = await openStory(page, "primitives-settings--server-rendered-host", theme, DESKTOP)
    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const current = nav.locator('a[aria-current="page"]')
    await page.evaluate(() => window.scrollTo(0, 900))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300)
    expect(Math.round((await box(nav)).top), "the column sticks 2rem below the 56px host header").toBe(88)
    await shot(page, testInfo, `server-host-1280-${theme}.png`)

    await page.setViewportSize(PHONE)
    await page.evaluate(() => window.scrollTo(0, 900))
    await expect.poll(async () => Math.round((await box(nav)).top), { message: "the strip sticks under the host header" }).toBe(56)
    await expect.poll(async () => {
      const [tab, strip] = [await box(current), await box(nav)]
      return tab.left >= strip.left + 16 && tab.right <= strip.right - 16
    }, { message: "the current tab is centred in the strip" }).toBe(true)
    await shot(page, testInfo, `server-host-390-${theme}.png`)
    expect(errors).toEqual([])
  })

  test(`bindSettingsNav on server markup: document clicks, client-router clicks, back-forward restore (${theme})`, async ({ page }) => {
    test.slow()
    const errors = await openStory(page, "primitives-settings--server-rendered-host", theme, PHONE)
    const nav = page.getByRole("navigation", { name: "Settings sections" })
    const current = nav.locator('a[aria-current="page"]')
    await expect(current).toHaveText("Usage")
    // A click a client router takes (preventDefault) leaves the current link to the router.
    await page.evaluate(() => document.querySelector('a[href="/settings-doc/team"]').addEventListener("click", (event) => event.preventDefault()))
    await nav.getByRole("link", { name: "Team" }).click()
    await expect(current).toHaveText("Usage")
    // A click that loads another document marks its link during the click, before any document arrives.
    // The server answers 204, so the browser stays on this page and nothing else could have moved the mark.
    await page.route("**/settings-doc/**", (route) => route.fulfill({ status: 204 }))
    // Read inside the page: Playwright's own locators wait on the navigation the click started.
    const marks = await nav.getByRole("link", { name: "Billing" }).evaluate((link) => {
      const current = () => [...link.closest("nav").querySelectorAll('[aria-current="page"]')].map((each) => each.textContent)
      link.click()
      const clicked = current()
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
      return { clicked, restored: current() }
    })
    expect(marks.clicked, "the clicked link is the one current link as the click returns").toEqual(["Billing"])
    expect(marks.restored, "a back-forward restore shows the section the page rendered").toEqual(["Usage"])
    expect(errors).toEqual([])
  })

  test(`settings page without navigation: the 48rem column alone (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--without-navigation", theme, DESKTOP)
    await expect(page.getByRole("navigation")).toHaveCount(0)
    const article = await box(page.locator(".tangle-reading-article"))
    const header = await box(page.locator(".tangle-reading-header"))
    expect(article.width, "the article keeps its 48rem column").toBeCloseTo(768, 0)
    expect(header.left, "the header starts with the column").toBeCloseTo(article.left, 0)
    expect(header.right, "the header ends with the column").toBeCloseTo(article.right, 0)
    expect(article.left, "the column is centred").toBeCloseTo(DESKTOP.width - article.right, 0)
    await shot(page, testInfo, `without-navigation-1280-${theme}.png`, { fullPage: true })
    await page.setViewportSize(PHONE)
    expect((await box(page.locator(".tangle-reading-article"))).width, "the column spans the phone inside its gutters").toBeCloseTo(PHONE.width - 32, 0)
    expect(await pageOverflow(page), "no sideways page scroll").toBeLessThanOrEqual(1)
    await shot(page, testInfo, `without-navigation-390-${theme}.png`, { fullPage: true })
    expect(errors).toEqual([])
  })

  test(`a frame bounded by className picks its layout from its own width (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--bounded", theme, DESKTOP)
    const frame = await box(page.locator(".tangle-settings-frame"))
    expect(frame.width, "max-w-2xl bounds the frame").toBe(672)
    expect(frame.left, "mx-auto centres it").toBeCloseTo((DESKTOP.width - 672) / 2, 0)
    const nav = page.getByRole("navigation", { name: "Settings sections" })
    expect((await box(nav)).height, "a 42rem frame gets the tab strip in a 1280 px window").toBe(56)
    const article = await box(page.locator(".tangle-reading-article"))
    expect(article.width, "the article spans the frame inside its gutters").toBeCloseTo(672 - 48, 0)
    await shot(page, testInfo, `bounded-1280-${theme}.png`, { fullPage: true })
    expect(errors).toEqual([])
  })

  test(`fields at 1280 and 390 px (${theme})`, async ({ page }, testInfo) => {
    const errors = await openStory(page, "primitives-settings--fields", theme, DESKTOP)
    const error = page.locator(`#default-model-message`)
    await expect(error).toHaveAttribute("role", "alert")
    await expect(error).toContainText("refuses Anthropic models")
    await expect(page.getByText("Display name")).toHaveAttribute("for", "display-name")
    await expect(page.getByRole("button", { name: "About Default model" })).toBeVisible()
    expect(await smallText(page), "no visible text under 14px").toEqual([])
    await shot(page, testInfo, `fields-1280-${theme}.png`, { fullPage: true })
    await page.setViewportSize(PHONE)
    expect(await pageOverflow(page)).toBeLessThanOrEqual(1)
    await shot(page, testInfo, `fields-390-${theme}.png`, { fullPage: true })
    expect(errors).toEqual([])
  })
}

test("settings page in an 820 px pane: tab strip with side-by-side rows", async ({ page }, testInfo) => {
  const errors = await openStory(page, "primitives-settings--page", "light", SPLIT)
  const nav = page.getByRole("navigation", { name: "Settings sections" })
  expect((await box(nav)).height, "below 60rem the nav is the strip").toBe(56)
  const name = row(page, "Project name")
  expect((await box(page.locator("#project-name"))).left, "rows stay side by side above 34rem").toBeGreaterThan((await box(name.locator("label"))).right)
  await shot(page, testInfo, "page-820-light.png", { fullPage: true })
  expect(errors).toEqual([])
})

test("the info tip and the switch keep their size and a 44px touch target", async ({ browser }) => {
  const context = await browser.newContext({ viewport: PHONE, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
  const page = await context.newPage()
  const errors = await openStory(page, "primitives-settings--page", "light", PHONE)
  const tip = row(page, "Timezone").getByRole("button", { name: "About Timezone" })
  const glyph = await box(tip)
  expect(glyph.width, "the visible glyph stays 20px").toBe(20)
  const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("button")?.getAttribute("aria-label"), { x: glyph.left - 10, y: glyph.top + glyph.height / 2 })
  expect(hit, "a tap 10px outside the glyph still lands on it").toBe("About Timezone")
  await tip.tap()
  await expect(page.getByRole("tooltip")).toContainText("Dates in chats")
  await tip.tap()
  await expect(page.getByRole("tooltip")).toHaveCount(0)

  const digest = page.locator("#digest")
  await digest.scrollIntoViewIfNeeded()
  const track = await box(digest)
  expect([track.width, track.height], "the visible track stays 36 x 20").toEqual([36, 20])
  const centre = track.left + track.width / 2
  const hitAt = (x, y) => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("button")?.id, { x, y })
  expect(await hitAt(centre, track.top - 10), "10px above the track").toBe("digest")
  expect(await hitAt(centre, track.bottom + 10), "10px below the track").toBe("digest")
  expect(await hitAt(track.left - 3, track.top + 10), "3px left of the track").toBe("digest")
  expect(await hitAt(centre, track.top - 15), "the area ends at 44px").not.toBe("digest")
  await expect(digest).toHaveAttribute("aria-checked", "true")
  await page.touchscreen.tap(centre, track.bottom + 10)
  await expect(digest, "a tap under the track toggles it").toHaveAttribute("aria-checked", "false")
  expect(errors).toEqual([])
  await context.close()
})

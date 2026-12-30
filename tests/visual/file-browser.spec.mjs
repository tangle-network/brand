import { expect, test } from "playwright/test"

test.beforeEach(({ page }) => { page.on("console", message => { if (message.type() === "error") console.log(message.text()) }) })
const open = async (page, story, { width = 1440, theme = "dark" } = {}) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`/iframe.html?id=files-file-browser--${story}&viewMode=story&globals=theme:${theme}`)
}
const row = (page, name) => page.getByRole("treeitem", { name: new RegExp(`^${name.replaceAll(".", "\\.")}(,|$)`) })
const tab = (page, name) => page.getByRole("tab", { name })

test("a person opens a file, leaves, and comes back to the same place", async ({ page }) => {
  await open(page, "repository")
  await expect(tab(page, "README.md")).toHaveAttribute("aria-selected", "true")
  await expect(page.getByRole("article")).toContainText("@tangle-network/ui")
  await row(page, "src").click()
  await row(page, "chat").click()
  await row(page, "composer.tsx").click()
  await expect(page.getByText("import", { exact: false }).first()).toBeVisible()
  const code = page.locator(".files-code")
  await code.hover()
  await page.mouse.wheel(0, 4000)
  await expect.poll(() => code.evaluate(element => element.scrollTop)).toBeGreaterThan(3000)
  const place = await code.evaluate(element => element.scrollTop)
  await tab(page, "README.md").click()
  await tab(page, "composer.tsx").click()
  await expect.poll(() => code.evaluate(element => element.scrollTop)).toBe(place)
  await page.waitForTimeout(400)
  await page.reload()
  await expect(tab(page, "composer.tsx")).toHaveAttribute("aria-selected", "true")
  await expect.poll(() => code.evaluate(element => element.scrollTop)).toBe(place)
})

test("the keyboard finds a file, words and a line", async ({ page }) => {
  await open(page, "repository")
  await expect(page.getByRole("article")).toBeVisible()
  await page.keyboard.press("ControlOrMeta+p")
  await page.keyboard.type("composer.tsx:300")
  await expect(page.getByRole("option").first()).toContainText("composer.tsx")
  await page.keyboard.press("Enter")
  await expect(tab(page, "composer.tsx")).toHaveAttribute("aria-selected", "true")
  await expect(page.locator(".files-code [data-line='300']").first()).toBeInViewport()
  await page.keyboard.press("ControlOrMeta+f")
  await page.keyboard.type("export")
  await expect(page.getByRole("search").getByRole("status")).toContainText(/\d+ of \d+/)
})

test("Up and Down go through the tree and Enter opens the file", async ({ page }) => {
  await open(page, "repository")
  const files = page.locator("[data-item-path]:not([data-file-tree-sticky-row]):not([data-item-path$='/'])")
  await files.first().click()
  const at = () => page.evaluate(() => { let element = document.activeElement; while (element?.shadowRoot?.activeElement) element = element.shadowRoot.activeElement; return element?.closest("[data-item-path]")?.getAttribute("data-item-path") })
  const first = await at()
  expect(first).toBeTruthy()
  await page.keyboard.press("ArrowDown")
  const next = await at()
  expect(next).not.toBe(first)
  await page.keyboard.press("ArrowUp")
  expect(await at()).toBe(first)
  // Down again to the next file, past any folder.
  let path = first
  do { await page.keyboard.press("ArrowDown"); path = await at() } while (path?.endsWith("/"))
  await page.keyboard.press("Enter")
  await expect(tab(page, path.slice(path.lastIndexOf("/") + 1))).toHaveAttribute("aria-selected", "true")
})

test("a review goes through every change once", async ({ page }) => {
  await open(page, "repository")
  await page.getByRole("radio", { name: "Changes" }).click()
  const seen = page.getByText(/\d+ of \d+ seen/)
  await expect(seen).toContainText("0 of")
  await page.getByRole("checkbox", { name: "Seen" }).first().click()
  await expect(seen).toContainText("1 of")
})

test("a file of a gigabyte opens, goes to its end and is searched", async ({ page }) => {
  await open(page, "huge-file")
  const words = page.locator(".files-long [data-line]")
  await expect(words.first()).toContainText("T")
  await page.locator(".files-long").focus()
  await page.keyboard.press("ControlOrMeta+f")
  await page.keyboard.type("disk is full")
  await expect(page.getByRole("search").getByRole("status")).toContainText("1 of 1", { timeout: 50_000 })
  await expect(page.locator(".files-long mark").first()).toBeVisible()
})

test("following an agent stops when the person reads on, and the keyboard is left alone", async ({ page }) => {
  await open(page, "agent-writing")
  await page.getByRole("button", { name: "Follow" }).click()
  await expect(tab(page, "chat-container.tsx")).toHaveAttribute("aria-selected", "true")
  expect(await page.evaluate(() => document.activeElement?.closest(".files-code") === null)).toBe(true)
  await page.locator(".files-code").hover()
  await page.mouse.wheel(0, -600)
  await expect(page.getByRole("button", { name: "Follow", exact: true })).toBeVisible()
})

test("a phone has one column and gets back to the tree", async ({ page }) => {
  await open(page, "repository", { width: 390 })
  // Nobody asked for a file yet, so the list comes first.
  await expect(row(page, "README.md")).toBeVisible()
  await expect(page.getByRole("article")).toBeHidden()
  await row(page, "README.md").click()
  await expect(page.getByRole("article")).toBeVisible()
  await expect(page.getByRole("tree")).toBeHidden()
  await page.getByRole("button", { name: "All files" }).click()
  await row(page, "package.json").click()
  await expect(page.locator(".files-code")).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

test("a dropped connection keeps the open file, and a failed list can be read again", async ({ page }) => {
  await open(page, "offline")
  await expect(page.getByText("The connection is gone.", { exact: false })).toBeVisible()
  await expect(page.getByRole("article")).toBeVisible()
  await open(page, "failed")
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
})

test("the editor takes the keyboard however late it is ready", async ({ page }) => {
  await open(page, "repository")
  await expect(page.getByRole("article")).toBeVisible()
  await page.keyboard.press("ControlOrMeta+p")
  await page.keyboard.type("composer.tsx")
  await page.keyboard.press("Enter")
  await expect(page.locator(".files-code [data-line='1']").first()).toBeVisible()
  // The language of the next file, and its colours, come later than the person.
  let free, held = 0
  const later = new Promise(done => { free = done })
  await page.route(/\.js(\?|$)/, async route => { held++; await later; await route.continue() })
  await row(page, "package.json").click()
  await page.getByRole("button", { name: "Edit" }).click()
  await expect.poll(() => held).toBeGreaterThan(0)
  await page.waitForTimeout(2500)
  free()
  const words = page.locator(".files-code [contenteditable=true]")
  await expect(words).toBeFocused()
  await page.keyboard.type("mine ")
  await expect(words.locator("[data-line='1']")).toContainText("mine {")
})

test("a person edits, saves, and is asked when someone else wrote the file", async ({ page }) => {
  await open(page, "repository")
  await row(page, "package.json").click()
  await page.getByRole("button", { name: "Edit" }).click()
  const words = page.locator(".files-code [contenteditable=true]")
  await expect(words).toBeFocused()
  await page.keyboard.type("mine ")
  await expect(row(page, "package.json")).toContainText("Not saved")
  await expect(words.locator("[data-line='1']")).toContainText("mine {")
  await page.keyboard.press("ControlOrMeta+s")
  await expect(row(page, "package.json")).not.toContainText("Not saved")
  await expect(words.locator("[data-line='1']")).toContainText("mine {")
})

test("a pack opens as a folder, JSON folds, and records are a table", async ({ page }) => {
  await open(page, "packs")
  const tree = page.getByRole("tree", { name: "index.json" })
  await expect(tree).toContainText("finished")
  await page.getByRole("button", { name: "Fold everything" }).click()
  await expect(tree.getByRole("treeitem")).toHaveCount(4)
  await page.getByRole("button", { name: "Find in this file" }).click()
  await page.keyboard.type("letters")
  await expect(tree.getByText("letters", { exact: true }).first()).toBeVisible()
  await row(page, "records.jsonl").click()
  const table = page.getByRole("region", { name: "records.jsonl" })
  await expect(table.getByRole("columnheader")).toHaveText(["path", "line", "letters", "words"])
  await table.evaluate(element => { element.scrollTop = element.scrollHeight })
  await expect.poll(() => table.locator("tbody tr[aria-rowindex]").count()).toBeLessThan(80)
  await table.locator("tbody tr[aria-rowindex]").last().click()
  await expect(page.locator("dl")).toContainText("letters")
  await row(page, "the-world-warm.json").click()
  await expect(row(page, "the-world-warm.json")).toHaveAttribute("aria-expanded", "true")
  await expect(tab(page, "the-world-warm.json")).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => Object.values(localStorage).some(kept => kept.includes("the-world-warm.json/")))).toBe(true)
  await page.reload()
  await expect(row(page, "the-world-warm.json")).toHaveAttribute("aria-expanded", "true")
})

test("a zip opens as a folder and each file in it is read", async ({ page }) => {
  await open(page, "packs")
  await row(page, "the-world-warm.zip").click()
  await expect(row(page, "the-world-warm.zip")).toHaveAttribute("aria-expanded", "true")
  await expect(tab(page, "the-world-warm.zip")).toHaveCount(0)
  await expect(page.getByRole("tab", { selected: true })).toHaveCount(1)
  await page.waitForTimeout(800)
  await page.screenshot({ path: "test-results/zip.png" })
  await expect(page.getByText("could not be read")).toHaveCount(0)
})

test("a filtered tree opens every folder, and gives a person's own back after", async ({ page }) => {
  await open(page, "tree-alone")
  await expect(page.getByRole("tree", { name: "Vault" })).toBeVisible()
  await row(page, "src").click()
  await expect(page.getByRole("status")).toHaveText("src opened")
  const mine = await page.getByRole("treeitem").allTextContents()
  await page.getByLabel("Filter files").fill("composer.tsx")
  await expect(row(page, "composer.tsx")).toBeVisible()
  await expect(page.getByRole("status")).toHaveText("src opened")
  await row(page, "composer.tsx").click()
  await expect(row(page, "composer.tsx")).toHaveAttribute("aria-selected", "true")
  await row(page, "composer.tsx").press("Tab")
  await page.getByLabel("Filter files").fill("nothing has this name")
  await expect(page.getByRole("treeitem")).toHaveCount(0)
  await page.getByLabel("Filter files").fill("")
  await expect(row(page, "src")).toHaveAttribute("aria-expanded", "true")
  await expect(row(page, "chat")).toHaveAttribute("aria-expanded", "true")
  await expect(row(page, "files")).toHaveAttribute("aria-expanded", "false")
  expect(mine.length).toBeGreaterThan(3)
})

test("the open file's tab stays in sight when its own buttons take the room", async ({ page }) => {
  await open(page, "documents", { width: 740 })
  const strip = page.getByRole("tablist", { name: "Open files" })
  const others = await page.getByRole("treeitem").filter({ hasNotText: ".pdf" }).all()
  for (const other of others.slice(0, 3)) await other.click()
  await page.getByRole("treeitem", { name: /^interview-notes\.pdf/ }).click()
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible()
  const place = () => tab(page, "interview-notes.pdf").evaluate(node => {
    const at = node.parentElement.getBoundingClientRect(), room = node.closest("[role=tablist]").getBoundingClientRect()
    return { before: at.left >= room.left - 1, start: at.left - room.left < room.width / 2, wide: room.width }
  })
  await expect.poll(place).toMatchObject({ before: true, start: true })
  await expect(strip).toBeVisible()
  // A PDF has its own mark, in its tab and in the tree.
  await expect(tab(page, "interview-notes.pdf").locator("use")).toHaveAttribute("href", "#tangle-file-pdf")
  const mark = row(page, "interview-notes.pdf").locator("use")
  await expect(mark).toHaveAttribute("href", "#tangle-file-pdf")
  expect(await mark.evaluate(node => Boolean(node.getRootNode().getElementById("tangle-file-pdf")))).toBe(true)
  await page.screenshot({ path: "test-results/pdf-tab.png" })
})

const marks = page => page.evaluate(() => ({ all: CSS.highlights.get("tangle-find")?.size ?? 0, now: [...CSS.highlights.get("tangle-find-now") ?? []].map(String).join() }))

test("the words of a PDF can be selected and found", async ({ page }) => {
  await open(page, "documents")
  const sheet = page.getByRole("group", { name: "Page 1 of 1", exact: true })
  await expect(sheet).toContainText("The reviewer needed the original passage")
  const quote = sheet.getByText("We waited for the evidence link", { exact: false }).first()
  await quote.selectText()
  expect(await page.evaluate(() => getSelection().toString())).toContain("We waited for the evidence link")
  // The words lie on the words of the drawing.
  const box = await quote.boundingBox(), paper = await sheet.boundingBox()
  expect((box.y - paper.y) / paper.height).toBeGreaterThan(0.25)
  expect((box.y - paper.y) / paper.height).toBeLessThan(0.4)
  await page.getByRole("region", { name: "interview-notes.pdf" }).focus()
  await page.keyboard.press("ControlOrMeta+f")
  await page.keyboard.type("review")
  await expect(page.getByRole("search").getByRole("status")).toHaveText("1 of 4")
  await expect.poll(() => marks(page)).toEqual({ all: 4, now: "review" })
  await page.keyboard.press("Enter")
  await expect(page.getByRole("search").getByRole("status")).toHaveText("2 of 4")
  await page.screenshot({ path: "test-results/pdf-find.png" })
  // Words that run on to the next line are one match.
  await page.getByRole("textbox", { name: "Find in this file" }).fill("does not establish")
  await expect(page.getByRole("search").getByRole("status")).toHaveText("1 of 1")
  await expect.poll(async () => (await marks(page)).all).toBe(1)
  await page.keyboard.press("Escape")
  await expect.poll(async () => (await marks(page)).all).toBe(0)
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeVisible()
})

test("a long PDF opens on part of the file, and find goes to a page far down", async ({ page }) => {
  await open(page, "long-paper")
  await expect(page.getByRole("group", { name: "Page 1 of 400", exact: true })).toContainText("Page 1")
  const took = Number(await page.locator("html").getAttribute("data-took"))
  expect(took).toBeGreaterThan(0)
  expect(took).toBeLessThan(3_500_000)
  await page.getByRole("button", { name: "Find in this file" }).click()
  await page.keyboard.type("heron waits")
  await expect(page.getByRole("search").getByRole("status")).toHaveText("1 of 1", { timeout: 20_000 })
  await expect(page.getByRole("group", { name: "Page 390 of 400", exact: true })).toBeInViewport()
  await expect.poll(async () => (await marks(page)).now).toBe("heron waits")
  await page.screenshot({ path: "test-results/pdf-far.png" })
})

test("a jump reaches its row and stays there while the list is still being counted", async ({ page }) => {
  await open(page, "jumps-while-counting")
  const count = async () => Number((await page.getByRole("status").textContent()).replaceAll(",", "")), at = row => page.locator(`[data-row="${row}"]`)
  for (const [name, row] of [["End"], ["Row 1,000,000", 1_000_000], ["End"], ["Home", 1], ["Row 1,999,900", 1_999_900], ["End"]]) {
    await page.getByRole("button", { name, exact: true }).click()
    await expect(at(row ?? await count())).toBeInViewport({ ratio: 1 })
    const y = row && (await at(row).boundingBox()).y
    for (const change of ["Longer", "Longer", "Shorter", "Longer", "Shorter"]) {
      await page.getByRole("button", { name: change }).click()
      await expect(at(row ?? await count())).toBeInViewport({ ratio: 1 })
      if (row) expect(Math.abs((await at(row).boundingBox()).y - y)).toBeLessThan(2)
    }
  }
  // Someone who scrolls away is left where they are.
  await at(await count()).hover()
  await page.mouse.wheel(0, -4000)
  await expect(at(await count())).not.toBeInViewport()
  await page.waitForTimeout(400)
  const read = () => page.locator("[data-row]").evaluateAll(rows => rows.find(row => row.getBoundingClientRect().top >= row.closest("[role=group]").getBoundingClientRect().top)?.dataset.row)
  const here = await read()
  await page.getByRole("button", { name: "Longer" }).click()
  await page.getByRole("button", { name: "Longer" }).click()
  expect(await read()).toBe(here)
})

test("a long line opens whole, and finding goes through all of it", async ({ page }) => {
  await open(page, "long-lines")
  const code = page.locator(".files-code"), search = page.getByRole("search").getByRole("status"), across = () => code.locator("[data-code]").first().evaluate(element => element.scrollLeft)
  await expect(page.getByRole("button", { name: "Show full line" })).toBeVisible()
  await code.locator("[data-line='1']").first().click()
  await page.keyboard.press("ControlOrMeta+f")
  await page.keyboard.type("needle")
  await expect(search).toContainText("1 of 3")
  let last = -1
  for (const at of [1, 2, 3]) {
    await expect(search).toContainText(`${at} of 3`)
    await expect.poll(across).toBeGreaterThan(last)
    last = await across()
    await page.keyboard.press("Enter")
  }
  expect(last).toBeGreaterThan(100_000)
  // Sixty lines, each just short enough to be coloured. Together they are not.
  await page.evaluate(() => { window.longest = 0; new PerformanceObserver(list => { for (const { duration } of list.getEntries()) window.longest = Math.max(window.longest, duration) }).observe({ type: "longtask" }) })
  await row(page, "wide.min.js").click()
  await expect(code.locator("[data-line='1']").first()).toContainText("function t0(")
  await page.waitForTimeout(1000)
  expect(await page.evaluate(() => window.longest)).toBeLessThan(1500)
})

test("finding in the changes goes through all of a long line, on both sides", async ({ page }) => {
  await open(page, "long-lines")
  await page.getByRole("radio", { name: /^Changes/ }).or(page.getByRole("tab", { name: /^Changes/ })).click()
  const code = page.locator(".files-code"), search = page.getByRole("search").getByRole("status")
  await expect(code.getByText("const picture = ").first()).toBeVisible()
  await page.keyboard.press("ControlOrMeta+f")
  await page.keyboard.type("needle")
  // Three in the line as it was and three as it is.
  await expect(search).toContainText("1 of 6")
  for (const at of [2, 3, 4, 5, 6]) { await page.keyboard.press("Enter"); await expect(search).toContainText(`${at} of 6`) }
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.type("needle-before")
  await expect(search).toContainText("1 of 1")
  await expect.poll(() => code.locator("[data-code]").evaluateAll(codes => Math.max(...codes.map(code => code.scrollLeft)))).toBeGreaterThan(100_000)
})

test("a page's own bar holds the file's buttons and hears its keys", async ({ page }) => {
  await open(page, "one-file-in-its-own-bar")
  await expect(page.locator(".files-code").getByText("@tangle-network/ui").first()).toBeVisible()
  await expect(page.getByRole("button", { name: "Wrap long lines" })).toBeVisible()
  await expect(page.getByLabel("View")).toHaveCount(0)
  await page.keyboard.press("ControlOrMeta+f")
  await expect(page.getByRole("textbox", { name: "Find in this file" })).toBeFocused()
  await page.keyboard.type("version")
  await expect(page.getByRole("search").getByRole("status")).toContainText("1 of 1")
})

for (const width of [690, 780]) test(`the open file's tab stays readable beside its buttons at ${width}`, async ({ page }) => {
  await open(page, "repository", { width })
  const shown = async name => {
    const active = tab(page, name)
    await expect(active).toHaveAttribute("aria-selected", "true")
    await expect.poll(() => active.evaluate(tab => {
      const name = tab.querySelector("span").getBoundingClientRect(), strip = tab.closest("[role=tablist]").getBoundingClientRect()
      return name.left >= strip.left && name.right <= strip.right + 1 && name.width > 70
    })).toBe(true)
    // Every button beside the tabs stands clear of them and inside the panel.
    const clear = await page.locator("[data-files]").evaluate(files => {
      const list = files.querySelector("[role=tablist]"), strip = list.getBoundingClientRect(), edge = files.getBoundingClientRect().right
      return [...files.firstElementChild.querySelectorAll("button, input")].filter(button => !list.contains(button)).map(button => button.getBoundingClientRect())
        .filter(box => box.width && box.left > strip.left).every(box => box.left >= strip.right - 1 && box.right <= edge)
    })
    expect(clear).toBe(true)
  }
  await row(page, "package.json").click()
  await shown("package.json")
  await row(page, "README.md").click()
  await shown("README.md")
  await page.screenshot({ path: `test-results/bar-${width}.png` })
  await row(page, "package.json").click()
  await page.getByRole("button", { name: "Edit" }).click()
  await expect(page.locator(".files-code [contenteditable=true]")).toBeFocused()
  await page.keyboard.type("x")
  await shown("package.json")
  await page.screenshot({ path: `test-results/bar-editing-${width}.png` })
  await page.getByRole("button", { name: "More" }).click()
  await page.getByRole("menuitemcheckbox", { name: "Wrap long lines" }).click()
  await page.getByRole("button", { name: "More" }).click()
  await expect(page.getByRole("menuitemcheckbox", { name: "Wrap long lines" })).toBeChecked()
  await page.getByRole("menuitem", { name: "Find in this file" }).click()
  await expect(page.getByRole("textbox", { name: "Find in this file" })).toBeFocused()
  await page.keyboard.type("version")
  await expect(page.getByRole("search").getByRole("status")).toContainText("1 of")
  await shown("package.json")
  await page.screenshot({ path: `test-results/bar-finding-${width}.png` })
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "More" }).click()
  await page.screenshot({ path: `test-results/bar-more-${width}.png` })
  await page.getByRole("menuitem", { name: "Discard" }).click()
  await expect(tab(page, "package.json")).toHaveAccessibleName("package.json")
  await shown("package.json")
})

test("a line of three million characters is read, found in and copied whole", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await open(page, "long-lines")
  await row(page, "bundle.min.js").click()
  const box = page.locator(".files-long"), search = page.getByRole("search").getByRole("status"), here = page.locator(".files-long mark[data-current]")
  const further = page.getByRole("button", { name: "Further in this line" }), earlier = page.getByRole("button", { name: "Earlier in this line" })
  await expect(box.locator("[data-line='1'] [data-text]")).toContainText("function t0(")
  await expect(further).toHaveCount(1)
  await expect(earlier).toHaveCount(0)
  for (const wrap of [false, true]) {
    if (wrap) await page.getByRole("button", { name: "Wrap long lines" }).click()
    await box.focus()
    await page.keyboard.press("ControlOrMeta+f")
    for (const words of ["label-9000", "label-20000", "label-3\""]) {
      await page.keyboard.press("ControlOrMeta+a")
      await page.keyboard.type(words)
      await expect(search).toContainText("1 of 1")
      await expect(here).toHaveText(words)
      await expect(here).toBeInViewport({ ratio: 1 })
    }
    await page.keyboard.press("Escape")
    // One part after another, and back.
    const first = await box.locator("[data-line='1'] [data-text]").textContent()
    if (wrap) { await box.focus(); await page.keyboard.press("End"); await expect(box.getByText("// the end")).toBeInViewport(); await page.keyboard.press("Home") }
    await further.evaluate(button => button.click())
    await expect(earlier).toHaveCount(1)
    await expect(earlier).toBeInViewport()
    expect(await box.locator("[data-line='1'] [data-text]").textContent()).not.toBe(first)
    await earlier.click()
    await expect(further).toBeInViewport()
  }
  await box.locator("[data-line='1'] [data-text]").evaluate(text => getSelection().selectAllChildren(text))
  await page.keyboard.press("ControlOrMeta+c")
  await expect.poll(() => page.evaluate(async () => { const text = await navigator.clipboard.readText(); return [text.startsWith("function t0("), text.length > 3_000_000, text.includes("\n")] })).toEqual([true, true, false])
})

test("a tree in a box without a height shows its rows, up to a limit", async ({ page }) => {
  await open(page, "trees-without-a-height")
  const few = page.getByRole("region", { name: "A few" }), many = page.getByRole("region", { name: "Many" }), tall = box => box.evaluate(element => element.clientHeight)
  await expect(few.getByRole("treeitem").last()).toBeInViewport({ ratio: 1 })
  const before = await tall(few), rows = await few.getByRole("treeitem").count()
  await few.getByRole("treeitem").first().click()
  await expect.poll(() => few.getByRole("treeitem").count()).toBeGreaterThan(rows)
  await expect(few.getByRole("treeitem").last()).toBeInViewport({ ratio: 1 })
  expect(await tall(few)).toBeGreaterThan(before)
  expect(await tall(many)).toBe(480)
  await many.hover()
  await page.mouse.wheel(0, 200_000)
  await expect(page.getByRole("treeitem", { name: "note-4999.md" })).toBeInViewport()
  await few.screenshot({ path: "test-results/tree-few.png" })
})

for (const size of [16, 24, 32]) test(`a search lands on its row near the start, the middle and the end, with text of ${size} pixels`, async ({ page }) => {
  // The page's next frame comes late, as on a busy computer: a move that was already on its way must not replace a newer one.
  await page.addInitScript(() => { const next = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = run => window.late ? setTimeout(() => run(performance.now()), 700) : next(run) })
  await open(page, "long-table")
  await page.addStyleTag({ content: `html { font-size: ${size}px } [role=table] { font-size: ${size}px }` })
  const table = page.getByRole("table", { name: "readings.csv" }), count = page.getByRole("search").getByRole("status")
  await expect(page.getByRole("status").filter({ hasText: "rows" })).toHaveText("About 2,000,000 rows")
  await table.focus()
  await page.keyboard.press("End")
  await expect(table.getByText("2000000", { exact: true })).toBeInViewport()
  await page.evaluate(() => { window.late = true })
  await page.getByRole("button", { name: "Find in this file" }).click()
  for (const [words, row] of [["heron", 1_900_000], ["1234", 1234], ["1000001", 1_000_001], ["1999990", 1_999_990], ["heron", 1_900_000], ["porto", 7]]) {
    await page.getByRole("search").getByRole("textbox").fill(words)
    await expect(count).toHaveText(/^1 of/, { timeout: 60_000 })
    const found = table.locator(`[aria-rowindex="${row + 1}"]`)
    await expect(found).toContainText(new RegExp(words, "i"))
    await expect(found).toBeInViewport({ ratio: 1 })
    // It stays there once everything that was under way is over.
    await page.waitForTimeout(900)
    await expect(found).toBeInViewport({ ratio: 1 })
    await expect(found.getByRole("rowheader")).toHaveText(row.toLocaleString("en-US"))
    expect(await found.getByRole("cell").evaluateAll(cells => cells.some(cell => cell.style.background !== ""))).toBe(true)
    if (words === "1000001") await page.screenshot({ path: `test-results/table-found-${size}.png` })
  }
  await page.getByRole("button", { name: "Next match" }).click()
  await expect(count).toHaveText(/^2 of/)
  await expect(table.locator('[aria-rowindex="15"]')).toContainText("Porto")
  await expect(table.locator('[aria-rowindex="15"]')).toBeInViewport({ ratio: 1 })
})

test("a table of two million rows opens at once, goes to its end, and finds a word far down", async ({ page }) => {
  await open(page, "long-table")
  const table = page.getByRole("table", { name: "readings.csv" })
  await expect(table.getByRole("columnheader")).toHaveText(["reading", "town", "degrees", /^note/])
  await expect(table.getByRole("row").nth(1)).toContainText("Osaka")
  await expect(page.getByRole("status").filter({ hasText: "rows" })).toHaveText("About 2,000,000 rows")
  await page.screenshot({ path: "test-results/table-top.png" })
  await table.focus()
  await page.keyboard.press("End")
  await expect(table.getByText("2000000", { exact: true })).toBeInViewport()
  // A number cut short is a different number.
  await expect.poll(() => table.getByText("2000000", { exact: true }).evaluate(cell => cell.scrollWidth - cell.clientWidth)).toBe(0)
  expect(await table.getByRole("row").count()).toBeLessThan(140)
  await page.screenshot({ path: "test-results/table-end.png" })
  await page.getByRole("button", { name: "Find in this file" }).click()
  await page.keyboard.type("heron")
  await expect(page.getByRole("search").getByRole("status")).toHaveText("1 of 1", { timeout: 60_000 })
  await expect(table.getByText("A heron at the door")).toBeInViewport()
  await expect(table.getByRole("rowheader", { name: "1,900,000", exact: true })).toBeInViewport()
  await table.getByText("A heron at the door").click()
  await expect(page.locator("dl")).toContainText("A heron at the door")
  await page.screenshot({ path: "test-results/table-long.png" })
})

test("the whole tree says what happened to each file, and calls a folder by its name", async ({ page }) => {
  await open(page, "marks-and-names")
  const at = name => page.getByRole("treeitem", { name, exact: true })
  await expect(at("parse.ts, Changed")).toBeVisible()
  await expect(at("parse.test.ts, Added")).toBeVisible()
  await expect(at("notes.md")).toBeVisible()
  await expect(at("old-table.tsx, Deleted")).toBeVisible()
  await expect(at("agents, 3 changed")).toHaveAttribute("aria-expanded", "true")
  // A long name keeps its beginning and its ending, and gives way to the word rather than the other way round.
  const long = at("2026-05-03-how-readers-move-between-tables-and-notes.md, Changed")
  const word = await long.locator("[data-item-section=decoration]").boundingBox(), whole = await long.boundingBox()
  expect(word.x + word.width).toBeLessThanOrEqual(whole.x + whole.width)
  await long.screenshot({ path: "test-results/pdf-long-name.png" })
  // The file's name is struck through, and the word beside it is not.
  const struck = node => { for (let at = node; at && at.dataset.type !== "item"; at = at.parentElement) if (getComputedStyle(at).textDecorationLine === "line-through") return true; return false }
  expect(await at("old-table.tsx, Deleted").getByText("Deleted").first().evaluate(struck)).toBe(false)
  expect(await at("old-table.tsx, Deleted").locator("[data-item-section=content] > :first-child").evaluate(struck)).toBe(true)
  // The name is what is read; the path is still said, and shown on pointing.
  const parser = at("Parser, 2 changed, agents/7f3a91c2")
  await parser.hover()
  await expect(parser).toHaveAttribute("title", "agents/7f3a91c2")
  await expect(page.getByRole("treeitem", { name: /^Planner.*agents\/c9921f05/ })).toBeVisible()
  await page.screenshot({ path: "test-results/pdf-marks.png" })
  await parser.click()
  await expect(page.getByRole("status")).toHaveText("agents/7f3a91c2 closed")
  await expect(at("parse.ts, Changed")).toHaveCount(0)
  await expect(parser).toBeVisible()
  await parser.click()
  await at("parse.ts, Changed").click()
  await expect(page.getByRole("status")).toHaveText("agents/7f3a91c2/src/parse.ts")
  await expect(at("parse.ts, Changed")).toHaveAttribute("aria-selected", "true")
  await open(page, "marks-and-names", { theme: "light", width: 390 })
  await parser.click()
  await page.screenshot({ path: "test-results/pdf-marks-light.png" })
})

test("a file whose words are still on their way says Opening once, and its page is never empty or white in the dark", async ({ page }) => {
  await open(page, "slow-rest")
  await expect(page.getByText("Choose a file.")).toBeVisible()
  // The reader's own code is slow too, as it is the first time.
  await page.route("**/*.js", async route => { await new Promise(done => setTimeout(done, 300)); await route.continue() })
  for (const [name, words] of [["notes.md", "article h1"], ["readings.csv", "td, [role=cell]"], ["readings.json", "[data-way]"], ["readings.ts", "[data-line]"]]) {
    await page.evaluate(words => {
      const start = performance.now(), log = window.opening = []
      const deep = root => root.querySelector(words) ?? [...root.querySelectorAll("*")].map(element => element.shadowRoot && deep(element.shadowRoot)).find(Boolean)
      const look = () => {
        const says = [...document.querySelectorAll("[role=status]")].some(element => element.textContent === "Opening" && element.checkVisibility())
        const now = says ? "opening" : deep(document.querySelector("[data-files]")) ? "words" : "empty"
        if (now !== log.at(-1)?.now) log.push({ now, at: Math.round(performance.now() - start) })
        if (window.opening === log) requestAnimationFrame(look)
      }
      window.look = look
    }, words)
    await row(page, name).click()
    await page.evaluate(() => window.look())
    const views = []
    for (let i = 0; i < 8; i++) { views.push((await page.screenshot(i === 5 ? { path: `test-results/opening-${name}.png` } : {})).toString("base64")); await page.waitForTimeout(150) }
    await expect.poll(() => page.evaluate(() => window.opening.at(-1).now), { timeout: 15_000 }).toBe("words")
    await page.waitForTimeout(300)
    const log = await page.evaluate(() => window.opening)
    console.log(name, JSON.stringify(log))
    // The word comes once, and nothing is empty for longer than an eye can see after it.
    const turns = log.filter(({ now, at }, turn) => now !== "empty" || (log[turn + 1]?.at ?? Infinity) - at > 60)
    expect(turns.map(({ now }) => now), name).toEqual(["empty", "opening", "words"])
    const white = await page.evaluate(async views => Promise.all(views.map(async view => {
      const picture = await createImageBitmap(await (await fetch(`data:image/png;base64,${view}`)).blob())
      const canvas = new OffscreenCanvas(picture.width, picture.height), pen = canvas.getContext("2d")
      pen.drawImage(picture, 0, 0)
      const { data } = pen.getImageData(picture.width / 3, 60, picture.width * 2 / 3, picture.height - 60)
      let light = 0
      for (let at = 0; at < data.length; at += 4) if (data[at] > 200 && data[at + 1] > 200 && data[at + 2] > 200) light++
      return light / (data.length / 4)
    })), views)
    expect(Math.max(...white), name).toBeLessThan(0.1)
  }
})

test("in a column the list stands above the file it opened on", async ({ page }) => {
  await open(page, "list-above", { width: 420 })
  await expect(page.getByText("can always be made shorter")).toBeVisible()
  const list = await row(page, "crossings.md").boundingBox(), words = await page.getByText("can always be made shorter").boundingBox()
  expect(list.y).toBeLessThan(words.y)
  await expect(page.getByRole("button", { name: "All files" })).toHaveCount(0)
  await page.screenshot({ path: "test-results/take-above-420.png" })
  await row(page, "README.md").click()
  await expect(page.getByText("Every stop once, then back.")).toBeVisible()
  await expect(row(page, "crossings.md")).toBeVisible()
  await page.getByRole("button", { name: "Hide the tree" }).click()
  await expect(row(page, "crossings.md")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Find a file" })).toBeVisible()
  await page.screenshot({ path: "test-results/take-above-folded-420.png" })
})

test("the list above a file keeps the way to the changes and back to the overview", async ({ page }) => {
  for (const width of [390, 1288]) {
    await open(page, "list-above-with-changes", { width })
    const show = page.getByRole("radiogroup", { name: "Show" })
    await expect(show).toBeVisible()
    await page.screenshot({ path: `test-results/take-above-changes-${width}.png` })
    await show.getByRole("radio", { name: "Changes" }).click()
    await expect(page.getByRole("combobox", { name: "Compare with" })).toBeVisible()
    await page.screenshot({ path: `test-results/take-above-review-${width}.png` })
    await show.getByRole("radio", { name: "Files" }).click()
    await expect(page.getByRole("combobox", { name: "Compare with" })).toHaveCount(0)

    await open(page, "list-above-with-overview", { width })
    const overview = page.getByText("Four files about one route.")
    await expect(overview).toBeVisible()
    await expect(page.getByRole("button", { name: "Routes" })).toHaveCount(1)
    await row(page, "crossings.md").click()
    await expect(page.getByText("can always be made shorter")).toBeVisible()
    await page.screenshot({ path: `test-results/take-above-overview-${width}.png` })
    await page.getByRole("button", { name: "Routes" }).click()
    await expect(overview).toBeVisible()
  }
})

test("a phone keeps a short name whole, and a reader's own action stands with the views", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto("/iframe.html?id=files-file-browser--reader-action&viewMode=story&globals=theme:dark")
  // A touch screen's buttons, as wide as an app may make them.
  await page.addStyleTag({ content: "[data-files] button { min-width: 48px }" })
  const contents = page.getByRole("button", { name: "Contents" }), view = page.getByRole("button", { name: "View: Read" })
  await expect(page.getByText("The words of README.md")).toBeVisible()
  await expect(contents).toBeHidden()
  await expect(page.locator("[data-files] [title='README.md']").last()).toBeVisible()
  await expect(page.locator("[data-files] [data-cut]")).toHaveCount(0)
  await page.screenshot({ path: "test-results/take-above-action-390.png" })
  await view.tap()
  await expect(page.getByRole("menuitemradio", { name: "Read" })).toHaveAttribute("aria-checked", "true")
  await page.waitForTimeout(300)
  await page.screenshot({ path: "test-results/take-above-action-menu-390.png" })
  await page.getByRole("menuitem", { name: "Contents" }).tap()
  await expect(page.getByText("The chapters of README.md")).toBeVisible()
  await view.tap()
  await page.getByRole("menuitemradio", { name: "Source" }).tap()
  await expect(page.getByText("Three of them.")).toBeVisible()
  // Another way to see the file has no chapters.
  await page.getByRole("button", { name: "View: Source" }).tap()
  await expect(page.getByRole("menuitem", { name: "Contents" })).toHaveCount(0)
  await page.keyboard.press("Escape")
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole("radio", { name: "Read" }).click()
  await expect(contents).toBeVisible()
  await context.close()
})

test("an app gives it whose files they are, a wall, folders read later and a reader of its own", async ({ page }) => {
  for (const width of [1288, 390]) {
    await open(page, "hosted", { width })
    const wall = page.getByText("A wall of three files."), whose = page.getByRole("button", { name: "Ada’s files" }), full = page.getByRole("button", { name: "Full screen" })
    await expect(wall).toBeVisible()
    await expect(whose).toBeVisible()
    await expect(full).toBeVisible()
    await page.screenshot({ path: `test-results/take-hosted-wall-${width}.png` })
    if (width === 390) await page.getByRole("button", { name: "All files" }).click()
    await expect(page.getByText("Her computer is gone.")).toBeVisible()
    await page.getByRole("treeitem", { name: /^notes/ }).click()
    await row(page, "first.md").click()
    await expect(page.getByText("Read by the app: notes/first.md")).toBeVisible()
    // It fetches for itself, so nothing was read here.
    expect(await page.evaluate(() => document.documentElement.dataset.reads)).toBeUndefined()
    await expect(page.getByRole("button", { name: "Copy or download" })).toHaveCount(0)
    await page.screenshot({ path: `test-results/take-hosted-file-${width}.png` })
    await page.keyboard.press("Control+p")
    await page.getByRole("combobox", { name: /^Find a file/ }).fill("harbour")
    // A search that missed files says so, whatever it found.
    await expect(page.getByText("2 files could not be read.")).toBeVisible()
    await page.getByRole("combobox", { name: /^Find a file/ }).fill("ada")
    await expect(page.getByRole("option", { name: /routes\.csv.*Ada/ })).toBeVisible()
    await page.getByRole("combobox", { name: /^Find a file/ }).fill("harbour")
    await page.getByRole("option", { name: /One line about harbour\./ }).click()
    // A line is shown where there are lines. Words with no line are found on the page.
    await expect(page.getByText("As it is written: report.md")).toBeVisible()
    await page.keyboard.press("Control+p")
    await page.getByRole("combobox", { name: /^Find a file/ }).fill("bridge")
    await page.getByRole("option", { name: /One line about bridge\./ }).click()
    await expect(page.getByText("Read by the app: report.md")).toBeVisible()
    // The app says when nothing is open.
    await page.getByRole("button", { name: "Back", exact: true }).evaluate(button => button.click())
    await expect(wall).toBeVisible()
    if (width === 390) await page.getByRole("button", { name: "All files" }).click()
    await row(page, "routes.csv").click()
    await expect(page.getByText("121")).toBeVisible()
    if (width === 1288) { await page.getByRole("button", { name: "Overview" }).click(); await expect(wall).toBeVisible() }
  }
})

test("a phone keeps a short name whole beside every button there can be", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ["clipboard-read", "clipboard-write"] })
  const page = await context.newPage()
  await page.goto("/iframe.html?id=files-file-browser--every-button&viewMode=story&globals=theme:dark")
  await page.addStyleTag({ content: "[data-files] button { min-width: 48px }" })
  const view = page.getByRole("button", { name: /^View: / }), find = page.getByRole("button", { name: "Find in this file" })
  await view.tap()
  await page.getByRole("menuitemradio", { name: "Source" }).tap()
  await expect(page.getByText("<!doctype html>")).toBeVisible()
  await expect(page.locator("[data-files] [data-open] [data-cut]")).toHaveCount(0)
  await expect(find).toBeHidden()
  await expect(page.getByRole("button", { name: "Copy or download" })).toBeHidden()
  await page.screenshot({ path: "test-results/take-every-button-390.png" })
  await view.tap()
  await page.waitForTimeout(300)
  await page.screenshot({ path: "test-results/take-every-button-menu-390.png" })
  await page.getByRole("menuitem", { name: "Copy all" }).tap()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("<title>Hello</title>")
  await view.tap()
  await page.getByRole("menuitem", { name: "Find in this file" }).tap()
  await page.getByRole("textbox", { name: "Find in this file" }).fill("Hello")
  await expect(page.getByRole("search").getByText("1 of 1")).toBeVisible()
  // With room for them they stand in the bar, and not in a menu.
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole("button", { name: "Close find" }).click()
  await expect(find).toBeVisible()
  await expect(view).toBeHidden()
  await context.close()
})

test("code comes with a word until its first line stands", async ({ page }) => {
  await page.route(/engine-javascript|shiki/i, async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue() })
  await open(page, "small-work")
  await row(page, "route.py").click()
  await expect(page.getByText("Opening", { exact: true })).toBeVisible()
  await expect(page.getByText("def length(stops):")).toBeVisible()
  await expect(page.getByText("Opening", { exact: true })).toHaveCount(0)
})

test("a cut name is measured again when its font arrives", async ({ page }) => {
  let arrive
  const held = new Promise(done => { arrive = done })
  await page.route("**/late-name.woff2", async route => { await held; await route.fulfill({ path: "node_modules/@fontsource/geist-mono/files/geist-mono-latin-400-normal.woff2", contentType: "font/woff2" }) })
  await open(page, "long-names", { width: 390 })
  const cut = page.locator("[title='conversations/slow-practices-today.json'] [data-cut]").last(), size = () => cut.evaluate(cut => { const { width, height } = cut.parentElement.getBoundingClientRect(); return [width, height] })
  await expect(cut).toBeAttached()
  await page.addStyleTag({ content: "@font-face { font-family: Late; src: url(/late-name.woff2) } [title='conversations/slow-practices-today.json'] { font: 400 15px/20px Late, sans-serif }" })
  await page.setViewportSize({ width: 380, height: 900 })
  await expect.poll(() => page.evaluate(() => document.fonts.status)).toBe("loading")
  await page.waitForTimeout(200)
  const before = await cut.getAttribute("data-cut"), box = await size()
  arrive()
  await expect(cut).not.toHaveAttribute("data-cut", before)
  expect(await cut.evaluate(cut => cut.scrollWidth <= cut.clientWidth)).toBe(true)
  // Only the letters changed, so nothing but the font says it.
  expect(await size()).toEqual(box)
})

test("the views fold only where the open file's name needs their room", async ({ page }) => {
  const switcher = page.getByRole("radiogroup", { name: "View" }), menu = page.getByRole("button", { name: /^View: / }), cut = page.locator("[role=tab][aria-selected=true] [data-cut], [data-open] [data-cut]")
  const long = "what-people-practise-most-slowly.md"
  test.setTimeout(120_000)
  const fits = () => page.evaluate(() => { const bar = document.querySelector("[aria-label=View]").closest("[data-files] > div"); return bar.scrollWidth <= bar.clientWidth })
  for (const [width, type] of [[1440, 16], [1440, 19], [1288, 19], [960, 19], [800, 19], [390, 16], [390, 19]]) {
    await open(page, "reader-action", { width })
    await page.addStyleTag({ content: `html { font-size: ${type}px }` })
    const at = `${width}-${type}`, tree = async () => { const back = page.getByRole("button", { name: "All files" }); if (await back.isVisible()) await back.click() }
    // A short name is whole at every width.
    await expect(page.getByText("The words of README.md")).toBeVisible()
    await expect(cut).toHaveCount(0)
    await expect(switcher.or(menu).filter({ visible: true })).toHaveCount(1)
    expect(await fits(), at).toBe(true)
    if (width >= 1288) await expect(switcher).toBeVisible()
    if (width === 390 && type === 19) await expect(menu).toBeVisible()
    await page.screenshot({ path: `test-results/take-name-short-${at}.png` })
    // Several files are open, and a long one is read.
    await tree()
    await row(page, "first.md").click()
    await tree()
    await row(page, long).click()
    await expect(page.getByText(`The words of notes/${long}`)).toBeVisible()
    await page.screenshot({ path: `test-results/take-name-long-${at}.png` })
    expect(await fits(), at).toBe(true)
    // Cut or not, it ends as the file does. The views stay beside a name that would gain nothing.
    for (const part of await cut.all()) await expect(part).toHaveAttribute("data-cut", /….*\.md$/)
    if (width === 1440 && type === 16) await expect(switcher).toBeVisible()
    if (width <= 800) await expect(menu).toBeVisible()
    if (width >= 800) {
      await tab(page, "README.md").click()
      await expect(page.getByText("The words of README.md")).toBeVisible()
      await expect(cut).toHaveCount(0)
      await page.screenshot({ path: `test-results/take-name-tabs-${at}.png` })
    }
  }
})

test("names that begin alike still differ in a narrow list, and say themselves whole on pointing", async ({ page }) => {
  for (const width of [1288, 390]) {
    await open(page, "names-alike", { width })
    for (const at of [0, 1]) {
      const list = page.locator("[data-list]").nth(at), names = list.locator("[role=treeitem]:not([data-file-tree-sticky-row]) [data-item-section=content] > [data-truncate-container]")
      await expect(names).toHaveCount(6)
      await expect(list.locator("[data-short]").first()).toBeAttached()
      const shown = await names.evaluateAll(names => names.map(name => name.dataset.short ?? name.textContent))
      expect(new Set(shown).size, shown.join(" ")).toBe(6)
      for (const name of ["orders", "readings-from-the-northern-station"]) for (const month of ["03", "04"]) expect(shown.some(words => words[0] === name[0] && words.endsWith(`${at ? "23" : ""}-${month}.csv`)), shown.join(" ")).toBe(true)
      expect(await names.evaluateAll(names => names.every(name => name.getBoundingClientRect().right <= name.closest("[role=treeitem]").getBoundingClientRect().right))).toBe(true)
    }
    const long = row(page, "readings-from-the-northern-station-2023-04.csv").first()
    await long.hover()
    await expect(long).toHaveAttribute("title", "data/readings-from-the-northern-station-2023-04.csv")
    await page.screenshot({ path: `test-results/take-name-alike-${width}.png` })
  }
})

test("the keyboard stays on the views when they fold and come back", async ({ page }) => {
  await open(page, "reader-action", { width: 1440 })
  await page.getByRole("radio", { name: "Read" }).focus()
  await page.setViewportSize({ width: 700, height: 900 })
  await page.addStyleTag({ content: "html { font-size: 24px }" })
  await expect(page.getByRole("button", { name: "View: Read" })).toBeFocused()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.getByRole("radio", { name: "Read" })).toBeFocused()
})

test("a name too long for its bar shows dots where letters are missing", async ({ page }) => {
  for (const width of [320, 390, 700]) {
    await open(page, "long-names", { width })
    const name = page.locator("[title='conversations/slow-practices-today.json']").last(), cut = name.locator("[data-cut]")
    await expect(name).toBeVisible()
    await page.screenshot({ path: `test-results/take-above-long-name-${width}.png` })
    if (width < 700) await expect(cut).toHaveAttribute("data-cut", /^s.*….*\.json$/)
    // Whole letters: what is drawn fits its box.
    for (const part of await cut.all()) expect(await part.evaluate(part => part.scrollWidth <= part.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  // The list cuts them the same way: files that begin alike still differ at their end.
  await open(page, "long-names", { width: 700 })
  const listed = page.getByRole("treeitem").locator("[data-short^=r]")
  await expect(listed).toHaveCount(2)
  for (const [at, month] of [[0, "03"], [1, "06"]]) await expect(listed.nth(at)).toHaveAttribute("data-short", new RegExp(`^r.*…n-2023-${month}\\.csv$`))
  await page.screenshot({ path: "test-results/take-name-list-700.png" })
  // Wider again, it is whole again.
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator("[data-files] [data-cut]")).toHaveCount(0)
})

test("every open file can be copied whole and saved, and a short table fits a phone", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  const code = "def length(stops):\n    return sum(stops)\n"
  for (const width of [390, 1000, 1440]) {
    await open(page, "small-work", { width })
    const list = async () => {
      const back = page.getByRole("button", { name: "All files" })
      if (!await back.isVisible()) return
      await back.click()
      // The button is gone, and the keyboard is still in the browser.
      expect(await page.evaluate(() => !!document.activeElement.closest("[data-files]"))).toBe(true)
    }
    await list()
    await expect(row(page, "uncrossing.webm")).toBeVisible()
    for (const name of ["uncrossing.webm", "street.mp3", "map.png"]) await expect.poll(() => row(page, name).locator("svg use").evaluate(mark => {
      const box = mark.getBoundingClientRect(); return box.width > 5 && box.height > 5
    })).toBe(true)
    await page.screenshot({ path: `test-results/take-list-${width}.png` })
    await row(page, "routes.csv").click()
    const table = page.getByRole("region", { name: "routes.csv" })
    await expect(table.getByRole("cell", { name: "119.8" })).toBeInViewport({ ratio: 1 })
    expect(await table.evaluate(box => box.scrollWidth <= box.clientWidth)).toBe(true)
    expect(await table.evaluate(box => [...box.querySelectorAll("th, td")].every(cell => cell.scrollWidth <= cell.clientWidth))).toBe(true)
    await page.screenshot({ path: `test-results/take-table-${width}.png` })
    await list()
    await row(page, "route.py").click()
    await expect(page.getByText("return sum(stops)")).toBeVisible()
    await page.getByRole("button", { name: "Copy or download" }).click()
    await page.screenshot({ path: `test-results/take-menu-${width}.png` })
    await page.getByRole("menuitem", { name: "Copy all" }).click()
    await expect(page.getByText("Copied", { exact: true })).toBeAttached()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code)
    await page.getByRole("button", { name: "Copy or download" }).click()
    const saved = page.waitForEvent("download")
    await page.getByRole("menuitem", { name: "Download" }).click()
    expect((await saved).suggestedFilename()).toBe("route.py")
  }
})

test("a folder is read when it is opened, and says so beside its name", async ({ page }) => {
  await open(page, "folders-read-later", { width: 390 })
  await expect(page.getByRole("treeitem", { name: /^brief\.md/ })).toContainText("In part")
  await row(page, "data").click()
  await expect(row(page, "data")).toContainText("Reading")
  await expect(row(page, "readings.csv")).toBeVisible()
  await expect(row(page, "data")).not.toContainText("Reading")
  await row(page, "raw").click()
  await expect(row(page, "july.csv")).toBeVisible()
  await row(page, "late").click()
  await expect(row(page, "late")).toContainText("Open again")
  await page.screenshot({ path: "test-results/take-later-390.png" })
  await row(page, "late").click()
  await row(page, "late").click()
  await expect(row(page, "found.md")).toBeVisible()
})

for (const width of [1288, 390]) test(`a table of ${width} pixels cuts nothing while it has room, and keeps a figure beside its name`, async ({ page }) => {
  await open(page, "tables", { width })
  /** What each column has and needs, as drawn. */
  const look = name => page.locator(`:is([role=region], [role=table])[aria-label="${name}"]`).evaluate(box => {
    const lines = [...box.querySelectorAll("tr, [role=row]")].filter(line => !line.ariaHidden).map(line => [...line.querySelectorAll(":is(th, td, [role=columnheader], [role=cell]):not([aria-hidden])")])
    const columns = lines[0].map((head, at) => {
      const needs = lines.map(line => line[at]).filter(cell => cell?.textContent).map(cell => {
        const words = document.createRange(); words.selectNodeContents(cell)
        const style = getComputedStyle(cell)
        return words.getBoundingClientRect().width + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      })
      return { name: head.textContent, has: head.getBoundingClientRect().width, needs: Math.max(...needs), cut: lines.some(line => line[at] && line[at].scrollWidth > line[at].clientWidth) }
    })
    return { columns, cut: columns.filter(column => column.cut).map(column => column.name), free: box.getBoundingClientRect().right - lines[0].at(-1).getBoundingClientRect().right, beyond: box.scrollWidth - box.clientWidth }
  })
  const list = async () => { const back = page.getByRole("button", { name: "All files" }); if (await back.isVisible()) await back.click() }
  for (const name of ["towns.csv", "orders.csv", "long-orders.csv", "readings.csv", "notes.csv"]) {
    await list()
    await row(page, name).click()
    const table = page.locator(`:is([role=region], [role=table])[aria-label="${name}"]`)
    await expect(table.getByRole("columnheader").first()).toBeVisible({ timeout: 20_000 })
    await expect(table.getByRole("cell").first()).not.toHaveText("")
    await page.waitForTimeout(500)
    const seen = await look(name)
    await page.screenshot({ path: `test-results/columns-${name}-${width}.png` })
    console.log(name, width, JSON.stringify(seen))
    // A column is as wide as its own text, and only the last one takes what is left, if it holds words.
    const last = seen.columns.at(-1), figure = !name.startsWith("notes") && !name.startsWith("readings")
    for (const column of seen.columns) if (!column.cut && column.needs > 48 && (figure || column !== last)) expect(column.has - column.needs, `${name}: ${column.name}`).toBeLessThan(16)
    if (seen.cut.length || !figure) expect(seen.free, `${name} is full`).toBeLessThan(20)
    if (figure || width > 390) expect(seen.cut).toEqual(name === "notes.csv" ? ["note"] : [])
    if (width > 390) expect(seen.beyond).toBe(0)
  }
})

test("it fills its parent, whatever the parent is", async ({ page }) => {
  for (const width of [390, 1288, 1440, 1920]) for (const place of ["block", "row", "column", "grid"]) {
    await page.setViewportSize({ width, height: 755 })
    await page.goto(`/iframe.html?id=files-file-browser--places&viewMode=story&place=${place}`)
    await expect(page.locator("[data-files]")).toBeVisible()
    const [inside, around] = await page.evaluate(() => ["[data-files]", "[data-place]"].map(at => { const { left, top, width, height } = document.querySelector(at).getBoundingClientRect(); return { left, top, width, height } }))
    expect(inside, `${place} at ${width}`).toEqual(around)
  }
})

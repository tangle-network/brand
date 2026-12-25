import { expect, test } from "playwright/test"

// A chat beside an open sandbox is about 346 px wide. What a table says in its
// last column has to be readable there, at both sizes chat text has had.

async function tables(page, story, fontSize) {
  await page.setViewportSize({ width: 760, height: 900 })
  await page.goto(`/iframe.html?id=markdown-markdown--${story}&viewMode=story&globals=theme:light`)
  await page.locator("[data-markdown-table]").nth(4).waitFor()
  return page.evaluate(async (fontSize) => {
    for (const table of document.querySelectorAll("[data-markdown-table]")) table.style.setProperty("font-size", fontSize, "important")
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return Object.fromEntries([...document.querySelectorAll("[data-table]")].map((card) => {
      const scroller = card.querySelector('[role="region"]')
      const broken = []
      for (const cell of card.querySelectorAll("th, td")) {
        const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT)
        while (texts.nextNode()) for (const { 0: word, index } of texts.currentNode.data.matchAll(/[^\s/-]+/g)) {
          const range = document.createRange()
          range.setStart(texts.currentNode, index)
          range.setEnd(texts.currentNode, index + word.length)
          if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) broken.push(word)
        }
      }
      return [card.dataset.table, { hidden: scroller.scrollWidth - scroller.clientWidth, fades: getComputedStyle(scroller).maskImage !== "none", broken }]
    }))
  }, fontSize)
}

for (const fontSize of ["15px", "16px"]) {
  test(`three and four columns fit a narrow chat at ${fontSize}, and seven show that they go on`, async ({ page }) => {
    const { LEASES, FOUR, REGIONS, FILES } = await tables(page, "tables-in-a-narrow-chat", fontSize)
    expect(LEASES).toEqual({ hidden: 0, fades: false, broken: [] })
    expect(FOUR).toEqual({ hidden: 0, fades: false, broken: [] })
    expect(FILES).toMatchObject({ hidden: 0, fades: false })
    expect(FILES.broken.filter((word) => /^[a-z]+$/.test(word))).toEqual([])
    expect(REGIONS).toMatchObject({ fades: true, broken: [] })
    expect(REGIONS.hidden).toBeGreaterThan(100)
  })
}

test("seven columns fit the full width, also when the font comes late", async ({ page }) => {
  await page.route(/\.woff2/, async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue() })
  const { REGIONS } = await tables(page, "tables-at-full-width", "16px")
  expect(REGIONS).toEqual({ hidden: 0, fades: false, broken: [] })
})

test("a heading stands on the side its column does", async ({ page }) => {
  await tables(page, "tables-at-full-width", "16px")
  const sides = await page.locator('[data-table="TIMES"] tr').evaluateAll((rows) => rows.map((row) => [...row.children].map((cell) => getComputedStyle(cell).textAlign)))
  // Figures go right and mixed text stays left. The author's own side wins over both: left for the numbers, right for what waited.
  const expected = ["left", "left", "right", "right", "right", "left"]
  expect(sides).toEqual([expected, expected, expected])
  await page.locator('[data-table="TIMES"]').screenshot({ path: "test-results/table-times.png" })
})

for (const width of [390, 760]) test(`a number keeps its unit beside it, and the page does not scroll sideways, at ${width}`, async ({ page }) => {
  for (const story of ["tables-in-a-narrow-chat", "tables-at-full-width"]) {
    await tables(page, story, "16px")
    await page.setViewportSize({ width, height: 900 })
    const parted = await page.locator('[data-table="TIMES"] td, [data-table="SPEEDS"] td').evaluateAll((cells) => cells.flatMap((cell) => {
      const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT), places = []
      while (texts.nextNode()) for (let i = 0; i < texts.currentNode.data.length; i++) places.push([texts.currentNode, i])
      const text = places.map(([node, i]) => node.data[i]).join("")
      return [...text.matchAll(/\d[\d.]* (?:tok\/s|min|MB|GB|days|s|h)\b/g)].filter(({ 0: figure, index }) => {
        const range = document.createRange()
        range.setStart(...places[index])
        const [node, at] = places[index + figure.length - 1]
        range.setEnd(node, at + 1)
        return new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1
      }).map(({ 0: figure }) => figure)
    }))
    expect(parted).toEqual([])
    const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (story === "tables-at-full-width") expect(sideways).toBe(0)
  }
  await page.locator('[data-table="SPEEDS"]').screenshot({ path: `test-results/table-speeds-${width}.png` })
})

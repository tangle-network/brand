import { expect, test } from "playwright/test"

for (const width of [1440, 390]) test(`the copy button never covers the end of a long first line at ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto("/iframe.html?id=markdown-markdown--code-block-long-first-line&viewMode=story")
  const blocks = page.locator(".tangle-code-block")
  await expect(blocks).toHaveCount(5)
  await page.evaluate(() => document.fonts.ready)
  // No name or language, a language, a marked line, both, and a file name.
  for (const [at, position] of ["absolute", "absolute", "sticky", "sticky", "sticky"].entries()) {
    const block = blocks.nth(at), tools = block.locator(".tangle-code-tools")
    await block.locator("pre").evaluate((pre) => { pre.scrollLeft = pre.scrollWidth })
    await block.hover()
    await expect(tools).toHaveCSS("opacity", "1")
    await expect(tools).toHaveCSS("position", position)
    const { clear, button } = await block.evaluate((node) => {
      const range = document.createRange()
      range.selectNodeContents(node.querySelector(".tangle-code-line"))
      const text = range.getBoundingClientRect(), box = node.querySelector(".tangle-code-tools").getBoundingClientRect(), pane = node.getBoundingClientRect()
      return { clear: text.right <= box.left || text.top >= box.bottom || text.bottom <= box.top, button: box.right <= pane.right + 1 && box.left >= pane.left && box.top >= pane.top }
    })
    expect(clear, `block ${at + 1} shows the end of its first line`).toBe(true)
    // A marked line and a file name let the pane scroll the tools away with their row.
    if (position === "absolute") expect(button, `block ${at + 1} keeps its tools on the corner`).toBe(true)
  }
  if (process.env.CODE_SHOTS) { await page.mouse.move(0, 0); await blocks.nth(1).hover(); await page.screenshot({ path: `${process.env.CODE_SHOTS}/code-${width}.png` }) }
})

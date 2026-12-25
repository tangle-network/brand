import { expect, test } from "playwright/test"

// An answer, its tables and its tool calls fill the chat's column. A person's words stay in a bubble that leaves room beside it.
for (const width of [390, 1440]) {
  test(`an answer fills the column at ${width}, and people keep their bubbles`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto("/iframe.html?id=chat-chatmessage--answer-across-the-column&viewMode=story&globals=theme:light")
    await page.locator("[data-markdown-table]").nth(1).waitFor()
    const shares = await page.evaluate(() => [...document.querySelector(".space-y-4 > .space-y-4").children].map((message) =>
      message.lastElementChild.getBoundingClientRect().width / message.getBoundingClientRect().width))
    expect(shares).toHaveLength(3)
    expect(shares[0]).toBeLessThanOrEqual(0.86)
    expect(shares[1]).toBeLessThanOrEqual(0.86)
    expect(shares[2]).toBeCloseTo(1, 2)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  })
}

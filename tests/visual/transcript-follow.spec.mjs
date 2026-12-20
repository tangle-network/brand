import { expect, test } from "playwright/test"

// A transcript opens held at its last row. Content that gets taller right after, such as a web font
// arriving late, can open a gap before the browser reports the pin's own scroll. That is not the reader leaving.

const STORY = "/iframe.html?id=chat-agenttimeline--full-transcript&viewMode=story"

async function openAtBottom(page) {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(STORY)
  const row = page.getByRole("button", { name: /^Write.*batch-writer\.jitter/ })
  await expect(row).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const gap = () => row.evaluate(el => {
    const pane = el.closest(".overflow-y-auto")
    return pane.scrollHeight - pane.scrollTop - pane.clientHeight
  })
  await expect.poll(gap).toBeLessThan(2)
  return { row, gap }
}

test.describe("A transcript held at its bottom", () => {
  test("stays there when the content grows before the scroll is reported", async ({ page }) => {
    const { row, gap } = await openAtBottom(page)
    // Grow the content and deliver a scroll event in the same task, before any resize callback can run.
    await row.evaluate(el => {
      const pane = el.closest(".overflow-y-auto")
      pane.firstElementChild.style.paddingBottom = "240px"
      pane.dispatchEvent(new Event("scroll"))
    })
    await expect.poll(gap).toBeLessThan(2)
    await expect(page.getByRole("button", { name: "Scroll to bottom" })).toHaveCount(0)
  })
})

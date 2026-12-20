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

  test("lets the reader leave the bottom slowly, and the message area keeps its height", async ({ page }) => {
    const { row, gap } = await openAtBottom(page)
    const paneHeight = () => row.evaluate(el => el.closest(".overflow-y-auto").clientHeight)
    const height = await paneHeight()
    const scrollUp = (step, times) => row.evaluate(async (el, [step, times]) => {
      const pane = el.closest(".overflow-y-auto")
      for (let i = 0; i < times; i++) {
        pane.scrollTop -= step
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      }
    }, [step, times])
    const jump = page.getByRole("button", { name: "Scroll to bottom" })
    // One pixel at a time is a finger drag or a gentle trackpad. Crossing out of the bottom zone shows the
    // button; if that resized the message area, the reader would land back in the zone and be snapped down.
    await scrollUp(1, 90)
    await expect.poll(gap).toBeGreaterThan(80)
    await expect(jump).toBeVisible()
    expect(await paneHeight()).toBe(height)
    await jump.click()
    await expect.poll(gap).toBeLessThan(2)
    await expect(jump).toHaveCount(0)
    expect(await paneHeight()).toBe(height)
  })
})

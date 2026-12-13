import { expect, test } from "playwright/test"

test.use({ video: "on" })

for (const width of [320, 768, 1440]) {
  test(`recent studies measure time, keep the earlier result reachable at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: width === 320 ? "light" : "dark" })
    const list = page.getByRole("list", { name: "Recent studies" })
    for (const state of ["checking-studies", "concurrent-studies"]) {
      await page.goto("/iframe.html?id=chat-work-activity--" + state + "&viewMode=story")
      await expect(list).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect(list.getByRole("link")).toHaveCount(2)
      await expect(list.getByText("Gift thresholds", { exact: true })).toBeVisible()
      await expect.poll(() => list.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0)
      await page.screenshot({ path: testInfo.outputPath(state + ".png") })
    }
    const bar = list.getByRole("progressbar", { name: /three people/ })
    await expect(bar).toHaveAttribute("aria-valuetext", "15m 58s of 2h elapsed")
    const visible = await bar.evaluate(el => {
      const { left, width } = el.getBoundingClientRect()
      return (el.firstElementChild.getBoundingClientRect().right - left) / width
    })
    expect(visible).toBeCloseTo(958184 / 7200000, 2)
    await page.keyboard.press("Tab")
    await expect(list.getByRole("link").first()).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(list.getByRole("link").last()).toBeFocused()
    await expect(list.getByRole("link").last()).toHaveAttribute("href", "https://disco.tangle.tools/?study=lean-efx-prices")
  })
}

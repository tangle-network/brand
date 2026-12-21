import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

// A recording of the model control for review: open, search a model, raise thinking, switch to a model without that level.
const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/model-control-media") : null
test.skip(!media, "Recorded only when evidence is requested")
test.use({ viewport: { width: 390, height: 844 }, colorScheme: "dark", hasTouch: true, isMobile: true, video: media ? { mode: "on", size: { width: 390, height: 844 } } : "off" })

test("records the model control on phone", async ({ page }) => {
  const pause = ms => page.waitForTimeout(ms)
  await page.goto("/iframe.html?id=chat-composer--dark-phone&viewMode=story&globals=theme:dark")
  await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished")
  await page.evaluate(() => document.fonts.ready)
  await pause(900)
  await page.locator(".tc-control").click()
  await pause(900)
  const search = page.getByRole("textbox", { name: "Find a model" })
  await search.click()
  await search.pressSequentially("sonnet", { delay: 140 })
  await pause(700)
  await page.getByRole("radio", { name: "Claude Sonnet 4.5" }).click()
  await search.fill("")
  await pause(700)
  const slider = page.getByRole("slider", { name: "Thinking" })
  await slider.scrollIntoViewIfNeeded()
  await slider.focus()
  for (let step = 0; step < 4; step++) { await slider.press("ArrowRight"); await pause(300) }
  await expect(slider).toHaveAttribute("aria-valuetext", "Ultra")
  await pause(600)
  await page.getByRole("radio", { name: "GLM 5.3" }).click()
  const snap = page.getByText("Ultra is not available on GLM 5.3. Using Extended.")
  await expect(snap).toBeVisible()
  await snap.scrollIntoViewIfNeeded()
  await pause(2200)
  await page.keyboard.press("Escape")
  await pause(1400)
  const video = page.video()
  await page.close()
  await mkdir(media, { recursive: true })
  await video.saveAs(path.join(media, "flow-phone.webm"))
})

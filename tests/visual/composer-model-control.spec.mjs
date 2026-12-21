import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

// The model control beside Send, measured rather than looked at:
// no label is cut, the chevron sits beside the label, and on touch every pressable thing is at least 44 by 44.
const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/model-control-media") : null
const story = async (page, id, theme) => {
  await page.goto(`/iframe.html?id=chat-composer--${id}&viewMode=story&globals=theme:${theme}`)
  await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished")
  await page.evaluate(() => document.fonts.ready)
}

// Every visible text box in the control shows all of its text, and the chevron is within 8 px of the last one.
async function measureControl(control) {
  return control.evaluate(button => {
    const shown = [...button.querySelectorAll(".tc-model-name, .tc-level, .tc-meter")]
      .filter(node => getComputedStyle(node).display !== "none")
    const clipped = shown.filter(node => node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)
      .map(node => node.innerText)
    const chevron = button.querySelector(":scope > svg:last-child").getBoundingClientRect()
    const last = shown.at(-1).getBoundingClientRect()
    const control = button.getBoundingClientRect()
    return { clipped, gap: chevron.left - last.right, text: shown.map(node => node.innerText).join(" | "),
      width: control.width, inside: chevron.right <= control.right + 0.5 }
  })
}

async function pressables(page, scope) {
  return page.locator(scope).evaluateAll(roots => roots.flatMap(root =>
    [...root.querySelectorAll("button, input, [role='slider'], [role='radio'], a[href]")].filter(node => {
      const style = getComputedStyle(node), box = node.getBoundingClientRect()
      return box.width > 0 && box.height > 0 && style.visibility !== "hidden" && style.pointerEvents !== "none"
        && !node.closest("[inert]") && node.getAttribute("type") !== "file"
    }).map(node => {
      const box = node.getBoundingClientRect()
      return { name: node.getAttribute("aria-label") || node.textContent.trim().slice(0, 40), width: Math.round(box.width), height: Math.round(box.height) }
    }).filter(({ width, height }) => width < 44 || height < 44)))
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  const phone = width === 390
  const size = `${theme === "dark" ? "Dark" : "Light"}${phone ? "Phone" : "Desktop"}`
  const kebab = s => s.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase()
  test.describe(`Model control at ${width} in ${theme}`, () => {
    test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme, ...(phone ? { hasTouch: true, isMobile: true } : {}) })

    test("shows long names whole, with the chevron beside them", async ({ page }) => {
      await story(page, kebab(`LongNames${size}`), theme)
      const control = page.locator(".tc-control")
      const measured = await measureControl(control)
      expect(measured.clipped, measured.text).toEqual([])
      expect(measured.gap, measured.text).toBeLessThanOrEqual(8)
      expect(measured.inside).toBe(true)
      // The agent is a picture, never initials or a letter.
      await expect(control.locator(".tc-agent-pic [data-product-mark]")).toHaveCount(1)
      await expect(control.locator(".tc-agent-pic svg")).toHaveCount(1)
      if (phone) {
        expect(measured.text).toBe("Fable 5.2 | ")
        await expect(control.locator(".tc-meter")).toBeVisible()
      } else {
        expect(measured.text).toBe("Claude Fable 5.2 | Extended")
      }
      // The placeholder is never cut beside the control: it fits its row, or takes its own row above the buttons.
      const field = page.getByRole("textbox", { name: "Message" })
      const room = await field.evaluate(node => {
        const style = getComputedStyle(node), ruler = document.createElement("canvas").getContext("2d")
        ruler.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
        return node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - ruler.measureText(node.placeholder).width
      })
      expect(room).toBeGreaterThanOrEqual(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      if (media) {
        await mkdir(media, { recursive: true })
        const box = await page.locator(".tc-composer").boundingBox()
        await page.screenshot({ path: path.join(media, `closed-long-${theme}-${width}.png`), clip: { x: Math.max(0, box.x - 16), y: box.y - 16, width: Math.min(width, box.width + 32), height: box.height + 32 } })
      }
    })

    test("keeps a model-only control as wide as its words", async ({ page }) => {
      await story(page, phone ? "model-only-light-phone" : "model-only-dark-desktop", theme)
      const control = page.locator(".tc-control")
      const measured = await measureControl(control)
      expect(measured.clipped).toEqual([])
      expect(measured.gap).toBeLessThanOrEqual(8)
      const toolbar = await page.locator(".tc-toolbar").boundingBox()
      expect(measured.width).toBeLessThan(toolbar.width * 0.6)
    })

    test("opens one menu with search, makers, runners and thinking", async ({ page }) => {
      await story(page, kebab(`ModelMenu${size}`), theme)
      const surface = page.locator(phone ? "[role='dialog']" : ".tc-settings")
      await expect(surface).toBeVisible()
      if (phone) await expect(surface.getByRole("heading", { name: "Agent, model and thinking" })).toBeVisible()
      const models = surface.getByRole("radiogroup", { name: "Model" })
      await expect(models.getByRole("group")).toHaveText([/^Anthropic/, /^Z\.ai/, /^Moonshot AI/, /^OpenAI/, /^DeepSeek/, /^Older models/])
      await expect(models.getByRole("radio", { name: "Claude Fable 5.2" })).toHaveAttribute("aria-checked", "true")
      await expect(models.getByRole("radio", { name: "Claude Fable 5.2" }).locator(".tc-runner")).toHaveText("OpenCode")
      await expect(surface.locator(".tc-menu-foot")).toContainText("Runs on")
      await expect(surface.getByRole("slider", { name: "Thinking" })).toBeAttached()
      // No second menu opens from this one.
      await expect(page.locator("[role='menu']")).toHaveCount(0)
      if (media) {
        await mkdir(media, { recursive: true })
        await page.screenshot({ path: path.join(media, `open-${theme}-${width}.png`) })
      }
      if (phone) expect(await pressables(page, ".tc-composer, [role='dialog']")).toEqual([])
    })

    test("searches twelve runners and counts the ones that can run", async ({ page }) => {
      await story(page, kebab(`Runners${size}`), theme)
      const runners = page.getByRole("radiogroup", { name: "Runs on" })
      await expect(runners.getByRole("radio")).toHaveCount(12)
      await expect(page.locator(".tc-view-head")).toContainText("10 of 12 available")
      for (const id of ["opencode", "claude-code", "codex", "moonshot", "amp", "factory-droids", "cursor", "hermes", "pi", "openclaw", "acp", "prime-agent"])
        await expect(runners.locator(`[data-product-mark="${id}"]`)).toHaveCount(1)
      await expect(runners.locator('[data-product-mark="fallback"]')).toHaveCount(0)
      if (media) {
        await mkdir(media, { recursive: true })
        await page.screenshot({ path: path.join(media, `runners-${theme}-${width}.png`) })
      }
      const search = page.getByRole("textbox", { name: "Find a runner" })
      await search.fill("claude")
      await expect(runners.getByRole("radio")).toHaveCount(1)
      await search.press("Enter")
      await expect(page.getByRole("button", { name: "Runs on Claude Code" })).toBeVisible()
      if (phone) expect(await pressables(page, ".tc-composer, [role='dialog']")).toEqual([])
    })
  })
}

// A recording of the whole choice for the pull request: open, search a model, raise thinking, switch to a model without it.
test.describe("Model control recording", () => {
  test.skip(!media, "Recorded only when evidence is requested")
  for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["phone", { width: 390, height: 844 }]]) {
    test.describe(name, () => {
      test.use({ viewport, colorScheme: "dark", video: { mode: "on", size: viewport },
        ...(name === "phone" ? { hasTouch: true, isMobile: true } : {}) })
      test(`records the flow on ${name}`, async ({ page }) => {
        const pause = ms => page.waitForTimeout(ms)
        await story(page, `${name === "phone" ? "dark-phone" : "dark-desktop"}`, "dark")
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
        for (let step = 0; step < 6; step++) { await slider.press("ArrowRight"); await pause(260) }
        await expect(slider).toHaveAttribute("aria-valuetext", "Ultra")
        await pause(600)
        await page.getByRole("radio", { name: "GLM 5.3" }).click()
        await expect(page.getByText("Ultra is not available on GLM 5.3. Using Extended.")).toBeVisible()
        await page.getByText("Ultra is not available on GLM 5.3. Using Extended.").scrollIntoViewIfNeeded()
        await pause(2200)
        await page.keyboard.press("Escape")
        await pause(1400)
        const video = page.video()
        await page.close()
        await mkdir(media, { recursive: true })
        await video.saveAs(path.join(media, `flow-${name}.webm`))
      })
    })
  }
})

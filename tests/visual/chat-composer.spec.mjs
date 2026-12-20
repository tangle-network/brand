import { mkdir } from "node:fs/promises"
import path from "node:path"
import { expect, test } from "playwright/test"

const media = process.env.CHAT_SHELL_EVIDENCE ? path.resolve("test-results/chat-shell-media") : null
const mark = (parent, id) => parent.locator(`[data-product-mark="${id}"]`)

async function updateStoryArgs(page, storyId, updatedArgs) {
  await page.evaluate(args => {
    window.__STORYBOOK_ADDONS_CHANNEL__.emit("updateStoryArgs", args)
  }, { storyId, updatedArgs })
}

for (const width of [1440, 390]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Composer at ${width} in ${theme}`, () => {
      const phone = width === 390
      const suffix = `${theme}-${phone ? "phone" : "desktop"}`
      test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
      test("chooses an agent, model and effort, attaches a file and stops work", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-composer--${suffix}&viewMode=story`)
        const send = page.getByRole("button", { name: "Send message" })
        await expect(send).toBeDisabled()
        const running = page.locator(".tc-running")
        for (const agent of ["opencode", "codex", "claude-code"]) {
          await expect(mark(running, agent)).toBeVisible()
        }
        if (phone) {
          await expect(running.getByText("12:41 · $0.31 / $2.00", { exact: true })).toBeVisible()
          expect((await running.boundingBox()).height).toBeLessThan(96)
        }
        await page.getByRole("button", { name: "Add to chat" }).click()
        await page.getByRole("menuitem", { name: /notes.md/ }).click()
        await expect(send).toBeEnabled()
        await page.getByLabel("Upload a file").setInputFiles({ name: "survey.csv", mimeType: "text/csv", buffer: Buffer.from("habitat,count") })
        await page.getByRole("button", { name: "Remove notes.md" }).click()
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Remove survey.csv" }).click()
        await expect(send).toBeDisabled()

        const agentTrigger = page.getByRole("button", { name: /^Agent OpenCode/ })
        await expect(mark(agentTrigger, "opencode")).toBeVisible()
        await agentTrigger.click()
        const codex = page.getByRole("radio", { name: "Codex", exact: true })
        await expect(mark(codex, "codex")).toBeVisible()
        await codex.click()
        await expect(codex).toHaveAttribute("aria-checked", "true")
        await codex.press("Home")
        await expect(page.getByRole("radio", { name: "OpenCode" })).toHaveAttribute("aria-checked", "true")

        await page.getByRole("button", { name: "Model GLM 5.3", exact: true }).click()
        await expect(mark(page.getByRole("menuitemradio", { name: "GPT-5.2" }), "openai")).toBeVisible()
        await expect(mark(page.getByRole("menuitemradio", { name: "Claude Sonnet 4.5" }), "anthropic")).toBeVisible()
        if (media) {
          await mkdir(media, { recursive: true })
          await page.screenshot({ path: path.join(media, `composer-models-${theme}-${width}.png`) })
        }
        const older = page.getByRole("menuitem", { name: "Older models" })
        await older.focus()
        await page.keyboard.press("ArrowLeft")
        const model = page.getByRole("menuitemradio", { name: /GPT-4.1 mini/ })
        await expect(page.getByRole("menuitemradio", { name: /GLM 5.1/ })).toBeFocused()
        await model.focus()
        await page.keyboard.press("Enter")
        await expect(page.getByRole("button", { name: "Model GPT-4.1 mini", exact: true })).toBeVisible()
        const slider = page.getByRole("slider", { name: "Thinking" })
        await slider.focus()
        await page.keyboard.press("End")
        await expect(slider).toHaveAttribute("aria-valuetext", "Extra")
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `composer-settings-${theme}-${width}.png`) })
        }
        await page.keyboard.press("Escape")
        await expect(agentTrigger).toBeFocused()
        const suggestion = page.getByRole("button", { name: /Summarize yesterday/ })
        await expect(mark(suggestion, "google-drive")).toBeVisible()
        await suggestion.click()
        const message = page.getByRole("textbox", { name: "Message" })
        await expect(message).toBeFocused()
        await message.press("Shift+Enter")
        await expect(send).toBeEnabled()
        await message.press("Enter")
        await expect(page.getByRole("status")).toHaveText("OpenCode is working")
        await message.fill("Follow up")
        await page.getByRole("button", { name: "Stop" }).click()
        await expect(message).toHaveValue("Follow up")
        await expect(send).toBeEnabled()
        await page.getByRole("button", { name: "Open the play" }).click()
        await expect(page.getByRole("status")).toHaveText(/latest samples/)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      })

      test("resumes a working turn with grouped settings and a file ticket", async ({ page }) => {
        await page.goto(`/iframe.html?id=chat-composer--resumed-${suffix}&viewMode=story`)
        const stop = page.getByRole("button", { name: "Stop" })
        const ticket = page.getByRole("button", { name: "Remove survey-notes.md" })
        await expect(stop).toBeVisible()
        await expect(ticket).toBeVisible()
        await expect(page.locator(".tc-composer")).toHaveAttribute("data-motion", "orbit")
        await expect(page.locator(".tc-running")).toHaveAttribute("data-motion", "orbit")
        if (media) {
          await mkdir(media, { recursive: true })
          await page.evaluate(() => document.fonts.ready)
          await page.screenshot({ path: path.join(media, `composer-resumed-${theme}-${width}.png`) })
        }
        await page.getByRole("button", { name: /^Agent OpenCode/ }).click()
        await expect(page.getByRole("slider", { name: "Thinking" })).toBeVisible()
        await page.keyboard.press("Escape")
        await stop.click()
        const send = page.getByRole("button", { name: "Send message" })
        await expect(send).toBeEnabled()
        await ticket.click()
        await expect(send).toBeDisabled()
      })
    })
  }
}

const draftStates = ["empty", "whitespace", "focus", "typed", "multiline", "mention", "completion", "ime",
  "attachment", "uploading", "failed", "removal", "disabled", "submitting", "running", "stopping", "queued", "rejected", "acknowledged"]
for (const variant of ["chat", "post", "command", "reply"]) {
  for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
    test.describe(`${variant} draft at ${width} in ${theme}`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme })
      test("renders each draft state and preserves the submitted revision", async ({ page }) => {
        test.setTimeout(150000)
        const composer = page.locator(".tc-composer")
        const input = composer.getByRole("textbox")
        const submit = variant === "post" ? "Control+Enter" : "Enter"
        const button = composer.getByRole("button", { name: { chat: "Send message", command: "Run", reply: "Reply", post: "Post" }[variant], exact: true })
        const storyId = `chat-composer--${variant}-draft`
        await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`)
        await expect(composer).toBeVisible()
        for (const state of draftStates) {
          await updateStoryArgs(page, storyId, { state })
          await expect(page.locator("[data-draft-state]")).toHaveAttribute("data-draft-state", state)
          await expect(composer).toHaveAttribute("data-variant", variant)
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
          await expect(input).toBeVisible()
          if (media) {
            await mkdir(media, { recursive: true })
            const box = await composer.boundingBox()
            await page.screenshot({
              path: path.join(media, `draft-${variant}-${theme}-${width}-${state}.png`),
              clip: { x: box.x - 6, y: box.y - 6, width: box.width + 12, height: box.height + 12 },
            })
          }
          if (["empty", "whitespace", "uploading", "failed", "submitting", "disabled"].includes(state)) await expect(button).toBeDisabled()
          if (state === "focus") await expect(input).toBeFocused()
          if (state === "multiline") expect(await input.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true)
          if (state === "failed") {
            await composer.getByRole("button", { name: "Retry" }).click()
            await composer.getByRole("button", { name: "Finish" }).click()
            await expect(button).toBeEnabled()
          }
          if (state === "removal") {
            await composer.getByRole("button", { name: "Remove survey.csv" }).click()
            await expect(composer.getByText("survey.csv")).toHaveCount(0)
          }
          if (state === "completion") {
            await input.press("Enter")
            await expect(input).toHaveValue("/survey")
            await expect(page.getByLabel("Submission count")).toHaveText("0")
          }
          if (state === "mention") {
            await input.press(submit)
            await page.getByRole("button", { name: "Acknowledge" }).click()
            await expect(input).toBeEmpty()
            await expect(page.getByLabel("Submission count")).toHaveText("1")
          }
          if (state === "ime") {
            await input.dispatchEvent("keydown", { key: "Enter", ctrlKey: true, isComposing: true })
            await expect(page.getByLabel("Submission count")).toHaveText("0")
          }
          if (state === "typed") {
            const node = await input.elementHandle()
            await page.setViewportSize({ width: width === 390 ? 1440 : 390, height: 844 })
            expect(await node.evaluate(el => el.isConnected)).toBe(true)
            await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
            await input.dispatchEvent("keydown", { key: "Enter", ctrlKey: true, repeat: true })
            await expect(page.getByLabel("Submission count")).toHaveText("0")
            await input.press(variant === "post" ? "Enter" : "Shift+Enter")
            await expect(input).toHaveValue(/\n/)
          }
          if (state === "attachment") {
            await input.press(submit)
            await input.press(submit)
            await expect(page.getByLabel("Submission count")).toHaveText("1")
            await page.getByRole("button", { name: "Reject" }).click()
            await expect(composer.getByRole("button", { name: "Remove survey.csv" })).toBeVisible()
            await button.click()
            await input.fill("A later draft")
            await page.getByRole("button", { name: "Acknowledge" }).click()
            await composer.getByRole("button", { name: "Stop" }).click()
            await expect(input).toHaveValue("A later draft")
          }
        }
      })
    })
  }
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test.describe(`Composer options at ${width} in ${theme}`, () => {
    const phone = width === 390
    test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
    test("supports optional picker and editor slots", async ({ page }) => {
      const storyId = "chat-composer--settings"
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`)
      await expect(page.locator(".tc-composer")).toBeVisible()
      for (const state of ["none", "custom", "empty-recents", "unavailable", "no-effort", "custom-effort", "locked"]) {
        await updateStoryArgs(page, storyId, { controlState: state })
        await expect(page.locator("[data-control-state]")).toHaveAttribute("data-control-state", state)
        const composer = page.locator(".tc-composer")
        await expect(composer).toBeVisible()
        if (state === "none") await expect(composer.getByRole("button")).toHaveCount(1)
        if (state === "custom") await expect(composer.getByRole("button", { name: "Publish note" })).toBeVisible()
        if (state === "empty-recents") {
          await page.getByRole("button", { name: "Add to chat" }).click()
          await expect(page.getByRole("menu")).toBeVisible()
          await expect(page.getByRole("group", { name: "Recent files" })).toHaveCount(0)
        }
        if (["unavailable", "no-effort", "custom-effort", "locked"].includes(state)) {
          if (phone && state === "unavailable") {
            const field = composer.getByRole("textbox")
            await field.fill(Array(24).fill("Compare shoreline observations.").join("\n"))
            expect((await field.boundingBox()).height).toBeLessThanOrEqual(844 * 0.3 + 1)
          }
          await page.getByRole("button", { name: /^Agent OpenCode/ }).click()
          if (phone) {
            const sheet = page.getByRole("dialog")
            await expect(sheet).toBeVisible()
            await expect.poll(() => sheet.evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(845)
            expect(await sheet.evaluate(el => parseFloat(getComputedStyle(el).paddingBottom))).toBeGreaterThanOrEqual(12)
          }
          if (state === "no-effort") await expect(page.getByRole("slider")).toHaveCount(0)
          if (state === "custom-effort") {
            const draft = page.getByRole("radio", { name: "Draft", exact: true })
            await draft.click()
            await expect(draft).toHaveAttribute("aria-checked", "true")
            await expect(composer.getByRole("textbox", { includeHidden: true })).toHaveValue("Review the shoreline observations.")
          }
          if (state === "locked") await expect(page.getByText("Survey policy locks reasoning at Deep")).toBeVisible()
          if (state === "unavailable") {
            await page.getByRole("button", { name: /^Model Archived/ }).click()
            await expect(page.getByRole("menuitemradio", { name: /Archived/ })).toBeDisabled()
          }
        }
        if (media) await page.screenshot({ path: path.join(media, `options-${state}-${theme}-${width}.png`) })
      }
    })
  })
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test(`terminal history and completion at ${width} in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto(`/iframe.html?id=chat-composer--terminal&globals=theme:${theme}`)
    const input = page.getByRole("textbox", { name: "Command" })
    await input.fill("/sur")
    await input.press("Enter")
    await expect(input).toHaveValue("/survey")
    await expect(page.getByLabel("Command history")).toBeEmpty()
    await input.press("Enter")
    await input.press("ArrowUp")
    await expect(input).toHaveValue("/survey")
    await expect(page.getByLabel("Command history")).toHaveText("/survey")
    if (media) await page.screenshot({ path: path.join(media, `terminal-${theme}-${width}.png`) })
  })
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test.describe(`Effort and motion at ${width} in ${theme}`, () => {
    const phone = width === 390
    test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
    test("opens at each saved effort and keeps reduced motion stationary", async ({ page }) => {
      const storyId = "chat-composer--settings"
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}&args=initialEffort:0`)
      const composer = page.locator(".tc-composer")
      await expect(composer).toBeVisible()
      for (const [level, label] of ["Off", "Quick", "Standard", "Extended", "Extra"].entries()) {
        await updateStoryArgs(page, storyId, { initialEffort: level, initialModel: "moonshot/kimi-k3" })
        const trigger = new RegExp(`^Agent OpenCode, .*thinking ${label}$`)
        await composer.getByRole("button", { name: trigger }).click()
        await expect(page.getByRole("slider", { name: "Thinking" })).toHaveAttribute("aria-valuetext", label)
        if (media) await page.screenshot({ path: path.join(media, `effort-${level}-${theme}-${width}.png`) })
      }
      await page.emulateMedia({ reducedMotion: "reduce" })
      await page.goto(`/iframe.html?id=chat-composer--resumed-${theme}-${phone ? "phone" : "desktop"}`)
      await expect(page.locator(".tc-composer > .tc-orbit rect")).toHaveCSS("animation-name", "none")
      await expect(page.getByRole("button", { name: "Stop" })).toBeVisible()
      if (media) await page.screenshot({ path: path.join(media, `orbit-reduced-${theme}-${width}.png`) })
    })
  })
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test(`thinking follows the model and harness at ${width} in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto(`/iframe.html?id=chat-composer--thinking-follows-the-model&globals=theme:${theme}`)
    const slider = page.getByRole("slider", { name: "Thinking" })
    await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished")
    // The play function finishes by returning to Claude and focusing the restored Ultra stop.
    await expect(slider).toHaveAttribute("aria-valuetext", "Ultra")
    await expect(page.getByRole("button", { name: "Model Claude Sonnet 4.5", exact: true })).toBeVisible()
    await expect(slider).toBeFocused()
    await page.getByRole("button", { name: "Runs on OpenCode" }).click()
    await page.getByRole("menuitemradio", { name: "Codex" }).click()
    await expect(slider).toHaveAttribute("aria-valuetext", "Ultra")
    await expect(slider).toHaveAttribute("aria-valuemax", "5")
    await slider.press("Home")
    await expect(slider).toHaveAttribute("aria-valuetext", "Quick")
    await slider.press("ArrowRight")
    await expect(slider).toHaveAttribute("aria-valuetext", "Standard")
    await page.getByRole("button", { name: "Runs on Codex" }).click()
    await page.getByRole("menuitemradio", { name: "OpenCode" }).click()
    await expect(slider).toHaveAttribute("aria-valuemax", "6")
    await page.getByRole("button", { name: "Model GPT-5.2", exact: true }).click()
    const search = page.getByRole("textbox", { name: "Find a model" })
    await search.fill("missing")
    await expect(page.getByText("No matches")).toBeVisible()
    await search.fill("moonshot")
    await expect(page.getByRole("menuitemradio")).toHaveCount(1)
    await search.press("ArrowDown")
    await expect(page.getByRole("menuitemradio", { name: /Kimi K3/ })).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(slider).toHaveAttribute("aria-valuetext", "Standard")
    await page.getByRole("button", { name: "New", exact: true }).click()
    await expect(page.getByRole("radio", { name: "Agent 5" })).toBeChecked()
  })
}

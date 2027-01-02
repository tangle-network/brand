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

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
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
      // A description says what the action does, so all of it shows.
      const detail = page.getByRole("menuitem", { name: /Files and photos/ }).locator("small")
      expect(await detail.evaluate(node => node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight)).toBe(true)
      if (media) {
        await mkdir(media, { recursive: true })
        await page.screenshot({ path: path.join(media, `attach-menu-${theme}-${width}.png`) })
      }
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
      await expect(mark(page.getByRole("option", { name: /^GPT-5.2/ }), "openai")).toBeVisible()
      await expect(mark(page.getByRole("option", { name: /^Claude Sonnet 4.5/ }), "anthropic")).toBeVisible()
      if (media) {
        await mkdir(media, { recursive: true })
        await page.screenshot({ path: path.join(media, `composer-models-${theme}-${width}.png`) })
      }
      const search = page.getByRole("combobox", { name: "Find a model" })
      const rows = page.getByRole("listbox", { name: "Models" })
      // Six whole rows without scrolling on a desktop, five on a phone.
      const whole = () => rows.evaluate(list => {
        const view = list.getBoundingClientRect()
        return [...list.querySelectorAll("[role=option]")].filter(row => {
          const box = row.getBoundingClientRect()
          return box.top >= view.top - 1 && box.bottom <= Math.min(view.bottom, innerHeight) + 1
        }).length
      })
      await expect.poll(whole).toBeGreaterThanOrEqual(phone ? 5 : 6)
      await search.fill("gpt 4 1")
      await expect(page.getByRole("option")).toHaveCount(1)
      await expect(page.getByRole("option", { name: /GPT-4.1 mini/ })).toBeVisible()
      if (media) await page.screenshot({ path: path.join(media, `composer-search-${theme}-${width}.png`) })
      await expect(page.getByRole("option", { name: /GPT-4.1 mini/ })).toHaveAttribute("aria-selected", "true")
      await search.fill("sol openai")
      await expect(page.getByRole("option", { name: /GPT-6.2 Sol/ })).toHaveAttribute("aria-selected", "true")
      await search.press("Enter")
      await expect(page.getByRole("button", { name: "Model GPT-6.2 Sol", exact: true })).toBeVisible()
      const slider = page.getByRole("slider", { name: "Thinking" })
      await slider.focus()
      await page.keyboard.press("End")
      await expect(slider).toHaveAttribute("aria-valuetext", /^(Extra high|Max)$/)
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

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test(`Escape gives the keyboard back to the button at any moment at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto(`/iframe.html?id=chat-composer--${theme}-${width === 390 ? "phone" : "desktop"}&viewMode=story`)
    // The list takes a second to come and go, so each key below lands while it does.
    await page.addStyleTag({ content: ".tc-choices-panel, .tc-choices-sheet { animation-duration: 1s !important; }" })
    const trigger = page.getByRole("button", { name: /^Agent OpenCode/ })
    const closed = async () => {
      await expect(trigger).toBeFocused()
      await expect(page.locator(".tc-settings")).toHaveCount(0)
    }
    await trigger.click()
    await page.keyboard.press("Escape")
    await closed()
    // Choosing a model closes the list, and so does Escape. The next Escape closes the settings.
    for (const key of ["Enter", "Escape"]) {
      await trigger.click()
      await page.getByRole("button", { name: /^Model / }).click()
      await expect(page.getByRole("option", { selected: true })).toBeVisible()
      await page.keyboard.press(key)
      await page.keyboard.press("Escape")
      await closed()
    }
  })
}

const draftStates = ["empty", "whitespace", "focus", "typed", "multiline", "mention", "completion", "ime",
  "attachment", "uploading", "failed", "removal", "disabled", "submitting", "running", "stopping", "queued", "rejected", "acknowledged"]
for (const [variant, width, theme] of [["chat", 1440, "dark"], ["post", 390, "light"], ["command", 1440, "light"], ["reply", 390, "dark"]]) {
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

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test.describe(`Composer options at ${width} in ${theme}`, () => {
    const phone = width === 390
    test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
    test("supports optional picker and editor slots", async ({ page }) => {
      const storyId = "chat-composer--settings"
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`)
      await expect(page.locator(".tc-composer")).toBeVisible()
      for (const state of ["none", "custom", "empty-recents", "unavailable"]) {
        await updateStoryArgs(page, storyId, { controlState: state })
        await expect(page.locator("[data-control-state]")).toHaveAttribute("data-control-state", state)
        const composer = page.locator(".tc-composer")
        await expect(composer).toBeVisible()
        if (state === "none") await expect(composer.getByRole("button")).toHaveCount(1)
        if (state === "custom") await expect(composer.getByRole("button", { name: "Publish note" })).toBeVisible()
        if (state === "empty-recents") {
          // With one thing to add and no recent files, the button does it without a menu.
          await expect(composer.getByRole("button", { name: "Add to chat" })).toHaveCount(0)
          const chooser = page.waitForEvent("filechooser")
          await composer.getByRole("button", { name: "Files and photos" }).click()
          await chooser
        }
        if (state === "unavailable") {
          if (phone) {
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
          await page.getByRole("button", { name: /^Model Archived/ }).click()
          await expect(page.getByRole("option", { name: /Archived/ })).toBeDisabled()
        }
        if (media) await page.screenshot({ path: path.join(media, `options-${state}-${theme}-${width}.png`) })
      }
    })
  })
}

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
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

for (const [width, theme] of [[1440, "dark"], [390, "light"]]) {
  test.describe(`Effort and motion at ${width} in ${theme}`, () => {
    const phone = width === 390
    test.use({ viewport: { width, height: phone ? 844 : 900 }, colorScheme: theme })
    test("opens at each saved effort and keeps reduced motion stationary", async ({ page }) => {
      const storyId = "chat-composer--settings"
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}&args=initialHarness:claude-code;initialModel:anthropic/claude-opus-5-5`)
      const composer = page.locator(".tc-composer")
      await expect(composer).toBeVisible()
      for (const [level, label] of [["low", "Low"], ["medium", "Medium"], ["high", "High"], ["ultracode", "Max"]]) {
        await updateStoryArgs(page, storyId, { initialThinking: level, initialHarness: "claude-code", initialModel: "anthropic/claude-opus-5-5" })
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

for (const width of [1440, 390]) {
  test(`thinking follows the model and harness at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto("/iframe.html?id=chat-composer--thinking-follows-the-model&globals=theme:light")
    const slider = page.getByRole("slider", { name: "Thinking" })
    await slider.press("End")
    await expect(slider).toHaveAttribute("aria-valuetext", "Max")
    if (media) await page.screenshot({ path: path.join(media, `thinking-claude-code-opus-${width}.png`) })
    const runOn = async (from, to) => {
      await page.getByRole("button", { name: `Runs on ${from}` }).click()
      await page.getByRole("option", { name: to }).click()
      if (media) await page.screenshot({ path: path.join(media, `thinking-${to.toLowerCase().replaceAll(" ", "-")}-${width}.png`) })
    }
    await runOn("Claude Code", "Kimi Code")
    await expect(slider).toHaveAttribute("aria-valuetext", "Max")
    await runOn("Kimi Code", "OpenClaw")
    await expect(slider).toHaveAttribute("aria-valuetext", "Max")
    await runOn("OpenClaw", "Codex")
    await expect(slider).toHaveAttribute("aria-valuetext", "Extra high")
    await expect(page.getByText("Max is not available on GPT-5.2. Using Extra high.")).toBeVisible()
    await slider.press("ArrowLeft")
    await expect(slider).toHaveAttribute("aria-valuetext", "High")
    await runOn("Codex", "OpenCode")
    await page.getByRole("button", { name: "Model GPT-5.2", exact: true }).click()
    const search = page.getByRole("combobox", { name: "Find a model" })
    await search.fill("missing")
    await expect(page.getByText("No model matches. Try a maker, such as DeepSeek.")).toBeVisible()
    await search.fill("moonshot/kimi-k3")
    await expect(page.getByRole("option")).toHaveCount(1)
    await expect(page.getByRole("option", { name: /Kimi K3/ })).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Enter")
    await expect(slider).toHaveAttribute("aria-valuetext", "High")
    await page.getByRole("button", { name: "Model Kimi K3", exact: true }).click()
    await page.getByRole("option", { name: /Llama 3.3 70B/ }).click()
    await expect(slider).toHaveCount(0)
    await expect(page.getByText("Llama 3.3 70B has no thinking levels.")).toBeVisible()
    if (media) await page.screenshot({ path: path.join(media, `thinking-none-${width}.png`) })
    // A model without levels does not forget the one that was chosen.
    await page.getByRole("button", { name: "Model Llama 3.3 70B", exact: true }).click()
    await page.getByRole("option", { name: /Kimi K3/ }).click()
    await expect(slider).toHaveAttribute("aria-valuetext", "High")
    await page.getByRole("button", { name: "New", exact: true }).click()
    await expect(page.getByRole("radio", { name: "Agent 5" })).toBeChecked()
  })
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test(`every agent is a face in rows of four at ${width} in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 })
    await page.goto(`/iframe.html?id=chat-composer--many-agents&globals=theme:${theme}`)
    await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished")
    const row = page.locator(".tc-tile-row")
    const tiles = row.getByRole("radio")
    await expect(tiles).toHaveCount(14)
    if (media) {
      await mkdir(media, { recursive: true })
      await page.screenshot({ path: path.join(media, `many-agents-${theme}-${width}.png`) })
    }
    const read = await row.evaluate(node => {
      const box = element => element.getBoundingClientRect()
      const every = [...node.querySelectorAll('[role="radio"], .tc-new')]
      return {
        perRow: Object.values(Object.groupBy(every, tile => Math.round(box(tile).top))).map(tiles => tiles.length),
        sideways: node.scrollWidth - node.clientWidth,
        faces: [...new Set(every.map(tile => Math.round(box(tile.querySelector(".tc-choice-mark, .tc-new > span")).width)))],
        wider: every.filter(tile => tile.scrollWidth > tile.clientWidth + 1).map(tile => tile.textContent),
        tall: [...node.querySelectorAll(".tc-tile-name")].filter(name => box(name).height > 2 * parseFloat(getComputedStyle(name).lineHeight) + 1).map(name => name.textContent),
        cutShort: [...node.querySelectorAll(".tc-tile-name")].filter(name => name.scrollHeight > name.clientHeight + 1).map(name => name.closest("[title]").title),
      }
    })
    const { cutShort, ...layout } = read
    expect(layout).toEqual({ perRow: [4, 4, 4, 3], sideways: 0, faces: [52], wider: [], tall: [] })
    // Only a name too long for two lines ends early, and its whole name is in the tooltip.
    for (const name of cutShort) expect(["Shoreline survey lead", "Counterexamplehunter"]).toContain(name)
    const added = row.getByRole("button", { name: "New", exact: true })
    await added.click()
    await expect(tiles).toHaveCount(15)
    await expect(added).toBeInViewport({ ratio: 1 })
  })
}

test("a settings form offers every level the catalog lists, by the agent's own name", async ({ page }) => {
  await page.goto("/iframe.html?id=chat-composer--thinking-field&globals=theme:light")
  await page.waitForFunction(() => window.__STORYBOOK_PREVIEW__?.currentRender?.phase === "finished")
  await expect(page.getByRole("slider").nth(2)).toHaveAttribute("aria-valuetext", "Ultra")
})

// The row's centre line, read from the layout and from the drawn letters.
async function centreLine(page) {
  const composer = page.locator(".tc-composer")
  const at = await composer.evaluate(node => {
    const field = node.querySelector("textarea"), style = getComputedStyle(field), box = field.getBoundingClientRect()
    const centre = element => { const r = element.getBoundingClientRect(); return r.top + r.height / 2 }
    const top = box.top + parseFloat(style.borderTopWidth) + parseFloat(style.paddingTop)
    return { expanded: node.dataset.expanded, line: top + parseFloat(style.lineHeight) / 2, lineTop: top, lineHeight: parseFloat(style.lineHeight),
      send: centre(node.querySelector(".tc-send")), plus: centre(node.querySelector(".tc-plus")),
      fieldBottom: box.bottom, sendTop: node.querySelector(".tc-send").getBoundingClientRect().top, height: node.getBoundingClientRect().height,
      left: box.left + parseFloat(style.paddingLeft), width: box.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) }
  })
  // The letters' own middle: the rows of the first line that hold ink, from ascender top to baseline.
  const clip = { x: at.left, y: at.lineTop, width: Math.min(at.width, 200), height: at.lineHeight }
  const png = (await page.screenshot({ clip, caret: "hide", animations: "disabled" })).toString("base64")
  const ink = await page.evaluate(async source => {
    const image = new Image(); image.src = `data:image/png;base64,${source}`; await image.decode()
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height })
    const context = canvas.getContext("2d"); context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, image.width, image.height)
    const light = i => (data[i] + data[i + 1] + data[i + 2]) / 3
    const ground = light(0), rows = []
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) if (Math.abs(light((y * image.width + x) * 4) - ground) > 60) { rows.push(y); break }
    return rows.length ? (rows[0] + rows.at(-1) + 1) / 2 : null
  }, png)
  return { ...at, ink: ink == null ? null : at.lineTop + ink }
}

for (const width of [1440, 390]) {
  test.describe(`Composer centre line at ${width}`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: "dark" })
    test("keeps a one-line draft on the buttons' centre line and moves a longer one above them", async ({ page }) => {
      await page.goto("/iframe.html?id=chat-composer--one-line-draft&viewMode=story&globals=theme:dark")
      const field = page.locator(".tc-composer textarea")
      await field.fill("Mark the tide holes")
      await page.evaluate(() => document.fonts.ready)
      let at = await centreLine(page)
      expect(at.expanded).toBe("false")
      expect(Math.abs(at.line - at.send)).toBeLessThanOrEqual(1)
      expect(Math.abs(at.line - at.plus)).toBeLessThanOrEqual(1)
      expect(Math.abs(at.ink - at.send)).toBeLessThanOrEqual(1.5)
      const oneRow = at.height

      await field.press("End")
      await page.keyboard.type(", then compare them with last spring's survey and mark every site where the count moved")
      at = await centreLine(page)
      expect(at.expanded).toBe("true")
      expect(at.fieldBottom).toBeLessThanOrEqual(at.sendTop)
      expect(at.height).toBeGreaterThan(oneRow)

      await field.fill("Mark the tide holes")
      at = await centreLine(page)
      expect(at.expanded).toBe("false")
      expect(Math.abs(at.line - at.send)).toBeLessThanOrEqual(1)
      await field.press("Shift+Enter")
      await expect(page.locator(".tc-composer")).toHaveAttribute("data-expanded", "true")
    })

    test("puts a draft with a file above the buttons", async ({ page }) => {
      await page.goto("/iframe.html?id=chat-composer--draft-with-file&viewMode=story&globals=theme:dark")
      await expect(page.getByText("survey.csv")).toBeVisible()
      const at = await centreLine(page)
      expect(at.expanded).toBe("true")
      expect(at.fieldBottom).toBeLessThanOrEqual(at.sendTop)
    })

    test("treats the placeholder like a draft", async ({ page }) => {
      await page.goto("/iframe.html?id=chat-composer--chat-draft&viewMode=story&globals=theme:dark")
      const field = page.locator(".tc-composer textarea")
      await expect(field).toHaveValue("")
      await page.evaluate(() => document.fonts.ready)
      const at = await centreLine(page)
      // The full placeholder fits beside the buttons at 1440; at 390 it keeps one line above them.
      if (width === 1440) expect(Math.abs(at.line - at.send)).toBeLessThanOrEqual(1)
      else expect(at.fieldBottom).toBeLessThanOrEqual(at.sendTop)
      expect(await field.evaluate(node => node.scrollHeight <= node.clientHeight)).toBe(true)
      expect((await field.boundingBox()).height).toBeLessThanOrEqual(at.lineHeight + 12)
    })
  })
}

for (const theme of ["dark", "light"]) {
  test(`steps off its panel, without its ring showing through, when a field is a wash in ${theme}`, async ({ page }) => {
    await page.goto(`/iframe.html?id=chat-composer--one-line-draft&viewMode=story&globals=theme:${theme}`)
    const composer = page.locator(".tc-composer")
    await expect(composer).toBeVisible()
    await page.addStyleTag({ path: "packages/brand/src/styles/foundation.css" })
    await composer.evaluate((node, theme) => { node.dataset.testid = "composer-card"; node.closest("main").dataset.theme = theme }, theme)
    const box = await composer.boundingBox()
    // Inside the padding, clear of the border, the corners and every button.
    const points = [[box.x + 40, box.y + 5], [box.x + box.width - 40, box.y + 5], [box.x + box.width / 2, box.y - 60]]
    const read = async () => {
      const png = (await page.screenshot({ caret: "hide", animations: "disabled" })).toString("base64")
      return page.evaluate(async ({ png, points }) => {
        const image = new Image(); image.src = `data:image/png;base64,${png}`; await image.decode()
        const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height })
        const context = canvas.getContext("2d"); context.drawImage(image, 0, 0)
        return points.map(([x, y]) => [...context.getImageData(Math.round(x), Math.round(y), 1, 1).data.slice(0, 3)])
      }, { png, points })
    }
    const apart = (one, other) => Math.max(...one.map((value, index) => Math.abs(value - other[index])))
    await page.evaluate(() => document.activeElement?.blur())
    const [left, right, panel] = await read()
    expect(apart(left, right)).toBeLessThanOrEqual(1)
    expect(apart(left, panel)).toBeGreaterThanOrEqual(10)
    expect(apart(left, panel)).toBeLessThanOrEqual(18)
    await composer.locator("textarea").focus()
    const [focusedLeft, focusedRight] = await read()
    expect(apart(focusedLeft, left)).toBeLessThanOrEqual(1)
    expect(apart(focusedRight, left)).toBeLessThanOrEqual(1)
  })
}

for (const [width, theme] of [[1440, "dark"], [390, "light"], [320, "dark"]]) {
  test(`two rows with joined logos at ${width} in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    await page.goto(`/iframe.html?id=chat-composer--two-rows-with-text&globals=theme:${theme}`)
    const composer = page.locator(".tc-composer")
    const who = composer.getByRole("button", { name: "Agent Keeper of the quarterly harbour survey notes, model DeepSeek V4, runs on OpenCode, thinking Medium", exact: true })
    await expect(who).toHaveAttribute("title", "Keeper of the quarterly harbour survey notes · DeepSeek V4 · OpenCode · Medium thinking")
    for (const id of ["deepseek", "opencode"]) await expect(mark(who, id)).toBeVisible()
    // Measured once the send button has finished moving.
    const read = () => composer.evaluate(async node => {
      await Promise.all(node.getAnimations({ subtree: true }).filter(move => move.effect?.getComputedTiming().endTime !== Infinity).map(move => move.finished.catch(() => {})))
      const box = element => element.getBoundingClientRect()
      const field = box(node.querySelector("textarea"))
      const buttons = [...node.querySelectorAll(".tc-plus, .tc-control, .tc-send")].map(box)
      return { rowBelow: buttons.every(button => button.top >= field.bottom), wide: Math.round(node.clientWidth - field.width) <= 26,
        tall: [...new Set(buttons.map(button => Math.round(button.height)))], inside: buttons.every(button => button.left >= box(node).left && button.right <= box(node).right),
        apart: buttons.every((button, index) => !index || button.left >= buttons[index - 1].right), sideways: document.documentElement.scrollWidth - innerWidth }
    })
    expect(await read()).toEqual({ rowBelow: true, wide: true, tall: [48], inside: true, apart: true, sideways: 0 })
    if (media) {
      await mkdir(media, { recursive: true })
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: path.join(media, `two-rows-${theme}-${width}.png`) })
    }
    await page.goto(`/iframe.html?id=chat-composer--two-rows&globals=theme:${theme}`)
    await expect(composer).toBeVisible()
    expect(await read()).toEqual({ rowBelow: true, wide: true, tall: [48], inside: true, apart: true, sideways: 0 })
    // A host with smaller words gets a smaller box, and a finger keeps its 44px.
    await composer.evaluate(node => node.style.setProperty("--type-composer", "15px"))
    expect(await read()).toEqual({ rowBelow: true, wide: true, tall: [width > 900 ? 36 : 44], inside: true, apart: true, sideways: 0 })
    expect(await composer.locator("textarea").evaluate(node => getComputedStyle(node).lineHeight)).toBe("21px")
    await composer.evaluate(node => node.style.removeProperty("--type-composer"))
    if (media) {
      await page.screenshot({ path: path.join(media, `two-rows-rest-${theme}-${width}.png`) })
      await composer.getByRole("button", { name: /^Agent Disco/ }).click()
      await page.getByRole("button", { name: /^Runs on / }).click()
      await expect(page.getByRole("listbox", { name: "The program it works in" })).toBeVisible()
      await page.waitForTimeout(500)
      await page.screenshot({ path: path.join(media, `runs-on-${theme}-${width}.png`) })
      await page.goto(`/iframe.html?id=chat-composer--choice-states&globals=theme:${theme}`)
      await expect(page.getByRole("alert")).toBeVisible()
      await page.screenshot({ path: path.join(media, `choice-states-${theme}-${width}.png`), fullPage: true })
    }
  })
}

for (const [width, theme] of [[390, "light"], [360, "dark"], [320, "light"]]) {
  test.describe(`one row while empty at ${width} in ${theme}`, () => {
    test.use({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true, colorScheme: theme })
    test("opens on a press in the middle, and rests again when nobody uses it", async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-composer--one-row-while-empty&globals=theme:${theme}`)
      const composer = page.locator(".tc-composer"), field = composer.getByRole("textbox"), send = composer.getByRole("button", { name: "Send message" })
      const height = async () => Math.round((await composer.boundingBox()).height)
      const rests = async () => { await expect(composer).toHaveAttribute("data-expanded", "false"); expect(await height()).toBeLessThanOrEqual(60) }
      const opens = async () => { await expect(composer).toHaveAttribute("data-expanded", "true"); expect(await height()).toBeGreaterThan(90) }
      const outside = () => page.touchscreen.tap(width / 2, 20)
      await expect(field).toBeVisible()
      await rests()
      await expect(send).toHaveCount(0)
      const who = composer.getByRole("button", { name: /^Agent Keeper of the quarterly harbour survey notes, model DeepSeek V4/ })
      await expect(mark(who, "deepseek")).toBeVisible()
      const small = await composer.evaluate(node => [...node.querySelectorAll("button, textarea")].map(item => item.getBoundingClientRect()).filter(box => box.width < 44 || box.height < 44).length)
      expect(small).toBe(0)
      if (media) { await mkdir(media, { recursive: true }); await page.evaluate(() => document.fonts.ready); await page.screenshot({ path: path.join(media, `one-row-${theme}-${width}.png`) }) }

      // Anywhere between the buttons, and the press opens nothing else. A browser gives a press within 10 px of a button to
      // that button, so the first and the last one stand 12 px clear.
      const plus = await composer.getByRole("button", { name: "Add to chat" }).boundingBox(), marks = await who.boundingBox(), box = await composer.boundingBox()
      for (const x of [plus.x + plus.width + 12, (plus.x + plus.width + marks.x) / 2, marks.x - 12]) {
        await page.touchscreen.tap(x, box.y + 8)
        await opens()
        await expect(field).toBeFocused()
        await expect(page.getByRole("dialog")).toHaveCount(0)
        await outside()
        await rests()
      }
      // The gap beside the marks belongs to their button: a browser gives a finger there to the button next to it.
      await page.touchscreen.tap(marks.x - 4, box.y + 8)
      await expect(page.getByRole("dialog")).toBeVisible()
      await rests()
      await page.keyboard.press("Escape")
      await expect(page.getByRole("dialog")).toHaveCount(0)
      await outside()
      await rests()

      await field.tap()
      await page.keyboard.type("Which survey first?")
      await expect(send).toBeEnabled()
      await outside()
      await page.waitForTimeout(400)
      await opens()
      await field.fill("")
      await outside()
      await rests()

      // A menu opened from the row does not move the row, and a file opens the box.
      await composer.getByRole("button", { name: "Add to chat" }).tap()
      await page.getByRole("menuitem", { name: /notes.md/ }).tap()
      await opens()
      await composer.getByRole("button", { name: "Remove notes.md" }).tap()
      await outside()
      await rests()

      // A menu opened from the open box keeps it open.
      await field.tap()
      await opens()
      await who.tap()
      await expect(page.getByRole("dialog")).toBeVisible()
      await page.waitForTimeout(400)
      await opens()
    })
    test("rests after Send, and keeps the focus in the box when Stop goes", async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-composer--one-row-while-empty&globals=theme:${theme}`)
      const composer = page.locator(".tc-composer"), field = composer.getByRole("textbox"), send = composer.getByRole("button", { name: "Send message" }), stop = composer.getByRole("button", { name: "Stop" })
      const rests = () => expect(composer).toHaveAttribute("data-expanded", "false"), opens = () => expect(composer).toHaveAttribute("data-expanded", "true")
      await field.tap()
      await page.keyboard.type("Which survey first?")
      await send.tap()
      await expect(stop).toBeVisible()
      await rests()
      expect((await field.boundingBox()).width).toBeGreaterThanOrEqual(44)
      // What the agent is doing stands beside the words, and a press on it opens the box too.
      await composer.getByRole("status").tap()
      await opens()
      await expect(field).toBeFocused()
      // A phone's Back puts the keyboard away and leaves the cursor in the words.
      await page.setViewportSize({ width, height: 508 })
      await opens()
      await page.setViewportSize({ width, height: 844 })
      await rests()
      await stop.tap()
      await expect(stop).toHaveCount(0)
      await rests()
      await expect(composer).toBeFocused()

      // With a keyboard the cursor is back in the words.
      await field.tap()
      await page.keyboard.type("And then?")
      await send.focus()
      await page.keyboard.press("Enter")
      await rests()
      await expect(stop).toBeFocused()
      await page.keyboard.press("Enter")
      await expect(field).toBeFocused()
      await opens()
    })
    test("keeps Stop in reach while an answer is written", async ({ page }) => {
      await page.goto(`/iframe.html?id=chat-composer--one-row-while-working&globals=theme:${theme}`)
      const composer = page.locator(".tc-composer")
      await expect(composer).toHaveAttribute("data-expanded", "false")
      await expect(composer.getByRole("status")).toBeVisible()
      await composer.getByRole("button", { name: "Stop" }).tap()
      await expect(composer.getByRole("button", { name: "Stop" })).toHaveCount(0)
    })
  })
}

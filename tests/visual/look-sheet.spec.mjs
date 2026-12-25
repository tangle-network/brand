import { expect, test } from "playwright/test"

// Proof only, never merged: prints the shared sidebar and settings frame as contact sheets.
const VIEWS = [1440, 390].flatMap(width => ["light", "dark"].map(theme => ({ width, theme })))

for (const { width, theme } of VIEWS) {
  test(`sheet ${width} ${theme}`, async ({ browser }) => {
    test.setTimeout(120_000)
    const phone = width === 390
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width, height: phone ? 844 : 900 },
      isMobile: phone, hasTouch: phone, colorScheme: theme, reducedMotion: "reduce" })
    const page = await context.newPage()
    const shots = []
    const shoot = async name => { shots.push({ name, data: (await page.screenshot({ type: "jpeg", quality: 82 })).toString("base64") }) }
    const open = async (id, args = "") => {
      await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}${args && `&args=${args}`}`)
      await page.locator("#storybook-root > *").first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
    }
    const sidebar = `chat-sidebar--${theme}-${phone ? "phone" : "desktop"}`
    await open(sidebar, "disclosure:true")
    await shoot("sidebar open")
    await open("chat-sidebar--overflow")
    await shoot("sidebar, a long list")
    if (!phone) {
      await open("chat-sidebar--compact")
      await shoot("sidebar folded")
      await page.getByRole("button", { name: "Field notebook" }).hover()
      await page.waitForTimeout(900)
      await shoot("folded, pointing at a place")
    }
    for (const story of ["index", "detail"]) {
      await open(`primitives-settings-page--${story}`)
      await shoot(`settings ${story}`)
    }
    const column = phone ? 300 : 720, columns = phone ? 4 : 2
    const sheet = await context.newPage()
    await sheet.setViewportSize({ width: columns * (column + 12) + 12, height: 600 })
    await sheet.setContent(`<style>body{margin:12px;background:#777;display:grid;gap:12px;grid-template-columns:repeat(${columns},${column}px);font:14px sans-serif;color:#fff}img{width:100%;display:block}</style>${
      shots.map(shot => `<figure style="margin:0"><figcaption>${width} ${theme} ${shot.name}</figcaption><img src="data:image/jpeg;base64,${shot.data}"></figure>`).join("")}`)
    await sheet.waitForFunction(() => [...document.images].every(image => image.complete))
    const data = (await sheet.screenshot({ type: "jpeg", quality: 64, fullPage: true })).toString("base64")
    const parts = data.match(/.{1,3000}/g)
    process.stdout.write(`\n${parts.map((part, n) => `SHEET ${width}-${theme} ${n + 1}/${parts.length} ${part}`).join("\n")}\n`)
    await context.close()
    expect(shots.length).toBe(phone ? 4 : 6)
  })
}

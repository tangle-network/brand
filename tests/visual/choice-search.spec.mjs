import { expect, test } from "playwright/test"

for (const [width, theme] of [[1288, "light"], [390, "dark"]]) test.describe(`Searching choices at ${width} in ${theme}`, () => {
  test.use({ viewport: { width, height: 755 }, colorScheme: theme })
  const story = (page, id) => page.goto(`/iframe.html?id=chat-choice-panel--${id}&viewMode=story&globals=theme:${theme}`)
  const names = page => page.locator(".tc-choices .tc-choice-name").allTextContents()

  test("every search reaches the app, and the last one wins", async ({ page }) => {
    await story(page, "asks-a-server")
    const asked = async () => JSON.parse(await page.locator("[data-asked]").textContent())
    const field = page.getByRole("combobox")
    await page.locator(".tc-control").click()
    await page.locator("[data-opens=model]").click()
    expect(await asked(), "opening a list asks for nothing").toEqual([])
    await field.click()
    await field.pressSequentially("kimi")
    await expect.poll(asked).toEqual(["k", "ki", "kim", "kimi"])
    await expect(page.getByRole("option", { name: /Kimi K3 Turbo/ })).toBeVisible()
    // The answer to "k" would have arrived by now, and it names one more.
    await page.waitForTimeout(800)
    expect(await names(page)).toEqual(["Kimi K3.1 Pro", "Kimi K3 Turbo"])

    // Going back leaves nothing asked for.
    await page.getByRole("button", { name: "Back" }).click()
    await expect.poll(async () => (await asked()).at(-1)).toBe("")

    // The letter that opens the search over every list is asked for as well, and so is that it was deleted.
    await page.locator("[data-opens=model]").press("k")
    await expect(field).toHaveValue("k")
    await expect.poll(async () => (await asked()).at(-1)).toBe("k")
    await expect(page.getByRole("option", { name: /Kestrel 2/ })).toBeVisible()
    await field.press("Backspace")
    await expect(page.locator("[data-opens=model]")).toBeVisible()
    await expect.poll(async () => (await asked()).at(-1)).toBe("")

    // A model only the server knew stays chosen, and the list opens fresh.
    await page.locator("[data-opens=model]").click()
    await field.fill("turbo")
    await page.getByRole("option", { name: /Kimi K3 Turbo/ }).click()
    await expect(page.locator(".tc-control")).toContainText("Kimi K3 Turbo")
    await expect.poll(async () => (await asked()).at(-1)).toBe("turbo")
    await page.locator(".tc-control").click()
    await expect(page.locator("[data-opens=model]")).toContainText("Kimi K3 Turbo")
    await expect.poll(async () => (await asked()).at(-1)).toBe("")
  })

  test("a short list with a hidden choice has a search field", async ({ page }) => {
    await story(page, "a-few-with-one-hidden")
    await page.getByRole("button", { name: "All shown" }).click()
    await expect(page.getByRole("option")).toHaveCount(3)
    await expect(page.getByRole("combobox")).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(page.getByRole("option")).toHaveCount(0)

    await page.getByRole("button", { name: "One hidden" }).click()
    await expect(page.getByRole("option")).toHaveCount(2)
    await page.getByRole("combobox").fill("tide")
    await page.getByRole("option", { name: /Tide table keeper/ }).click()
    await expect(page.getByRole("button", { name: "One hidden" })).toContainText("Tide table keeper")
  })
})

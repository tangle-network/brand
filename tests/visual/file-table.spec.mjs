import { expect, test } from "playwright/test"

test("the same saved values fit the inspector as the space beside the transcript changes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/iframe.html?id=files-fileartifactpane--field-list&viewMode=story")
  const table = page.getByRole("table", { name: "Schedule.csv" })
  const quantity = table.getByRole("cell", { name: "0", exact: true })
  const field = quantity.getByText("Quantity", { exact: true })
  await expect(quantity).toBeVisible()
  await expect(field).toBeHidden()
  const resize = width => page.locator("#storybook-root").evaluate((el, w) => { el.style.width = w }, width)
  for (const width of ["340px", "100%"]) {
    await resize(width)
    if (width === "100%") await page.setViewportSize({ width: 320, height: 640 })
    await expect(field).toBeVisible()
    await expect(table.getByRole("cell", { name: "East entrance, upper landing" })).toBeVisible()
    await expect(table.getByRole("columnheader")).toHaveCount(4)
    expect(await table.evaluate(node => node.scrollWidth - node.parentElement.clientWidth)).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(field).toBeHidden()
  await expect(quantity).toBeVisible()
})

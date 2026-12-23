import { expect, test } from "playwright/test"

const ring = (locator) => locator.evaluate((node) => node === document.activeElement && node.matches(":focus-visible"))

test("a pointer choice returns focus to the trigger without the keyboard ring; a keyboard choice keeps it", async ({ page }, testInfo) => {
  await page.goto("/iframe.html?id=primitives-dropdownmenu--default&viewMode=story&globals=theme:dark")
  const trigger = page.getByRole("button", { name: "Options" })
  await expect(page.getByRole("menu")).toBeVisible()

  await page.getByRole("menuitem", { name: /Open terminal/ }).click()
  await expect(page.getByRole("menu")).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await ring(trigger), "mouse: focused, no ring").toBe(false)
  await page.screenshot({ path: testInfo.outputPath("after-pointer.png") })

  await page.keyboard.press("Enter")
  await expect(page.getByRole("menu")).toBeVisible()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("menu")).toHaveCount(0)
  await expect(trigger).toBeFocused()
  expect(await ring(trigger), "keyboard: focused with the ring").toBe(true)
})

test("right-click choices align with ordinary items and keep their checked mark at the end", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-popover-collapsible-alertdialog-contextmenu-slider--file-context-menu&viewMode=story")
  await page.getByText("Right-click this file").click({ button: "right" })
  const item = page.getByRole("menuitem", { name: "Copy path" })
  const checked = page.getByRole("menuitemcheckbox", { name: "Show hidden files", checked: true })
  await expect(checked).toBeVisible()
  const labelBox = node => {
    const range = node.ownerDocument.createRange()
    range.selectNodeContents(node.firstChild)
    return range.getBoundingClientRect().toJSON()
  }
  const normalLabel = await item.evaluate(labelBox)
  const checkedLabel = await checked.evaluate(labelBox)
  expect(checkedLabel.left).toBeCloseTo(normalLabel.left, 1)
  expect((await checked.locator("svg").boundingBox()).x).toBeGreaterThan(checkedLabel.right)
  await checked.click()
  await expect(page.getByRole("menu")).toHaveCount(0)
  await page.getByText("Right-click this file").click({ button: "right" })
  await expect(page.getByRole("menuitemcheckbox", { name: "Show hidden files" })).not.toBeChecked()
})

test("a dialog its parent opened returns focus to the control that opened it", async ({ page }) => {
  await page.goto("/iframe.html?id=primitives-dialog-dismissal--opened-by-parent&viewMode=story")
  const opener = page.getByRole("button", { name: "Show output" })
  await opener.press("Enter")
  await expect(page.getByRole("dialog", { name: "Command output" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(opener).toBeFocused()
})

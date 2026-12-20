import { expect, test } from "playwright/test"

for (const width of [390, 1440]) {
  for (const theme of ["dark", "light"]) {
    test(`one painted object per cell at ${width}px in ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/iframe.html?id=primitives-sprite--workbench&viewMode=story&globals=theme:${theme}`)
      const objects = page.locator("[data-work-sprite]")
      await expect(objects).toHaveCount(12)
      const crops = await objects.evaluateAll(async nodes => {
        const crops = nodes.map(node => {
          const css = getComputedStyle(node)
          return [css.backgroundImage, css.backgroundSize, css.backgroundPosition, node.clientWidth, node.clientHeight]
        })
        const sheets = new Set(crops.map(([image]) => image))
        for (const url of sheets) {
          const sheet = new Image()
          sheet.src = url.slice(5, -2)
          await sheet.decode()
          if (sheet.naturalWidth / 3 !== sheet.naturalHeight / 2) throw Error("Sprite cells must be square")
        }
        return crops
      })
      expect(new Set(crops.map(crop => crop[0])).size).toBe(2)
      expect(new Set(crops.map(crop => crop.join(" "))).size).toBe(12)
      for (const [, scale, , w, h] of crops) expect([scale, w, h]).toEqual(["300% 200%", 96, 96])

      await page.goto(`/iframe.html?id=primitives-sprite--idle-light&viewMode=story&globals=theme:${theme}`)
      const light = page.locator("[data-work-sprite=clock]")
      await expect(light).toBeVisible()
      const lightStyle = () => light.evaluate(node => getComputedStyle(node, "::after").animationName)
      await page.emulateMedia({ reducedMotion: "no-preference" })
      await expect.poll(lightStyle).toBe("tangle-work-light")
      await expect(light).toHaveCSS("transform", "none")
      await page.emulateMedia({ reducedMotion: "reduce" })
      await expect.poll(lightStyle).toBe("none")
      await expect(light).toHaveCSS("background-position", "100% 100%")
    })
  }
}

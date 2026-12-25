import { mkdir } from "node:fs/promises"
import path from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test } from "playwright/test"
import { ProductMark } from "../../packages/ui/dist/primitives/product-mark.js"
import { productArtwork } from "../../packages/ui/dist/product-marks/registry.js"

// Storybook serves source assets. Exercise the inlined URLs that consumers install.
for (const width of [390, 1440]) {
  for (const theme of ["dark", "light"]) {
    test.describe(`Packaged product marks at ${width} in ${theme}`, () => {
      test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme })
      test("draws detail inside every mark", async ({ page }) => {
        const catalog = productArtwork.map(({ id, label }) =>
          createElement("li", { key: id }, createElement(ProductMark, { name: id, size: 32 }), label))
        await page.setContent(`<!doctype html><meta charset="utf-8"><style>
          :root { color-scheme: light dark; font: 15px system-ui; }
          body { margin: 20px; background: Canvas; color: CanvasText; }
          ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); padding: 0; gap: 12px; }
          li { display: flex; align-items: center; gap: 10px; }
        </style><h1>Product marks</h1>${renderToStaticMarkup(createElement("ul", null, catalog))}`)
        await page.evaluate(() => Promise.all([...document.images].map(image => image.decode())))
        const marks = page.locator("[data-product-mark]")
        await expect(marks).toHaveCount(productArtwork.length)
        const boxes = await marks.evaluateAll(nodes => nodes.map(node => {
          const { x, y, width, height } = node.getBoundingClientRect()
          return { id: node.dataset.productMark, x, y, width, height }
        }))
        const directory = process.env.CHAT_SHELL_EVIDENCE && path.resolve("test-results/chat-shell-media")
        if (directory) await mkdir(directory, { recursive: true })
        const screenshot = await page.screenshot({ fullPage: true,
          path: directory ? path.join(directory, `packaged-marks-${theme}-${width}.png`) : undefined })
        const blank = await page.evaluate(async ({ png, boxes }) => {
          const bitmap = await createImageBitmap(await (await fetch(png)).blob())
          const canvas = document.createElement("canvas")
          canvas.width = bitmap.width
          canvas.height = bitmap.height
          const context = canvas.getContext("2d", { willReadFrequently: true })
          context.drawImage(bitmap, 0, 0)
          return boxes.filter(({ x, y, width, height }) => {
            const { data } = context.getImageData(Math.round(x), Math.round(y), width, height)
            const pixels = new Uint32Array(data.buffer)
            return pixels.every(pixel => pixel === pixels[0])
          }).map(box => box.id)
        }, { png: `data:image/png;base64,${screenshot.toString("base64")}`, boxes })
        expect(blank).toEqual([])
      })
    })
  }
}

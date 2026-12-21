// Render a local, built Storybook without binding a port or publishing its files.
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import { compileSheet, sheetStyles } from '../packages/brand/src/design-sheet.mjs'

const [input = 'packages/brand/looks', output = 'look-wall', build = 'storybook-static'] = process.argv.slice(2)
const root = path.resolve(build)
const index = JSON.parse(
  await readFile(path.join(root, 'index.json'), 'utf8').catch(() => {
    throw Error('Build Storybook first with pnpm build-storybook --test')
  })
)
const screens = ['workspace', 'feed', 'settings', 'spending', 'controls']
for (const screen of screens)
  if (!index.entries['design-bench--' + screen]) throw Error('Missing bench page ' + screen)
const files = (await readdir(input, { withFileTypes: true }))
  .filter((f) => f.isFile() && f.name.endsWith('.json'))
  .map((f) => f.name)
  .sort()
if (!files.length) throw Error('No JSON sheets in ' + input)
await mkdir(path.join(output, 'pictures'), { recursive: true })
const sheets = []
for (const [i, file] of files.entries()) {
  const item = { id: i, name: path.basename(file, '.json'), warnings: [] }
  try {
    item.sheet = JSON.parse(await readFile(path.join(input, file), 'utf8'))
    const built = compileSheet(item.sheet)
    item.metrics = built.metrics
    item.warnings = built.warnings
    item.css = sheetStyles(built)
  } catch (e) {
    item.error = e.message
  }
  sheets.push(item)
}
const origin = 'http://storybook.local'
const browser = await chromium.launch()
const jobs = screens.flatMap((screen) =>
  ['dark', 'light'].flatMap((mode) => [1440, 390].map((width) => ({ screen, mode, width })))
)
async function render({ screen, mode, width }) {
  const page = await browser.newPage({
    viewport: { width, height: width === 390 ? 844 : 900 },
    deviceScaleFactor: 1,
    colorScheme: mode,
    reducedMotion: 'reduce'
  })
  try {
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      const file = path.resolve(root, '.' + decodeURIComponent(url.pathname))
      if (url.origin !== origin || !file.startsWith(root + path.sep)) return route.abort()
      try {
        await route.fulfill({ path: file })
      } catch {
        await route.fulfill({ status: 404, body: '' })
      }
    })
    await page.goto(origin + '/iframe.html?viewMode=story&id=design-bench--' + screen + '&globals=theme:' + mode)
    await page.locator('#storybook-root main').first().waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((image) => image.decode().catch(() => {})))
    })
    for (const item of sheets) {
      if (item.error) continue
      await page.evaluate(
        async ({ css, base, mode }) => {
          const el = document.documentElement
          el.dataset.theme = base === 'spring' ? mode : base + (mode === 'light' ? '-light' : '')
          el.dataset.chatLook = base
          el.dataset.designMode = mode
          el.classList.toggle('dark', mode === 'dark')
          el.classList.toggle('light', mode === 'light')
          const style =
            document.querySelector('style[data-wall]') ??
            document.head.appendChild(document.createElement('style'))
          style.dataset.wall = ''
          style.dataset.designPreview = ''
          style.textContent = css
          await document.fonts.ready
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        },
        { css: item.css, base: item.sheet.extends ?? 'spring', mode }
      )
      // Each visible control example loads a separate Storybook document.
      // Let those stories and their faces arrive before capturing the pair.
      if (screen === 'controls') {
        for (const canvas of await page.locator('iframe[title]').all()) {
          const frame = canvas.contentFrame()
          await frame.locator('#storybook-root > :not(style)').first().waitFor({ state: 'attached' })
          await frame.locator('body').evaluate(() => document.fonts.ready.then(() => undefined))
        }
      }
      await page.screenshot({
        path: path.join(output, 'pictures', item.id + '-' + screen + '-' + mode + '-' + width + '.jpg'),
        quality: 88,
        animations: 'disabled',
        style: 'button[aria-label="Design sheet"]{visibility:hidden}'
      })
    }
  } finally {
    await page.close()
  }
}
try {
  // Keep the number of open renderers independent of the number of sheets.
  await Promise.all(
    Array.from({ length: 2 }, async () => {
      while (jobs.length) await render(jobs.shift())
    })
  )
} finally {
  await browser.close()
}

const data = JSON.stringify(sheets.map(({ css, ...item }) => item)).replaceAll('<', '\\u003c')
// This function runs in the saved document. Keep it self-contained so a wall
// can be opened from disk and shared with its pictures, with no server.
function mountWall() {
  const sheets = JSON.parse(document.querySelector('#sheets').textContent)
  const main = document.querySelector('main')
  const first = document.querySelector('#first')
  const second = document.querySelector('#second')
  for (const sheet of sheets) {
    first.add(new Option(sheet.name, sheet.id))
    second.add(new Option(sheet.name, sheet.id))
  }

  function append(parent, tag, text = '') {
    const node = document.createElement(tag)
    node.textContent = text
    parent.append(node)
    return node
  }

  function draw(event) {
    const mode = document.querySelector('#mode').value
    const width = document.querySelector('#width').value
    const screen = document.querySelector('#screen').value
    const pair = first.value !== ''
    second.closest('label').hidden = !pair
    if (event?.target === first && first.value === second.value && sheets.length > 1) {
      second.selectedIndex = first.selectedIndex % sheets.length
    }
    const items = pair ? [sheets[Number(first.value)], sheets[Number(second.value)]] : sheets
    main.replaceChildren()
    main.dataset.width = width
    main.dataset.pair = String(pair)
    for (const item of items) {
      const article = append(main, 'article')
      if (!item.error) {
        const link = append(article, 'a')
        link.href = 'pictures/' + item.id + '-' + screen + '-' + mode + '-' + width + '.jpg'
        const image = append(link, 'img')
        image.loading = 'lazy'
        image.src = link.href
        image.alt = item.name + ' ' + screen + ' in ' + mode + ' at ' + width + ' pixels'
      }
      append(article, 'h2', item.name)
      if (item.error) {
        append(article, 'p', item.error)
        continue
      }
      const m = item.metrics[mode]
      const steps = m.steps.map((value) => value.toFixed(1)).join(' / ')
      append(
        article,
        'p',
        'Body ' + m.body.toFixed(2) + ':1 · Mark ' + m.mark.toFixed(2) + ':1 · Surface steps ' + steps
      )
      const warnings = item.warnings.filter((warning) => warning.startsWith(mode + ' '))
      if (warnings.length) {
        const list = append(article, 'ul')
        for (const warning of warnings) append(list, 'li', warning.replace(' Aim for 2 or more.', ''))
      } else append(article, 'p', 'No warnings in ' + mode)
      const details = append(article, 'details')
      append(details, 'summary', 'Sheet')
      append(details, 'pre', JSON.stringify(item.sheet, null, 2))
    }
  }
  document.querySelector('header').addEventListener('change', draw)
  draw()
}
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Tangle design wall</title>
<style>
:root{color-scheme:light dark;font:16px/1.45 system-ui,sans-serif}body{margin:0;padding:24px}header{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:24px}h1{font-size:24px;margin:0 auto 0 0}label[hidden]{display:none}label{display:flex;align-items:center;gap:6px}select{font:inherit;padding:5px}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,410px),1fr));gap:22px}main[data-pair="true"]{grid-template-columns:repeat(2,minmax(0,1fr))}article{min-width:0}ul{font-size:14px;padding-left:1.2em;margin:4px 0}img{display:block;width:100%;height:auto;border-radius:8px}main[data-width="390"] img{width:min(100%,390px)}h2{font-size:18px;margin:12px 0 4px}p,pre{font-size:14px;margin:4px 0}pre{white-space:pre-wrap}summary{cursor:pointer}
</style><header><h1>Tangle design wall</h1><label>Screen <select id="screen">${screens.map((s) => '<option>' + s + '</option>').join('')}</select></label><label>Mode <select id="mode"><option>dark</option><option>light</option></select></label><label>Width <select id="width"><option>1440</option><option>390</option></select></label><label>Compare <select id="first"><option value="">All looks</option></select></label><label hidden>Beside <select id="second"></select></label></header><main></main>
<script type="application/json" id="sheets">${data}</script>
<script>(${mountWall.toString()})()</script></html>`
await writeFile(path.join(output, 'index.html'), html)
console.log(
  sheets.filter((item) => !item.error).length +
    ' sheets rendered on ' +
    screens.length +
    ' screens at two widths in both modes. ' +
    sheets.filter((item) => item.error).length +
    ' refused.'
)

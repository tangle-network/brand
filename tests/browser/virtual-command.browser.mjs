import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { test } from 'node:test'
import { build } from 'vite'
import tailwindcss from '@tailwindcss/postcss'

/** Native packed-package proof; all observations are public DOM, URL and consumer outputs. */
export async function proveVirtualCommand(browser, { url, output, sourceSha, archiveSha256 }) {
  await mkdir(output, { recursive: true })
  const checks = []
  for (const width of [1512, 390]) for (const theme of ['light', 'dark']) {
    const dir = join(output, `${width}-${theme}`)
    await mkdir(dir, { recursive: true })
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce', recordVideo: { dir, size: { width, height: 900 } } })
    const page = await context.newPage(), errors = [], samples = []
    page.on('pageerror', error => errors.push(error.message))
    const input = page.getByRole('combobox', { name: 'Find recorded choice', exact: true })
    const list = page.getByRole('listbox', { name: 'Recorded choices', exact: true })
    const trigger = page.getByRole('button', { name: 'Choose recorded item', exact: true })
    const key = at => `choice:${String(at).padStart(4, '0')}`
    const committed = () => page.getByLabel('Committed choice', { exact: true }).innerText()
    const commits = async () => Number(await page.getByLabel('Choice commits', { exact: true }).innerText())
    const wheel = async delta => {
      const selected = await input.getAttribute('aria-activedescendant'), box = await list.boundingBox()
      await page.mouse.move(box.x + box.width - 1, box.y + box.height / 2)
      await page.mouse.wheel(0, delta)
      assert.equal(await input.getAttribute('aria-activedescendant'), selected, 'Native scrollbar wheel input preserves the highlight')
    }
    const offscreen = async expected => {
      const state = await input.evaluate(node => {
        const row = document.getElementById(node.getAttribute('aria-activedescendant')), list = document.querySelector('[cmdk-list]')
        const r = row?.getBoundingClientRect(), box = list.getBoundingClientRect()
        return { value: row?.dataset.commandValue, selected: row?.getAttribute('aria-selected'), outside: !!r && (r.bottom <= box.top || r.top >= box.bottom) }
      })
      assert.deepEqual(state, { value: expected, selected: 'true', outside: true }, 'The same highlighted option stays mounted but offscreen after native wheel displacement')
    }
    const open = async expected => { await trigger.click(); await input.waitFor(); if (expected) await active(expected) }
    const escape = async () => {
      await input.press('Escape'); await input.waitFor({ state: 'hidden' })
      await page.waitForFunction(() => document.activeElement?.textContent === 'Choose recorded item')
      assert.equal(await trigger.evaluate(node => node === document.activeElement), true, 'Escape restores the trigger')
    }
    const active = async expected => {
      await page.waitForFunction(value => {
        const input = document.querySelector('input[role="combobox"]'), list = document.querySelector('[role="listbox"][aria-label="Recorded choices"]')
        const id = input?.getAttribute('aria-activedescendant'), row = id && document.getElementById(id)
        if (!row || [...document.querySelectorAll('[id]')].filter(node => node.id === id).length !== 1 || row.getAttribute('role') !== 'option' || Number(row.getAttribute('aria-posinset')) < 1 || Number(row.getAttribute('aria-setsize')) < Number(row.getAttribute('aria-posinset')) || list?.getAttribute('aria-activedescendant') !== id || row.dataset.commandValue !== value || row.getAttribute('aria-selected') !== 'true') return false
        const r = row.getBoundingClientRect(), box = list.getBoundingClientRect()
        return r.top >= box.top - 1 && r.bottom <= box.bottom + 1 && r.top >= 0 && r.bottom <= innerHeight
      }, expected)
      const measured = await list.evaluate(node => ({
        mounted: node.querySelectorAll('[role="option"]').length,
        headings: node.querySelectorAll('[data-command-group-heading]').length,
        groups: node.querySelectorAll('[role="group"]').length,
        selected: node.querySelectorAll('[role="option"][aria-selected="true"]').length,
      }))
      assert.ok(measured.mounted <= 40, 'Only the measured viewport and one active row are mounted')
      assert.ok(measured.headings <= 40 && measured.groups <= 40, 'Group DOM is windowed too')
      assert.equal(measured.selected, 1)
      samples.push({ expected, ...measured })
    }
    try {
      await page.goto(url)
      assert.deepEqual(errors, [], 'The packed browser host rendered without startup errors')
      await page.evaluate(theme => { document.documentElement.className = theme; document.documentElement.dataset.theme = theme }, theme)
      const results = []
      for (const count of [1000, 122]) {
        await page.getByRole('button', { name: `Use ${count} choices`, exact: true }).click()
        const before = await commits(), last = key(count - 1)
        await open(last)
        await input.press('Home'); await active(key(0))
        const enabled = Array.from({ length: count }, (_, at) => at).filter(at => at !== 3)
        for (let at = 1; at <= 40; at++) { await input.press('ArrowDown'); await active(key(enabled[at])) }
        for (let at = 39; at >= 10; at--) { await input.press('ArrowUp'); await active(key(enabled[at])) }
        assert.equal(await commits(), before, 'Highlighting does not commit')
        // No intervening wait: the offscreen End target must mount before native Enter.
        await input.press('End'); await input.press('Enter'); await input.waitFor({ state: 'hidden' })
        assert.equal(await committed(), last)
        assert.equal(await commits(), before + 1)
        await open(last)
        await input.fill(last); await active(last)
        await input.fill(`Recorded choice ${String(count - 1).padStart(4, '0')}`); await active(last)
        await page.screenshot({ path: join(dir, `offscreen-search-${count}.png`) })
        assert.equal(await commits(), before + 1, 'Full-collection search is not a commit')
        await escape()
        await open(last); await input.fill('Twin label'); await active(key(7))
        const twin = list.locator(`[data-command-value="${key(8)}"]`)
        await twin.waitFor({ state: 'visible' })
        assert.equal(await list.getByRole('option', { name: 'Twin label', exact: true }).count(), 2)
        await twin.hover(); await active(key(8))
        assert.equal(await commits(), before + 1, 'Pointer highlight does not commit')
        await twin.click(); await input.waitFor({ state: 'hidden' })
        assert.equal(await committed(), key(8)); assert.equal(await commits(), before + 2)
        assert.equal(new URL(page.url()).searchParams.get('choice'), key(8))
        await open(key(8)); await input.fill('no-match-zqxv')
        await page.getByRole('status', { name: '', exact: true }).filter({ hasText: 'No results.' }).waitFor()
        assert.equal(await input.getAttribute('aria-activedescendant'), null)
        await input.press('Enter'); assert.equal(await commits(), before + 2)
        await input.fill('disabled-only-zqx')
        await list.getByRole('option').waitFor({ state: 'visible' })
        assert.equal(await list.getByRole('option').count(), 1)
        assert.equal(await list.getByRole('option').getAttribute('aria-disabled'), 'true')
        assert.equal(await input.getAttribute('aria-activedescendant'), null)
        await input.press('Enter'); assert.equal(await commits(), before + 2)
        await escape()
        await open(key(8)); await input.press('Home'); await active(key(0))
        await wheel(1400)
        await page.waitForFunction(() => document.querySelector('[role="listbox"][aria-label="Recorded choices"]').scrollTop > 300)
        await offscreen(key(0))
        await input.press('Home'); await active(key(0))
        await wheel(1400)
        await page.waitForFunction(() => document.querySelector('[role="listbox"][aria-label="Recorded choices"]').scrollTop > 300)
        await offscreen(key(0))
        await input.fill('Recorded'); await active(key(0))
        await input.press('End'); await active(last)
        await wheel(-1400)
        await page.waitForFunction(() => { const list = document.querySelector('[role="listbox"][aria-label="Recorded choices"]'); return list.scrollTop + list.clientHeight < list.scrollHeight - 300 })
        await offscreen(last)
        await input.press('End'); await active(last)
        assert.equal(await committed(), key(8), 'Filtering preserves the committed route')
        await escape()
        results.push({ count, homeEnd: true, walk: [40, 30], immediateEndEnter: true, offscreenSearch: true, duplicates: true, emptyAndDisabledNoCommit: true, searchReset: true })
      }
      await page.getByRole('button', { name: 'Use 1000 groups', exact: true }).click()
      await open(key(999)); await input.press('Home'); await active(key(0))
      await input.press('End'); await active(key(999))
      assert.ok((await list.ariaSnapshot()).includes('Group 999'), 'The mounted group retains its accessible name')
      await page.screenshot({ path: join(dir, 'many-groups.png') }); await escape()
      for (const action of ['Disable', 'Remove']) {
        await page.getByRole('button', { name: 'Use 1000 choices', exact: true }).click()
        await page.getByRole('button', { name: `${action} current after opening`, exact: true }).click()
        await open(key(999))
        await page.waitForFunction(label => document.querySelector(`[aria-label="${label}"]`).textContent === 'choice:0999', action === 'Disable' ? 'Disabled choice' : 'Removed choice')
        await active(key(0)); assert.equal(await committed(), key(999), 'A live collection update does not commit fallback highlight')
        await escape()
      }
      await page.getByRole('button', { name: 'Use 1000 choices', exact: true }).click()
      await open(key(999)); await input.fill(key(8)); await active(key(8)); await input.press('Enter')
      await input.waitFor({ state: 'hidden' })
      await page.reload(); await page.evaluate(theme => { document.documentElement.className = theme; document.documentElement.dataset.theme = theme }, theme)
      assert.equal(await committed(), key(8)); await open(key(8))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      assert.deepEqual(errors, [])
      await page.screenshot({ path: join(dir, 'retained-route.png') }); await escape()
      checks.push({ width, theme, sourceSha, archiveSha256, results, manyGroups: 1000, liveRemovalAndDisable: true, retainedRoute: key(8), maximumMounted: Math.max(...samples.map(row => row.mounted)), maximumGroupDOM: Math.max(...samples.map(row => row.headings + row.groups)), samples, errors, result: 'PASS' })
    } catch (error) {
      await page.screenshot({ path: join(dir, 'failure.png') })
      await writeFile(join(dir, 'failure.json'), JSON.stringify({ error: String(error), errors, samples, body: await page.locator('body').innerText(), dom: await page.evaluate(() => { const node = document.querySelector('[cmdk-list]'); return node && { html: node.outerHTML, top: node.scrollTop, height: node.clientHeight, scrollHeight: node.scrollHeight } }), input: await page.evaluate(() => document.querySelector('[cmdk-input]')?.outerHTML) }, null, 2))
      throw error
    } finally {
      await context.close()
      await writeFile(join(output, 'checks.json'), JSON.stringify(checks, null, 2))
    }
  }
  console.log('Packed VirtualCommand: 122/1000 choices, four states, bounded DOM/ARIA/navigation/commit/focus PASS')
  return checks
}

/** Reopen during the real exit, without a locator key/focus call repairing native focus. */
export async function proveRapidReopen(browser, { url, output, sourceSha, archiveSha256 }) {
  const checks = []
  for (const width of [1512, 390]) for (const theme of ['light', 'dark']) {
    const dir = join(output, `reopen-${width}-${theme}`)
    await mkdir(dir, { recursive: true })
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'no-preference', recordVideo: { dir, size: { width, height: 900 } } })
    const page = await context.newPage(), errors = [], attempts = []
    page.on('pageerror', error => errors.push(error.message))
    const input = page.getByRole('combobox', { name: 'Find recorded choice', exact: true })
    const trigger = page.getByRole('button', { name: 'Choose recorded item', exact: true })
    const observe = () => page.evaluate(() => {
      const input = document.querySelector('[cmdk-input]'), list = document.querySelector('[cmdk-list]')
      const id = input?.getAttribute('aria-activedescendant'), row = id && document.getElementById(id)
      const box = list?.getBoundingClientRect(), rect = row?.getBoundingClientRect()
      return { focus: document.activeElement?.tagName, inputFocused: !!input && document.activeElement === input,
        value: row?.dataset.commandValue, selected: row?.getAttribute('aria-selected'), query: input?.value,
        matchingId: !!id && list?.getAttribute('aria-activedescendant') === id,
        visible: !!rect && !!box && rect.top >= box.top - 1 && rect.bottom <= box.bottom + 1,
        mounted: list?.querySelectorAll('[role="option"]').length,
        committed: document.querySelector('[aria-label="Committed choice"]')?.textContent,
        commits: Number(document.querySelector('[aria-label="Choice commits"]')?.textContent) }
    })
    try {
      await page.goto(url)
      const originalTrigger = await trigger.elementHandle()
      const focus = () => trigger.evaluate((node, original) => ({ activeTag: document.activeElement?.tagName, activeEqualsOriginal: document.activeElement === original, activeEqualsCurrent: document.activeElement === node, originalConnected: original.isConnected, currentConnected: node.isConnected, sameTrigger: original === node, inputs: document.querySelectorAll('[cmdk-input]').length, dialogs: document.querySelectorAll('[role=dialog]').length }), originalTrigger)
      await page.evaluate(theme => { document.documentElement.className = theme; document.documentElement.dataset.theme = theme }, theme)
      for (const count of [122, 1000]) {
        await page.getByRole('button', { name: `Use ${count} choices`, exact: true }).click()
        await trigger.click(); await input.press('Home'); await input.press('Enter')
        await input.waitFor({ state: 'hidden' })
        await trigger.click(); await input.waitFor()
        const far = `choice:${String(count - 1).padStart(4, '0')}`
        await input.fill(far)
        await page.locator(`[data-command-value="${far}"]`).click()
        await trigger.click()
        const immediate = await observe()
        let failure
        try { await page.waitForFunction(expected => {
          const input = document.querySelector('[cmdk-input]'), id = input?.getAttribute('aria-activedescendant'), row = id && document.getElementById(id)
          return document.activeElement === input && input?.value === '' && row?.dataset.commandValue === expected && row?.getAttribute('aria-selected') === 'true'
        }, far, { timeout: 2000 }) } catch (error) { failure = String(error) }
        const settled = await observe()
        attempts.push({ count, far, immediate, settled, failure })
        await writeFile(join(dir, 'observations.json'), JSON.stringify({ sourceSha, archiveSha256, attempts, errors }, null, 2))
        await page.screenshot({ path: join(dir, `reopened-${count}.png`) })
        assert.equal(failure, undefined, 'Rapid reopen preserves the committed far highlight and native input focus')
        assert.equal(settled.committed, far); assert.equal(settled.commits, attempts.length * 2)
        assert.equal(settled.matchingId, true); assert.equal(settled.visible, true); assert.ok(settled.mounted <= 40)
        // The same reopened instance must later return native focus after an empty search.
        await input.fill('no-recorded-agent-matches-this-needle')
        await page.getByRole('status').filter({ hasText: 'No results.' }).waitFor()
        await page.keyboard.press('Enter')
        const afterEmpty = await observe(); assert.equal(afterEmpty.committed, far); assert.equal(afterEmpty.commits, attempts.length * 2)
        const escape = { before: await focus() }
        await page.keyboard.press('Escape'); escape.immediate = await focus()
        await input.waitFor({ state: 'hidden' })
        escape.hidden = await focus()
        try { await page.waitForFunction(node => node.isConnected && document.activeElement === node, originalTrigger, { timeout: 2000 }) }
        catch (error) { escape.failure = String(error) }
        escape.settled = await focus(); attempts.at(-1).escape = escape
        await writeFile(join(dir, 'observations.json'), JSON.stringify({ sourceSha, archiveSha256, attempts, errors }, null, 2))
        await page.screenshot({ path: join(dir, `escape-after-reopen-${count}.png`) })
        assert.equal(escape.failure, undefined, 'Escape after rapid pointer-reopen/empty search returns focus to the same connected trigger')
        assert.equal(escape.settled.sameTrigger, true)
        const afterEscape = await observe(); assert.equal(afterEscape.committed, far); assert.equal(afterEscape.commits, attempts.length * 2)
        // A real outside action keeps its own focus; trigger handling must stay narrow.
        await trigger.click(); await input.waitFor()
        const outside = page.getByRole('button', { name: `Use ${count} choices`, exact: true })
        await outside.click(); await input.waitFor({ state: 'hidden' })
        assert.equal(await outside.evaluate(node => document.activeElement === node), true)
        attempts.at(-1).outsideActionKeptFocus = true
      }
      assert.deepEqual(errors, [])
      checks.push({ width, theme, sourceSha, archiveSha256, attempts, result: 'PASS' })
    } finally { await context.close(); await writeFile(join(output, 'rapid-reopen-checks.json'), JSON.stringify(checks, null, 2)) }
  }
  return checks
}

/** A consumer may focus its mobile inspector on every commit, including the current value. */
export async function proveInspectorReopen(browser, { url, output, sourceSha, archiveSha256 }) {
  const checks = []
  for (const width of [390, 1512]) for (const theme of ['light', 'dark']) {
    const dir = join(output, `inspector-${width}-${theme}`)
    await mkdir(dir, { recursive: true })
    const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'no-preference', recordVideo: { dir, size: { width, height: 900 } } })
    const page = await context.newPage(), errors = [], attempts = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => {
      const events = [], closed = [], ids = new WeakMap(), bound = new WeakSet(); let next = 0
      const id = node => node instanceof Element ? ids.has(node) ? ids.get(node) : (ids.set(node, ++next), next) : null
      const describe = node => ({ id: id(node), tag: node?.tagName, label: node?.getAttribute?.('aria-label'), connected: node?.isConnected })
      const record = (type, target) => ({ type, atMilliseconds: performance.now(), target: describe(target), active: describe(document.activeElement),
        content: [...document.querySelectorAll('[role=dialog]')].map(node => ({ ...describe(node), state: node.getAttribute('data-state') })) })
      document.addEventListener('focusin', event => events.push(record('focusin', event.target)), true)
      new MutationObserver(() => {
        for (const node of document.querySelectorAll('[role=dialog]')) if (!bound.has(node)) {
          bound.add(node)
          node.addEventListener('focusScope.autoFocusOnUnmount', event => queueMicrotask(() => {
            const observation = { ...record('close-autofocus', node), defaultPrevented: event.defaultPrevented }
            events.push(observation); closed.push(observation)
          }), { passive: true })
        }
      }).observe(document, { childList: true, subtree: true })
      window.__inspectorCommand = { events, closed, id }
    })
    const trigger = page.getByRole('button', { name: 'Choose recorded item', exact: true })
    const input = page.getByRole('combobox', { name: 'Find recorded choice', exact: true })
    const active = async far => page.waitForFunction(expected => {
      const input = document.querySelector('[cmdk-input]'), row = document.getElementById(input?.getAttribute('aria-activedescendant'))
      return document.activeElement === input && input?.value === '' && row?.dataset.commandValue === expected && row.getAttribute('aria-selected') === 'true'
    }, far)
    try {
      for (const count of [122, 1000]) {
        const far = `choice:${String(count - 1).padStart(4, '0')}`
        await page.goto(`${url}?inspector=mobile&choice=choice:0000&choice-count=${count}`)
        await page.evaluate(theme => { document.documentElement.className = theme; document.documentElement.dataset.theme = theme }, theme)
        const original = await trigger.elementHandle(), attempt = { count, far }; attempts.push(attempt)
        const filter = page.getByRole('button', { name: 'Filter choices' })
        const filterText = page.getByRole('textbox', { name: 'Filter text' })
        await filter.click(); await filterText.press('Escape')
        await page.waitForFunction(node => document.activeElement === node, await filter.elementHandle())
        await filter.click(); await filterText.focus()
        const closingFilter = await filterText.evaluate(node => window.__inspectorCommand.id(node.closest('[role=dialog]')))
        await filterText.press('Escape'); await trigger.click()
        await input.fill(far)
        await page.waitForFunction(id => window.__inspectorCommand.closed.some(event => event.target.id === id), closingFilter)
        assert.equal(await input.evaluate(node => node === document.activeElement && node.value), far)
        await input.press('Escape')
        await page.waitForFunction(node => document.activeElement === node, original)
        const focus = () => trigger.evaluate((node, original) => ({ tag: document.activeElement?.tagName,
          originalConnected: original.isConnected, currentConnected: node.isConnected, sameTrigger: original === node,
          originalFocused: document.activeElement === original, inspectorFocused: document.activeElement?.getAttribute('aria-label') === 'Recorded inspector',
          inputs: document.querySelectorAll('[cmdk-input]').length, choice: new URLSearchParams(location.search).get('choice'),
          commits: Number(document.querySelector('[aria-label="Choice commits"]').textContent) }), original)
        await trigger.click(); await input.fill(far); await page.locator(`[data-command-value="${far}"]`).click()
        await trigger.click(); await active(far)
        await input.fill(far)
        // No hidden/unmount/focus wait between the same-value pointer commit and reopen.
        await page.locator(`[data-command-value="${far}"]`).click(); await trigger.click(); await active(far)
        await input.fill('no-recorded-agent-matches-this-needle')
        await page.getByRole('status').filter({ hasText: 'No results.' }).waitFor()
        await page.keyboard.press('Enter'); await page.keyboard.press('Escape'); await input.waitFor({ state: 'hidden' })
        try { await page.waitForFunction(node => node.isConnected && document.activeElement === node, original, { timeout: 2000 }) }
        catch (error) { attempt.failure = String(error) }
        attempt.escape = await focus()
        attempt.events = await page.evaluate(() => window.__inspectorCommand.events)
        await writeFile(join(dir, 'observations.json'), JSON.stringify({ sourceSha, archiveSha256, attempts, errors }, null, 2))
        await page.screenshot({ path: join(dir, `same-value-escape-${count}.png`) })
        assert.equal(attempt.failure, undefined, 'Escape restores the same trigger after a consumer inspector handoff and rapid same-value reopen')
        assert.equal(attempt.escape.sameTrigger, true); assert.equal(attempt.escape.choice, far); assert.equal(attempt.escape.commits, 2)
        assert.equal(attempt.escape.inputs, 0); assert.equal(attempt.escape.originalConnected, true)
        if (width === 390) assert.ok(attempt.events.some(event => event.type === 'focusin' && event.target.tag === 'ASIDE' && event.content.some(node => node.state === 'closed')),
          'The real consumer effect focused its inspector while the closing surface was retained')
        // An ordinary committed close must keep the consumer's inspector focus instead of stealing it back.
        await trigger.click(); await active(far)
        const popup = await input.evaluate(node => window.__inspectorCommand.id(node.closest('[role=dialog]')))
        await input.fill(far); await page.locator(`[data-command-value="${far}"]`).click()
        await page.waitForFunction(id => window.__inspectorCommand.closed.some(event => event.target.id === id), popup)
        attempt.ordinaryClose = await focus()
        assert.equal(attempt.ordinaryClose.inspectorFocused, width === 390)
        assert.equal(attempt.ordinaryClose.originalFocused, width !== 390)
        attempt.events = await page.evaluate(() => window.__inspectorCommand.events)
        await writeFile(join(dir, 'observations.json'), JSON.stringify({ sourceSha, archiveSha256, attempts, errors }, null, 2))
      }
      assert.deepEqual(errors, [])
      checks.push({ width, theme, sourceSha, archiveSha256, attempts, result: 'PASS' })
    } finally { await context.close(); await writeFile(join(output, 'inspector-reopen-checks.json'), JSON.stringify(checks, null, 2)) }
  }
  return checks
}

export async function proveSharedScroller(browser, { url }) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  try {
    const article = page.getByRole('article')
    for (const [mode, first, last] of [['list', 'First row', 'Last row'], ['shared', 'Introduction', 'Afterword']]) {
      await page.goto(`${url}/?reader=${mode}`)
      for (const [key, label] of [['End', last], ['Home', first]]) {
        await article.press(key)
        await page.waitForFunction(row => {
          const pane = row.closest('article').getBoundingClientRect(), rect = row.getBoundingClientRect()
          return rect.top >= pane.top - 1 && rect.bottom <= pane.bottom + 1
        }, await article.getByText(label, { exact: true }).elementHandle())
      }
    }
    await page.getByRole('button', { name: 'Reveal trace' }).click()
    const offsets = await article.getByText('Trace').evaluate(async row => {
      const pane = row.closest('article'), samples = []
      for (let i = 0; i < 8; i++) {
        await new Promise(requestAnimationFrame)
        samples.push([row.getBoundingClientRect().top - pane.getBoundingClientRect().top, window.scrollY])
      }
      return samples
    })
    assert.ok(offsets.every(([top, page]) => Math.abs(top) <= 1 && page === 0), `Tall row and page must stay in place: ${offsets}`)
  } finally { await page.close() }
}

/** Build only installed UI/Brand exports with the documented consumer source scan. */
async function commandHost(consumer) {
  const scratch = await mkdtemp(join(consumer, '.virtual-command-'))
  await writeFile(join(scratch, 'fixture.tsx'), await readFile(new URL('./virtual-command-fixture.tsx', import.meta.url)))
  await writeFile(join(scratch, 'main.tsx'), "import React from 'react';import{createRoot}from'react-dom/client';import{VirtualCommandConsumer}from'./fixture';import'./host.css';createRoot(document.getElementById('host')).render(<VirtualCommandConsumer/>);")
  await writeFile(join(scratch, 'host.css'), `
@import "tailwindcss" source(none);
@import "@tangle-network/brand/styles/tokens.css";
@import "@tangle-network/brand/styles/theme.css";
@import "@tangle-network/brand/styles/named-themes.css";
@import "@tangle-network/brand/styles/globals.css";
@source "../node_modules/@tangle-network/ui/src/**/*.tsx";
@source "../node_modules/@tangle-network/ui/src/**/*.ts";
`)
  const built = await build({ configFile: false, root: scratch, logLevel: 'warn', define: { 'process.env.NODE_ENV': JSON.stringify('production') }, css: { postcss: { plugins: [tailwindcss()] } }, build: { write: false, lib: { entry: join(scratch, 'main.tsx'), formats: ['es'], fileName: () => 'host.js' } } })
  const chunks = new Map((Array.isArray(built) ? built : [built]).flatMap(result => result.output).map(item => [item.fileName, item.type === 'chunk' ? item.code : item.source]))
  const server = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost')
    if (url.pathname.startsWith('/assets/')) {
      response.setHeader('Content-Type', url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript')
      return response.end(chunks.get(url.pathname.slice(8)))
    }
    const css = [...chunks.keys()].filter(name => name.endsWith('.css')).map(name => `<link rel="stylesheet" href="/assets/${name}">`).join('')
    response.end(`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${css}<body><div id="host"></div><script type="module" src="/assets/host.js"></script></body></html>`)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  return { url: `http://127.0.0.1:${server.address().port}`, close: async () => { await new Promise(resolve => server.close(resolve)); await rm(scratch, { recursive: true, force: true }) } }
}

test('packed VirtualCommand keeps full navigation and active descendants with bounded DOM', { timeout: 300_000 }, async () => {
  const consumer = process.env.UI_HOOKS_CONSUMER, output = process.env.UI_HOOKS_EVIDENCE
  assert.ok(consumer && output, 'Use a fresh installed UI package and retained native output')
  const { chromium } = await import('playwright')
  const host = await commandHost(consumer), browser = await chromium.launch({ headless: true })
  try {
    const proof = { url: host.url, output, sourceSha: process.env.UI_PROOF_SOURCE, archiveSha256: process.env.UI_PROOF_SHA256 }
    await proveSharedScroller(browser, proof)
    await proveInspectorReopen(browser, proof)
    await proveRapidReopen(browser, proof)
    await proveVirtualCommand(browser, proof)
  }
  finally { await browser.close(); await host.close() }
})

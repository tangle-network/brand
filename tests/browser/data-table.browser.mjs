/** The data table in a real browser, on Brand's tokens and UI's presentation CSS with no Tailwind: its card, header,
 * rows, numbers, states, bars, money, empty row, loading rows, hover and sort, in light and dark, at phone and desktop width. */
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const out = process.env.UI_DATA_TABLE_EVIDENCE;
if (out) await mkdir(out, { recursive: true });
const fixture = "tests/browser/data-table.fixture.tsx";
const server = await createServer({
  configFile: false,
  css: { postcss: { plugins: [] } },
  optimizeDeps: { entries: [fixture], include: ["react", "react-dom/client", "react/jsx-runtime"] },
  server: { host: "127.0.0.1", port: 0 },
  plugins: [{ name: "data-table-fixture", configureServer(vite) {
    vite.middlewares.use("/data-table", (_req, res) => {
      res.setHeader("content-type", "text/html");
      res.end(`<!doctype html><html><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1"><body><div id="root"></div><script type="module" src="/${fixture}"></script></body></html>`);
    });
  } }],
});
await server.listen();
const url = server.resolvedUrls.local[0] + "data-table", browser = await chromium.launch({ headless: true }), cases = [];
const STATES = ["running", "done", "failed", "stopped", "waiting"];

try {
  for (const theme of ["light", "dark"]) {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce", ...(out ? { recordVideo: { dir: resolve(out, "video"), size: { width, height: 900 } } } : {}) });
      try {
        const page = await context.newPage(), errors = [], heard = [];
        page.on("pageerror", (error) => errors.push(error.message));
        page.on("console", (message) => { heard.push(`${message.type()}: ${message.text()}`); if (message.type() === "error") errors.push(message.text()); });
        page.on("response", (response) => response.status() >= 400 && heard.push(`${response.status()} ${response.url()}`));
        await page.goto(`${url}?theme=${theme}`);
        const runs = page.getByRole("region", { name: "Runs", exact: true });
        // The first page load waits on Vite's dependency optimizer, which a busy gate host can hold past 30 s.
        try {
          await runs.getByRole("row").nth(5).waitFor({ timeout: 120_000 });
        } catch (error) {
          const body = await page.evaluate(() => document.body.innerHTML.slice(0, 3000)).catch((reason) => String(reason));
          throw new Error(`the runs table never drew: ${error.message}\nerrors: ${JSON.stringify(errors)}\nconsole: ${JSON.stringify(heard.slice(-40))}\nbody: ${body}`);
        }

        const facts = await page.evaluate(() => {
          const probe = (property, value) => { const el = document.createElement("i"); el.style[property] = value; document.body.append(el); const read = getComputedStyle(el)[property]; el.remove(); return read; };
          const frame = document.querySelector('[data-slot="data-table"]:has([role="region"][aria-label="Runs"])'), style = getComputedStyle(frame), th = frame.querySelector("thead th");
          const numeric = frame.querySelector('td[data-column="usd"]'), tries = frame.querySelector('td[data-column="tries"]');
          const statuses = [...frame.querySelectorAll(".tangle-data-status")].map((el) => ({ state: el.dataset.runStatus, mark: el.querySelector("svg").innerHTML, ink: getComputedStyle(el.querySelector("svg")).color }));
          const bars = [...frame.querySelectorAll(".tangle-data-bar")].map((el) => ({ track: el.querySelector(".tangle-data-bar-track").getBoundingClientRect().width, fill: el.querySelector(".tangle-data-bar-fill").getBoundingClientRect().width, share: parseFloat(el.style.getPropertyValue("--tangle-dt-bar")) / 100, empty: el.querySelector(".tangle-data-bar-fill").hasAttribute("data-empty") }));
          return {
            surface: style.backgroundColor, card: probe("backgroundColor", "hsl(var(--card))"), page: getComputedStyle(document.body).backgroundColor,
            border: style.borderTopWidth, radius: style.borderTopLeftRadius, cardRadius: probe("borderTopLeftRadius", "var(--radius-card)"), shadow: style.boxShadow,
            header: { size: getComputedStyle(th).fontSize, color: getComputedStyle(th).color, muted: probe("color", "hsl(var(--muted-foreground))") },
            numeric: { align: getComputedStyle(numeric).textAlign, digits: getComputedStyle(tries).fontVariantNumeric },
            statuses, bars,
            money: [...frame.querySelectorAll(".tangle-data-money")].slice(0, 4).map((el) => ({ text: el.textContent, unknown: el.hasAttribute("data-unknown") })),
            rows: frame.querySelectorAll("tbody tr").length,
            current: getComputedStyle(frame.querySelector('tbody tr[aria-current="true"] td')).backgroundColor, selected: probe("backgroundColor", "var(--state-selected)"),
            pageFits: document.documentElement.scrollWidth <= innerWidth,
          };
        });
        assert.equal(facts.surface, facts.card, "the table sits on the card plane");
        assert.notEqual(facts.surface, facts.page, "the card steps off the page");
        assert.equal(facts.border, "1px");
        assert.equal(facts.radius, facts.cardRadius);
        assert.match(facts.shadow, /rgba?\(/, "the card carries its elevation");
        assert.equal(facts.header.size, "15px");
        assert.equal(facts.header.color, facts.header.muted);
        assert.equal(facts.numeric.align, "end");
        assert.match(facts.numeric.digits, /tabular-nums/);
        assert.equal(facts.rows, 24);
        assert.deepEqual([...new Set(facts.statuses.map((status) => status.state))].sort(), [...STATES].sort(), "live, passed, failed, cancelled and queued map to five states");
        const marks = new Map(facts.statuses.map((status) => [status.state, status.mark]));
        assert.equal(new Set(marks.values()).size, STATES.length, "no two states share a glyph");
        const ink = new Map(facts.statuses.map((status) => [status.state, status.ink]));
        assert.equal(new Set(["running", "done", "failed"].map((state) => ink.get(state))).size, 3, "running, done and failed each have their own ink");
        for (const state of ["running", "done", "failed"]) assert.notEqual(ink.get(state), ink.get("stopped"), `${state} is not drawn neutral`);
        for (const bar of facts.bars) {
          if (bar.empty) continue;
          assert.ok(Math.abs(bar.fill - Math.max(2, bar.track * bar.share)) <= 1.5, `bar fill ${bar.fill} of ${bar.track} draws its share ${bar.share}`);
        }
        assert.ok(facts.bars.some((bar) => bar.empty), "an unmeasured run draws an empty track");
        assert.deepEqual(facts.money.map((money) => money.text), ["$0.42", "≥$1.79", "—API-equivalent not priced", "$4.53"]);
        assert.equal(facts.money[2].unknown, true, "an unpriced run is unknown, not zero");
        if (width > 390) assert.equal(facts.current, facts.selected, "the open row takes the selected wash");
        assert.equal(facts.pageFits, true, "no horizontal page scroll");

        // The Lab's widest board rows: a sentence and a link beside a number in a numeric column never push the Status
        // column out of the card (at 1440 and 1512 px the table needed 1528 px and hid Status behind a sideways scroll).
        const standings = await page.getByRole("region", { name: "Standings", exact: true }).evaluate((region) => {
          const card = region.closest('[data-slot="data-table"]').getBoundingClientRect();
          const statuses = [...region.querySelectorAll("[data-status]")].map((el) => el.getBoundingClientRect());
          return { over: region.scrollWidth - region.clientWidth, statuses: statuses.length, outside: statuses.filter((box) => box.right > card.right - 1 || box.left < card.left).length };
        });
        assert.equal(standings.statuses, 3);
        assert.ok(standings.over <= 1, `the board rows fit their card at ${width} px; ${standings.over} px scroll out of sight`);
        assert.equal(standings.outside, 0, "every status sits inside the card");
        const note = await page.getByRole("region", { name: "Standings", exact: true }).locator(".tangle-data-note").first().evaluate((el) => {
          const value = el.parentElement.querySelector("a").getBoundingClientRect(), box = el.getBoundingClientRect(), cell = el.parentElement.getBoundingClientRect();
          const probe = document.createElement("i"); probe.style.color = "hsl(var(--muted-foreground))"; document.body.append(probe); const muted = getComputedStyle(probe).color; probe.remove();
          return { below: box.top >= value.bottom - 1, lines: Math.round(box.height / parseFloat(getComputedStyle(el).lineHeight)), inside: box.right <= cell.right + 0.5 && box.left >= cell.left - 0.5, color: getComputedStyle(el).color, muted };
        });
        assert.equal(note.below, true, "a value's note is its own line under the value");
        assert.ok(note.lines >= 2, `the note wraps inside its numeric cell (${note.lines} lines)`);
        assert.equal(note.inside, true, "the note stays inside its cell");
        assert.equal(note.color, note.muted, "the note is muted");

        const empty = page.getByRole("region", { name: "Empty runs" });
        assert.equal(await empty.getByRole("row").count(), 2);
        assert.equal(await empty.getByText("No runs yet").isVisible(), true);

        const boards = page.getByRole("region", { name: "Boards" });
        assert.equal(await boards.locator("thead th").first().evaluate((th) => getComputedStyle(th).fontSize), "13px", "a product with a 13px floor sets the small text once");
        const ledger = page.getByRole("table", { name: "Ledger" });
        assert.equal(await ledger.evaluate((table) => table.tabIndex), 0, "a virtual list's ARIA table is its own focusable scroller");
        assert.equal(await ledger.locator("[data-row]").first().evaluate((row) => getComputedStyle(row).borderTopWidth), "1px");
        const centred = await ledger.getByRole("columnheader").evaluateAll((cells) => cells.map((cell) => { const box = cell.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(cell); const text = range.getBoundingClientRect(); return Math.abs((text.top + text.bottom) / 2 - (box.top + box.bottom) / 2); }));
        assert.ok(centred.every((offset) => offset <= 1.5), `an ARIA header centres its label in its height: ${centred}`);
        const ledgerOpen = await ledger.locator('[data-row][data-state="selected"]').evaluate((row) => ({ row: getComputedStyle(row).backgroundColor, cell: getComputedStyle(row.firstElementChild).backgroundColor }));
        assert.equal(ledgerOpen.row, facts.selected, "an ARIA row, a grid with gaps, takes the selected tint as one block");
        assert.equal(ledgerOpen.cell, "rgba(0, 0, 0, 0)");

        // Loading: a table that opens before its rows keeps its card and header, says it is busy, and draws a bar where each
        // value will sit; its rows land in the place the skeleton held. A table that already shows rows keeps them while it reads.
        const frameOf = (name) => page.locator('[data-slot="data-table"]', { has: page.getByRole("region", { name, exact: true }) });
        const queued = frameOf("Queued runs"), queuedRegion = page.getByRole("region", { name: "Queued runs", exact: true });
        assert.equal(await queuedRegion.getAttribute("aria-busy"), "true", "a table reading its rows marks its body busy");
        assert.equal(await queued.getAttribute("aria-busy"), null, "the card itself is not busy, so its announcement is not held");
        assert.equal(await queued.getByRole("status").textContent(), "Loading Queued runs");
        assert.equal(await queued.getByRole("status").evaluate((status) => status.closest('[aria-busy="true"]')), null, "the loading announcement sits outside every busy subtree");
        assert.equal(await queued.getByText("No runs yet").count(), 0, "a table still reading never says it is empty");
        assert.equal(await queuedRegion.getByRole("row").count(), 1, "skeleton rows are hidden from assistive tech; only the header row is read");
        const skeleton = await queued.evaluate((frame) => {
          const rows = [...frame.querySelectorAll("tbody tr.tangle-data-loading")], line = getComputedStyle(frame, "::after");
          const bars = rows.flatMap((row) => [...row.querySelectorAll(".tangle-data-skeleton")].map((bar) => { const box = bar.getBoundingClientRect(), cell = bar.parentElement.getBoundingClientRect(), pad = parseFloat(getComputedStyle(bar.parentElement).paddingInlineEnd); return { width: box.width, height: box.height, column: [...row.children].indexOf(bar.parentElement), endGap: cell.right - pad - box.right, cell: cell.width, animation: getComputedStyle(bar).animationName, color: getComputedStyle(bar).backgroundColor }; }));
          return { rows: rows.length, hidden: rows.every((row) => row.getAttribute("aria-hidden") === "true"), height: rows[0].getBoundingClientRect().height, display: getComputedStyle(rows[0]).display,
            labels: [...rows[0].children].map((cell) => getComputedStyle(cell, "::before").content), header: frame.querySelector("thead th").textContent,
            line: { content: line.content, height: line.height, top: line.top }, bars, card: getComputedStyle(frame).backgroundColor };
        });
        assert.equal(skeleton.rows, 5, "five skeleton rows by default");
        assert.equal(skeleton.hidden, true);
        assert.equal(skeleton.header, "Run", "the header keeps its column names while rows are read");
        assert.notEqual(skeleton.line.content, "none", "a busy card draws its progress line");
        assert.equal(skeleton.line.height, "2px");
        assert.equal(skeleton.line.top, "0px", "the progress line runs along the card's top edge");
        assert.ok(skeleton.bars.every((bar) => bar.width > 8 && bar.height >= 9 && bar.height <= 11), `each skeleton draws a visible bar: ${JSON.stringify(skeleton.bars.slice(0, 4))}`);
        assert.ok(new Set(skeleton.bars.filter((bar) => bar.column === 0).map((bar) => Math.round(bar.width))).size >= 3, "neighbouring rows draw values of different lengths");
        assert.ok(skeleton.bars.every((bar) => bar.animation === "none"), "a reader who asked for reduced motion sees still bars");
        assert.ok(skeleton.bars.every((bar) => bar.color !== "rgba(0, 0, 0, 0)" && bar.color !== skeleton.card), "a skeleton bar steps off the card");
        const queuedGrid = page.getByRole("region", { name: "Recent runs", exact: true });
        if (width === 390) {
          assert.equal(skeleton.display, "grid", "skeleton rows stack like the rows they stand for");
          assert.deepEqual(skeleton.labels, ["none", '"Ending"', '"Tries"', '"API-equiv."'], "a stacked skeleton names each value it stands for");
          for (const bar of skeleton.bars.filter((bar) => bar.column > 0)) assert.ok(bar.width <= bar.cell / 2 + 0.5, `a stacked skeleton leaves its label room (${bar.width} of ${bar.cell})`);
        } else {
          assert.equal(skeleton.display, "table-row");
          for (const bar of skeleton.bars.filter((bar) => bar.column >= 2)) assert.ok(Math.abs(bar.endGap) <= 1.5, `a number's skeleton sits at the end of its cell (${bar.endGap}px)`);
        }
        await queued.getByRole("button", { name: "Finish reading" }).click();
        await queuedRegion.getByRole("row").nth(3).waitFor();
        const landed = await queued.evaluate((frame) => ({ busy: frame.querySelector('[role="region"]').getAttribute("aria-busy"), status: frame.querySelector('[role="status"]').textContent, line: getComputedStyle(frame, "::after").content,
          skeletons: frame.querySelectorAll(".tangle-data-loading").length, rows: frame.querySelectorAll("tbody tr").length, height: frame.querySelector("tbody tr").getBoundingClientRect().height }));
        assert.equal(landed.busy, null, "a read table is no longer busy");
        assert.equal(landed.status, "");
        assert.equal(landed.line, "none");
        assert.equal(landed.skeletons, 0);
        assert.equal(landed.rows, 3);
        if (width > 390) assert.ok(Math.abs(landed.height - skeleton.height) <= 1, `a row lands at its skeleton's height (${landed.height} vs ${skeleton.height}), so the table does not jump`);
        const recent = frameOf("Recent runs");
        assert.equal(await page.getByRole("region", { name: "Recent runs", exact: true }).getAttribute("aria-busy"), "true");
        assert.equal(await queuedGrid.getByRole("row").count(), 4, "a table read again keeps the rows it shows");
        assert.equal(await recent.locator(".tangle-data-loading").count(), 0);
        const hours = page.getByRole("table", { name: "Hours read", exact: true });
        assert.equal(await hours.getAttribute("aria-busy"), "true", "a virtual list's ARIA table is the busy body");
        const gridSkeleton = await hours.evaluate((table) => [...table.querySelectorAll("[data-row].tangle-data-loading")].map((row) => { const [a, b] = row.children, bar = b.querySelector(".tangle-data-skeleton").getBoundingClientRect(); return { hidden: row.getAttribute("aria-hidden"), side: b.getBoundingClientRect().left > a.getBoundingClientRect().right, end: Math.abs(b.getBoundingClientRect().right - parseFloat(getComputedStyle(b).paddingInlineEnd) - bar.right) }; }));
        assert.equal(gridSkeleton.length, 3, "a virtual list's frame draws its skeleton rows as ARIA-table rows");
        assert.ok(gridSkeleton.every((row) => row.hidden === "true" && row.side && row.end <= 1.5), `a grid skeleton row takes its row's column template and end alignment: ${JSON.stringify(gridSkeleton)}`);

        if (width === 390) {
          const stacked = await runs.evaluate((region) => {
            const head = region.querySelector("thead"), row = region.querySelector("tbody tr"), cells = [...row.children];
            return { head: head.getBoundingClientRect().height, row: getComputedStyle(row).display, labels: cells.map((cell) => getComputedStyle(cell, "::before").content), primary: cells[0].getBoundingClientRect().width, rowWidth: row.getBoundingClientRect().width, scrolls: region.scrollWidth > region.clientWidth };
          });
          assert.ok(stacked.head <= 1, "the header row is read by assistive tech, not drawn, when rows stack");
          assert.equal(stacked.row, "grid");
          assert.deepEqual(stacked.labels, ["none", '"Ending"', '"Wall time"', '"Tries"', '"Best check"', '"API-equiv."']);
          assert.ok(stacked.primary >= stacked.rowWidth - 40, "the run name is the row's full-width title");
          assert.equal(stacked.scrolls, false, "a stacked table never scrolls sideways");
          const flow = await runs.locator('td[data-column="best"]:has(b)').first().evaluate((cell) => {
            const lead = document.createRange(); lead.selectNodeContents(cell.firstChild);
            const b = cell.querySelector("b"), code = cell.querySelector("code");
            return { space: b.getBoundingClientRect().left - lead.getBoundingClientRect().right, words: b.getClientRects().length, line: Math.abs(b.getBoundingClientRect().top - code.getBoundingClientRect().top) };
          });
          assert.ok(flow.space > -1 && flow.space < 8, `a stacked value of several nodes keeps its words a space apart, not in columns (${flow.space}px)`);
          assert.equal(flow.words, 1, "no word in a stacked value breaks across lines");
          assert.ok(flow.line < 4, "the nodes of a short stacked value share a line");
          const sortMenu = frameOf("Runs").getByRole("button", { name: /^Sort/ }), wallTime = runs.getByRole("columnheader", { name: "Wall time" });
          assert.equal(await sortMenu.count(), 1, "a stacked table offers its sorts in one control");
          for (const [expected, words] of [["descending", "Sort: Wall time, descending"], ["ascending", "Sort: Wall time, ascending"], ["none", "Sort"]]) {
            await sortMenu.focus(); await sortMenu.press("Enter");
            await page.getByRole("menuitemradio", { name: /^Wall time/ }).press("Enter");
            await page.getByRole("menu").waitFor({ state: "detached" });
            assert.equal(await wallTime.getAttribute("aria-sort"), expected);
            assert.equal(await sortMenu.textContent(), words);
            assert.equal(await sortMenu.evaluate((button) => button === document.activeElement), true, "the control keeps focus after a choice");
          }
          assert.equal(await frameOf("Queued runs").getByRole("button", { name: /^Sort/ }).count(), 0, "a table without sorts has no control");
          const open = await runs.locator('tbody tr[aria-current="true"]').evaluate((row) => ({ row: getComputedStyle(row).backgroundColor, cell: getComputedStyle(row.children[1]).backgroundColor }));
          assert.equal(open.row, facts.selected, "a stacked open row takes the selected tint as one block");
          assert.equal(open.cell, "rgba(0, 0, 0, 0)");
          assert.equal(await page.getByRole("row").filter({ hasText: "procedure-census-matrix" }).first().isVisible(), true);
          const wide = await boards.evaluate((region) => ({ scrolls: region.scrollWidth > region.clientWidth, tab: region.tabIndex, title: region.querySelector("tbody td").getBoundingClientRect().width }));
          assert.ok(wide.title >= 80, `a scrolling table keeps whole words in a cell (${wide.title}px), not one letter a line`);
          assert.equal(wide.scrolls, true, "a wide scroll table scrolls inside its region");
          assert.equal(wide.tab, 0, "its region takes keyboard focus to scroll");
        } else {
          assert.equal(await runs.locator("tbody tr").first().evaluate((row) => getComputedStyle(row).display), "table-row");
          assert.equal(await frameOf("Runs").getByRole("button", { name: /^Sort(:|$)/ }).count(), 0, "a table with headings shows no sort control");
          const header = runs.getByRole("columnheader", { name: /Wall time/ }), sort = runs.getByRole("button", { name: "Sort by Wall time" });
          for (const [key, expected] of [["Enter", "descending"], ["Space", "ascending"], ["Enter", "none"]]) {
            await sort.focus(); await sort.press(key);
            assert.equal(await header.getAttribute("aria-sort"), expected);
          }
          const row = runs.locator("tbody tr").nth(4), cell = row.locator("td").first();
          const before = await cell.evaluate((td) => getComputedStyle(td).backgroundColor);
          await row.hover();
          await page.waitForTimeout(200);
          const after = await cell.evaluate((td) => getComputedStyle(td).backgroundColor);
          const hover = await page.evaluate(() => { const el = document.createElement("i"); el.style.backgroundColor = "var(--ix-hover-bg)"; document.body.append(el); const read = getComputedStyle(el).backgroundColor; el.remove(); return read; });
          assert.notEqual(before, after, "a row answers the pointer");
          assert.equal(after, hover);
        }
        assert.deepEqual(errors, []);
        if (out) await page.screenshot({ path: resolve(out, `data-table-${theme}-${width}.png`), fullPage: true });
        cases.push({ theme, width, status: "PASS" });
      } finally { await context.close(); }
    }
  }
  console.log(JSON.stringify({ cases }));
  if (out) await writeFile(resolve(out, "receipt.json"), JSON.stringify({ cases }, null, 2));
} finally { await browser.close(); await server.close(); }

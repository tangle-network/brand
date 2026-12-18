// Proof only (not for merge), second pass after the review: photograph every story of the code unit from the built Storybook, light and dark, at
// 1440 and 390 wide, plus six frames across the motion of the two real stories and a reduced-motion finished state.
import { chromium } from "playwright";
import { spawn, execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
const out = "proof-out"; mkdirSync(out, { recursive: true });
const server = spawn("python3", ["-m", "http.server", "6112", "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome /snap/bin/chromium 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
console.log("BROWSERS", JSON.stringify(found));
const browser = await chromium.launch(found.length ? { executablePath: found.at(-1) } : {});
const stories = ["story-code-run-panel--real-runs", "story-code-run-panel--one-agent", "story-code-run-panel--failed-run", "story-code-run-panel--long-names",
  "story-agent-products-grid--one-prompt-four-versions", "story-agent-products-grid--one-run", "story-agent-products-grid--twelve-customers", "story-agent-products-grid--all-failed"];
const url = (id, theme) => `http://127.0.0.1:6112/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`;
const short = (id) => id.replace("story-code-run-panel--", "panel-").replace("story-agent-products-grid--", "grid-");
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const theme of ["tangle-light", "tangle-dark"]) {
      const context = await browser.newContext({ viewport: { width, height }, permissions: ["clipboard-read", "clipboard-write"] });
      const page = await context.newPage();
      page.on("pageerror", (e) => console.log("PAGEERROR", width, theme, String(e).slice(0, 300)));
      for (const id of stories) {
        await page.goto(url(id, theme));
        await page.waitForSelector(".sc-panel, .sc-products", { timeout: 20000 });
        await page.waitForTimeout(id.includes("panel") ? 9000 : 14000);
        await page.screenshot({ path: `${out}/${short(id)}-${theme.replace("tangle-", "")}-${width}.jpg`, type: "jpeg", quality: 84, fullPage: true });
        const facts = await page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          term: document.querySelector(".mk-term")?.getAttribute("data-state") ?? null,
          watch: document.querySelector(".sc-watch-url")?.textContent ?? null,
          cards: document.querySelectorAll(".sc-card").length,
          states: [...document.querySelectorAll(".sc-card")].map((c) => c.getAttribute("data-state")).join(","),
          changed: document.querySelectorAll(".sc-line[data-changed]").length,
          termBox: (() => { const t = document.querySelector(".sc-term"); return t ? [Math.round(t.getBoundingClientRect().width), Math.round(t.getBoundingClientRect().height)] : null; })(),
          editorHiddenX: (() => { const b = document.querySelector(".sc-editor-body"); return b ? b.scrollWidth - b.clientWidth : null; })(),
          count: document.querySelector(".sc-ask-count")?.textContent ?? null,
        }));
        console.log("FACTS", width, theme, id, JSON.stringify(facts));
      }
      await context.close();
    }
  }
  // Motion: six frames across each real story at 1440, light; then the reduced-motion finished state.
  for (const [id, gaps] of [["story-code-run-panel--real-runs", [1500, 2500, 5000, 8000, 12000, 20000]], ["story-agent-products-grid--one-prompt-four-versions", [1500, 6000, 6000, 6000, 6000, 8000]]]) {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
      const page = await context.newPage();
      await page.goto(url(id, "tangle-light"));
      await page.waitForSelector(".sc-panel, .sc-products");
      let n = 0;
      for (const gap of gaps) { await page.waitForTimeout(gap); await page.screenshot({ path: `${out}/motion-${short(id)}-${width}-${n++}.jpg`, type: "jpeg", quality: 78, fullPage: id.includes("grid") }); }
      if (id.includes("panel")) { // pick each other agent: code and run swap together, and the changed lines pulse for a moment
        const others = await page.getByRole("radio").all();
        for (const [i, radio] of others.entries()) {
          if (i === 0) continue;
          const name = ((await radio.textContent()) ?? `agent-${i}`).split(/\s/)[0].toLowerCase();
          await radio.click(); await page.waitForTimeout(600);
          await page.screenshot({ path: `${out}/motion-${short(id)}-${width}-picked-${name}-pulse.jpg`, type: "jpeg", quality: 78 });
          await page.waitForTimeout(8000);
          await page.screenshot({ path: `${out}/motion-${short(id)}-${width}-picked-${name}.jpg`, type: "jpeg", quality: 78 });
          console.log("FACTS picked", width, name, JSON.stringify(await page.evaluate(() => ({ changed: document.querySelectorAll(".sc-line[data-changed]").length, tabs: [...document.querySelectorAll('[role=tab]')].map((t) => t.textContent) }))));
        }
      }
      await context.close();
      const still = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      const p2 = await still.newPage();
      await p2.goto(url(id, "tangle-light")); await p2.waitForSelector(".sc-panel, .sc-products"); await p2.waitForTimeout(8000);
      await p2.screenshot({ path: `${out}/reduced-${short(id)}-${width}.jpg`, type: "jpeg", quality: 84, fullPage: true });
      await still.close();
    }
  }
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out).filter((f) => f.endsWith(".png") || f.endsWith(".jpg"))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

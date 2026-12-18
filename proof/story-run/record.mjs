// Proof only (not for merge): photograph every Story/Run story in the built Storybook at 1440 and 390, light and dark,
// six frames across the motion of each board, and a few measured facts (no layout shift, keyboard pin, wire click).
import { chromium } from "playwright";
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";

const PORT = String(6200 + Math.floor(Math.random() * 500));
const out = "proof-out"; mkdirSync(out, { recursive: true });
const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome /snap/bin/chromium 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
console.log("BROWSERS", JSON.stringify(found));
const browser = await chromium.launch(found.length ? { executablePath: found.at(-1) } : {});
const url = (id, theme) => `http://127.0.0.1:${PORT}/iframe.html?id=story-run--${id}&viewMode=story&globals=theme:${theme}`;
const stills = ["fanout", "cards", "cards-awkward", "stage", "timeline", "timeline-twelve", "outcomes", "outcomes-with-patch", "outcomes-cron", "outcomes-awkward"];
const boards = ["board", "board-cron", "board-one-agent", "board-twelve"];
const facts = {};
const settle = async (page) => {
  await page.waitForSelector(".sr, .sr-fan, .sr-card, .sr-tl, .sr-out, .sr-stage", { timeout: 60000 }).catch(async (error) => {
    console.log("RENDER-FAIL", page.url(), JSON.stringify(await page.evaluate(() => document.body.innerText.slice(0, 600)).catch(() => "")));
    throw error;
  });
  await page.waitForFunction(() => [...document.querySelectorAll(".mk-term")].every((el) => el.getAttribute("data-state") !== "loading"), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(800);
};
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 80, fullPage: true });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const theme of ["tangle-light", "tangle-dark"]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
      const page = await context.newPage();
      page.on("pageerror", (error) => console.log("PAGEERROR", error.message));
      page.on("console", (msg) => { if (msg.type() === "error") console.log("CONSOLE", msg.text().slice(0, 300)); });
      for (const id of [...stills, ...boards]) {
        await page.goto(url(id, theme)); await settle(page);
        await shot(page, `${id}-${width}-${theme.replace("tangle-", "")}`);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) facts[`overflow ${id} ${width} ${theme}`] = overflow;
      }
      await context.close();
    }
  }
  // Motion: six frames across each board's loop, in the order a reader sees them.
  const frames = { board: [2000, 9000, 20000, 35000, 50000, 64000], "board-cron": [1500, 9000, 18000, 27000, 40000, 62000], "board-one-agent": [600, 3000, 6000, 9000, 12000, 15000], "board-twelve": [800, 3000, 7000, 12000, 20000, 30000] };
  for (const [id, times] of Object.entries(frames)) {
    for (const [width, height] of id === "board" || id === "board-cron" ? [[1440, 900], [390, 844]] : [[1440, 900]]) {
      const context = await browser.newContext({ viewport: { width, height } });
      const page = await context.newPage();
      await page.goto(url(id, width === 390 ? "tangle-dark" : "tangle-light")); await page.waitForSelector(".sr");
      const start = Date.now(), heights = [];
      for (const [index, at] of times.entries()) {
        await page.waitForTimeout(Math.max(0, at - (Date.now() - start)));
        heights.push(await page.evaluate(() => Math.round(document.querySelector(".sr").getBoundingClientRect().height)));
        await shot(page, `motion-${id}-${width}-${index + 1}`);
      }
      facts[`board heights over time ${id} ${width}`] = heights;
      if (id === "board-cron" && width === 1440) {
        // Keyboard: Tab to the first card and press Enter; it pins that run to the stage.
        let focused = "";
        for (let i = 0; i < 12 && !focused.includes("sr-card"); i++) { await page.keyboard.press("Tab"); focused = await page.evaluate(() => document.activeElement?.className ?? ""); }
        await page.keyboard.press("Enter"); await page.waitForTimeout(400);
        facts.keyboard = await page.evaluate(() => ({ focused: document.activeElement?.getAttribute("aria-label"), pressed: document.activeElement?.getAttribute("aria-pressed"), stage: document.querySelector(".sr-stage-h strong")?.textContent }));
        // A wire: click Kimi Code's wire; the stage moves to it.
        const wires = await page.$$(".sr-wire-hit");
        const box = await wires[2].boundingBox();
        const point = await page.evaluate((i) => { const p = document.querySelectorAll(".sr-wire-hit")[i]; const l = p.getTotalLength(); const pt = p.getPointAtLength(l * 0.92); const m = p.getScreenCTM(); return { x: pt.x * m.a + m.e, y: pt.y * m.d + m.f }; }, 2);
        await page.mouse.click(point.x, point.y); await page.waitForTimeout(600);
        facts.wireClick = { box, point, stage: await page.evaluate(() => document.querySelector(".sr-stage-h strong")?.textContent), follow: await page.evaluate(() => !!document.querySelector(".sr-stage-follow")) };
        await shot(page, `board-cron-1440-light-pinned-by-wire`);
      }
      await context.close();
    }
  }
  console.log("FACTS", JSON.stringify(facts));
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out).filter((f) => f.endsWith(".jpg") || f.endsWith(".png"))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

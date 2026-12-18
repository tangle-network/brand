// Proof only (not for merge): open the built Storybook money stories, photograph each at 1440 and 390 in light and dark
// with reduced motion (the finished state), and take six frames across the motion of the moving ones.
import { chromium } from "playwright";
import { spawn, execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
const out = "proof-out"; mkdirSync(out, { recursive: true });
const port = String(20000 + Math.floor(Math.random() * 20000));
const server = spawn("python3", ["-m", "http.server", port, "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome /snap/bin/chromium 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
console.log("BROWSERS", JSON.stringify(found));
const browser = await chromium.launch(found.length ? { executablePath: found.at(-1) } : {});
const index = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const served = await (await fetch(`http://127.0.0.1:${port}/index.json`)).json();
console.log("SERVED_MATCHES_DISK", JSON.stringify(served) === JSON.stringify(index));
const ids = Object.keys(index.entries).filter((id) => id.startsWith("story-money--"));
console.log("STORIES", JSON.stringify(ids));
const url = (id, theme) => `http://127.0.0.1:${port}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`;
const settle = async (page) => {
  if (!page.__logged) { page.__logged = true; page.on("console", (m) => console.log("CONSOLE", m.type(), m.text().slice(0, 400))); page.on("pageerror", (e) => console.log("PAGEERROR", String(e).slice(0, 600))); }
  try { await page.waitForSelector(".tg-money", { state: "attached", timeout: 20000 }); }
  catch (e) { console.log("BODY", (await page.evaluate(() => document.body.innerText)).slice(0, 1500)); await page.screenshot({ path: `${out}/failed-${Date.now()}.png` }); throw e; }
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((img) => img.decode().catch(() => {}))); });
  await page.waitForTimeout(600);
};
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const theme of ["tangle-light", "tangle-dark"]) {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", deviceScaleFactor: 1 });
      const page = await context.newPage();
      for (const id of ids) {
        await page.goto(url(id, theme)); await settle(page);
        const name = id.replace("story-money--", "");
        await page.screenshot({ path: `${out}/${name}-${width}-${theme.replace("tangle-", "")}.png`, fullPage: true });
        const facts = await page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          text: [...document.querySelectorAll(".tg-money")].map((el) => el.getAttribute("aria-label")),
          tabStops: [...document.querySelectorAll(".tg-money")].map((el) => el.tabIndex),
        }));
        console.log("FACTS", name, width, theme, JSON.stringify(facts));
      }
      await context.close();
    }
    // Motion: six frames across the loop, light theme, and the component's height at each frame (no layout shift).
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    for (const [id, times] of [["story-money--price-day-on-painting", [200, 2000, 4000, 6000, 8000, 10200]], ["story-money--cap-bill-on-painting", [200, 2400, 4600, 7000, 9400, 12400]]]) {
      await page.goto(url(id, "tangle-light")); await settle(page);
      const stage = page.locator(".tg-stage").first();
      await stage.scrollIntoViewIfNeeded();
      const t0 = Date.now(); const heights = [];
      for (const [k, at] of times.entries()) {
        const wait = at - (Date.now() - t0); if (wait > 0) await page.waitForTimeout(wait);
        await stage.screenshot({ path: `${out}/frame-${id.replace("story-money--", "")}-${width}-${k + 1}.jpg`, type: "jpeg", quality: 80 });
        heights.push(await page.evaluate(() => document.querySelector(".tg-money").getBoundingClientRect().height));
      }
      console.log("HEIGHTS", id, width, JSON.stringify(heights));
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out).filter((f) => f.endsWith(".png") || f.endsWith(".jpg"))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

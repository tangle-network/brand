// Proof only (not for merge): photograph every money story at 1440 and 390, light and dark, in its finished state.
import { chromium } from "playwright";
import { spawn, execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, renameSync } from "node:fs";
const out = "proof-out"; mkdirSync(out, { recursive: true });
const port = String(20000 + Math.floor(Math.random() * 20000));
const server = spawn("python3", ["-m", "http.server", port, "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome /snap/bin/chromium 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
console.log("BROWSERS", JSON.stringify(found));
console.log("PW_CACHE", execSync("ls $HOME/.cache/ms-playwright 2>&1 || true", { encoding: "utf8", shell: "/bin/bash" }).replace(/\n/g, " "));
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
  await page.evaluate(async () => {
    document.querySelectorAll("img").forEach((img) => { img.loading = "eager"; });
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
  // Terminal thumbnails load their recording and xterm.js on mount.
  await page.waitForFunction(() => [...document.querySelectorAll(".tg-cb-thumb")].every((el) => el.querySelector(".xterm-rows")), null, { timeout: 20000 }).catch(() => console.log("THUMBS_NOT_READY"));
  await page.waitForTimeout(800);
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
        }));
        console.log("FACTS", name, width, theme, JSON.stringify(facts));
      }
      await context.close();
    }
  }
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out).filter((f) => f.endsWith(".png"))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

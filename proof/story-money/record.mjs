// Proof only (not for merge): open the built Storybook money stories, photograph each at 1440 and 390 in light and dark
// with reduced motion (the finished state), and record a real video of every moving story for one full loop and a bit.
// The stage starts off screen; once fonts, images and terminals are ready it scrolls into view, which starts the loop,
// and SCROLLED says when that happened in the video's own time, so the video can be cut to exactly one loop.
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
const LOOP = { "price-day-on-painting": 14000, "cap-bill-on-painting": 16600, "cap-bill-agents": 16600 };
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
          clipped: [...document.querySelectorAll(".tg-money span, .tg-money b")].filter((el) => el.children.length === 0 && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).textOverflow === "ellipsis").map((el) => el.textContent),
        }));
        console.log("FACTS", name, width, theme, JSON.stringify(facts));
      }
      await context.close();
    }
    // Motion: a real video of each moving story, light theme, with the component's height sampled through the loop.
    for (const name of Object.keys(LOOP)) {
      const id = `story-money--${name}`;
      if (!ids.includes(id)) { console.log("MISSING", id); continue; }
      const probe = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
      const pp = await probe.newPage(); await pp.goto(url(id, "tangle-light")); await settle(pp);
      const stageH = Math.ceil(await pp.evaluate(() => document.querySelector(".tg-stage").getBoundingClientRect().height));
      await probe.close();
      const size = { width, height: stageH + 32 + (stageH % 2) };
      const dir = `${out}/video-${name}-${width}`; mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1, recordVideo: { dir, size } });
      await context.addInitScript(() => { document.documentElement.style.paddingTop = "400vh"; });
      const t0 = Date.now();
      const page = await context.newPage();
      await page.goto(url(id, "tangle-light")); await settle(page);
      const scrolledAt = Date.now() - t0;
      await page.evaluate(() => { const el = document.querySelector(".tg-stage"); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 16); });
      const box = await page.evaluate(() => { const r = document.querySelector(".tg-stage").getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
      const heights = [];
      const end = Date.now() + LOOP[name] + 1500;
      while (Date.now() < end) { heights.push(Math.round(await page.evaluate(() => document.querySelector(".tg-money").getBoundingClientRect().height))); await page.waitForTimeout(1000); }
      const video = page.video();
      await context.close();
      const path = await video.path();
      renameSync(path, `${out}/${name}-${width}.webm`);
      console.log("SCROLLED", name, width, scrolledAt, JSON.stringify(box), JSON.stringify(size), "LOOP", LOOP[name]);
      console.log("HEIGHTS", name, width, JSON.stringify([...new Set(heights)]), heights.length);
    }
  }
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out).filter((f) => /\.(png|jpg|webm)$/.test(f))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

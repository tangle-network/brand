// Proof only (not for merge): open the built Storybook "Code surfaces" page, click Copy, record it.
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
const out = "proof-out"; mkdirSync(out, { recursive: true });
const server = spawn("python3", ["-m", "http.server", "6111", "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
// The gate has no network for a browser download; use any Chromium already on the host.
const { execSync } = await import("node:child_process");
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell /usr/bin/chromium /usr/bin/chromium-browser /usr/bin/google-chrome /snap/bin/chromium 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
console.log("BROWSERS", JSON.stringify(found));
const browser = await chromium.launch(found.length ? { executablePath: found.at(-1) } : {});
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, permissions: ["clipboard-read", "clipboard-write"], recordVideo: { dir: `${out}/video-${width}`, size: { width, height } } });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:6111/iframe.html?id=primitives-code-surfaces--code-surfaces&viewMode=story");
    await page.waitForSelector(".tangle-command-row button.tangle-copy[data-copy-state]");
    await page.waitForTimeout(1000);
    const facts = await page.evaluate(() => {
      const pick = (sel) => { const el = document.querySelector(sel); const cs = getComputedStyle(el); return { fill: cs.backgroundColor, text: cs.color, edge: cs.borderTopColor }; };
      return {
        commandRowOnPaper: pick('section[data-code-scheme="light"] .tangle-command-row'),
        commandRowOnDark: pick('section[data-code-scheme="dark"] .tangle-command-row'),
        inlineOnPaper: pick('section[data-code-scheme="light"] .tangle-inline-code'),
        inlineOnDark: pick('section[data-code-scheme="dark"] .tangle-inline-code'),
        iconCopyOnPaper: pick('section[data-code-scheme="light"] .tangle-copy[data-copy-size="icon"]'),
        paperSection: pick('section[data-code-scheme="light"]'),
      };
    });
    const button = page.locator('section[data-code-scheme="light"] .tangle-command-row button.tangle-copy').first();
    const before = await button.boundingBox();
    await button.hover(); await page.waitForTimeout(500);
    await button.click();
    await page.waitForFunction(() => document.querySelector('section[data-code-scheme="light"] .tangle-command-row button.tangle-copy').getAttribute("data-copy-state") === "done");
    const after = await button.boundingBox();
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${out}/story-${width}-copied.png` });
    await page.screenshot({ path: `${out}/story-${width}-full.png`, fullPage: true });
    await page.waitForTimeout(2400);
    const later = await button.getAttribute("data-copy-state");
    console.log("PROOF", width, JSON.stringify({ facts, widthBefore: before.width, widthAfter: after.width, clipboard, stateAfter2400ms: later }));
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
for (const dir of readdirSync(out).filter((d) => d.startsWith("video-"))) for (const f of readdirSync(`${out}/${dir}`)) console.log("B64FILE", `${dir}.webm`, readFileSync(`${out}/${dir}/${f}`).toString("base64"));
for (const f of readdirSync(out).filter((f) => f.endsWith(".png"))) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

// Proof only (not for merge): viewport frames of the main board playing, every ~250 ms, for a demo clip joined off-host.
import { chromium } from "playwright";
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
const PORT = String(6700 + Math.floor(Math.random() * 500));
const out = "clip-out"; mkdirSync(out, { recursive: true });
const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
const browser = await chromium.launch(found.length ? { executablePath: found[0] } : {});
try {
  for (const [width, height, seconds] of [[1440, 900, 40], [390, 844, 20]]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/iframe.html?id=story-run--board&viewMode=story&globals=theme:${width === 390 ? "tangle-dark" : "tangle-light"}`);
    await page.waitForSelector(".sr");
    const start = Date.now();
    for (let i = 0; Date.now() - start < seconds * 1000; i++) {
      if (width === 1440 && i === 70) await page.locator(".sr-card").nth(1).click();
      if (width === 1440 && i === 110) await page.locator(".sr-stage-follow").click().catch(() => {});
      await page.screenshot({ path: `${out}/clip-${width}-${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 70 });
      console.log("FRAMEAT", width, i, Date.now() - start);
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
for (const f of readdirSync(out)) console.log("B64FILE", f, readFileSync(`${out}/${f}`).toString("base64"));

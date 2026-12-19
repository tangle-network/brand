// Proof only (not for merge). Plays the /evolve board in the built Storybook.
// 1. A 42 s clip at 1440: Claude Code works (the frames that showed tmux's focus-events hint are cut), a click on
//    OpenCode's card at 26 s pins it, "Follow the run" at 36 s.
// 2. The time from that click to OpenCode's text on the stage, and the bytes of every recording the page loads, once with
//    the re-encoded recording and once with the raw 64 MB recording from #742 served in its place.
import { chromium } from "playwright";
import { execSync, spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
const PORT = String(6900 + Math.floor(Math.random() * 500));
const out = "proof-out"; mkdirSync(out, { recursive: true });
const server = spawn("python3", ["-m", "http.server", PORT, "--bind", "127.0.0.1", "--directory", "storybook-static"], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 2000));
const found = execSync("ls -d $HOME/.cache/ms-playwright/chromium_headless_shell*/chrome-*/chrome-headless-shell $HOME/.cache/ms-playwright/chromium*/chrome-linux*/chrome 2>/dev/null || true", { encoding: "utf8", shell: "/bin/bash" }).trim().split("\n").filter(Boolean);
const browser = await chromium.launch(found.length ? { executablePath: found[0] } : {});
const url = (id, theme) => `http://127.0.0.1:${PORT}/iframe.html?id=story-run--${id}&viewMode=story&globals=theme:${theme}`;
const old = readFileSync("old-opencode-evolve.cast");
const fact = (k, v) => console.log("FACT", JSON.stringify({ [k]: v }));
const stage = (page) => page.evaluate(() => ({
  label: document.querySelector(".sr-stage")?.getAttribute("aria-label") ?? "",
  text: (document.querySelector(".sr-stage .xterm-rows")?.textContent ?? "").replace(/\s+/g, " ").trim(),
}));

async function pinRun(label, useOld, clip) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", label, e.message));
  const casts = {};
  if (useOld) await page.route("**/opencode-evolve*", (route) => route.fulfill({ status: 200, body: old, contentType: "application/octet-stream" }));
  page.on("requestfinished", async (req) => {
    if (!/\.cast/.test(req.url())) return;
    const s = await req.sizes().catch(() => null);
    casts[req.url().split("/").pop()] = s?.responseBodySize ?? null;
  });
  const t0 = Date.now();
  await page.goto(url("board", "tangle-light"));
  await page.waitForSelector(".sr");
  const start = Date.now();
  let clickedAt = null, firstText = null, followed = false, i = 0, hint = 0;
  while (Date.now() - start < 42000) {
    const t = Date.now() - start;
    if (clickedAt === null && t >= 26000) { await page.locator(".sr-card").nth(1).click(); clickedAt = Date.now(); }
    const now = await stage(page);
    if (/focus-events/.test(now.text)) hint++;
    if (clickedAt !== null && firstText === null && /OpenCode/.test(now.label) && now.text.length > 20) firstText = Date.now() - clickedAt;
    if (clip) {
      if (t >= 36000 && !followed) { followed = true; await page.locator(".sr-stage-follow").click().catch(() => {}); }
      await page.screenshot({ path: `${out}/clip-${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 70 });
      console.log("FRAMEAT", i, Date.now() - start);
    } else {
      await page.waitForTimeout(50);
      if (firstText !== null && Date.now() - clickedAt > 3000) break;
    }
    i++;
  }
  if (!clip) await page.locator(".sr-stage").screenshot({ path: `${out}/stage-opencode-pinned-${label}.jpg`, type: "jpeg", quality: 85 });
  fact(`${label}: ms from the click on OpenCode's card to its text on the stage`, firstText);
  fact(`${label}: ms from navigation to the board`, start - t0);
  fact(`${label}: recording bytes loaded`, casts);
  fact(`${label}: samples with the focus-events hint on the stage`, hint);
  await context.close();
}

try {
  await pinRun("re-encoded", false, true);
  await pinRun("re-encoded-measure", false, false);
  await pinRun("raw-64MB-from-742", true, false);
  // The board and its stage at 3 s, and at 19 s, while Claude Code works through the moment the hint used to show.
  for (const [width, height, theme] of [[1440, 900, "tangle-light"], [390, 844, "tangle-dark"]]) {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(url("board", theme)); await page.waitForSelector(".sr");
    const start = Date.now(), name = `${width}-${theme.replace("tangle-", "")}`;
    for (const at of [3000, 19000]) {
      await page.waitForTimeout(Math.max(0, at - (Date.now() - start)));
      await page.screenshot({ path: `${out}/board-${name}-${at / 1000}s.jpg`, type: "jpeg", quality: 80, fullPage: true });
      await page.locator(".sr-stage").screenshot({ path: `${out}/stage-${name}-${at / 1000}s.jpg`, type: "jpeg", quality: 85 });
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }

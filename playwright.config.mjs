import { availableParallelism } from "node:os"
import { defineConfig, devices } from "playwright/test"

// Serve the static Storybook build on its own port and never reuse a running
// server: a dev server or another checkout's build would render a different tree.
const storybookPort = Number(process.env.STORYBOOK_PORT ?? 6107)

export default defineConfig({
  testDir: "./tests/visual",
  forbidOnly: true,
  // Let a second browser use the other core during navigation and actionability waits.
  workers: availableParallelism() === 2 ? 2 : undefined,
  reporter: process.env.CI ? "dot" : "list",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices["Desktop Chrome"],
    // These tests drive a local story gallery. Playwright resets the page and
    // storage between cases and creates fresh contexts when recording video.
    reuseContext: true,
    baseURL: `http://127.0.0.1:${storybookPort}`,
    // The local Vite server compresses each response on demand. Transfer the built
    // assets directly over loopback so repeated story loads avoid that CPU cost.
    extraHTTPHeaders: { "Accept-Encoding": "identity" },
    deviceScaleFactor: 1,
    locale: "en-US",
    screenshot: "only-on-failure",
    trace: "on-first-retry",
  },
  webServer: {
    command: `node node_modules/vite/bin/vite.js preview --outDir storybook-static --host 127.0.0.1 --port ${storybookPort} --strictPort`,
    url: `http://127.0.0.1:${storybookPort}/index.json`,
    reuseExistingServer: false,
    stderr: "ignore",
    timeout: 120_000,
  },
})

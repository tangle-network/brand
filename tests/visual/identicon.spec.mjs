import { mkdir } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "playwright/test";

const media = process.env.IDENTICON_EVIDENCE;
async function capture(locator, name, margin = 0) {
  if (!media) return;
  await mkdir(media, { recursive: true });
  const file = path.join(media, name + ".png");
  if (margin === 0) return locator.screenshot({ path: file });
  // Leave the surrounding surface in frame so the edge and shadow are visible.
  const box = await locator.boundingBox();
  await locator.page().screenshot({ path: file, clip: {
    x: box.x - margin, y: box.y - margin, width: box.width + 2 * margin, height: box.height + 2 * margin,
  } });
}
function story(page, id, theme) {
  return page.goto(`/iframe.html?id=primitives-identicon--${id}&globals=theme:${theme}`);
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test.describe(`Agent pictures at ${width} in ${theme}`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme });
    const suffix = `${theme}-${width}`;
    test("keeps all sixty pictures legible at every size", async ({ page }) => {
      await story(page, "wall", theme);
      const wall = page.locator("#storybook-root");
      await expect(wall.locator("[data-identicon]")).toHaveCount(240);
      for (const size of [16, 24, 48, 96]) {
        const group = wall.getByRole("region", { name: `${size} pixels` });
        await expect(group.getByRole("img")).toHaveCount(60);
        const first = group.getByRole("img").first();
        expect((await first.boundingBox()).width).toBe(size);
        await capture(group.locator("div").first(), `wall-${size}-${suffix}`);
      }
      const contrast = await wall.locator("[data-identicon]").evaluateAll(nodes => {
        function luminance(css) {
          const [r, g, b] = css.match(/[\d.]+/g).map(Number).map(n => n / 255)
            .map(n => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }
        return Math.min(...nodes.flatMap(node => {
          const tile = luminance(getComputedStyle(node).backgroundColor);
          return [...node.querySelectorAll("path:not(.tangle-identicon-eyes)")].map(ink => {
            const coat = luminance(getComputedStyle(ink).fill);
            return (Math.max(tile, coat) + 0.05) / (Math.min(tile, coat) + 0.05);
          });
        }));
      });
      expect(contrast).toBeGreaterThanOrEqual(3);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });

    test("selects an agent by keyboard and respects reduced motion", async ({ page }) => {
      await story(page, "agent-tiles", theme);
      const group = page.getByRole("radiogroup", { name: "Agent" });
      await expect(group.locator("[data-identicon]")).toHaveCount(4);
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => document.getAnimations().forEach(animation => animation.finish()));
      await capture(page.locator(".tc-settings"), `tiles-${suffix}`, 14);
      await page.keyboard.press("Tab");
      await expect(group.getByRole("radio", { name: "Disco" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      const lead = group.getByRole("radio", { name: "Lead" });
      await expect(lead).toBeChecked();
      await expect(lead).toBeFocused();
      await group.locator("xpath=ancestor::div[contains(@class,'tc-settings')]").evaluate(node => {
        node.removeAttribute("data-state");
        void node.offsetWidth;
        node.dataset.state = "open";
        const entrance = node.getAnimations().find(animation => animation.animationName === "tc-grow");
        entrance.pause();
        entrance.currentTime = 180;
      });
      await capture(page.locator(".tc-settings"), `spring-focus-${suffix}`, 14);
      await lead.hover();
      await page.mouse.down();
      await expect(lead).toHaveCSS("scale", "0.96");
      await capture(page.locator(".tc-settings"), `press-${suffix}`, 14);
      await page.mouse.up();
      await page.keyboard.press("ArrowRight");
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect(group.locator("[aria-checked=true] .tc-choice-mark")).toHaveCSS("animation-name", "none");
      await capture(page.locator(".tc-settings"), `reduced-focus-${suffix}`, 14);

      await story(page, "blink", theme);
      const avatar = page.getByRole("img", { name: "Research lead" });
      const eyes = avatar.locator(".tangle-identicon-eyes");
      await expect(eyes).toHaveCSS("animation-name", "none");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await expect(eyes).toHaveCSS("animation-name", "tangle-identicon-blink");
      await eyes.evaluate(node => {
        const animation = node.getAnimations()[0];
        animation.pause();
        animation.currentTime = 4500;
      });
      await capture(avatar, `blink-${suffix}`);
    });
  });
}

for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
  test.describe(`Named pictures at ${width} in ${theme}`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 }, colorScheme: theme });
    test("draws the list, maker comparison and speaker from their identities", async ({ page }) => {
      const suffix = `${theme}-${width}`;
      for (const state of ["before", "after"]) {
        await story(page, "agent-list-" + state, theme);
        const list = page.getByRole("region", { name: "Your agents" });
        await expect(list.locator("[data-identicon]")).toHaveCount(state === "before" ? 0 : 2);
        await capture(list, `list-${state}-${suffix}`, 14);
      }
      await story(page, "via-authors", theme);
      const authors = page.locator("#storybook-root > div");
      await expect(authors.locator('[data-product-mark="claude-code"]')).toBeVisible();
      await expect(authors.locator("[data-identicon]")).toHaveCount(1);
      await capture(authors, `via-${suffix}`);

      await story(page, "unknown-maker", theme);
      const comparison = page.locator("#storybook-root > div");
      await expect(comparison).toContainText("NL");
      await expect(comparison.locator("[data-identicon]")).toHaveCount(1);
      await capture(comparison, `maker-${suffix}`, 14);

      await page.goto(`/iframe.html?id=chat-speakers--answering-at-once&globals=theme:${theme}`);
      const speaker = page.locator("[data-speaker-state]").filter({ hasText: "Research Lead" });
      await expect(speaker.locator("[data-identicon]")).toBeVisible();
      await capture(speaker, `speaker-${suffix}`);
    });
  });
}

test("keeps the same face in navigation, a running team and its reply", async ({ page }) => {
  for (const width of [1440, 390]) for (const theme of ["dark", "light"]) {
    await page.setViewportSize({ width, height: 900 });
    await story(page, "in-a-session", theme);
    const second = page.getByRole("button", { name: "Mathematical reviewer" });
    await second.click();
    const face = node => node.locator("[data-identicon]").innerHTML();
    const expected = await face(second);
    expect(await face(page.locator(".tc-team [data-product-mark]").nth(1))).toBe(expected);
    expect(await face(page.locator("#agent-reply"))).toBe(expected);
    await capture(page.locator("#storybook-root > div"), `session-${theme}-${width}`);
  }
});

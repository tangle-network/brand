import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";

// These inputs describe a source recording or illustration. TerminalReplay
// converts its optical size to the sheet's size once, at the renderer.
const exceptions: Record<string, readonly string[]> = {
  "files/file-artifact-pane.stories.tsx": ['font-size="22"'],
  "marketing/harness-strip.tsx": ["fontSize={15}"],
  "story/money/money.stories.tsx": ["fontSize={15}"],
  "story/run/run-timeline.tsx": ["fontSize={4}"],
};

const pixelType = [
  /\btext-\[(?:length:)?[^\]\s]*(?:\d|\.)px[^\]\s]*\]/,
  /(?:\bfont-size(?:-override)?|\bfontSize)["']?\s*:\s*["']?(?:[.\d]+px|(?:calc|clamp|min|max)\([^;\n{}]*?\dpx)/,
  /\bfont:\s*["']?(?:(?:\d+|italic|bold|normal)\s+)*(?:[.\d]+px|clamp\([^)]*px)/,
  /\bfontSize\s*:\s*[.\d]+(?=\s*[,}])/,
  /\b(?:fontSize|font-size)=\{?["']?[.\d]+(?:px)?["']?\}?/,
];

it("keeps literal pixel type out of UI styles and components", () => {
  const root = path.resolve(import.meta.dirname, "..");
  const failures: string[] = [];
  const pattern = new RegExp(pixelType.map(rule => rule.source).join("|"), "g");
  for (const file of globSync("**/*.{css,tsx,ts}", { cwd: root })) {
    if (/\.test\.|\.d\.ts$/.test(file)) continue;
    const source = readFileSync(path.join(root, file), "utf8");
    // Discard only the sheet-scaled expression or a token with a pixel fallback.
    const code = source.replace(/calc\((?:clamp\([^()]*\)|[.\d]+px)\s*\*\s*var\(--sheet-type,\s*1\)\)/g, "scaled")
      .replace(/var\(--[\w-]+(?:,\s*[.\d]+px)?\)/g, "token");
    const allowed = [...(exceptions[file] ?? [])];
    for (const match of code.matchAll(pattern)) {
      const index = allowed.indexOf(match[0]);
      if (index >= 0) allowed.splice(index, 1);
      else
        failures.push(file + ":" + code.slice(0, match.index).split("\n").length + " " + match[0]);
    }
  }
  expect(failures).toEqual([]);
});

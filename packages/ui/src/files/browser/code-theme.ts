import { getFiletypeFromFileName, getResolvedOrResolveTheme, preloadHighlighter, registerCustomCSSVariableTheme, registerCustomTheme } from "@pierre/diffs";
import type { CodeViewHandle } from "@pierre/diffs/react";
import type { CSSProperties } from "react";
import { LINE_PART } from "./lines";

/** Brand code colours, from the tokens every code surface reads. */
const NAME = "tangle-files";
/** Named for both schemes, because the renderer locks a single name to dark. */
export const CODE_THEME = { dark: NAME, light: NAME } as const;
/** The code follows the scheme of the section it is in, not the computer's. */
export const CODE_RULES = ":host, [data-diff], [data-file], pre { color-scheme: inherit; }";
const COLOURS = {
  background: "hsl(var(--card))", foreground: "var(--code-text)",
  "token-comment": "var(--code-token-comment)", "token-keyword": "var(--code-token-keyword)", "token-string": "var(--code-token-string)", "token-string-expression": "var(--code-token-string)",
  "token-function": "var(--code-token-function)", "token-constant": "var(--code-token-number)", "token-link": "var(--code-token-function)", "token-parameter": "var(--code-text)",
  "token-punctuation": "var(--code-dim)", "token-inserted": "var(--surface-success-text)", "token-deleted": "var(--surface-danger-text)",
};
registerCustomCSSVariableTheme(NAME, COLOURS);
const fetchDrawing = (langs: Parameters<typeof preloadHighlighter>[0]["langs"]) => preloadHighlighter({ themes: [NAME], langs }).catch(() => { /* The view asks again, and says what went wrong. */ });
const drawing = fetchDrawing([]);
/** What draws the lines. Until it is here there are none, not even plain ones, so it is fetched together with the reader. The colours of the language start on their way too, and nobody waits for them. */
export function drawingOf(path: string) {
  void fetchDrawing([getFiletypeFromFileName(path)]);
  return drawing;
}

const plain = new Set<string>();
/** The same colours as plain values. The editor colours a line again as it is typed and cannot follow variables there, so a page asks for this when editing starts or its theme changes. */
export function editingTheme(at: Element): string {
  const probe = at.appendChild(document.createElement("i")), dot = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  const hex = (value: string) => {
    probe.style.color = value;
    dot.clearRect(0, 0, 1, 1);
    dot.fillStyle = getComputedStyle(probe).color;
    dot.fillRect(0, 0, 1, 1);
    return `#${[...dot.getImageData(0, 0, 1, 1).data.subarray(0, 3)].map(part => part.toString(16).padStart(2, "0")).join("")}`;
  };
  const colours = Object.fromEntries(Object.entries(COLOURS).map(([key, value]) => [key, hex(value)]));
  probe.remove();
  const name = `${NAME}-${Object.values(colours).join("").replaceAll("#", "")}`;
  if (plain.has(name)) return name;
  plain.add(name);
  registerCustomTheme(name, async () => {
    const { textmate } = await getResolvedOrResolveTheme(NAME) as unknown as { textmate: { colorReplacements?: Record<string, string> } };
    let text = JSON.stringify({ ...textmate, name, colorReplacements: undefined });
    for (const [stand, value] of Object.entries(textmate.colorReplacements ?? {})) { const colour = colours[/^var\(--diffs-([\w-]+)/.exec(value)?.[1] ?? ""]; if (colour) text = text.replaceAll(stand, colour); }
    return JSON.parse(text);
  });
  return name;
}

/** Opens every long line, because finding stops at the first match it cannot show. */
export function openLongLines(view: CodeViewHandle<undefined, undefined> | null) {
  for (const { type, instance, item } of view?.getInstance()?.items ?? []) {
    if (type === "file") item.file.contents.split("\n").forEach((line, i) => { if (line.length > LINE_PART) instance.expandLine({ additionLineNumber: i + 1 }); });
    else for (const hunk of item.fileDiff.hunks) {
      for (let i = 0; i < hunk.additionCount; i++) if ((item.fileDiff.additionLines[hunk.additionLineIndex + i]?.length ?? 0) > LINE_PART) instance.expandLine({ additionLineNumber: hunk.additionStart + i });
      for (let i = 0; i < hunk.deletionCount; i++) if ((item.fileDiff.deletionLines[hunk.deletionLineIndex + i]?.length ?? 0) > LINE_PART) instance.expandLine({ deletionLineNumber: hunk.deletionStart + i });
    }
  }
}

export const LINE = 22;
const card = "hsl(var(--card))";
export const codeStyle = {
  "--diffs-font-family": "var(--font-mono)", "--diffs-font-size": "var(--files-code, 15px)", "--diffs-line-height": `${LINE}px`, "--diffs-header-font-family": "var(--font-sans)",
  "--diffs-bg": card, "--diffs-bg-context-override": card, "--diffs-bg-buffer-override": card, "--diffs-bg-context-gutter-override": card, "--diffs-bg-separator-override": `color-mix(in srgb, hsl(var(--foreground)) 6%, ${card})`,
  "--diffs-fg-number-override": "var(--code-dim)", "--diffs-selection-color-override": "var(--accent-text)",
  "--diffs-fg-search-match-override": "var(--code-text)", "--diffs-bg-search-match-override": `color-mix(in srgb, var(--accent-text) 28%, ${card})`,
  "--diffs-fg-search-match-current-override": card, "--diffs-bg-search-match-current-override": "var(--accent-text)",
  "--diffs-addition-color-override": "var(--surface-success-text)", "--diffs-deletion-color-override": "var(--surface-danger-text)", "--diffs-modified-color-override": "var(--accent-text)",
  // The renderer mixes a line's colour lightly into the page, so it is given the brand's green and red at full strength.
  "--files-added": "oklch(from var(--surface-success-text) .7 .15 h)", "--files-removed": "oklch(from var(--surface-danger-border) .62 .2 h)",
  "--diffs-bg-addition-override": "var(--files-added)", "--diffs-bg-deletion-override": "var(--files-removed)", "--diffs-bg-addition-number-override": "var(--files-added)", "--diffs-bg-deletion-number-override": "var(--files-removed)",
  "--diffs-bg-addition-emphasis-override": "color-mix(in srgb, var(--files-added) 30%, transparent)", "--diffs-bg-deletion-emphasis-override": "color-mix(in srgb, var(--files-removed) 32%, transparent)",
} as CSSProperties;

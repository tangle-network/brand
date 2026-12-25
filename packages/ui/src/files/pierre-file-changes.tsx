import { useContext, useMemo, useState, type CSSProperties } from "react";
import { parseDiffFromFile, parsePatchFiles, registerCustomCSSVariableTheme, type FileDiffMetadata } from "@pierre/diffs";
import { FileDiff } from "@pierre/diffs/react";
import { Columns2, Rows2 } from "lucide-react";
import { SYNTAX } from "../lib/code-presentation";
import { longLineLanguage, longLineOptions } from "./browser/lines";
import type { FileChangesProps } from "./file-changes";
import { Sprite, spriteFor } from "../primitives/sprite";
import { InToolRow } from "../tool-previews/preview-primitives";
import { cn } from "../lib/utils";

const theme = "tangle-file-changes";
registerCustomCSSVariableTheme(theme, {
  background: "var(--chat-panel)", foreground: SYNTAX.foreground,
  "token-comment": SYNTAX.comment, "token-keyword": SYNTAX.keyword,
  "token-string": SYNTAX.string, "token-string-expression": SYNTAX.string,
  "token-function": SYNTAX.function, "token-constant": SYNTAX.number,
  "token-link": SYNTAX.function, "token-parameter": SYNTAX.variable,
  "token-punctuation": SYNTAX.foreground,
  "token-inserted": "var(--surface-success-text)", "token-deleted": "var(--surface-danger-text)",
});

const diffStyle = {
  "--diffs-font-family": "var(--font-mono)", "--diffs-font-size": "var(--font-size-sm)", "--diffs-line-height": "calc(23px * var(--sheet-type, 1))",
  "--diffs-header-font-family": "var(--font-sans)",
  "--diffs-bg-context-override": "var(--chat-panel)",
  "--diffs-bg-buffer-override": "var(--chat-panel)",
  "--diffs-bg-context-gutter-override": "var(--chat-panel)",
  "--diffs-fg-number-override": "var(--chat-muted)",
  "--diffs-addition-color-override": "var(--surface-success-text)",
  "--diffs-deletion-color-override": "var(--surface-danger-text)",
  "--diffs-modified-color-override": "var(--accent-text)",
  "--diffs-bg-addition-override": "color-mix(in srgb, var(--surface-success-border) 52%, var(--chat-panel))",
  "--diffs-bg-deletion-override": "color-mix(in srgb, var(--surface-danger-border) 52%, var(--chat-panel))",
  "--diffs-bg-addition-number-override": "var(--surface-success-bg)",
  "--diffs-bg-deletion-number-override": "var(--surface-danger-bg)",
  "--diffs-bg-addition-emphasis-override": "color-mix(in srgb, var(--surface-success-text) 40%, var(--surface-success-bg))",
  "--diffs-bg-deletion-emphasis-override": "color-mix(in srgb, var(--surface-danger-text) 40%, var(--surface-danger-bg))",
} as CSSProperties;

const card = "overflow-hidden rounded-2xl border border-[var(--border-default)] bg-[var(--chat-panel)] shadow-[var(--chat-shadow)]";
// Inside an opened row the row is the card, so only the changed lines have a fill.
const flat = "[--chat-panel:transparent]";

function ChangedFile({ file, initialLayout, named }: { file: FileDiffMetadata; initialLayout: "split" | "unified"; named: boolean }) {
  const inRow = useContext(InToolRow);
  const [layout, setLayout] = useState(initialLayout);
  const split = layout === "split";
  return <section aria-label={`Changes for ${file.name}`} className={inRow ? flat : card}>
    <FileDiff fileDiff={file} style={diffStyle}
      options={{ ...longLineOptions, theme, diffStyle: layout, lineDiffType: "word-alt", diffIndicators: "classic", overflow: "wrap", hunkSeparators: "line-info" }}
      renderCustomHeader={() => <div className={cn("flex w-full items-center gap-3 text-[var(--chat-ink)]", inRow ? "min-h-11" : "min-h-14 bg-[var(--chat-field)] px-3")}>
        {!inRow && <Sprite name={spriteFor({ filename: file.name })} size={40} />}
        {named && <strong className="min-w-0 flex-1 break-all font-mono text-sm">{file.name}</strong>}
        <span className="flex shrink-0 gap-2 font-mono text-[length:calc(15px*var(--sheet-type,1))] tabular-nums">
          <span className="text-[var(--surface-success-text)]" title="Lines added">+{file.hunks.reduce((count, h) => count + h.additionLines, 0)}</span>
          <span className="text-[var(--surface-danger-text)]" title="Lines removed">−{file.hunks.reduce((count, h) => count + h.deletionLines, 0)}</span>
        </span>
        <button type="button" aria-label="Split view" aria-pressed={split} title={split ? "Show one column" : "Show two columns"}
          className="ml-auto flex min-h-11 items-center gap-2 rounded-xl px-2.5 text-sm hover:bg-[var(--chat-menu-hover)] focus-visible:outline-2 focus-visible:outline-[var(--chat-focus)]"
          onClick={() => setLayout(split ? "unified" : "split")}>
          {split ? <Rows2 size={16}/> : <Columns2 size={16}/>} Split
        </button>
      </div>} />
  </section>;
}

export default function PierreFileChanges({ path = "File changes", patch, before, after, initialLayout = "unified" }: FileChangesProps) {
  const inRow = useContext(InToolRow);
  const files = useMemo(() => {
    if (patch) {
      try { return parsePatchFiles(patch, { throwOnError: true }).flatMap(commit => commit.files).map(file => ({ ...file, lang: longLineLanguage(file.additionLines.join(""), file.deletionLines.join("")) })); }
      catch { return []; } // Older tools can return a fragment. Preserve its exact text below.
    }
    if (before === undefined || after === undefined) return [];
    return [parseDiffFromFile({ name: path, contents: before }, { name: path, contents: after, lang: longLineLanguage(before, after) })];
  }, [path, patch, before, after]);
  const raw = patch || (before ?? after);
  return <div className="grid min-w-0 gap-3 text-sm text-[var(--chat-ink)]">
    {files.map((file, index) => <ChangedFile key={`${index}:${file.name}`} file={file} initialLayout={initialLayout} named={!inRow || files.length > 1} />)}
    {!files.length && (raw !== undefined ? <section className={inRow ? flat : card}>
      <h3 className={cn("py-3 font-mono text-sm", !inRow && "px-4")}>{path}{!patch && (before === undefined ? " · After" : " · Before")}</h3>
      <pre className={cn("overflow-auto font-mono text-sm", !inRow && "px-4 pb-4")}>{raw}</pre>
    </section> : <p>No changes were supplied.</p>)}
  </div>;
}

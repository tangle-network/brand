import { memo } from "react";
import { useContext } from "react";
import { InToolRow } from "../tool-previews/preview-primitives";
import type { ToolPart } from "../types/parts";
import { getToolDisplayMetadata } from "../utils/tool-display";
import { CommandPreview } from "../tool-previews/command-preview";
import { WriteFilePreview } from "../tool-previews/write-file-preview";
import { CodeBlock } from "../markdown/code-block";
import { GrepResultsPreview } from "../tool-previews/grep-results-preview";
import { GlobResultsPreview } from "../tool-previews/glob-results-preview";
import { WebSearchPreview } from "../tool-previews/web-search-preview";
import { QuestionPreview } from "../tool-previews/question-preview";
import { DiffPreview } from "../tool-previews/diff-preview";
import { RunStatusIcon } from "./status-meta";

export interface ExpandedToolDetailProps {
  part: ToolPart;
}

const EXT_LANG: Record<string, string> = {
  ts: "typescript", tsx: "tsx", js: "javascript", jsx: "jsx",
  rs: "rust", py: "python", go: "go", rb: "ruby",
  json: "json", yaml: "yaml", yml: "yaml", toml: "toml",
  md: "markdown", css: "css", scss: "scss", html: "html",
  sh: "bash", bash: "bash", zsh: "bash", sql: "sql",
  sol: "solidity", proto: "protobuf",
};

function langFromPath(path?: string): string | undefined {
  if (!path) return undefined;
  const ext = path.split(".").pop()?.toLowerCase();
  return ext ? EXT_LANG[ext] : undefined;
}

/** Format an unknown value as a displayable string. */
function formatOutput(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/**
 * Renders full tool details when a tool item is expanded.
 * Dispatches to specialised previews (CommandPreview, WriteFilePreview)
 * or falls back to a generic input/output code view.
 */
export const ExpandedToolDetail = memo(({ part }: ExpandedToolDetailProps) => {
  const embedded = useContext(InToolRow);
  const meta = getToolDisplayMetadata(part);
  const { status, input, output, error } = part.state;

  // Specialised previews
  if (meta.displayVariant === "command") {
    return <CommandPreview part={part} defaultExpanded />;
  }

  // Structured previews need complete fields. While their output is arriving
  // as text, show the available bytes, including incomplete JSON.
  const liveText = (status === "pending" || status === "running") && typeof output === "string" && output.length > 0;
  if (!liveText) {
    switch (meta.displayVariant) {
      case "write-file": return <WriteFilePreview part={part} />;
      case "grep": return <GrepResultsPreview part={part} />;
      case "glob": return <GlobResultsPreview part={part} />;
      case "web-search": return <WebSearchPreview part={part} />;
      case "question": return <QuestionPreview part={part} />;
      case "diff": return <DiffPreview part={part} />;
    }
  }

  const reading = meta.displayVariant === "read-file";
  const inputStr = reading ? "" : formatOutput(input);
  const outputStr = formatOutput(output);
  const language = reading ? langFromPath(meta.targetPath) : typeof output === "object" ? "json" : undefined;

  return (
    <div className="tangle-tool-detail space-y-3">
      {inputStr && <section>
        <h4>Input</h4>
        <CodeBlock wrap code={inputStr} language={typeof input === "object" ? "json" : undefined} />
      </section>}
      {outputStr && <section>
        {!reading && <h4>Output</h4>}
        <CodeBlock wrap={!reading} code={outputStr} filename={reading && !embedded ? meta.targetPath : undefined} language={language} />
      </section>}
      {reading && status === "completed" && !outputStr && <p>No file content returned.</p>}
      {error && <pre className="whitespace-pre-wrap break-words text-[var(--surface-danger-text)]">{error}</pre>}
      {meta.toolName && <section>
        <h4>Tool</h4>
        <code className="break-all font-mono">{meta.toolName}</code>
      </section>}
      {!embedded && (status === "pending" || status === "running") && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <RunStatusIcon status="running" aria-hidden className="size-4" /> Running…
        </div>
      )}
    </div>
  );
});
ExpandedToolDetail.displayName = "ExpandedToolDetail";

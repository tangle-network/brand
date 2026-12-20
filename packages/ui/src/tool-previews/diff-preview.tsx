import { memo } from "react";
import { FileChanges } from "../files/file-changes";
import type { ToolPart } from "../types/parts";

function readPayload(part: ToolPart) {
  const sources = [part.state.input, part.state.output, part.state.metadata];
  function field(...keys: string[]) {
    for (const source of sources) {
      if (!source || typeof source !== "object") continue;
      for (const key of keys) {
        const value = (source as Record<string, unknown>)[key];
        if (typeof value === "string") return value;
      }
    }
  }
  return {
    path: field("file_path", "filePath", "path") || "File changes",
    patch: field("diff", "patch", "unifiedDiff", "unified_diff"),
    before: field("oldString", "old_string", "before", "previous"),
    after: field("newString", "new_string", "after", "updated"),
  };
}

export interface DiffPreviewProps { part: ToolPart; initialLayout?: "unified" | "split" }

export const DiffPreview = memo(({ part, initialLayout }: DiffPreviewProps) => {
  const payload = readPayload(part);
  const hasContent = Boolean(payload.patch) || payload.before !== undefined || payload.after !== undefined;
  return <div className="grid min-w-0 gap-3 text-sm text-[var(--chat-ink)]">
    {part.state.error && <p role="alert" className="text-[var(--surface-danger-text)]">{part.state.error}</p>}
    {part.state.status === "running" && <p role="status">Reading changes…</p>}
    {hasContent ? <FileChanges {...payload} initialLayout={initialLayout} /> :
      !part.state.error && part.state.status !== "running" && <p>No changes were supplied.</p>}
  </div>;
});

DiffPreview.displayName = "DiffPreview";

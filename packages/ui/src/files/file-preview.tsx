/**
 * FilePreview — universal file renderer.
 *
 * Renders any file type:
 * - PDF: PdfViewer's rendered pages at full pane height
 * - Images: fit to the pane on a checker ground; click toggles natural size
 * - Video / audio: native players
 * - CSV: sticky-header table, capped at CSV_PREVIEW_ROW_LIMIT rows
 * - XLSX / XLS: supplied saved values or a download card
 * - Code (py/json/yaml/ts/js): syntax-highlighted, line-numbered viewer
 * - Markdown: rendered prose
 * - Text: monospace preview
 * - Anything else: text when content is a string, otherwise a download card
 */

import { useMemo, useState } from "react";
import { Headphones } from "lucide-react";
import type { UrlTransform } from "react-markdown";
import { focusRingInset } from "../lib/focus";
import { cn } from "../lib/utils";
import { Markdown } from "../markdown/markdown";
import { CodeBlock, CopyButton } from "../markdown/code-block";
import { FileTable } from "./file-table";
import { FileWorksheets, type FileWorksheet } from "./file-worksheets";
import { FileFrame, FileKindTile, FileLoading, FileNotice, type RenderFileFrame } from "./file-card";
import type { ArtifactPaneProps } from "../primitives/artifact-pane";
import { formatBytes } from "../utils/format";
import {
  getCodeLanguage,
  getFormatLabel,
  resolveFilePreviewKind,
} from "./file-format";
import { PdfPages } from "./pdf-viewer";

export interface FilePreviewProps {
  filename: string;
  content?: string;
  /** Optional, host-authorized saved rows for spreadsheets. Omit to offer the original. */
  worksheets?: readonly FileWorksheet[];
  /** Object URL or remote URL for binary content: images, PDF, video, audio. */
  blobUrl?: string;
  mimeType?: string;
  /** Size in bytes; download cards show it when known. */
  size?: number;
  /** Transform Markdown links and images through the shared URL policy. */
  urlTransform?: UrlTransform;
  onClose?: () => void;
  onDownload?: () => void;
  hideHeader?: boolean;
  className?: string;
}

/** Rows rendered by the CSV preview; the count line reports the total. */
export const CSV_PREVIEW_ROW_LIMIT = 500;

const NEEDS_DOWNLOAD_LINK = "This file needs a download link to preview.";
const NO_INLINE_PREVIEW = "This file type has no inline preview.";
const NO_INLINE_CONTENT = "This file has no inline content to preview yet.";

/**
 * Split CSV text into rows of cells (RFC 4180): a quoted cell may hold commas,
 * line breaks, and doubled quotes. Unquoted cells are trimmed; blank lines and
 * a trailing line break add no row.
 */
export function parseCsv(content: string): string[][] {
  return scanCsv(content, false).rows;
}

const CSV_COLUMN_LIMIT = 40;
const CSV_CHARACTER_LIMIT = 2_000_000;

// Keep the complete parser available to callers. For display, scan for the
// record count without retaining every cell of a large or ragged export.
function scanCsv(content: string, preview: boolean) {
  const clipped = preview && content.length > CSV_CHARACTER_LIMIT;
  const end = clipped ? CSV_CHARACTER_LIMIT : content.length;
  const rows: string[][] = [];
  let total = 0;
  let columnCount = 0;
  let columns = 0;
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let inQuotes = false;

  const endCell = () => {
    if (!preview || columns < CSV_COLUMN_LIMIT) row.push(quoted ? cell : cell.trim());
    columns++;
    cell = "";
    quoted = false;
  };
  const endRow = () => {
    endCell();
    if (columns > 1 || row[0] !== "") {
      if (!preview || total <= CSV_PREVIEW_ROW_LIMIT) {
        rows.push(row);
        columnCount = Math.max(columnCount, columns);
      }
      total++;
    }
    columns = 0;
    row = [];
  };

  for (let index = 0; index < end; index += 1) {
    const char = content[index];

    if (inQuotes) {
      if (char === '"') {
        if (content[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
      quoted = true;
      continue;
    }
    if (char === ",") {
      endCell();
      continue;
    }
    if (char === "\r" || char === "\n") {
      if (char === "\r" && content[index + 1] === "\n") index += 1;
      endRow();
      continue;
    }
    cell += char;
  }

  // A clipped tail may be halfway through a quoted value, even across lines.
  if (!clipped && (cell.length > 0 || quoted || row.length > 0)) endRow();
  return { rows, total, columnCount, clipped };
}

function CsvPreview({ content, filename }: { content: string; filename: string }) {
  const { rows, total, columnCount, clipped } = useMemo(() => scanCsv(content, true), [content]);
  const [headers = [], ...visible] = rows;
  if (!headers.length || (clipped && !visible.length)) {
    return <FileNotice>{clipped ? "Open the original to read this table." : "No rows in this file."}</FileNotice>;
  }
  const columns = Array.from({ length: Math.min(columnCount, CSV_COLUMN_LIMIT) }, (_, i) => headers[i] ?? "");
  const count = total - 1;
  const rowCount = clipped ? `Showing first ${visible.length}`
    : count > visible.length ? `Showing ${visible.length} of ${count}` : count;
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <FileTable label={filename} columns={columns} rows={visible} />
      <p className="shrink-0 px-4 pb-3 text-[length:calc(13px*var(--sheet-type,1))] text-muted-foreground">
        {rowCount} {(clipped ? visible.length : count) === 1 ? "row" : "rows"} · {" "}
        {columnCount > columns.length && `First ${columns.length} of `}
        {columnCount} {columnCount === 1 ? "column" : "columns"}
      </p>
    </div>
  );
}

// Checker ground behind images so transparency and edges stay visible in
// every theme; both colors come from the active theme's tokens.
const CHECKER_STYLE = {
  backgroundColor: "var(--color-background)",
  backgroundImage: "repeating-conic-gradient(var(--color-muted) 0% 25%, transparent 0% 50%)",
  backgroundSize: "16px 16px",
} as const;

function MediaPreview({ src, filename, kind }: { src: string; filename: string; kind: "image" | "audio" | "video" }) {
  const [natural, setNatural] = useState(false);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  if (state === "error") return <FileNotice error>Couldn’t open {filename}.</FileNotice>;
  const events = { onError: () => setState("error"), onLoadedMetadata: () => setState("ready") };
  return <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto"
    style={kind === "image" ? CHECKER_STYLE : undefined}>
    {state === "loading" && <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-[var(--chat-panel)]">
      <FileLoading filename={filename} />
    </div>}
    {kind === "image" ? <button type="button" aria-pressed={natural}
      aria-label={natural ? "Fit image to pane" : "Show image at natural size"}
      onClick={() => setNatural(!natural)} className={cn("flex items-center justify-center", focusRingInset,
        natural ? "m-auto cursor-zoom-out" : "h-full w-full cursor-zoom-in")}>
      <img onError={events.onError} onLoad={() => setState("ready")} draggable={false} src={src} alt={filename}
        className={natural ? "max-w-none" : "max-h-full max-w-full object-contain"} />
    </button> : kind === "video" ? <video {...events} controls preload="metadata" src={src} aria-label={filename} className="max-h-full max-w-full" />
      : <div className="flex w-full max-w-lg flex-col items-center gap-6 p-4">
        <Headphones aria-hidden className="size-12 text-[var(--tone-cyan-icon)]" strokeWidth={1.5} />
        <audio {...events} controls preload="metadata" src={src} aria-label={filename} className="w-full" />
      </div>}
  </div>;
}

type PaneOptions = Pick<ArtifactPaneProps, "subtitle" | "eyebrow" | "meta" | "tabs" | "toolbar" | "footer" | "headerClassName" | "hideTitleBlock">;

/** The standalone preview and the tabbed inspector use the same frame and bodies. */
export function FileViewer({ filename, content, worksheets, blobUrl, mimeType, size, urlTransform,
  onClose, onDownload, hideHeader, className, pane }: FilePreviewProps & { pane?: PaneOptions }) {
  const kind = resolveFilePreviewKind(filename, mimeType);
  const renderFrame: RenderFileFrame = (body, controls) => <FileFrame {...pane} filename={filename} mimeType={mimeType}
    className={className} hideTitleBlock={hideHeader || pane?.hideTitleBlock}
    toolbar={controls && pane?.toolbar ? <>{pane.toolbar}{controls}</> : controls || pane?.toolbar}
    onClose={hideHeader ? undefined : onClose} onDownload={hideHeader && kind !== "pdf" ? undefined : onDownload}>
    {body}
  </FileFrame>;
  const hasText = typeof content === "string";
  if (kind === "pdf" && blobUrl) return <PdfPages src={blobUrl} filename={filename} size={size} renderFrame={renderFrame} />;
  if ((kind === "audio" || kind === "video" || kind === "image") && blobUrl) {
    return renderFrame(<MediaPreview key={blobUrl} kind={kind} src={blobUrl} filename={filename} />);
  }
  if (kind === "spreadsheet" && worksheets?.length) {
    return <FileWorksheets key={filename} sheets={worksheets} renderFrame={renderFrame} />;
  }
  if (hasText) {
    if (content === "" && kind !== "csv") return renderFrame(<FileNotice>This file is empty.</FileNotice>);
    if (kind === "code" || kind === "json" || kind === "yaml" || kind === "image") {
      const count = content.split("\n").length;
      return renderFrame(<CodeBlock code={content} language={getCodeLanguage(filename, kind)} label="" showCopy={false} showLineNumbers
        className="rounded-none border-0 bg-transparent [--code-font-size:var(--type-secondary,15px)] [--code-padding-y:1rem] [--code-padding-x:1rem]" />,
        <><span className="mr-1 whitespace-nowrap text-[length:calc(13px*var(--sheet-type,1))] tabular-nums text-[var(--chat-muted)]">{count} {count === 1 ? "line" : "lines"}</span><CopyButton text={content} /></>);
    }
    if (kind === "csv") return renderFrame(<CsvPreview content={content} filename={filename} />);
    if (kind === "markdown") return renderFrame(<div className="p-4"><Markdown urlTransform={urlTransform}>{content}</Markdown></div>);
    if (kind === "text" || kind === "binary") return renderFrame(<pre className="overflow-auto p-4 font-mono">{content}</pre>);
  }
  const description = kind === "spreadsheet" ? "Download to open this workbook in a spreadsheet app."
    : ["code", "json", "yaml", "csv", "text", "markdown"].includes(kind) ? NO_INLINE_CONTENT
    : blobUrl ? NO_INLINE_PREVIEW : NEEDS_DOWNLOAD_LINK;
  return renderFrame(<FileNotice>
    <FileKindTile size="xl" filename={filename} mimeType={mimeType} />
    <span className="text-[length:calc(13px*var(--sheet-type,1))] font-medium">{getFormatLabel(kind)}{size !== undefined && ` · ${formatBytes(size)}`}</span>
    {description}
    {hideHeader && kind !== "pdf" && onDownload && <button type="button" onClick={onDownload} className="underline">Download {filename}</button>}
  </FileNotice>);
}

export function FilePreview(props: FilePreviewProps) {
  return <FileViewer {...props} />;
}

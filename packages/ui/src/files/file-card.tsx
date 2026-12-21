/** File identity, facts, download actions and the shared preview frame. */

import * as React from "react";
import { Check, Download, LoaderCircle, X } from "lucide-react";
import { cn } from "../lib/utils";
import { ArtifactPane, type ArtifactPaneProps } from "../primitives/artifact-pane";
import { Button } from "../primitives/button";
import { Sprite, spriteFor } from "../primitives/sprite";
import { formatBytes } from "../utils/format";
import { getFormatLabel, resolveFilePreviewKind } from "./file-format";

/** Who added a file, as a reader of the list should see them. */
export interface FileUploader {
  name: string;
  /** Their relationship to the work, e.g. "Client" or "Attorney". */
  role?: string;
}

/** What FileCard and FileList show about one file. */
export interface FileDetails {
  filename: string;
  /** Wins over the extension when choosing the kind, as in FilePreview. */
  mimeType?: string;
  /** Size in bytes. */
  size?: number;
  /** When the file was added or last changed. */
  date?: Date | string | number;
  uploader?: FileUploader;
}

const tileSize = { xs: 24, sm: 24, md: 40, lg: 64, xl: 64, "2xl": 96 } as const;

/** A row uses the free-standing object. A featured file gets the soft plate. */
export function FileKindTile({
  filename,
  mimeType,
  size = "md",
  className,
}: {
  filename: string;
  mimeType?: string;
  size?: keyof typeof tileSize;
  className?: string;
}) {
  return <Sprite name={spriteFor({ filename, mimeType })} size={tileSize[size]}
    plate={tileSize[size] >= 64} className={className} />;
}

function toDate(value: FileDetails["date"]): Date | undefined {
  if (value === undefined) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

const DATE_FORMAT = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/**
 * A dot between facts for the eye, a comma for a screen reader, which would
 * otherwise read the facts as one run-on word or announce "middle dot".
 */
export function FactSeparator() {
  return (
    <>
      <span aria-hidden="true"> · </span>
      <span className="sr-only">, </span>
    </>
  );
}

/**
 * The kind, size and date as one muted line, each part only when known.
 * The date follows the reader's locale, which a server render may not share,
 * so the element tolerates a hydration difference.
 */
export function FileFacts({
  filename,
  mimeType,
  size,
  date,
  showKind = false,
  className,
}: Pick<FileDetails, "filename" | "mimeType" | "size" | "date"> & {
  showKind?: boolean;
  className?: string;
}) {
  const parsed = toDate(date);
  const parts: React.ReactNode[] = [];
  if (showKind) parts.push(getFormatLabel(resolveFilePreviewKind(filename, mimeType)));
  if (size !== undefined) parts.push(formatBytes(size));
  if (parsed) {
    parts.push(
      <time key="date" dateTime={parsed.toISOString()} suppressHydrationWarning>
        {DATE_FORMAT.format(parsed)}
      </time>,
    );
  }
  if (parts.length === 0) return null;
  return (
    <span className={cn("text-xs text-muted-foreground", className)}>
      {parts.map((part, index) => (
        <React.Fragment key={index}>
          {index > 0 && <FactSeparator />}
          {part}
        </React.Fragment>
      ))}
    </span>
  );
}

/** "Dana Ruiz (Client)", or the name alone. */
export function uploaderLabel(uploader: FileUploader): string {
  return uploader.role ? `${uploader.name} (${uploader.role})` : uploader.name;
}

export interface FileCardProps
  extends FileDetails,
    Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  /** One sentence under the details, such as why there is no preview. */
  description?: React.ReactNode;
  /** An observed activity summary supplied by the host. */
  activity?: React.ReactNode;
  /** Adds a Download button. */
  onDownload?: () => void;
  /** A host action such as Open takes the place of the default Download control. */
  actions?: React.ReactNode;
}

export const FileCard = React.forwardRef<HTMLDivElement, FileCardProps>(
  (
    {
      filename,
      mimeType,
      size,
      date,
      uploader,
      description,
      activity,
      onDownload,
      actions,
      className,
      ...props
    },
    ref,
  ) => (
    <div
      ref={ref}
      className={cn("min-w-0 space-y-2.5 text-foreground", className)}
      {...props}
    >
      {activity && <p className="text-sm text-muted-foreground">{activity}</p>}
      <p className="flex items-center gap-2 text-base font-semibold">
        <Check aria-hidden className="size-4 text-[var(--surface-success-text)]" />Your file is ready
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--chat-field)] p-4 shadow-[var(--edge-highlight),var(--shadow-card)]">
        <div aria-hidden="true" className="grid h-[76px] w-[60px] shrink-0 -rotate-3 content-center justify-items-start gap-1 rounded-[7px] border border-[var(--ticket-edge)] bg-[var(--ticket-paper)] px-2 shadow-[var(--shadow-raised)]">
          <FileKindTile filename={filename} mimeType={mimeType} size="md" />
          <span className="h-1 w-full rounded-full bg-[var(--ticket-edge)]" />
          <span className="h-1 w-2/3 rounded-full bg-[var(--ticket-edge)]" />
        </div>
        <div className="min-w-[10ch] flex-1 [overflow-wrap:anywhere]">
          <p className="font-semibold leading-snug">{filename}</p>
          <FileFacts filename={filename} mimeType={mimeType} size={size} date={date} showKind className="text-[length:calc(13px*var(--sheet-type,1))]" />
          {uploader && <p className="text-[length:calc(13px*var(--sheet-type,1))] text-muted-foreground">Uploaded by {uploaderLabel(uploader)}</p>}
        </div>
        {actions ?? (onDownload && <Button type="button" variant="outline" size="sm" onClick={onDownload}><Download /> Download</Button>)}
      </div>
      {description && <div className="text-sm text-muted-foreground">{description}</div>}
    </div>
  ),
);
FileCard.displayName = "FileCard";

/** File identity, viewer controls and file actions share a single row. */
type FileFrameProps = Pick<FileDetails, "filename" | "mimeType"> & Omit<ArtifactPaneProps, "title"> & {
  onDownload?: () => void;
  onClose?: () => void;
};

export function fileFrameProps({ filename, mimeType, onDownload, onClose, ...pane }: FileFrameProps): ArtifactPaneProps {
  const title = <>
    <FileKindTile size="md" filename={filename} mimeType={mimeType} />
    <span title={filename} className="max-w-[min(36ch,30cqi)] truncate">{filename}</span>
  </>;
  return {
    ...pane,
    title,
    className: cn("@container", pane.className),
    contentClassName: "flex flex-col text-[length:var(--type-secondary,15px)] leading-[1.55]",
    headerActions: (onClose || onDownload) && <>
      {onDownload && <Button variant="ghost" size="icon" aria-label={`Download ${filename}`} title="Download" onClick={onDownload}><Download /></Button>}
      {onClose && <Button variant="ghost" size="icon" aria-label={`Close ${filename}`} title="Close" onClick={onClose}><X /></Button>}
    </>,
  };
}

export function FileFrame(props: FileFrameProps) {
  return <ArtifactPane {...fileFrameProps(props)} />;
}

export type RenderFileFrame = (body: React.ReactNode, controls?: React.ReactNode) => React.ReactNode;

export function FileNotice({ children, error = false }: { children: React.ReactNode; error?: boolean }) {
  return <div role={error ? "alert" : "status"} className="m-auto flex max-w-prose flex-col items-center gap-3 p-4 text-center text-[length:var(--type-secondary,15px)] text-[var(--chat-muted)]">{children}</div>;
}

export function FileLoading({ filename, percent }: { filename: string; percent?: number }) {
  return <FileNotice>
    <LoaderCircle aria-hidden className="size-5 motion-safe:animate-spin" />
    <span>Loading {filename}{percent === undefined ? "…" : ` · ${percent}%`}</span>
  </FileNotice>;
}

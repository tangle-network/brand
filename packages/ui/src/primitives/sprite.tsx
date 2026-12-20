import { detectFileFormat, fileExtension, type FileFormat } from "../files/file-format";
import { cn } from "../lib/utils";
import { stableIndex } from "./tone";

const objects = ["printer", "keyboard", "terminal", "patchbay", "lamp", "clock",
  "portal", "cabin", "cabinet", "stack", "toast", "tv"] as const;
export type SpriteName = (typeof objects)[number];

const work = {
  document: "printer", spreadsheet: "keyboard", code: "terminal", image: "lamp",
  audio: "patchbay", pdf: "printer", run: "stack", play: "portal", log: "clock",
  snapshot: "cabinet", terminal: "terminal", unknown: "cabin",
} as const satisfies Record<string, SpriteName>;
export type WorkKind = keyof typeof work;

const fileKinds: Record<FileFormat, WorkKind> = {
  pdf: "pdf", image: "image", video: "play", audio: "audio", csv: "spreadsheet",
  spreadsheet: "spreadsheet", code: "code", json: "code", yaml: "code",
  markdown: "document", text: "document", unknown: "unknown",
};

/** Pass a known job, a file with its authoritative MIME, or an opaque task ID. */
export function spriteFor(source: WorkKind | { filename: string; mimeType?: string } | { taskId: string }): SpriteName {
  if (typeof source === "string") return work[source];
  if ("taskId" in source) return source.taskId ? objects[stableIndex(source.taskId, objects.length)] : work.unknown;
  const format = detectFileFormat(source.filename, source.mimeType);
  const ext = fileExtension(source.filename);
  if (format === "text" && ext === "log") return work.log;
  if (format === "unknown" && ["doc", "docx", "odt", "rtf"].includes(ext)) return work.document;
  return work[fileKinds[format]];
}

export interface SpriteProps {
  name: SpriteName;
  size?: 24 | 40 | 64 | 96;
  /** A softly raised mount for a featured file or handoff. */
  plate?: boolean;
  /** Breathe the painted light while waiting. Reduced motion keeps the original still. */
  idle?: boolean;
  /** Omit beside the work's visible name. */
  label?: string;
  className?: string;
}

export function Sprite({ name, size = 40, plate, idle, label, className }: SpriteProps) {
  return (
    <span role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={cn("relative isolate inline-grid shrink-0 place-items-center align-middle", className)}
      style={{ width: size, height: size }}>
      {plate && <span aria-hidden="true" className="absolute inset-0 rounded-[20%] border border-[var(--border-subtle)] bg-[var(--chat-field)] shadow-[inset_0_1px_0_var(--border-subtle),0_3px_6px_-3px_hsl(var(--shadow-color)/.35)]" />}
      <span data-work-sprite={name} data-idle={idle || undefined}
        className={cn("relative block size-full", plate && "-rotate-3")} />
    </span>
  );
}

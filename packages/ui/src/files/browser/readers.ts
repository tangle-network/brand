import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import { detectFileFormat, fileExtension } from "../file-format";
import type { FileSource, OpenBytes } from "./source";

/** What a reader is given. It draws one file and puts its own buttons in the bar with `FileControls`. */
export interface ReaderProps {
  file: OpenBytes;
  path: string;
  source: FileSource;
  /** Goes there. A new object each time. */
  target?: { line: number; words?: string; /** The search told no line, so the words can be anywhere in the file. */ anywhere?: boolean };
  /** Where this person was in the file, and a way to remember it. */
  place: number;
  onPlace: (top: number) => void;
  /** Lines the person picked, counted from 1. */
  onLines?: (lines: { from: number; to: number } | null) => void;
  /** Opens another file, for a link inside this one. */
  onOpen: (path: string) => void;
  edit?: FileEdit;
  /** Keeps the newest lines in sight while an agent writes them. */
  tail?: boolean;
}

/** Changing a file where its source can be written to. */
export interface FileEdit {
  /** Words not saved yet. */
  draft?: string;
  /** Someone else wrote the file after this draft was begun. */
  stale: boolean;
  /** Keeps a draft, or drops it when there are no words. */
  change: (text?: string) => void;
  /** Writes the draft, over a newer version when asked to. */
  save: (over?: boolean) => Promise<void>;
}

/** Two versions of a file that is not text, side by side or one over the other. A side is missing when the file was added or deleted. */
export interface CompareProps { path: string; before?: OpenBytes; after?: OpenBytes }

export interface FileReader {
  id: string;
  /** The word on the switch when a file can be read more than one way. */
  label: string;
  reads: (file: { path: string; size: number; binary: boolean }) => boolean;
  Reader: ComponentType<ReaderProps> | LazyExoticComponent<ComponentType<ReaderProps>>;
  /** It fetches the file itself, by its path, so nothing is read here first. Then only readers of this kind are offered, and the host has its own way to take the file. */
  alone?: boolean;
  /** Begins fetching what draws it, so it comes together with the file and not after it. */
  fetch?: () => Promise<unknown>;
  /** Draws two versions of this kind against each other in a review. Without it the review gives both sizes. */
  Compare?: ComponentType<CompareProps> | LazyExoticComponent<ComponentType<CompareProps>>;
}

/** A reader's code, and a way to begin fetching it before the file it draws is here. */
const reader = (load: () => Promise<{ default: ComponentType<ReaderProps> }>) => ({ Reader: lazy(load), fetch: load });

/** Above this a file is read in ranges and shown without colours. */
export const LONG = 1 << 20;
const format = (path: string) => detectFileFormat(path);
/** SVG is drawn by its reader and is also text. */
const drawn = (path: string) => format(path) === "image";

export const codeReader: FileReader = {
  id: "code", label: "Source", reads: file => !file.binary && file.size <= LONG && format(file.path) !== "pdf",
  ...reader(() => import("./code-reader")),
};
export const longReader: FileReader = {
  id: "long", label: "Source", reads: file => !file.binary && file.size > LONG && format(file.path) !== "pdf",
  ...reader(() => import("./long-reader")),
};

/** Above this JSON is read as text, a part at a time. */
const TREE = 16 << 20;
/** JSON someone writes by hand. It is read as they wrote it, with the tree one press away. */
const settings = (path: string) => /(?:^|\/)(?:package|composer|tsconfig[^/]*|jsconfig|manifest|deno|turbo|vercel|\.[^/]+|[^/]*\.config)\.json$/i.test(path);
const jsonReader: Omit<FileReader, "reads"> = { id: "json", label: "Tree", ...reader(() => import("./json-reader")) };
const json = (file: { path: string; size: number; binary: boolean }) => !file.binary && file.size <= TREE && ["json", "geojson"].includes(fileExtension(file.path));

/** The kinds this library reads. A host puts its own first: a sealed page, a spreadsheet, a model. */
export const fileReaders: readonly FileReader[] = [
  { id: "markdown", label: "Read", reads: file => !file.binary && file.size <= LONG && format(file.path) === "markdown", ...reader(() => import("./markdown-reader")) },
  { id: "image", label: "Picture", reads: file => drawn(file.path), ...reader(() => import("./media-reader").then(m => ({ default: m.ImageReader }))) },
  { id: "media", label: "Play", reads: file => ["video", "audio"].includes(format(file.path)), ...reader(() => import("./media-reader").then(m => ({ default: m.PlayReader }))) },
  { id: "table", label: "Table", reads: file => !file.binary && ["csv", "tsv", "jsonl", "ndjson"].includes(fileExtension(file.path)), ...reader(() => import("./table-reader")) },
  { id: "pdf", label: "Read", reads: file => format(file.path) === "pdf", ...reader(() => import("./pdf-reader")) },
  { ...jsonReader, reads: file => json(file) && !settings(file.path) },
  codeReader,
  longReader,
  { ...jsonReader, reads: json },
];

/** Every way to read a file, the best first. None means it can only be downloaded. */
export const readersFor = (file: { path: string; size: number; binary: boolean }, readers: readonly FileReader[]) => {
  const labels = new Set<string>();
  return readers.filter(reader => reader.reads(file) && !labels.has(reader.label) && labels.add(reader.label));
};

/** Begins fetching what will draw a file of this name. How long it is and whether it is text are not known yet, so this may be one fetch too many. */
export function fetchReader(path: string, readers: readonly FileReader[] = []) {
  readersFor({ path, size: 0, binary: false }, [...readers, ...fileReaders])[0]?.fetch?.().catch(() => { /* It is asked for again when it is drawn. */ });
}

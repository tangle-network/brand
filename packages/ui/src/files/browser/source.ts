/**
 * Where files come from. A source is a set of functions: list, read a range, and optionally watch, compare and write.
 * A saved play, a live computer, a public post and a folder on someone's disk are each one of these.
 */

export interface FileEntry {
  /** Path from the top of the source, `src/index.ts`. A trailing slash is an empty folder. */
  path: string;
  size?: number;
  /** Anything that changes when the content does: a checksum, a commit, a time. Without it nothing can be marked as changed. */
  version?: string;
  /** Who wrote it. The finder finds a file by this name too. */
  by?: string;
  /** Can be read and not written, whatever its source allows, as a file inside another file. */
  fixed?: boolean;
}

export interface FileChange {
  path: string;
  kind: "added" | "modified" | "deleted";
  /** Lines added and removed, when the source knows them before the files are read. */
  added?: number;
  removed?: number;
}

export interface FileRange {
  bytes: Uint8Array;
  /** Bytes in the whole file. */
  size: number;
}

export interface ReadOptions {
  from: number;
  to: number;
  /** An earlier `FileEntry.version`, or the id of one of `FileSource.versions`. Omitted, the file as it is now. */
  version?: string;
  signal?: AbortSignal;
}

/** Where the finder found some words, and the line they stand in. */
export interface FileHit { path: string; line?: number; text?: string }

export type FileEvent =
  /** Files that are new or different, and paths that are gone. With none, only the comparison is read again, as after a commit. */
  | { type: "changed"; entries: readonly FileEntry[]; removed?: readonly string[] }
  /** The file an agent is writing now, and the line it is on. No path: it stopped. */
  | { type: "writing"; path?: string; line?: number }
  /** The connection to the source. Files already read stay on the screen. */
  | { type: "connection"; online: boolean };

export interface FileSource {
  /** Names this source in the browser's memory of open files, place, width and folders. */
  id: string;
  list(options: { signal: AbortSignal }): Promise<readonly FileEntry[]>;
  /** Up to `to - from` bytes. A source that can only send a whole file may return more, starting at byte 0. */
  read(path: string, options: ReadOptions): Promise<FileRange>;
  watch?(tell: (event: FileEvent) => void): () => void;
  /** Its own way to look for words inside the files. Without one each short text file is read for them, and with `false` files are only found by name, where reading them all would ask too much. It may end with a sentence for the person, such as how many files it could not read. */
  search?: false | ((words: string, options: { signal: AbortSignal; tell: (hits: readonly FileHit[]) => void }) => Promise<string | void>);
  /** Looks inside a file that may hold others. When it does, they take its place in the list, under its path. `withFolders` adds this to any source. */
  enter?(path: string, file?: OpenBytes): Promise<boolean>;
  /** Where the whole file downloads from. Films and sound play from here instead of being read first. */
  href?(path: string): string | undefined;
  /** Earlier points the files can be compared with, newest first. */
  versions?: ReadonlyArray<{ id: string; label: string }>;
  /** False when `versions` are the only earlier content that can be read, as on a live disk. "Since you last looked" is then not offered. */
  recalls?: false;
  changes?(since: string, options: { signal: AbortSignal }): Promise<readonly FileChange[]>;
  /** Saves a whole text file. `version` is what the person was editing, so a source can refuse to write over newer work. */
  write?(path: string, text: string, options: { version?: string }): Promise<{ version?: string } | void>;
}

export type FileTrouble = "gone" | "offline" | "denied" | "busy" | "conflict" | "unreadable";

/** A failure the browser can explain. A source throws one so the person reads what happened and what to do. */
export class FileError extends Error {
  readonly trouble: FileTrouble;
  constructor(trouble: FileTrouble, message?: string) {
    super(message ?? trouble);
    this.name = "FileError";
    this.trouble = trouble;
  }
}

export const troubleOf = (error: unknown): FileTrouble =>
  error instanceof FileError ? error.trouble : typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "unreadable";

const encoder = new TextEncoder();

/** Files already in memory: text, bytes or blobs by path. */
export function memorySource(id: string, files: Readonly<Record<string, string | Uint8Array | Blob>>, extra?: Partial<Omit<FileSource, "id">>): FileSource {
  const sizeOf = (file: string | Uint8Array | Blob) => typeof file === "string" ? encoder.encode(file).length : file instanceof Blob ? file.size : file.length;
  return {
    id,
    list: async () => Object.entries(files).map(([path, file]) => ({ path, size: sizeOf(file) })),
    async read(path, { from, to }) {
      const file = files[path];
      if (file === undefined) throw new FileError("gone");
      if (file instanceof Blob) return { bytes: new Uint8Array(await file.slice(from, to).arrayBuffer()), size: file.size };
      const bytes = typeof file === "string" ? encoder.encode(file) : file;
      return { bytes: bytes.subarray(from, to), size: bytes.length };
    },
    ...extra,
  };
}

const HTTP: Record<number, FileTrouble> = { 401: "denied", 403: "denied", 404: "gone", 409: "conflict", 410: "gone", 429: "busy", 503: "busy" };

/** One range of a file over HTTP. A server that ignores ranges sends the whole file, which is cut here. `size` is what the list says, for a server on another origin that hides it. */
export async function readHttp(url: string, { from, to, size: listed, signal }: Pick<ReadOptions, "from" | "to" | "signal"> & { size?: number }, init?: RequestInit): Promise<FileRange> {
  if (to <= from) return { bytes: new Uint8Array(), size: from };
  const headers = new Headers(init?.headers);
  headers.set("range", `bytes=${from}-${to - 1}`);
  const response = await fetch(url, { ...init, headers, signal }).catch((error: unknown) => {
    if (signal?.aborted) throw error;
    throw new FileError("offline");
  });
  if (response.status === 416) return { bytes: new Uint8Array(), size: Number(/\/(\d+)$/.exec(response.headers.get("content-range") ?? "")?.[1] ?? listed ?? 0) };
  if (!response.ok) throw new FileError(HTTP[response.status] ?? "unreadable", `HTTP ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (response.status === 206) {
    const size = /\/(\d+)$/.exec(response.headers.get("content-range") ?? "")?.[1];
    if (size || bytes.length < to - from) return { bytes, size: size ? Number(size) : from + bytes.length };
    if (listed !== undefined) return { bytes, size: Math.max(listed, from + bytes.length) };
    // Another origin can hide the size of the file. The whole file says it.
    const whole = await fetch(url, { ...init, signal });
    if (!whole.ok) throw new FileError(HTTP[whole.status] ?? "unreadable", `HTTP ${whole.status}`);
    const all = new Uint8Array(await whole.arrayBuffer());
    return { bytes: from === 0 ? all : all.subarray(from, to), size: all.length };
  }
  return { bytes: bytes.subarray(from, to), size: bytes.length };
}

const BLOCK = 1 << 20;
const HELD = 24;

/** One open file. Blocks are read once and the ones looked at last are kept, so a file of any size costs a few megabytes. */
export class OpenBytes {
  size = 0;
  private blocks = new Map<number, Promise<Uint8Array>>();
  private stop = new AbortController();

  private constructor(private source: FileSource, readonly path: string, private version?: string) {}

  static async open(source: FileSource, path: string, version?: string): Promise<OpenBytes> {
    const file = new OpenBytes(source, path, version);
    // The first screen of a long file comes before the rest of its first block.
    const first = await source.read(path, { from: 0, to: BLOCK / 4, version, signal: file.stop.signal });
    file.size = first.size;
    if (first.bytes.length >= first.size) file.whole = first.bytes;
    return file;
  }

  /** A source that sent the whole file, or a file shorter than the first read. */
  private whole?: Uint8Array;

  /** Nothing yet, for a reader that fetches the file itself. */
  static unread(source: FileSource, path: string, size = 0): OpenBytes {
    const file = new OpenBytes(source, path);
    file.size = size;
    return file;
  }

  close() { this.stop.abort(); this.blocks.clear(); }

  private block(index: number): Promise<Uint8Array> {
    const held = this.blocks.get(index);
    this.blocks.delete(index);
    const from = index * BLOCK;
    const reading = held ?? this.source
      .read(this.path, { from, to: Math.min(this.size, from + BLOCK), version: this.version, signal: this.stop.signal })
      .then(({ bytes }) => bytes);
    if (!held) reading.catch(() => this.blocks.delete(index));
    this.blocks.set(index, reading);
    if (this.blocks.size > HELD) this.blocks.delete(this.blocks.keys().next().value!);
    return reading;
  }

  async read(from: number, to: number): Promise<Uint8Array> {
    to = Math.min(to, this.size);
    if (to <= from) return new Uint8Array();
    if (this.whole) return this.whole.subarray(from, to);
    const first = Math.floor(from / BLOCK), last = Math.floor((to - 1) / BLOCK);
    if (first === last) return (await this.block(first)).subarray(from - first * BLOCK, to - first * BLOCK);
    const out = new Uint8Array(to - from);
    for (let index = first; index <= last; index++) {
      const at = index * BLOCK, bytes = await this.block(index), start = Math.max(from, at);
      out.set(bytes.subarray(start - at, Math.min(to, at + BLOCK) - at), start - from);
    }
    return out;
  }

  async text(): Promise<string> { return new TextDecoder().decode(await this.read(0, this.size)); }

  async blob(type?: string): Promise<Blob> {
    const parts: BlobPart[] = [];
    for (let at = 0; at < this.size; at += BLOCK) parts.push((await this.read(at, at + BLOCK)).slice());
    return new Blob(parts, type ? { type } : undefined);
  }

  /** Whether the start of the file is something other than text. */
  async binary(): Promise<boolean> {
    const head = await this.read(0, 8192);
    let odd = 0;
    for (const byte of head) {
      if (byte === 0) return true;
      if (byte < 9 || (byte > 13 && byte < 32 && byte !== 27)) odd++;
    }
    return odd > head.length / 10;
  }
}

/** Saves a file to the person's computer: from its own address when it has one, or from the bytes. */
export async function saveFile(source: FileSource, path: string, open?: OpenBytes) {
  const direct = source.href?.(path), url = direct ?? URL.createObjectURL(await (open ?? await OpenBytes.open(source, path)).blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = path.slice(path.lastIndexOf("/") + 1);
  link.click();
  if (!direct) setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

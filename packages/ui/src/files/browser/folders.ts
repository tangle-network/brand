import { FileError, OpenBytes, type FileEntry, type FileEvent, type FileSource } from "./source";

/** A kind of file that holds other files. The browser shows it as a folder in the same tree. */
export interface FolderFile {
  id: string;
  /** Whether to look inside, from the name and the size alone. */
  opens: (file: { path: string; size: number }) => boolean;
  /** Every file inside by path, or nothing when it is an ordinary file after all. */
  unpack: (file: OpenBytes) => Promise<ReadonlyMap<string, Held> | undefined>;
}
/** Bytes read out of the file that holds them when someone opens them. `sum` changes when they do. */
export interface Packed { size: number; sum: string; read: (file: OpenBytes) => Promise<Uint8Array> }
/** What a file inside holds: its text, its bytes, bytes still written as base64, or bytes still packed. */
export type Held = string | Uint8Array | { base64: string } | Packed;

const HEAD = 1 << 18, MOST = 32 << 20;
type Fields = Record<string, unknown>;
const fields = (value: unknown): value is Fields => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const words = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : undefined;
/** A path inside a file is a stranger's. It cannot climb out of its folder. */
export const pathInside = (path: string) => path.split(/[/\\]/).filter(part => part && part !== "." && part !== "..").join("/").replace(/[\u0000-\u001f]/g, "") || "file";

/** Files by path. Two that come to the same path both stay, and so do a file and a folder of one name. */
export class Shelf<T> {
  readonly files = new Map<string, T>();
  private folders = new Set<string>();
  add(path: string, content: T) {
    const parts = pathInside(path).split("/"), name = parts.pop()!, dot = name.lastIndexOf(".") > 0 ? name.lastIndexOf(".") : name.length;
    let folder = "";
    for (const part of parts) {
      let at = folder + part;
      for (let n = 2; this.files.has(at); n++) at = `${folder}${part} (${n})`;
      this.folders.add(at);
      folder = `${at}/`;
    }
    let at = folder + name;
    for (let n = 2; this.files.has(at) || this.folders.has(at); n++) at = `${folder}${name.slice(0, dot)} (${n})${name.slice(dot)}`;
    this.files.set(at, content);
    return at;
  }
}

/** A field whose every key is a file's path and every value is base64: files that are not text. */
const sealed = (value: unknown): value is Record<string, string> => fields(value) && Object.keys(value).length > 0 && Object.entries(value)
  .every(([path, held]) => /[^/.]\.[A-Za-z0-9]{1,8}$/.test(path) && typeof held === "string" && held.length >= 16 && held.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(held));

/** Only the part asked for is decoded, so a long file costs what is looked at. */
function part(held: Exclude<Held, Packed>, from: number, to: number): { bytes: Uint8Array; size: number } {
  if (typeof held === "string") { const bytes = new TextEncoder().encode(held); return { bytes: from ? bytes.subarray(from, to) : bytes, size: bytes.length }; }
  if (held instanceof Uint8Array) return { bytes: held.subarray(from, to), size: held.length };
  const { base64 } = held, size = base64.length / 4 * 3 - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0), first = Math.floor(from / 3);
  const text = atob(base64.slice(first * 4, Math.ceil(Math.min(to, size) / 3) * 4)), bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
  return { bytes: bytes.subarray(from - first * 3, to - first * 3), size };
}

/** Work kept whole in one JSON file: `files` holds each path with its text, beside a readme and the sessions that made it. Its shape says so, never its name. */
export const jsonPack: FolderFile = {
  id: "json-pack",
  opens: ({ path, size }) => /\.json$/i.test(path) && size <= MOST,
  async unpack(file) {
    if (!/"(?:files|how_to_unpack)"\s*:/.test(new TextDecoder().decode(await file.read(0, Math.min(HEAD, file.size))))) return;
    let value: unknown;
    try { value = JSON.parse(await file.text()); } catch { return; }
    if (!fields(value) || !fields(value.files)) return;
    const { files, sessions, readme, what, credits, left_out, how_to_unpack, ...rest } = value, held = Object.entries(files);
    const recorded = Array.isArray(sessions) && sessions.every(session => fields(session) && Array.isArray(session.steps));
    if (!held.length || !held.every(([, text]) => typeof text === "string") || !recorded && !words(how_to_unpack)) return;
    const shelf = new Shelf<Held>();
    for (const [path, text] of held) shelf.add(path, text as string);
    // What the maker says about it is its first page. A pack that has a readme of its own keeps the rest beside it.
    const told = words(readme) ?? words(what), about: Fields = { what, how_to_unpack, credits, left_out, ...rest };
    if (told && ![...shelf.files.keys()].some(path => /^readme\./i.test(path))) {
      if (!words(readme)) delete about.what;
      if (words(credits)) delete about.credits;
      if (words(left_out)) delete about.left_out;
      shelf.add("README.md", [told, words(credits) && `**Credits.** ${words(credits)}`, words(left_out) && `**Left out.** ${words(left_out)}`].filter(Boolean).join("\n\n"));
    } else about.readme = readme;
    if (!recorded) about.sessions = sessions;
    if (recorded) for (const session of sessions as Fields[]) shelf.add(`conversations/${pathInside(words(session.agent) ?? "Agent").replaceAll("/", " ").slice(0, 80)}.json`, JSON.stringify(session, null, 2));
    for (const [name, value] of Object.entries(about)) {
      if (value === undefined) continue;
      if (sealed(value)) for (const [path, base64] of Object.entries(value)) shelf.add(path, { base64 });
      else shelf.add(`about/${pathInside(name).replaceAll("/", " ")}.${typeof value === "string" ? "txt" : "json"}`, typeof value === "string" ? value : JSON.stringify(value, null, 2));
    }
    return shelf.files;
  },
};
/** A zip opens on its list, whatever its length, and each file is unpacked when someone opens it. */
export const zipFolder: FolderFile = { id: "zip", opens: ({ path }) => /\.zip$/i.test(path), unpack: async file => (await import("./open-zip")).openZip(file) };
/** The files that open as folders here. A host puts its own first. */
export const folderFiles: readonly FolderFile[] = [jsonPack, zipFolder];

/** Whether two files say the same, so that only the ones that are different read as changed. */
function same(a: Held | undefined, b: Held) {
  if (a === undefined) return false;
  if (a instanceof Uint8Array && b instanceof Uint8Array) return a.length === b.length && a.every((byte, i) => byte === b[i]);
  if (typeof a === "string" || typeof b === "string") return a === b;
  return "sum" in a && "sum" in b ? a.sum === b.sum : "base64" in a && "base64" in b && a.base64 === b.base64;
}

interface Folder { source: FileSource; entries: FileEntry[]; files: ReadonlyMap<string, Held>; read: number }
/** `last` is what the same file held before. */
async function look(outer: FileSource, file: OpenBytes, kinds: readonly FolderFile[], under: string, last?: Folder): Promise<Folder | undefined> {
  for (const kind of kinds) {
    if (!kind.opens({ path: file.path, size: file.size })) continue;
    const files = await kind.unpack(file);
    if (!files) continue;
    const read = (last?.read ?? 0) + 1, before = new Map(last?.entries.map(entry => [entry.path, entry.version]));
    // The few unpacked last are kept, since a file is read a part at a time.
    const out = new Map<string, Promise<Uint8Array>>();
    const unpacked = (path: string, held: Packed) => {
      const bytes = out.get(path) ?? OpenBytes.open(outer, file.path).then(zip => held.read(zip).finally(() => zip.close()));
      bytes.catch(() => out.delete(path));
      out.delete(path);
      out.set(path, bytes);
      if (out.size > 4) out.delete(out.keys().next().value!);
      return bytes;
    };
    return {
      files, read,
      source: { id: file.path, list: async () => [], read: async (path, { from, to }) => { const held = files.get(path); if (held === undefined) throw new FileError("gone"); return part(typeof held === "object" && "sum" in held ? await unpacked(path, held) : held, from, to); } },
      entries: [...files].map(([path, held]) => ({ path: under + path, size: typeof held === "object" && "sum" in held ? held.size : part(held, 0, 0).size, version: same(last?.files.get(path), held) ? before.get(under + path) : `${read}`, fixed: true })),
    };
  }
}

/** The files inside one file, as a source of their own: a post whose one attachment is the whole work. */
export function filesInside(source: FileSource, path: string, kinds: readonly FolderFile[] = folderFiles): FileSource {
  let folder: Promise<Folder> | undefined;
  const open = () => folder ??= OpenBytes.open(source, path).then(async file => {
    const found = await look(source, file, kinds, "").finally(() => file.close());
    if (!found) throw new FileError("unreadable", `${path} holds no files.`);
    return found;
  }).catch((error: unknown) => { folder = undefined; throw error; });
  return { id: `${source.id}/${path}`, list: async () => (await open()).entries, read: async (name, options) => (await open()).source.read(name, options) };
}

/** A source whose files that hold files can be entered, and then stand in its list as folders. */
export function withFolders(outer: FileSource, kinds: readonly FolderFile[] = folderFiles): FileSource {
  if (!kinds.length || outer.enter) return outer;
  const folders = new Map<string, Folder>(), hearing = new Set<(event: FileEvent) => void>();
  const holding = (path: string) => { for (const [at, folder] of folders) if (path.startsWith(`${at}/`)) return { folder, name: path.slice(at.length + 1) }; };
  const tell = (event: FileEvent) => { for (const hear of hearing) hear(event); };
  const enter = async (path: string, open?: OpenBytes) => {
    if (holding(path)) return false;
    const file = open ?? await OpenBytes.open(outer, path);
    try {
      const last = folders.get(path), next = await look(outer, file, kinds, `${path}/`, last);
      if (!next) {
        // It was a folder until it was written again as something else.
        if (last) { folders.delete(path); tell({ type: "changed", entries: [{ path, size: file.size }], removed: last.entries.map(entry => entry.path) }); }
        return false;
      }
      folders.set(path, next);
      const now = new Set(next.entries.map(entry => entry.path));
      tell({ type: "changed", entries: next.entries, removed: [path, ...last?.entries.flatMap(entry => now.has(entry.path) ? [] : [entry.path]) ?? []] });
      return true;
    } finally { if (!open) file.close(); }
  };
  // Named one by one, since a source may be a class whose methods a copy would leave behind.
  return {
    id: outer.id, versions: outer.versions, recalls: outer.recalls, search: outer.search && ((...ask) => (outer.search as Exclude<FileSource["search"], false | undefined>)(...ask)), enter,
    ...(outer.changes && { changes: (...ask: Parameters<NonNullable<FileSource["changes"]>>) => outer.changes!(...ask) }),
    ...(outer.write && { write: (...ask: Parameters<NonNullable<FileSource["write"]>>) => outer.write!(...ask) }),
    list: async options => (await outer.list(options)).flatMap(entry => folders.get(entry.path)?.entries ?? [entry]),
    read: (path, options) => { const found = holding(path); return found ? found.folder.source.read(found.name, options) : outer.read(path, options); },
    watch: hear => {
      hearing.add(hear);
      const stop = outer.watch?.(event => {
        if (event.type !== "changed" || !folders.size) { hear(event); return; }
        const again = event.entries.filter(entry => folders.has(entry.path)), gone = (event.removed ?? []).filter(path => folders.has(path));
        for (const { path } of again) void enter(path).catch(() => undefined);
        const removed = [...event.removed ?? [], ...gone.flatMap(path => folders.get(path)!.entries.map(entry => entry.path))];
        for (const path of gone) folders.delete(path);
        hear({ ...event, entries: event.entries.filter(entry => !again.includes(entry)), removed });
      });
      return () => { hearing.delete(hear); stop?.(); };
    },
    ...(outer.href && { href: (path: string) => holding(path) ? undefined : outer.href!(path) }),
  };
}

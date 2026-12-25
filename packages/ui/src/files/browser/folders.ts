import { FileError, OpenBytes, memorySource, type FileEntry, type FileEvent, type FileSource } from "./source";

/** A kind of file that holds other files. The browser shows it as a folder in the same tree. */
export interface FolderFile {
  id: string;
  /** Whether to look inside, from the name and the size alone. */
  opens: (file: { path: string; size: number }) => boolean;
  /** Every file inside by path, or nothing when it is an ordinary file after all. */
  unpack: (file: OpenBytes) => Promise<Readonly<Record<string, string | Uint8Array>> | undefined>;
}

const HEAD = 1 << 18, MOST = 32 << 20;
type Fields = Record<string, unknown>;
const fields = (value: unknown): value is Fields => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const words = (value: unknown) => typeof value === "string" && value.trim() ? value.trim() : undefined;
/** A path inside a file is a stranger's. It cannot climb out of its folder. */
const inside = (path: string) => path.split(/[/\\]/).filter(part => part && part !== "." && part !== "..").join("/");
const BINARY = /\.(?:png|jpe?g|gif|webp|avif|woff2?|ttf|otf|mp[34]|wav|ogg|webm|pdf|glb|zip)$/i;

/** A map of file names to base64, as a JSON file carries its pictures and typefaces. */
function carried(value: unknown): [string, Uint8Array][] | undefined {
  if (!fields(value)) return;
  const all = Object.entries(value);
  if (!all.length || !all.every(([name, text]) => BINARY.test(name) && typeof text === "string")) return;
  try { return all.map(([name, text]) => [name, Uint8Array.from(atob(text as string), letter => letter.charCodeAt(0))]); } catch { return; }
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
    if (!held.length || !held.every(([path, text]) => inside(path) && typeof text === "string") || !recorded && !words(how_to_unpack)) return;
    const out: Record<string, string | Uint8Array> = Object.create(null);
    const add = (path: string, content: string | Uint8Array) => { if (path && !(path in out)) out[path] = content; };
    for (const [path, text] of held) add(inside(path), text as string);
    const told = words(readme) ?? words(what);
    if (told && !Object.keys(out).some(path => /^readme\./i.test(path)))
      add("README.md", [told, words(credits) && `**Credits.** ${words(credits)}`, words(left_out) && `**Left out.** ${words(left_out)}`].filter(Boolean).join("\n\n"));
    if (recorded) (sessions as Fields[]).forEach((session, at) => {
      const name = `conversations/${inside(words(session.agent) ?? "Agent").replaceAll("/", " ").slice(0, 80)}`;
      add(`${name}.json` in out ? `${name} ${at + 1}.json` : `${name}.json`, JSON.stringify(session, null, 2));
    });
    for (const [name, value] of Object.entries(recorded ? rest : { ...rest, ...(sessions !== undefined && { sessions }) })) {
      const binaries = carried(value);
      if (binaries) for (const [path, bytes] of binaries) add(inside(path), bytes);
      else if (typeof value === "string") add(inside(`${name}.txt`), value);
      else add(inside(`${name}.json`), JSON.stringify(value, null, 2));
    }
    return out;
  },
};
/** The files that open as folders here. A host puts its own first. */
export const folderFiles: readonly FolderFile[] = [jsonPack];

/** A short mark of what a file says, so that only the files that are different read as changed. */
function mark(content: string | Uint8Array) {
  let sum = 0x811c9dc5;
  for (let i = 0; i < content.length; i++) sum = Math.imul(sum ^ (typeof content === "string" ? content.charCodeAt(i) : content[i]!), 0x01000193);
  return `${content.length}:${sum >>> 0}`;
}

interface Folder { source: FileSource; entries: FileEntry[] }
async function look(file: OpenBytes, kinds: readonly FolderFile[], under: string): Promise<Folder | undefined> {
  for (const kind of kinds) {
    if (!kind.opens({ path: file.path, size: file.size })) continue;
    const files = await kind.unpack(file);
    if (!files) continue;
    const source = memorySource(file.path, files), listed = await source.list({ signal: new AbortController().signal });
    return { source, entries: listed.map(({ path, size }) => ({ path: under + path, size, version: mark(files[path]!), fixed: true })) };
  }
}

/** The files inside one file, as a source of their own: a post whose one attachment is the whole work. */
export function filesInside(source: FileSource, path: string, kinds: readonly FolderFile[] = folderFiles): FileSource {
  let folder: Promise<Folder> | undefined;
  const open = () => folder ??= OpenBytes.open(source, path).then(async file => {
    const found = await look(file, kinds, "").finally(() => file.close());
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
      const last = folders.get(path), next = await look(file, kinds, `${path}/`);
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
    id: outer.id, versions: outer.versions, recalls: outer.recalls, enter,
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

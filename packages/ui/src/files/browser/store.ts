import { useEffect, useMemo, useSyncExternalStore } from "react";
import { FileError, troubleOf, type OpenBytes, type FileChange, type FileEntry, type FileSource, type FileTrouble } from "./source";

/** Compares each file with the version this person last opened. The other points come from `FileSource.versions`. */
export const SINCE_SEEN = "seen";
const MOST_TABS = 12;

export interface Snapshot {
  entries: readonly FileEntry[];
  state: "loading" | "ready" | FileTrouble;
  online: boolean;
  tabs: readonly string[];
  /** The open file. */
  active?: string;
  /** Nobody chose the open file yet: the browser did. Where there is room for one thing, the list then stands first. */
  guessed: boolean;
  /** Where to go in it. A new object each time, so asking for the same line twice goes there twice. */
  target?: { path: string; line: number; words?: string; anywhere?: boolean };
  /** The file an agent is writing. */
  writing?: { path: string; line?: number };
  following: boolean;
  /** Files whose content is newer than when this person last opened them. */
  fresh: ReadonlyMap<string, "new" | "changed">;
  /** One review of every change instead of one file. */
  reviewing: boolean;
  since?: string;
  changes: readonly FileChange[];
  /** Whether `changes` has been read. A failure is not the same as no changes. */
  compared: "loading" | "ready" | FileTrouble;
  folded: boolean;
  wide: number;
  /** Text typed and not saved, by path. */
  drafts: ReadonlyMap<string, string>;
}

interface Kept {
  tabs?: string[];
  active?: string;
  folded?: boolean;
  wide?: number;
  expanded?: string[];
  seen?: Record<string, string>;
  places?: Record<string, number>;
}

export interface FilesOptions {
  /** The file to open. Changing it opens the new one, and `null` closes it for the overview. */
  path?: string | null;
  /** Opens first when this person has no files open here. */
  start?: string;
  /** Opens on the host's own overview instead of a file. */
  overview?: boolean;
  /** Shows only the changes. Opening a file is then the host's to do, through `onOpen`. */
  reviewing?: boolean;
  /** Keeps open files, width, folders and place in this browser. On unless false. */
  remember?: boolean;
  onOpen?: (path: string | undefined) => void;
}

const storage = () => { try { return typeof localStorage === "undefined" ? undefined : localStorage; } catch { return undefined; } };

/** Which file says most to someone who has not been here: what a person looks at, then what they read, nearest the top. */
export function likeliest(entries: readonly FileEntry[], hints: { start?: string; writing?: string; fresh?: ReadonlyMap<string, unknown> } = {}): string | undefined {
  const files = entries.filter(entry => !entry.path.endsWith("/"));
  const has = (path?: string) => path !== undefined && files.some(file => file.path === path) ? path : undefined;
  const direct = has(hints.start) ?? has(hints.writing);
  if (direct) return direct;
  const score = ({ path }: FileEntry) => {
    const name = path.slice(path.lastIndexOf("/") + 1).toLowerCase(), depth = path.split("/").length - 1;
    // A page that is ready to open often has a folder of its own. In `src` it is still to be built.
    const kind = /^(page|site|public|dist|build|out|www)\/index\.html$/i.test(path) ? -3 : name === "index.html" ? 0 : /^readme(\.|$)/.test(name) ? 1 : /^(answer|report|result|summary)\b.*\.(md|html|pdf)$/.test(name) ? 2
      : /\.(html?|pdf)$/.test(name) ? 5 : /\.(md|markdown)$/.test(name) ? 6 : /\.(png|jpe?g|webp|mp4)$/.test(name) ? 7 : 9;
    const aside = path.split("/").some(part => part.startsWith(".") || part === "node_modules" || part === "vendor" || part === "fixtures");
    return (aside ? 40 : 0) + depth * 3 + kind - (hints.fresh?.has(path) ? 2 : 0);
  };
  let best: string | undefined, least = Infinity;
  for (const file of files) { const own = score(file); if (own < least) { least = own; best = file.path; } }
  return best;
}

/** Everything a file browser knows between draws. The parts read it through `useFiles`. */
export class FilesStore {
  private listeners = new Set<() => void>();
  private kept: Kept;
  private seen: Map<string, string>;
  private stop = new AbortController();
  private saving?: ReturnType<typeof setTimeout>;
  /** What changed since the list being read was asked for. Its answer may be older. */
  private news?: { changed: readonly FileEntry[]; removed: readonly string[] }[];
  /** Scroll positions by path and view. */
  readonly places: Map<string, number>;
  byPath: ReadonlyMap<string, FileEntry> = new Map();
  snapshot: Snapshot;

  constructor(readonly source: FileSource, private options: FilesOptions = {}) {
    this.kept = this.recall();
    this.seen = new Map(Object.entries(this.kept.seen ?? {}));
    this.places = new Map(Object.entries(this.kept.places ?? {}));
    this.snapshot = {
      entries: [], state: "loading", online: true, tabs: [], guessed: false, following: false, fresh: new Map(), reviewing: false, changes: [], compared: "loading",
      folded: this.kept.folded ?? false, wide: this.kept.wide ?? 288, drafts: new Map(),
    };
  }

  subscribe = (tell: () => void) => { this.listeners.add(tell); return () => { this.listeners.delete(tell); }; };
  getSnapshot = () => this.snapshot;
  private set(next: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...next };
    for (const tell of this.listeners) tell();
  }

  private get key() { return `tangle-files:${this.source.id}`; }
  private recall(): Kept {
    if (this.options.remember === false) return {};
    try { return JSON.parse(storage()?.getItem(this.key) ?? "{}") as Kept; } catch { return {}; }
  }
  private keep(next: Kept = {}) {
    Object.assign(this.kept, next);
    if (this.options.remember === false) return;
    clearTimeout(this.saving);
    this.saving = setTimeout(() => this.write(), 200);
  }
  private write() {
    const { tabs, active, guessed, folded, wide } = this.snapshot;
    const kept: Kept = { ...this.kept, tabs: tabs.filter(tab => !guessed || tab !== active), active: guessed ? undefined : active, folded, wide, seen: Object.fromEntries(this.seen), places: Object.fromEntries([...this.places].slice(-200)) };
    try { storage()?.setItem(this.key, JSON.stringify(kept)); } catch { /* A private window forgets when it closes. */ }
  }

  start() {
    this.stop = new AbortController();
    void this.load();
    const unwatch = this.source.watch?.(event => {
      if (event.type === "connection") { this.set({ online: event.online }); if (event.online && this.snapshot.state !== "ready") void this.load(); }
      else if (event.type === "writing") this.wrote(event.path, event.line);
      else this.merge(event.entries, event.removed);
    });
    return () => { this.stop.abort(); unwatch?.(); clearTimeout(this.saving); if (this.options.remember !== false && this.snapshot.state === "ready") this.write(); };
  }

  setOptions(options: FilesOptions) { this.options = options; }

  load = async () => {
    const { signal } = this.stop;
    if (!this.snapshot.entries.length) this.set({ state: "loading" });
    const news: NonNullable<typeof this.news> = this.news = [];
    try {
      let entries = await this.source.list({ signal });
      // A file that was open as a folder last time is one again.
      const folders = this.snapshot.tabs.length || !this.source.enter ? [] : entries.filter(({ path }) => this.kept.tabs?.some(tab => tab.startsWith(`${path}/`)));
      if (folders.length) {
        await Promise.all(folders.map(({ path }) => this.source.enter!(path).catch(() => false)));
        entries = await this.source.list({ signal });
      }
      // Asked again since, so a newer answer is on its way.
      if (signal.aborted || this.news !== news) return;
      this.news = undefined;
      this.index(entries);
      for (const { changed, removed } of news) this.lay(changed, removed);
      entries = [...this.byPath.values()];
      // On a first visit everything is new, which says nothing. From then on a file is new when it was not here before.
      if (!this.kept.seen) for (const entry of entries) if (entry.version) this.seen.set(entry.path, entry.version);
      const first = !this.snapshot.tabs.length;
      const kept = first ? (this.kept.tabs ?? []).filter(path => this.byPath.has(path)) : this.snapshot.tabs;
      this.set({ entries, state: "ready", online: true, tabs: kept, fresh: this.freshness(entries) });
      this.keep({ seen: {} });
      const asked = this.options.path;
      const chosen = first
        ? asked === null ? undefined : asked && (this.byPath.has(asked) ? asked : undefined) || (this.kept.active && this.byPath.has(this.kept.active) ? this.kept.active : undefined) || (this.options.overview ? undefined : kept[0])
        : this.snapshot.active;
      const next = chosen ?? (first && asked !== null && !this.options.overview ? likeliest(entries, { start: this.options.start, writing: this.snapshot.writing?.path, fresh: this.snapshot.fresh }) : undefined);
      if (this.options.reviewing) this.review(true);
      else if (next) this.open(next, { quietly: true, guessed: next !== chosen ? next !== this.options.start : this.snapshot.guessed });
      if (this.snapshot.since && !this.options.reviewing) void this.compare(this.snapshot.since);
    } catch (error) {
      // The person is told what they can do about it; this tells the developer why.
      if (!(error instanceof FileError)) console.error("The files could not be listed.", error);
      if (this.news !== news) return;
      this.news = undefined;
      if (!signal.aborted) this.set(this.snapshot.entries.length ? { online: false } : { state: troubleOf(error) });
    }
  };

  private index(entries: readonly FileEntry[]) { this.byPath = new Map(entries.map(entry => [entry.path, entry])); }

  private freshness(entries: readonly FileEntry[]) {
    const fresh = new Map<string, "new" | "changed">();
    for (const { path, version } of entries) {
      if (!version) continue;
      const seen = this.seen.get(path);
      if (seen !== version) fresh.set(path, seen === undefined ? "new" : "changed");
    }
    return fresh;
  }

  private lay(changed: readonly FileEntry[], removed: readonly string[]) {
    const next = new Map(this.byPath);
    for (const path of removed) next.delete(path);
    for (const entry of changed) next.set(entry.path, entry);
    this.byPath = next;
  }

  private merge(changed: readonly FileEntry[], removed: readonly string[] = []) {
    this.news?.push({ changed, removed });
    this.lay(changed, removed);
    const { active, reviewing } = this.snapshot;
    // What someone is reading as it changes is not news to them.
    const open = !reviewing && active !== undefined ? changed.find(entry => entry.path === active) : undefined;
    if (open?.version && visible()) {
      const previous = this.seen.get(open.path);
      if (previous && previous !== open.version && !this.before.has(open.path)) this.before.set(open.path, previous);
      this.seen.set(open.path, open.version);
    }
    const entries = [...this.byPath.values()];
    this.set({ entries, fresh: this.freshness(entries) });
    this.keep();
    if (this.snapshot.since) void this.compare(this.snapshot.since);
  }

  /** The version of a file this person last opened. */
  seenVersion(path: string) { return this.before.get(path) ?? this.seen.get(path); }
  /** What was seen before the file was opened this time, so its changes can still be shown. */
  private before = new Map<string, string>();

  markSeen(path: string, seen = true) {
    const version = this.byPath.get(path)?.version;
    if (!version) return;
    const previous = this.seen.get(path);
    if (seen) {
      if (previous && previous !== version) this.before.set(path, previous);
      this.seen.set(path, version);
    } else this.seen.set(path, this.before.get(path) ?? "");
    this.set({ fresh: this.freshness(this.snapshot.entries) });
    this.keep();
  }

  open = (path: string, { line, words, quietly, following, guessed = false }: { line?: number; words?: string; quietly?: boolean; following?: boolean; guessed?: boolean } = {}) => {
    if (this.options.reviewing) { if (!quietly) this.options.onOpen?.(path); return; }
    const { tabs, active } = this.snapshot;
    let next = tabs.includes(path) ? tabs : [...tabs, path];
    if (next.length > MOST_TABS) {
      const spare = next.find(tab => tab !== path && !this.snapshot.drafts.has(tab));
      next = next.filter(tab => tab !== spare);
    }
    this.set({
      tabs: next, active: path, guessed, reviewing: false,
      following: following ?? (quietly ? this.snapshot.following : false),
      ...(line || words ? { target: { path, line: line ?? 1, words, anywhere: !line } } : {}),
    });
    if (this.byPath.has(path)) this.markSeen(path);
    this.keep();
    if (path !== active && !guessed) this.options.onOpen?.(path);
  };

  /** Someone is reading what the browser chose, so it is theirs now. */
  settle = () => { const { active, guessed } = this.snapshot; if (guessed && active !== undefined) { this.set({ guessed: false }); this.options.onOpen?.(active); this.keep(); } };

  /** Looks inside a file as it opens. When it holds others, its tab becomes the one of them that says most. */
  enter = async (path: string, file: OpenBytes) => {
    if (!await this.source.enter?.(path, file)) return false;
    const { tabs, active, entries } = this.snapshot, under = `${path}/`;
    const inner = entries.filter(entry => entry.path.startsWith(under)).map(entry => ({ ...entry, path: entry.path.slice(under.length) }));
    const first = active?.startsWith(under) ? active : under + likeliest(inner);
    // They came with the file the person opened, so none of them is news.
    for (const entry of entries) if (entry.version && entry.path.startsWith(under)) this.seen.set(entry.path, entry.version);
    this.set({ tabs: [...new Set(tabs.map(tab => tab === path ? first : tab))], fresh: this.freshness(entries) });
    if (active === path) this.open(first, { quietly: true, guessed: this.snapshot.guessed });
    this.keep();
    return true;
  };

  /** Back to the overview. The tabs stay. */
  leave = ({ quietly = false } = {}) => { this.set({ active: undefined, guessed: false, reviewing: false, following: false }); if (!quietly) this.options.onOpen?.(undefined); this.keep(); };

  close = (path: string) => {
    const { tabs, active } = this.snapshot, at = tabs.indexOf(path);
    if (at < 0) return;
    const next = tabs.filter(tab => tab !== path), beside = next[at] ?? next[at - 1];
    // Unsaved words outlive their tab; the tree still says so.
    this.set({ tabs: next, active: active === path ? beside : active, ...(active === path && { guessed: false }) });
    if (active === path) { if (beside) this.markSeen(beside); this.options.onOpen?.(beside); }
    this.keep();
  };

  private wrote(path?: string, line?: number) {
    this.set({ writing: path ? { path, line } : undefined });
    if (path && this.snapshot.following && this.byPath.has(path)) this.open(path, { line, quietly: true, following: true });
  }
  follow = (following: boolean) => {
    if (following === this.snapshot.following) return;
    this.set({ following });
    const { writing } = this.snapshot;
    if (following && writing && this.byPath.has(writing.path)) this.open(writing.path, { line: writing.line, quietly: true, following: true });
  };

  /** Shows every change since a point. */
  review = (reviewing: boolean, since = this.snapshot.since ?? this.source.versions?.[0]?.id ?? SINCE_SEEN) => {
    this.set({ reviewing, following: false });
    if (reviewing) void this.compare(since);
  };

  compare = async (since: string) => {
    if (since !== this.snapshot.since || this.snapshot.compared !== "ready") this.set({ since, compared: "loading", ...(since !== this.snapshot.since && { changes: [] }) });
    const { signal } = this.stop;
    try {
      const changes = since === SINCE_SEEN ? this.seenChanges() : await this.source.changes?.(since, { signal }) ?? [];
      if (!signal.aborted && this.snapshot.since === since) this.set({ changes, compared: "ready" });
    } catch (error) {
      if (!signal.aborted && this.snapshot.since === since) this.set({ compared: troubleOf(error) });
    }
  };
  private seenChanges(): FileChange[] {
    const out: FileChange[] = [];
    for (const { path, version, fixed } of this.snapshot.entries) {
      const seen = this.seenVersion(path);
      if (version && !fixed && seen !== version) out.push({ path, kind: seen ? "modified" : "added" });
    }
    return out;
  }
  /** The earlier version a file is compared with. */
  earlier(path: string, since = this.snapshot.since): string | undefined {
    return !since || since === SINCE_SEEN ? this.seenVersion(path) : since;
  }

  fold = (folded = !this.snapshot.folded) => { this.set({ folded }); this.keep({ folded }); };
  widen = (wide: number) => { this.set({ wide: Math.round(Math.min(560, Math.max(180, wide))) }); this.keep(); };
  get expanded() { return this.kept.expanded; }
  keepExpanded(expanded: readonly string[]) { this.keep({ expanded: expanded.length > 400 ? expanded.slice(0, 400) : [...expanded] }); }
  keepPlace(key: string, top: number) { this.places.delete(key); this.places.set(key, top); this.keep(); }

  draft = (path: string, text?: string) => {
    const drafts = new Map(this.snapshot.drafts);
    if (text === undefined) { drafts.delete(path); this.bases.delete(path); }
    else { drafts.set(path, text); if (!this.bases.has(path)) this.bases.set(path, this.byPath.get(path)?.version); }
    this.set({ drafts });
  };
  /** The version each draft was begun on. */
  private bases = new Map<string, string | undefined>();
  /** Whether someone else wrote the file after this draft was begun. */
  stale(path: string) { return this.bases.has(path) && this.bases.get(path) !== this.byPath.get(path)?.version; }
  /** Writes the draft. `over` writes over a newer version. */
  save = async (path: string, over = false) => {
    const text = this.snapshot.drafts.get(path);
    if (text === undefined || !this.source.write) return;
    const written = await this.source.write(path, text, { version: over ? this.byPath.get(path)?.version : this.bases.get(path) });
    if (written?.version) this.merge([{ ...this.byPath.get(path), path, version: written.version, size: new Blob([text]).size }]);
    if (this.snapshot.drafts.get(path) === text) this.draft(path);
    else this.bases.set(path, this.byPath.get(path)?.version);
  };
}

const visible = () => typeof document === "undefined" || document.visibilityState !== "hidden";

export interface Files extends Snapshot { store: FilesStore }

/** One browser's state over one source. */
export function useFiles(source: FileSource, options: FilesOptions = {}): Files {
  const store = useMemo(() => new FilesStore(source, options), [source]); // eslint-disable-line react-hooks/exhaustive-deps
  store.setOptions(options);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  useEffect(() => store.start(), [store]);
  const unsaved = snapshot.drafts.size > 0;
  useEffect(() => {
    if (!unsaved) return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [unsaved]);
  const { path } = options, ready = snapshot.state === "ready";
  useEffect(() => { if (path === undefined || !ready || path === (store.snapshot.active ?? null)) return; if (path === null) store.leave({ quietly: true }); else store.open(path, { quietly: true }); }, [store, path, ready]);
  return useMemo(() => ({ ...snapshot, store }), [snapshot, store]);
}

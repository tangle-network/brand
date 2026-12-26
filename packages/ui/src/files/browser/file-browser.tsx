import { ArrowLeft, Crosshair, LayoutGrid, PanelLeft, Search, X } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "../../primitives/button";
import { SegmentedControl } from "../../primitives/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../primitives/select";
import { cn } from "../../lib/utils";
import { FileTabs } from "../file-tabs";
import { BarContext, useBar, useFull } from "./file-controls";
import { FileBrowserTree, type FileBrowserTreeProps } from "./file-browser-tree";
import { FileIcon } from "./file-icon";
import { FileName } from "../file-name";
import { FileView, Trouble } from "./file-view";
import { Opening } from "./opening";
import { Finder } from "./finder";
import { folderFiles, withFolders, type FolderFile } from "./folders";
import type { FileReader } from "./readers";
import type { FileSource } from "./source";
import { SINCE_SEEN, useFiles, type FilesOptions } from "./store";

const ChangesReview = lazy(() => import("./changes-review"));

export interface FileBrowserProps extends Omit<FilesOptions, "overview"> {
  source: FileSource;
  /** Everything, one file with its name and controls for a card in a chat, or only the changes for a page that has its own place for files. */
  show?: "all" | "file" | "changes";
  /** Readers for kinds the host draws itself. They come before the built-in ones. */
  readers?: readonly FileReader[];
  /** Files that open as a folder in the tree. The library's own when it is left out. */
  folders?: readonly FolderFile[];
  /** What happened to each file, by its path, shown in the whole tree. */
  marks?: FileBrowserTreeProps["marks"];
  /** What a folder is called in the tree when its own name is not for reading, by its path. */
  names?: FileBrowserTreeProps["names"];
  /** Whose files these are, over the tree. */
  title?: ReactNode;
  /** A choice of whose files these are, in the place of the title. With an overview, the button before it goes back there. */
  picker?: ReactNode;
  /** A word beside a name in the tree, and what to do when a folder is opened: for a source that lists a folder, as `folder/`, before it reads it. */
  notes?: FileBrowserTreeProps["notes"];
  onFolder?: FileBrowserTreeProps["onFolder"];
  /** What stands under the tree. */
  foot?: ReactNode;
  /** What stands where a file would before one is open: a wall of pictures, a summary. The title goes back to it. */
  overview?: ReactNode;
  /** The page's own buttons, at the end of the bar. */
  actions?: ReactNode;
  onLines?: (path: string, lines: { from: number; to: number } | null) => void;
  /** Hears the browser's keys from anywhere on the page, except while someone types elsewhere. */
  page?: boolean;
  /** The letter that opens the finder with Command or Control. */
  findKey?: string;
  /** In a narrow place, stands the list above the open file rather than behind it. For a column beside something else, with `start` for the file. */
  listAbove?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** Files, from anywhere, of any size: a tree, tabs, a reader for each kind, and one review of every change. */
export function FileBrowser({ source: given, folders = folderFiles, show = "all", readers, marks, names, notes, onFolder, title, picker, foot, overview, actions, onLines, page, findKey = "p", listAbove, className, style, ...options }: FileBrowserProps) {
  const source = useMemo(() => show === "all" ? withFolders(given, folders) : given, [given, folders, show]);
  const files = useFiles(source, { ...options, overview: Boolean(overview), reviewing: show === "changes" }), { store } = files;
  const root = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false), [browse, setBrowsing] = useState<boolean>(), [finding, setFinding] = useState(false);
  const [controls, setControls] = useState<HTMLElement | null>(null);
  const { bar, press } = useBar(controls), over = useRef<HTMLDivElement>(null);
  useFull(over);
  const { active, tabs, fresh, reviewing, changes, since, writing, following, folded, wide } = files;
  // A file nobody asked for does not hide the list from someone who came to see it.
  const browsing = browse ?? (!reviewing && (files.guessed || files.state === "ready" && active === undefined && !overview));
  /** The overview says why there is nothing, and has the place of the tree too. */
  const nothing = Boolean(overview) && files.state === "ready" && !files.entries.length;
  const one = show === "file", only = show === "changes", compares = Boolean(source.changes) && !one;
  const above = Boolean(listAbove) && narrow && !one, side = !one && !nothing && (narrow && !above ? browsing : !folded);
  /** On a phone, the bar stands over the tree or the overview rather than over a file. */
  const bare = !above && (browsing || !active && !reviewing);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const watch = new ResizeObserver(() => setNarrow(element.clientWidth <= 640));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  const open = useCallback((path: string, to?: { line?: number; words?: string }) => {
    store.open(path, to);
    setBrowsing(false);
    // On a phone the tree goes away with the row that was pressed, and would take the keyboard along.
    if (narrow) root.current?.focus({ preventScroll: true });
  }, [store, narrow]);
  const seen = useMemo(() => new Set(files.entries.filter(entry => !fresh.has(entry.path)).map(entry => entry.path)), [files.entries, fresh]);
  // In a review "Seen" starts empty for each comparison, so it says what was gone through in this one.
  const [through, setThrough] = useState<{ since?: string; paths: ReadonlyMap<string, string | undefined> }>({ paths: new Map() });
  const passed = useMemo(() => new Set(since === SINCE_SEEN ? changes.filter(change => seen.has(change.path)).map(change => change.path) : through.since === since ? [...through.paths].filter(([path, version]) => store.byPath.get(path)?.version === version).map(([path]) => path) : []), [since, seen, changes, through, store, files.entries]);
  const pass = (path: string, value: boolean) => {
    if (since === SINCE_SEEN) { store.markSeen(path, value); return; }
    const paths = new Map(through.since === since ? through.paths : []);
    if (value) { paths.set(path, store.byPath.get(path)?.version); store.markSeen(path); } else paths.delete(path);
    setThrough({ since, paths });
  };
  const earlier = useCallback((path: string) => store.earlier(path, since), [store, since]), versionOf = useCallback((path: string) => store.byPath.get(path)?.version, [store, files.entries]);
  const [reviewed, setReviewed] = useState<string>(), [reached, setReached] = useState<string>();
  const review = (on: boolean) => { store.review(on); setReviewed(undefined); setReached(undefined); };

  // A folder that was open the last time is read as soon as it is listed.
  const asked = useRef(new Set<string>()), read = useRef(onFolder);
  read.current = onFolder;
  useEffect(() => {
    const expanded = new Set(read.current && store.expanded);
    for (const { path } of files.entries) if (path.endsWith("/") && expanded.has(path) && !asked.current.has(path)) { asked.current.add(path); read.current?.(path.slice(0, -1), true); }
  }, [store, files.entries]);

  // The open file's own changes: against the chosen point, or since this person last read it.
  const entry = active === undefined ? undefined : store.byPath.get(active);
  const point = since && since !== SINCE_SEEN ? since : undefined;
  const was = active === undefined || !compares ? undefined : point ? changes.some(change => change.path === active) ? point : undefined : source.recalls === false || entry?.fixed ? undefined : store.seenVersion(active) !== entry?.version ? store.seenVersion(active) : undefined;
  const own = useMemo(() => active === undefined ? [] : [{ path: active, kind: changes.find(change => change.path === active)?.kind ?? "modified" as const }], [active, changes]);

  const keys = (event: KeyboardEvent | globalThis.KeyboardEvent) => {
    const command = event.metaKey || event.ctrlKey, key = event.key.toLowerCase();
    if (command && !event.altKey && !event.shiftKey) {
      if (key === findKey && !one) setFinding(true);
      else if (key === "b" && !one) { if (narrow && !above) setBrowsing(!browsing); else store.fold(); }
      else { press(event); return; }
      event.preventDefault();
      event.stopPropagation();
    } else if (reviewing && !command && !(event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]"))) {
      const at = changes.findIndex(change => change.path === (reached ?? changes[0]?.path));
      const next = key === "j" ? changes[at + 1] : key === "k" ? changes[at - 1] : undefined;
      if (next) { setReviewed(next.path); setReached(next.path); event.preventDefault(); }
      else if (key === "v" && changes[at]) { pass(changes[at]!.path, !passed.has(changes[at]!.path)); event.preventDefault(); }
    }
  };
  const held = useRef(keys);
  held.current = keys;
  useEffect(() => {
    if (!page) return;
    const hear = (event: globalThis.KeyboardEvent) => { const at = document.activeElement; if (!event.defaultPrevented && !root.current?.contains(at) && !at?.closest("input, textarea, select, [contenteditable], [role=dialog]")) held.current(event); };
    window.addEventListener("keydown", hear);
    return () => window.removeEventListener("keydown", hear);
  }, [page]);

  // Reading on by hand stops the page from being moved by the agent.
  const stay = () => { if (following) store.follow(false); store.settle(); };
  const places = useMemo(() => ({ get: (key: string) => store.places.get(key), set: (key: string, top: number) => store.keepPlace(key, top) }), [store]);
  const count = changes.length;
  const target = files.target?.path === active ? files.target : undefined;

  const edit = useMemo(() => !source.write || active === undefined || store.byPath.get(active)?.fixed ? undefined : { draft: files.drafts.get(active), stale: store.stale(active), change: (text?: string) => store.draft(active, text), save: (over?: boolean) => store.save(active, over) }, [source, store, active, files.drafts, files.entries]);

  const switcher = compares && !only && <SegmentedControl size="sm" aria-label="Show" value={reviewing ? "changes" : "files"} onValueChange={value => review(value === "changes")}
    options={[{ value: "files", label: "Files" }, { value: "changes", label: "Changes", adornment: reviewing && count ? <span className="tabular-nums text-muted-foreground">{count}</span> : undefined }]} />;
  const alone = source.recalls === false && source.versions?.length === 1 ? source.versions[0] : undefined;
  // Beside the tree there is seldom room for both the point and the count. The only point there is can go unsaid.
  const points = compares && reviewing && (alone ? <span className="min-w-0 truncate px-2 font-medium @min-[641px]/files:@max-[900px]/files:hidden">{alone.label}</span> : <Select value={since} onValueChange={value => { void store.compare(value); setThrough({ since: value, paths: new Map() }); setReviewed(undefined); setReached(undefined); }}>
    <SelectTrigger size="sm" aria-label="Compare with" className="w-auto min-w-0 max-w-64 gap-1.5 border-transparent bg-transparent text-[length:inherit] font-medium hover:bg-[var(--ix-hover-bg)]"><SelectValue /></SelectTrigger>
    <SelectContent>{(source.versions ?? []).map(({ id, label }) => <SelectItem key={id} value={id}>{label}</SelectItem>)}{source.recalls !== false && <SelectItem value={SINCE_SEEN}>Since you last looked</SelectItem>}</SelectContent>
  </Select>);
  const finder = !nothing && <Button variant="ghost" size="icon-sm" aria-label="Find a file" title={`Find a file (${mac() ? "⌘" : "Ctrl+"}${findKey.toUpperCase()})`} onClick={() => setFinding(true)}><Search aria-hidden /></Button>;
  const folder = !nothing && (!narrow || above) && <Button variant="ghost" size="icon-sm" aria-label={folded ? "Show the tree" : "Hide the tree"} title={`${folded ? "Show" : "Hide"} the tree (${mac() ? "⌘" : "Ctrl+"}B)`} aria-expanded={!folded} onClick={() => store.fold()}><PanelLeft aria-hidden /></Button>;
  const agent = writing && (following ? <Button variant="ghost" size="sm" aria-pressed onClick={() => store.follow(false)} className="gap-1.5"><Crosshair aria-hidden /><span className="@max-[640px]/files:sr-only @max-[560px]/bar:sr-only">Following</span></Button>
    : <Button variant="ghost" size="sm" onClick={() => store.follow(true)} title={`Writing ${writing.path}`} className="gap-1.5"><Crosshair aria-hidden /><span className="@max-[640px]/files:sr-only @max-[560px]/bar:sr-only">Follow</span></Button>);
  const name = active && <span data-open className="flex min-w-0 flex-1 items-center gap-2 px-1"><FileIcon path={active} /><span className="min-w-0 font-medium"><FileName path={active} /></span></span>;
  const words = picker ? <>{overview && !nothing && <Button variant="ghost" size="icon-sm" aria-label="Overview" title="Overview" aria-current={active === undefined || undefined} onClick={() => { store.leave(); setBrowsing(false); }}><LayoutGrid aria-hidden /></Button>}<div className="min-w-0">{picker}</div></>
    : overview ? <Button variant="ghost" size="sm" className="min-w-0 font-medium" aria-current={active === undefined || undefined} onClick={() => { store.leave(); setBrowsing(false); }}><span className="truncate">{title ?? "Files"}</span></Button>
    : <span className="min-w-0 truncate px-2 font-medium">{title ?? (only ? "Changes" : "Files")}</span>;
  const row = "flex min-w-0 items-center gap-1";
  /** What the list above a file is headed by: the way to the changes, or back to the overview. */
  const head = switcher || (overview || picker ? words : undefined);

  const tree = side && (files.state === "ready" ? (reviewing ? changes : files.entries).length === 0 ? <p className="p-4 text-muted-foreground">{reviewing && files.compared !== "ready" ? "" : reviewing ? "Nothing has changed." : "No files yet."}</p>
    : <FileBrowserTree key={reviewing ? "changes" : "files"} entries={files.entries} changes={reviewing ? changes : undefined} active={reviewing ? reached ?? changes[0]?.path : active} writing={writing?.path} drafts={files.drafts} fresh={fresh} marks={marks} names={names} notes={notes} onFolder={onFolder}
        expanded={store.expanded ?? (onFolder && unread)} onExpanded={reviewing ? undefined : paths => store.keepExpanded(paths)} onOpen={path => { if (reviewing) { setReviewed(path); setReached(path); setBrowsing(false); } else open(path); }} />
    : null);
  // A few files take only the room of their rows.
  const listed = files.entries.length > 40 ? 9999 : 16 + (coarse() ? 44 : 24) * new Set((reviewing ? changes : files.entries).flatMap(({ path }) => path.split("/").filter(Boolean).map((_, at, parts) => parts.slice(0, at + 1).join("/")))).size;

  return <BarContext.Provider value={bar}>
    <div ref={root} tabIndex={-1} data-files className={cn("outline-hidden @container/files relative isolate flex h-full w-full min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--surface-chrome)] text-[length:var(--type-secondary,15px)] text-foreground [--control-text-sm:var(--type-secondary,15px)]", className)}
      style={{ "--files-side": "var(--surface-chrome)", "--files-paper": "hsl(var(--card))", ...style } as CSSProperties} onKeyDown={keys}>
      {above && side && head && <div className={cn(row, "h-11 shrink-0 px-1.5 pointer-coarse:h-13")}>{head}<span className="flex-1" />{finder}</div>}
      {above && tree && <div className="relative shrink-0 border-b border-border" style={{ height: `min(36%, ${listed}px)` }}>{tree}{!head && <span className="absolute top-1 right-1.5 z-10 bg-[var(--files-side)]">{finder}</span>}</div>}
      <div ref={over} className="flex h-11 shrink-0 items-stretch border-b border-border pointer-coarse:h-13">
        {!one && !narrow && <div className={cn(row, "shrink-0 px-1.5", side && "border-r border-border")} style={side ? { width: wide } : undefined}>
          {side && (switcher || words)}
          {side && <span className="flex-1" />}{side && finder}{folder}{!side && finder}{!side && (switcher || picker && words)}
        </div>}
        {narrow && !one && <div className={cn(row, "min-w-0 flex-1 pl-1.5", bare && "pr-1.5")}>
          {bare ? <>{switcher || words}<span className="flex-1" />{finder}{!browsing && !nothing && <Button variant="ghost" size="icon-sm" aria-label="All files" onClick={() => { setBrowsing(true); root.current?.focus({ preventScroll: true }); }}><PanelLeft aria-hidden /></Button>}{browsing && (active || reviewing || overview) && <Button variant="ghost" size="icon-sm" aria-label="Close the tree" onClick={() => { setBrowsing(false); root.current?.focus({ preventScroll: true }); }}><X aria-hidden /></Button>}</>
            : above ? <>{folder}{!side && finder}{reviewing ? points : name || !(side && head === words) && words}</>
            : <><Button variant="ghost" size="icon-sm" aria-label="All files" onClick={() => { setBrowsing(true); root.current?.focus({ preventScroll: true }); }}><ArrowLeft aria-hidden /></Button>{reviewing ? points : name}</>}
        </div>}
        <div className={cn("flex min-w-0 items-stretch @container/bar", narrow && !one ? "contents" : "flex-1")}>
        {one ? <div className={cn(row, "flex-1 px-2")}>{name}</div>
          : !narrow && (reviewing ? <div className={cn(row, "flex-1 px-2")}>{points}<span className={cn("px-1 whitespace-nowrap text-muted-foreground tabular-nums", !alone && "@max-[900px]/files:hidden")}>{changes.length ? `${passed.size} of ${changes.length} seen` : ""}</span></div>
            : <FileTabs className="h-auto min-w-32 flex-1 self-stretch shadow-none" activeId={active} onSelect={open} onClose={store.close} icon={tab => <FileIcon path={tab.path} />} tabs={tabs.map(path => ({ id: path, path, name: path.slice(path.lastIndexOf("/") + 1), dirty: files.drafts.has(path) }))} />)}
        {/* The open file's own name comes before any button. In a narrow bar an open search takes the place of the others; Save keeps its key. */}
        <div className={cn(row, "ml-auto px-1.5 @max-[560px]/bar:[&:has([role=search])_:is([aria-label=View],[data-yields])]:hidden @min-[641px]/files:@max-[560px]/bar:[&:has([data-more])_[data-take]]:hidden", narrow && "shrink-0 pl-0", narrow && bare && (browsing || !actions) && "hidden")}>
          {agent}
          <div ref={setControls} className={cn(row, "gap-0.5")} />
          {actions && <span aria-hidden className="mx-1 h-5 w-px bg-border @max-[640px]/files:hidden" />}{actions}
        </div></div>
      </div>
      {!files.online && <p role="status" className="shrink-0 border-b border-border px-4 py-2">The connection is gone. What you have open is the last copy.</p>}
      <div className="flex min-h-0 flex-1">
        {side && !above && <div className={cn("relative flex min-h-0 shrink-0 flex-col", narrow ? "w-full" : "border-r border-border")} style={narrow ? undefined : { width: wide }}>
          <div className="min-h-0 flex-1">{tree}</div>
          {foot}
          {!narrow && <Resize wide={wide} onWide={store.widen} />}
        </div>}
        <div className={cn("min-h-0 min-w-0 flex-1 bg-card", narrow && side && !above && "hidden")} onWheelCapture={stay} onPointerDownCapture={stay}>
          {files.state === "loading" ? <Opening /> : files.state !== "ready" ? <Trouble trouble={files.state} retry={() => void store.load()} />
            : reviewing && files.compared !== "ready" && !changes.length ? files.compared === "loading" ? <Opening /> : <Trouble trouble={files.compared} retry={() => { if (since) void store.compare(since); }} />
            : reviewing ? <Suspense fallback={<Opening />}><ChangesReview readers={readers} source={source} changes={changes} earlier={earlier} versionOf={versionOf} seen={passed} onSeen={pass} onOpen={open} active={reviewed} onActive={setReached} /></Suspense>
            : active === undefined ? overview ?? <p className="grid h-full place-items-center p-6 text-muted-foreground">{files.entries.length ? "Choose a file." : "No files yet."}</p>
            : <FileView take source={source} path={active} version={entry?.version} readers={readers} target={target} tail={following} onFolder={source.enter && store.enter} edit={edit} places={places} onOpen={open} onLines={onLines && (lines => onLines(active, lines))}
                extra={was && compares ? { label: "Changes", children: <Suspense fallback={<Opening />}><ChangesReview single readers={readers} source={source} changes={own} earlier={() => was} versionOf={versionOf} /></Suspense> } : undefined} />}
        </div>
      </div>
      {finding && <Finder entries={files.entries} source={source} recent={[...tabs].reverse()} active={active} onOpen={open} onClose={() => { setFinding(false); root.current?.focus(); }} />}
    </div>
  </BarContext.Provider>;
}

/** Folders that are read when they are opened start closed, or the first press would close them unread. */
const unread: readonly string[] = [];
const coarse = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const mac = () => typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform);

/** The tree's edge. It drags, and the arrow keys move it. */
function Resize({ wide, onWide }: { wide: number; onWide: (wide: number) => void }) {
  return <div role="separator" aria-orientation="vertical" aria-label="Width of the tree" aria-valuenow={wide} aria-valuemin={180} aria-valuemax={560} tabIndex={0}
    className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-[3px] after:w-0.5 hover:after:bg-[var(--focus-border)] focus-visible:outline-hidden focus-visible:after:bg-[var(--focus-border)]"
    onDoubleClick={() => onWide(288)} onKeyDown={event => { const by = { ArrowLeft: -16, ArrowRight: 16 }[event.key]; if (by) { event.preventDefault(); onWide(wide + by); } }}
    onPointerDown={event => {
      event.preventDefault();
      const grip = event.currentTarget, from = event.clientX;
      grip.setPointerCapture(event.pointerId);
      const move = (next: PointerEvent) => onWide(wide + next.clientX - from);
      grip.addEventListener("pointermove", move);
      grip.addEventListener("lostpointercapture", () => grip.removeEventListener("pointermove", move), { once: true });
    }} />;
}

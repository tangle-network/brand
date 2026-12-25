import { parseDiffFromFile, type CodeViewItem, type FileDiffMetadata } from "@pierre/diffs";
import { CodeView, useSearchState, type CodeViewHandle, type SearchSession } from "@pierre/diffs/react";
import { ChevronRight, Columns2, Search } from "lucide-react";
import { Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "../../primitives/button";
import { Checkbox } from "../../primitives/checkbox";
import { formatBytes } from "../../utils/format";
import { cn } from "../../lib/utils";
import { CODE_RULES, CODE_THEME, LINE, codeStyle, openLongLines } from "./code-theme";
import { longLineLanguage, longLineOptions } from "./lines";
import { BarContext, FileControls, FindInFile, useWrap } from "./file-controls";
import { FileIcon, FileName } from "./file-icon";
import { LONG, type CompareProps, type FileReader } from "./readers";
import { FileError, OpenBytes, type FileChange, type FileSource } from "./source";

const HEAD = 44;
interface Side { text?: string; size: number; file?: OpenBytes }
interface Read { key: string; diff?: FileDiffMetadata; note?: string; sides?: CompareProps }
async function side(source: FileSource, path: string, version: string | undefined, absent: boolean): Promise<Side> {
  if (absent) return { text: "", size: 0 };
  try {
    const file = await OpenBytes.open(source, path, version);
    return file.size > LONG || await file.binary() ? { size: file.size, file } : { text: await file.text(), size: file.size };
  } catch (error) {
    if (error instanceof FileError && error.trouble === "gone") return { text: "", size: 0 };
    throw error;
  }
}

function Finder({ search, inputRef, host }: { search: SearchSession; inputRef: React.Ref<HTMLInputElement>; host: HTMLElement | null }) {
  const state = useSearchState(search);
  return host && createPortal(<FindInFile boxRef={search.panelRef} inputRef={inputRef} words={state.text} onWords={text => search.setState({ text })} count={state.matchCount} at={state.currentMatchIndex}
    onNext={() => search.navigate("next")} onPrevious={() => search.navigate("previous")} onClose={search.close} />, host);
}

const linesOf = (diff: FileDiffMetadata) => [diff.hunks.reduce((n, hunk) => n + hunk.additionLines, 0), diff.hunks.reduce((n, hunk) => n + hunk.deletionLines, 0)] as const;
const SPLIT = "tangle-files-split";

export interface ChangesReviewProps {
  source: FileSource;
  changes: readonly FileChange[];
  /** The version each file is compared with. */
  earlier: (path: string) => string | undefined;
  /** Changes when a file's own content does, so its diff is read again. */
  versionOf: (path: string) => string | undefined;
  /** Files already gone through. They fold away and come back when they change again. */
  seen?: ReadonlySet<string>;
  onSeen?: (path: string, seen: boolean) => void;
  onOpen?: (path: string) => void;
  /** The file at the top as the person scrolls, and the one to go to. */
  active?: string;
  onActive?: (path: string) => void;
  /** Whose `Compare` draws the files that are not text. */
  readers?: readonly FileReader[];
  /** One file, whose name the bar already shows. */
  single?: boolean;
}

/** Every change in one page. */
export default function ChangesReview({ source, changes, earlier, versionOf, seen, onSeen, onOpen, active, onActive, readers = [], single }: ChangesReviewProps) {
  const [diffs, setDiffs] = useState<ReadonlyMap<string, Read>>(new Map());
  const [folded, setFolded] = useState<ReadonlyMap<string, boolean>>(new Map());
  const [split, setSplit] = useState(() => { try { return localStorage.getItem(SPLIT) === "1"; } catch { return false; } });
  const [finding, setFinding] = useState(false), [wrap, wrapButton] = useWrap();
  const { controls, find } = useContext(BarContext);
  const view = useRef<CodeViewHandle<undefined, undefined>>(null);
  useEffect(() => { find.current = () => { setFinding(true); view.current?.openSearch({ mode: "find" }); }; return () => { find.current = undefined; }; }, [find]);

  const wanted = useMemo(() => changes.map(change => ({ change, was: earlier(change.path), key: `${earlier(change.path)}:${versionOf(change.path)}:${change.kind}:${change.added}:${change.removed}` })), [changes, earlier, versionOf]);
  const known = useRef(diffs);
  known.current = diffs;
  useEffect(() => {
    let current = true;
    const queue = wanted.filter(({ change, key }) => known.current.get(change.path)?.key !== key);
    const work = async () => {
      for (let next = queue.shift(); next && current; next = queue.shift()) {
        const { change: { path, kind }, was, key } = next;
        let result: Read;
        try {
          const [before, after] = await Promise.all([side(source, path, was, kind === "added"), side(source, path, undefined, kind === "deleted")]);
          result = before.text === undefined || after.text === undefined ? { key, note: `${before.size ? formatBytes(before.size) + " to " : ""}${formatBytes(after.size)}. Not text that can be compared.`, sides: { path, before: before.file, after: after.file } }
            : { key, diff: parseDiffFromFile({ name: path, contents: before.text, cacheKey: `${path}:${key}:a` }, { name: path, contents: after.text, lang: longLineLanguage(before.text, after.text), cacheKey: `${path}:${key}:b` }) };
        } catch { result = { key, note: "This change could not be read." }; }
        if (current) setDiffs(all => new Map(all).set(path, result));
      }
    };
    for (let i = 0; i < 6; i++) void work();
    return () => { current = false; };
  }, [wanted, source]);

  const closed = (path: string) => folded.get(path) ?? Boolean(seen?.has(path));
  const compared = (path: string) => { const sides = diffs.get(path)?.sides; return sides && { sides, Compare: readers.find(reader => reader.Compare && reader.reads({ path, size: (sides.after ?? sides.before)?.size ?? 0, binary: true }))?.Compare }; };
  // Files appear in order as they are read, so nothing already on the screen moves.
  const versions = useRef(new Map<string, { of: unknown; closed: boolean; n: number }>());
  const items: CodeViewItem<undefined>[] = [];
  for (const { change: { path } } of wanted) {
    const read = diffs.get(path);
    if (!read) break;
    const shut = !single && closed(path), last = versions.current.get(path);
    if (!last || last.of !== read || last.closed !== shut) versions.current.set(path, { of: read, closed: shut, n: (last?.n ?? 0) + 1 });
    const version = versions.current.get(path)!.n;
    items.push(read.diff ? { id: path, type: "diff", fileDiff: read.diff, collapsed: shut, version } : { id: path, type: "file", file: { name: `${path}.txt`, contents: read.note ?? "" }, annotations: compared(path)?.Compare ? [{ lineNumber: 1 }] : undefined, collapsed: shut, version });
  }

  useEffect(() => { if (finding) openLongLines(view.current); }, [finding, diffs]);

  const went = useRef<string>(undefined), scrolling = useRef(0);
  const there = items.some(item => item.id === active);
  useEffect(() => {
    if (single || !active || !there || went.current === active) return;
    went.current = active;
    scrolling.current = performance.now() + 400;
    view.current?.scrollTo({ type: "item", id: active, align: "start" });
  }, [active, there, single]);

  if (!changes.length) return <p className="grid h-full place-items-center p-6 text-muted-foreground">Nothing has changed.</p>;
  return <>
    <FileControls>
      {!finding && <>
        <Button variant="ghost" size="icon-sm" aria-label="Find in changes" title="Find in changes" onClick={() => find.current?.()}><Search aria-hidden /></Button>{wrapButton}
        <Button variant="ghost" size="icon-sm" className="@max-[900px]/files:hidden" aria-pressed={split} aria-label="Side by side" title="Side by side" onClick={() => { setSplit(!split); try { localStorage.setItem(SPLIT, split ? "0" : "1"); } catch { /* Kept until the page closes. */ } }}><Columns2 aria-hidden /></Button></>}
    </FileControls>
    <CodeView ref={view} items={items} disableWorkerPool className="files-code h-full overflow-auto outline-hidden" style={codeStyle}
      options={{ ...longLineOptions, theme: CODE_THEME, unsafeCSS: CODE_RULES, diffStyle: split ? "split" : "unified", lineDiffType: "word-alt", diffIndicators: "bars", overflow: wrap ? "wrap" : "scroll", hunkSeparators: "line-info", disableFileHeader: single, stickyHeaders: true,
        itemMetrics: { lineHeight: LINE, diffHeaderHeight: HEAD }, layout: { paddingTop: 0, paddingBottom: 80, gap: 0 }, searchOptions: { disableShortcuts: true }, onSearchStateChange: state => setFinding(Boolean(state)) }}
      renderSearchPanel={(search, inputRef) => <Finder search={search} inputRef={inputRef} host={controls} />}
      renderAnnotation={(...[, , item]) => { const { sides, Compare } = compared(item.id) ?? {}; return sides && Compare ? <Suspense><Compare {...sides} /></Suspense> : null; }}
      onScroll={(top, viewer) => {
        const anchor = viewer.getScrollAnchor(top);
        if (single || !anchor || performance.now() < scrolling.current || anchor.id === went.current) return;
        went.current = anchor.id;
        onActive?.(anchor.id);
      }}
      renderCustomHeader={single ? undefined : item => {
        const path = item.id, read = diffs.get(path), shut = closed(path), change = changes.find(change => change.path === path);
        const [added, removed] = read?.diff ? linesOf(read.diff) : [change?.added ?? 0, change?.removed ?? 0];
        return <div className="flex w-full min-w-0 items-center gap-2 border-y border-border bg-card pr-3 pl-2 text-[length:var(--type-secondary,15px)] text-foreground" style={{ height: HEAD }}>
          <Button variant="ghost" size="icon-sm" aria-expanded={!shut} aria-label={shut ? "Show changes" : "Hide changes"} onClick={() => setFolded(new Map(folded).set(path, !shut))}><ChevronRight aria-hidden className={cn("transition-transform motion-reduce:transition-none", !shut && "rotate-90")} /></Button>
          <FileIcon path={path} />
          <button type="button" className="min-w-0 rounded-md text-left hover:underline" title="Open this file" onClick={() => onOpen?.(path)} disabled={change?.kind === "deleted"}><FileName path={path} folder /></button>
          {change?.kind === "added" && <span className="shrink-0 text-muted-foreground">New</span>}{change?.kind === "deleted" && <span className="shrink-0 text-muted-foreground">Deleted</span>}
          <span className="ml-auto shrink-0 tabular-nums">{added > 0 && <span className="text-[var(--surface-success-text)]">+{added}</span>} {removed > 0 && <span className="text-[var(--surface-danger-text)]">−{removed}</span>}</span>
          {onSeen && <label className="flex shrink-0 cursor-pointer items-center gap-2 pl-2"><Checkbox checked={Boolean(seen?.has(path))} onCheckedChange={value => { onSeen(path, value === true); const next = new Map(folded); next.delete(path); setFolded(next); }} />Seen</label>}
        </div>;
      }} />
  </>;
}

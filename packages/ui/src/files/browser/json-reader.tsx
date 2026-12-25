import { ChevronRight, Search, UnfoldVertical, FoldVertical } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "../../primitives/button";
import { FileControls, FindInFile } from "./file-controls";
import { Opening } from "./opening";
import type { ReaderProps } from "./readers";
import { useFind, useRows } from "./rows";

/** Where a value is: the names and places that lead to it. */
type Way = string;
interface Row { way: Way; name: string; place: boolean; depth: number; value: unknown; inside?: number }
/** Opened at once from the bar. A longer file opens where a person looks. */
const MOST = 20_000, FEW = 40;
/** A number with more digits than a program can hold, as it was written. */
class Digits { constructor(readonly text: string) {} }

const nested = (value: unknown): value is object => typeof value === "object" && value !== null && !(value instanceof Digits);
const childrenOf = (value: object): [string, unknown][] => Object.entries(value);
const step = (way: Way, name: string) => `${way}/${name.replaceAll("~", "~0").replaceAll("/", "~1")}`;
const written = (value: unknown) => value instanceof Digits ? value.text : JSON.stringify(value) ?? "";

/** The value in a JSON file. A long number keeps every digit where the browser can say what was written. */
export function parseJson(text: string): unknown {
  const value = text.replace(/^\uFEFF/, "");
  if (!/\d{16}/.test(value)) return JSON.parse(value);
  return JSON.parse(value, function (_name: string, held: unknown, from?: { source?: string }) { return typeof held === "number" && from?.source && /\d{16}/.test(from.source.replace(".", "")) ? new Digits(from.source) : held; } as (this: unknown, key: string, value: unknown) => unknown);
}

/** The first few things inside, on one line, for a list or an object that is closed. */
function preview(value: object): string {
  const list = Array.isArray(value), parts: string[] = [];
  // A row of {…} says nothing. How many there are does.
  if (list && value.every(nested)) return `${value.length.toLocaleString()} ${value.length === 1 ? "item" : "items"}`;
  let length = 0;
  for (const [name, held] of childrenOf(value)) {
    const said = nested(held) ? Array.isArray(held) ? "[…]" : "{…}" : written(held).slice(0, 60), part = list ? said : `${name}: ${said}`;
    parts.push(part);
    length += part.length;
    if (length > 120) { parts.push("…"); break; }
  }
  return list ? `[${parts.join(", ")}]` : `{ ${parts.join(", ")} }`;
}

/** Every row that is in sight or could be scrolled to, from the top. */
export function jsonRows(root: unknown, open: ReadonlySet<Way>): Row[] {
  const rows: Row[] = [];
  const walk = (value: object, way: Way, depth: number) => {
    const place = Array.isArray(value);
    for (const [name, held] of childrenOf(value)) {
      const here = step(way, name);
      rows.push({ way: here, name, place, depth, value: held, inside: nested(held) ? Object.keys(held).length : undefined });
      if (nested(held) && open.has(here)) walk(held, here, depth + 1);
    }
  };
  if (nested(root)) walk(root, "", 0); else rows.push({ way: "", name: "", place: false, depth: 0, value: root });
  return rows;
}

/** Everything that opens, nearest the top first, until there is more on the page than anyone reads. */
function openings(root: unknown, most: number): Set<Way> {
  const out = new Set<Way>(), waiting: [object, Way][] = nested(root) ? [[root, ""]] : [];
  let rows = nested(root) ? Object.keys(root).length : 0;
  for (let next = waiting.shift(); next; next = waiting.shift()) for (const [name, held] of childrenOf(next[0])) {
    if (!nested(held)) continue;
    const size = Object.keys(held).length;
    if (rows + size > most) continue;
    const way = step(next[1], name);
    rows += size;
    out.add(way);
    waiting.push([held, way]);
  }
  return out;
}

/** JSON as a tree that folds. */
export default function JsonReader({ file, path, place, onPlace }: ReaderProps) {
  const [read, setRead] = useState<{ root: unknown }>(), [failed, setFailed] = useState<string>(), [open, setOpen] = useState<ReadonlySet<Way>>(new Set());
  useEffect(() => {
    let current = true;
    file.text().then(text => {
      if (!current) return;
      let root: unknown;
      try { root = parseJson(text); } catch { setFailed(text); return; }
      setFailed(undefined);
      setRead({ root });
      setOpen(was => was.size ? was : openings(root, FEW));
    }, () => { if (current) setFailed(""); });
    return () => { current = false; };
  }, [file]);
  const rows = useMemo(() => read ? jsonRows(read.root, open) : [], [read, open]), height = useMemo(() => typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches ? 40 : 28, []);
  const view = useRows(rows.length, height, place, onPlace);
  const search = useCallback((needle: string) => {
    const found: Way[] = [];
    const walk = (value: object, way: Way) => { const list = Array.isArray(value); for (const [name, held] of childrenOf(value)) {
      const here = step(way, name);
      if (!list && name.toLowerCase().includes(needle) || !nested(held) && (typeof held === "string" ? held : written(held)).toLowerCase().includes(needle)) found.push(here);
      if (nested(held)) walk(held, here);
    } };
    if (nested(read?.root)) walk(read.root, "");
    return found;
  }, [read]);
  const find = useFind(search), hit = find.hit;
  // What was found opens everything around it.
  useEffect(() => { if (hit) setOpen(was => { const next = new Set(was); for (let at = hit.lastIndexOf("/"); at > 0; at = hit.lastIndexOf("/", at - 1)) next.add(hit.slice(0, at)); return next.size === was.size ? was : next; }); }, [hit]);
  useEffect(() => { const row = hit === undefined ? -1 : rows.findIndex(row => row.way === hit); if (row >= 0) view.show(row); }, [hit, rows]); // eslint-disable-line react-hooks/exhaustive-deps
  if (failed !== undefined) return <div className="flex h-full min-h-0 flex-col"><p role="status" className="shrink-0 border-b border-border px-4 py-2">This is not finished JSON. Here is what the file says.</p><pre className="min-h-0 flex-1 overflow-auto px-4 py-3 font-mono whitespace-pre-wrap [overflow-wrap:anywhere]">{failed.slice(0, 200_000)}</pre></div>;
  if (!read) return <Opening />;
  const toggle = (way: Way) => setOpen(was => { const next = new Set(was); if (!next.delete(way)) next.add(way); return next; });
  const keys = (event: React.KeyboardEvent<HTMLElement>, at: number) => {
    const row = rows[at]!, move = { ArrowDown: at + 1, ArrowUp: at - 1 }[event.key];
    if (event.key === "ArrowRight" && row.inside && !open.has(row.way) || event.key === "ArrowLeft" && open.has(row.way)) toggle(row.way);
    else if (move !== undefined && rows[move]) { view.show(move); const next = rows[move]!.way; requestAnimationFrame(() => view.box.current?.querySelector<HTMLElement>(`[data-way="${CSS.escape(next)}"]`)?.focus()); }
    else return;
    event.preventDefault();
  };
  return <>
    <FileControls>{find.on ? <FindInFile {...find.bar} /> : <>
      {open.size > 0 ? <Button variant="ghost" size="icon-sm" aria-label="Fold everything" title="Fold everything" onClick={() => setOpen(new Set())}><FoldVertical aria-hidden /></Button>
        : <Button variant="ghost" size="icon-sm" aria-label="Open everything" title="Open everything" onClick={() => setOpen(openings(read.root, MOST))}><UnfoldVertical aria-hidden /></Button>}
      <Button variant="ghost" size="icon-sm" aria-label="Find in this file" title="Find in this file" onClick={find.open}><Search aria-hidden /></Button></>}</FileControls>
    <div ref={view.box} role="tree" aria-label={path} className="h-full overflow-auto py-2 font-mono text-[length:var(--type-code,15px)]" onScroll={view.onScroll}>
      <div style={{ height: view.from * height }} />
      {rows.slice(view.from, view.to).map((row, i) => {
        const at = view.from + i, folds = row.inside !== undefined && row.inside > 0, wide = open.has(row.way);
        return <div key={row.way} role="treeitem" data-way={row.way} aria-level={row.depth + 1} aria-expanded={folds ? wide : undefined} aria-setsize={-1} tabIndex={at === view.from || i === 0 || hit === row.way ? 0 : -1}
          className={`flex min-w-0 items-center gap-1.5 pr-4 outline-hidden hover:bg-[var(--ix-hover-bg)] focus-visible:bg-[var(--ix-hover-bg)] ${folds ? "cursor-pointer" : ""} ${hit === row.way ? "bg-[color-mix(in_srgb,var(--accent-text)_18%,var(--files-paper))]" : ""}`}
          style={{ height, paddingInlineStart: 12 + row.depth * 18 }} onClick={() => { if (folds && getSelection()?.isCollapsed !== false) toggle(row.way); }} onKeyDown={event => keys(event, at)}>
          <ChevronRight aria-hidden className={`size-3.5 shrink-0 text-muted-foreground ${folds ? wide ? "rotate-90" : "" : "invisible"}`} />
          {row.name !== "" && <span className={`shrink-0 max-w-[40ch] truncate ${row.place ? "text-muted-foreground tabular-nums" : "font-medium"}`}>{row.name}</span>}
          {row.inside === undefined ? <span title={written(row.value).length > 120 ? written(row.value).slice(0, 2000) : undefined} className={`truncate ${typeof row.value === "string" ? "text-[var(--surface-success-text)]" : "text-[var(--accent-text)]"}`}>{written(row.value)}</span>
            : !wide && <span className="truncate text-muted-foreground">{row.inside ? preview(row.value as object) : Array.isArray(row.value) ? "[]" : "{}"}</span>}
        </div>;
      })}
      <div style={{ height: Math.max(0, rows.length - view.to) * height }} />
    </div>
  </>;
}

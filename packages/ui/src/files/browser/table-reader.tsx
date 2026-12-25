import { Search } from "lucide-react";
import { lazy, useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Button } from "../../primitives/button";
import { fileExtension } from "../file-format";
import { parseCsv } from "../file-preview";
import { FileControls, FindInFile } from "./file-controls";
import { Opening } from "./opening";
import type { ReaderProps } from "./readers";
import { ruler, said, useFind, useRows } from "./rows";
import { RowDetail } from "./table-row";

/** A longer file is read a screenful at a time. */
const WHOLE = 16 << 20;
const LongTableReader = lazy(() => import("./long-table"));
const HEIGHT = 36, WIDEST = 36, SPARE = 30;
/** The few values that can be the widest. Letters differ in width, so not only the longest one. */
const longest = (values: readonly (string | undefined)[]) => {
  const most = values.reduce((most, value) => Math.max(most, value?.length ?? 0), 0);
  return values.filter((value): value is string => value !== undefined && value.length > most - 3).slice(0, 40).map(value => value.slice(0, 200));
};

/** One JSON value on each line. The names they share are the columns, in the order they first appear. */
export function recordRows(lines: readonly string[]): string[][] {
  const names = new Map<string, number>(), rows: string[][] = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    let value: unknown;
    try { value = JSON.parse(line); } catch { value = line; }
    const row: string[] = [];
    for (const [name, cell] of value && typeof value === "object" && !Array.isArray(value) ? Object.entries(value) : [["", value] as const]) {
      if (!names.has(name)) names.set(name, names.size);
      row[names.get(name)!] = said(cell);
    }
    rows.push(row);
  }
  return [[...names.keys()], ...rows];
}

/** Every row as a table, one line each. A press on a row shows all of it under the table. */
export default function TableReader(props: ReaderProps) { return props.file.size > WHOLE ? <LongTableReader {...props} /> : <WholeTable {...props} />; }

function WholeTable({ file, path, place, onPlace }: ReaderProps) {
  const [rows, setRows] = useState<string[][]>(), [failed, setFailed] = useState<unknown>(), [open, setOpen] = useState<number>();
  useEffect(() => {
    let current = true;
    const kind = fileExtension(path);
    file.text().then(text => {
      if (!current) return;
      setRows(kind === "csv" ? parseCsv(text) : kind === "tsv" ? text.replace(/\n+$/, "").split(/\r?\n/).map(row => row.split("\t")) : recordRows(text.split("\n")));
    }).catch((error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file, path]);
  if (failed) throw failed;
  const [, ...body] = useMemo(() => rows ?? [], [rows]);
  // Measured in the table's own letters before it is painted.
  const [tell, measure] = useState<ReturnType<typeof ruler>>(() => (text: string) => text.length * 9);
  useLayoutEffect(() => { if (view.box.current) measure(() => ruler(view.box.current)); }, [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  // Widths come from the whole table, so no column moves as someone scrolls.
  const columns = useMemo(() => {
    const [names = [], ...cells] = rows ?? [], some = cells.length > 4000 ? cells.filter((_, at) => at % Math.ceil(cells.length / 4000) === 0) : cells;
    return names.map((name, at) => ({
      name: name || `Column ${at + 1}`,
      number: some.length > 0 && some.some(row => row[at]) && some.every(row => !row[at] || /^[-+]?[\d.,]+(?:e[-+]?\d+)?%?$/i.test(row[at])),
      wide: Math.min(WIDEST * 9, Math.max(28, tell(name || `Column ${at + 1}`, true), ...longest(some.map(row => row[at])).map(value => tell(value.replace(/\d/g, "0"))))) + SPARE,
    }));
  }, [rows, tell]);
  // Words in the last column take the room that is left. A figure stays beside the others, and the room is empty.
  const rest = columns.at(-1)?.number;
  const search = useCallback((needle: string) => (rows ?? []).slice(1).flatMap((row, line) => { const at = row.findIndex(cell => cell?.toLowerCase().includes(needle)); return at < 0 ? [] : [{ line, at }]; }), [rows]);
  const find = useFind(search), hit = find.hit, view = useRows(body.length, HEIGHT, place, onPlace);
  useEffect(() => { if (hit) { view.show(hit.line); view.box.current?.querySelectorAll("th")[hit.at]?.scrollIntoView({ block: "nearest", inline: "center" }); } }, [hit]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return <Opening />;
  const cell = "truncate border-b border-border px-3 text-left first:left-0 first:pl-4", shown = open === undefined ? undefined : body[open];
  return <div className="flex h-full min-h-0 flex-col">
    <FileControls>{find.on ? <FindInFile {...find.bar} /> : <>
      <span className="px-2 whitespace-nowrap text-muted-foreground tabular-nums @max-[640px]/files:hidden @max-[560px]/bar:hidden">{body.length.toLocaleString()} {body.length === 1 ? "row" : "rows"}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Find in this file" title="Find in this file" onClick={find.open}><Search aria-hidden /></Button></>}</FileControls>
    <div ref={view.box} tabIndex={0} role="region" aria-label={path} className="min-h-0 flex-1 overflow-auto outline-hidden" onScroll={view.onScroll}>
      <table aria-rowcount={body.length + 1} className="min-w-full table-fixed border-separate border-spacing-0 tabular-nums" style={{ width: `${columns.reduce((sum, column) => sum + column.wide, 0)}px` }}>
        <colgroup>{columns.map((column, at) => <col key={at} style={{ width: at === columns.length - 1 && !column.number ? undefined : `min(${column.wide}px, 45vw)` }} />)}{rest && <col />}</colgroup>
        <thead><tr style={{ height: HEIGHT }}>{columns.map(({ name, number }, at) => <th key={at} scope="col" title={name} className={`${cell} sticky top-0 z-[1] bg-card font-semibold first:z-[2] ${number ? "text-right!" : ""}`}>{name}</th>)}{rest && <td aria-hidden className={`${cell} sticky top-0 z-[1] bg-card p-0!`} />}</tr></thead>
        <tbody>
          {view.from > 0 && <tr aria-hidden style={{ height: view.from * HEIGHT }}><td /></tr>}
          {body.slice(view.from, view.to).map((row, i) => { const line = view.from + i; return <tr key={line} aria-rowindex={line + 2} aria-selected={open === line || undefined} style={{ height: HEIGHT }} className="group/row cursor-default" onClick={() => { if (getSelection()?.isCollapsed !== false) setOpen(open === line ? undefined : line); }}>
            {columns.map(({ number }, at) => <td key={at} title={row[at] && row[at].length > WIDEST ? row[at].slice(0, 600) : undefined} className={`${cell} first:sticky ${hit?.line === line && hit.at === at ? "bg-[color-mix(in_srgb,var(--accent-text)_28%,var(--files-paper))]" : open === line ? "bg-[color-mix(in_srgb,var(--accent-text)_14%,var(--files-paper))]" : "bg-card group-hover/row:bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--files-paper))]"} ${number ? "text-right!" : ""}`}>{row[at] ?? ""}</td>)}
            {rest && <td aria-hidden className={`${cell} p-0! ${open === line ? "bg-[color-mix(in_srgb,var(--accent-text)_14%,var(--files-paper))]" : "bg-card group-hover/row:bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--files-paper))]"}`} />}
          </tr>; })}
          {view.to < body.length && <tr aria-hidden style={{ height: (body.length - view.to) * HEIGHT }}><td /></tr>}
        </tbody>
      </table>
    </div>
    {shown && <RowDetail label={`Row ${(open! + 1).toLocaleString()}`} names={columns.map(column => column.name)} cells={shown} />}
  </div>;
}

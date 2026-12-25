import { Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "../../primitives/button";
import { fileExtension } from "../file-format";
import { parseCsv } from "../file-preview";
import { FileControls, FindInFile } from "./file-controls";
import { LineIndex } from "./lines";
import type { ReaderProps } from "./readers";
import { useFind, useRows } from "./rows";

/** A longer file is a table of its first rows, and all of it is in its source view. */
const WHOLE = 16 << 20, MANY = 20_000;
const HEIGHT = 36, WIDEST = 36;
const said = (value: unknown) => value === undefined || value === null ? "" : typeof value === "string" ? value : JSON.stringify(value);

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
export default function TableReader({ file, path, place, onPlace }: ReaderProps) {
  const [rows, setRows] = useState<string[][]>(), [more, setMore] = useState(false), [failed, setFailed] = useState<unknown>(), [open, setOpen] = useState<number>();
  useEffect(() => {
    let current = true;
    const kind = fileExtension(path), whole = file.size <= WHOLE;
    (whole ? file.text() : new LineIndex(file).lines(0, MANY + 1).then(({ rows }) => rows.join("\n"))).then(text => {
      if (!current) return;
      setMore(!whole);
      setRows(kind === "csv" ? parseCsv(text) : kind === "tsv" ? text.replace(/\n+$/, "").split(/\r?\n/).map(row => row.split("\t")) : recordRows(text.split("\n")));
    }).catch((error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file, path]);
  if (failed) throw failed;
  const [head = [], ...body] = useMemo(() => rows ?? [], [rows]);
  // Widths come from the whole table, so no column moves as someone scrolls.
  const columns = useMemo(() => {
    const [names = [], ...cells] = rows ?? [], some = cells.length > 4000 ? cells.filter((_, at) => at % Math.ceil(cells.length / 4000) === 0) : cells;
    return names.map((name, at) => ({
      name: name || `Column ${at + 1}`,
      number: some.length > 0 && some.some(row => row[at]) && some.every(row => !row[at] || /^[-+]?[\d.,]+(?:e[-+]?\d+)?%?$/i.test(row[at])),
      wide: Math.min(WIDEST, Math.max(6, name.length + 1, ...some.map(row => row[at]?.length ?? 0))) + 4,
    }));
  }, [rows]);
  const search = useCallback((needle: string) => (rows ?? []).slice(1).flatMap((row, line) => { const at = row.findIndex(cell => cell?.toLowerCase().includes(needle)); return at < 0 ? [] : [{ line, at }]; }), [rows]);
  const find = useFind(search), hit = find.hit, view = useRows(body.length, HEIGHT, place, onPlace);
  useEffect(() => { if (hit) { view.show(hit.line); view.box.current?.querySelectorAll("th")[hit.at]?.scrollIntoView({ block: "nearest", inline: "center" }); } }, [hit]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!rows) return null;
  const cell = "truncate border-b border-border px-3 text-left first:left-0 first:pl-4", shown = open === undefined ? undefined : body[open];
  return <div className="flex h-full min-h-0 flex-col">
    <FileControls>{find.on ? <FindInFile {...find.bar} /> : <>
      <span className="px-2 whitespace-nowrap text-muted-foreground tabular-nums @max-[640px]/files:hidden">{more ? "First " : ""}{body.length.toLocaleString()} {body.length === 1 ? "row" : "rows"}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Find in this file" title="Find in this file" onClick={find.open}><Search aria-hidden /></Button></>}</FileControls>
    <div ref={view.box} tabIndex={0} role="region" aria-label={path} className="min-h-0 flex-1 overflow-auto outline-hidden" onScroll={view.onScroll}>
      <table aria-rowcount={body.length + 1} className="min-w-full table-fixed border-separate border-spacing-0 tabular-nums" style={{ width: `${columns.reduce((sum, column) => sum + column.wide, 0)}ch` }}>
        <colgroup>{columns.map((column, at) => <col key={at} style={{ width: at === columns.length - 1 ? undefined : `min(${column.wide}ch, 45vw)` }} />)}</colgroup>
        <thead><tr style={{ height: HEIGHT }}>{columns.map(({ name, number }, at) => <th key={at} scope="col" title={name} className={`${cell} sticky top-0 z-[1] bg-card font-semibold first:z-[2] ${number ? "text-right!" : ""}`}>{name}</th>)}</tr></thead>
        <tbody>
          {view.from > 0 && <tr aria-hidden style={{ height: view.from * HEIGHT }}><td /></tr>}
          {body.slice(view.from, view.to).map((row, i) => { const line = view.from + i; return <tr key={line} aria-rowindex={line + 2} aria-selected={open === line || undefined} style={{ height: HEIGHT }} className="group/row cursor-default" onClick={() => { if (getSelection()?.isCollapsed !== false) setOpen(open === line ? undefined : line); }}>
            {columns.map(({ number }, at) => <td key={at} title={row[at] && row[at].length > WIDEST ? row[at].slice(0, 600) : undefined} className={`${cell} first:sticky ${hit?.line === line && hit.at === at ? "bg-[color-mix(in_srgb,var(--accent-text)_28%,var(--files-paper))]" : open === line ? "bg-[color-mix(in_srgb,var(--accent-text)_14%,var(--files-paper))]" : "bg-card group-hover/row:bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--files-paper))]"} ${number ? "text-right!" : ""}`}>{row[at] ?? ""}</td>)}
          </tr>; })}
          {view.to < body.length && <tr aria-hidden style={{ height: (body.length - view.to) * HEIGHT }}><td /></tr>}
        </tbody>
      </table>
    </div>
    {shown && <dl aria-label={`Row ${(open! + 1).toLocaleString()}`} className="grid max-h-[45%] shrink-0 grid-cols-[minmax(6rem,max-content)_minmax(0,1fr)] gap-x-6 gap-y-1.5 overflow-auto border-t border-border px-4 py-3">
      {head.map((_, at) => shown[at] ? <div key={at} className="contents"><dt className="max-w-[24ch] truncate text-muted-foreground">{columns[at]!.name}</dt><dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{shown[at]}</dd></div> : null)}
    </dl>}
  </div>;
}

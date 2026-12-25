import { Search } from "lucide-react";
import { useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Button } from "../../primitives/button";
import { fileExtension } from "../file-format";
import { BarContext, FileControls, FindInFile } from "./file-controls";
import { LongTable } from "./long-rows";
import { Opening } from "./opening";
import type { ReaderProps } from "./readers";
import { RowList, type RowListHandle } from "./row-list";
import { RowDetail } from "./table-row";

const HEIGHT = 36, STEP = 12, PAGE = 128;
/** The room on both sides of a cell, and some to breathe. */
const SPARE = 36;
/** A long file is counted this far ahead on its own. Past it, only when someone goes there or searches. */
const AHEAD = 32 << 20;
const MOST_HITS = 10_000;
const number = /^\s*[-+]?(?:\d[\d,]*\.?\d*|\.\d+)(?:e[-+]?\d+)?%?\s*$/i;

interface Near { base: number; rows: { at: number; cells: string[] }[]; count: number }

/** A table too long to hold. It opens on its first rows, and any other place is read when someone goes there. */
export default function LongTableReader(props: ReaderProps) {
  const { file, path } = props, [table, setTable] = useState<LongTable>(), [failed, setFailed] = useState<unknown>();
  useEffect(() => {
    let current = true;
    const kind = fileExtension(path);
    LongTable.open(file, kind === "csv" ? "," : kind === "tsv" ? "\t" : undefined).then(table => { if (current) setTable(table); }, (error: unknown) => { if (current) setFailed(error); });
    return () => { current = false; };
  }, [file, path]);
  if (failed) throw failed;
  return table ? <Grid key={path} table={table} {...props} /> : <Opening />;
}

/** How wide each text is in this table's own letters. */
function ruler(area: HTMLElement | null) {
  const style = area && getComputedStyle(area), font = style ? `${style.fontSize} ${style.fontFamily}` : "15px sans-serif";
  // Changing a brush's letters is slow, and a table can have a thousand columns.
  const [plain, bold] = ["", "600 "].map(weight => { const brush = document.createElement("canvas").getContext("2d"); if (brush) brush.font = weight + font; return brush; });
  return (text: string, strong?: boolean) => (strong ? bold : plain)?.measureText(text).width ?? text.length * 9;
}

/** Only the cells near the screen exist. */
function Grid({ table, file, path, place, onPlace }: ReaderProps & { table: LongTable }) {
  const list = useRef<RowListHandle>(null), area = useRef<HTMLDivElement>(null), { find: findKey } = useContext(BarContext);
  const [, draw] = useReducer((n: number) => n + 1, 0), [failed, setFailed] = useState<unknown>();
  const [side, setSide] = useState({ left: 0, right: STEP * 2 }), [open, setOpen] = useState<{ row: number; cells: string[] }>();
  const { columns, done } = table;

  // Count on in the background until the file ends or there is enough ahead of the reader.
  const far = useRef(false), running = useRef(false), live = useRef(true);
  const run = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    let last = 0;
    try {
      while (live.current && !table.done && (far.current || table.at < AHEAD)) {
        await table.advance();
        if (performance.now() - last > 200) { last = performance.now(); draw(); }
        // Scrolling and typing go first.
        await new Promise(next => setTimeout(next));
      }
    } catch (error) { if (live.current) setFailed(error); } finally { running.current = false; if (live.current) draw(); }
  }, [table]);
  const finish = useCallback(() => { far.current = true; void run(); }, [run]);
  useEffect(() => { live.current = true; void run(); return () => { live.current = false; }; }, [run]);

  // Rows by number, read a page at a time as they come near the screen.
  const pages = useRef(new Map<number, { rows?: string[][]; asked: number }>());
  const want = useCallback((from: number, to: number) => {
    const held = pages.current;
    for (let page = Math.floor(from / PAGE); page * PAGE < Math.min(to, table.count); page++) {
      const upTo = Math.min(table.count, (page + 1) * PAGE), known = held.get(page);
      if (known && known.asked >= upTo) continue;
      held.delete(page);
      held.set(page, { rows: known?.rows, asked: upTo });
      table.read(page * PAGE, upTo).then(rows => {
        const now = held.get(page);
        // The file grew while these were read. They still show until the longer page comes.
        if (now && rows.length >= (now.rows?.length ?? 0)) { now.rows = rows; draw(); }
      }, () => { held.delete(page); });
      if (held.size > 40) held.delete(held.keys().next().value!);
    }
  }, [table]);

  // Any place in the file before it is counted. Its length is a guess from the counted part, and rows near a byte stand in for rows by
  // number. Once the count is done the same row goes back under the reader.
  const [ahead, setAhead] = useState<Near>(), asking = useRef(false);
  const count = ahead ? ahead.count : done || !table.at ? table.count : Math.round(table.count / table.at * file.size);
  /** Takes the person to a row. Whatever was on its way to another one gives up. */
  const turn = useRef(0);
  const goTo = useCallback((row: number, where?: "middle" | "top" | "end") => { turn.current++; list.current?.show(row, where); }, []);
  const state = useRef({ count, ahead });
  state.current = { count, ahead };
  /** False when these rows are counted, and can be asked for by number. */
  const beyond = useCallback((from: number, to: number) => {
    const { count, ahead } = state.current;
    if (to <= table.count || table.done) return false;
    if (asking.current || ahead && from >= ahead.base && to <= ahead.base + ahead.rows.length) return true;
    asking.current = true;
    finish();
    const last = to >= count, middle = Math.round((from + to) / 2), at = last ? file.size : Math.round(middle / count * file.size);
    void table.near(at, Math.min(3000, Math.ceil(60_000 / Math.max(1, table.columns.length)))).then(rows => {
      if (table.done) { draw(); return; }
      const inside = rows.findIndex(row => row.at >= at);
      setAhead({ rows, count, base: last ? count - rows.length : Math.max(0, middle - Math.max(0, inside)) });
    }, (error: unknown) => { if (live.current) setFailed(error); }).finally(() => { asking.current = false; });
    return true;
  }, [table, file, finish]);
  useEffect(() => {
    if (!done || !ahead) return;
    // Someone who went to the end is still at the end. Anyone else keeps the row at the top of the screen.
    const end = list.current?.atEnd(), top = list.current?.top() ?? 0, row = ahead.rows[top - ahead.base], mine = turn.current;
    void (row && !end ? table.rowAt(row.at) : Promise.resolve(Math.min(end ? Infinity : top, table.count - 1))).then(exact => {
      setAhead(undefined);
      requestAnimationFrame(() => { if (turn.current === mine) goTo(exact, end ? "end" : "top"); });
    }, () => setAhead(undefined));
  }, [done, ahead, table, goTo]);
  const rowOf = (index: number) => ahead ? ahead.rows[index - ahead.base]?.cells : pages.current.get(Math.floor(index / PAGE))?.rows?.[index % PAGE];

  const seen = useRef({ from: 0, to: 0 });
  const onWindow = useCallback((from: number, to: number) => { seen.current = { from, to }; if (!beyond(from, to)) want(from, to); }, [want, beyond]);
  // Rows counted since are now asked for by number.
  const counted = table.count;
  useEffect(() => { const { from, to } = seen.current; if (to && !beyond(from, to)) want(from, to); }, [counted, columns, ahead, want, beyond]);
  // Where they were last time, once that row is counted, for someone who has not gone anywhere since.
  const last = useRef(Math.floor(place / HEIGHT));
  useEffect(() => {
    const row = last.current;
    if (!row || row >= counted) return;
    last.current = 0;
    if (!turn.current && !list.current?.top()) goTo(row, "top");
  }, [counted, goTo]);

  // Widths come from what the first rows say, so a column of flags is narrow and a column of notes is not.
  const sample = pages.current.get(0)?.rows?.length ? pages.current.get(0)!.rows!.slice(0, 60) : undefined, sampled = Boolean(sample);
  const { usual, numbers, figure } = useMemo(() => {
    const wide = ruler(area.current), // Figures in a table are all as wide as the widest one.
      figure = Math.max(...[..."0123456789"].map(digit => wide(digit))), rows = sample ?? [];
    const numbers = columns.map((_, i) => rows.some(row => row[i]) && rows.every(row => !row[i] || number.test(row[i])));
    const usual = columns.map((name, i) => {
      const cells = i < 400 ? rows.map(row => (row[i] ?? "").slice(0, 60)) : ["00000000"], most = Math.max(0, ...cells.map(cell => cell.length));
      // Every figure in a column of numbers is as wide as the next. Words of one length are not.
      const widest = numbers[i] ? most * figure : Math.max(0, ...cells.filter(cell => cell.length > most - 2).slice(0, 5).map(cell => wide(cell)));
      return Math.ceil(Math.min(360, Math.max(64, Math.max(wide(name.slice(0, 60), true), widest) + SPARE)));
    });
    return { usual, numbers, figure };
  }, [columns, sampled]); // eslint-disable-line react-hooks/exhaustive-deps
  // Numbers grow down a long table. A number cut short is a different number, so its column grows with it.
  const longest = useRef<Record<number, number>>({});
  for (let index = seen.current.from; index < seen.current.to; index++) rowOf(index)?.forEach((cell, i) => { if (numbers[i] && cell.length > (longest.current[i] ?? 0)) longest.current[i] = cell.length; });
  const widths = usual.map((width, i) => Math.max(width, Math.min(360, Math.ceil((longest.current[i] ?? 0) * figure + SPARE)))), starts = [0];
  for (const width of widths) starts.push(starts.at(-1)! + width);
  const gutter = Math.ceil(Math.max(3, count.toLocaleString().length) * figure + 28), total = starts.at(-1)! + gutter;
  const places = useRef(starts);
  places.current = starts;
  const placed = useRef(onPlace);
  placed.current = onPlace;
  const onScrollX = useCallback((x: number, width: number) => {
    const starts = places.current, many = starts.length - 1;
    const find = (px: number) => { let low = 0, high = many; while (low < high) { const middle = (low + high) >> 1; if (starts[middle + 1]! <= px) low = middle + 1; else high = middle; } return low; };
    const left = Math.max(0, Math.floor((find(x) - 2) / STEP) * STEP), right = Math.min(many, Math.ceil((find(x + width) + 3) / STEP) * STEP);
    setSide(now => now.left === left && now.right === right ? now : { left, right });
    if (list.current) placed.current(list.current.top() * HEIGHT);
  }, []);

  // Find reads the whole file once for each search and holds only the numbers of the rows.
  const [words, setWords] = useState<string>(), [found, setFound] = useState({ hits: [] as number[], total: 0, at: 0, done: true }), [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null), needle = words?.trim().toLowerCase() ?? "";
  useEffect(() => { findKey.current = () => { setWords(known => known ?? ""); input.current?.select(); }; return () => { findKey.current = undefined; }; }, [findKey]);
  useEffect(() => {
    setFound({ hits: [], total: 0, at: 0, done: !needle });
    setAt(0);
    if (!needle) return;
    let current = true;
    const wait = setTimeout(async () => {
      let hits: number[] = [], last = performance.now(), fresh = 0;
      const tell = (at: number, done: boolean) => { const more = hits, many = fresh; hits = []; fresh = 0; last = performance.now(); setFound(now => ({ hits: more.length && now.hits.length < MOST_HITS ? now.hits.concat(more) : now.hits, total: now.total + many, at, done })); };
      finish();
      try {
        for await (const part of table.search(needle)) {
          if (!current) return;
          for (const row of part.rows) hits.push(row);
          fresh += part.rows.length;
          if (performance.now() - last > 200) { tell(part.at, false); await new Promise(next => setTimeout(next)); }
        }
        if (current) tell(file.size, true);
      } catch (error) { if (current) setFailed(error); }
    }, 160);
    return () => { current = false; clearTimeout(wait); };
  }, [table, needle, file, finish]);
  const index = Math.min(at, Math.max(0, found.hits.length - 1)), hit = found.hits[index], many = found.hits.length;
  useEffect(() => {
    if (hit === undefined) return;
    let current = true;
    setAhead(undefined);
    goTo(hit);
    // The words can stand in a column that is off to the side.
    void table.read(hit, hit + 1).then(([row]) => {
      const at = row?.findIndex(cell => cell.toLowerCase().includes(needle)) ?? -1, element = list.current?.element, starts = places.current;
      if (!current || at < 0 || !element) return;
      const from = starts[at]!, to = starts[at + 1]!, room = element.clientWidth - gutter;
      if (from < element.scrollLeft || to > element.scrollLeft + room) element.scrollLeft = Math.max(0, from - room / 3);
    }, () => undefined);
    return () => { current = false; };
  }, [hit, table]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (by: number) => setAt((index + by + many) % Math.max(1, many));

  if (failed) throw failed;
  const right = Math.min(side.right, columns.length), shown = columns.slice(side.left, right);
  const cell = "shrink-0 truncate px-3", paper = (share: number) => `color-mix(in srgb, var(--accent-text) ${share}%, var(--files-paper))`;
  const line = (values: readonly (string | undefined)[], role: string, here = false) => <>
    <span aria-hidden className="shrink-0" style={{ width: starts[side.left] }} />
    {shown.map((_, i) => {
      const at = side.left + i, value = values[i], holds = needle && role === "cell" && value?.toLowerCase().includes(needle);
      return <span key={at} role={role} aria-colindex={at + 2} className={`${cell} leading-[35px] ${numbers[at] ? "text-right" : ""}`} title={value && value.length > 36 ? value.slice(0, 600) : undefined}
        style={{ width: widths[at], flexGrow: at === columns.length - 1 ? 1 : undefined, background: holds ? paper(here ? 28 : 14) : undefined }}>{value}</span>;
    })}
  </>;
  return <div ref={area} className="flex h-full min-h-0 flex-col tabular-nums" onKeyDown={event => {
    if (event.target !== list.current?.element || event.altKey || event.ctrlKey || event.metaKey || event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    if (event.key === "End") goTo(count - 1, "end"); else { setAhead(undefined); goTo(0, "top"); }
  }}>
    <FileControls>{words !== undefined ? <FindInFile inputRef={input} words={words} onWords={setWords} count={found.total} at={many ? index : undefined} busy={needle && !found.done ? `${Math.round(found.at / file.size * 100)}%` : undefined}
      onNext={() => go(1)} onPrevious={() => go(-1)} onClose={() => { setWords(undefined); list.current?.element?.focus(); }} /> : <>
      <span role="status" className="px-2 whitespace-nowrap text-muted-foreground @max-[640px]/files:hidden @max-[560px]/bar:hidden">{done ? count.toLocaleString() : `About ${Number(count.toPrecision(2)).toLocaleString()}`} {count === 1 ? "row" : "rows"}</span>
      <Button variant="ghost" size="icon-sm" aria-label="Find in this file" title="Find in this file" onClick={() => setWords("")}><Search aria-hidden /></Button></>}</FileControls>
    <RowList handle={list} role="table" label={path} count={count} estimate={HEIGHT} width={total} onWindow={onWindow} onScrollX={onScrollX} className="flex-1"
      header={<div role="row" className="sticky top-0 z-[2] flex min-w-full border-b border-border bg-card font-semibold" style={{ width: total, height: HEIGHT }}>
        <span aria-hidden className="sticky left-0 z-[1] shrink-0 bg-card" style={{ width: gutter }} />{line(shown, "columnheader")}</div>}
      row={index => {
        const cells = rowOf(index), picked = open?.row === index;
        return <div key={index} role="row" aria-rowindex={index + 2} aria-selected={picked || undefined} style={{ height: HEIGHT, background: picked ? paper(14) : undefined }}
          className="group/row flex min-w-full cursor-default border-b border-border bg-card hover:bg-[color-mix(in_srgb,var(--accent-text)_6%,var(--files-paper))]"
          onClick={() => { if (cells && getSelection()?.isCollapsed !== false) setOpen(picked ? undefined : { row: index, cells }); }}>
          <span role="rowheader" className="sticky left-0 shrink-0 truncate bg-card pr-3 pl-4 text-right leading-[35px] text-muted-foreground select-none" style={{ width: gutter }}>{ahead ? "" : (index + 1).toLocaleString()}</span>
          {line(cells?.slice(side.left, right) ?? [], "cell", index === hit)}
        </div>;
      }} />
    {open && <RowDetail label={ahead ? "Row" : `Row ${(open.row + 1).toLocaleString()}`} names={columns} cells={open.cells} />}
  </div>;
}

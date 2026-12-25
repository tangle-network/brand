import { Search } from "lucide-react";
import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from "react";
import { Button } from "../../primitives/button";
import { formatBytes } from "../../utils/format";
import { BarContext, FileControls, FindInFile, GoToLine, useWrap } from "./file-controls";
import { LineIndex, type TextHit } from "./lines";
import type { ReaderProps } from "./readers";

const LINE = 22;
const BLOCK = 128;
/** Browsers stop scrolling somewhere past this many pixels, so a longer file's scrollbar is a map of it. */
const TALLEST = 8_000_000;
const MOST_HITS = 100_000;

/** A text file of any size. It is read a megabyte at a time around the lines in sight and is never held whole. */
export default function LongReader({ file, path, target, place, onPlace, onLines, tail }: ReaderProps) {
  const index = useMemo(() => new LineIndex(file), [file]);
  const [, draw] = useReducer((n: number) => n + 1, 0);
  const [failed, setFailed] = useState<unknown>();
  const { find, line: lineKey } = useContext(BarContext);
  const [wrap, wrapButton] = useWrap();
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null);
  /** The first line in sight, from 0, and how far it is scrolled under the top edge. */
  const top = useRef({ line: Math.floor(place / LINE), px: place % LINE });
  const native = useRef(0), settle = useRef<ReturnType<typeof setTimeout>>(undefined), wanted = useRef<{ line: number; near?: number }>(undefined);
  const goNow = useRef<(line: number, near?: number) => void>(() => undefined);
  const [high, setHigh] = useState(800);
  const blocks = useRef(new Map<number, { rows: string[]; exact: boolean } | "reading">());
  const widest = useRef(0);
  const [lines, setLines] = useState<{ from: number; to: number } | null>(null);

  const count = index.count, total = count * LINE + 40, tall = Math.min(TALLEST, total);
  const fit = Math.ceil(high / LINE) + 1;
  const mapped = useCallback(() => { const span = Math.max(1, tall - high), all = Math.max(1, total - high); return { toNative: (y: number) => y / all * span, toLine: (y: number) => y / span * all }; }, [tall, total, high]);

  // Counting starts at once and the file can be read while it goes on.
  useEffect(() => {
    const stop = new AbortController();
    blocks.current.clear();
    index.build(stop.signal, () => {
      if (index.done) for (const [key, block] of blocks.current) if (block !== "reading" && !block.exact) blocks.current.delete(key);
      if (wanted.current !== undefined && (index.done || index.readTo >= file.size || wanted.current.line < index.count * index.readTo / file.size)) { const { line, near } = wanted.current; wanted.current = undefined; goNow.current(line, near); }
      draw();
    }).catch((error: unknown) => { if (!stop.signal.aborted) setFailed(error); });
    return () => stop.abort();
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const watch = new ResizeObserver(() => setHigh(element.clientHeight || 800));
    watch.observe(element);
    return () => watch.disconnect();
  }, []);

  const need = (block: number) => {
    const held = blocks.current.get(block);
    if (held) { blocks.current.delete(block); blocks.current.set(block, held); return held === "reading" ? undefined : held; }
    blocks.current.set(block, "reading");
    index.lines(block * BLOCK, BLOCK).then(({ rows, exact }) => {
      if (blocks.current.get(block) !== "reading") return;
      for (const row of rows) widest.current = Math.max(widest.current, row.length);
      blocks.current.set(block, { rows, exact });
      while (blocks.current.size > 40) blocks.current.delete(blocks.current.keys().next().value!);
      draw();
    }, (error: unknown) => { blocks.current.delete(block); setFailed(error); });
    return undefined;
  };
  const row = (line: number) => { const block = need(Math.floor(line / BLOCK)); return block && { text: block.rows[line % BLOCK], exact: block.exact }; };

  const place_ = () => { const y = top.current.line * LINE + top.current.px; onPlace(y); return y; };
  const settleScroll = useCallback(() => {
    const element = box.current;
    if (!element) return;
    const at = Math.round(mapped().toNative(top.current.line * LINE + top.current.px));
    native.current = at;
    if (Math.abs(element.scrollTop - at) > 1) element.scrollTop = at;
    native.current = element.scrollTop;
  }, [mapped]);
  const go = (line: number, near = 0.35) => {
    if (!index.done && line > index.count * index.readTo / file.size) { wanted.current = { line, near }; draw(); return; }
    // A line that was still being looked for is no longer where they want to be.
    wanted.current = undefined;
    const last = Math.max(0, index.count - 1);
    top.current = { line: Math.max(0, Math.min(line, last) - Math.floor(fit * near)), px: 0 };
    place_(); settleScroll(); draw();
  };
  goNow.current = go;
  const move = (by: number) => {
    const at = top.current;
    let { line } = at, px = at.px + by;
    const height = (which: number) => wrap ? stage.current?.querySelector<HTMLElement>(`[data-line="${which}"]`)?.offsetHeight ?? LINE : LINE;
    for (let own = height(line); px >= own && line < count - 1; own = height(line)) { px -= own; line++; }
    while (px < 0 && line > 0) { line--; px += height(line); }
    const last = Math.max(0, count - Math.floor((high - 40) / LINE));
    if (!wrap && line >= last) { line = last; px = 0; }
    top.current = { line, px: line === 0 ? Math.max(0, px) : px };
  };

  const onScroll = () => {
    const element = box.current!;
    const by = element.scrollTop - native.current;
    if (!by) return;
    wanted.current = undefined;
    native.current = element.scrollTop;
    // A nudge moves the text by what the hand moved. A drag of the bar goes to that part of the file.
    if (Math.abs(by) < high * 1.5 || total <= TALLEST && !wrap) {
      if (total <= TALLEST && !wrap) top.current = { line: Math.floor(element.scrollTop / LINE), px: element.scrollTop % LINE };
      else move(by);
    } else { const y = mapped().toLine(element.scrollTop); top.current = { line: Math.floor(y / LINE), px: y % LINE }; }
    if (element.scrollTop <= 0) top.current = { line: 0, px: 0 };
    place_(); draw();
    clearTimeout(settle.current);
    settle.current = setTimeout(settleScroll, 160);
  };
  useEffect(() => () => clearTimeout(settle.current), []);
  // The map changes as the file is counted; what is being read stays where it is.
  useLayoutEffect(settleScroll, [settleScroll]);

  useEffect(() => { if (target) { go(target.line - 1, tail ? 0.8 : 0.35); if (!tail) setLines({ from: target.line, to: target.line }); } }, [target]); // eslint-disable-line react-hooks/exhaustive-deps

  // Find.
  const [words, setWords] = useState<string>(), [going, setGoing] = useState(false);
  const hits = useRef<TextHit[]>([]), [seek, setSeek] = useState<{ readTo: number; at?: number }>({ readTo: 0 });
  useEffect(() => {
    find.current = () => setWords(known => known ?? "");
    lineKey.current = () => setGoing(true);
    return () => { find.current = undefined; lineKey.current = undefined; };
  }, [find, lineKey]);
  useEffect(() => {
    hits.current = [];
    setSeek({ readTo: 0 });
    if (!words) return;
    const stop = new AbortController(), here = top.current.line;
    let landed = false;
    const wait = setTimeout(() => {
      index.search(words, stop.signal, (found, readTo) => {
        if (hits.current.length < MOST_HITS) for (const hit of found) hits.current.push(hit);
        // The first match at or after what is on the screen, as it is found.
        const next = landed ? -1 : hits.current.findIndex(hit => hit.line >= here);
        if (next >= 0) { landed = true; setSeek({ readTo, at: next }); goNow.current(hits.current[next]!.line); }
        else if (!landed && readTo >= file.size && hits.current.length) { landed = true; setSeek({ readTo, at: 0 }); goNow.current(hits.current[0]!.line); }
        else setSeek(known => ({ ...known, readTo }));
      }).catch((error: unknown) => { if (!stop.signal.aborted) setFailed(error); });
    }, 160);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [words, index]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = (by: number) => {
    const { length } = hits.current;
    if (!length) return;
    const at = ((seek.at ?? (by > 0 ? -1 : 0)) + by + length) % length;
    setSeek({ ...seek, at });
    go(hits.current[at]!.line);
  };

  if (failed) throw failed;
  const first = top.current.line, above = wrap ? 6 : 0;
  const drawn: number[] = [];
  for (let line = Math.max(0, first - above); line < Math.min(count, first + fit); line++) drawn.push(line);
  need(Math.floor((first + fit * 2) / BLOCK));
  if (first > 0) need(Math.floor(Math.max(0, first - fit) / BLOCK));
  const digits = Math.max(4, String(count).length), current = seek.at === undefined ? undefined : hits.current[seek.at];
  const pick = (line: number, more: boolean) => {
    const next = more && lines ? { from: Math.min(lines.from, line), to: Math.max(lines.to, line) } : lines?.from === line && lines.to === line ? null : { from: line, to: line };
    setLines(next); onLines?.(next);
  };
  const one = (line: number) => {
    const known = row(line), number = line + 1;
    return <div key={line} data-line={line} className="flex min-w-full data-[picked=true]:bg-[var(--ix-sel-bg)]" data-picked={lines !== null && number >= lines.from && number <= lines.to} style={{ minHeight: LINE }}>
      <span onClick={event => pick(number, event.shiftKey)} className="sticky left-0 z-[1] shrink-0 cursor-pointer select-none bg-card pr-4 pl-4 text-right text-[var(--code-dim)] tabular-nums" style={{ width: `calc(${digits}ch + 2rem)` }}>{known?.exact === false ? "" : number}</span>
      <span className={wrap ? "min-w-0 flex-1 whitespace-pre-wrap pr-6 [overflow-wrap:anywhere]" : "whitespace-pre pr-6"}>{known?.text === undefined ? "" : words ? marked(known.text, words, current?.line === line ? hits.current.slice(0, seek.at! + 1).filter(hit => hit.line === line).length - 1 : -1) : known.text || " "}</span>
    </div>;
  };
  const counting = !index.done ? `Counting lines, ${Math.round(index.readTo / file.size * 100)}%` : undefined;
  return <div className="flex h-full flex-col">
    <FileControls>
      {going ? <GoToLine lines={index.done ? count : undefined} onGo={line => { go(line - 1); setLines({ from: line, to: line }); }} onClose={() => setGoing(false)} />
        : words !== undefined ? <FindInFile words={words} onWords={setWords} count={hits.current.length} at={seek.at} busy={words && seek.readTo < file.size ? `${Math.round(seek.readTo / file.size * 100)}%` : undefined}
          onNext={() => step(1)} onPrevious={() => step(-1)} onClose={() => { setWords(undefined); box.current?.focus(); }} />
        : <>
          <span role="status" className="px-2 whitespace-nowrap text-muted-foreground tabular-nums @max-[640px]/files:hidden">{wanted.current !== undefined ? wanted.current.line === Infinity ? "Finding the end" : `Finding line ${(wanted.current.line + 1).toLocaleString()}` : counting ?? `${count.toLocaleString()} lines, ${formatBytes(file.size)}`}</span>
          <Button variant="ghost" size="icon-sm" aria-label="Find in this file" title="Find in this file" onClick={() => setWords("")}><Search aria-hidden /></Button>{wrapButton}</>}
    </FileControls>
    <div ref={box} tabIndex={0} role="region" aria-label={path} onScroll={onScroll} className="files-long relative min-h-0 flex-1 overflow-auto bg-card font-mono text-[length:var(--files-code,15px)] text-[var(--code-text)] outline-hidden [overflow-anchor:none]"
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        const by = { ArrowDown: LINE, ArrowUp: -LINE, PageDown: high - LINE * 2, PageUp: LINE * 2 - high, " ": event.shiftKey ? LINE * 2 - high : high - LINE * 2 }[event.key];
        if (event.key === "Home") go(0, 0); else if (event.key === "End") go(Infinity, 0.95); else if (by) { move(by); place_(); settleScroll(); draw(); } else return;
        event.preventDefault();
      }}>
      <div aria-hidden style={{ height: tall, position: "absolute", width: 1 }} />
      <div className="sticky top-0 h-0" style={{ width: wrap ? "100%" : `max(100%, calc(${Math.min(widest.current, 20_000) + digits}ch + 5rem))` } as CSSProperties}>
        <div ref={stage} className="relative" style={{ lineHeight: `${LINE}px`, transform: `translateY(${10 * (first === 0 ? 1 : 0) - top.current.px}px)` }}>
          <div className="absolute bottom-full w-full">{drawn.filter(line => line < first).map(one)}</div>
          {drawn.filter(line => line >= first).map(one)}
        </div>
      </div>
    </div>
  </div>;
}

/** A line with the words someone looks for marked, and the one they are at marked more. */
function marked(text: string, words: string, current: number) {
  const out: (string | React.JSX.Element)[] = [], low = text.toLowerCase(), needle = words.toLowerCase();
  let from = 0, n = 0;
  for (let at = low.indexOf(needle); at >= 0 && n < 200; at = low.indexOf(needle, from), n++) {
    out.push(text.slice(from, at), <mark key={at} className={n === current ? "rounded-[3px] bg-[var(--accent-text)] text-card" : "rounded-[3px] bg-[color-mix(in_srgb,var(--accent-text)_28%,transparent)] text-inherit"}>{text.slice(at, at + words.length)}</mark>);
    from = at + words.length;
  }
  out.push(text.slice(from));
  return out;
}

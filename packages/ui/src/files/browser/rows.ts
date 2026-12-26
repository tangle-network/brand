import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";
import { BarContext } from "./file-controls";

const OVER = 12;
/** What a cell says. */
export const said = (value: unknown) => value === undefined || value === null ? "" : typeof value === "string" ? value : JSON.stringify(value);
/** Which rows of one height are in sight, for a table or a tree that is too long to draw whole. */
export function useRows(count: number, height: number, place: number, onPlace: (top: number) => void) {
  const box = useRef<HTMLDivElement>(null), start = useRef(place);
  const [seen, setSeen] = useState({ top: place, high: 900, wide: 0 });
  const look = useCallback(() => { const at = box.current; if (at) setSeen(was => was.top === at.scrollTop && was.high === at.clientHeight && was.wide === at.clientWidth ? was : { top: at.scrollTop, high: at.clientHeight, wide: at.clientWidth }); }, []);
  useLayoutEffect(() => { if (box.current && count) box.current.scrollTop = start.current; look(); }, [Boolean(count), look]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const watch = new ResizeObserver(look); if (box.current) watch.observe(box.current); return () => watch.disconnect(); }, [Boolean(count), look]); // eslint-disable-line react-hooks/exhaustive-deps
  const from = Math.max(0, Math.min(count, Math.floor(seen.top / height)) - OVER), to = Math.min(count, Math.ceil((seen.top + seen.high) / height) + OVER);
  const show = useCallback((row: number) => { const at = box.current; if (at && (row * height < at.scrollTop + height * 2 || (row + 2) * height > at.scrollTop + at.clientHeight)) at.scrollTop = Math.max(0, row * height - at.clientHeight / 2); }, [height]);
  return { box, from, to, wide: seen.wide, show, onScroll: () => { look(); if (box.current) onPlace(box.current.scrollTop); } };
}

/** Find over things already in memory. The bar's own key opens it, and the arrows go through what it found. */
export function useFind<T>(search: (needle: string) => T[]) {
  const { find } = useContext(BarContext);
  const [on, setOn] = useState(false), [words, setWords] = useState(""), [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { find.current = () => { setOn(true); input.current?.select(); }; return () => { find.current = undefined; }; }, [find]);
  const needle = on ? words.trim().toLowerCase() : "", hits = useMemo(() => needle ? search(needle) : [], [needle, search]);
  const index = Math.min(at, Math.max(0, hits.length - 1)), go = (by: number) => setAt((index + by + hits.length) % Math.max(1, hits.length));
  return { on, open: () => setOn(true), needle, hit: hits[index] as T | undefined,
    bar: { inputRef: input, words, onWords: (next: string) => { setWords(next); setAt(0); }, count: hits.length, at: index, onNext: () => go(1), onPrevious: () => go(-1), onClose: () => { setOn(false); setWords(""); } } };
}

const LETTERS = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)), MOST = 4000;
/** How wide text is as the table in `area` draws it: with its spacing, its figures of one width, and bold for a heading. */
export function ruler(area: HTMLElement | null) {
  const guess = (text: string, _strong?: boolean) => text.length * 9;
  if (!area) return guess;
  // A canvas knows neither the figures nor the letter forms a page asks for, so each letter is drawn here once.
  const probe = document.createElement("div");
  probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font-variant-numeric:tabular-nums";
  for (const weight of ["inherit", "600"]) for (const letter of LETTERS) {
    const drawn = document.createElement("span");
    drawn.style.fontWeight = weight;
    drawn.textContent = letter;
    probe.append(drawn);
  }
  area.append(probe);
  const scale = probe.getBoundingClientRect().width / probe.offsetWidth, all = Array.from(probe.children, drawn => drawn.getBoundingClientRect().width / scale), style = getComputedStyle(area), font = `${style.fontSize} ${style.fontFamily}`;
  probe.remove();
  if (!(scale > 0)) return guess;
  const [plain, bold] = [style.fontWeight, "600"].map((weight, at) => {
    const known = all.slice(at * LETTERS.length, (at + 1) * LETTERS.length), others = new Map<number, number>();
    let brush: CanvasRenderingContext2D | null | undefined;
    // Letters of other scripts are too many to draw. Their figures and forms are not the ones that change.
    const other = (code: number) => {
      if (code < 32) return known[0]!;
      let wide = others.get(code);
      if (wide === undefined) {
        if (brush === undefined) { brush = document.createElement("canvas").getContext("2d"); if (brush) brush.font = `${weight} ${font}`; }
        others.set(code, wide = brush?.measureText(String.fromCodePoint(code)).width ?? 15);
      }
      return wide;
    };
    return (text: string) => {
      let wide = 0;
      for (let i = 0; i < text.length && wide < MOST; i++) {
        const code = text.codePointAt(i)!;
        wide += known[code - 32] ?? other(code);
        if (code > 0xffff) i++;
      }
      return wide;
    };
  });
  return (text: string, strong?: boolean) => (strong ? bold : plain)!(text);
}

/** Counts up when a font arrives late, so that what was measured before is measured again. */
export function useFonts() {
  const [times, more] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { const fonts = document.fonts as FontFaceSet | undefined; fonts?.addEventListener("loadingdone", more); return () => fonts?.removeEventListener("loadingdone", more); }, []);
  return times;
}

/** The columns in `room`. Free width goes to columns that would be cut, those that lack least first, and then to all of them. So
 * nothing is cut before the table is full. `whole` is what a column needs to show everything. */
export function fill(widths: readonly number[], whole: readonly number[], room: number): readonly number[] {
  const sum = (all: readonly number[]) => all.reduce((sum, wide) => sum + wide, 0), lack = widths.map((wide, at) => Math.max(0, whole[at]! - wide));
  let free = room - sum(widths);
  if (!(free > 0)) return widths;
  const wide = [...widths], short = lack.map((_, at) => at).filter(at => lack[at]).sort((a, b) => lack[a]! - lack[b]!);
  short.forEach((at, i) => { const more = Math.min(lack[at]!, free / (short.length - i)); wide[at]! += more; free -= more; });
  const grow = room / sum(wide);
  return wide.map(each => each * grow);
}

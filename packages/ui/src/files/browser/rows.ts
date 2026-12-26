import { useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { BarContext } from "./file-controls";

const OVER = 12;
/** What a cell says. */
export const said = (value: unknown) => value === undefined || value === null ? "" : typeof value === "string" ? value : JSON.stringify(value);
/** Which rows of one height are in sight, for a table or a tree that is too long to draw whole. */
export function useRows(count: number, height: number, place: number, onPlace: (top: number) => void) {
  const box = useRef<HTMLDivElement>(null), start = useRef(place);
  const [seen, setSeen] = useState({ top: place, high: 900 });
  const look = useCallback(() => { const at = box.current; if (at) setSeen(was => was.top === at.scrollTop && was.high === at.clientHeight ? was : { top: at.scrollTop, high: at.clientHeight }); }, []);
  useLayoutEffect(() => { if (box.current && count) box.current.scrollTop = start.current; look(); }, [Boolean(count), look]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const watch = new ResizeObserver(look); if (box.current) watch.observe(box.current); return () => watch.disconnect(); }, [look]);
  const from = Math.max(0, Math.min(count, Math.floor(seen.top / height)) - OVER), to = Math.min(count, Math.ceil((seen.top + seen.high) / height) + OVER);
  const show = useCallback((row: number) => { const at = box.current; if (at && (row * height < at.scrollTop + height * 2 || (row + 2) * height > at.scrollTop + at.clientHeight)) at.scrollTop = Math.max(0, row * height - at.clientHeight / 2); }, [height]);
  return { box, from, to, show, onScroll: () => { look(); if (box.current) onPlace(box.current.scrollTop); } };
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

/** How wide each text is in this table's own letters. */
export function ruler(area: HTMLElement | null) {
  const style = area && getComputedStyle(area), font = style ? `${style.fontSize} ${style.fontFamily}` : "15px sans-serif";
  // Changing a brush's letters is slow, and a table can have a thousand columns.
  const [plain, bold] = ["", "600 "].map(weight => { const brush = document.createElement("canvas").getContext("2d"); if (brush) brush.font = weight + font; return brush; });
  return (text: string, strong?: boolean) => (strong ? bold : plain)?.measureText(text).width ?? text.length * 9;
}

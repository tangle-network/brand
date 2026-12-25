import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { focusRingInset } from "../../lib/focus";
import { cn } from "../../lib/utils";

/** Firefox stops drawing an element at about 17 million pixels. A longer list scrolls in proportion. */
const TALLEST = 12_000_000;

export interface RowListHandle {
  /** `end` is the foot of the list, whatever row it is asked with. */
  show: (row: number, where?: "middle" | "top" | "end") => void;
  top: () => number; atEnd: () => boolean; element: HTMLDivElement | null;
}

/** Draws only the rows near the screen, whatever their height. A small scroll is the browser's own; a jump lands by proportion. */
export function RowList({ count, estimate, row, onWindow, handle, header, label, className, onScrollX, width, role = "group" }: {
  count: number;
  /** A usual row, in pixels. */
  estimate: number;
  row: (index: number) => ReactNode;
  onWindow?: (from: number, to: number) => void;
  handle?: Ref<RowListHandle>;
  header?: ReactNode;
  label: string;
  className?: string;
  onScrollX?: (left: number, width: number) => void;
  width?: number;
  role?: string;
}) {
  const scroller = useRef<HTMLDivElement>(null), sizer = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(() => ({ from: 0, to: Math.min(count, Math.ceil(1000 / estimate) + 2), added: 0 }));
  // Rows that are chosen and not on the page yet. Until they are, nothing measured on the page belongs to them.
  const next = useRef<{ view: typeof view; again: boolean }>(undefined);
  const draw = useCallback((from: number, to: number, added = 0) => {
    const view = { from, to, added };
    Object.assign(at.current, { from, to });
    next.current = { view, again: false };
    setView(view);
  }, []);
  const at = useRef({ top: 0, from: view.from, to: view.to, target: undefined as { row: number; where: "middle" | "top" } | undefined, end: false, y: 0 });
  // What stays where it is while rows fill in and grow: the row someone was taken to, the end, or the row at the top of the screen.
  const hold = useRef<{ row: number; y: number } | "end">(undefined);
  /** The row at the top of the screen when it was last asked for. */
  const first = useRef(0);
  // Rows wrap, so their real height is known only once they are drawn. Until then a usual row stands in for the rest.
  const mean = useRef(estimate);

  const size = useCallback(() => {
    const rows = body.current!, now = at.current, drawn = rows.children.length, low = now.top + rows.offsetHeight;
    if (drawn) mean.current = rows.offsetHeight / drawn;
    const height = now.to >= count ? low : Math.max(low + estimate, Math.min(TALLEST, low + (count - now.to) * mean.current));
    sizer.current!.style.height = height + "px";
    return height;
  }, [count, estimate]);
  const move = (y: number) => { const el = scroller.current!; el.scrollTop = y; at.current.y = el.scrollTop; };

  const place = useCallback(() => {
    const el = scroller.current, rows = body.current;
    if (!el || !rows || !el.clientHeight) return;
    if (next.current) { next.current.again = true; return; }
    const now = at.current, high = el.clientHeight, y = el.scrollTop, page = Math.max(2, Math.ceil(high / estimate)), tall = sizer.current?.offsetHeight ?? high;
    const bottom = now.top + rows.offsetHeight;
    let { from, to } = now, added = 0;
    // Someone at the end of a file that is still being read stays at its end.
    const kept = hold.current === "end" && Math.abs(y - now.y) <= 2;
    // Reading on never reaches the bottom before the last row is drawn. A person who is there asked for the end.
    if ((y > 0 && to < count && (kept || y + high >= tall - 2)) || y + high < now.top - high || y > bottom + high || from >= count) {
      const room = Math.max(1, tall - high), part = kept ? 1 : Math.min(1, y / room);
      const first = part * Math.max(0, count - high / estimate);
      from = Math.max(0, Math.floor(first) - page);
      to = Math.min(count, Math.floor(first) + page * 2 + 1);
      now.top = y - (first - from) * mean.current;
      now.end = part > .999;
    } else {
      const items = rows.children;
      let top = now.top, low = bottom, first = 0, last = items.length - 1;
      while (first < last && to - from > page && top + (items[first] as HTMLElement).offsetHeight < y - high * 1.5) { top += (items[first++] as HTMLElement).offsetHeight; from++; }
      while (last > first && to - from > page && low - (items[last] as HTMLElement).offsetHeight > y + high * 2.5) { low -= (items[last--] as HTMLElement).offsetHeight; to-- }
      now.top = top;
      if (from > 0 && top > y - high * .75) { added = Math.min(from, page); from -= added; }
      if (low < y + high * 1.75) to = Math.min(count, to + page);
    }
    if (from !== now.from || to !== now.to) draw(from, to, added);
  }, [count, estimate, draw]);

  /** Keeps the held row, or the end, where it is while the rows around it grow. */
  const settle = useCallback(() => {
    // A file that has just been closed is measured once more before the watching stops.
    const el = scroller.current, rows = body.current;
    if (!el || !rows) return;
    if (next.current) { next.current.again = true; return; }
    const now = at.current, height = size(), held = hold.current;
    if (held === "end") { if (now.to >= count) move(height); }
    // Someone on the way somewhere is not held back. Where they stop is held.
    else if (held && Math.abs(el.scrollTop - now.y) <= 2) {
      const item = rows.children[held.row - now.from] as HTMLElement | undefined, y = item && now.top + item.offsetTop - held.y;
      if (y !== undefined && Math.abs(y - el.scrollTop) > 1) move(y);
    }
  }, [count, size]);
  const scrolled = useCallback(() => {
    const el = scroller.current, rows = body.current;
    if (!el || !rows) return;
    if (next.current) { next.current.again = true; return; }
    const now = at.current, y = el.scrollTop;
    let held = hold.current;
    if (Math.abs(y - now.y) > 2) {
      let row = now.from, top = now.top;
      for (const item of rows.children) { const high = (item as HTMLElement).offsetHeight; if (top + high > y) break; top += high; row++; }
      held = now.to >= count && y + el.clientHeight >= el.scrollHeight - 2 ? "end" : { row, y: top - y };
    }
    onScrollX?.(el.scrollLeft, el.clientWidth);
    place();
    hold.current = held;
    now.y = y;
  }, [count, place, onScrollX]);

  // Rows added above push the others down by their real height, so what a person reads stays where it is.
  useLayoutEffect(() => {
    const el = scroller.current, rows = body.current, now = at.current;
    if (!el || !rows || next.current && next.current.view !== view) return;
    const again = next.current?.again;
    next.current = undefined;
    let added = 0;
    for (let i = 0; i < view.added && i < rows.children.length; i++) added += (rows.children[i] as HTMLElement).offsetHeight;
    view.added = 0;
    now.top -= added;
    if (now.from === 0 && now.top !== 0) { const gap = now.top; now.top = 0; el.scrollTop -= gap; }
    if (now.top < 0) { const gap = now.top; now.top = 0; el.scrollTop -= gap; }
    rows.style.transform = `translateY(${now.top}px)`;
    const height = size();
    if (now.target) {
      const item = rows.children[now.target.row - now.from] as HTMLElement | undefined;
      if (item) {
        const y = now.target.where === "middle" ? el.clientHeight / 3 : 0;
        move(now.top + item.offsetTop - y);
        hold.current = { row: now.target.row, y };
      }
      now.target = undefined;
    } else if (now.end && now.to >= count) { move(height); hold.current = "end"; }
    now.end = false;
    onWindow?.(now.from, now.to);
    // The person scrolled on, or rows grew, while these were being drawn.
    if (again) { settle(); scrolled(); }
  }, [view, count, size, onWindow, settle, scrolled]);

  useLayoutEffect(() => { place(); }, [place]);
  useEffect(() => {
    const el = scroller.current!;
    const observer = new ResizeObserver(() => { place(); onScrollX?.(el.scrollLeft, el.clientWidth); });
    observer.observe(el);
    // Rows arrive empty and grow once they are read.
    const grown = new ResizeObserver(settle);
    grown.observe(body.current!);
    return () => { observer.disconnect(); grown.disconnect(); };
  }, [place, onScrollX, settle]);
  useImperativeHandle(handle, () => ({
    element: scroller.current,
    atEnd: () => hold.current === "end",
    top() {
      if (next.current) return first.current;
      const el = scroller.current!, items = body.current!.children;
      let y = at.current.top, row = at.current.from;
      for (const item of items) { y += (item as HTMLElement).offsetHeight; if (y > el.scrollTop + 1) break; row++; }
      return first.current = row;
    },
    show(row, where = "middle") {
      const el = scroller.current!, page = Math.max(2, Math.ceil(el.clientHeight / estimate)), now = at.current;
      const from = Math.max(0, row - page), to = Math.min(count, row + page * 2);
      now.target = where === "end" ? undefined : { row, where };
      now.end = where === "end";
      hold.current = undefined;
      now.top = (count > page ? from / count : 0) * (sizer.current?.offsetHeight ?? 0);
      draw(from, to);
    },
  }), [count, estimate, draw]);

  const rows = [];
  for (let index = view.from; index < Math.min(view.to, count); index++) rows.push(row(index));
  return <div ref={scroller} role={role} aria-label={label} tabIndex={0} aria-rowcount={role === "table" ? count + 1 : undefined}
    className={cn("relative h-full min-h-0 min-w-0 overflow-auto outline-hidden [overflow-anchor:none]", focusRingInset, className)} onScroll={scrolled}>
    {header}
    <div ref={sizer} className="relative min-w-full" style={width ? { width } : undefined} role="presentation"><div ref={body} className="absolute inset-x-0 top-0" role="presentation">{rows}</div></div>
  </div>;
}

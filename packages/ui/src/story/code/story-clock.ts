import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Milliseconds since this view started, counted only while it is on screen and the tab is visible, and wrapped at
 * `loopMs`. A caller's `clockMs` wins, so one clock can drive several components. Reduced motion holds `finishedMs`.
 * Changing `resetKey` starts the count again from zero.
 */
export function useStoryClock(root: RefObject<HTMLElement | null>, { loopMs, finishedMs, clockMs, resetKey }: {
  loopMs: number; finishedMs: number; clockMs?: number; resetKey?: unknown;
}) {
  const [ms, setMs] = useState(0);
  const [reduced, setReduced] = useState(false);
  const total = useRef(0);
  useEffect(() => { total.current = 0; setMs(0); }, [resetKey]);
  useEffect(() => {
    if (clockMs !== undefined) return;
    if (reducedMotion()) { setReduced(true); return; }
    const el = root.current;
    let seen = typeof IntersectionObserver === 'undefined', frame = 0, last = 0, shown = 0;
    const observer = typeof IntersectionObserver === 'undefined' ? null
      : new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting; }, { threshold: 0.15 });
    if (el && observer) observer.observe(el);
    const tick = (now: number) => {
      const step = last ? Math.min(now - last, 100) : 0;
      last = now;
      if (seen && document.visibilityState !== 'hidden') total.current += step;
      if (now - shown > 50) { shown = now; setMs(total.current); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); };
  }, [root, clockMs]);
  if (clockMs !== undefined) return { ms: loopMs > 0 ? clockMs % loopMs : clockMs, reduced: false };
  if (reduced) return { ms: finishedMs, reduced: true };
  return { ms: loopMs > 0 ? ms % loopMs : ms, reduced: false };
}

const media = (query: string) => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);

/** Whether a media query matches. The server, and a test DOM without matchMedia, read false. */
export function useMatch(query: string) {
  return useSyncExternalStore(
    (notify) => { const list = media(query); list?.addEventListener('change', notify); return () => list?.removeEventListener('change', notify); },
    () => media(query)?.matches ?? false,
    () => false,
  );
}

/** Writes one stylesheet into the document head the first time a component that needs it renders. */
export function useStyleSheet(id: string, css: string) {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById(id)) return;
    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    document.head.appendChild(style);
  }, [id, css]);
}

/** Dollars with enough places to show a sub-cent charge: $0.000492, $0.0123, $1.25. */
export function dollars(n: number) {
  if (n === 0) return '$0';
  const places = n >= 1 ? 2 : n >= 0.01 ? 4 : 6;
  return `$${n.toFixed(places)}`;
}

/** 0:07, 1:44, 1:02:05. */
export const runClock = (ms: number) => {
  const s = Math.floor(Math.max(0, ms) / 1000), two = (n: number) => String(n).padStart(2, '0');
  return s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};

import { useEffect, useRef, useState } from 'react';

export interface RunClockOptions {
  /** Where one pass ends, in ms. */
  endMs: number;
  /** How long the finished state rests before the run plays again. */
  holdMs?: number;
  /** A fixed time: the clock does not move. Stories and live pages that own their own clock pass this. */
  atMs?: number;
}

/** One clock for a run's cards, wires, stage and timeline. It plays while a quarter of the element is on screen and the tab
 * is visible, loops after resting on the finished state, and shows the finished state when the reader asks for reduced
 * motion. */
export function useRunClock<T extends HTMLElement = HTMLDivElement>({ endMs, holdMs = 4000, atMs }: RunClockOptions) {
  const ref = useRef<T>(null);
  const [clockMs, setClockMs] = useState(0);
  const [still, setStill] = useState(false);
  const [inView, setInView] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setInView(true); return; }
    // In view: a quarter of it, or half the screen when it is taller than the screen.
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting && (entry.intersectionRatio >= 0.25
      || entry.intersectionRect.height >= (entry.rootBounds?.height ?? Infinity) / 2)), { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.5] });
    io.observe(el);
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener('visibilitychange', visibility);
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', visibility); };
  }, []);

  const playing = atMs === undefined && !still && inView && !hidden && endMs > 0;
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now: number) {
      const dt = Math.min(250, Math.max(0, now - last));
      last = now;
      setClockMs((value) => (value + dt >= endMs + holdMs ? 0 : value + dt));
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [playing, endMs, holdMs]);

  const shown = atMs ?? (still ? endMs : Math.min(clockMs, endMs));
  return { ref, clockMs: shown, playing, still };
}

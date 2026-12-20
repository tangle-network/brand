import { ProductMark, productMarkId } from "../../primitives/product-mark";
import { useEffect, useRef, useState, type FocusEvent } from 'react';

/** A company or product drawn by its logo. A known name or markId uses the shared artwork. */
export interface NamedLogo { name: string; logo?: string; markId?: string }

/** Rounds down, never up, so a price is never shown higher than it is. */
export const down = (n: number, digits: number) => Math.floor(n * 10 ** digits + 1e-9) / 10 ** digits;

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The loop every money component plays on: it runs while a fifth of the component is in view and pauses off screen.
 * With reduced motion, or while a reader has focus inside, it shows the finished state. A caller that passes `clockMs`
 * owns the clock instead (one clock shared across a page or a live view).
 */
export function useLoop<T extends HTMLElement>(playMs: number, holdMs: number, clockMs?: number) {
  const ref = useRef<T>(null);
  const [elapsed, setElapsed] = useState(0);
  const [still, setStill] = useState(false);
  const [focused, setFocused] = useState(false);
  const external = clockMs != null;
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || external || still || reducedMotion() || typeof IntersectionObserver !== 'function') return;
    let frame = 0, last: number | null = null, visible = false, acc = 0;
    const tick = (ts: number) => {
      if (!visible) return;
      if (last != null) acc += ts - last;
      last = ts;
      setElapsed(acc % (playMs + holdMs));
      frame = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was) { last = null; frame = requestAnimationFrame(tick); }
      if (!visible) cancelAnimationFrame(frame);
    }, { threshold: 0.2 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [external, still, playMs, holdMs]);
  const onFocus = () => setFocused(true);
  const onBlur = (event: FocusEvent) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); };
  const done = still || focused;
  /** 0 to 1 through the play, held at 1 through the hold. */
  const progress = done ? 1 : Math.min(1, (external ? Math.max(0, clockMs!) % (playMs + holdMs) : elapsed) / playMs);
  return { ref, progress, done, focusProps: { onFocus, onBlur } };
}

declare const process: { env: { NODE_ENV?: string } } | undefined;
/** True outside a production build, where a component may warn the developer who misuses it. */
export const developing = () => typeof process !== 'undefined' && process?.env?.NODE_ENV !== 'production';

/** A logo on a tile: md is 32 px (rows and machine lanes), sm is 26 px (the list of charges). */
export function LogoTile({ mark, size = 'md' }: { mark: NamedLogo; size?: 'sm' | 'md' }) {
  const catalogId = productMarkId(mark.markId ?? mark.name);
  return (
    <span className="tg-mark" data-size={size} aria-hidden="true">
      {mark.logo ? <img src={mark.logo} alt="" loading="lazy" decoding="async" /> : catalogId ? <ProductMark name={catalogId} size="80%" decorative /> : <b>{mark.name.trim().charAt(0).toUpperCase()}</b>}
    </span>
  );
}

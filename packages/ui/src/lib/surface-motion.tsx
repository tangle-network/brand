"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { springTo, type Moving } from "./spring";

type Side = "top" | "right" | "bottom" | "left";
type SurfaceProps = React.HTMLAttributes<HTMLDivElement> & {
  kind: "dialog" | "sheet" | "overlay" | "tooltip" | "popover";
  side?: Side;
  asChild?: boolean;
  "data-state"?: string;
};

/** Radix owns state and focus; visual retirement cannot wait for a CSS event. */
export const SurfaceMotion = React.forwardRef<HTMLDivElement, SurfaceProps>(
  ({ kind, side = "right", asChild, "data-state": state, ...props }, forwardedRef) => {
    const element = React.useRef<HTMLDivElement | null>(null);
    const [retired, setRetired] = React.useState(false);
    const moving = React.useRef<Moving<"opacity" | "scale" | "x" | "y"> | null>(null);
    const stop = React.useRef<(() => void) | null>(null);
    const ref = React.useCallback<React.RefCallback<HTMLDivElement>>((node) => {
      element.current = node;
      if (typeof forwardedRef === "function") {
        const cleanup: unknown = forwardedRef(node);
        if (typeof cleanup === "function") return () => { element.current = null; cleanup(); };
      } else if (forwardedRef) forwardedRef.current = node;
    }, [forwardedRef]);

    React.useLayoutEffect(() => {
      const node = element.current;
      if (!node) return;
      const preference = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : undefined;
      let retirement: ReturnType<typeof setTimeout> | undefined;
      const run = () => {
        clearTimeout(retirement);
        setRetired(false);
        const closed = state === "closed";
        const bounds = node.getBoundingClientRect();
        const hidden = {
          opacity: kind === "sheet" ? 1 : 0,
          scale: kind === "dialog" || kind === "tooltip" || kind === "popover" ? 0.98 : 1,
          x: kind === "sheet" ? side === "left" ? -bounds.width : side === "right" ? bounds.width : 0 : 0,
          y: kind === "sheet" ? side === "top" ? -bounds.height : side === "bottom" ? bounds.height : 0 : 0,
        };
        const target = closed ? hidden : { opacity: 1, scale: 1, x: 0, y: 0 };
        const style = getComputedStyle(node);
        // The nonvisual marker resolves the full role, including scoped calc().
        const time = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(style.animationDuration.split(",")[0]!.trim());
        const seconds = time ? Number(time[1]) / (time[2] === "ms" ? 1000 : 1) : 0;
        const place = (value: typeof target) => {
          node.style.opacity = String(value.opacity);
          node.style.transform = `translateX(${value.x}px) translateY(${value.y}px) scale(${value.scale})`;
        };
        // Radix may retain an exit until animationend. Retire this DOM node at
        // the scoped deadline even when keyframes/events are missing or paused;
        // its null ref lets Radix release presence, focus and modal resources.
        // Reopen cancels retirement and keeps the same node, place and speed.
        if (closed) {
          if (preference?.matches || seconds <= 0 || style.animationName === "none") setRetired(true);
          else retirement = setTimeout(() => { stop.current?.(); setRetired(true); }, seconds * 1000);
        }
        // Missing styles and reduced motion settle synchronously. No semantic
        // transition waits for a JavaScript completion callback.
        if (preference?.matches || seconds <= 0 || style.animationName === "none") {
          stop.current?.();
          if (moving.current) moving.current = { at: target, speed: { opacity: 0, scale: 0, x: 0, y: 0 } };
          place(target);
          return;
        }
        if (!moving.current) {
          place(hidden);
          moving.current = { at: { ...hidden }, speed: { opacity: 0, scale: 0, x: 0, y: 0 } };
        }
        // Critically damped response: <0.01% residual at the role's deadline.
        // Every channel shares one frame clock, including opacity, and a
        // reversal goes on from where the surface is, at the speed it has.
        stop.current?.();
        stop.current = springTo(moving.current, target, 12 / seconds, (at, rests) => {
          place(at);
          // At rest in its place it is no longer a layer of its own.
          if (rests && !closed) node.style.transform = "none";
        });
      };
      run();
      preference?.addEventListener("change", run);
      return () => { clearTimeout(retirement); preference?.removeEventListener("change", run); };
    // Radix Popper temporarily suppresses animation until placement resolves.
    // Start the same retained values when that inline override clears.
    }, [state, kind, side, props.style?.animation]);
    React.useEffect(() => () => stop.current?.(), []);
    const Component = asChild ? Slot : "div";
    return state === "closed" && retired ? null : <Component {...props} data-state={state} ref={ref} />;
  },
);
SurfaceMotion.displayName = "SurfaceMotion";

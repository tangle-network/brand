import { cn } from "../lib/utils";

/** A cursor, drawn dark with a white edge so it shows on any screen. Its tip is 3 across and 2 down. */
export const CursorArrow = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 26 30" width="26" height="30" aria-hidden="true">
    <path d="M3 2.6v21.2c0 1 1.2 1.5 1.9.8l4.9-4.9 3.3 7.4c.3.6 1 .9 1.6.6l2.5-1.1c.6-.3.9-1 .6-1.6l-3.3-7.3h6.7c1 0 1.5-1.2.8-1.9L4.9 1.8C4.2 1.1 3 1.6 3 2.6Z" />
  </svg>
);

/** White text reads on each. Yellow and purple are left out: on a frame they mean a person is wanted, or is driving. */
export const pointerColors = ["ink", "blue", "green", "rose", "orange"] as const;
export type PointerColor = (typeof pointerColors)[number];

export interface AgentPointerProps {
  /** Whose pointer it is. Always shown beside it. */
  name: string;
  color?: PointerColor;
  /** Where its tip is on the box it is placed in, from 0 at the left to 1 at the right. That box needs a position. */
  x: number;
  /** From 0 at the top to 1 at the bottom. */
  y: number;
  /** Rings the tip while a button is down. */
  pressed?: boolean;
  className?: string;
}

/** One agent's pointer and name over a screen. It moves only when `x` and `y` do, so it shows no path that was not taken. */
export function AgentPointer({ name, color = "ink", x, y, pressed, className }: AgentPointerProps) {
  return (
    <span
      className={cn("cf-pointer", className)}
      data-color={color}
      data-pressed={pressed || undefined}
      // The name sits toward the middle, where a phone-sized screen still has room for it.
      data-left={x > 0.5 || undefined}
      data-above={y > 0.75 || undefined}
      style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
    >
      <CursorArrow />
      <b>{name}</b>
    </span>
  );
}

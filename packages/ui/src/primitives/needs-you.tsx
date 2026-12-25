import { Hand } from "lucide-react";
import { cn } from "../lib/utils";

export interface NeedsYouProps {
  /** The disc's width in pixels. */
  size?: number;
  className?: string;
}

/**
 * A raised hand on an ink disc, beside whatever waits for a person: a heading, a row, a card, a menu entry.
 * It is hidden from a screen reader, so the words next to it say what is wanted.
 */
export function NeedsYou({ size = 22, className }: NeedsYouProps) {
  return (
    <span
      aria-hidden="true"
      data-needs-you=""
      className={cn("inline-grid shrink-0 place-items-center rounded-full bg-foreground text-background", className)}
      style={{ width: size, height: size }}
    >
      <Hand size={Math.round(size * 0.64)} strokeWidth={2.4} />
    </span>
  );
}

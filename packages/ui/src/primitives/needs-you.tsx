import { Hand, type LucideIcon } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "../lib/utils";

/**
 * The raised hand: something waits for a person. It stands beside the heading
 * that counts what waits and on each thing that does, and it is the glyph of
 * the "Needs you" state. The words beside it say what is wanted, so a screen
 * reader skips it unless it is given a label.
 */
export const NeedsYou: LucideIcon = forwardRef(function NeedsYou(
  { size = 22, className, strokeWidth: _, absoluteStrokeWidth: __, ...props },
  ref,
) {
  return (
    <svg
      ref={ref}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden={props["aria-label"] ? undefined : true}
      data-needs-you=""
      className={cn("shrink-0 rounded-full text-foreground", className)}
      {...props}
    >
      <circle cx="12" cy="12" r="12" fill="currentColor" />
      <Hand x="4.3" y="4.3" size={15.4} strokeWidth={2.4} color="hsl(var(--background))" />
    </svg>
  );
});

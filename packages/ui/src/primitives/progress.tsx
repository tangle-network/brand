import * as ProgressPrimitive from "@radix-ui/react-progress";
import * as React from "react";
import { cn } from "../lib/utils";
import type { StatusTone } from "./status-pill";

// A status ink is also its fill (Brand tokens), so a toned bar matches the state text beside it.
const TONE_FILL = {
  neutral: "bg-[var(--surface-neutral-text)]",
  success: "bg-[var(--surface-success-text)]",
  warning: "bg-[var(--surface-warning-text)]",
  danger: "bg-[var(--surface-danger-text)]",
} satisfies Partial<Record<StatusTone, string>>;

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    variant?: "default" | "sandbox";
    /** A state the reading is in, such as `danger` at a limit; it replaces the variant's fill. */
    tone?: keyof typeof TONE_FILL;
    showValue?: boolean;
  }
>(
  (
    { className, value, max = 100, variant = "default", tone, showValue = false, ...props },
    ref,
  ) => {
    // Keep the painted track, visible label and Radix accessibility tree on one scale.
    const limit = Number.isFinite(max) && max > 0 ? max : 100;
    const reading = value != null && value >= 0 && value <= limit ? value : null;
    const percent = reading === null ? null : (reading / limit) * 100;
    const indicatorVariants = {
      default: "bg-primary",
      sandbox: "bg-[image:var(--accent-gradient-strong)]",
    };

    return (
      <div className="relative">
        <ProgressPrimitive.Root
          ref={ref}
          value={reading}
          max={limit}
          className={cn(
            "relative h-2 w-full overflow-hidden rounded-full bg-muted",
            className,
          )}
          {...props}
        >
          <ProgressPrimitive.Indicator
            className={cn(
              "h-full w-full flex-1 transition-transform duration-300 ease-out motion-reduce:transition-none",
              tone ? TONE_FILL[tone] : indicatorVariants[variant],
            )}
            style={{ transform: `translateX(-${100 - (percent ?? 0)}%)` }}
          />
        </ProgressPrimitive.Root>
        {showValue && percent !== null && (
          <span className="absolute -top-6 right-0 text-muted-foreground text-xs">
            {Number(percent.toFixed(2))}%
          </span>
        )}
      </div>
    );
  },
);
Progress.displayName = ProgressPrimitive.Root.displayName;

export { Progress };

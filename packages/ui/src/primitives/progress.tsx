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

/** A categorical tone family from Brand (`data-tone`); a segment's fill is its icon ink. */
export type ProgressSegmentTone = "violet" | "orange" | "teal" | "blue" | "pink" | "brown" | "cyan" | "lime";

/** One part of a stacked reading, such as the instructions inside a context window. */
export interface ProgressSegment {
  value: number;
  tone: ProgressSegmentTone;
  label: string;
}

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
    variant?: "default" | "sandbox";
    /** A state the reading is in, such as `danger` at a limit; it replaces the variant's fill. */
    tone?: keyof typeof TONE_FILL;
    showValue?: boolean;
    /** Paint the reading as stacked parts, each in its category tone. The parts' sum is the reading when `value` is
     * left out. Each part keeps a hairline gap so neighbours stay apart without color alone. */
    segments?: readonly ProgressSegment[];
  }
>(
  (
    { className, value, max = 100, variant = "default", tone, showValue = false, segments, ...props },
    ref,
  ) => {
    // Keep the painted track, visible label and Radix accessibility tree on one scale.
    const limit = Number.isFinite(max) && max > 0 ? max : 100;
    const parts = segments?.filter(part => Number.isFinite(part.value) && part.value > 0) ?? [];
    const total = value ?? (segments ? Math.min(limit, parts.reduce((sum, part) => sum + part.value, 0)) : value);
    const reading = total != null && total >= 0 && total <= limit ? total : null;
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
          {segments ? (
            <ProgressPrimitive.Indicator asChild>
              <span className="flex h-full gap-px" style={{ width: `${percent ?? 0}%` }}>
                {parts.map((part, index) => (
                  <span
                    key={`${part.label}-${index}`}
                    data-tone={part.tone}
                    data-segment={part.label}
                    className="h-full min-w-px first:rounded-l-full last:rounded-r-full shadow-[inset_0_1px_0_color-mix(in_srgb,white_28%,transparent)]"
                    style={{
                      flexGrow: part.value,
                      flexBasis: 0,
                      backgroundImage: "linear-gradient(to bottom, color-mix(in srgb, var(--tone-icon) 82%, white), var(--tone-icon))",
                    }}
                  />
                ))}
              </span>
            </ProgressPrimitive.Indicator>
          ) : (
            <ProgressPrimitive.Indicator
              className={cn(
                "h-full w-full flex-1 transition-transform duration-300 ease-out motion-reduce:transition-none",
                tone ? TONE_FILL[tone] : indicatorVariants[variant],
              )}
              style={{ transform: `translateX(-${100 - (percent ?? 0)}%)` }}
            />
          )}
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

"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import * as React from "react";
import { type ControlSize, controlHeight, controlText, fieldTouchText, touchTarget } from "../lib/control-presentation";
import { focusRing } from "../lib/focus";
import { cn } from "../lib/utils";
import { helpPresentation } from "../presentation";
import { descriptionIds, useFieldContext } from "./field-context";

/** A tick under the track, in value units. A bare number prints `formatValue(value)`. */
export type SliderMark = number | { value: number; label?: React.ReactNode };

type RootProps = React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>;

export interface SliderProps extends RootProps {
  /** Horizontal target height on the shared control scale. Marks sit below it. */
  size?: ControlSize;
  thumbLabels?: string[];
  /**
   * `log` spaces values by ratio, so $1 to $10 gets the same travel as $10 to
   * $100. `min` must be above 0. In a log slider `step` rounds the value in its
   * own units, a drag within 2% of a mark settles on it, and the arrow and page
   * keys move to the next mark.
   */
  scale?: "linear" | "log";
  /** Ticks under a horizontal track, labelled and clickable. */
  marks?: SliderMark[];
  /** Formats a value for mark labels and for assistive technology (`aria-valuetext`). */
  formatValue?: (value: number) => string;
}

// A log slider runs Radix over positions 0..POSITIONS and maps them to values.
const POSITIONS = 1000;
const MAGNET = 0.02 * POSITIONS;
const STEP_KEYS: Record<string, 1 | -1> = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 };

const markValue = (mark: SliderMark) => (typeof mark === "number" ? mark : mark.value);

/**
 * Range input with one thumb per value. A single value renders one thumb; an
 * array of two renders a range. The thumbs are what assistive technology
 * focuses, so the names go on them: `aria-label` / `aria-labelledby` name a
 * single thumb, and `thumbLabels` names each thumb of a range. Inside a Field,
 * the label names a single thumb and the hint or error describes each thumb.
 * Use the Field's value for the visible readout.
 */
const Slider = React.forwardRef<React.ElementRef<typeof SliderPrimitive.Root>, SliderProps>(
  (
    {
      className,
      id,
      size: ownSize,
      defaultValue,
      value,
      min = 0,
      max = 100,
      step,
      thumbLabels,
      scale = "linear",
      marks,
      formatValue,
      onValueChange,
      onValueCommit,
      onKeyDown,
      orientation,
      "aria-label": ariaLabel,
      "aria-labelledby": ariaLabelledBy,
      "aria-describedby": describedBy,
      "aria-invalid": invalid,
      ...props
    },
    ref,
  ) => {
    const field = useFieldContext(id);
    const size = ownSize ?? field?.size ?? "md";
    const labelId = ariaLabelledBy ?? (ariaLabel ? undefined : field?.labelId);
    const description = descriptionIds(describedBy, field?.messageId);
    const log = scale === "log";
    const low = log ? Math.max(min, Number.MIN_VALUE) : min;
    const ratio = Math.log(max / low);
    const values = Array.isArray(value) ? value : Array.isArray(defaultValue) ? defaultValue : [min];
    const single = values.length === 1;
    const markValues = React.useMemo(() => (marks ?? []).map(markValue).sort((a, b) => a - b), [marks]);

    // With a scale, marks or a formatter the slider is controlled underneath,
    // so keys, mark clicks and the spoken value follow an uncontrolled one too.
    // A plain slider passes straight through to Radix.
    const managed = log || marks !== undefined || formatValue !== undefined;
    const [own, setOwn] = React.useState(values);
    const current = managed ? (value ?? own) : values;
    const commit = (next: number[], done: boolean) => {
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
      if (done) onValueCommit?.(next);
    };

    const clamp = (v: number) => Math.min(max, Math.max(min, v));
    const position = (v: number) => (log ? (POSITIONS * Math.log(Math.max(clamp(v), low) / low)) / ratio : clamp(v));
    const percent = (v: number) => (log ? position(v) / POSITIONS : (clamp(v) - min) / (max - min)) * 100;
    const fromPosition = (p: number) => {
      const near = markValues.find((m) => Math.abs(position(m) - p) <= MAGNET);
      if (near !== undefined) return near;
      const v = low * Math.exp((p / POSITIONS) * ratio);
      return clamp(step ? Math.round(v / step) * step : v);
    };
    const stops = markValues.length > 1
      ? markValues
      : Array.from({ length: 21 }, (_, i) => fromPosition((i * POSITIONS) / 20));
    const nextStop = (v: number, direction: 1 | -1) =>
      direction > 0 ? (stops.find((s) => s > v * (1 + 1e-9)) ?? max) : ([...stops].reverse().find((s) => s < v * (1 - 1e-9)) ?? min);

    const toValue = (p: number) => (log ? fromPosition(p) : p);
    const rootProps: Partial<RootProps> = managed
      ? {
          min: log ? 0 : min,
          max: log ? POSITIONS : max,
          step: log ? 1 : step,
          value: current.map(position),
          onValueChange: (next) => commit(next.map(toValue), false),
          onValueCommit: (next) => onValueCommit?.(next.map(toValue)),
          onKeyDown: (event) => {
            onKeyDown?.(event);
            const direction = STEP_KEYS[event.key];
            if (!log) return;
            const index = Number((event.target as HTMLElement).dataset.thumbIndex);
            if (event.defaultPrevented || !direction || Number.isNaN(index)) return;
            event.preventDefault();
            const next = [...current];
            next[index] = nextStop(current[index], direction);
            if (next[index] !== current[index]) commit(next.sort((a, b) => a - b), true);
          },
        }
      : { defaultValue, value, min, max, step, onValueChange, onValueCommit, onKeyDown };

    const root = (
      <SliderPrimitive.Root
        ref={ref}
        id={id ?? field?.id}
        orientation={orientation}
        className={cn(
          "relative flex w-full touch-none select-none items-center data-[disabled]:opacity-50",
          orientation !== "vertical" && [controlHeight[size], controlText[size], fieldTouchText, touchTarget],
          "data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-44 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col",
          (!marks || orientation === "vertical") && className,
        )}
        {...props}
        {...rootProps}
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className={cn(
            "relative grow overflow-hidden rounded-full bg-[var(--state-pressed)] shadow-[inset_0_1px_2px_var(--state-hover)]",
            "data-[orientation=horizontal]:h-1.5 data-[orientation=horizontal]:w-full",
            "data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5",
          )}
        >
          <SliderPrimitive.Range data-slot="slider-range" className="absolute bg-[var(--brand-primary)] data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full" />
        </SliderPrimitive.Track>
        {current.map((v, index) => (
          <SliderPrimitive.Thumb
            key={index}
            data-thumb-index={index}
            aria-label={thumbLabels?.[index] ?? (single ? ariaLabel : undefined)}
            aria-labelledby={single && !thumbLabels?.[index] ? labelId : undefined}
            aria-describedby={description}
            aria-invalid={invalid ?? field?.invalid}
            {...(log ? { "aria-valuemin": min, "aria-valuemax": max, "aria-valuenow": v } : {})}
            aria-valuetext={formatValue?.(v)}
            className={cn(
              "relative block size-4 shrink-0 rounded-full border-2 border-[var(--brand-primary)] bg-popover shadow-sm",
              "transition-shadow hover:shadow-md motion-reduce:transition-none data-[disabled]:pointer-events-none",
              focusRing,
            )}
          />
        ))}
      </SliderPrimitive.Root>
    );

    if (!marks || orientation === "vertical") return root;

    return (
      <div className={cn("grid w-full min-w-0", className)}>
        {root}
        <div aria-hidden data-slot="slider-marks" className={cn(helpPresentation.root, "relative h-7 text-muted-foreground tabular-nums")}>
          {marks.map((mark) => {
            const v = markValue(mark);
            const p = percent(v);
            const label = typeof mark === "number" || mark.label === undefined ? (formatValue?.(v) ?? String(v)) : mark.label;
            const chosen = current.includes(v);
            return (
              <span
                key={v}
                // Radix keeps the thumb inside the track, so its centre sits half a
                // thumb (0.5rem) in from each end; the mark follows the same line.
                style={{ left: `calc(${p}% + ${0.5 - p / 100}rem)` }}
                className={cn(
                  "absolute top-0 flex min-h-6 -translate-x-1/2 flex-col items-center gap-1 whitespace-nowrap",
                  !props.disabled && "cursor-pointer hover:text-foreground",
                  p === 0 && "-ms-2 translate-x-0 items-start",
                  p === 100 && "ms-2 -translate-x-full items-end",
                  chosen && "text-foreground",
                )}
                onClick={() => {
                  if (props.disabled) return;
                  const next = [...current];
                  const nearest = next.reduce((best, c, i) => (Math.abs(c - v) < Math.abs(next[best] - v) ? i : best), 0);
                  next[nearest] = v;
                  commit(next.sort((a, b) => a - b), true);
                }}
              >
                <span className={cn("h-1 w-px bg-border", p === 0 && "ms-2", p === 100 && "me-2")} />
                {label}
              </span>
            );
          })}
        </div>
      </div>
    );
  },
);
Slider.displayName = SliderPrimitive.Root.displayName;

export { Slider };

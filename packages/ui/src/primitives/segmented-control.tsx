"use client"

declare const process: { env: { NODE_ENV?: string } } | undefined

import { ChevronLeft, ChevronRight } from "lucide-react"
import * as React from "react"
import { type ControlSize, controlMinHeight, controlRadius, controlText, fieldTouchText, touchTarget } from "../lib/control-presentation"
import { focusRingInset } from "../lib/focus"
import { ixTabBar, ixTabUnderline, ixTrack } from "../lib/interaction"
import { cn } from "../lib/utils"
import { descriptionIds, useFieldContext } from "./field-context"

// Inset the painted thumb, keeping the whole height of the button tappable.
const rowThumb = [
  "isolate before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-[3px] before:-z-10",
  "before:rounded-[inherit] before:transition-[background-color,box-shadow] motion-reduce:before:transition-none",
  "hover:before:bg-[var(--state-hover)] active:before:bg-[var(--state-pressed)]",
  // A violet outline round a pale fill, so the choice shows without reading colour in the word.
  "aria-checked:before:bg-[color-mix(in_oklab,var(--brand-primary)_14%,hsl(var(--popover)))] aria-checked:before:shadow-[inset_0_0_0_2px_var(--brand-primary)]",
  "hover:aria-checked:before:bg-[color-mix(in_oklab,var(--brand-primary)_14%,hsl(var(--popover)))]",
  "forced-colors:aria-checked:before:border-2 forced-colors:aria-checked:before:border-current",
]

// The keyboard's ring stands 3px off the choice's outline, so a chosen option still shows that it has focus.
const rowFocus = "focus-visible:outline-hidden focus-visible:z-10 focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:rounded-[10px] focus-visible:after:border-2 focus-visible:after:border-[var(--focus-border)]"
// A strip that scrolls clips what leaves it, so there the ring stays 1px off.
const rowFocusGap = { open: "focus-visible:after:-inset-x-[5px] focus-visible:after:-inset-y-[2px]", clipped: "focus-visible:after:-inset-x-[3px] focus-visible:after:inset-y-0" }

const segmentSize: Record<ControlSize, string> = {
  sm: "rounded-sm px-2.5",
  md: "rounded-md px-3",
  lg: "rounded-md px-4",
}

/**
 * Visually lightweight segmented control for single-value selection.
 *
 * Uses role="radiogroup" / role="radio" because this is a value-selector
 * with no associated panels — not a tab interface. Arrow keys navigate
 * between options (with wrapping), Home/End jump to first/last.
 *
 * A Field names the group. Otherwise supply aria-label or aria-labelledby.
 * A row hugs its options. With fill each segment takes an equal share of
 * the container. A wrapped line always uses the rest of its track.
 *
 * When the options outgrow the row they scroll sideways (the tabs variant
 * always can; the row variant can when a host gives it `flex-nowrap
 * overflow-x-auto`). A chevron button pinned to each edge with options past it
 * shows that the strip scrolls and pages it on click or tap; touch and
 * trackpad scroll it natively, and arrow keys move the selection, which is
 * kept fully in view clear of the chevrons.
 */
export interface SegmentedControlOption<T extends string = string> {
  value: T
  label: React.ReactNode
  /** Rendered right of the label, typically a count or status pill. */
  adornment?: React.ReactNode
  /** Rendered as the option button's `data-testid`, for end-to-end selectors. */
  testId?: string
}

export interface SegmentedControlProps<T extends string = string>
  extends Pick<React.HTMLAttributes<HTMLDivElement>, "id" | "className" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid"> {
  value: T
  onValueChange: (value: T) => void
  options: SegmentedControlOption<T>[]
  /**
   * Layout:
   *   - "row"   — horizontal pill bar (default, fits in a header region)
   *   - "tabs"  — horizontal with a bottom border so the selected pill
   *              reads as a classic tab (used on the Team page)
   */
  variant?: "row" | "tabs"
  /** Share a row's available space between short choices in equal segments. Wrap labels and
   *  move whole choices to another line when touch targets no longer fit.
   *  Without it the row hugs its options. Scrolling tabs always keep their intrinsic width. */
  fill?: boolean
  /** The control scale for the row variant: sm 32px, md 36px (default), lg 44px. Inside a Field, the Field's size. */
  size?: ControlSize
  /** Rendered as the group's `data-testid`. */
  "data-testid"?: string
}

/** Size of the edge chevron, in px. The selected option is kept this far
 *  (plus the strip's own padding) from an edge so the chevron never covers it. */
const SCROLL_CUE_SIZE = 32
/** The strip's flex gap (`gap-1`). A cue's negative margin cancels its width
 *  and this gap, so showing it never shifts the options: a shift is not a
 *  resize, so nothing would re-reveal the selected option afterwards. */
const STRIP_GAP = 4

/**
 * A chevron pinned to one edge of the scrolling strip. It is a sticky flex
 * item with a negative margin equal to its width plus the gap, so it takes no room in the
 * row (showing it never reflows the options) and stays at the visible edge
 * while the strip scrolls. A solid surface keeps it legible on any plane,
 * which an edge fade is not: a fade over the gap between two options, or over
 * a host's inline padding, shows nothing.
 */
function ScrollCue({ side, onPage }: { side: "start" | "end"; onPage: () => void }) {
  const Icon = side === "start" ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      // Pointer and touch affordance only: keyboard users move the selection
      // with the arrow keys, and the strip keeps it in view.
      tabIndex={-1}
      aria-hidden="true"
      data-scroll-cue={side}
      onClick={onPage}
      className={cn(
        "sticky z-[1] flex shrink-0 items-center justify-center self-center rounded-full border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground",
        side === "start" ? "left-0" : "right-0",
      )}
      style={{
        width: SCROLL_CUE_SIZE,
        height: SCROLL_CUE_SIZE,
        [side === "start" ? "marginRight" : "marginLeft"]: -(SCROLL_CUE_SIZE + STRIP_GAP),
      }}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  )
}

export function SegmentedControl<T extends string = string>({
  value,
  onValueChange,
  options,
  variant = "row",
  fill = false,
  size: ownSize,
  className,
  ...rest
}: SegmentedControlProps<T>) {
  const field = useFieldContext(rest.id)
  const size = ownSize ?? field?.size ?? "md"
  const labelledBy = rest["aria-labelledby"] ?? (rest["aria-label"] ? undefined : field?.labelId)
  if (
    typeof process !== "undefined" &&
    process?.env?.NODE_ENV !== "production" &&
    !rest["aria-label"] &&
    !labelledBy
  ) {
    console.warn(
      '[SegmentedControl] role="radiogroup" requires either aria-label or aria-labelledby for accessibility.',
    )
  }

  const optionRefs = React.useRef<Map<string, HTMLButtonElement>>(new Map())
  const stripRef = React.useRef<HTMLDivElement>(null)
  const [overflow, setOverflow] = React.useState({ start: false, end: false })
  // Re-observe when the option set changes, not on every render of a host
  // that builds its options array inline.
  const optionKey = options.map((o) => o.value).join("\u0000")

  const measureOverflow = React.useCallback(() => {
    const strip = stripRef.current
    if (!strip) return
    // A row that wraps cannot scroll. Its focus ring reaches past the last option, which is not overflow.
    const scrolls = getComputedStyle(strip).overflowX !== "visible"
    const start = scrolls && strip.scrollLeft > 1
    const end = scrolls && strip.scrollLeft + strip.clientWidth < strip.scrollWidth - 1
    setOverflow((prev) => (prev.start === start && prev.end === end ? prev : { start, end }))
  }, [])

  // Keep the selected option inside the strip and clear of the chevrons.
  // Only the strip scrolls: the page never moves, which scrollIntoView cannot
  // promise. A strip that does not overflow ignores the assignment.
  const valueRef = React.useRef(value)
  valueRef.current = value
  const revealSelected = React.useCallback(() => {
    const strip = stripRef.current
    const option = optionRefs.current.get(valueRef.current)
    if (strip && option && strip.scrollWidth > strip.clientWidth) {
      const style = getComputedStyle(strip)
      // offsetLeft/offsetWidth round to whole pixels while the tab is fractional (a 101.42 px tab overlapped the
      // chevron by 0.66 px at 390 px), so keep a small gap beside each cue rather than touching its edge.
      const gap = 4
      const reserveStart = SCROLL_CUE_SIZE + gap + (Number.parseFloat(style.paddingLeft) || 0)
      const reserveEnd = SCROLL_CUE_SIZE + gap + (Number.parseFloat(style.paddingRight) || 0)
      const start = option.offsetLeft
      const end = start + option.offsetWidth
      if (start - reserveStart < strip.scrollLeft) {
        strip.scrollLeft = Math.max(0, start - reserveStart)
      } else if (end + reserveEnd > strip.scrollLeft + strip.clientWidth) {
        strip.scrollLeft = end + reserveEnd - strip.clientWidth
      }
    }
    measureOverflow()
  }, [measureOverflow])

  React.useLayoutEffect(revealSelected, [value, options.length, revealSelected])

  // The strip's own size and its options' sizes (late web fonts, a changed
  // label or adornment) move both the selected option and the overflow edges.
  React.useEffect(() => {
    if (typeof ResizeObserver === "undefined") return
    const strip = stripRef.current
    if (!strip) return
    const observer = new ResizeObserver(revealSelected)
    observer.observe(strip)
    for (const option of optionRefs.current.values()) observer.observe(option)
    return () => observer.disconnect()
  }, [optionKey, revealSelected])

  const page = (direction: 1 | -1) => {
    const strip = stripRef.current
    if (!strip) return
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    strip.scrollBy({ left: direction * strip.clientWidth * 0.75, behavior: reduce ? "auto" : "smooth" })
  }

  const filledRow = fill && variant === "row"
  const hasMatch = options.some((o) => o.value === value)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (options.length === 0) return
    // When no option matches value, start navigation from the first option
    let idx = options.findIndex((o) => o.value === value)
    if (idx === -1) idx = 0
    let next: number | undefined
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (idx + 1) % options.length
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (idx - 1 + options.length) % options.length
    else if (e.key === "Home") next = 0
    else if (e.key === "End") next = options.length - 1
    if (next !== undefined) {
      e.preventDefault()
      if (options[next].value !== value) {
        onValueChange(options[next].value)
      }
      optionRefs.current.get(options[next].value)?.focus()
    }
  }

  return (
    <div
      role="radiogroup"
      id={rest.id ?? field?.id}
      aria-label={rest["aria-label"]}
      aria-labelledby={labelledBy}
      aria-describedby={descriptionIds(rest["aria-describedby"], field?.messageId)}
      aria-invalid={rest["aria-invalid"] ?? field?.invalid}
      data-size={variant === "row" ? size : undefined}
      data-testid={rest["data-testid"]}
      data-overflow-start={overflow.start || undefined}
      data-overflow-end={overflow.end || undefined}
      ref={stripRef}
      onKeyDown={handleKeyDown}
      onScroll={measureOverflow}
      className={cn(
        "relative flex gap-1",
        variant === "row" && [
          "max-w-full min-w-0 flex-wrap items-stretch px-[3px] font-sans shadow-[var(--shadow-well)]",
          ixTrack,
          controlRadius[size],
          controlText[size],
          fieldTouchText,
          fill ? "w-full" : "inline-flex w-fit align-middle",
        ],
        variant === "tabs" &&
          "flex-nowrap items-end border-b border-border pb-0 overflow-x-auto",
        className,
      )}
    >
      {overflow.start && <ScrollCue side="start" onPage={() => page(-1)} />}
      {options.map((option, i) => {
        const active = option.value === value
        const focusable = active || (!hasMatch && i === 0)
        return (
          <button
            key={option.value}
            ref={(el) => {
              if (el) optionRefs.current.set(option.value, el)
              else optionRefs.current.delete(option.value)
            }}
            type="button"
            role="radio"
            aria-checked={active}
            data-testid={option.testId}
            tabIndex={focusable ? 0 : -1}
            onClick={() => {
              if (!active) onValueChange(option.value)
            }}
            className={cn(
              "relative inline-flex items-center gap-2 font-medium transition-colors motion-reduce:transition-none",
              variant === "row" && [
                "max-w-full justify-center py-1.5 text-center leading-tight wrap-normal",
                filledRow ? "min-w-11 flex-1 basis-0 flex-wrap gap-1" : "grow shrink-0",
                segmentSize[size],
                filledRow && "px-2",
                controlMinHeight[size],
                touchTarget,
                rowFocus,
                overflow.start || overflow.end ? rowFocusGap.clipped : rowFocusGap.open,
                rowThumb,
              ],
              // The strip scrolls horizontally, which would clip an outer ring.
              // The label reaches the strip's rule and carries the selected bar.
              variant === "tabs" && [
                "group/tab shrink-0 items-stretch rounded-none -mb-px px-4 whitespace-nowrap text-sm",
                touchTarget,
                focusRingInset,
                ixTabUnderline,
              ],
              // The choice is primary ink and heavier. The stroke adds the weight without moving its neighbours.
              active ? "text-foreground [-webkit-text-stroke:.35px_currentColor]" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <span className={cn(variant === "tabs" && ["inline-flex items-center py-2", ixTabBar])}>{option.label}</span>
            {option.adornment && (
              <span
                className={cn(
                  "tabular-nums",
                  variant === "tabs" && "self-center font-normal",
                  "text-muted-foreground",
                )}
              >
                {option.adornment}
              </span>
            )}
          </button>
        )
      })}
      {overflow.end && <ScrollCue side="end" onPage={() => page(1)} />}
    </div>
  )
}

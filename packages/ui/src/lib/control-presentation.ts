import { focusField } from "./focus";
import { ixField } from "./interaction";
import { cn } from "./utils";

import { controlMotion } from "./motion";
export { controlMotion } from "./motion";

/**
 * The control scale. Button, Input, SelectTrigger, Slider and SegmentedControl share
 * `sm | md | lg` sizes and read the same Brand tokens, so any row of controls
 * at one size shares a height, a text size and a corner. md follows the
 * `--control-height` density knob. The fallbacks keep an app on an older
 * Brand stylesheet at the same pixels.
 */
export type ControlSize = "sm" | "md" | "lg";

export const controlHeight = {
  sm: "h-[var(--control-height-sm,2rem)]",
  md: "h-[var(--control-height,2.25rem)]",
  lg: "h-[var(--control-height-lg,2.75rem)]",
} as const satisfies Record<ControlSize, string>;

/** A choice may wrap onto a second line. Its first line takes the same height as a field. */
export const controlMinHeight = {
  sm: "min-h-[var(--control-height-sm,2rem)]",
  md: "min-h-[var(--control-height,2.25rem)]",
  lg: "min-h-[var(--control-height-lg,2.75rem)]",
} as const satisfies Record<ControlSize, string>;

export const controlText = {
  sm: "text-[length:var(--control-text-sm,0.9375rem)]",
  md: "text-[length:var(--control-text-md,0.9375rem)]",
  lg: "text-[length:var(--control-text-lg,1rem)]",
} as const satisfies Record<ControlSize, string>;

export const controlRadius = {
  sm: "rounded-md",
  md: "rounded-[var(--radius-control)]",
  lg: "rounded-[var(--radius-control)]",
} as const satisfies Record<ControlSize, string>;

/** Square icon-only controls on the same heights. */
export const controlSquare = {
  sm: "size-[var(--control-height-sm,2rem)]",
  md: "size-[var(--control-height,2.25rem)]",
  lg: "size-[var(--control-height-lg,2.75rem)]",
} as const satisfies Record<ControlSize, string>;

/**
 * Field text never drops below 16px on a coarse pointer: iOS Safari zooms the
 * page on focus for anything smaller.
 */
export const fieldTouchText = "pointer-coarse:text-base";

/** Field labels and readings follow the control, including the older size names. */
export function fieldLabelText(size?: ControlSize | "default" | "compact" | "touch") {
  const step = size === "sm" ? "sm" : size === "lg" || size === "touch" ? "lg" : "md";
  return cn(controlText[step], fieldTouchText, "leading-5");
}

/**
 * A control smaller than 44px on a fine pointer still gets a 44px target
 * in both dimensions on a coarse one (WCAG 2.5.5, Apple HIG). Same floor as `touch`.
 * Follow the primary pointer, matching SegmentedControl; a secondary touch
 * input alone does not inflate a fine-pointer desktop layout.
 */
export const touchTarget = "pointer-coarse:min-h-11 pointer-coarse:min-w-11";

/** Field sizes: the control scale with field padding. */
export const fieldSizes = {
  sm: cn(controlHeight.sm, controlText.sm, controlRadius.sm, touchTarget, "px-2.5"),
  md: cn(controlHeight.md, controlText.md, controlRadius.md, touchTarget, "px-3"),
  lg: cn(controlHeight.lg, controlText.lg, controlRadius.lg, touchTarget, "px-4"),
} as const satisfies Record<ControlSize, string>;

// Explicit opt-in sizes kept for existing callers. Compact follows the
// consumer's density token (md); touch is lg with a guaranteed 44px minimum.
export const controlSizes = {
  compact: `h-[var(--control-height)] px-3 py-1 text-sm ${touchTarget}`,
  touch: "h-11 min-h-11 min-w-11 px-4 py-2 text-base",
} as const;

// ixField owns the resting fill, edge and hover. Keep the opaque well under
// autofilled text so the browser's autofill colour cannot bleed through the wash.
// The inset shadow coexists with the focus ring.
export const fieldPresentation = cn(
  focusField,
  ixField,
  controlMotion,
  "min-w-0 text-foreground",
  "aria-invalid:border-[var(--surface-danger-border)] aria-invalid:hover:border-[var(--surface-danger-border)] aria-invalid:focus:border-[var(--focus-border-danger)] aria-invalid:focus:ring-[var(--focus-halo-danger)]",
  "autofill:shadow-[inset_0_0_0_1000px_var(--field-surface,var(--well))] autofill:[-webkit-text-fill-color:var(--text-primary)] autofill:caret-[var(--text-primary)]",
);

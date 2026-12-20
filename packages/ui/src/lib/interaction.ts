/**
 * The interaction states every control shares, read from
 * `@tangle-network/brand`'s tokens (tokens.css):
 *
 *   hover     a state layer: the ink at 7% (`--state-hover`), or the border
 *             one step darker (`--ix-hover-border`) on a bordered control
 *   press     the ink at 12% (`--state-pressed`)
 *   selected  navigation (the current page, the active tab) is neutral: the
 *             ink at 10% (`--state-selected`) with primary ink text. A chosen
 *             value (a pressed toggle, a checked option) is the one place the
 *             accent tints: `--ix-sel-bg` with accent text, no ring.
 *
 * A state layer is translucent ink, so it is one step off whichever plane it
 * lands on: the page, a card, the sidebar or a popover.
 *
 * Focus is a ring only for keyboard focus (`focusRing`, `focusField` in
 * lib/focus.ts). A mouse click leaves no ring and a hover never glows.
 *
 * Every class is written out in full because Tailwind reads class names
 * statically.
 */

/** Bordered or filled control: the border steps darker on hover. Fills own their own hover (`hover:bg-primary/90`). */
export const ixControl = "hover:border-[var(--ix-hover-border)]";

/** @deprecated A mouse click no longer leaves a ring. Kept as an empty recipe for existing imports. */
export const ixControlAfter = "";

/**
 * A filled surface (an outline button, an interactive card): the state layer laid over its own fill as an image, so
 * the fill stays and the hover is the same step on any plane.
 */
export const ixFillLayer =
  "hover:bg-[image:linear-gradient(var(--state-hover),var(--state-hover))] active:bg-[image:linear-gradient(var(--state-pressed),var(--state-pressed))]";

/** Ghost, icon, link and bare controls, and rows: the ink state layer on hover and press. */
export const ixControlSoft = "hover:bg-[var(--state-hover)] active:bg-[var(--state-pressed)]";

/**
 * Field: Brand's layered fill (`--field-fill`, the ink washed over whatever holds the field, so a field is one step off
 * any plane, a hand-painted white panel included) behind a soft hairline edge (`--field-edge`) that steps to
 * `--ix-hover-border` on hover. A theme that keeps tuned wells unsets `--field-fill` and the field takes the `--well`
 * context variable, which a card re-declares for its descendants. `--field-surface` still lets a context such as
 * Toolbar pick the fill. The fallbacks keep an app on an older Brand stylesheet on its well and field border.
 */
export const ixField =
  "bg-[var(--field-surface,var(--field-fill,var(--well)))] border-[var(--field-edge,var(--field-border))] shadow-[var(--shadow-well)] " +
  "hover:border-[var(--ix-hover-border)]";

/** A segmented track or another inset group that is not typed into: the field's fill and edge, no hover step. */
export const ixTrack =
  "bg-[var(--field-surface,var(--field-fill,var(--well)))] border-[var(--field-edge,var(--field-border))]";

/**
 * Selected. A chosen value (`aria-pressed`, `aria-checked`, `data-state=on`)
 * takes the accent tint and accent text. The current location
 * (`aria-current="page"`, an active tab) is neutral: the selected state layer
 * and primary ink.
 */
export const ixSelected =
  "aria-pressed:bg-[var(--ix-sel-bg)] aria-pressed:text-[var(--accent-text)] " +
  "aria-checked:bg-[var(--ix-sel-bg)] aria-checked:text-[var(--accent-text)] " +
  "data-[state=on]:bg-[var(--ix-sel-bg)] data-[state=on]:text-[var(--accent-text)] " +
  "aria-[current=page]:bg-[var(--state-selected)] aria-[current=page]:text-foreground " +
  "data-[state=active]:bg-[var(--state-selected)] data-[state=active]:text-foreground";

/**
 * Underline tab: the label is the muted ink at rest and the primary ink when
 * hovered or selected, over a state layer on hover. No tinted box. The selected
 * bar is `ixTabBar`, drawn under the label alone.
 */
export const ixTabUnderline =
  "hover:bg-[var(--state-hover)] hover:text-foreground " +
  "data-[state=active]:text-foreground aria-checked:text-foreground";

/**
 * The selected tab's bar: 3px of the accent, the width of the label, on the
 * strip's rule. Goes on the label element inside a trigger that carries
 * `group/tab`; the label must reach the trigger's bottom edge.
 */
export const ixTabBar =
  "relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-transparent " +
  "group-data-[state=active]/tab:after:bg-[hsl(var(--hsl-ring))] group-aria-checked/tab:after:bg-[hsl(var(--hsl-ring))]";

/** Floating choice surfaces share the Brand overlay elevation and leave room at the viewport edges. */
export const choiceSurface =
  "max-w-[calc(100vw-1rem)] border-[var(--border-strong)] font-sans shadow-[var(--edge-highlight),var(--shadow-overlay)]";

/** Moving through the choices highlights a row with the state layer. The committed value keeps its accent tint and check. */
export const ixRow =
  "min-w-0 min-h-[var(--control-height-sm)] wrap-anywhere pointer-coarse:min-h-11 pointer-coarse:text-base " +
  "hover:bg-[var(--state-hover)] data-[highlighted]:bg-[var(--state-hover)] " +
  "data-[state=checked]:bg-[hsl(var(--hsl-ring)/0.14)] " +
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[var(--focus-border)] focus-visible:-outline-offset-2 " +
  "active:bg-[var(--state-pressed)]";

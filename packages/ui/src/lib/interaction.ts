import { cn } from "./utils";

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

/** Toolbar can raise a field. Hospitality and older Brand sheets use the contextual well. */
export const ixTrack = "bg-[var(--field-surface,var(--field-fill,var(--well)))]";

/** Keep the wash under the translucent edge so the edge follows the panel, too. */
export const ixField =
  `${ixTrack} border-[var(--field-edge,var(--field-border))] shadow-[var(--shadow-well)] hover:border-[var(--ix-hover-border)]`;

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
 * label is also heavier, by a stroke that leaves its width alone. The selected
 * bar is `ixTabBar`, drawn under the label alone.
 */
export const ixTabUnderline =
  "hover:bg-[var(--state-hover)] hover:text-foreground " +
  "data-[state=active]:text-foreground data-[state=active]:[-webkit-text-stroke:.35px_currentColor] aria-checked:text-foreground";

/**
 * The selected tab's bar: 3px of ink, the width of the label, on the
 * strip's rule. Goes on the label element inside a trigger that carries
 * `group/tab`; the label must reach the trigger's bottom edge.
 */
export const ixTabBar =
  "relative after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-full after:bg-transparent " +
  "group-data-[state=active]/tab:after:bg-foreground group-aria-checked/tab:after:bg-foreground";

/** Floating choice surfaces share the Brand overlay elevation and leave room at the viewport edges. */
export const choiceSurface =
  "max-w-[calc(100vw-1rem)] border-[var(--border-strong)] font-sans shadow-[var(--edge-highlight),var(--shadow-overlay)]";

/** Moving through the choices highlights a row with the state layer. The committed value keeps its accent tint and check. */
export const ixRow =
  "min-w-0 min-h-[var(--control-height-sm)] wrap-normal pointer-coarse:min-h-11 pointer-coarse:text-base " +
  "hover:bg-[var(--state-hover)] data-[highlighted]:bg-[var(--state-hover)] " +
  "data-[state=checked]:bg-[hsl(var(--hsl-ring)/0.14)] " +
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[var(--focus-border)] focus-visible:-outline-offset-2 " +
  "active:bg-[var(--state-pressed)]";

/** The same elevation and radius from the first menu to its last submenu. */
export const chatMenuSurface =
  "rounded-[16px] bg-[var(--chat-popover)] font-sans text-[color:var(--chat-ink)] shadow-[var(--chat-shadow)] forced-colors:border";

// One surface for a menu and its submenus, one row for its items.
export const menuRow = cn(
  "relative flex min-h-10 pointer-coarse:min-h-11 min-w-0 cursor-pointer select-none items-center gap-3 rounded-[10px] px-3 py-1.5 text-[length:var(--type-secondary,15px)] wrap-normal outline-none transition-colors",
  "hover:bg-[var(--chat-menu-hover)] data-[highlighted]:bg-[var(--chat-menu-hover)] data-[state=open]:bg-[var(--chat-menu-hover)]",
  "data-[state=checked]:font-semibold data-[state=checked]:text-[color:var(--accent-text)]",
  "focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-[var(--chat-focus)] focus-visible:-outline-offset-2",
  "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
);
export const menuSurface = cn(
  "z-50 min-w-32 max-w-[calc(100vw-1rem)] max-h-[var(--radix-popper-available-height)] overflow-auto p-1.5",
  chatMenuSurface,
  "motion-reduce:animate-none",
  "data-[state=closed]:animate-out data-[state=open]:animate-in",
  "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
  "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
  "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
  "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
);

// Overlap the parent on narrow screens just enough to fit the second level.
export const subMenuPosition =
  "data-[side=right]:translate-x-[min(0px,calc(var(--radix-popper-available-width)-100%))] " +
  "data-[side=left]:translate-x-[max(0px,calc(100%-var(--radix-popper-available-width)))]";

export const menuIndicator = "ml-auto inline-flex shrink-0 [&>svg]:size-4";
export const menuShortcut =
  "ml-auto shrink-0 rounded-[7px] bg-[var(--chat-chip)] px-[7px] py-[3px] font-mono text-xs text-[color:var(--chat-ink)]";

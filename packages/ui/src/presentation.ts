/** React-free presentation. Consumers scan this published source with Tailwind. */
import { fitWindow, fitsWindow } from "./lib/fit-window";
import { surfaceMotion } from "./lib/motion";
import { cva } from "class-variance-authority";
import { controlHeight, controlMotion, controlRadius, controlSizes, controlSquare, controlText, fieldPresentation, fieldSizes, fieldTouchText, touchTarget } from "./lib/control-presentation";
import { focusRing, focusRingInset, focusFieldInvalid } from "./lib/focus";
import { ixControl, ixControlSoft, ixFillLayer, ixSelected, ixTabBar, ixTabUnderline } from "./lib/interaction";
import { cn } from "./lib/utils";
export { controlHeight, controlMotion, controlRadius, controlSizes, controlText, fieldPresentation, fieldSizes, fieldTouchText } from "./lib/control-presentation";

// The one primary fill. `sandbox` is an alias of `default`, kept so its callers render the same button; it goes at the next major.
const primaryButton = `bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.97] ${ixControl}`;

export const buttonVariants = cva(
  `inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-control)] font-medium ${controlMotion} ${focusRing} disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 motion-reduce:active:scale-100 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0`,
  {
    variants: {
      variant: {
        default: primaryButton,
        destructive:
          `bg-destructive text-destructive-foreground hover:bg-destructive/90 active:scale-[0.97] ${ixControl}`,
        outline:
          `border border-border bg-card text-foreground active:scale-[0.97] ${ixFillLayer} ${ixControl}`,
        "destructive-outline":
          `border border-[var(--surface-danger-border)] bg-card hover:bg-[var(--surface-danger-bg)] active:scale-[0.97] text-[var(--surface-danger-text)] ${ixControl}`,
        secondary:
          `bg-[var(--state-hover)] border border-border text-foreground hover:bg-[var(--state-selected)] active:bg-[var(--state-pressed)] active:scale-[0.97] ${ixControl}`,
        ghost:
          `hover:text-foreground text-muted-foreground border border-transparent ${ixControlSoft}`,
        link: `text-[var(--accent-text)] underline-offset-4 hover:underline ${ixControlSoft}`,
        /** @deprecated Renders `default`; use it. */
        sandbox: primaryButton,
      },
      size: {
        default: `${controlHeight.md} ${controlText.md} ${controlRadius.md} ${touchTarget} px-4 py-2`,
        md: `${controlHeight.md} ${controlText.md} ${controlRadius.md} ${touchTarget} px-4 py-2`,
        sm: `${controlHeight.sm} ${controlText.sm} ${controlRadius.sm} ${touchTarget} px-3`,
        lg: `${controlHeight.lg} ${controlText.lg} ${controlRadius.lg} ${touchTarget} px-7`,
        display: "tangle-control-display",
        xl: "h-13 rounded-xl px-9 text-base",
        icon: `${controlSquare.md} ${controlText.md} ${controlRadius.md} ${touchTarget}`,
        "icon-sm": `${controlSquare.sm} ${controlText.sm} ${controlRadius.sm} ${touchTarget}`,
        "icon-lg": `${controlSquare.lg} ${controlText.lg} ${controlRadius.lg} ${touchTarget}`,
        ...controlSizes,
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);


export const inputVariants = cva(
  cn(
    "flex w-full border py-1 placeholder:text-[var(--field-placeholder,var(--text-dim))]",
    "disabled:cursor-not-allowed disabled:opacity-50 file:border-0 file:bg-transparent file:font-medium",
    fieldPresentation,
    fieldTouchText,
  ),
  {
    variants: {
      // `default` and `sandbox` render the same field; both names stay valid.
      variant: {
        default: "",
        sandbox: "",
        error: focusFieldInvalid,
      },
      size: {
        default: fieldSizes.md,
        md: fieldSizes.md,
        sm: fieldSizes.sm,
        lg: fieldSizes.lg,
        compact: cn(fieldSizes.md, controlSizes.compact),
        touch: cn(fieldSizes.md, controlSizes.touch),
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);


export const tablePresentation = {
  root: "w-full caption-bottom text-sm",
  wrapper: "relative w-full overflow-auto",
  comparisonWrapper: "tangle-comparison-frame",
  comparison: "tangle-comparison-table",
  head: "[&_tr]:border-b",
  body: "[&_tr:last-child]:border-0",
  footer: "border-t bg-card font-medium [&>tr]:last:border-b-0",
  row: `border-border border-b ${controlMotion} hover:bg-[var(--state-hover)] data-[state=selected]:bg-[var(--state-selected)]`,
  columnHeader: "h-12 px-4 text-left align-middle font-medium text-muted-foreground [&:has([role=checkbox])]:pr-0",
  cell: "p-4 align-middle [&:has([role=checkbox])]:pr-0",
  caption: "mt-4 text-muted-foreground text-sm",
} as const;

/**
 * The data table's named parts (`styles/presentation.css` owns their values). A Hono page writes these classes and the
 * `data-*` attributes below; React uses `DataTable`. On the root: `data-density="compact"`, `data-surface="none"` inside
 * a card, `data-layout="stack"` (default for column tables) or `"scroll"`. On a cell: `data-align="end"` for numbers,
 * `data-primary` for the row's title, `data-label` for its column's name when the row stacks. On a row: `aria-current` or `data-state="selected"` for the open one, `data-href` or `data-clickable` when it opens or selects something. On a status:
 * `data-run-status` from `statusMeta`. A value's note (`note`) is its own wrapping line under the value, in a numeric
 * cell too. On a bar: `--tangle-dt-bar` as its fill width and `data-tone`.
 * `--tangle-dt-font` and `--tangle-dt-font-small` on the root set the body and the small text (header, meta, stacked
 * labels), for a product with its own type floor.
 */
export const dataTablePresentation = {
  root: "tangle-data-table",
  head: "tangle-data-table-head",
  title: "tangle-data-table-title",
  meta: "tangle-data-table-meta",
  actions: "tangle-data-table-actions",
  toolbar: "tangle-data-table-toolbar",
  stackedToolbar: "tangle-data-table-stacked-toolbar",
  pager: "tangle-data-table-pager",
  scroll: "tangle-data-table-scroll",
  table: "tangle-data-table-table",
  faint: "tangle-data-table-faint",
  mono: "tangle-data-table-mono",
  status: "tangle-data-status",
  note: "tangle-data-note",
  bar: "tangle-data-bar",
  barTrack: "tangle-data-bar-track",
  barFill: "tangle-data-bar-fill",
  barValue: "tangle-data-bar-value",
  money: "tangle-data-money",
  moneyMark: "tangle-data-money-mark",
  empty: "tangle-data-empty",
  emptyTitle: "tangle-data-empty-title",
  emptyDescription: "tangle-data-empty-description",
  emptyAction: "tangle-data-empty-action",
  toggle: "tangle-data-toggle",
  group: "tangle-data-group",
  detail: "tangle-data-detail",
  loading: "tangle-data-loading",
  skeleton: "tangle-data-skeleton",
  srOnly: "tangle-data-sr",
} as const;

export const emptyStatePresentation = {
  root: "flex flex-col items-center justify-center px-4 py-16 text-center",
  icon: "mb-4 rounded-full bg-muted p-4 text-muted-foreground",
  title: "font-semibold text-lg",
  description: "mt-2 max-w-sm text-muted-foreground text-sm",
  action: "mt-6",
} as const;

export const metricPresentation = {
  strip: "grid min-w-0 rounded-[var(--radius-lg)] border border-border bg-card shadow-[var(--shadow-card)]",
  item: "min-w-0 border-border p-4 sm:p-5",
  value: "mt-1 whitespace-normal [overflow-wrap:anywhere] font-semibold text-xl tabular-nums tracking-tight lg:text-2xl",
  label: "flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground text-sm",
  labelText: "min-w-0 whitespace-normal [overflow-wrap:anywhere]",
  hint: "mt-0.5 whitespace-normal [overflow-wrap:anywhere] text-[var(--text-dim)] text-xs",
} as const;

export const metricLayouts = {
  2: "grid-cols-1 sm:grid-cols-2 max-sm:[&>div+div]:border-t sm:[&>div:not(:nth-child(2n+1))]:border-l",
  3: "grid-cols-2 sm:grid-cols-3 max-sm:[&>div:not(:nth-child(2n+1))]:border-l sm:[&>div:not(:nth-child(3n+1))]:border-l",
  4: "grid-cols-2 sm:grid-cols-4 max-sm:[&>div:not(:nth-child(2n+1))]:border-l sm:[&>div:not(:nth-child(4n+1))]:border-l",
  5: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 max-sm:[&>div:not(:nth-child(2n+1))]:border-l sm:max-lg:[&>div:not(:nth-child(3n+1))]:border-l lg:[&>div:not(:nth-child(5n+1))]:border-l",
  6: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 max-sm:[&>div:not(:nth-child(2n+1))]:border-l sm:max-lg:[&>div:not(:nth-child(3n+1))]:border-l lg:[&>div:not(:nth-child(6n+1))]:border-l",
} as const;

/** Hand-rolled SVG charts: every stroke and fill is currentColor against a
 * token class, so ink stays theme-aware with no hardcoded hues. Charts draw
 * lines and text only; the grouping plane (border, surface) is caller-owned. */
export const chartPresentation = {
  sparkline: "h-9 w-full text-primary",
  root: "h-auto w-full",
  axis: "text-muted-foreground",
  gridLine: "opacity-20",
  referenceLine: "opacity-60",
  primarySeries: "text-primary",
  secondarySeries: "text-muted-foreground",
  area: "opacity-10",
} as const;

export const dialogPresentation = {
  overlay: "fixed inset-0 z-50 bg-black/40",
  transition: surfaceMotion,
  position: `fixed top-[var(--visible-center,50%)] left-[50%] z-50 grid ${fitsWindow} w-full max-w-lg translate-x-[-50%] translate-y-[-50%]`,
  surface: "gap-4 rounded-2xl border bg-popover text-popover-foreground p-6 shadow-[var(--shadow-overlay)]",
  close: `absolute top-4 right-4 rounded-sm opacity-70 ${controlMotion} hover:opacity-100 focus-visible:opacity-100 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground`,
  header: "flex flex-col space-y-1.5 text-center sm:text-left",
  footer: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
  title: "font-semibold text-lg leading-none tracking-tight",
  description: "text-muted-foreground text-sm",
} as const;

/** Native-dialog adapter for Hono/static markup. Radix remains the React Dialog/Sheet owner. */
export function bindDialog(dialog: HTMLDialogElement, trigger: HTMLElement): () => void {
  const sync = () => trigger.setAttribute("aria-expanded", String(dialog.open));
  const show = () => {
    // Opening gives focus to the first control, and the browser scrolls to it. A long dialog still opens at its top.
    if (!dialog.open) { dialog.showModal(); dialog.scrollTop = 0; }
    sync();
  };
  const close = () => { sync(); trigger.focus(); };
  const click = (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof Element && target.closest("[data-dialog-close]")) dialog.close();
  };
  // Native modal inertness blocks page controls, but Tab can still visit browser
  // chrome at a boundary. Keep this reading surface's keyboard cycle local.
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Tab" || !dialog.open) return;
    const candidates = [...dialog.querySelectorAll<HTMLElement>("*")]
      .filter(element => (element.tabIndex >= 0 || (element.isContentEditable && !element.hasAttribute("tabindex")))
        && !element.matches(":disabled") && !element.closest("[inert]")
        && element.getClientRects().length > 0 && getComputedStyle(element).visibility === "visible");
    const radio = (element: Element): element is HTMLInputElement => element instanceof HTMLInputElement && element.type === "radio" && !!element.name;
    const sameRadioGroup = (a: Element, b: Element) => radio(a) && radio(b) && a.name === b.name && a.form === b.form && a.getRootNode() === b.getRootNode();
    const stops = candidates.filter(element => {
      if (!radio(element)) return true;
      const group = candidates.filter(candidate => sameRadioGroup(element, candidate));
      const checked = group.find(candidate => (candidate as HTMLInputElement).checked);
      return element === (checked ?? (event.shiftKey ? group.at(-1) : group[0]));
    }).sort((a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity));
    const first = stops[0], last = stops.at(-1), active = document.activeElement;
    if (!first) { event.preventDefault(); dialog.focus(); return; }
    const atBoundary = (boundary: HTMLElement) => active === boundary || (active instanceof Element && sameRadioGroup(active, boundary));
    if (active === dialog || (event.shiftKey ? atBoundary(first) : atBoundary(last!))) {
      event.preventDefault(); (event.shiftKey ? last! : first).focus();
    }
  };
  // The heading that names the dialog and the row of its last close button stay in sight when the dialog scrolls.
  const mark = (element: Element | null | undefined, part: string) => {
    if (element && element !== dialog && dialog.contains(element) && !element.hasAttribute("data-dialog-part")) element.setAttribute("data-dialog-part", part);
  };
  const title = document.getElementById(dialog.getAttribute("aria-labelledby")?.split(/\s+/)[0] ?? "");
  mark(title, "title");
  mark(title?.parentElement, "header");
  mark([...dialog.querySelectorAll("[data-dialog-close]")].at(-1)?.parentElement, "footer");
  const unfit = fitWindow(dialog);
  trigger.setAttribute("aria-haspopup", "dialog");
  if (dialog.id) trigger.setAttribute("aria-controls", dialog.id);
  sync();trigger.addEventListener("click",show);dialog.addEventListener("close",close);dialog.addEventListener("click",click);dialog.addEventListener("keydown",key);
  return () => {unfit();trigger.removeEventListener("click",show);dialog.removeEventListener("close",close);dialog.removeEventListener("click",click);dialog.removeEventListener("keydown",key);};
}

/**
 * The settings section links of PageShell `measure="settings"`, for any host: PageShell binds its
 * nav with it, and a server-rendered host binds the same markup. On the tab strip the current link
 * (`aria-current="page"`) is centred by scrolling the strip only, never the page. It centres when
 * the current link changes or first becomes reachable, never on scroll or on a change that keeps
 * the same current link, so a user who scrolled to the first or last section stays there; resize
 * and font swaps re-centre only until the user first scrolls the strip. A plain click on a link to
 * another document makes it current at once, while that document loads, and a page restored from
 * the back-forward cache shows the link it left.
 */
export function bindSettingsNav(nav: HTMLElement): () => void {
  let centredKey: string | null = null;
  let userScrolled = false;
  let left: { from: Element | null; to: Element } | null = null;
  const current = () => nav.querySelector<HTMLElement>('[aria-current="page"]');
  const reveal = (layoutOnly: boolean) => {
    const link = current();
    if (nav.scrollWidth <= nav.clientWidth || !link) return;
    const key = link.getAttribute("href") ?? link.textContent ?? "";
    if (key !== centredKey) userScrolled = false;
    else if (!layoutOnly || userScrolled) return;
    centredKey = key;
    const strip = nav.getBoundingClientRect(), box = link.getBoundingClientRect();
    nav.scrollLeft += box.left + box.width / 2 - (strip.left + strip.width / 2);
  };
  const mark = (from: Element | null, to: Element | null) => { from?.removeAttribute("aria-current"); to?.setAttribute("aria-current", "page"); };
  // On window, so it runs after the page's own handlers: a client router that took the click
  // (preventDefault) sets the current link itself.
  const click = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
    if (!(link instanceof HTMLAnchorElement) || !nav.contains(link) || (link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    if (link.origin !== location.origin || link.pathname + link.search === location.pathname + location.search) return;
    const from = current();
    if (from === link) return;
    left = { from, to: link };
    mark(from, link);
  };
  const restore = (event: PageTransitionEvent) => {
    if (!event.persisted || !left) return;
    mark(left.to, left.from);
    left = null;
  };
  const onUser = () => { userScrolled = true; };
  const userEvents = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
  for (const type of userEvents) nav.addEventListener(type, onUser, { passive: true });
  window.addEventListener("click", click);
  window.addEventListener("pageshow", restore);
  let live = true;
  reveal(false);
  // A web font swap widens the tabs without resizing the strip.
  void document.fonts?.ready.then(() => { if (live) reveal(true); });
  const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => reveal(true));
  resize?.observe(nav);
  // Links a host replaces (sections loaded later, a new aria-current) can change the current link.
  const links = new MutationObserver(() => reveal(false));
  links.observe(nav, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["aria-current"] });
  return () => {
    live = false;
    resize?.disconnect();
    links.disconnect();
    for (const type of userEvents) nav.removeEventListener(type, onUser);
    window.removeEventListener("click", click);
    window.removeEventListener("pageshow", restore);
  };
}

export const labelVariants = cva(
  `font-medium text-[length:var(--font-size-label,0.9375rem)] ${fieldTouchText} leading-5 peer-disabled:cursor-not-allowed peer-disabled:opacity-70`,
);

export const helpPresentation = {
 root: "text-[length:var(--font-size-help,0.9375rem)] leading-5",
 error: "font-medium text-[var(--surface-danger-text)]",
 hint: "text-[var(--text-dim)]",
};

export const cardPresentation = {
 root: `rounded-[var(--radius-lg)] border text-card-foreground ${controlMotion}`,
 padding: "p-4",
 variants: {
    default: "bg-card border-border shadow-[var(--edge-highlight),var(--shadow-card)]",
    elevated: "bg-muted/50 border-border shadow-[var(--shadow-card)]",
    glass: "bg-card border-border shadow-[var(--shadow-card)]",
    sandbox: "bg-muted/50 border-primary/20 shadow-[var(--shadow-accent)]",
  },
} as const;

/** Canonical segmented, pill and underline navigation presentation. */
export const tabsPresentation = {
list: {
    default:
      "inline-flex h-10 items-center justify-center rounded-md bg-[var(--state-hover)] p-1 text-muted-foreground",
    pills: "inline-flex items-center gap-2",
    underline: "inline-flex items-stretch border-b border-border",
  },
  /** `fill` on an underline list: the strip spans its container and the tabs share it in equal cells. */
  fill: "flex w-full [&>[role=tab]]:flex-1 [&>[role=tab]]:min-w-max",
trigger: {
    default:
      `inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ${controlMotion} ${focusRing} disabled:pointer-events-none disabled:opacity-50 ${ixControlSoft} ${ixSelected} data-[state=active]:bg-card data-[state=active]:shadow-[0_1px_2px_rgb(0_0_0/0.08)]`,
    pills:
      `inline-flex items-center justify-center whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${controlMotion} ${focusRing} disabled:pointer-events-none disabled:opacity-50 data-[state=inactive]:text-muted-foreground ${ixControlSoft} ${ixSelected}`,
    underline:
      `group/tab inline-flex min-h-[var(--control-height-lg)] items-stretch justify-center -mb-px px-3 whitespace-nowrap text-sm font-medium ${controlMotion} ${focusRingInset} disabled:pointer-events-none disabled:opacity-50 text-muted-foreground ${ixTabUnderline}`,
  },
  /** The underline trigger's label: it reaches the strip's rule and carries the selected bar at its own width. */
  underlineLabel: `inline-flex items-center gap-2 ${ixTabBar}`,
} as const;
export { ixControlSoft, ixSelected, ixTabBar, ixTabUnderline } from "./lib/interaction";

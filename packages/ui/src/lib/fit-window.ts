/**
 * Keeps a dialog, sheet or popover inside the window. One that fits is left alone. One that is too tall scrolls,
 * and its title and buttons (the parts marked `data-dialog-part`) stay in sight while the rest moves between them.
 * Dialogs already built from our parts get this unchanged, so it reads their layout instead of asking for a new one.
 */

/** Tallest a dialog may be. `--visible-height` is the part of the window an on-screen keyboard leaves free. */
export const fitsWindow = "max-h-[calc(var(--visible-height,100dvh)-2rem)]";

const px = (value: string) => Number.parseFloat(value) || 0;
/** Room left between a part that stays and the text passing it. It is smaller than the gap the parts have at rest. */
const BREATHING = 6;

export function fitWindow(box: HTMLElement): () => void {
  if (typeof ResizeObserver === "undefined") return () => {};
  const before = new Map<HTMLElement, Map<string, string>>();
  const set = (element: HTMLElement, styles: Record<string, string>) => {
    const saved = before.get(element) ?? new Map<string, string>();
    before.set(element, saved);
    for (const [name, value] of Object.entries(styles)) {
      if (!saved.has(name)) saved.set(name, element.style.getPropertyValue(name));
      if (element.style.getPropertyValue(name) !== value) element.style.setProperty(name, value);
    }
  };
  const release = (element: HTMLElement | null | undefined) => {
    if (!element) return;
    for (const [name, value] of before.get(element) ?? []) element.style.setProperty(name, value);
    before.delete(element);
  };
  const part = (name: string) => [...box.querySelectorAll<HTMLElement>(`[data-dialog-part="${name}"]`)]
    .filter(element => before.has(element) || !/absolute|fixed/.test(getComputedStyle(element).position));

  /** A sticky child of a grid stays in its own row, so one-column grids become the same column in flex. */
  const column = (element: HTMLElement) => {
    const { display, gridTemplateColumns } = getComputedStyle(element);
    if (before.get(element)?.has("flex-direction") !== true && display !== "grid") return display !== "inline-grid";
    if (display === "grid" && gridTemplateColumns.trim().includes(" ")) return false;
    set(element, { display: "flex", "flex-direction": "column" });
    for (const child of element.children) if (child instanceof HTMLElement) set(child, { "flex-shrink": "0" });
    return true;
  };
  /** Whether `element` can stay in sight for the whole scroll of the box. */
  const canStay = (element: HTMLElement) => {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      if (parent !== box && getComputedStyle(parent).overflowY !== "visible") return false;
      if (!column(parent)) return false;
      if (parent === box) return true;
    }
    return false;
  };
  const surface = (element: HTMLElement | null): string => {
    for (; element; element = element === box ? null : element.parentElement) {
      const { backgroundColor } = getComputedStyle(element);
      if (!/^transparent$|, 0\)$|\/ 0\)$/.test(backgroundColor)) return backgroundColor;
    }
    return "Canvas";
  };
  /** Holds a part `at` this far inside the padding of the box, where the browser measures a sticky edge from. Its colour also covers the padding between it and that edge, where text would show. */
  const hold = (element: HTMLElement, edge: "top" | "bottom", at: number, padding: number) => {
    const color = surface(element), height = Math.max(1, element.offsetHeight), out = edge === "top" ? -1 : 1;
    const covers = [`0 ${-out * BREATHING}px 0 ${color}`];
    for (let reach = Math.min(height, padding); reach > 0; reach = reach < padding ? Math.min(reach + height, padding) : 0) covers.push(`0 ${out * reach}px 0 ${color}`);
    set(element, { position: "sticky", [edge]: `${at}px`, "z-index": "10", "background-color": color, "box-shadow": covers.join(", ") });
  };

  let close: { element: HTMLElement; top: number; right: number } | undefined;
  let kept = { top: 0, bottom: 0 };
  const arrange = () => {
    const style = getComputedStyle(box);
    const tall = box.scrollHeight > box.clientHeight + 1
      && (before.has(box) || /auto|scroll/.test(style.overflowY) || box.offsetHeight >= (px(style.maxHeight) || visible().height) - 1);
    if (!tall) {
      for (const element of [...before.keys()]) release(element);
      close = undefined;
      kept = { top: 0, bottom: 0 };
      return;
    }
    set(box, { "overflow-y": "auto", "overscroll-behavior": "contain" });
    const top = px(style.paddingTop), bottom = px(style.paddingBottom), room = box.clientHeight;
    const title = part("title")[0], footer = part("footer").at(-1);
    const header = title?.closest<HTMLElement>('[data-dialog-part="header"]');
    // A short header stays whole. Of a long one, such as a question with a long text, the title stays.
    const headed = header && header.offsetHeight <= room / 4 ? header.offsetHeight : title?.offsetHeight ?? 0;
    const footed = footer?.offsetHeight ?? 0;
    kept = { top, bottom };
    if (footer && footed + bottom < room / 2 && canStay(footer)) {
      hold(footer, "bottom", 0, bottom);
      kept.bottom = bottom + footed + BREATHING;
    } else release(footer);
    if (title && top + headed + kept.bottom < room * 0.75 && canStay(header ?? title)) {
      if (header) hold(header, "top", headed - header.offsetHeight, top);
      hold(title, "top", 0, top);
      kept.top = top + headed + BREATHING;
    } else { release(title); release(header); }
    const button = box.querySelector<HTMLElement>(':scope > [data-dialog-part="close"]');
    if (!button) return;
    if (close?.element !== button) {
      const at = getComputedStyle(button);
      if (at.position !== "absolute") return;
      close = { element: button, top: px(at.top), right: px(at.right) };
    }
    if (!column(box) || !/^column/.test(getComputedStyle(box).flexDirection) || !/flex/.test(getComputedStyle(box).display)) return;
    // It takes no room: its margins give back its height and the gap after it.
    const lift = close.top - top;
    set(button, {
      position: "sticky", order: "-1", top: `${lift}px`, right: "auto", "z-index": "20", "align-self": "flex-end", "flex-shrink": "0",
      "margin-top": `${lift}px`, "margin-right": `${close.right - px(style.paddingRight)}px`,
      "margin-bottom": `${-lift - button.offsetHeight - px(style.rowGap)}px`,
    });
  };

  /** The part of the window nothing covers. Only an on-screen keyboard makes it smaller than the window itself. */
  const visible = () => {
    const view = window.visualViewport;
    const keyboard = view && Math.abs(view.scale - 1) < 0.05 && window.innerHeight - view.height > 100;
    return keyboard ? { keyboard, top: view.offsetTop, height: view.height } : { keyboard: false, top: 0, height: window.innerHeight };
  };
  let capped = false;
  const cap = (height?: number) => {
    if (capped) box.style.removeProperty("max-height");
    capped = height !== undefined && box.offsetHeight > height;
    if (capped) box.style.setProperty("max-height", `${height}px`);
  };
  const place = () => {
    const view = visible();
    const names = ["--visible-height", "--visible-top", "--visible-bottom", "--visible-center"];
    if (!view.keyboard) {
      cap();
      for (const name of names) box.style.removeProperty(name);
    }
    else {
      box.style.setProperty("--visible-height", `${view.height}px`);
      box.style.setProperty("--visible-top", `${view.top}px`);
      box.style.setProperty("--visible-bottom", `${window.innerHeight - view.top - view.height}px`);
      // An app may give its surface a height of its own, which the keyboard does not change.
      cap(view.height);
      const half = box.offsetHeight / 2 + 16;
      const center = Math.max(view.top + half, Math.min(window.innerHeight / 2, view.top + view.height - half));
      box.style.setProperty("--visible-center", `${center}px`);
    }
    arrange();
    if (view.keyboard && document.activeElement && box.contains(document.activeElement)) reveal(document.activeElement);
  };

  /** Scrolls a focused control out from under the title or the buttons. The browser counts it as in sight there. */
  const reveal = (target: Element) => {
    if (!before.has(box) || target === box || target.closest('[data-dialog-part="footer"], [data-dialog-part="title"], [data-dialog-part="close"]')) return;
    const outer = box.getBoundingClientRect(), inner = target.getBoundingClientRect();
    const top = outer.top + kept.top, bottom = outer.bottom - kept.bottom;
    if (inner.bottom > bottom) box.scrollTop += Math.min(inner.bottom - bottom, inner.top - top);
    else if (inner.top < top) box.scrollTop -= top - inner.top;
  };
  // Focus that comes from outside is the dialog opening, and that shows its top.
  const focus = (event: FocusEvent) => {
    const { target, relatedTarget } = event;
    if (target instanceof Element && relatedTarget instanceof Node && box.contains(relatedTarget)) requestAnimationFrame(() => reveal(target));
  };

  const sizes = new ResizeObserver(() => place());
  const watch = () => {
    sizes.disconnect();
    for (const element of [box, ...box.children, ...part("title"), ...part("header"), ...part("footer")]) sizes.observe(element);
  };
  const contents = new MutationObserver(() => { watch(); arrange(); });
  place();
  watch();
  contents.observe(box, { childList: true, subtree: true });
  box.addEventListener("focusin", focus);
  window.addEventListener("resize", place);
  window.visualViewport?.addEventListener("resize", place);
  window.visualViewport?.addEventListener("scroll", place);
  return () => {
    sizes.disconnect();
    contents.disconnect();
    box.removeEventListener("focusin", focus);
    window.removeEventListener("resize", place);
    window.visualViewport?.removeEventListener("resize", place);
    window.visualViewport?.removeEventListener("scroll", place);
  };
}

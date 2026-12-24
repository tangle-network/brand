/**
 * Closes the header's menus. They are native `<details>`, so they open before any script runs; this closes one on Escape,
 * on a click elsewhere and when focus leaves it. SiteNav binds itself where React runs. A page that ships its markup
 * without React passes the header here once.
 */
export function bindSiteNav(header: HTMLElement): () => void {
  const open = () => [...header.querySelectorAll<HTMLDetailsElement>("details[open]")];
  const onClick = (event: MouseEvent) => {
    for (const menu of open()) if (!menu.contains(event.target as Node)) menu.open = false;
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    for (const menu of open()) {
      menu.open = false;
      menu.querySelector("summary")?.focus();
    }
  };
  const onLeave = (event: FocusEvent) => {
    const to = event.relatedTarget as Node | null;
    if (to) for (const menu of open()) if (!menu.contains(to)) menu.open = false;
  };
  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  header.addEventListener("focusout", onLeave);
  return () => {
    document.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
    header.removeEventListener("focusout", onLeave);
  };
}

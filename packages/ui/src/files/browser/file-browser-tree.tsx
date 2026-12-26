import { FileTree as Tree, useFileTree } from "@pierre/trees/react";
import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties } from "react";
import { fitsIn, shortName } from "../file-name";
import { fileIcons, treeTones } from "./file-icon";
import { shownPaths, type ShownPaths } from "./shown-paths";
import type { FileChange, FileEntry } from "./source";

export interface FileBrowserTreeProps {
  entries: readonly FileEntry[];
  /** Instead of every file, the ones that changed, each with its lines. */
  changes?: readonly FileChange[];
  active?: string;
  writing?: string;
  drafts?: ReadonlyMap<string, string>;
  fresh?: ReadonlyMap<string, "new" | "changed">;
  /** What happened to each file, by its path, shown in the whole tree. A deleted file has a row when `entries` lists it. */
  marks?: ReadonlyMap<string, FileChange["kind"]>;
  /** A word or two beside a name, by its path: how much of a file was read, or that a folder is still being read or could not be. List a folder that is not read yet as `folder/`, and read it when `onFolder` says it was opened. */
  notes?: ReadonlyMap<string, string>;
  /** What a folder is called when its own name is not for reading, by its path. The path is still said and shown on pointing. */
  names?: ReadonlyMap<string, string>;
  /** Open folders from last time. Without them the top folders of a small tree start open, unless `onFolder` reads them. */
  expanded?: readonly string[];
  onExpanded?: (paths: readonly string[]) => void;
  /** Every folder open, as while filtering. What the person had open comes back after. */
  unfolded?: boolean;
  /** The person opened or closed a folder. */
  onFolder?: (path: string, open: boolean) => void;
  onOpen: (path: string) => void;
  /** What the tree is called for someone who cannot see it. */
  label?: string;
}

/** Every folder above these files, and folders listed by themselves. */
const foldersOf = (paths: readonly string[]) => {
  const folders = new Set<string>();
  for (const path of paths) for (let at = path.indexOf("/"); at >= 0; at = path.indexOf("/", at + 1)) folders.add(path.slice(0, at + 1));
  return [...folders];
};

const WORDS = {
  added: { word: "Added", low: "added", color: "var(--surface-success-text)" },
  modified: { word: "Changed", low: "changed", color: "var(--surface-warning-text)" },
  deleted: { word: "Deleted", low: "deleted", color: "var(--surface-danger-text)" },
} as const;

/** How many files under each folder have a mark, and the one word for them. */
const marksInside = (marks?: ReadonlyMap<string, FileChange["kind"]>) => {
  const folders = new Map<string, { count: number; kind: FileChange["kind"] }>();
  for (const [path, kind] of marks ?? []) for (let at = path.indexOf("/"); at >= 0; at = path.indexOf("/", at + 1)) {
    const folder = path.slice(0, at + 1), held = folders.get(folder);
    folders.set(folder, { count: (held?.count ?? 0) + 1, kind: held && held.kind !== kind ? "modified" : kind });
  }
  return folders;
};

const style = {
  "--trees-bg-override": "transparent", "--trees-fg-override": "hsl(var(--foreground))", "--trees-fg-muted-override": "hsl(var(--muted-foreground))",
  "--trees-bg-muted-override": "var(--ix-hover-bg)", "--trees-selected-bg-override": "var(--ix-sel-bg)", "--trees-selected-fg-override": "hsl(var(--foreground))",
  "--trees-focus-ring-color-override": "var(--focus-border)", "--trees-selected-focused-border-color-override": "var(--focus-border)",
  "--trees-indent-guide-bg-override": "hsl(var(--border))", "--trees-font-family-override": "var(--font-sans)", "--trees-font-size-override": "var(--type-secondary, 15px)",
  "--trees-border-radius-override": "8px", "--trees-padding-inline-override": "8px", "--trees-item-margin-x-override": "0px", "--trees-item-padding-x-override": "8px",
  "--trees-item-row-gap-override": "8px", "--trees-level-gap-override": "10px", "--trees-git-lane-width-override": "0px",
  ...treeTones, "--trees-icon-gray": "hsl(var(--muted-foreground))",
  height: "100%",
} as CSSProperties;

// The tree draws in its own root, which takes rules only as text.
const rules = `
  :host { color-scheme: inherit; }
  [data-file-tree-sticky-overlay-content="true"] { background: var(--files-side, var(--surface-chrome)); box-shadow: none; }
  [data-type="item"][data-file-tree-sticky-row="true"] { background: var(--files-side, var(--surface-chrome)); }
  [data-type="item"][data-item-focused="true"]:not(:focus-visible):before { outline: none; }
  [data-item-section="spacing-item"] { opacity: .8; }
  /* A name too long for its row is cut as every other file name is. */
  [data-item-section="content"] > [data-truncate-container] { display: grid; grid-template-columns: minmax(0, 1fr); direction: ltr; }
  [data-item-section="content"] > [data-truncate-container] > *, [data-short]::before { grid-area: 1 / 1; }
  [data-item-section="content"] [data-truncate-priority] { display: block; }
  [data-short] > * { opacity: 0; }
  [data-short]::before { content: attr(data-short); }
  [data-item-section="decoration"] { font-variant-numeric: tabular-nums; color: hsl(var(--muted-foreground)); flex: none; overflow: visible; }
  [data-item-section="decoration"] > span { overflow: visible; }
  [data-row-kind="deleted"] [data-item-section="content"] > :not([data-item-section]) { text-decoration: line-through; color: hsl(var(--muted-foreground)); }
`;

/** The rows in sight, each name in the room it has. The tree draws them and would show a name's extension alone after the dots. */
function cutNames(root: ShadowRoot) {
  const names = [...root.querySelectorAll<HTMLElement>("[data-item-section=content] > [data-truncate-container]")];
  const cuts = names.map(name => { const fits = fitsIn(name); return fits && shortName(name.textContent ?? "", fits); });
  names.forEach((name, at) => { const cut = cuts[at]; if (cut === undefined) name.removeAttribute("data-short"); else if (name.dataset.short !== cut) name.dataset.short = cut; });
}

const kindOf = ({ changes, marks, drawn }: { changes: ReadonlyMap<string, FileChange>; marks?: ReadonlyMap<string, FileChange["kind"]>; drawn: ShownPaths }, path: string) => {
  const real = drawn.real(path);
  return changes.get(real)?.kind ?? (changes.size ? undefined : marks?.get(real));
};

/** The path of a row that goes by another name. A row can stand for a run of folders with nothing else in them. */
const pathOf = (drawn: ShownPaths, row: { path: string; flattenedSegments?: readonly { path: string }[] }) =>
  [row, ...row.flattenedSegments ?? []].some(({ path }) => drawn.named(drawn.real(path))) ? drawn.real(row.path).replace(/\/$/, "") : undefined;

/** Folders and files. Ninety thousand paths draw as fast as ninety. */
export function FileBrowserTree({ entries, changes, active, writing, drafts, fresh, marks, notes, names, expanded, onExpanded, unfolded = false, onFolder, onOpen, label }: FileBrowserTreeProps) {
  const drawn = useMemo(() => shownPaths((changes ?? entries).map(entry => entry.path), names), [changes, entries, names]), { paths } = drawn;
  const inside = useMemo(() => marksInside(marks), [marks]);
  const now = useRef({ active, writing, drafts, fresh, marks, notes, inside, drawn, onOpen, onExpanded, onFolder, unfolded, changes: new Map<string, FileChange>(), folders: new Map<string, number>() });
  now.current = { ...now.current, active, writing, drafts, fresh, marks, notes, inside, drawn, onOpen, onExpanded, onFolder, unfolded };
  useMemo(() => {
    now.current.changes = new Map((changes ?? []).map(change => [change.path, change]));
    const folders = new Map<string, number>();
    for (const path of fresh?.keys() ?? []) for (let at = path.indexOf("/"); at >= 0; at = path.indexOf("/", at + 1)) {
      const folder = path.slice(0, at + 1);
      folders.set(folder, (folders.get(folder) ?? 0) + 1);
    }
    now.current.folders = folders;
  }, [changes, fresh]);
  const syncing = useRef(false), drawing = useRef(false);
  const coarse = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  const { model } = useFileTree({
    paths, search: false, stickyFolders: true, flattenEmptyDirectories: true, nameTruncationPriority: "end",
    // A folder that is read when it is opened starts closed, or the first press would close it unread.
    initialExpansion: changes || (!expanded && !onFolder && paths.length <= 60) ? "open" : "closed", initialExpandedPaths: !changes && expanded ? expanded.map(drawn.show) : undefined,
    itemHeight: coarse ? 44 : 24, icons: fileIcons, unsafeCSS: rules,
    renderRowDecoration: ({ item, row }) => {
      const { writing, drafts, fresh, marks, notes, inside, changes, folders, drawn } = now.current;
      const path = drawn.real(item.path), folder = row.kind === "directory" ? path.replace(/\/?$/, "/") : undefined;
      const change = changes.get(path);
      if (path === writing) return { text: "Writing", parts: [{ text: "Writing", color: "var(--accent-text)" }] };
      if (drafts?.has(path)) return { text: "Not saved", parts: [{ text: "Not saved", color: "var(--accent-text)" }] };
      if (change) return change.added === undefined ? null : { text: `+${change.added} −${change.removed ?? 0}`, title: `${change.added} lines added, ${change.removed ?? 0} removed`,
        parts: [...change.added ? [{ text: `+${change.added}`, color: "var(--surface-success-text)" }] : [], ...change.removed ? [{ text: `${change.added ? "\u2002" : ""}−${change.removed}`, color: "var(--surface-danger-text)" }] : []] };
      // A folder called something else still says its path.
      const also = pathOf(drawn, row);
      const plain = also ? { text: "", title: also } : null;
      if (changes.size) return plain;
      const note = notes?.get(path.replace(/\/$/, ""));
      if (note) return { text: note, title: [note, also].filter(Boolean).join(", ") };
      const news = folder ? !row.isExpanded && folders.get(folder) : 0;
      if (news) return { text: `${news} new`, title: [`${news} new or changed since you last looked`, also].filter(Boolean).join(", "), parts: [{ text: `${news} new`, color: "var(--accent-text)" }] };
      const held = folder && inside.get(folder);
      if (held) { const text = `${held.count} ${WORDS[held.kind].low}`; return { text, title: [text, also].filter(Boolean).join(", ") }; }
      const mark = marks?.get(path);
      if (mark) return { text: WORDS[mark].word, parts: [{ text: WORDS[mark].word, color: WORDS[mark].color }] };
      const seen = fresh?.get(path);
      return seen ? { text: seen === "new" ? "New" : "Changed", title: seen === "new" ? "Added since you last looked" : "Changed since you last looked", parts: [{ text: seen === "new" ? "New" : "Changed", color: "var(--accent-text)" }] } : plain;
    },
    getRowAttributes: row => ({ "data-row-kind": kindOf(now.current, row.path), "data-row-path": pathOf(now.current.drawn, row) }),
    onSelectionChange: selected => {
      const last = selected.at(-1), path = last && now.current.drawn.real(last);
      if (!syncing.current && path && !path.endsWith("/") && path !== now.current.active) now.current.onOpen(path);
    },
    onExpandedChange: (path, open) => {
      const { onExpanded, onFolder, unfolded } = now.current;
      if (!drawing.current && !unfolded) { mine.current = model.getExpandedPaths().map(now.current.drawn.real); onExpanded?.(mine.current); }
      if (!syncing.current) onFolder?.(now.current.drawn.real(path).replace(/\/$/, ""), open);
    },
  });

  // The folders this person has open. Filtering and a new list draw over them and never change them.
  const mine = useRef<readonly string[]>([]);
  useEffect(() => { mine.current = model.getExpandedPaths().map(now.current.drawn.real); }, [model]);
  const before = useRef({ paths, unfolded: false });
  useEffect(() => {
    const old = before.current;
    before.current = { paths, unfolded };
    const same = old.paths === paths || (old.paths.length === paths.length && old.paths.every((path, i) => path === paths[i]));
    if (same && old.unfolded === unfolded) return;
    drawing.current = syncing.current = true;
    if (!same) model.resetPaths(paths);
    if (unfolded) model.setExpandedPaths(foldersOf(paths));
    else if (old.paths.length) model.setExpandedPaths(mine.current.map(now.current.drawn.show));
    else mine.current = model.getExpandedPaths().map(now.current.drawn.real);
    drawing.current = syncing.current = false;
  }, [model, paths, unfolded]);

  // Words on the rows change without the paths changing.
  useEffect(() => {
    const host = model.getFileTreeContainer();
    if (host) model.render({ fileTreeContainer: host });
  }, [model, writing, drafts, fresh, marks, notes, names, changes]);

  const name = label ?? (changes ? "Changed files" : "Files");
  const open = active && drawn.show(active);
  // The open file is the selected row, in sight. The keyboard stays where the person left it.
  useEffect(() => {
    let frame = 0;
    const show = () => {
      const host = model.getFileTreeContainer();
      if (!host?.clientHeight) { frame = requestAnimationFrame(show); return; }
      // The package gives its tree a role and no name.
      host.shadowRoot?.querySelector("[role=tree]")?.setAttribute("aria-label", name);
      syncing.current = true;
      for (const path of [...model.getSelectedPaths()]) if (path !== open) model.getItem(path)?.deselect();
      if (open && model.getItem(open)) {
        for (let at = open.indexOf("/"); at >= 0; at = open.indexOf("/", at + 1)) {
          const folder = model.getItem(open.slice(0, at + 1));
          if (folder && "expand" in folder && !folder.isExpanded()) folder.expand();
        }
        if (!model.getItem(open)?.isSelected()) model.getItem(open)?.select();
        model.scrollToPath(open, { focus: false, offset: "nearest" });
      }
      syncing.current = false;
    };
    frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, [model, open, paths, name]);

  useEffect(() => {
    let frame = 0, leave: (() => void) | undefined;
    const watch = () => {
      const host = model.getFileTreeContainer(), root = host?.shadowRoot;
      if (!root) { frame = requestAnimationFrame(watch); return; }
      const cut = () => cutNames(root), rows = new MutationObserver(cut), size = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(cut);
      rows.observe(root, { childList: true, subtree: true, characterData: true });
      size?.observe(host);
      document.fonts?.addEventListener("loadingdone", cut);
      cut();
      leave = () => { rows.disconnect(); size?.disconnect(); document.fonts?.removeEventListener("loadingdone", cut); };
    };
    watch();
    return () => { cancelAnimationFrame(frame); leave?.(); };
  }, [model]);

  // Only the rows in sight are drawn, so in a box without a height there would be none. This holds the box open for them, up to a limit.
  const room = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const grow = () => { if (room.current) room.current.style.height = `${model.getVisibleCount() * model.getItemHeight() + 16}px`; };
    grow();
    return model.subscribe(grow);
  }, [model]);

  const rowOf = (event: { nativeEvent: Event }) => event.nativeEvent.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement && node.dataset.itemPath !== undefined);
  return <div className="grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden" onMouseOver={event => {
    // A name that is cut, or that is not the file's own, says the whole path.
    const row = rowOf(event), title = row && (row.dataset.rowPath ?? (row.querySelector("[data-short]") ? drawn.real(row.dataset.itemPath!).replace(/\/$/, "") : ""));
    if (row && row.title !== title) row.title = title!;
  }} onClick={event => {
    // The open file's own row: on a phone that is the way back to it.
    if (open && rowOf(event)?.dataset.itemPath === open) onOpen(active!);
  }}>
    <div ref={room} aria-hidden className="pointer-events-none col-start-1 row-start-1 max-h-[min(60dvh,30rem)]" />
    <div className="col-start-1 row-start-1 min-h-0 pt-2"><Tree model={model} style={style} /></div>
  </div>;
}

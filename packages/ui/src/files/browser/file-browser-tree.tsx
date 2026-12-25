import { FileTree as Tree, useFileTree } from "@pierre/trees/react";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { treeTones } from "./file-icon";
import type { FileChange, FileEntry } from "./source";

export interface FileBrowserTreeProps {
  entries: readonly FileEntry[];
  /** Instead of every file, the ones that changed, each with its lines. */
  changes?: readonly FileChange[];
  active?: string;
  writing?: string;
  drafts?: ReadonlyMap<string, string>;
  fresh?: ReadonlyMap<string, "new" | "changed">;
  /** Open folders from last time. Without them the top folders of a small tree start open. */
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
  [data-item-section="decoration"] { font-variant-numeric: tabular-nums; color: hsl(var(--muted-foreground)); flex: none; overflow: visible; }
  [data-item-section="decoration"] > span { overflow: visible; }
  [data-row-kind="deleted"] [data-item-section="content"] { text-decoration: line-through; color: hsl(var(--muted-foreground)); }
`;

/** Folders and files. Ninety thousand paths draw as fast as ninety. */
export function FileBrowserTree({ entries, changes, active, writing, drafts, fresh, expanded, onExpanded, unfolded = false, onFolder, onOpen, label }: FileBrowserTreeProps) {
  const paths = useMemo(() => (changes ?? entries).map(entry => entry.path), [changes, entries]);
  const now = useRef({ active, writing, drafts, fresh, onOpen, onExpanded, onFolder, unfolded, changes: new Map<string, FileChange>(), folders: new Map<string, number>() });
  now.current = { ...now.current, active, writing, drafts, fresh, onOpen, onExpanded, onFolder, unfolded };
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
    initialExpansion: changes || (!expanded && paths.length <= 60) ? "open" : "closed", initialExpandedPaths: !changes && expanded ? [...expanded] : undefined,
    itemHeight: coarse ? 44 : 24, icons: { set: "complete", colored: true }, unsafeCSS: rules,
    renderRowDecoration: ({ item, row }) => {
      const { writing, drafts, fresh, changes, folders } = now.current;
      const change = changes.get(item.path);
      if (item.path === writing) return { text: "Writing", parts: [{ text: "Writing", color: "var(--accent-text)" }] };
      if (drafts?.has(item.path)) return { text: "Not saved", parts: [{ text: "Not saved", color: "var(--accent-text)" }] };
      if (change) return change.added === undefined ? null : { text: `+${change.added} −${change.removed ?? 0}`, title: `${change.added} lines added, ${change.removed ?? 0} removed`,
        parts: [...change.added ? [{ text: `+${change.added}`, color: "var(--surface-success-text)" }] : [], ...change.removed ? [{ text: `${change.added ? "\u2002" : ""}−${change.removed}`, color: "var(--surface-danger-text)" }] : []] };
      if (changes.size) return null;
      const inside = row.kind === "directory" && !row.isExpanded ? folders.get(item.path.endsWith("/") ? item.path : item.path + "/") : undefined;
      if (inside) return { text: `${inside} new`, title: `${inside} new or changed since you last looked`, parts: [{ text: `${inside} new`, color: "var(--accent-text)" }] };
      const news = fresh?.get(item.path);
      return news ? { text: news === "new" ? "New" : "Changed", title: news === "new" ? "Added since you last looked" : "Changed since you last looked", parts: [{ text: news === "new" ? "New" : "Changed", color: "var(--accent-text)" }] } : null;
    },
    getRowAttributes: row => ({ "data-row-kind": now.current.changes.get(row.path)?.kind }),
    onSelectionChange: selected => {
      const path = selected.at(-1);
      if (!syncing.current && path && !path.endsWith("/") && path !== now.current.active) now.current.onOpen(path);
    },
    onExpandedChange: (path, open) => {
      const { onExpanded, onFolder, unfolded } = now.current;
      if (!drawing.current && !unfolded) { mine.current = model.getExpandedPaths(); onExpanded?.(mine.current); }
      if (!syncing.current) onFolder?.(path.replace(/\/$/, ""), open);
    },
  });

  // The folders this person has open. Filtering and a new list draw over them and never change them.
  const mine = useRef<readonly string[]>([]);
  useEffect(() => { mine.current = model.getExpandedPaths(); }, [model]);
  const before = useRef({ paths, unfolded: false });
  useEffect(() => {
    const old = before.current;
    before.current = { paths, unfolded };
    const same = old.paths === paths || (old.paths.length === paths.length && old.paths.every((path, i) => path === paths[i]));
    if (same && old.unfolded === unfolded) return;
    drawing.current = syncing.current = true;
    if (!same) model.resetPaths(paths);
    if (unfolded) model.setExpandedPaths(foldersOf(paths));
    else if (old.paths.length) model.setExpandedPaths(mine.current);
    else mine.current = model.getExpandedPaths();
    drawing.current = syncing.current = false;
  }, [model, paths, unfolded]);

  // Words on the rows change without the paths changing.
  useEffect(() => {
    const host = model.getFileTreeContainer();
    if (host) model.render({ fileTreeContainer: host });
  }, [model, writing, drafts, fresh, changes]);

  const name = label ?? (changes ? "Changed files" : "Files");
  // The open file is the selected row, in sight. The keyboard stays where the person left it.
  useEffect(() => {
    let frame = 0;
    const show = () => {
      const host = model.getFileTreeContainer();
      if (!host?.clientHeight) { frame = requestAnimationFrame(show); return; }
      // The package gives its tree a role and no name.
      host.shadowRoot?.querySelector("[role=tree]")?.setAttribute("aria-label", name);
      syncing.current = true;
      for (const path of [...model.getSelectedPaths()]) if (path !== active) model.getItem(path)?.deselect();
      if (active && model.getItem(active)) {
        for (let at = active.indexOf("/"); at >= 0; at = active.indexOf("/", at + 1)) {
          const folder = model.getItem(active.slice(0, at + 1));
          if (folder && "expand" in folder && !folder.isExpanded()) folder.expand();
        }
        if (!model.getItem(active)?.isSelected()) model.getItem(active)?.select();
        model.scrollToPath(active, { focus: false, offset: "nearest" });
      }
      syncing.current = false;
    };
    frame = requestAnimationFrame(show);
    return () => cancelAnimationFrame(frame);
  }, [model, active, paths, name]);

  return <div className="h-full pt-2" onClick={event => {
    // The open file's own row: on a phone that is the way back to it.
    const row = event.nativeEvent.composedPath().find((node): node is HTMLElement => node instanceof HTMLElement && node.dataset.itemPath !== undefined);
    if (row && row.dataset.itemPath === active) onOpen(active!);
  }}><Tree model={model} style={style} /></div>;
}

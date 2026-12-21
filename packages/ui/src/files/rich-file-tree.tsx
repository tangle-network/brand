import {
  FileTree as PierreFileTree,
  useFileTree as usePierreFileTree,
} from "@pierre/trees/react";
import type {
  ContextMenuItem,
  ContextMenuOpenContext,
  GitStatus,
  GitStatusEntry,
} from "@pierre/trees";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { Sprite } from "../primitives/sprite";
import type { FileNode } from "./file-tree";

/**
 * Re-export Pierre's git-status union under a stable name so consumers
 * don't import directly from the dep. If we ever swap the underlying
 * implementation, only this file changes.
 */
export type RichFileTreeGitStatus = GitStatus;
export type RichFileTreeGitEntry = GitStatusEntry;

export interface RichFileTreeProps {
  /**
   * Either a recursive `FileNode` tree (matches the existing FileTree
   * input) or a flat list of canonical paths. Pass exactly one.
   */
  root?: FileNode;
  paths?: ReadonlyArray<string>;

  /** Currently-selected path. Pierre supports multi-select internally; the
   * wrapper exposes a single string for parity with FileTree. */
  selectedPath?: string;
  /** A file with current agent activity, independent of the reader's selection. */
  workingPath?: string;
  appearance?: "spring" | "ink" | "desk" | "lamp";
  /** Called whenever the selection changes (single-select fan-out). */
  onSelect?: (path: string) => void;

  /** Show the inline search input. Defaults to true. */
  search?: boolean;
  /** Open / closed initial expansion. Defaults to "open" — match FileTree. */
  initialExpansion?: "open" | "closed";

  /** Optional git-status decorations per path. */
  gitStatus?: ReadonlyArray<RichFileTreeGitEntry>;

  /**
   * Right-click / button-lane menu content. Receives the row and the
   * trigger context (which interaction opened the menu).
   */
  renderContextMenu?: (
    item: ContextMenuItem,
    context: ContextMenuOpenContext,
  ) => ReactNode;

  /** Optional header rendered above the tree rows. */
  header?: ReactNode;

  /**
   * Theme override map for shadow-DOM CSS variables. Most consumers can
   * leave this — defaults reference the host's canonical color tokens.
   */
  themeOverrides?: Partial<RichFileTreeThemeVars>;

  className?: string;
  style?: CSSProperties;
  /** Inline height (or set via `style.height`). Defaults to 100% of parent. */
  height?: number | string;
}

export interface RichFileTreeThemeVars {
  /** Selected-row background. */
  selectedBg: string;
  /** Selected-row foreground. */
  selectedFg: string;
  /** Default row foreground. */
  fg: string;
  /** Hover background. */
  hoverBg: string;
  /** Border / divider color. */
  border: string;
  /** Muted (parent path, breadcrumb) foreground. */
  mutedFg: string;
}

// The package exposes colours and dimensions for these parts, but no variables
// for guide visibility, activity animation or selection shadow.
const TREE_STATES = `
  [data-item-section="spacing-item"] { opacity: .7; }
  [role="treeitem"][aria-selected="true"] { box-shadow: inset 0 0 0 1px var(--border-accent); }
  [data-item-focused] { box-shadow: inset 0 0 0 2px var(--chat-focus), 0 0 8px var(--border-accent); }
  [title="Agent working here"] { display: inline-flex; align-items: center; gap: 6px; padding-inline: 8px; }
  [title="Agent working here"]::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: var(--chat-gold); box-shadow: 0 0 7px var(--chat-gold); animation: tree-lamp 1.8s ease-in-out infinite alternate; }
  :host([data-appearance="ink"]) [title="Agent working here"]::before {
    background: transparent; border: 2px solid var(--border-accent); border-top-color: var(--chat-gold);
    box-shadow: none; animation: tree-orbit 1.4s linear infinite;
  }
  :host([data-appearance="desk"]) [title="Agent working here"]::before { animation: none; }
  :host([data-appearance="lamp"]) [title="Agent working here"]::before { box-shadow: 0 0 3px var(--chat-gold), 0 0 10px var(--chat-gold); }
  @keyframes tree-lamp { to { opacity: .7; transform: scale(.92); } }
  @keyframes tree-orbit { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) {
    [title="Agent working here"]::before { animation: none !important; }
    [data-item-section="spacing-item"] { transition: none; }
  }
`;

const DEFAULT_THEME: RichFileTreeThemeVars = {
  selectedBg: "var(--chat-row-selected)",
  selectedFg: "var(--chat-ink)",
  fg: "var(--chat-secondary)",
  hoverBg: "var(--chat-control-hover)",
  border: "var(--border-default)",
  mutedFg: "var(--chat-muted)",
};

/**
 * Walk a recursive FileNode and return a flat list of canonical paths.
 *
 * Pierre infers directory structure from path segments — passing both
 * `dir` and `dir/file.md` collides because `dir` looks like a file.
 * We emit only files; pure-directory leaves get a trailing slash so
 * Pierre keeps them as folders even when they have no children.
 */
function flattenFileNode(node: FileNode, out: string[] = []): string[] {
  if (node.type === "file" && node.path) {
    out.push(node.path);
    return out;
  }
  if (node.type === "directory") {
    if (node.children?.length) {
      for (const child of node.children) {
        flattenFileNode(child, out);
      }
      return out;
    }
    // Empty directory: trailing slash keeps Pierre treating it as a folder.
    if (node.path) out.push(`${node.path}/`);
  }
  return out;
}

export function RichFileTree({
  root,
  paths,
  selectedPath,
  workingPath,
  appearance = "spring",
  onSelect,
  search = true,
  initialExpansion = "open",
  gitStatus,
  renderContextMenu,
  header,
  themeOverrides,
  className,
  style,
  height,
}: RichFileTreeProps) {
  if (root && paths) {
    throw new Error("RichFileTree: pass `root` or `paths`, not both");
  }

  const flatPaths = useMemo<string[]>(() => {
    if (paths) return Array.from(paths);
    if (root) return flattenFileNode(root);
    return [];
  }, [paths, root]);

  // Pierre creates its model once; event handlers must read the current owner.
  const selectionRef = useRef({ selectedPath, onSelect });
  selectionRef.current = { selectedPath, onSelect };
  const syncingSelectionRef = useRef(false);
  const previousSelectedPathRef = useRef(selectedPath);

  const activity = useRef(workingPath);
  activity.current = workingPath;
  const { model } = usePierreFileTree({
    paths: flatPaths,
    itemHeight: typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? 44 : 40,
    icons: { set: "complete", colored: true },
    unsafeCSS: TREE_STATES,
    renderRowDecoration: ({ item }) => item.path === activity.current ? {
      text: "Working", title: "Agent working here",
    } : null,
    search,
    initialExpansion,
    onSelectionChange: (selected) => {
      const next = selected[0];
      const current = selectionRef.current;
      if (!syncingSelectionRef.current && next && next !== current.selectedPath) {
        current.onSelect?.(next);
      }
    },
  });

  // Push git status whenever it changes. The model's setter is the only
  // way to update post-construction; useEffect keeps it in sync.
  useEffect(() => {
    model.setGitStatus(gitStatus);
  }, [model, gitStatus]);

  // The decoration callback belongs to the persistent model. Repaint its current
  // viewport when activity alone changes (including while following is paused).
  useEffect(() => {
    const host = model.getFileTreeContainer();
    if (host) model.render({ fileTreeContainer: host });
  }, [model, workingPath]);

  // Reset paths when the input changes after first render. resetPaths
  // re-uses the model and preserves expansion / selection where it can.
  const previousPaths = useRef(flatPaths);
  useEffect(() => {
    const old = previousPaths.current;
    previousPaths.current = flatPaths;
    if (old === flatPaths || (old.length === flatPaths.length && old.every((path, i) => path === flatPaths[i]))) return;
    model.resetPaths(flatPaths);
  }, [model, flatPaths]);

  // Drive controlled selection with Pierre's public item API, including clearing it.
  useEffect(() => {
    const previous = previousSelectedPathRef.current;
    previousSelectedPathRef.current = selectedPath;
    if (selectedPath === undefined && previous === undefined) return;
    const current = model.getSelectedPaths();
    if (current.length === (selectedPath ? 1 : 0) && current[0] === selectedPath) return;
    syncingSelectionRef.current = true;
    try {
      for (const path of [...current]) model.getItem(path)?.deselect();
      if (selectedPath) {
        // Open the ancestors before asking the virtualized viewport to reveal the file.
        const parts = selectedPath.split("/");
        for (let depth = 1; depth < parts.length; depth++) {
          const folder = model.getItem(parts.slice(0, depth).join("/") + "/");
          if (folder && "expand" in folder && !folder.isExpanded()) folder.expand();
        }
        model.getItem(selectedPath)?.select();
        model.scrollToPath(selectedPath, { focus: false, offset: "nearest" });
      }
    } finally {
      syncingSelectionRef.current = false;
    }
  }, [model, selectedPath, flatPaths]);

  // The virtualizer measures after mount. Reveal the controlled selection again
  // once the host has its actual size, including a change to the phone layout.
  useEffect(() => {
    if (!selectedPath || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => model.scrollToPath(selectedPath, { focus: false, offset: "nearest" }));
    });
    // Pierre mounts the host in a second React render after its ref is set.
    frame = requestAnimationFrame(() => {
      const host = model.getFileTreeContainer();
      if (host) observer.observe(host);
    });
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [model, selectedPath]);

  const theme = { ...DEFAULT_THEME, ...themeOverrides };
  const surface = appearance === "spring" ? "var(--chat-panel)" : `var(--file-${appearance}-panel)`;
  const themeStyle = {
    "--trees-bg-override": surface,
    "--trees-selected-bg-override": theme.selectedBg,
    "--trees-selected-fg-override": theme.selectedFg,
    "--trees-focus-ring-color-override": "var(--chat-focus)",
    "--trees-selected-focused-border-color-override": "var(--chat-focus)",
    "--trees-focus-ring-width-override": "2px",
    "--trees-input-bg-override": "var(--chat-field)",
    "--trees-fg-override": theme.fg,
    "--trees-bg-muted-override": theme.hoverBg,
    "--trees-border-color-override": theme.border,
    "--trees-indent-guide-bg-override": "var(--border-default)",
    "--trees-fg-muted-override": theme.mutedFg,
    "--trees-font-family-override": "var(--font-sans)",
    "--trees-font-size-override": "var(--font-size-sm)",
    "--trees-border-radius-override": "10px",
    "--trees-icon-width-override": "18px",
    "--trees-item-margin-x-override": "6px",
    "--trees-file-icon-color-markdown": "var(--tone-teal-icon)",
    "--trees-file-icon-color-typescript": "var(--tone-blue-icon)",
    "--trees-file-icon-color-json": "var(--tone-orange-icon)",
    "--trees-item-row-gap-override": "6px",
    "--trees-git-added-color-override": "var(--surface-success-text)",
    "--trees-git-modified-color-override": "var(--accent-text)",
    "--trees-git-deleted-color-override": "var(--surface-danger-text)",
    background: surface,
    border: "1px solid var(--border-default)",
    borderRadius: 16,
    boxShadow: "var(--chat-shadow)",
    overflow: "hidden",
    height: height ?? "100%",
    ...style,
  } as CSSProperties;
  return (
    <PierreFileTree
      model={model}
      data-appearance={appearance}
      aria-description={workingPath ? `Agent working in ${workingPath}` : undefined}
      header={header === undefined ? (
        <div className="flex items-center gap-3 border-b border-[var(--border-default)] px-4 py-2 text-[var(--chat-ink)]">
          <Sprite name="cabinet" size={40} />
          <strong className="text-base font-semibold">Project files</strong>
        </div>
      ) : header}
      renderContextMenu={renderContextMenu}
      className={className}
      style={themeStyle}
    />
  );
}

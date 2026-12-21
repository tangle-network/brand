import { formatBytes } from "../utils/format";
/**
 * FileTree — directory browser with file type icons.
 *
 * Renders a hierarchical file system view. Clicking a file
 * triggers onSelect with the full path.
 */

import { useState } from "react";
import { Folder, FolderOpen, ChevronRight } from "lucide-react";
import { Sprite, spriteFor } from "../primitives/sprite";
import { cn } from "../lib/utils";

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  mimeType?: string;
}

export interface FileTreeProps {
  root: FileNode;
  selectedPath?: string;
  onSelect?: (path: string, node: FileNode) => void;
  className?: string;
  defaultExpanded?: boolean;
  visibility?: FileTreeVisibilityOptions;
}

export interface FileTreeVisibilityOptions {
  hiddenPaths?: string[];
  hiddenPathPrefixes?: string[];
  isVisible?: (node: FileNode) => boolean;
}

function isNodeVisible(node: FileNode, visibility?: FileTreeVisibilityOptions) {
  if (!visibility) return true;

  if (visibility.hiddenPaths?.includes(node.path)) {
    return false;
  }

  if (
    visibility.hiddenPathPrefixes?.some(
      (prefix) => node.path === prefix || node.path.startsWith(`${prefix}/`),
    )
  ) {
    return false;
  }

  return visibility.isVisible ? visibility.isVisible(node) : true;
}

export function filterFileTree(root: FileNode, visibility?: FileTreeVisibilityOptions): FileNode | null {
  if (!isNodeVisible(root, visibility)) {
    return null;
  }

  if (root.type === "file") {
    return root;
  }

  const children = (root.children ?? [])
    .map((child) => filterFileTree(child, visibility))
    .filter((child): child is FileNode => child !== null);

  if (root.children && root.children.length > 0 && children.length === 0) {
    return null;
  }

  return {
    ...root,
    children,
  };
}

interface TreeNodeProps {
  node: FileNode;
  depth: number;
  selectedPath?: string;
  onSelect?: (path: string, node: FileNode) => void;
  defaultExpanded: boolean;
}

function TreeNode({ node, depth, selectedPath, onSelect, defaultExpanded }: TreeNodeProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const isSelected = node.path === selectedPath;
  const isDir = node.type === "directory";

  const handleClick = () => {
    if (isDir) {
      setExpanded(!expanded);
    }
    onSelect?.(node.path, node);
  };

  const DirectoryIcon = expanded ? FolderOpen : Folder;

  return (
    <div>
      <button
        type="button"
        className={cn(
          "flex items-center gap-1.5 w-full text-left px-2 py-[2px] cursor-pointer text-[length:calc(13px*var(--sheet-type,1))] transition-colors",
          "appearance-none bg-transparent border-none",
          "hover:bg-accent",
          isSelected ? "bg-primary/15 text-foreground" : "text-foreground",
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
        aria-expanded={isDir ? expanded : undefined}
      >
        {isDir && (
          <ChevronRight
            className={cn(
              "h-3 w-3 shrink-0 text-muted-foreground transition-transform",
              expanded && "rotate-90",
            )}
          />
        )}
        {!isDir && <span className="w-3" />}
        {isDir ? <DirectoryIcon aria-hidden className="h-4 w-4 shrink-0 text-primary" />
          : <Sprite name={spriteFor({ filename: node.name, mimeType: node.mimeType })} size={24} />}
        <span className="truncate">{node.name}</span>
        {node.size !== undefined && !isDir && (
          <span className="text-muted-foreground text-xs ml-auto tabular-nums">
            {formatBytes(node.size)}
          </span>
        )}
      </button>
      {isDir && expanded && node.children && (
        <div>
          {node.children
            .sort((a, b) => {
              if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
              return a.name.localeCompare(b.name);
            })
            .map((child) => (
              <TreeNode
                key={child.path}
                node={child}
                depth={depth + 1}
                selectedPath={selectedPath}
                onSelect={onSelect}
                defaultExpanded={defaultExpanded}
              />
            ))}
        </div>
      )}
    </div>
  );
}

export function FileTree({
  root,
  selectedPath,
  onSelect,
  className,
  defaultExpanded = true,
  visibility,
}: FileTreeProps) {
  const visibleRoot = filterFileTree(root, visibility);

  if (!visibleRoot) {
    return null;
  }

  return (
    <div className={cn("text-sm font-sans", className)}>
      {visibleRoot.children ? (
        visibleRoot.children
          .sort((a, b) => {
            if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
            return a.name.localeCompare(b.name);
          })
          .map((child) => (
            <TreeNode
              key={child.path}
              node={child}
              depth={0}
              selectedPath={selectedPath}
              onSelect={onSelect}
              defaultExpanded={defaultExpanded}
            />
          ))
      ) : (
        <TreeNode
          node={visibleRoot}
          depth={0}
          selectedPath={selectedPath}
          onSelect={onSelect}
          defaultExpanded={defaultExpanded}
        />
      )}
    </div>
  );
}

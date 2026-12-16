"use client";

import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { SegmentedControl, type SegmentedControlProps } from "./segmented-control";

export interface WorkspaceHeaderProps<T extends string = string> {
  /** Accessible name of the navigation landmark. */
  label: string;
  /** Controlled views. Supply an accessible group name and keep panel state in the host. */
  views: Omit<SegmentedControlProps<T>, "variant" | "fill">;
  /** A short return link or a project name. Omit on narrow screens when space is limited. */
  leading?: ReactNode;
  /** Current work, usage or connection state. The host chooses the compact representation. */
  status?: ReactNode;
  /** Actions that apply to every view, such as sharing or expanding the workspace. */
  actions?: ReactNode;
  className?: string;
}

/**
 * One navigation row for mounted workspaces. The view strip keeps its keyboard
 * behavior and scroll cues as tools and status arrive or the viewport shrinks.
 */
export function WorkspaceHeader<T extends string = string>({
  label,
  views,
  leading,
  status,
  actions,
  className,
}: WorkspaceHeaderProps<T>) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex min-h-11 min-w-0 shrink-0 items-center gap-1 border-b border-border bg-background px-2 text-sm sm:gap-2 sm:px-3",
        className,
      )}
    >
      {leading && <div className="flex min-w-0 shrink-0 items-center empty:hidden">{leading}</div>}
      <SegmentedControl
        {...views}
        variant="tabs"
        className={cn(
          "min-w-0 self-stretch border-b-0 [scrollbar-width:none] [&_[role=radio]]:self-stretch [&_[role=radio]]:px-2 sm:[&_[role=radio]]:px-3",
          views.className,
        )}
      />
      {(status || actions) && (
        <div className="ms-auto flex min-w-0 items-center gap-1">
          {status}
          {actions && <div className="flex shrink-0 items-center">{actions}</div>}
        </div>
      )}
    </nav>
  );
}

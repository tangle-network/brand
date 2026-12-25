import { useState, type ReactNode } from "react";
import * as Collapsible from "@radix-ui/react-collapsible";
import { ChevronRight } from "lucide-react";
import { cn } from "../lib/utils";
import { InToolRow } from "../tool-previews/preview-primitives";
import { formatDuration } from "../utils/format";

export type RunRowStatus = "running" | "success" | "error" | "idle";

/**
 * A red dot for a failed row, for rows composed outside the shell. The shell
 * itself marks a failure on the row's own glyph, beside its name, never at the
 * far edge. Success is silence, and a running row carries its state in the
 * title — a `TextShimmer` sweep.
 */
export function RunRowStatusDot({ status }: { status: RunRowStatus }) {
  if (status !== "error") return null;
  return (
    <span
      data-run-row-status="error"
      className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--surface-danger-text)]"
    />
  );
}

export interface RunRowShellProps {
  /** Tool or thinking glyph. It remains visible when the disclosure opens. */
  icon: ReactNode;
  /** A running row can pass TextShimmer for its title. */
  title: ReactNode;
  /** Secondary inline text (tool path/command, or a reasoning preview). */
  description?: string;
  /** Render the description in mono (tools) vs prose (reasoning). */
  descriptionMono?: boolean;
  /** Give the description up to three lines of its own under the title, and all of them once open. */
  wrapDescription?: boolean;
  /** When the row itself is at most 30rem wide (a phone or a narrow panel), give a shell command two lines in place of the repeated tool name. */
  wrapCommand?: boolean;
  status?: RunRowStatus;
  /** Static duration, revealed on hover once the row is no longer running. */
  durationMs?: number;
  /** Radius shaping when rows are stacked into a group. */
  groupPosition?: "single" | "first" | "middle" | "last";
  /** Message shown below the header while collapsed (tool errors). */
  collapsedError?: string;
  actions?: ReactNode;
  /** Controlled open state. Omit for internal (uncontrolled) state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  defaultOpen?: boolean;
  className?: string;
  contentClassName?: string;
  /** Expanded body. When absent the row is not expandable. */
  children?: ReactNode;
}

const SHAPE_CLASS: Record<
  NonNullable<RunRowShellProps["groupPosition"]>,
  string
> = {
  single: "rounded-[var(--radius-lg)]",
  first: "rounded-t-[var(--radius-lg)] rounded-b-[var(--radius-sm)]",
  middle: "rounded-[var(--radius-sm)]",
  last: "rounded-t-[var(--radius-sm)] rounded-b-[var(--radius-lg)]",
};

const HEADER_INSET = "px-3.5 py-1.5";
const ERROR_INDENT = "pl-[3.5rem]";

/** One disclosure and one raised surface for each tool or thought. */
export function RunRowShell({
  icon,
  title,
  description,
  descriptionMono = false,
  wrapDescription = false,
  wrapCommand = false,
  status = "idle",
  durationMs,
  groupPosition = "single",
  collapsedError,
  actions,
  open: openProp,
  onOpenChange,
  defaultOpen = false,
  className,
  contentClassName,
  children,
}: RunRowShellProps) {
  const [openState, setOpenState] = useState(defaultOpen);
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : openState;
  const setOpen = (next: boolean) => {
    if (!isControlled) setOpenState(next);
    onOpenChange?.(next);
  };

  const isRunning = status === "running";
  const command = wrapCommand && description && !isRunning;
  const path = !wrapCommand && !wrapDescription && typeof description === "string" && /^(?!\S*:\/\/)\S*\/\S+$/.test(description) ? description : undefined;
  const expandable = children != null;
  const words = (
    <>
      <span
        data-run-title=""
        className={cn(
          "min-w-0 overflow-hidden text-ellipsis wrap-normal text-[length:var(--transcript-font-size)] font-semibold text-foreground transition-colors group-hover:text-foreground",
          expandable && !open && "line-clamp-2",
          command && "@max-[30rem]/run-row:sr-only",
          open && "text-foreground",
        )}
      >
        {title}
      </span>
      {description ? (
        <span
          data-run-preview=""
          // A path is cut at its start, because its end says which file it is.
          dir={path ? "rtl" : undefined}
          title={path}
          className={cn(
            path && "text-left",
            "min-w-0 text-[length:var(--transcript-font-size)] text-[var(--text-secondary)] transition-colors group-hover:text-foreground",
            wrapDescription ? cn("break-words", !open && "line-clamp-3") : "flex-1 truncate",
            descriptionMono && "font-mono text-[length:max(.9375rem,calc(var(--transcript-font-size)*.9375))]",
            command && "@max-[30rem]/run-row:line-clamp-2 @max-[30rem]/run-row:whitespace-normal @max-[30rem]/run-row:break-all @max-[30rem]/run-row:text-clip",
          )}
        >
          {path ? <bdi dir="ltr">{path}</bdi> : description}
        </span>
      ) : null}
    </>
  );

  return (
    <Collapsible.Root open={open} onOpenChange={setOpen}>
      <div className="flex items-start gap-2">
        <div
          data-run-row=""
          data-running={isRunning || undefined}
          data-state={open ? "open" : "closed"}
          className={cn(
            "tangle-run-row min-w-0 flex-1 overflow-hidden border",
            // An opened row and what it shows are one shape.
            SHAPE_CLASS[open ? "single" : groupPosition],
            className,
          )}
        >
          <Collapsible.Trigger asChild disabled={!expandable}>
            <button
              type="button"
              data-run-row-trigger=""
              data-command={command ? true : undefined}
              className={cn(
                "group group/run-row flex min-h-11 w-full items-center gap-3 text-left focus-visible:outline-none",
                HEADER_INSET,
                command && "@container/run-row gap-2 px-2.5",
                expandable ? "cursor-pointer" : "cursor-default",
              )}
            >
              <span
                aria-hidden
                data-run-row-status={status === "error" ? "error" : undefined}
                className={cn(
                  "tangle-run-icon relative flex size-7 shrink-0 items-center justify-center",
                  status === "error" ? "text-[var(--surface-danger-text)]" : "text-[var(--transcript-tool-accent,var(--accent-text))]",
                )}
              >
                <span data-run-row-glyph="" className="flex items-center justify-center">
                  {icon}
                </span>
              </span>

              {wrapDescription ? <span className="flex min-w-0 flex-1 flex-col py-1.5">{words}</span> : words}

              {!isRunning && durationMs != null ? (
                <span
                  data-run-row-duration=""
                  className={cn("ml-auto shrink-0 font-mono text-sm tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100", !open && "@max-[30rem]/activity-row:sr-only")}
                >
                  {formatDuration(durationMs)}
                </span>
              ) : null}
              {expandable && <ChevronRight
                aria-hidden data-run-row-chevron=""
                className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")}
              />}
            </button>
          </Collapsible.Trigger>

          {collapsedError && !open ? (
            <div
              className={cn(
                "pb-1.5 pr-2 text-sm leading-snug text-[var(--surface-danger-text)]",
                ERROR_INDENT,
              )}
            >
              {collapsedError}
            </div>
          ) : null}

          {expandable ? (
            <Collapsible.Content className="overflow-hidden data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp">
              <div className={cn("tangle-run-body", contentClassName)}>
                <InToolRow.Provider value>{children}</InToolRow.Provider>
              </div>
            </Collapsible.Content>
          ) : null}
        </div>

        {actions ? (
          <div
            className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 pt-1"
            onClick={(event) => event.stopPropagation()}
          >
            {actions}
          </div>
        ) : null}
      </div>
    </Collapsible.Root>
  );
}
